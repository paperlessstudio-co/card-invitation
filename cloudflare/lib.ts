/// <reference types="@cloudflare/workers-types" />
// Shared helpers for the order system's server (database, security checks, uploads, email alerts).

export interface Env {
  ASSETS: Fetcher;
  /** Cloudflare D1 database "paperless-orders": orders, files, history, admin sessions. */
  DB: D1Database;
  /** Cloudflare R2 bucket "paperless-orders": receipts and reference pictures. Private: no public URL. */
  FILES: R2Bucket;
  /** Secrets set in the Cloudflare dashboard (never in the code, this repository is public). */
  ADMIN_PASSWORD?: string;
  ADMIN_EMAIL?: string;
  RESEND_API_KEY?: string;
}

export class HttpError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) { super(message); }
}

const SECURITY_HEADERS = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin' };

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...SECURITY_HEADERS, ...headers } });

export const errorResponse = (e: unknown) => {
  if (e instanceof HttpError) return json({ error: e.message, fields: e.fields }, e.status);
  console.error('order system error', e);
  return json({ error: 'Something went wrong on our side. Please try again in a moment.' }, 500);
};

/* ---------------- database ---------------- */

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS orders (
    ref TEXT PRIMARY KEY, token_hash TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'draft', type TEXT NOT NULL,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL, submitted_at TEXT,
    name TEXT NOT NULL, phone TEXT NOT NULL, phone_norm TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', threads TEXT NOT NULL DEFAULT '',
    design_code TEXT, design_name TEXT, colour TEXT, package TEXT NOT NULL, addons TEXT NOT NULL DEFAULT '[]',
    price_lines TEXT NOT NULL DEFAULT '[]', total INTEGER, estimate INTEGER NOT NULL DEFAULT 0,
    quote_amount INTEGER, quote_note TEXT, quote_valid_until TEXT, quote_status TEXT,
    custom TEXT, event TEXT NOT NULL, need_by TEXT,
    payment_status TEXT NOT NULL, progress TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '', is_new INTEGER NOT NULL DEFAULT 1)`,
  `CREATE INDEX IF NOT EXISTS orders_state ON orders (state, submitted_at)`,
  `CREATE TABLE IF NOT EXISTS files (
    id TEXT PRIMARY KEY, ref TEXT, kind TEXT NOT NULL, r2_key TEXT NOT NULL, name TEXT NOT NULL, mime TEXT NOT NULL,
    size INTEGER NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS files_ref ON files (ref)`,
  `CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT NOT NULL, at TEXT NOT NULL, actor TEXT NOT NULL,
    kind TEXT NOT NULL, value TEXT, message TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS events_ref ON events (ref)`,
  `CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, expires_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at INTEGER NOT NULL)`,
];

let schemaReady = false;
/** Creates the tables the first time the Worker runs (safe to repeat), so no database commands are needed. */
export async function ensureSchema(env: Env) {
  if (schemaReady) return;
  await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));
  schemaReady = true;
}

export const nowIso = () => new Date().toISOString();

export async function addEvent(env: Env, ref: string, actor: 'customer' | 'admin' | 'system', kind: string, message: string, value: string | null = null) {
  await env.DB.prepare('INSERT INTO events (ref, at, actor, kind, value, message) VALUES (?, ?, ?, ?, ?, ?)').bind(ref, nowIso(), actor, kind, value, message).run();
}

/* ---------------- ids, hashing ---------------- */

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const randomId = (bytes = 18) => b64url(crypto.getRandomValues(new Uint8Array(bytes)));

const REF_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export function newRef() {
  const out: string[] = [];
  // Rejection sampling keeps every character equally likely.
  while (out.length < 6) for (const b of crypto.getRandomValues(new Uint8Array(12))) if (b < 248 && out.length < 6) out.push(REF_ALPHABET[b % 31]);
  return 'PS-' + out.join('');
}

export async function sha256(text: string) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Compares two strings without leaking where they differ (compares their hashes). */
export async function safeEqual(a: string, b: string) {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

/* ---------------- request checks ---------------- */

/** Rejects cross-site form posts: state-changing requests must come from this site, as JSON. */
export function checkSameSite(req: Request, url: URL) {
  const origin = req.headers.get('Origin');
  if (origin && origin !== url.origin) throw new HttpError(403, 'This request came from another website.');
  if (req.headers.get('Sec-Fetch-Site') === 'cross-site') throw new HttpError(403, 'This request came from another website.');
}

export async function readJson(req: Request, maxBytes = 64 * 1024): Promise<any> {
  if (!(req.headers.get('content-type') || '').includes('application/json')) throw new HttpError(415, 'Please send JSON.');
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, 'This request is too large.');
  try { return JSON.parse(text); } catch { throw new HttpError(400, 'This request could not be read.'); }
}

/** A short anonymous key for the visitor's internet address (the address itself is never stored). */
export const visitorKey = async (req: Request) => (await sha256('ps-rl:' + (req.headers.get('CF-Connecting-IP') || 'local'))).slice(0, 24);

/** Counts requests per key in a time window; throws 429 once the limit is passed. */
export async function rateLimit(env: Env, key: string, limit: number, windowSeconds: number, message = 'Too many attempts. Please wait a few minutes and try again.') {
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare(
    `INSERT INTO rate_limits (key, count, reset_at) VALUES (?1, 1, ?2)
     ON CONFLICT(key) DO UPDATE SET count = CASE WHEN reset_at <= ?3 THEN 1 ELSE count + 1 END,
                                    reset_at = CASE WHEN reset_at <= ?3 THEN ?2 ELSE reset_at END
     RETURNING count`).bind(key, now + windowSeconds, now).first<{ count: number }>();
  if ((row?.count ?? 0) > limit) throw new HttpError(429, message);
}

/* ---------------- files ---------------- */

/** The real type of a file from its first bytes (not from its name), or null if it isn't one we accept. */
export function sniffType(b: Uint8Array): string | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return 'image/png';
  if (b.length >= 12 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'image/webp';
  if (b.length >= 5 && String.fromCharCode(...b.slice(0, 5)) === '%PDF-') return 'application/pdf';
  return null;
}

export const extFor = (mime: string) => ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' } as Record<string, string>)[mime] ?? 'bin';

/** A safe display name for an uploaded file. */
export const cleanFileName = (raw: string | null, mime: string) => {
  let n = '';
  try { n = decodeURIComponent(raw || ''); } catch { n = ''; }
  n = n.replace(/[\u0000-\u001f\u007f"\\/<>:|?*]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
  return n || `file.${extFor(mime)}`;
};

/* ---------------- email alerts (optional) ---------------- */

/**
 * Emails the studio about a new order, through Resend (free plan). Sends only when both RESEND_API_KEY and
 * ADMIN_EMAIL are set as secrets; returns whether it was actually sent, so nothing claims an email it didn't send.
 */
export async function emailAdmin(env: Env, subject: string, text: string): Promise<'sent' | 'off' | 'failed'> {
  if (!env.RESEND_API_KEY || !env.ADMIN_EMAIL) return 'off';
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'paperlessstudio.co orders <onboarding@resend.dev>', to: [env.ADMIN_EMAIL], subject, text }),
    });
    if (!r.ok) console.error('email alert failed', r.status, await r.text());
    return r.ok ? 'sent' : 'failed';
  } catch (e) {
    console.error('email alert failed', e);
    return 'failed';
  }
}

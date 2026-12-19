/// <reference types="@cloudflare/workers-types" />
// Shared helpers for the order system's server (database, security checks, uploads, email alerts).

export interface Env {
  ASSETS: Fetcher;
  /** Cloudflare D1 database "paperless-orders": orders, files, history, admin sessions. */
  DB: D1Database;
  /** Workers KV namespace: receipts and reference pictures. Private: no public URL. */
  FILES: KVNamespace;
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
    id TEXT PRIMARY KEY, ref TEXT, kind TEXT NOT NULL, file_key TEXT NOT NULL, name TEXT NOT NULL, mime TEXT NOT NULL,
    size INTEGER NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS files_ref ON files (ref)`,
  `CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT NOT NULL, at TEXT NOT NULL, actor TEXT NOT NULL,
    kind TEXT NOT NULL, value TEXT, message TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS events_ref ON events (ref)`,
  `CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, expires_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at INTEGER NOT NULL)`,
];

/**
 * Studio Manager tables (schema version 2). Only adds tables and columns: existing orders, files and history are
 * never changed or removed. Every statement is safe to run again.
 */
const SCHEMA_V2 = [
  `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  // Catalogue: the website's designs, categories, prices and promotions (the single source of truth).
  `CREATE TABLE IF NOT EXISTS categories (
    slug TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'published',
    sort INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS designs (
    code TEXT PRIMARY KEY, category TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft', sort INTEGER NOT NULL DEFAULT 0,
    data TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, published_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS promotions (
    id TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 0, archived INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  // Public design pictures and preview videos uploaded in the admin (the files themselves are in KV).
  `CREATE TABLE IF NOT EXISTS media (
    id TEXT PRIMARY KEY, file_key TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL, width INTEGER, height INTEGER,
    name TEXT NOT NULL, created_at TEXT NOT NULL)`,
  // Studio activity log (designs, prices, promotions, orders, payments).
  `CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, area TEXT NOT NULL, ref TEXT, message TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS activity_at ON activity (at)`,
  // Money actually received (or refunded), recorded when the studio verifies a payment.
  `CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT NOT NULL, kind TEXT NOT NULL, amount REAL NOT NULL, received_on TEXT NOT NULL,
    method TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS payments_ref ON payments (ref)`,
  `CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT, spent_on TEXT NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL,
    amount REAL NOT NULL, note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL)`,
  // Studio's own notes and corrections per customer (customers are matched by phone number, so no duplicates).
  `CREATE TABLE IF NOT EXISTS customers (
    phone_norm TEXT PRIMARY KEY, name TEXT, email TEXT, threads TEXT, notes TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL)`,
  // Phones that get Studio Manager notifications (see push.ts). Only the push service address and the phone's
  // public encryption keys: nothing that could be used to sign in.
  `CREATE TABLE IF NOT EXISTS push_subs (endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL, label TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL)`,
  // The studio's checklist (checklist.ts): order steps (draft → finalize → deliver, one of each per order) and own
  // tasks. `due` = the day it is for (YYYY-MM-DD, Malaysia); not ticked = shown every day after that until ticked.
  `CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, ref TEXT, title TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
    due TEXT NOT NULL, done_at TEXT, done_on TEXT, created_at TEXT NOT NULL)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS tasks_step ON tasks (ref, kind) WHERE ref IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS tasks_open ON tasks (done_at, due)`,
  // Customer reviews (testimonials): written on Track Order after delivery (status 'pending' until the studio
  // publishes them) or added by the studio itself (source 'studio'). Only 'published' ones are on the website.
  `CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT UNIQUE, name TEXT NOT NULL, rating INTEGER NOT NULL, text TEXT NOT NULL,
    design_code TEXT, status TEXT NOT NULL DEFAULT 'pending', source TEXT NOT NULL DEFAULT 'customer', created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS reviews_status ON reviews (status, created_at)`,
  // Website statistics (stats.ts): one counter per day (Malaysia), kind and key. No visitor data is kept.
  `CREATE TABLE IF NOT EXISTS stats (day TEXT NOT NULL, kind TEXT NOT NULL, key TEXT NOT NULL DEFAULT '', count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, kind, key))`,
];

/** Columns added to orders in schema version 2 (all optional or with a default, so old orders stay valid). */
const ORDER_COLUMNS_V2: [string, string][] = [
  ['original_total', 'REAL'], ['discount', 'REAL NOT NULL DEFAULT 0'], ['promotions', "TEXT NOT NULL DEFAULT '[]'"],
  ['deadline', 'TEXT'], ['draft_due', 'TEXT'], ['request_status', 'TEXT'],
  ['draft_sent_at', 'TEXT'], ['approval_status', 'TEXT'], ['revisions_used', 'INTEGER NOT NULL DEFAULT 0'],
  ['revisions', "TEXT NOT NULL DEFAULT '[]'"], ['final_approved_at', 'TEXT'], ['delivery', "TEXT NOT NULL DEFAULT '{}'"],
];

let schemaReady = false;
/**
 * Creates the tables the first time the Worker runs (safe to repeat), so no database commands are needed.
 * Then brings the database up to the latest schema version, one additive step at a time.
 */
export async function ensureSchema(env: Env) {
  if (schemaReady) return;
  await env.DB.batch([...SCHEMA, ...SCHEMA_V2].map((s) => env.DB.prepare(s)));
  const v = Number((await env.DB.prepare(`SELECT value FROM meta WHERE key = 'schema'`).first<{ value: string }>())?.value ?? 1);
  if (v < 2) await migrateV2(env);
  if (v < 3) await migrateV3(env);
  if (v < 4) await migrateV4(env);
  if (v < 5) await migrateV5(env);
  if (v < 6) await migrateV6(env);
  if (v < 7) await migrateV7(env);
  if (v < 8) await migrateV8(env);
  if (v < 9) await migrateV9(env);
  schemaReady = true;
}

async function addOrderColumns(env: Env, columns: [string, string][]) {
  const cols = new Set((await env.DB.prepare('PRAGMA table_info(orders)').all<{ name: string }>()).results.map((c) => c.name));
  for (const [c, t] of columns) {
    if (cols.has(c)) continue;
    // Another copy of the Worker may be doing the same step at the same moment: a "duplicate column" is fine.
    try { await env.DB.prepare(`ALTER TABLE orders ADD COLUMN ${c} ${t}`).run(); }
    catch (e) { if (!/duplicate column/i.test(String(e))) throw e; }
  }
}

async function migrateV2(env: Env) {
  await addOrderColumns(env, ORDER_COLUMNS_V2);
  const now = nowIso();
  await env.DB.batch([
    // Orders confirmed before this upgrade: record the confirmed amount as a payment, so revenue reports include them.
    env.DB.prepare(`INSERT INTO payments (ref, kind, amount, received_on, method, note, created_at)
      SELECT o.ref, 'payment', COALESCE(o.total, o.quote_amount, 0),
        substr(COALESCE((SELECT MAX(e.at) FROM events e WHERE e.ref = o.ref AND e.kind = 'payment' AND e.value = 'Payment Confirmed'), o.updated_at), 1, 10),
        'DuitNow QR', 'Recorded from the confirmation before the Studio Manager upgrade', ?
      FROM orders o WHERE o.state = 'submitted' AND o.payment_status = 'Payment Confirmed'
        AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.ref = o.ref)`).bind(now),
    // Older orders: what they paid was the price with no promotion recorded separately.
    env.DB.prepare(`UPDATE orders SET original_total = total WHERE original_total IS NULL AND total IS NOT NULL`),
    env.DB.prepare(`UPDATE orders SET deadline = need_by WHERE deadline IS NULL`),
    env.DB.prepare(`UPDATE orders SET request_status = CASE
        WHEN quote_status = 'approved' AND payment_status = 'Payment Confirmed' THEN 'Converted to Order'
        WHEN quote_status = 'approved' THEN 'Approved'
        WHEN quote_status = 'sent' THEN 'Quotation Sent'
        ELSE 'New Request' END WHERE type = 'custom' AND request_status IS NULL`),
    env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('schema', '2')`),
  ]);
}

/**
 * Schema version 3: receipt number (RC-YYYY-NNNN, given when the studio confirms the payment, see documents.ts)
 * and when it was given. Orders confirmed earlier get their number the first time their receipt is opened.
 */
async function migrateV3(env: Env) {
  await addOrderColumns(env, [['receipt_no', 'TEXT'], ['receipt_at', 'TEXT']]);
  await env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('schema', '3')`).run();
}

/**
 * Schema version 4: when the latest draft was sent (customers reply on Track Order within 24 hours of it) and the
 * follow-up of orders started but never submitted ('messaged' or 'dismissed').
 */
async function migrateV4(env: Env) {
  await addOrderColumns(env, [['draft_round_at', 'TEXT'], ['followup', 'TEXT']]);
  await env.DB.prepare(`UPDATE orders SET draft_round_at = draft_sent_at WHERE draft_round_at IS NULL AND draft_sent_at IS NOT NULL`).run();
  await env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('schema', '4')`).run();
}

/**
 * Schema version 5 (2026-12-19): the studio's workflow stage (see deriveStage in src/order/shared.ts) with an
 * optional hand-set stage and the derived stage it was set on, and where the order came from ('website' or
 * 'studio' = recorded by the studio for a customer who ordered by direct message). Only adds columns.
 */
async function migrateV5(env: Env) {
  await addOrderColumns(env, [['stage', 'TEXT'], ['stage_manual', 'TEXT'], ['stage_manual_base', 'TEXT'], ['source', "TEXT NOT NULL DEFAULT 'website'"]]);
  await env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('schema', '5')`).run();
}

/**
 * Schema version 6 (2026-12-19): production from design templates (no AI). card_revisions = every saved version of
 * an order's card text (never overwritten); render_jobs = draft/final renders (at most one running per order, so a
 * double tap can't start two). Only adds tables.
 */
async function migrateV6(env: Env) {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS card_revisions (
      id INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT NOT NULL, rev INTEGER NOT NULL, card TEXT NOT NULL, flags TEXT,
      note TEXT, by TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE (ref, rev))`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS render_jobs (
      id TEXT PRIMARY KEY, ref TEXT NOT NULL, rev INTEGER NOT NULL, mode TEXT NOT NULL, products TEXT NOT NULL,
      status TEXT NOT NULL, error TEXT, files TEXT, published_at TEXT, created_at TEXT NOT NULL, started_at TEXT, finished_at TEXT)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS render_jobs_ref ON render_jobs (ref)`),
    env.DB.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS render_jobs_running ON render_jobs (ref) WHERE status IN ('queued', 'generating')`),
    env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('schema', '6')`),
  ]);
}

/**
 * Schema version 7 (2026-12-19, expansion Phase 2): divisions, products and the Design Library for the new products
 * (Save the Date, RSVP Card…). `private` holds what customers must never see before paying (e.g. Canva links); it is
 * never put in the public catalogue. Only adds tables: the invitation designs, orders and everything else are unchanged.
 */
async function migrateV7(env: Env) {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS divisions (
      slug TEXT PRIMARY KEY, name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'published', sort INTEGER NOT NULL DEFAULT 0,
      data TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS products (
      slug TEXT PRIMARY KEY, division TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'coming_soon', sort INTEGER NOT NULL DEFAULT 0,
      data TEXT NOT NULL, private TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS library_designs (
      code TEXT PRIMARY KEY, product TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft', sort INTEGER NOT NULL DEFAULT 0,
      data TEXT NOT NULL, private TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, updated_at TEXT NOT NULL, published_at TEXT)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS library_designs_product ON library_designs (product, status)`),
    env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('schema', '7')`),
  ]);
}

/** v8 (expansion Phase 4): All-in-One packages. Only adds a table. */
async function migrateV8(env: Env) {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS bundles (
      slug TEXT PRIMARY KEY, status TEXT NOT NULL DEFAULT 'hidden', sort INTEGER NOT NULL DEFAULT 0,
      data TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`),
    env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('schema', '8')`),
  ]);
}

/**
 * v9 (expansion Phase 5): orders with products. `orders.cart` = the package and products of the order as ordered
 * (JSON, see CartRecord in src/order/shared.ts), `orders.details` = the answers to the products' questions.
 * `order_items` = one row per product of the order, with its own production stage, note and delivery link (an
 * invitation keeps the order's own draft / approval / delivery flow). Old orders have neither and work as before.
 */
async function migrateV9(env: Env) {
  await addOrderColumns(env, [['cart', 'TEXT'], ['details', 'TEXT']]);
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT NOT NULL, pos INTEGER NOT NULL, in_bundle INTEGER NOT NULL DEFAULT 0,
      product TEXT NOT NULL, name TEXT NOT NULL, design_code TEXT, design_name TEXT, option_label TEXT NOT NULL DEFAULT '',
      bundle TEXT, price REAL NOT NULL DEFAULT 0, regular REAL NOT NULL DEFAULT 0, fulfilment TEXT NOT NULL DEFAULT 'made',
      stage TEXT NOT NULL DEFAULT 'To do', note TEXT NOT NULL DEFAULT '', link TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS order_items_ref ON order_items (ref)`),
    env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('schema', '9')`),
  ]);
}

/** Records a studio action in the activity log. */
export async function logActivity(env: Env, area: string, message: string, ref: string | null = null) {
  await env.DB.prepare('INSERT INTO activity (at, area, ref, message) VALUES (?, ?, ?, ?)').bind(nowIso(), area, ref, message.slice(0, 500)).run();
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
  if (b.length >= 12 && String.fromCharCode(...b.slice(4, 8)) === 'ftyp') return 'video/mp4';
  return null;
}

export const extFor = (mime: string) => ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf', 'video/mp4': 'mp4' } as Record<string, string>)[mime] ?? 'bin';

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

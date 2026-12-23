/// <reference types="@cloudflare/workers-types" />
// Phone notifications for the Studio Manager (Web Push). Works when /admin is added to the home screen
// (iPhone iOS 16.4+, Android) and notifications are allowed. No outside service or account is needed:
// the Worker makes its own key pair once (kept in the database, never in this public repository), encrypts
// each message for the phone (RFC 8291) and hands it to the phone's push service (Apple, Google, Mozilla…).
import { HttpError, json, nowIso, readJson, type Env } from './lib';

export interface PushMessage { title: string; body: string; url?: string; tag?: string }

const enc = new TextEncoder();
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const concat = (...parts: Uint8Array[]) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { out.set(p, i); i += p.length; } return out; };

/* ---------------- encryption (RFC 8291, aes128gcm) ---------------- */

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8));
}

/** A P-256 public key (65 bytes, uncompressed) plus its private part `d`, as a WebCrypto key. */
export async function importPrivate(publicRaw: Uint8Array, d: Uint8Array, alg: 'ECDH' | 'ECDSA') {
  const jwk = { kty: 'EC', crv: 'P-256', x: b64u(publicRaw.slice(1, 33)), y: b64u(publicRaw.slice(33, 65)), d: b64u(d), ext: true };
  return crypto.subtle.importKey('jwk', jwk, alg === 'ECDH' ? { name: 'ECDH', namedCurve: 'P-256' } : { name: 'ECDSA', namedCurve: 'P-256' }, false, alg === 'ECDH' ? ['deriveBits'] : ['sign']);
}

/**
 * Encrypts `payload` for one phone. `fixed` is only for the test against the RFC's example (a fixed salt and
 * sender key); real messages always use a fresh random salt and a fresh key pair.
 */
export async function encryptPayload(payload: Uint8Array, p256dh: string, auth: string, fixed?: { salt: Uint8Array; publicRaw: Uint8Array; d: Uint8Array }) {
  const uaPublic = unb64u(p256dh), authSecret = unb64u(auth);
  let asPublic: Uint8Array, asPrivate: CryptoKey;
  if (fixed) { asPublic = fixed.publicRaw; asPrivate = await importPrivate(fixed.publicRaw, fixed.d, 'ECDH'); }
  else {
    const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
    asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey) as ArrayBuffer); asPrivate = pair.privateKey;
  }
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey } as any, asPrivate, 256));
  const ikm = await hkdf(authSecret, shared, concat(enc.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, concat(payload, new Uint8Array([2]))));
  const header = new Uint8Array(21); header.set(salt, 0); new DataView(header.buffer).setUint32(16, 4096); header[20] = asPublic.length;
  return concat(header, asPublic, sealed);
}

/* ---------------- the studio's key pair (VAPID) ---------------- */

interface Vapid { publicKey: string; d: string }

async function vapid(env: Env): Promise<Vapid> {
  const row = await env.DB.prepare(`SELECT value FROM settings WHERE key = 'vapid'`).first<{ value: string }>();
  if (row) return JSON.parse(row.value);
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey) as JsonWebKey;
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey) as ArrayBuffer);
  const made: Vapid = { publicKey: b64u(pub), d: jwk.d! };
  // Two first requests at once: the first one saved wins, and both use it.
  await env.DB.prepare(`INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES ('vapid', ?, ?)`).bind(JSON.stringify(made), nowIso()).run();
  return JSON.parse((await env.DB.prepare(`SELECT value FROM settings WHERE key = 'vapid'`).first<{ value: string }>())!.value);
}

/** The signed note that tells the push service this message comes from the studio's site. */
export async function vapidAuth(v: Vapid, endpoint: string, subject: string) {
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const key = await importPrivate(unb64u(v.publicKey), unb64u(v.d), 'ECDSA');
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(`${head}.${body}`)));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${v.publicKey}`;
}

/* ---------------- phones ---------------- */

// Only the real push services of phone and computer browsers: the Worker never posts to any other address.
const PUSH_HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)$/;
const SUBJECT = 'https://card-invitation.paperlessstudioco.workers.dev/admin';

function validEndpoint(s: unknown): s is string {
  if (typeof s !== 'string' || s.length > 1000) return false;
  try { const u = new URL(s); return u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname); } catch { return false; }
}

/** GET /api/admin/push — the public key the phone needs to subscribe, and how many phones get notifications. */
export async function pushInfo(env: Env) {
  const [v, n] = await Promise.all([vapid(env), env.DB.prepare('SELECT COUNT(*) AS n FROM push_subs').first<{ n: number }>()]);
  return json({ publicKey: v.publicKey, devices: n?.n ?? 0 });
}

/** POST /api/admin/push/subscribe { endpoint, keys: { p256dh, auth }, label } */
export async function pushSubscribe(req: Request, env: Env) {
  const b = await readJson(req);
  if (!validEndpoint(b.endpoint) || typeof b.keys?.p256dh !== 'string' || typeof b.keys?.auth !== 'string'
    || !/^[A-Za-z0-9_-]{80,100}$/.test(b.keys.p256dh) || !/^[A-Za-z0-9_-]{16,32}$/.test(b.keys.auth)) throw new HttpError(422, 'This phone’s notification details weren’t accepted. Please try again.');
  const label = typeof b.label === 'string' ? b.label.slice(0, 60) : '';
  await env.DB.prepare(`INSERT INTO push_subs (endpoint, p256dh, auth, label, created_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, label = excluded.label`)
    .bind(b.endpoint, b.keys.p256dh, b.keys.auth, label, nowIso()).run();
  return pushInfo(env);
}

/** POST /api/admin/push/unsubscribe { endpoint } */
export async function pushUnsubscribe(req: Request, env: Env) {
  const b = await readJson(req);
  if (typeof b.endpoint === 'string') await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(b.endpoint).run();
  return pushInfo(env);
}

/** POST /api/admin/push/test — sends a test notification to every phone; says how many got it. */
export async function pushTest(env: Env) {
  const r = await notifyStudio(env, { title: 'Notifications are on ✿', body: 'You’ll get a message here for new orders, receipts and approvals.', tag: 'test' });
  return json(r);
}

/**
 * Sends a notification to every phone that turned them on. Never throws: a failed notification must not stop an
 * order. Phones that switched notifications off (the push service answers 404 or 410) are removed.
 */
export async function notifyStudio(env: Env, msg: PushMessage): Promise<{ sent: number; failed: number }> {
  let sent = 0, failed = 0;
  try {
    const subs = await env.DB.prepare('SELECT endpoint, p256dh, auth FROM push_subs').all<{ endpoint: string; p256dh: string; auth: string }>();
    if (!subs.results.length) return { sent, failed };
    const v = await vapid(env);
    const payload = enc.encode(JSON.stringify({ title: msg.title.slice(0, 80), body: msg.body.slice(0, 240), url: msg.url ?? '/admin', tag: msg.tag }));
    await Promise.all(subs.results.map(async (s) => {
      try {
        const r = await fetch(s.endpoint, {
          method: 'POST',
          headers: { Authorization: await vapidAuth(v, s.endpoint, SUBJECT), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high' },
          body: await encryptPayload(payload, s.p256dh, s.auth),
        });
        if (r.ok) sent++;
        else {
          failed++;
          if (r.status === 404 || r.status === 410) await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(s.endpoint).run();
          else console.error('push failed', r.status, (await r.text()).slice(0, 200));
        }
      } catch (e) { failed++; console.error('push failed', e); }
    }));
  } catch (e) { console.error('push failed', e); }
  return { sent, failed };
}

/// <reference types="@cloudflare/workers-types" />
// Admin side of the order system. Every route here checks the admin session first (see requireAdmin).
import { PAYMENT, PROGRESS, REF_PATTERN, packageLabel } from '../src/order/shared';
import { site } from '../src/config/site';
import { HttpError, addEvent, json, nowIso, randomId, rateLimit, readJson, safeEqual, sha256, visitorKey, type Env } from './lib';

type Row = Record<string, any>;
const COOKIE = 'ps_admin';
const SESSION_DAYS = 30;

const cookieOf = (req: Request) => (req.headers.get('Cookie') || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) ?? '';
// HttpOnly: page scripts can't read it. SameSite=Strict: other websites can't use it. Path: only sent to the admin API.
const setCookie = (value: string, maxAge: number) => `${COOKIE}=${value}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

export async function requireAdmin(req: Request, env: Env) {
  const token = cookieOf(req);
  if (!token) throw new HttpError(401, 'Please sign in.');
  const row = await env.DB.prepare('SELECT expires_at FROM sessions WHERE id = ?').bind(await sha256(token)).first<Row>();
  if (!row || row.expires_at < nowIso()) throw new HttpError(401, 'Your session has ended. Please sign in again.');
}

/** POST /api/admin/login { password } — at most 5 tries per 15 minutes from one connection. */
export async function login(req: Request, env: Env) {
  if (!env.ADMIN_PASSWORD) throw new HttpError(503, 'The admin password hasn’t been set up yet (Cloudflare secret ADMIN_PASSWORD).');
  await rateLimit(env, 'login:' + (await visitorKey(req)), 5, 900, 'Too many sign-in attempts. Please wait 15 minutes and try again.');
  const body = await readJson(req, 4096);
  if (typeof body.password !== 'string' || !(await safeEqual(body.password, env.ADMIN_PASSWORD))) throw new HttpError(401, 'That password isn’t right.');
  const token = randomId(32);
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000).toISOString();
  await env.DB.prepare('INSERT INTO sessions (id, created_at, expires_at) VALUES (?, ?, ?)').bind(await sha256(token), nowIso(), expires).run();
  return json({ ok: true }, 200, { 'Set-Cookie': setCookie(token, SESSION_DAYS * 86400) });
}

export async function logout(req: Request, env: Env, everywhere: boolean) {
  const token = cookieOf(req);
  if (everywhere) await env.DB.prepare('DELETE FROM sessions').run();
  else if (token) await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(await sha256(token)).run();
  return json({ ok: true }, 200, { 'Set-Cookie': setCookie('', 0) });
}

/* ---------------- orders ---------------- */

const LIST_COLS = `ref, type, submitted_at, name, phone, threads, design_code, design_name, package, addons, total, estimate,
  quote_amount, quote_status, payment_status, progress, is_new`;

/** GET /api/admin/orders — every submitted order (newest first) plus the overview counts. */
export async function listOrders(env: Env) {
  const rows = await env.DB.prepare(`SELECT ${LIST_COLS} FROM orders WHERE state = 'submitted' ORDER BY submitted_at DESC LIMIT 2000`).all<Row>();
  return json({ orders: rows.results.map((r) => ({ ...r, package: packageLabel(r.package), addons: JSON.parse(r.addons), is_new: !!r.is_new })) });
}

async function getOrder(env: Env, ref: string) {
  if (!REF_PATTERN.test(ref)) throw new HttpError(404, 'Order not found.');
  const o = await env.DB.prepare(`SELECT * FROM orders WHERE ref = ? AND state = 'submitted'`).bind(ref).first<Row>();
  if (!o) throw new HttpError(404, 'Order not found.');
  return o;
}

/** GET /api/admin/orders/:ref — everything about one order. Opening it clears the "New" mark. */
export async function orderDetail(env: Env, ref: string) {
  const o = await getOrder(env, ref);
  const [files, events] = await Promise.all([
    env.DB.prepare('SELECT id, kind, name, mime, size, created_at FROM files WHERE ref = ? ORDER BY created_at').bind(ref).all<Row>(),
    env.DB.prepare('SELECT at, actor, kind, message FROM events WHERE ref = ? ORDER BY id').bind(ref).all<Row>(),
  ]);
  if (o.is_new) await env.DB.prepare('UPDATE orders SET is_new = 0 WHERE ref = ?').bind(ref).run();
  const { token_hash: _t, phone_norm: _p, ...rest } = o;
  return json({
    order: { ...rest, package: packageLabel(o.package), package_id: o.package, addons: JSON.parse(o.addons), price_lines: JSON.parse(o.price_lines), event: JSON.parse(o.event), custom: o.custom ? JSON.parse(o.custom) : null, is_new: !!o.is_new },
    files: files.results, events: events.results,
  });
}

/** GET /api/admin/files/:id — a receipt or reference picture, only for a signed-in admin. ?download=1 saves it. */
export async function file(env: Env, id: string, url: URL) {
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(id)) throw new HttpError(404, 'File not found.');
  const f = await env.DB.prepare('SELECT ref, kind, file_key, name, mime FROM files WHERE id = ? AND ref IS NOT NULL').bind(id).first<Row>();
  const obj = f && (await env.FILES.get(f.file_key, { type: 'stream' }));
  if (!f || !obj) throw new HttpError(404, 'File not found.');
  const name = `${f.ref}-${f.kind}-${f.name}`.replace(/[^\w.\- ]+/g, '_');
  return new Response(obj, {
    headers: {
      'content-type': f.mime,
      'content-disposition': `${url.searchParams.get('download') ? 'attachment' : 'inline'}; filename="${name}"`,
      'cache-control': 'private, no-store',
      'x-content-type-options': 'nosniff',
      // Pictures open in a locked-down page. PDFs skip the sandbox because browsers won't show a PDF inside one.
      ...(f.mime === 'application/pdf' ? {} : { 'content-security-policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox" }),
    },
  });
}

/* ---------------- updates ---------------- */

const note = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 1000) : '');

/** POST /api/admin/orders/:ref/payment { status, note } */
export async function setPayment(req: Request, env: Env, ref: string) {
  const o = await getOrder(env, ref);
  const body = await readJson(req);
  if (body.status !== PAYMENT.confirmed && body.status !== PAYMENT.issue) throw new HttpError(400, 'Choose Payment Confirmed or Payment Issue.');
  // No receipt is needed here: the studio may have checked the payment some other way (e.g. a receipt sent on Threads).
  if (o.payment_status === PAYMENT.notRequired) throw new HttpError(409, 'The customer hasn’t approved a quotation yet.');
  const n = note(body.note);
  const progress = body.status === PAYMENT.confirmed && ['Awaiting Payment', 'Awaiting Payment Verification', 'Quotation Approved'].includes(o.progress) ? 'Payment Confirmed' : o.progress;
  await env.DB.prepare('UPDATE orders SET payment_status = ?, progress = ?, updated_at = ? WHERE ref = ?').bind(body.status, progress, nowIso(), ref).run();
  await addEvent(env, ref, 'admin', 'payment', `${body.status}${n ? ' · ' + n : ''}`, body.status);
  if (progress !== o.progress) await addEvent(env, ref, 'admin', 'progress', `${o.progress} → ${progress}`, progress);
  return orderDetail(env, ref);
}

/** POST /api/admin/orders/:ref/progress { progress, note } */
export async function setProgress(req: Request, env: Env, ref: string) {
  const o = await getOrder(env, ref);
  const body = await readJson(req);
  if (!(PROGRESS as readonly string[]).includes(body.progress)) throw new HttpError(400, 'Unknown progress status.');
  const n = note(body.note);
  await env.DB.prepare('UPDATE orders SET progress = ?, updated_at = ? WHERE ref = ?').bind(body.progress, nowIso(), ref).run();
  await addEvent(env, ref, 'admin', 'progress', `${o.progress} → ${body.progress}${n ? ' · ' + n : ''}`, body.progress);
  return orderDetail(env, ref);
}

/** POST /api/admin/orders/:ref/notes { notes } — private notes, never shown to the customer. */
export async function setNotes(req: Request, env: Env, ref: string) {
  await getOrder(env, ref);
  const body = await readJson(req);
  const notes = typeof body.notes === 'string' ? body.notes.slice(0, 5000) : '';
  await env.DB.prepare('UPDATE orders SET notes = ?, updated_at = ? WHERE ref = ?').bind(notes, nowIso(), ref).run();
  await addEvent(env, ref, 'admin', 'note', 'Private notes updated');
  return orderDetail(env, ref);
}

/** POST /api/admin/orders/:ref/quote { amount, note } — sets the custom quotation (valid for 3 days). */
export async function setQuote(req: Request, env: Env, ref: string) {
  const o = await getOrder(env, ref);
  if (o.type !== 'custom') throw new HttpError(400, 'Quotations are for custom requests only.');
  if (o.quote_status === 'approved') throw new HttpError(409, 'The customer already approved this quotation.');
  const body = await readJson(req);
  const amount = Number(body.amount);
  if (!Number.isInteger(amount) || amount < 1 || amount > 100000) throw new HttpError(400, 'Enter the quotation amount in whole ringgit, e.g. 55.');
  const validUntil = new Date(Date.now() + site.pricing.custom.quoteValidDays * 86400_000).toISOString();
  await env.DB.prepare(`UPDATE orders SET quote_amount = ?, quote_note = ?, quote_valid_until = ?, quote_status = 'sent', progress = 'Quotation Sent', updated_at = ? WHERE ref = ?`)
    .bind(amount, note(body.note), validUntil, nowIso(), ref).run();
  await addEvent(env, ref, 'admin', 'progress', `Quotation RM${amount} set · Quotation Sent`, 'Quotation Sent');
  return orderDetail(env, ref);
}

/** POST /api/admin/orders/:ref/quote-approve — when the customer approved on Threads instead of Track Order. */
export async function approveQuoteAsAdmin(env: Env, ref: string) {
  const o = await getOrder(env, ref);
  if (o.type !== 'custom' || o.quote_status !== 'sent') throw new HttpError(409, 'Set and send a quotation first.');
  await env.DB.prepare(`UPDATE orders SET quote_status = 'approved', total = quote_amount, payment_status = ?, progress = 'Quotation Approved', updated_at = ? WHERE ref = ?`)
    .bind(PAYMENT.awaiting, nowIso(), ref).run();
  await addEvent(env, ref, 'admin', 'progress', `Quotation RM${o.quote_amount} marked approved by admin`, 'Quotation Approved');
  return orderDetail(env, ref);
}

/** GET /api/admin/export.csv — every submitted order, for the studio's own records. */
export async function exportCsv(env: Env) {
  const rows = await env.DB.prepare(`SELECT * FROM orders WHERE state = 'submitted' ORDER BY submitted_at`).all<Row>();
  const cols = ['ref', 'submitted_at', 'type', 'name', 'phone', 'email', 'threads', 'design_code', 'design_name', 'colour', 'package', 'addons', 'total', 'quote_amount', 'quote_status',
    'payment_status', 'progress', 'event_type', 'names', 'event_date', 'event_time', 'venue', 'need_by', 'notes'];
  // Cells starting with = + - @ are prefixed so spreadsheet apps don't run them as formulas.
  const cell = (v: unknown) => { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const lines = [cols.join(',')];
  for (const r of rows.results) {
    const ev = JSON.parse(r.event);
    const names = ev.bride || ev.groom ? `${ev.bride} & ${ev.groom}` : ev.main;
    lines.push([r.ref, r.submitted_at, r.type, r.name, r.phone, r.email, r.threads, r.design_code, r.design_name, r.colour, packageLabel(r.package), JSON.parse(r.addons).join(' + '), r.total, r.quote_amount, r.quote_status,
      r.payment_status, r.progress, ev.type, names, ev.date, ev.time, ev.venue, r.need_by, r.notes].map(cell).join(','));
  }
  const day = new Date().toISOString().slice(0, 10);
  return new Response('﻿' + lines.join('\r\n'), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="paperless-orders-${day}.csv"`, 'cache-control': 'no-store' } });
}


/// <reference types="@cloudflare/workers-types" />
// Admin side of the order system (Studio Manager). Every route here checks the admin session first (see requireAdmin
// in worker.ts). Catalogue, prices and promotions are in catalogue.ts.
import { needsDraft, orderItems } from './items';
import { DRAFT_REPLY_DAYS, DRAFT_WORKING_DAYS, workingDaysAfter, EVENT_TYPES, INCLUDED_REVISIONS, PAYMENT, isExpress, PROGRESS, REF_PATTERN, REQUEST_STATUSES, isCoupleEvent, normalisePhone, packageLabel, todayInMalaysia } from '../src/order/shared';
import { DEFAULT_TEMPLATES, PREVIOUS_DEFAULTS, draftReplyDays, type Template } from '../src/order/templates';
import { addOrderTask, openTaskCount, syncFileDeletionTask } from './checklist';
import { ensureReceiptNo, quotationPdf, receiptPdf } from './documents';
import { pendingReviewCount } from './reviews';
import { customPricing } from '../src/data/catalogue';
import { fileCounts, stageOf, syncStage } from './workflow';
import { HttpError, addEvent, cleanFileName, extFor, json, logActivity, newRef, nowIso, randomId, rateLimit, readJson, safeEqual, sha256, sniffType, visitorKey, type Env } from './lib';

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

/* ---------------- helpers ---------------- */

const note = (v: unknown, max = 1000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));
const r2 = (n: number) => Math.round(n * 100) / 100;
const money = (n: number | null | undefined) => `RM${n == null ? 0 : Number.isInteger(n) ? n : Number(n).toFixed(2)}`;
const amountOf = (o: Row): number | null => (o.type === 'custom' ? o.quote_amount : o.total);
const IN_WORK = ['Payment Confirmed', 'In Design', 'Draft Sent', 'Awaiting Customer Approval', 'Revision'];
const DONE = ['Completed', 'Delivered', 'Cancelled'];

/* ---------------- orders ---------------- */

const LIST_COLS = `ref, type, submitted_at, updated_at, name, phone, phone_norm, email, threads, design_code, design_name, colour, package, addons, total, estimate,
  original_total, discount, promotions, quote_amount, quote_status, payment_status, progress, is_new, need_by, deadline, draft_due, event,
  request_status, draft_sent_at, approval_status, revisions_used, final_approved_at, delivery, stage_manual, stage_manual_base, source`;

const listRow = (r: Row, paid: number, files?: { drafts: number; finals: number }) => {
  const ev = JSON.parse(r.event || '{}');
  return {
    ...r, phone_norm: undefined, event: undefined, stage_manual: undefined, stage_manual_base: undefined, stage: stageOf(r, files).stage,
    drafts: files?.drafts ?? 0, finals: files?.finals ?? 0,
    package: packageLabel(r.package), addons: JSON.parse(r.addons), promotions: JSON.parse(r.promotions || '[]'), delivery: JSON.parse(r.delivery || '{}'), is_new: !!r.is_new,
    event_type: ev.type ?? '', event_date: ev.date ?? '', event_names: ev.bride || ev.groom ? `${ev.bride} & ${ev.groom}` : ev.main ?? '', paid,
    express: isExpress(r.addons),
  };
};

async function paidByRef(env: Env) {
  const rows = await env.DB.prepare(`SELECT ref, SUM(CASE WHEN kind = 'refund' THEN -amount ELSE amount END) AS paid FROM payments GROUP BY ref`).all<Row>();
  return new Map(rows.results.map((r) => [r.ref, r2(r.paid)]));
}

/** GET /api/admin/orders — every submitted order (newest first), with what has been paid. */
export async function listOrders(env: Env) {
  const [rows, paid, files] = await Promise.all([
    env.DB.prepare(`SELECT ${LIST_COLS} FROM orders WHERE state = 'submitted' ORDER BY submitted_at DESC LIMIT 3000`).all<Row>(),
    paidByRef(env), fileCounts(env),
  ]);
  return json({ orders: rows.results.map((r) => listRow(r, paid.get(r.ref) ?? 0, files.get(r.ref))) });
}

export async function getOrder(env: Env, ref: string) {
  if (!REF_PATTERN.test(ref)) throw new HttpError(404, 'Order not found.');
  const o = await env.DB.prepare(`SELECT * FROM orders WHERE ref = ? AND state = 'submitted'`).bind(ref).first<Row>();
  if (!o) throw new HttpError(404, 'Order not found.');
  return o;
}

/** GET /api/admin/orders/:ref — everything about one order. Opening it clears the "New" mark. */
export async function orderDetail(env: Env, ref: string) {
  // Every admin change ends here, so this also keeps the workflow stage (and its history) up to date.
  if (REF_PATTERN.test(ref)) await syncStage(env, ref, 'admin');
  const o = await getOrder(env, ref);
  const [files, events, payments, customer] = await Promise.all([
    env.DB.prepare('SELECT id, kind, name, mime, size, created_at FROM files WHERE ref = ? ORDER BY created_at').bind(ref).all<Row>(),
    env.DB.prepare('SELECT at, actor, kind, value, message FROM events WHERE ref = ? ORDER BY id').bind(ref).all<Row>(),
    env.DB.prepare('SELECT id, kind, amount, received_on, method, note, created_at FROM payments WHERE ref = ? ORDER BY id').bind(ref).all<Row>(),
    env.DB.prepare('SELECT * FROM customers WHERE phone_norm = ?').bind(o.phone_norm).first<Row>(),
  ]);
  const items = await orderItems(env, ref);
  if (o.is_new) await env.DB.prepare('UPDATE orders SET is_new = 0 WHERE ref = ?').bind(ref).run();
  const { token_hash: _t, stage_manual: manual, ...rest } = o;
  const paid = r2(payments.results.reduce((s, p) => s + (p.kind === 'refund' ? -p.amount : p.amount), 0));
  return json({
    order: {
      ...rest, package: packageLabel(o.package), package_id: o.package, addons: JSON.parse(o.addons), price_lines: JSON.parse(o.price_lines), event: JSON.parse(o.event),
      custom: o.custom ? JSON.parse(o.custom) : null, is_new: !!o.is_new, promotions: JSON.parse(o.promotions || '[]'), revisions: JSON.parse(o.revisions || '[]'),
      delivery: JSON.parse(o.delivery || '{}'), paid, included_revisions: INCLUDED_REVISIONS, express: isExpress(o.addons),
      stage_manual: !!manual, cart: o.cart ? JSON.parse(o.cart) : null, details: o.details ? JSON.parse(o.details) : {},
    },
    items, files: files.results, events: events.results, payments: payments.results, customer: customer ?? null,
  });
}

/**
 * POST /api/admin/orders { you, pkg, price?, custom, ev, needBy?, notes? } — the studio records a CUSTOM order for a
 * customer who arranged it by direct message (owner, 2026-12-19). Details may be incomplete: only the name and phone
 * are required, everything else can be filled in later with Edit details. With an agreed price the order waits for
 * payment (the customer can pay and upload the receipt on Track Order with the order number and phone); without one
 * it starts as a request needing a quotation. Custom orders never go to AI generation.
 */
export async function createCustomOrder(req: Request, env: Env) {
  const body = await readJson(req);
  const s = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const errors: Record<string, string> = {};
  const you = { name: s(body.you?.name, 120), phone: s(body.you?.phone, 24), email: s(body.you?.email, 160), threads: s(body.you?.threads, 60) };
  if (you.name.length < 2) errors['you.name'] = 'Please enter the customer’s name.';
  if (!normalisePhone(you.phone)) errors['you.phone'] = 'Please enter a Malaysian mobile number (the customer needs it for Track Order).';
  if (you.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(you.email)) errors['you.email'] = 'This email address doesn’t look right.';
  if (you.threads) you.threads = '@' + you.threads.replace(/^@+/, '').toLowerCase();
  const pkg = ['image', 'video', 'video-image'].includes(body.pkg) ? body.pkg : '';
  if (!pkg) errors.pkg = 'Choose what they ordered.';
  let price: number | null = body.price === undefined || body.price === '' || body.price === null ? null : Number(body.price);
  if (price !== null && (!Number.isFinite(price) || price <= 0 || price > 100000)) errors.price = 'Enter the agreed price in RM, e.g. 45.';
  if (price !== null) price = r2(price);
  const ev: Record<string, string> = {};
  for (const k of ['type', 'bride', 'groom', 'main', 'bp', 'gp', 'date', 'time', 'venue', 'wording', 'colours', 'music'] as const) ev[k] = s(body.ev?.[k], k === 'wording' ? 3000 : k === 'venue' ? 600 : 300);
  if (ev.type && !(EVENT_TYPES as readonly string[]).includes(ev.type)) errors['ev.type'] = 'Choose an event type.';
  if (ev.date && !isDay(ev.date)) errors['ev.date'] = 'This date isn’t valid.';
  const needBy = s(body.needBy, 10);
  if (needBy && !isDay(needBy)) errors.needBy = 'This date isn’t valid.';
  ev.need = needBy;
  const custom = { desc: s(body.custom?.desc, 3000), theme: s(body.custom?.theme, 200), palette: s(body.custom?.palette, 200) };
  if (Object.keys(errors).length) throw new HttpError(422, Object.values(errors)[0], errors);

  let ref = '';
  for (let i = 0; i < 5 && !ref; i++) { const c = newRef(); if (!(await env.DB.prepare('SELECT 1 FROM orders WHERE ref = ?').bind(c).first())) ref = c; }
  if (!ref) throw new HttpError(503, 'Please try again.');
  const now = nowIso();
  const start = customPricing.packages[pkg] ?? 0;
  const label = packageLabel(pkg);
  const lines = [{ label: `Custom ${label} (${price !== null ? 'agreed price' : 'starting price'})`, amount: price ?? start }];
  const payment = price !== null ? PAYMENT.awaiting : PAYMENT.notRequired;
  const progress = price !== null ? 'Quotation Approved' : 'Quotation Pending';
  await env.DB.prepare(`INSERT INTO orders (ref, token_hash, state, type, created_at, updated_at, submitted_at, name, phone, phone_norm, email, threads,
      package, addons, price_lines, total, estimate, quote_amount, quote_note, quote_status, custom, event, need_by, deadline, payment_status, progress,
      notes, is_new, original_total, request_status, source)
    VALUES (?, ?, 'submitted', 'custom', ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'studio')`)
    .bind(ref, await sha256(randomId(24)), now, now, now, you.name, you.phone, normalisePhone(you.phone), you.email, you.threads,
      pkg, JSON.stringify(lines), price, start, price, price !== null ? 'Agreed with the studio by direct message' : null, price !== null ? 'approved' : null,
      JSON.stringify(custom), JSON.stringify(ev), needBy || null, needBy || null, payment, progress, s(body.notes, 5000), price, price !== null ? 'Approved' : 'Under Review').run();
  await addEvent(env, ref, 'admin', 'progress', `Custom order recorded by the studio (arranged by direct message)${price !== null ? ` · agreed price ${money(price)}` : ' · price not set yet'}`, progress);
  await logActivity(env, 'orders', `${ref}: custom order recorded for ${you.name}`, ref);
  return orderDetail(env, ref);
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
      // Pictures open in a locked-down page. PDFs and videos skip the sandbox because browsers won't show them inside one.
      ...(f.mime === 'application/pdf' || f.mime === 'video/mp4' ? {} : { 'content-security-policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox" }),
    },
  });
}

/** POST /api/admin/orders/:ref/files?kind=draft|final — the studio's own private files for an order (draft, final, PDF…). */
export async function uploadOrderFile(req: Request, env: Env, ref: string, url: URL) {
  await getOrder(env, ref);
  const kind = url.searchParams.get('kind');
  if (kind !== 'draft' && kind !== 'final') throw new HttpError(400, 'Unknown file type.');
  const max = 25 * 1024 * 1024;
  const buf = new Uint8Array(await req.arrayBuffer());
  if (!buf.length) throw new HttpError(400, 'This file is empty.');
  if (buf.length > max) throw new HttpError(413, 'This file is larger than 25 MB. Put large files on Google Drive and save the link instead.');
  const mime = sniffType(buf);
  if (!mime) throw new HttpError(415, 'Please upload a JPG, PNG, WebP, PDF or MP4 file.');
  const id = randomId(18), key = `orders/${ref}/${id}.${extFor(mime)}`;
  const name = cleanFileName(req.headers.get('x-file-name'), mime);
  await env.FILES.put(key, buf);
  await env.DB.prepare('INSERT INTO files (id, ref, kind, file_key, name, mime, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(id, ref, kind, key, name, mime, buf.length, nowIso()).run();
  await addEvent(env, ref, 'admin', 'file', `${kind === 'draft' ? 'Draft' : 'Final'} file added: ${name}`);
  return orderDetail(env, ref);
}

/* ---------------- updates ---------------- */

const PAY_ACTIONS: Record<string, string> = { confirmed: PAYMENT.confirmed, partial: PAYMENT.partial, issue: PAYMENT.issue, refunded: PAYMENT.refunded };

/**
 * POST /api/admin/orders/:ref/payment { status, note, amount?, receivedOn?, method? }
 * Only the studio confirms payments, by hand, after checking the money arrived. Confirmed and partly paid amounts
 * are recorded as payments (revenue); refunds are recorded as negative. A receipt alone never counts.
 */
export async function setPayment(req: Request, env: Env, ref: string) {
  const o = await getOrder(env, ref);
  const body = await readJson(req);
  // The original dashboard sent the status text itself; both forms are accepted.
  const key = Object.keys(PAY_ACTIONS).find((k) => k === body.status || PAY_ACTIONS[k] === body.status);
  if (!key) throw new HttpError(400, 'Choose Confirmed, Partially Paid, Payment Issue or Refunded.');
  const status = PAY_ACTIONS[key];
  const n = note(body.note);
  // No uploaded receipt is needed: customers may submit without one (Awaiting Payment) and the studio may check the
  // payment some other way (e.g. a receipt sent on Threads).
  if ((key === 'confirmed' || key === 'partial') && o.payment_status === PAYMENT.notRequired) throw new HttpError(409, 'The customer hasn’t approved a quotation yet.');
  const paidRow = await env.DB.prepare(`SELECT COALESCE(SUM(CASE WHEN kind = 'refund' THEN -amount ELSE amount END), 0) AS paid FROM payments WHERE ref = ?`).bind(ref).first<Row>();
  const paid = r2(paidRow?.paid ?? 0), due = amountOf(o) ?? 0;
  const day = isDay(body.receivedOn) ? body.receivedOn : todayInMalaysia();
  const method = note(body.method, 60) || 'DuitNow QR';
  let amount = body.amount === undefined || body.amount === '' ? null : Number(body.amount);
  if (amount !== null && (!Number.isFinite(amount) || amount <= 0 || amount > 100000)) throw new HttpError(400, 'Enter the amount in RM, e.g. 15.');
  if (amount !== null) amount = r2(amount);
  const stmts: D1PreparedStatement[] = [];
  const now = nowIso();
  if (key === 'confirmed') {
    const add = amount ?? r2(Math.max(0, due - paid));
    if (add > 0) stmts.push(env.DB.prepare('INSERT INTO payments (ref, kind, amount, received_on, method, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(ref, 'payment', add, day, method, n, now));
    amount = add;
  } else if (key === 'partial') {
    if (amount === null) throw new HttpError(400, 'Enter the amount that arrived.');
    stmts.push(env.DB.prepare('INSERT INTO payments (ref, kind, amount, received_on, method, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(ref, 'payment', amount, day, method, n, now));
  } else if (key === 'refunded') {
    if (paid <= 0) throw new HttpError(409, 'No payment has been recorded on this order, so there is nothing to refund.');
    const back = amount ?? paid;
    if (back > paid) throw new HttpError(400, `At most ${money(paid)} was paid on this order.`);
    stmts.push(env.DB.prepare('INSERT INTO payments (ref, kind, amount, received_on, method, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(ref, 'refund', back, day, method, n, now));
    amount = back;
  }
  const progress = key === 'confirmed' && ['Awaiting Payment', 'Awaiting Payment Verification', 'Quotation Approved', 'New Order'].includes(o.progress) ? 'Payment Confirmed' : o.progress;
  const requestStatus = o.type === 'custom' && key === 'confirmed' ? 'Converted to Order' : o.request_status;
  stmts.push(env.DB.prepare('UPDATE orders SET payment_status = ?, progress = ?, request_status = ?, updated_at = ? WHERE ref = ?').bind(status, progress, requestStatus, now, ref));
  await env.DB.batch(stmts);
  const amt = amount != null && key !== 'issue' ? ` · ${money(amount)}${key === 'refunded' ? ' refunded' : ' received'} ${day}` : '';
  await addEvent(env, ref, 'admin', 'payment', `${status}${amt}${n ? ' · ' + n : ''}`, status);
  if (progress !== o.progress) await addEvent(env, ref, 'admin', 'progress', `${o.progress} → ${progress}`, progress);
  await logActivity(env, 'payments', `${ref}: ${status}${amt}`, ref);
  // Payment confirmed: "Draft" for this order goes on the studio's checklist for today (only once per order), and the
  // order gets its receipt number. The receipt PDF is then on Track Order for the customer to download.
  if (key === 'confirmed' && o.progress !== 'Cancelled') {
    await addOrderTask(env, ref, 'draft');
    await ensureReceiptNo(env, o);
    // Express (first draft within 24 hours): the draft is due 24 hours from now, shown on the checklist and in Today.
    if (isExpress(o.addons) && !o.draft_sent_at) {
      const by = new Date(Date.now() + 24 * 3600_000);
      const byDay = todayInMalaysia(by);
      const byText = by.toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
      await env.DB.batch([
        env.DB.prepare('UPDATE orders SET draft_due = ? WHERE ref = ? AND (draft_due IS NULL OR draft_due > ?)').bind(byDay, ref, byDay),
        env.DB.prepare(`UPDATE tasks SET note = ? WHERE ref = ? AND kind = 'draft' AND done_at IS NULL`).bind(`⚡ Express: send the draft by ${byText}`, ref),
      ]);
      await addEvent(env, ref, 'system', 'progress', `⚡ Express: first draft due by ${byText}`);
    } else if (!o.draft_sent_at && !o.draft_due && await needsDraft(env, o)) {
      // Other orders: 2 working days. The customer sees this day on Track Order; the studio can change it (Edit).
      const by = workingDaysAfter(todayInMalaysia(), DRAFT_WORKING_DAYS);
      await env.DB.prepare('UPDATE orders SET draft_due = ? WHERE ref = ? AND draft_due IS NULL').bind(by, ref).run();
      await addEvent(env, ref, 'system', 'progress', `First draft due by ${by} (shown on Track Order)`);
    }
  }
  return orderDetail(env, ref);
}

/** POST /api/admin/orders/:ref/progress { progress, note } */
export async function setProgress(req: Request, env: Env, ref: string) {
  const o = await getOrder(env, ref);
  const body = await readJson(req);
  if (!(PROGRESS as readonly string[]).includes(body.progress)) throw new HttpError(400, 'Unknown progress status.');
  const n = note(body.note), now = nowIso();
  const extra: string[] = [], vals: unknown[] = [];
  if (body.progress === 'Draft Sent' && !o.draft_sent_at) { extra.push('draft_sent_at = ?'); vals.push(now); }
  if (body.progress === 'Awaiting Customer Approval') { extra.push('approval_status = ?'); vals.push('Awaiting approval'); }
  if ((body.progress === 'Completed' || body.progress === 'Delivered') && !o.final_approved_at) { extra.push('final_approved_at = ?', 'approval_status = ?'); vals.push(now, 'Approved'); }
  if (body.progress === 'Delivered') {
    const dl = JSON.parse(o.delivery || '{}');
    if (!dl.deliveredOn) { dl.deliveredOn = todayInMalaysia(); dl.status = 'Delivered'; dl.reminderOn ??= addDays(dl.deliveredOn, 5); dl.downloadBy ??= addDays(dl.deliveredOn, 7); }
    extra.push('delivery = ?'); vals.push(JSON.stringify(dl));
  }
  await env.DB.prepare(`UPDATE orders SET progress = ?, updated_at = ?${extra.map((e) => ', ' + e).join('')} WHERE ref = ?`).bind(body.progress, now, ...vals, ref).run();
  await addEvent(env, ref, 'admin', 'progress', `${o.progress} → ${body.progress}${n ? ' · ' + n : ''}`, body.progress);
  await logActivity(env, 'orders', `${ref}: ${o.progress} → ${body.progress}`, ref);
  return orderDetail(env, ref);
}

const addDays = (day: string, n: number) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** POST /api/admin/orders/:ref/notes { notes } — private notes, never shown to the customer. */
export async function setNotes(req: Request, env: Env, ref: string) {
  await getOrder(env, ref);
  const body = await readJson(req);
  const notes = typeof body.notes === 'string' ? body.notes.slice(0, 5000) : '';
  await env.DB.prepare('UPDATE orders SET notes = ?, updated_at = ? WHERE ref = ?').bind(notes, nowIso(), ref).run();
  await addEvent(env, ref, 'admin', 'note', 'Private notes updated');
  return orderDetail(env, ref);
}

/**
 * POST /api/admin/orders/:ref/details { you, ev, deadline, draftDue } — corrects customer and event details.
 * The agreed price never changes here. Every change is written to the order's history.
 */
export async function setDetails(req: Request, env: Env, ref: string) {
  const o = await getOrder(env, ref);
  const body = await readJson(req);
  const s = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const errors: Record<string, string> = {};
  const you = { name: s(body.you?.name, 120), phone: s(body.you?.phone, 24), email: s(body.you?.email, 160), threads: s(body.you?.threads, 60) };
  if (you.name.length < 2) errors['you.name'] = 'Please enter the name.';
  if (!normalisePhone(you.phone)) errors['you.phone'] = 'Please enter a Malaysian mobile number.';
  if (you.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(you.email)) errors['you.email'] = 'This email address doesn’t look right.';
  const old = JSON.parse(o.event);
  const ev = { ...old };
  for (const k of ['type', 'bride', 'groom', 'main', 'bp', 'gp', 'date', 'time', 'venue', 'wording', 'colours', 'music'] as const) if (typeof body.ev?.[k] === 'string') ev[k] = s(body.ev[k], k === 'wording' ? 3000 : k === 'venue' ? 600 : 300);
  if (ev.type && !(EVENT_TYPES as readonly string[]).includes(ev.type)) errors['ev.type'] = 'Choose an event type.';
  if (ev.date && !isDay(ev.date)) errors['ev.date'] = 'This date isn’t valid.';
  const deadline = body.deadline ? (isDay(body.deadline) ? body.deadline : (errors.deadline = 'This date isn’t valid.', null)) : null;
  const draftDue = body.draftDue ? (isDay(body.draftDue) ? body.draftDue : (errors.draftDue = 'This date isn’t valid.', null)) : null;
  if (Object.keys(errors).length) throw new HttpError(422, Object.values(errors)[0], errors);

  const diffs: string[] = [];
  const cmp = (label: string, a: unknown, b: unknown) => { if ((a ?? '') !== (b ?? '')) diffs.push(`${label}: “${a ?? ''}” → “${b ?? ''}”`); };
  cmp('Name', o.name, you.name); cmp('Phone', o.phone, you.phone); cmp('Email', o.email, you.email); cmp('Threads', o.threads, you.threads);
  for (const k of Object.keys(ev)) cmp(`Event ${k}`, old[k], ev[k]);
  cmp('Delivery deadline', o.deadline, deadline); cmp('Draft due', o.draft_due, draftDue);
  if (!diffs.length) return orderDetail(env, ref);
  await env.DB.prepare('UPDATE orders SET name = ?, phone = ?, phone_norm = ?, email = ?, threads = ?, event = ?, deadline = ?, draft_due = ?, updated_at = ? WHERE ref = ?')
    .bind(you.name, you.phone, normalisePhone(you.phone), you.email, you.threads, JSON.stringify(ev), deadline, draftDue, nowIso(), ref).run();
  await addEvent(env, ref, 'admin', 'edit', `Details corrected: ${diffs.join(' · ')}`.slice(0, 1500));
  await logActivity(env, 'orders', `${ref}: details edited (${diffs.length} change${diffs.length === 1 ? '' : 's'})`, ref);
  return orderDetail(env, ref);
}

/** Records that the studio sent the (updated) draft: the customer's 3 days to reply on Track Order start now. */
export async function markDraftSent(env: Env, o: Row, now = nowIso()) {
  // draft_round_at: when this draft was sent (the customer's 3 days to reply on Track Order start then).
  await env.DB.prepare(`UPDATE orders SET draft_sent_at = ?, draft_round_at = ?, approval_status = 'Awaiting approval', final_approved_at = NULL, progress = CASE WHEN progress IN ('Payment Confirmed', 'In Design', 'Revision', 'Draft Sent', 'Completed') THEN 'Awaiting Customer Approval' ELSE progress END, updated_at = ? WHERE ref = ?`)
    .bind(o.draft_sent_at ?? now, now, now, o.ref).run();
  return o.draft_sent_at ? 'Updated draft sent to the customer' : 'First draft sent to the customer';
}

/**
 * POST /api/admin/orders/:ref/revision { action, text?, link? }
 * Tracks the studio's process: draft first → customer approval → 2 minor revisions → final delivery.
 * Extra revisions are only counted and shown; nothing is ever charged automatically.
 */
export async function setRevision(req: Request, env: Env, ref: string) {
  const o = await getOrder(env, ref);
  const body = await readJson(req);
  const now = nowIso();
  const list = JSON.parse(o.revisions || '[]') as { at: string; text: string }[];
  let msg = '';
  switch (body.action) {
    case 'draft-sent': {
      // The draft is a link (Google Drive, Canva…; owner, 2026-12-24) and/or files under Files → Drafts. Without either
      // the customer would see an empty draft while their 3 days run, so it is refused.
      if (['Delivered', 'Cancelled'].includes(o.progress)) throw new HttpError(409, `This order is ${o.progress}, so the customer won’t see a draft. Change its progress first.`);
      const dl = JSON.parse(o.delivery || '{}');
      const link = body.link === undefined ? dl.links?.draft ?? '' : note(body.link, 500);
      if (link && !/^https:\/\/[^\s]+$/.test(link)) throw new HttpError(422, 'The draft link must start with https://', { link: 'The link must start with https://' });
      if (!link && !(await env.DB.prepare(`SELECT 1 AS x FROM files WHERE ref = ? AND kind = 'draft' LIMIT 1`).bind(ref).first())) {
        throw new HttpError(422, 'Paste the draft link first, or upload the draft under Files. Otherwise the customer sees nothing.', { link: 'Paste the draft link, or upload a file.' });
      }
      if (link !== (dl.links?.draft ?? '')) await env.DB.prepare('UPDATE orders SET delivery = ? WHERE ref = ?').bind(JSON.stringify({ ...dl, links: { ...dl.links, draft: link } }), ref).run();
      msg = await markDraftSent(env, o, now) + (link ? ` · ${link}` : '');
      break;
    }
    case 'request': {
      const text = note(body.text, 1000);
      if (!text) throw new HttpError(400, 'Write what the customer asked to change.');
      list.push({ at: now, text });
      await env.DB.prepare(`UPDATE orders SET revisions = ?, revisions_used = ?, approval_status = 'Revision requested', progress = 'Revision', updated_at = ? WHERE ref = ?`)
        .bind(JSON.stringify(list), list.length, now, ref).run();
      msg = `Revision ${list.length} requested${list.length > INCLUDED_REVISIONS ? ` (beyond the ${INCLUDED_REVISIONS} included; nothing charged automatically)` : ''}: ${text}`;
      break;
    }
    case 'undo-request':
      if (!list.length) throw new HttpError(409, 'There is no revision to remove.');
      list.pop();
      await env.DB.prepare('UPDATE orders SET revisions = ?, revisions_used = ?, updated_at = ? WHERE ref = ?').bind(JSON.stringify(list), list.length, now, ref).run();
      msg = 'Last revision request removed (entered by mistake)';
      break;
    case 'approved':
      await env.DB.prepare(`UPDATE orders SET final_approved_at = ?, approval_status = 'Approved', progress = CASE WHEN progress IN ('Draft Sent', 'Awaiting Customer Approval', 'Revision') THEN 'Completed' ELSE progress END, updated_at = ? WHERE ref = ?`)
        .bind(now, now, ref).run();
      msg = 'Customer approved the final design';
      break;
    default: throw new HttpError(400, 'Unknown action.');
  }
  await addEvent(env, ref, 'admin', 'revision', msg);
  await logActivity(env, 'orders', `${ref}: ${msg}`, ref);
  return orderDetail(env, ref);
}

/** POST /api/admin/orders/:ref/delivery { links, status, deliveredOn, downloadBy, reminderOn } */
export async function setDelivery(req: Request, env: Env, ref: string) {
  const o = await getOrder(env, ref);
  const body = await readJson(req);
  const link = (v: unknown, field: string, errors: Record<string, string>) => {
    const s = note(v, 500);
    if (s && !/^https:\/\/[^\s]+$/.test(s)) errors[field] = 'Links must start with https://';
    return s;
  };
  const errors: Record<string, string> = {};
  const links = {
    drive: link(body.links?.drive, 'drive', errors), draft: JSON.parse(o.delivery || '{}').links?.draft ?? '' /* set with the draft, see setRevision */, image: link(body.links?.image, 'image', errors),
    video: link(body.links?.video, 'video', errors), pdf: link(body.links?.pdf, 'pdf', errors), site: link(body.links?.site, 'site', errors),
  };
  const status = ['Not started', 'Draft shared', 'Ready to deliver', 'Delivered', 'Files removed'].includes(body.status) ? body.status : 'Not started';
  const deliveredOn = isDay(body.deliveredOn) ? body.deliveredOn : status === 'Delivered' ? todayInMalaysia() : '';
  const dl = {
    links, status, deliveredOn,
    downloadBy: isDay(body.downloadBy) ? body.downloadBy : deliveredOn ? addDays(deliveredOn, 7) : '',
    reminderOn: isDay(body.reminderOn) ? body.reminderOn : deliveredOn ? addDays(deliveredOn, 5) : '',
  };
  if (Object.keys(errors).length) throw new HttpError(422, Object.values(errors)[0], errors);
  const progress = status === 'Delivered' && o.progress !== 'Delivered' && o.progress !== 'Cancelled' ? 'Delivered' : o.progress;
  await env.DB.prepare('UPDATE orders SET delivery = ?, progress = ?, updated_at = ? WHERE ref = ?').bind(JSON.stringify(dl), progress, nowIso(), ref).run();
  await addEvent(env, ref, 'admin', 'delivery', `Delivery: ${status}${deliveredOn ? ` · delivered ${deliveredOn}, files to be saved by ${dl.downloadBy}` : ''}`);
  await syncFileDeletionTask(env, ref, status, dl.downloadBy);
  if (progress !== o.progress) await addEvent(env, ref, 'admin', 'progress', `${o.progress} → ${progress}`, progress);
  return orderDetail(env, ref);
}

/** POST /api/admin/orders/:ref/message { text } — records a message sent or received on Threads (communication history). */
export async function logMessage(req: Request, env: Env, ref: string) {
  await getOrder(env, ref);
  const body = await readJson(req);
  const text = note(body.text, 1500);
  if (!text) throw new HttpError(400, 'Write the message or a short summary.');
  await addEvent(env, ref, 'admin', 'message', `${body.direction === 'in' ? 'Customer said' : 'Message sent on Threads'}: ${text}`);
  return orderDetail(env, ref);
}

/** POST /api/admin/orders/:ref/request-status { status } — custom request stage. */
export async function setRequestStatus(req: Request, env: Env, ref: string) {
  const o = await getOrder(env, ref);
  if (o.type !== 'custom') throw new HttpError(400, 'Only custom requests have a request stage.');
  const body = await readJson(req);
  if (!(REQUEST_STATUSES as readonly string[]).includes(body.status)) throw new HttpError(400, 'Unknown stage.');
  const cancel = body.status === 'Rejected' && o.progress !== 'Cancelled';
  await env.DB.prepare(`UPDATE orders SET request_status = ?, progress = CASE WHEN ? THEN 'Cancelled' ELSE progress END, updated_at = ? WHERE ref = ?`).bind(body.status, cancel ? 1 : 0, nowIso(), ref).run();
  await addEvent(env, ref, 'admin', 'request', `Request stage: ${o.request_status ?? 'New Request'} → ${body.status}${cancel ? ' (order cancelled)' : ''}`);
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
  const validUntil = new Date(Date.now() + 3 * 86400_000).toISOString();
  await env.DB.prepare(`UPDATE orders SET quote_amount = ?, quote_note = ?, quote_valid_until = ?, quote_status = 'sent', request_status = 'Quotation Sent', progress = 'Quotation Sent', original_total = ?, updated_at = ? WHERE ref = ?`)
    .bind(amount, note(body.note), validUntil, amount, nowIso(), ref).run();
  await addEvent(env, ref, 'admin', 'progress', `Quotation RM${amount} set · Quotation Sent`, 'Quotation Sent');
  await logActivity(env, 'orders', `${ref}: quotation ${money(amount)} set`, ref);
  return orderDetail(env, ref);
}

/** POST /api/admin/orders/:ref/quote-approve — when the customer approved on Threads instead of Track Order. */
export async function approveQuoteAsAdmin(env: Env, ref: string) {
  const o = await getOrder(env, ref);
  if (o.type !== 'custom' || o.quote_status !== 'sent') throw new HttpError(409, 'Set and send a quotation first.');
  await env.DB.prepare(`UPDATE orders SET quote_status = 'approved', request_status = 'Approved', total = quote_amount, payment_status = ?, progress = 'Quotation Approved', updated_at = ? WHERE ref = ?`)
    .bind(PAYMENT.awaiting, nowIso(), ref).run();
  await addEvent(env, ref, 'admin', 'progress', `Quotation RM${o.quote_amount} marked approved by admin`, 'Quotation Approved');
  return orderDetail(env, ref);
}

/**
 * GET /api/admin/orders/:ref/receipt | quotation — the same PDF the customer gets on Track Order, to send by hand.
 * Opens in the browser; ?download=1 saves it.
 */
export async function orderDocument(env: Env, ref: string, kind: 'receipt' | 'quotation', url: URL) {
  const o = await getOrder(env, ref);
  const inline = !url.searchParams.get('download');
  return kind === 'receipt' ? receiptPdf(env, o, url.origin, inline) : quotationPdf(env, o, url.origin, inline);
}

/** GET /api/admin/export.csv — every submitted order, for the studio's own records. */
export async function exportCsv(env: Env) {
  const day = new Date().toISOString().slice(0, 10);
  return csvResponse(await ordersCsv(env), `paperless-orders-${day}.csv`);
}

const csvResponse = (text: string, name: string) =>
  new Response(text, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${name}"`, 'cache-control': 'no-store' } });
// Cells starting with = + - @ are prefixed so spreadsheet apps don't run them as formulas.
const cell = (v: unknown) => { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

/** Every submitted order as a spreadsheet (CSV, opens in Excel / Google Sheets / Numbers). */
async function ordersCsv(env: Env) {
  const [rows, paid] = await Promise.all([env.DB.prepare(`SELECT * FROM orders WHERE state = 'submitted' ORDER BY submitted_at`).all<Row>(), paidByRef(env)]);
  const cols = ['ref', 'submitted_at', 'type', 'name', 'phone', 'email', 'threads', 'design_code', 'design_name', 'colour', 'package', 'addons', 'original_price', 'discount', 'promotion', 'agreed_price',
    'quote_amount', 'quote_status', 'paid', 'payment_status', 'progress', 'event_type', 'names', 'event_date', 'event_time', 'venue', 'need_by', 'deadline', 'revisions_used', 'notes'];
  const lines = [cols.join(',')];
  for (const r of rows.results) {
    const ev = JSON.parse(r.event);
    const names = ev.bride || ev.groom ? `${ev.bride} & ${ev.groom}` : ev.main;
    lines.push([r.ref, r.submitted_at, r.type, r.name, r.phone, r.email, r.threads, r.design_code, r.design_name, r.colour, packageLabel(r.package), JSON.parse(r.addons).join(' + '),
      r.original_total, r.discount, JSON.parse(r.promotions || '[]').map((p: Row) => p.name).join(' + '), r.total, r.quote_amount, r.quote_status, paid.get(r.ref) ?? 0,
      r.payment_status, r.progress, ev.type, names, ev.date, ev.time, ev.venue, r.need_by, r.deadline, r.revisions_used, r.notes].map(cell).join(','));
  }
  return '﻿' + lines.join('\r\n');
}

/** Money in and out: every payment, refund and expense, one per line. */
async function moneyCsv(env: Env) {
  const [pays, exps] = await env.DB.batch([
    env.DB.prepare(`SELECT p.*, o.name FROM payments p LEFT JOIN orders o ON o.ref = p.ref ORDER BY p.received_on, p.id`),
    env.DB.prepare('SELECT * FROM expenses ORDER BY spent_on, id'),
  ]);
  const lines = ['date,type,order,customer,description,method,amount,note'];
  const all = [
    ...(pays.results as Row[]).map((p) => [p.received_on, p.kind === 'refund' ? 'refund' : 'payment', p.ref, p.name, '', p.method, p.kind === 'refund' ? -p.amount : p.amount, p.note]),
    ...(exps.results as Row[]).map((e) => [e.spent_on, 'expense', '', '', `${e.category}: ${e.description}`, '', -e.amount, e.note]),
  ].sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  for (const r of all) lines.push(r.map(cell).join(','));
  return '﻿' + lines.join('\r\n');
}

/* ---------------- backups ---------------- */

const BACKUP_NAME = /^(\d{4}-\d{2}-\d{2})-(orders|money)\.csv$/;
const KEEP_BACKUPS = 12;

/**
 * Saves the orders and the money records as two spreadsheets in private storage (backups/DATE-orders.csv and
 * backups/DATE-money.csv). Done automatically on the 1st of every month; the newest 12 backups are kept.
 */
export async function makeBackup(env: Env, date = todayInMalaysia()) {
  const [orders, money] = await Promise.all([ordersCsv(env), moneyCsv(env)]);
  const at = nowIso();
  await Promise.all([
    env.FILES.put(`backups/${date}-orders.csv`, orders, { metadata: { at, size: orders.length } }),
    env.FILES.put(`backups/${date}-money.csv`, money, { metadata: { at, size: money.length } }),
  ]);
  const dates = [...new Set((await listBackupKeys(env)).map((k) => BACKUP_NAME.exec(k.name.slice(8))?.[1]).filter(Boolean) as string[])].sort().reverse();
  for (const old of dates.slice(KEEP_BACKUPS)) await Promise.all(['orders', 'money'].map((k) => env.FILES.delete(`backups/${old}-${k}.csv`)));
}

async function listBackupKeys(env: Env) {
  const keys: KVNamespaceListKey<{ at?: string; size?: number }>[] = [];
  let cursor: string | undefined;
  do { const r = await env.FILES.list<{ at?: string; size?: number }>({ prefix: 'backups/', cursor }); keys.push(...r.keys); cursor = r.list_complete ? undefined : r.cursor; } while (cursor);
  return keys;
}

/** The 1st of the month (Malaysia time), once: the monthly backup. */
export async function monthlyBackup(env: Env) {
  const today = todayInMalaysia();
  if (!today.endsWith('-01') || (await env.FILES.get(`backups/${today}-orders.csv`, 'stream').then((r) => { r?.cancel(); return !!r; }))) return;
  await makeBackup(env, today);
  await logActivity(env, 'backups', `Monthly backup saved (${today})`);
  await backupReminder(env, today);
}

/**
 * Owner, 2026-12-17: keep an own copy. On the 1st, after the backup, "Save this month's backup to Google Drive"
 * goes on the owner's checklist for that day (once a month); the morning summary counts it with the other open tasks.
 */
export async function backupReminder(env: Env, today = todayInMalaysia()) {
  const key = `backup_task:${today.slice(0, 7)}`;
  const r = await env.DB.prepare(`INSERT OR IGNORE INTO meta (key, value) VALUES (?, ?)`).bind(key, nowIso()).run();
  if (!r.meta?.changes) return false;
  await env.DB.prepare(`INSERT INTO tasks (kind, ref, title, note, due, created_at) VALUES ('own', NULL, ?, ?, ?, ?)`)
    .bind('Save this month’s backup to Google Drive', 'Finance → Backups → Download both files (orders + money), then upload them to your own Google Drive.', today, nowIso()).run();
  return true;
}

/** GET /api/admin/backups */
export async function listBackups(env: Env) {
  const keys = await listBackupKeys(env);
  const backups = keys.map((k) => ({ name: k.name.slice(8), at: k.metadata?.at ?? '', size: k.metadata?.size ?? 0 })).filter((b) => BACKUP_NAME.test(b.name))
    .sort((a, b) => b.name.localeCompare(a.name));
  return json({ backups });
}

/** POST /api/admin/backups — back up now. */
export async function backupNow(env: Env) {
  await makeBackup(env);
  await logActivity(env, 'backups', 'Backup saved (Back up now)');
  return listBackups(env);
}

/** GET /api/admin/backups/:name */
export async function downloadBackup(env: Env, name: string) {
  if (!BACKUP_NAME.test(name)) throw new HttpError(404, 'Backup not found.');
  const text = await env.FILES.get(`backups/${name}`);
  if (text == null) throw new HttpError(404, 'Backup not found.');
  return csvResponse(text, `paperless-${name}`);
}

/* ---------------- customers ---------------- */

/** GET /api/admin/customers — one profile per phone number, built from the orders (no duplicates). */
export async function listCustomers(env: Env) {
  const [orders, extra, paid] = await Promise.all([
    env.DB.prepare(`SELECT ref, submitted_at, name, phone, phone_norm, email, threads, progress, design_code, type FROM orders WHERE state = 'submitted' ORDER BY submitted_at`).all<Row>(),
    env.DB.prepare('SELECT * FROM customers').all<Row>(),
    paidByRef(env),
  ]);
  const byPhone = new Map<string, Row>();
  for (const o of orders.results) {
    const c = byPhone.get(o.phone_norm) ?? { phone_norm: o.phone_norm, orders: 0, spent: 0, refs: [] as string[] };
    // The latest order's details are the most up to date.
    Object.assign(c, { name: o.name, phone: o.phone, email: o.email || c.email || '', threads: o.threads || c.threads || '', last_order: o.submitted_at, first_order: c.first_order ?? o.submitted_at });
    c.orders++; c.refs.push(o.ref); c.spent = r2(c.spent + (paid.get(o.ref) ?? 0));
    byPhone.set(o.phone_norm, c);
  }
  for (const e of extra.results) {
    const c = byPhone.get(e.phone_norm);
    if (!c) continue;
    if (e.name) c.name = e.name; if (e.email) c.email = e.email; if (e.threads) c.threads = e.threads;
    c.notes = e.notes;
  }
  return json({ customers: [...byPhone.values()].sort((a, b) => b.last_order.localeCompare(a.last_order)) });
}

/** POST /api/admin/customers/:phone { name, email, threads, notes } — the studio's own details and notes for a customer. */
export async function saveCustomer(req: Request, env: Env, phone: string) {
  const p = normalisePhone(phone);
  if (!p) throw new HttpError(404, 'Customer not found.');
  if (!(await env.DB.prepare(`SELECT 1 FROM orders WHERE phone_norm = ? AND state = 'submitted'`).bind(p).first())) throw new HttpError(404, 'Customer not found.');
  const body = await readJson(req);
  if (body.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(body.email))) throw new HttpError(422, 'This email address doesn’t look right.');
  await env.DB.prepare(`INSERT INTO customers (phone_norm, name, email, threads, notes, updated_at) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(phone_norm) DO UPDATE SET name = excluded.name, email = excluded.email, threads = excluded.threads, notes = excluded.notes, updated_at = excluded.updated_at`)
    .bind(p, note(body.name, 120), note(body.email, 160), note(body.threads, 60), note(body.notes, 5000), nowIso()).run();
  await logActivity(env, 'customers', `Customer ${note(body.name, 120) || p} updated`);
  return json({ ok: true });
}

/* ---------------- finance ---------------- */

/** GET /api/admin/finance — money in and out, month by month, and every payment and expense. */
export async function finance(env: Env) {
  const [pays, exps, orders] = await env.DB.batch([
    env.DB.prepare(`SELECT p.*, o.name, o.design_code, o.type FROM payments p LEFT JOIN orders o ON o.ref = p.ref ORDER BY p.received_on DESC, p.id DESC`),
    env.DB.prepare('SELECT * FROM expenses ORDER BY spent_on DESC, id DESC'),
    env.DB.prepare(`SELECT ref, type, total, quote_amount, original_total, discount, promotions, payment_status, progress, submitted_at, design_code, design_name, package, addons, cart FROM orders WHERE state = 'submitted'`),
  ]);
  const paid = await paidByRef(env);
  // Best sellers: paid orders only (confirmed or part-paid), what was bought and the money received for it.
  // Since the new products (expansion Phase 5) also: invitation category, package, products and their divisions.
  const [cats, invDesigns, items, prods, divs] = await env.DB.batch([
    env.DB.prepare('SELECT slug, name FROM categories'), env.DB.prepare('SELECT code, category FROM designs'),
    env.DB.prepare(`SELECT i.ref, i.name, i.product, i.design_code, i.design_name, i.price, i.in_bundle FROM order_items i JOIN orders o ON o.ref = i.ref WHERE o.state = 'submitted' ORDER BY i.pos`),
    env.DB.prepare('SELECT slug, division FROM products'), env.DB.prepare('SELECT slug, name FROM divisions'),
  ]);
  const catName = new Map((cats.results as Row[]).map((c) => [c.slug, c.name as string]));
  const designCat = new Map((invDesigns.results as Row[]).map((d) => [d.code, catName.get(d.category) ?? d.category]));
  const divName = new Map((divs.results as Row[]).map((d) => [d.slug, d.name as string]));
  const prodDiv = new Map((prods.results as Row[]).map((p) => [p.slug, divName.get(p.division) ?? p.division]));
  const itemsOf = new Map<string, Row[]>();
  for (const i of items.results as Row[]) itemsOf.set(i.ref, [...(itemsOf.get(i.ref) ?? []), i]);
  const invitationsName = divName.get('invitations') ?? 'Invitations';
  const sales = (orders.results as Row[]).filter((o) => o.progress !== 'Cancelled' && (o.payment_status === PAYMENT.confirmed || o.payment_status === PAYMENT.partial))
    .map((o) => {
      const its = itemsOf.get(o.ref) ?? [];
      const invite = o.type === 'custom' || o.package !== 'products';
      const cart = o.cart ? JSON.parse(o.cart) : null;
      return {
        month: (o.submitted_at || '').slice(0, 7),
        design: !invite ? 'No invitation' : o.design_code ? `${o.design_code} ${o.design_name ?? ''}`.trim() : 'Custom design',
        package: packageLabel(o.package), addons: JSON.parse(o.addons || '[]') as string[], amount: paid.get(o.ref) ?? amountOf(o) ?? 0,
        category: !invite ? '' : o.type === 'custom' ? 'Custom design' : designCat.get(o.design_code) ?? '',
        bundle: (cart?.bundle?.name as string) ?? '',
        products: its.map((i) => i.name as string),
        // Made-to-order products have no design of their own (design-first ordering): only Canva designs are ranked.
        productDesigns: its.filter((i) => i.design_code).map((i) => `${i.design_code} ${i.design_name ?? ''}`.trim()),
        divisions: [...new Set([...(invite ? [invitationsName] : []), ...its.map((i) => prodDiv.get(i.product) ?? 'Other')])],
      };
    });
  const months = new Map<string, { month: string; revenue: number; refunds: number; expenses: number; discounts: number; orders: number }>();
  const m = (k: string) => { if (!months.has(k)) months.set(k, { month: k, revenue: 0, refunds: 0, expenses: 0, discounts: 0, orders: 0 }); return months.get(k)!; };
  for (const p of pays.results as Row[]) { const x = m(p.received_on.slice(0, 7)); if (p.kind === 'refund') x.refunds = r2(x.refunds + p.amount); else x.revenue = r2(x.revenue + p.amount); }
  for (const e of exps.results as Row[]) { const x = m(e.spent_on.slice(0, 7)); x.expenses = r2(x.expenses + e.amount); }
  let pending = 0, pendingCount = 0, discounts = 0, originalValue = 0, agreedValue = 0;
  const byPromo = new Map<string, { name: string; orders: number; saved: number }>();
  for (const o of orders.results as Row[]) {
    const x = m((o.submitted_at || '').slice(0, 7)); x.orders++;
    if (o.progress === 'Cancelled') continue;
    if (o.payment_status === PAYMENT.pending || o.payment_status === PAYMENT.partial) { pending = r2(pending + (amountOf(o) ?? 0)); pendingCount++; }
    if (o.payment_status === PAYMENT.confirmed || o.payment_status === PAYMENT.partial) {
      discounts = r2(discounts + (o.discount || 0)); x.discounts = r2(x.discounts + (o.discount || 0));
      originalValue = r2(originalValue + (o.original_total ?? amountOf(o) ?? 0)); agreedValue = r2(agreedValue + (amountOf(o) ?? 0));
      for (const p of JSON.parse(o.promotions || '[]') as Row[]) {
        const b = byPromo.get(p.id) ?? { name: p.name, orders: 0, saved: 0 };
        b.orders++; b.saved = r2(b.saved + p.saved); byPromo.set(p.id, b);
      }
    }
  }
  const list = [...months.values()].sort((a, b) => b.month.localeCompare(a.month)).map((x) => ({ ...x, net: r2(x.revenue - x.refunds - x.expenses) }));
  const sum = (k: 'revenue' | 'refunds' | 'expenses') => r2(list.reduce((s, x) => s + x[k], 0));
  return json({
    months: list, payments: pays.results, expenses: exps.results, promotions: [...byPromo.values()], sales,
    totals: { revenue: sum('revenue'), refunds: sum('refunds'), expenses: sum('expenses'), net: r2(sum('revenue') - sum('refunds') - sum('expenses')), pending, pendingCount, discounts, originalValue, agreedValue },
  });
}

export const EXPENSE_CATEGORIES = ['Software & apps', 'Fonts & assets', 'Advertising', 'Equipment', 'Internet & phone', 'Fees', 'Other'];

/** POST /api/admin/expenses { spentOn, category, description, amount, note } */
export async function addExpense(req: Request, env: Env) {
  const body = await readJson(req);
  const amount = Number(body.amount);
  if (!isDay(body.spentOn)) throw new HttpError(422, 'Choose the date.', { spentOn: 'Choose the date.' });
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) throw new HttpError(422, 'Enter the amount in RM.', { amount: 'Enter the amount in RM.' });
  const description = note(body.description, 200);
  if (!description) throw new HttpError(422, 'Describe the expense.', { description: 'Describe the expense.' });
  const category = EXPENSE_CATEGORIES.includes(body.category) ? body.category : 'Other';
  await env.DB.prepare('INSERT INTO expenses (spent_on, category, description, amount, note, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(body.spentOn, category, description, r2(amount), note(body.note, 500), nowIso()).run();
  await logActivity(env, 'finance', `Expense added: ${description} ${money(r2(amount))} (${body.spentOn})`);
  return finance(env);
}

/** POST /api/admin/expenses/:id/delete */
export async function deleteExpense(env: Env, id: string) {
  const row = await env.DB.prepare('SELECT * FROM expenses WHERE id = ?').bind(Number(id)).first<Row>();
  if (!row) throw new HttpError(404, 'Expense not found.');
  await env.DB.prepare('DELETE FROM expenses WHERE id = ?').bind(Number(id)).run();
  await logActivity(env, 'finance', `Expense removed: ${row.description} ${money(row.amount)} (${row.spent_on})`);
  return finance(env);
}

/* ---------------- overview, notifications, activity ---------------- */

/** Things that need the studio's attention, newest first. */
async function notifications(env: Env, orders: Row[]) {
  const today = todayInMalaysia(), soon = addDays(today, 3);
  const out: { kind: string; tone: 'urgent' | 'info' | 'warn'; text: string; ref?: string; at: string }[] = [];
  for (const o of orders) {
    const ev = JSON.parse(o.event || '{}');
    const open = !DONE.includes(o.progress);
    if (o.is_new) out.push({ kind: o.type === 'custom' ? 'request' : 'order', tone: 'info', text: o.type === 'custom' ? `New custom request from ${o.name}` : `New order from ${o.name} · ${o.design_code ?? ''}`, ref: o.ref, at: o.updated_at });
    if (o.payment_status === PAYMENT.pending && o.progress !== 'Cancelled') out.push({ kind: 'receipt', tone: 'warn', text: `Receipt to verify · ${o.name} · ${money(amountOf(o))}`, ref: o.ref, at: o.updated_at });
    const due = o.deadline || o.need_by;
    if (open && due && due < today) out.push({ kind: 'overdue', tone: 'urgent', text: `Overdue · ${o.name} needed it by ${due}`, ref: o.ref, at: due + 'T00:00:00.000Z' });
    else if (open && due && due <= soon) out.push({ kind: 'deadline', tone: 'warn', text: `Deadline ${due === today ? 'today' : due} · ${o.name}`, ref: o.ref, at: due + 'T00:00:00.000Z' });
    if (open && o.draft_due && o.draft_due <= today && !o.draft_sent_at && o.progress !== 'Quotation Pending') out.push({ kind: 'draft', tone: 'warn', text: `Draft due ${o.draft_due} · ${o.name}`, ref: o.ref, at: o.draft_due + 'T00:00:00.000Z' });
    // Studio rule (owner, 2026-12-23; was 24 hours): no reply within 3 days of the draft = approved, prepare the final.
    const sentAt = o.draft_round_at || o.draft_sent_at; // the latest draft (an updated draft starts a new 3 days)
    if (o.progress === 'Awaiting Customer Approval' && sentAt && Date.now() - Date.parse(sentAt) > DRAFT_REPLY_DAYS * 86400_000) out.push({ kind: 'approval', tone: 'warn', text: `No reply from ${o.name} ${DRAFT_REPLY_DAYS} days after the draft · take it as approved, prepare the final`, ref: o.ref, at: sentAt });
    if (o.type === 'custom' && o.progress === 'Quotation Approved' && o.payment_status === PAYMENT.awaiting) out.push({ kind: 'approval', tone: 'info', text: `${o.name} approved the quotation · waiting for payment`, ref: o.ref, at: o.updated_at });
    const dl = JSON.parse(o.delivery || '{}');
    if (dl.status === 'Delivered' && dl.downloadBy && dl.downloadBy <= today && o.progress !== 'Cancelled') out.push({ kind: 'files', tone: dl.downloadBy < today ? 'urgent' : 'warn', text: `${dl.downloadBy === today ? 'Day 7 today' : `7 days ended ${dl.downloadBy}`} · delete ${o.name}’s files from Google Drive`, ref: o.ref, at: dl.downloadBy + 'T00:00:00.000Z' });
    if (ev.date && open && ev.date >= today && ev.date <= soon) out.push({ kind: 'event', tone: 'info', text: `Event on ${ev.date} · ${o.name}`, ref: o.ref, at: ev.date + 'T00:00:00.000Z' });
  }
  const promos = await env.DB.prepare('SELECT id, data FROM promotions WHERE enabled = 1 AND archived = 0').all<Row>();
  for (const r of promos.results) {
    const p = JSON.parse(r.data);
    if (p.endAt && Date.parse(p.endAt) > Date.now() && Date.parse(p.endAt) - Date.now() < 3 * 86400_000) out.push({ kind: 'promotion', tone: 'warn', text: `Promotion “${p.name}” ends ${new Date(p.endAt).toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', dateStyle: 'medium', timeStyle: 'short' })}`, at: p.endAt });
  }
  const tone = { urgent: 0, warn: 1, info: 2 } as const;
  return out.sort((a, b) => tone[a.tone] - tone[b.tone] || b.at.localeCompare(a.at));
}

/* ---------------- today, unpaid orders ---------------- */

const shortDay = (d: string) => new Date(d.slice(0, 10) + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
type Item = { ref: string; name: string; note: string };

/** What needs doing today: a short checklist built from the orders. */
function todayList(os: Row[]) {
  const today = todayInMalaysia(), now = Date.now();
  const item = (o: Row, note: string): Item => ({ ref: o.ref, name: o.name, note });
  const open = (o: Row) => !DONE.includes(o.progress);
  const dl = (o: Row) => JSON.parse(o.delivery || '{}');
  const due = (o: Row) => o.deadline || o.need_by;
  return {
    receipts: os.filter((o) => o.payment_status === PAYMENT.pending && o.progress !== 'Cancelled').map((o) => item(o, `${money(amountOf(o))} to check`)),
    drafts: os.filter((o) => open(o) && o.draft_due && o.draft_due <= today && !o.draft_sent_at && !['Quotation Pending', 'Quotation Sent', 'Awaiting Payment'].includes(o.progress))
      .map((o) => item(o, o.draft_due < today ? `Draft was due ${shortDay(o.draft_due)}` : 'Draft due today')),
    deliveries: os.filter((o) => open(o) && due(o) && due(o) <= today && !['Quotation Pending', 'Quotation Sent'].includes(o.progress))
      .map((o) => item(o, due(o) < today ? `Overdue · was needed ${shortDay(due(o))}` : 'Needed today')),
    reminders: os.filter((o) => dl(o).status === 'Delivered' && dl(o).reminderOn === today).map((o) => item(o, `Remind to save the files by ${shortDay(dl(o).downloadBy)}`)),
    // From the "save files by" day itself (day 7 after delivery) until the files are marked removed.
    filesToRemove: os.filter((o) => dl(o).status === 'Delivered' && dl(o).downloadBy && dl(o).downloadBy <= today).map((o) => item(o, dl(o).downloadBy === today ? 'Day 7 today · delete the files from Google Drive' : `Files kept until ${shortDay(dl(o).downloadBy)} · remove from Google Drive`)),
    quotes: os.filter((o) => o.quote_status === 'sent' && o.quote_valid_until && Date.parse(o.quote_valid_until) > now && Date.parse(o.quote_valid_until) - now < 86400_000 && o.progress !== 'Cancelled')
      .map((o) => item(o, `Quotation ${money(o.quote_amount)} expires ${new Date(o.quote_valid_until).toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', hour: 'numeric', minute: '2-digit', weekday: 'short' })}`)),
  };
}

/** Orders still waiting for payment after 24 hours (catalogue orders, and custom orders with an approved quotation). */
function unpaidList(os: Row[]) {
  const now = Date.now();
  return os.filter((o) => o.payment_status === PAYMENT.awaiting && o.progress !== 'Cancelled' && (o.type === 'catalogue' || o.quote_status === 'approved'))
    .map((o) => ({ o, since: o.type === 'catalogue' ? o.submitted_at : o.updated_at }))
    .filter((x) => x.since && now - Date.parse(x.since) >= 86400_000)
    .sort((a, b) => a.since.localeCompare(b.since))
    .map(({ o, since }) => ({ ref: o.ref, name: o.name, type: o.type, amount: amountOf(o), since, hours: Math.floor((now - Date.parse(since)) / 3600_000), threads: o.threads }));
}

const AUTO_CANCEL_DAYS = 3;
const autoCancelOn = async (env: Env) => (await env.DB.prepare(`SELECT value FROM settings WHERE key = 'auto_cancel_unpaid'`).first<Row>())?.value === '1';

/** POST /api/admin/settings/auto-cancel { on } — cancel catalogue orders automatically when nothing is paid after 3 days. */
export async function setAutoCancel(req: Request, env: Env) {
  const on = (await readJson(req)).on === true;
  await env.DB.prepare(`INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('auto_cancel_unpaid', ?, ?)`).bind(on ? '1' : '0', nowIso()).run();
  await logActivity(env, 'orders', on ? `Auto-cancel turned ON: unpaid orders are cancelled after ${AUTO_CANCEL_DAYS} days` : 'Auto-cancel turned OFF');
  return json({ autoCancel: on });
}

/**
 * Daily, only when switched on: cancels catalogue orders still at Awaiting Payment 3 days after they were placed,
 * with no receipt uploaded and no payment recorded. Returns the cancelled order numbers.
 */
export async function autoCancelUnpaid(env: Env) {
  if (!(await autoCancelOn(env))) return [];
  const cutoff = new Date(Date.now() - AUTO_CANCEL_DAYS * 86400_000).toISOString();
  const rows = await env.DB.prepare(`SELECT ref, name FROM orders o WHERE state = 'submitted' AND type = 'catalogue' AND payment_status = ? AND progress = 'Awaiting Payment' AND submitted_at < ?
      AND NOT EXISTS (SELECT 1 FROM files f WHERE f.ref = o.ref AND f.kind = 'receipt') AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.ref = o.ref) LIMIT 100`)
    .bind(PAYMENT.awaiting, cutoff).all<Row>();
  for (const o of rows.results) {
    await env.DB.prepare(`UPDATE orders SET progress = 'Cancelled', updated_at = ? WHERE ref = ? AND progress = 'Awaiting Payment'`).bind(nowIso(), o.ref).run();
    await addEvent(env, o.ref, 'system', 'progress', `Cancelled automatically: no payment ${AUTO_CANCEL_DAYS} days after the order`, 'Cancelled');
    await logActivity(env, 'orders', `${o.ref}: cancelled automatically (no payment after ${AUTO_CANCEL_DAYS} days) · ${o.name}`, o.ref);
  }
  return rows.results.map((o) => o.ref as string);
}

/** The morning notification (about 8.30 am Malaysia time): today's checklist in one line. Nothing is sent on a quiet day. */
export async function morningSummary(env: Env) {
  const os = (await env.DB.prepare(`SELECT ${LIST_COLS} FROM orders WHERE state = 'submitted' AND progress != 'Cancelled' ORDER BY submitted_at DESC LIMIT 3000`).all<Row>()).results;
  const t = todayList(os), unpaid = unpaidList(os).length, fresh = os.filter((o) => o.is_new).length, tasks = await openTaskCount(env);
  const parts = [
    [tasks, 'task on your checklist', 'tasks on your checklist'],
    [fresh, 'new order', 'new orders'], [t.receipts.length, 'receipt to verify', 'receipts to verify'], [t.drafts.length, 'draft due', 'drafts due'],
    [t.deliveries.length, 'order due', 'orders due'], [unpaid, 'unpaid order to follow up', 'unpaid orders to follow up'], [t.reminders.length, 'download reminder', 'download reminders'],
    [t.filesToRemove.length, 'Drive folder to clear', 'Drive folders to clear'], [t.quotes.length, 'quotation expiring', 'quotations expiring'],
  ].filter(([n]) => n).map(([n, one, many]) => `${n} ${n === 1 ? one : many}`);
  if (!parts.length) return null;
  return { title: 'Good morning ✿ Today in the studio', body: parts.join(' · '), url: '/admin', tag: 'morning' };
}

/** GET /api/admin/overview — the dashboard's numbers, charts, tasks and activity (real data only). */
/* ---------------- orders started but not submitted ---------------- */

/**
 * Orders a customer filled in up to "Review & pay" but never submitted (owner, 2026-12-17: follow them up). Only
 * the last 3 days (older unfinished orders are removed by the daily clean-up), not the ones followed up or dismissed,
 * and not when the same phone number submitted an order afterwards.
 */
export async function unfinishedOrders(env: Env) {
  const since = new Date(Date.now() - 3 * 86400_000).toISOString();
  const rows = await env.DB.prepare(`SELECT d.ref, d.type, d.name, d.phone, d.threads, d.design_code, d.design_name, d.package, d.addons, d.total, d.estimate, d.created_at, d.updated_at, d.followup
    FROM orders d WHERE d.state = 'draft' AND d.updated_at >= ? AND COALESCE(d.followup, '') != 'dismissed'
      AND NOT EXISTS (SELECT 1 FROM orders s WHERE s.state = 'submitted' AND s.phone_norm = d.phone_norm AND s.submitted_at >= d.created_at)
    ORDER BY d.updated_at DESC LIMIT 50`).bind(since).all<Row>();
  return rows.results.map((r) => ({ ...r, package: packageLabel(r.package), addons: JSON.parse(r.addons || '[]') }));
}

/** POST /api/admin/unfinished/:ref { action: 'messaged' | 'dismiss' } */
export async function unfinishedAction(req: Request, env: Env, ref: string) {
  if (!REF_PATTERN.test(ref)) throw new HttpError(404, 'Not found.');
  const body = await readJson(req);
  const value = body.action === 'messaged' ? 'messaged' : body.action === 'dismiss' ? 'dismissed' : null;
  if (!value) throw new HttpError(400, 'Unknown action.');
  const r = await env.DB.prepare(`UPDATE orders SET followup = ? WHERE ref = ? AND state = 'draft'`).bind(value, ref).run();
  if (!r.meta?.changes) throw new HttpError(404, 'This unfinished order is gone (submitted or cleaned up).');
  await logActivity(env, 'orders', `Unfinished order ${ref}: ${value === 'messaged' ? 'followed up on Threads' : 'dismissed'}`, ref);
  return json({ unfinished: await unfinishedOrders(env) });
}

export async function overview(env: Env) {
  const [orders, paid, act, events, files] = await Promise.all([
    env.DB.prepare(`SELECT ${LIST_COLS} FROM orders WHERE state = 'submitted' ORDER BY submitted_at DESC LIMIT 3000`).all<Row>(),
    env.DB.prepare(`SELECT substr(received_on, 1, 7) AS month, SUM(CASE WHEN kind = 'refund' THEN -amount ELSE amount END) AS amount, COUNT(*) AS n FROM payments GROUP BY month ORDER BY month`).all<Row>(),
    env.DB.prepare('SELECT at, area, ref, message FROM activity ORDER BY id DESC LIMIT 25').all<Row>(),
    env.DB.prepare(`SELECT e.at, e.ref, e.actor, e.message FROM events e WHERE e.actor = 'customer' ORDER BY e.id DESC LIMIT 15`).all<Row>(),
    fileCounts(env),
  ]);
  const os = orders.results;
  const stageCount = (type: string | null, stages: string[]) => os.filter((o) => (!type || o.type === type) && stages.includes(stageOf(o, files.get(o.ref)).stage)).length;
  const today = todayInMalaysia(), month = today.slice(0, 7);
  const count = (f: (o: Row) => boolean) => os.filter(f).length;
  const pendingAmount = r2(os.filter((o) => (o.payment_status === PAYMENT.pending || o.payment_status === PAYMENT.partial) && o.progress !== 'Cancelled').reduce((s, o) => s + (amountOf(o) ?? 0), 0));
  const revenue = r2(paid.results.reduce((s, r) => s + r.amount, 0));
  const statusCounts: Record<string, number> = {};
  for (const o of os) statusCounts[o.progress] = (statusCounts[o.progress] ?? 0) + 1;
  // Last 6 months of confirmed money in (empty months shown as 0).
  const monthly: { month: string; amount: number; orders: number }[] = [];
  const d = new Date(today + 'T00:00:00Z'); d.setUTCDate(1);
  for (let i = 5; i >= 0; i--) {
    const x = new Date(d); x.setUTCMonth(d.getUTCMonth() - i);
    const k = x.toISOString().slice(0, 7);
    monthly.push({ month: k, amount: r2(paid.results.find((r) => r.month === k)?.amount ?? 0), orders: os.filter((o) => (o.submitted_at || '').startsWith(k)).length });
  }
  const upcoming = os.filter((o) => !DONE.includes(o.progress) && (o.deadline || o.need_by) >= today)
    .sort((a, b) => (a.deadline || a.need_by).localeCompare(b.deadline || b.need_by)).slice(0, 8)
    .map((o) => ({ ref: o.ref, name: o.name, design: o.design_code ?? 'Custom', deadline: o.deadline || o.need_by, progress: o.progress, event_date: JSON.parse(o.event || '{}').date ?? '' }));
  const recent = [...act.results.map((a) => ({ at: a.at, ref: a.ref, text: a.message, who: 'studio' })), ...events.results.map((e) => ({ at: e.at, ref: e.ref, text: `${e.ref}: ${e.message}`, who: 'customer' }))]
    .sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20);
  return json({
    counts: {
      total: os.length,
      newOrders: count((o) => o.is_new),
      pendingVerification: count((o) => o.payment_status === PAYMENT.pending && o.progress !== 'Cancelled'),
      inProgress: count((o) => IN_WORK.includes(o.progress)),
      awaitingApproval: count((o) => o.progress === 'Awaiting Customer Approval' || o.progress === 'Draft Sent'),
      completed: count((o) => o.progress === 'Completed' || o.progress === 'Delivered'),
      cancelled: count((o) => o.progress === 'Cancelled'),
      customRequests: count((o) => o.type === 'custom' && !['Converted to Order', 'Rejected'].includes(o.request_status ?? '') && o.progress !== 'Cancelled'),
      overdue: count((o) => !DONE.includes(o.progress) && !!(o.deadline || o.need_by) && (o.deadline || o.need_by) < today),
      checklist: await openTaskCount(env),
      reviews: await pendingReviewCount(env),
      unfinished: (await unfinishedOrders(env)).length,
      // AI Studio: standard orders needing the studio (a draft to make or review, a revision, final files).
      studio: stageCount('catalogue', ['Payment Approved', 'Draft Ready', 'Revision Requested', 'Customer Approved Draft']),
      // Delivery: approved orders with final files but not delivered yet.
      delivery: stageCount(null, ['Final Files Generated', 'Final Files Ready', 'Google Drive Link Added']),
    },
    money: { revenue, pendingAmount, thisMonth: r2(paid.results.find((r) => r.month === month)?.amount ?? 0) },
    statusCounts, monthly, upcoming, recent,
    notifications: (await notifications(env, os)).slice(0, 40),
    today: todayList(os), unpaid: unpaidList(os), unfinished: await unfinishedOrders(env), autoCancel: await autoCancelOn(env), autoCancelDays: AUTO_CANCEL_DAYS,
    customFrom: customPricing.from,
  });
}

/** GET /api/admin/activity — the studio activity log. */
export async function activity(env: Env, url: URL) {
  const area = url.searchParams.get('area');
  const rows = area
    ? await env.DB.prepare('SELECT * FROM activity WHERE area = ? ORDER BY id DESC LIMIT 300').bind(area).all<Row>()
    : await env.DB.prepare('SELECT * FROM activity ORDER BY id DESC LIMIT 300').all<Row>();
  return json({ activity: rows.results });
}

/* ---------------- message templates ---------------- */

export async function getTemplates(env: Env) {
  const row = await env.DB.prepare(`SELECT value FROM settings WHERE key = 'templates'`).first<Row>();
  const saved: Template[] = row ? JSON.parse(row.value) : [];
  // A saved text that is an earlier default (never edited by the studio) follows the current default.
  const text = (t: Template) => { const own = saved.find((s) => s.id === t.id)?.text; return own && !PREVIOUS_DEFAULTS[t.id]?.includes(own) ? draftReplyDays(t.id, own) : t.text; };
  return json({ templates: DEFAULT_TEMPLATES.map((t) => ({ ...t, text: text(t) })), defaults: DEFAULT_TEMPLATES });
}

/** POST /api/admin/templates { templates: [{id, text}] } */
export async function saveTemplates(req: Request, env: Env) {
  const body = await readJson(req);
  const list: Template[] = DEFAULT_TEMPLATES.map((t) => {
    const s = Array.isArray(body.templates) ? body.templates.find((x: Row) => x?.id === t.id) : null;
    return { ...t, text: typeof s?.text === 'string' && s.text.trim() ? s.text.slice(0, 2000) : t.text };
  });
  await env.DB.prepare(`INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('templates', ?, ?)`).bind(JSON.stringify(list), nowIso()).run();
  await logActivity(env, 'settings', 'Message templates updated');
  return getTemplates(env);
}

export { isCoupleEvent };

/// <reference types="@cloudflare/workers-types" />
// Customer side of the order system: uploads, drafts, submission, Track Order and custom quotation approval.
import {
  CUSTOMER_STAGE, LIMITS, isExpress, PAYMENT, REF_PATTERN, addonLabels, cartRecord, cleanOrder, customerSteps, emptyOrder, hasInvite, normalisePhone, orderDesign, packageLabel,
  priceOrder, todayInMalaysia, validateOrder, type CartRecord, type Progress,
} from '../src/order/shared';
import { addons, colourOptions, money } from '../src/data/catalogue';
import { useLiveCatalogue } from './catalogue';
import { HttpError, addEvent, cleanFileName, emailAdmin, extFor, json, newRef, nowIso, randomId, rateLimit, readJson, sha256, sniffType, visitorKey, type Env } from './lib';
import { notifyStudio } from './push';
import { customerExtras } from './customer';
import { countStat } from './stats';
import { syncStage } from './workflow';
import { checkDocumentLink, documentLink, quotationPdf, quotationReady, receiptPdf, receiptReady } from './documents';

type Row = Record<string, any>;

/* ---------------- uploads ---------------- */

/**
 * POST /api/uploads?kind=receipt|reference, body = the file itself (so the browser can show upload progress).
 * The file goes to private KV storage under a random name; it is attached to an order only when the order is saved.
 * Files never attached are deleted by the daily clean-up.
 */
export async function upload(req: Request, env: Env, url: URL) {
  const kind = url.searchParams.get('kind');
  if (kind !== 'receipt' && kind !== 'reference') throw new HttpError(400, 'Unknown upload type.');
  await rateLimit(env, 'up:' + (await visitorKey(req)), 40, 3600, 'Too many uploads. Please wait a while and try again.');
  const declared = Number(req.headers.get('content-length') || 0);
  if (declared > LIMITS.fileBytes) throw new HttpError(413, 'This file is larger than 10 MB.');
  const buf = new Uint8Array(await req.arrayBuffer());
  if (!buf.length) throw new HttpError(400, 'This file is empty.');
  if (buf.length > LIMITS.fileBytes) throw new HttpError(413, 'This file is larger than 10 MB.');
  const mime = sniffType(buf);
  const allowed: readonly string[] = kind === 'receipt' ? LIMITS.receiptTypes : LIMITS.referenceTypes;
  if (!mime || !allowed.includes(mime)) throw new HttpError(415, kind === 'receipt' ? 'Please upload a JPG, PNG or PDF file.' : 'Please upload a JPG, PNG or WebP picture.');
  const id = randomId(18);
  const key = `uploads/${id}.${extFor(mime)}`;
  const name = cleanFileName(req.headers.get('x-file-name'), mime);
  await env.FILES.put(key, buf);
  await env.DB.prepare('INSERT INTO files (id, ref, kind, file_key, name, mime, size, created_at) VALUES (?, NULL, ?, ?, ?, ?, ?, ?)')
    .bind(id, kind, key, name, mime, buf.length, nowIso()).run();
  return json({ id, name, size: buf.length, mime }, 201);
}

/* ---------------- drafts ---------------- */

/**
 * POST /api/orders/draft { ref?, token?, order } — saves the order details on the server when the customer reaches
 * "Review & pay", and gives it its order number (so it can go in the payment reference). Sending the same ref and
 * token again updates the draft (the customer went back to edit). Prices are always worked out here.
 */
export async function saveDraft(req: Request, env: Env) {
  const body = await readJson(req);
  // Prices come from the live catalogue and the promotions running right now (never from the browser).
  await useLiveCatalogue(env);
  const o = cleanOrder(body.order);
  const errors = validateOrder(o, todayInMalaysia());
  if (Object.keys(errors).length) throw new HttpError(422, 'Some details need another look.', errors);
  const priced = priceOrder(o);
  if (!priced) throw new HttpError(422, 'This package isn’t available for the chosen design.');
  const d = hasInvite(o) ? orderDesign(o) : undefined;
  const colour = d ? (o.design.colour || colourOptions(d)[0].name) : null;
  // Products and packages (Phase 5): stored with the names and prices of today, one row per product.
  const cart = cartRecord(o);
  // An order of products only: the lists show its first product as its "design". Made-to-order products have no
  // design of their own (design-first ordering), so the code is then the invitation design they match (style reference).
  const first = !d && cart?.items[0];
  const designName = d ? d.name : first ? `${first.name}${first.designName ? ` · ${first.designName}` : ''}${cart!.items.length > 1 ? ` (+${cart!.items.length - 1} more)` : ''}` : null;

  let ref: string | null = null, token: string | null = null;
  if (typeof body.ref === 'string' && typeof body.token === 'string' && REF_PATTERN.test(body.ref)) {
    const row = await env.DB.prepare('SELECT state, token_hash FROM orders WHERE ref = ?').bind(body.ref).first<Row>();
    if (row && row.state === 'draft' && row.token_hash === (await sha256(body.token))) ref = body.ref;
  }
  if (!ref) await rateLimit(env, 'draft:' + (await visitorKey(req)), 20, 3600, 'Too many orders started from this connection. Please wait a while and try again.');

  // Reference pictures must be uploads that belong to no other order.
  if (o.refs.length) {
    const marks = o.refs.map(() => '?').join(',');
    const rows = await env.DB.prepare(`SELECT id, ref FROM files WHERE kind = 'reference' AND id IN (${marks})`).bind(...o.refs).all<Row>();
    const usable = new Set(rows.results.filter((r) => r.ref === null || r.ref === ref).map((r) => r.id));
    if (o.refs.some((id) => !usable.has(id))) throw new HttpError(422, 'One of your reference pictures has expired. Please remove it and add it again.', { refs: 'Please add your reference pictures again.' });
  }

  const now = nowIso();
  const fields = {
    type: o.type, name: o.you.name, phone: o.you.phone, phone_norm: normalisePhone(o.you.phone), email: o.you.email, threads: o.you.threads,
    design_code: d?.code ?? (first ? first.design || cart!.style?.code || null : null), design_name: designName, colour, package: o.pkg, addons: JSON.stringify(d ? addonLabels(o.pkg, o.addons, d) : []),
    price_lines: JSON.stringify(priced.lines), total: priced.estimate ? null : priced.total, estimate: priced.estimate ? priced.total : 0,
    original_total: priced.estimate ? null : priced.original, discount: priced.discount, promotions: JSON.stringify(priced.promotions),
    custom: o.type === 'custom' ? JSON.stringify(o.custom) : null, event: JSON.stringify(o.ev), need_by: o.ev.need || null,
    cart: cart ? JSON.stringify(cart) : null, details: Object.keys(o.details).length ? JSON.stringify(o.details) : null,
  };
  const cols = Object.keys(fields) as (keyof typeof fields)[];
  const stmts: D1PreparedStatement[] = [];
  if (ref) {
    stmts.push(env.DB.prepare(`UPDATE orders SET ${cols.map((c) => `${c} = ?`).join(', ')}, updated_at = ? WHERE ref = ? AND state = 'draft'`).bind(...cols.map((c) => fields[c]), now, ref));
  } else {
    token = randomId(24);
    for (let i = 0; i < 5 && !ref; i++) {
      const candidate = newRef();
      if (!(await env.DB.prepare('SELECT 1 FROM orders WHERE ref = ?').bind(candidate).first())) ref = candidate;
    }
    if (!ref) throw new HttpError(503, 'Please try again.');
    stmts.push(env.DB.prepare(`INSERT INTO orders (ref, token_hash, state, created_at, updated_at, payment_status, progress, ${cols.join(', ')})
      VALUES (?, ?, 'draft', ?, ?, ?, ?, ${cols.map(() => '?').join(', ')})`)
      .bind(ref, await sha256(token), now, now, o.type === 'custom' ? PAYMENT.notRequired : PAYMENT.awaiting, o.type === 'custom' ? 'Quotation Pending' : 'Awaiting Payment Verification', ...cols.map((c) => fields[c])));
  }
  // The order's products, one row each (written again whenever the draft is saved).
  stmts.push(env.DB.prepare('DELETE FROM order_items WHERE ref = ?').bind(ref));
  for (const it of cart?.items ?? []) stmts.push(env.DB.prepare(`INSERT INTO order_items (ref, pos, in_bundle, product, name, design_code, design_name, option_label, bundle, price, regular, fulfilment, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(ref, it.pos + (it.inBundle ? 0 : 100), it.inBundle ? 1 : 0, it.product, it.name, it.design, it.designName, it.optionLabel, it.inBundle ? cart!.bundle?.slug ?? null : null, it.price, it.regular, it.fulfilment, now, now));
  // Pictures removed while editing become unattached (and are cleaned up); the current ones are attached.
  stmts.push(env.DB.prepare(`UPDATE files SET ref = NULL WHERE ref = ? AND kind = 'reference'`).bind(ref));
  if (o.refs.length) stmts.push(env.DB.prepare(`UPDATE files SET ref = ? WHERE kind = 'reference' AND id IN (${o.refs.map(() => '?').join(',')})`).bind(ref, ...o.refs));
  await env.DB.batch(stmts);
  if (token) await countStat(env, 'funnel', 'review'); // a new order reached "Review & pay"
  return json({ ref, token, total: priced.total, lines: priced.lines, estimate: priced.estimate, original: priced.original, discount: priced.discount });
}

/* ---------------- submission ---------------- */

/** POST /api/orders/submit { ref, token, receipt?, terms } — turns the draft into a real order. */
export async function submit(req: Request, env: Env, url: URL, ctx: ExecutionContext) {
  const body = await readJson(req);
  if (typeof body.ref !== 'string' || typeof body.token !== 'string' || !REF_PATTERN.test(body.ref)) throw new HttpError(400, 'Your order could not be found. Please go back one step and try again.');
  const o = await env.DB.prepare('SELECT * FROM orders WHERE ref = ?').bind(body.ref).first<Row>();
  if (!o || o.token_hash !== (await sha256(body.token))) throw new HttpError(404, 'Your order could not be found. Please go back one step and try again.');
  if (o.state === 'submitted') return json({ ref: o.ref, type: o.type, payment: o.payment_status, already: true }); // a second tap on Submit
  if (body.terms !== true) throw new HttpError(422, 'Please agree to the Terms & Conditions.', { terms: 'Please agree to the Terms & Conditions to continue.' });
  // A reviewed price holds for 2 hours. After that it is checked again, so a promotion that has ended can't be used.
  if (o.type === 'catalogue' && Date.now() - Date.parse(o.updated_at) > 2 * 3600_000) {
    await useLiveCatalogue(env);
    const labels: string[] = JSON.parse(o.addons);
    const cart: CartRecord | null = o.cart ? JSON.parse(o.cart) : null;
    const again = priceOrder(cleanOrder({ ...emptyOrder(), type: 'catalogue', design: { code: cart && !cart.input.invite && !cart.input.bundle ? '' : o.design_code, colour: '' }, pkg: o.package,
      addons: addons.filter((a) => labels.includes(a.label)).map((a) => a.id), ...(cart?.input ?? {}) }));
    if (!again || again.total !== o.total) throw new HttpError(409, 'The price of this order has changed since you reviewed it (a promotion may have ended). Please go back one step to see the current total. If you have already paid, message us on Threads.');
  }

  const now = nowIso();
  const stmts: D1PreparedStatement[] = [];
  // A catalogue order may come with its receipt, or without one (Awaiting Payment; the receipt is uploaded later
  // on Track Order).
  let hasReceipt = false;
  if (o.type === 'catalogue' && typeof body.receipt === 'string' && body.receipt) {
    const f = await env.DB.prepare(`SELECT id, ref FROM files WHERE id = ? AND kind = 'receipt'`).bind(body.receipt).first<Row>();
    if (!f || (f.ref !== null && f.ref !== o.ref)) throw new HttpError(422, 'Please upload your payment receipt again.', { receipt: 'Please upload your payment receipt again.' });
    stmts.push(env.DB.prepare('UPDATE files SET ref = ? WHERE id = ?').bind(o.ref, f.id));
    hasReceipt = true;
  }
  const payment = o.type === 'custom' ? PAYMENT.notRequired : hasReceipt ? PAYMENT.pending : PAYMENT.awaiting;
  const progress = o.type === 'custom' ? 'Quotation Pending' : hasReceipt ? 'Awaiting Payment Verification' : 'Awaiting Payment';
  stmts.push(env.DB.prepare(`UPDATE orders SET state = 'submitted', submitted_at = ?, updated_at = ?, payment_status = ?, progress = ?, is_new = 1 WHERE ref = ? AND state = 'draft'`)
    .bind(now, now, payment, progress, o.ref));
  await env.DB.batch(stmts);
  await addEvent(env, o.ref, 'customer', 'progress', o.type === 'custom' ? 'Custom request submitted' : hasReceipt ? 'Order submitted with payment receipt' : 'Order submitted without receipt · Awaiting Payment', progress);
  if (hasReceipt) await addEvent(env, o.ref, 'customer', 'payment', 'Payment receipt uploaded · Pending Verification', payment);
  await syncStage(env, o.ref, 'customer');

  const what = o.type === 'custom' ? `Custom request · ${packageLabel(o.package)} · from ${money(o.estimate ?? 0)}` : `${o.design_code} ${o.design_name} · ${packageLabel(o.package)} · ${money(o.total ?? 0)}`;
  ctx.waitUntil(alert(env, o.ref, `${o.type === 'custom' ? 'New custom request' : 'New order'} ${o.ref} · ${o.type === 'custom' ? 'quotation needed' : 'RM' + o.total + (hasReceipt ? '' : ' · not paid yet')}`,
    [`${o.type === 'custom' ? 'New custom design request' : hasReceipt ? 'New order — payment receipt to verify' : 'New order — no receipt yet (Awaiting Payment)'}`, '', `Order: ${o.ref}`, what, `Customer: ${o.name} · ${o.phone}${o.threads ? ' · Threads ' + o.threads : ''}`,
      `Event date: ${JSON.parse(o.event).date} · needed by ${o.need_by}`, '', `Open it: ${url.origin}/admin?order=${o.ref}`].join('\n')));
  ctx.waitUntil(notifyStudio(env, {
    title: `${isExpress(o.addons) ? '⚡ Express · ' : ''}${o.type === 'custom' ? `New custom request · ${o.ref}` : `New order · ${o.ref}`}`,
    body: o.type === 'custom' ? `${o.name} · ${packageLabel(o.package)} · quotation needed`
      : `${o.name} · ${o.design_code} · ${money(o.total ?? 0)} · ${hasReceipt ? 'receipt to verify' : 'not paid yet'}`,
    url: `/admin?order=${o.ref}`, tag: o.ref,
  }));
  await countStat(env, 'funnel', 'submit');
  return json({ ref: o.ref, type: o.type, payment });
}

async function alert(env: Env, ref: string, subject: string, text: string) {
  const r = await emailAdmin(env, subject, text);
  if (r !== 'off') await addEvent(env, ref, 'system', 'email', r === 'sent' ? 'Email alert sent to the studio' : 'Email alert could not be sent');
}

/* ---------------- Track Order ---------------- */

const NOT_FOUND = 'We couldn’t find an order with that order number and phone number. Please check both and try again.';

export async function findForCustomer(req: Request, env: Env, body: any) {
  await rateLimit(env, 'track:' + (await visitorKey(req)), 20, 900);
  const ref = typeof body.ref === 'string' ? body.ref.trim().toUpperCase() : '';
  const phone = typeof body.phone === 'string' ? normalisePhone(body.phone) : '';
  if (!REF_PATTERN.test(ref) || !phone) throw new HttpError(404, NOT_FOUND);
  const o = await env.DB.prepare(`SELECT * FROM orders WHERE ref = ? AND state = 'submitted'`).bind(ref).first<Row>();
  if (!o || o.phone_norm !== phone) throw new HttpError(404, NOT_FOUND);
  return o;
}

const quoteExpired = (o: Row) => !!o.quote_valid_until && o.quote_valid_until < nowIso();

/** Only what the customer needs: never the address, notes, receipts or anyone else's data. */
export async function publicView(env: Env, o: Row) {
  const events = await env.DB.prepare(`SELECT at, value FROM events WHERE ref = ? AND kind = 'progress' ORDER BY id`).bind(o.ref).all<Row>();
  const stage = CUSTOMER_STAGE[o.progress as Progress] ?? o.progress;
  const when: Record<string, string> = {};
  for (const e of events.results) { const s = CUSTOMER_STAGE[e.value as Progress]; if (s) when[s] = e.at; }
  const canApprove = o.type === 'custom' && o.quote_status === 'sent' && !quoteExpired(o);
  const amountDue = o.type === 'custom' ? (o.quote_status === 'approved' ? o.quote_amount : null) : o.total;
  const canUpload = o.progress !== 'Cancelled' && ((o.type === 'custom' && o.quote_status === 'approved' && (o.payment_status === PAYMENT.awaiting || o.payment_status === PAYMENT.issue))
    || (o.type === 'catalogue' && (o.payment_status === PAYMENT.awaiting || o.payment_status === PAYMENT.issue)));
  return {
    ref: o.ref, type: o.type, submittedAt: o.submitted_at, firstName: String(o.name || '').trim().split(/\s+/)[0] ?? '',
    design: o.design_code ? { code: o.design_code, name: o.design_name, colour: o.colour } : null,
    package: packageLabel(o.package), addons: JSON.parse(o.addons),
    total: o.total, estimate: o.estimate || null,
    quote: o.quote_status ? { amount: o.quote_amount, note: o.quote_note, validUntil: o.quote_valid_until, status: o.quote_status, expired: quoteExpired(o) } : null,
    payment: o.payment_status, stage, steps: customerSteps(o.type, stage), when,
    canApprove, canUpload, amountDue,
    // PDFs the customer can download here: the receipt once the studio confirms the payment, the quotation once set.
    documents: { receipt: receiptReady(o), receiptNo: receiptReady(o) ? o.receipt_no ?? null : null, quotation: quotationReady(o) },
    // After payment: the draft to approve, the final files and the review form (customer.ts).
    ...(await customerExtras(env, o)),
  };
}

/**
 * POST /api/track/document { ref, phone, kind: 'receipt' | 'quotation' } — same check as Track Order, then gives a
 * short signed link to the PDF ({ url }), which the page opens.
 */
export async function trackDocument(req: Request, env: Env) {
  const body = await readJson(req);
  const o = await findForCustomer(req, env, body);
  if (body.kind !== 'receipt' && body.kind !== 'quotation') throw new HttpError(400, 'Unknown document.');
  if (body.kind === 'receipt' ? !receiptReady(o) : !quotationReady(o)) throw new HttpError(409, body.kind === 'receipt' ? 'Your receipt is ready once we confirm your payment.' : 'There is no quotation on this order yet.');
  return json({ url: await documentLink(env, o.ref, body.kind) });
}

/** GET /api/track/document/:ref/:kind/:exp/:sig — the PDF itself, from a link made above (valid 15 minutes). */
export async function trackDocumentFile(env: Env, url: URL, ref: string, kind: 'receipt' | 'quotation', exp: string, sig: string) {
  try {
    await checkDocumentLink(env, ref, kind, exp, sig);
    const o = await env.DB.prepare(`SELECT * FROM orders WHERE ref = ? AND state = 'submitted'`).bind(ref).first<Row>();
    if (!o) throw new HttpError(404, 'Order not found.');
    return await (kind === 'receipt' ? receiptPdf(env, o, url.origin, true) : quotationPdf(env, o, url.origin, true));
  } catch (e) {
    // The customer opened this address in their browser: answer with a small readable page, not JSON.
    if (!(e instanceof HttpError)) throw e;
    const text = e.message.replace(/[<>&]/g, '');
    return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Download</title>
<body style="font-family:system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1.2rem;color:#2b2420"><p>${text}</p><p><a href="/order/track?ref=${ref}" style="color:#9c7a55">Back to Track Order</a></p></body>`,
      { status: e.status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
  }
}

/** POST /api/track { ref, phone } */
export async function track(req: Request, env: Env) {
  const o = await findForCustomer(req, env, await readJson(req));
  return json(await publicView(env, o));
}

/** POST /api/track/approve { ref, phone } — the customer approves their custom quotation. */
export async function approveQuote(req: Request, env: Env, ctx: ExecutionContext) {
  const o = await findForCustomer(req, env, await readJson(req));
  if (o.type !== 'custom' || o.quote_status !== 'sent') throw new HttpError(409, 'There is no quotation waiting for approval on this order.');
  if (quoteExpired(o)) throw new HttpError(409, 'This quotation has expired. Please message us on Threads for a new one.');
  await env.DB.prepare(`UPDATE orders SET quote_status = 'approved', total = quote_amount, payment_status = ?, progress = 'Quotation Approved', updated_at = ?, is_new = 1 WHERE ref = ?`)
    .bind(PAYMENT.awaiting, nowIso(), o.ref).run();
  await addEvent(env, o.ref, 'customer', 'progress', `Quotation ${money(o.quote_amount ?? 0)} approved by the customer`, 'Quotation Approved');
  ctx.waitUntil(notifyStudio(env, { title: `Quotation approved · ${o.ref}`, body: `${o.name} approved ${money(o.quote_amount ?? 0)}. Waiting for payment.`, url: `/admin?order=${o.ref}`, tag: o.ref }));
  return json(await publicView(env, { ...o, quote_status: 'approved', total: o.quote_amount, payment_status: PAYMENT.awaiting, progress: 'Quotation Approved' }));
}

/** POST /api/track/receipt { ref, phone, receipt } — receipt for an approved quotation, or a new one after a payment issue. */
export async function trackReceipt(req: Request, env: Env, url: URL, ctx: ExecutionContext) {
  const body = await readJson(req);
  const o = await findForCustomer(req, env, body);
  const view = await publicView(env, o);
  if (!view.canUpload) throw new HttpError(409, 'A receipt isn’t needed for this order right now.');
  const f = typeof body.receipt === 'string' ? await env.DB.prepare(`SELECT id, ref FROM files WHERE id = ? AND kind = 'receipt'`).bind(body.receipt).first<Row>() : null;
  if (!f || f.ref !== null) throw new HttpError(422, 'Please upload your payment receipt.');
  await env.DB.batch([
    env.DB.prepare('UPDATE files SET ref = ? WHERE id = ?').bind(o.ref, f.id),
    env.DB.prepare(`UPDATE orders SET payment_status = ?, progress = 'Awaiting Payment Verification', updated_at = ?, is_new = 1 WHERE ref = ?`).bind(PAYMENT.pending, nowIso(), o.ref),
  ]);
  await addEvent(env, o.ref, 'customer', 'payment', 'Payment receipt uploaded · Pending Verification', PAYMENT.pending);
  await addEvent(env, o.ref, 'customer', 'progress', 'Waiting for payment verification', 'Awaiting Payment Verification');
  await syncStage(env, o.ref, 'customer');
  ctx.waitUntil(alert(env, o.ref, `Receipt to verify ${o.ref} · ${money(view.amountDue ?? 0)}`,
    [`A payment receipt was uploaded on Track Order.`, '', `Order: ${o.ref} · ${money(view.amountDue ?? 0)}`, `Customer: ${o.name} · ${o.phone}`, '', `Open it: ${url.origin}/admin?order=${o.ref}`].join('\n')));
  ctx.waitUntil(notifyStudio(env, { title: `Receipt to verify · ${o.ref}`, body: `${o.name} uploaded a payment receipt · ${money(view.amountDue ?? 0)}`, url: `/admin?order=${o.ref}`, tag: o.ref }));
  return json(await publicView(env, { ...o, payment_status: PAYMENT.pending, progress: 'Awaiting Payment Verification' }));
}

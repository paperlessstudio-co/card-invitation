/// <reference types="@cloudflare/workers-types" />
// Track Order, after payment (owner, 2026-12-17):
//  • Draft approval: the studio pastes the draft link and/or uploads the draft (Files → Drafts) and taps "Send draft" /
//    "Send updated draft"; the customer sees an "Open your draft" button and the draft pictures (DRAFT watermark on screen) and taps Approve draft or Request
//    changes. Requests count as the order's minor revisions, exactly like the ones the studio enters by hand.
//  • Final files: once the order is delivered, the delivery links and the "save files by" day.
//  • Review: after delivery the customer can write a review. It stays private until the studio publishes it.
// Nothing here messages the customer: the studio still sends its own messages on Threads.
import { DRAFT_REPLY_DAYS, INCLUDED_REVISIONS, todayInMalaysia } from '../src/order/shared';
import { signLink, verifyLink } from './documents';
import { HttpError, addEvent, logActivity, nowIso, readJson, type Env } from './lib';
import { findForCustomer, publicView } from './orders';
import { notifyStudio } from './push';
import { reviewsChanged } from './reviews';
import { syncStage } from './workflow';
import { trackItems } from './items';

type Row = Record<string, any>;

const DRAFT_LINK_MINUTES = 120;
const DONE = ['Completed', 'Delivered', 'Cancelled'];
const LINK_LABELS: [string, string][] = [['drive', 'Google Drive folder (all files)'], ['image', 'Digital E-Card'], ['video', 'Animated Video Invitation'], ['pdf', 'PDF'], ['site', 'Invitation link (website / RSVP)']];

const json = (o: string | null | undefined, fallback: any) => { try { return o ? JSON.parse(o) : fallback; } catch { return fallback; } };
export const waitingForCustomer = (o: Row) => o.approval_status === 'Awaiting approval' && !DONE.includes(o.progress);
const delivered = (o: Row) => o.progress !== 'Cancelled' && (o.progress === 'Delivered' || ['Delivered', 'Files removed'].includes(json(o.delivery, {}).status));

/** The parts of Track Order added after payment: draft, final files and review. */
export async function customerExtras(env: Env, o: Row) {
  const dl = json(o.delivery, {});
  const revisions: { at: string; text: string; by?: string }[] = json(o.revisions, []);

  let draft = null;
  if (waitingForCustomer(o)) {
    const files = await env.DB.prepare(`SELECT id, name, mime, created_at FROM files WHERE ref = ? AND kind = 'draft' ORDER BY created_at DESC LIMIT 8`).bind(o.ref).all<Row>();
    const sentAt = o.draft_round_at || o.draft_sent_at || o.updated_at;
    draft = {
      link: /^https:\/\//.test(dl.links?.draft ?? '') ? dl.links.draft as string : null,
      files: await Promise.all(files.results.map(async (f) => {
        const { exp, sig } = await signLink(env, `file|${f.id}`, DRAFT_LINK_MINUTES);
        return { name: f.name, mime: f.mime, at: f.created_at, url: `/api/track/file/${f.id}/${exp}/${sig}` };
      })),
      sentAt, replyBy: new Date(Date.parse(sentAt) + DRAFT_REPLY_DAYS * 86400_000).toISOString(),
      revisionsUsed: o.revisions_used ?? revisions.length, revisionsIncluded: INCLUDED_REVISIONS,
    };
  }

  let delivery = null;
  if (delivered(o)) {
    const links = (dl.links ?? {}) as Record<string, string>;
    const removed = dl.status === 'Files removed';
    delivery = {
      removed, deliveredOn: dl.deliveredOn || null, downloadBy: dl.downloadBy || null,
      past: !!dl.downloadBy && dl.downloadBy < todayInMalaysia(),
      links: removed ? [] : LINK_LABELS.filter(([k]) => /^https:\/\//.test(links[k] ?? '')).map(([k, label]) => ({ label, url: links[k] })),
    };
  }

  const mine = await env.DB.prepare('SELECT rating, text, status FROM reviews WHERE ref = ?').bind(o.ref).first<Row>();
  const review = { canWrite: delivered(o) && !mine, mine: mine ? { rating: mine.rating, text: mine.text, status: mine.status === 'published' ? 'published' : 'received' } : null };

  const items = await trackItems(env, o);
  // The day the first draft is expected, once the payment is confirmed and until the draft is sent.
  const draftBy = o.draft_due && !o.draft_sent_at && ['Payment Confirmed', 'In Design'].includes(o.progress) && (o.package !== 'products' || items.some((i) => !i.canva))
    ? { day: o.draft_due as string, late: o.draft_due < todayInMalaysia() } : null;
  return { draft, draftBy, delivery, review, items, approved: !!o.final_approved_at };
}

/* ---------------- draft reply ---------------- */

/** POST /api/track/draft { ref, phone, action: 'approve' | 'changes', text? } */
export async function draftReply(req: Request, env: Env, ctx: ExecutionContext) {
  const body = await readJson(req);
  const o = await findForCustomer(req, env, body);
  if (!waitingForCustomer(o)) throw new HttpError(409, o.final_approved_at ? 'You have already approved this design. Thank you!' : 'There is no draft waiting for your reply right now.');
  const now = nowIso();
  let next: Row;
  if (body.action === 'approve') {
    const progress = ['Draft Sent', 'Awaiting Customer Approval', 'Revision'].includes(o.progress) ? 'Completed' : o.progress;
    await env.DB.prepare(`UPDATE orders SET final_approved_at = ?, approval_status = 'Approved', progress = ?, is_new = 1, updated_at = ? WHERE ref = ?`).bind(now, progress, now, o.ref).run();
    await addEvent(env, o.ref, 'customer', 'revision', 'Customer approved the draft on Track Order');
    if (progress !== o.progress) await addEvent(env, o.ref, 'customer', 'progress', `${o.progress} → ${progress}`, progress);
    await logActivity(env, 'orders', `${o.ref}: customer approved the draft on Track Order`, o.ref);
    ctx.waitUntil(notifyStudio(env, { title: `✓ Draft approved · ${o.ref}`, body: `${o.name} approved the draft on Track Order. Prepare the final files.`, url: `/admin?order=${o.ref}`, tag: o.ref }));
    next = { ...o, final_approved_at: now, approval_status: 'Approved', progress };
  } else if (body.action === 'changes') {
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 1000) : '';
    if (text.length < 3) throw new HttpError(422, 'Please tell us what you’d like to change.', { text: 'Please tell us what you’d like to change.' });
    const list: Row[] = json(o.revisions, []);
    list.push({ at: now, text, by: 'customer' });
    await env.DB.prepare(`UPDATE orders SET revisions = ?, revisions_used = ?, approval_status = 'Revision requested', progress = 'Revision', is_new = 1, updated_at = ? WHERE ref = ?`)
      .bind(JSON.stringify(list), list.length, now, o.ref).run();
    const extra = list.length > INCLUDED_REVISIONS ? ` (beyond the ${INCLUDED_REVISIONS} included; nothing charged automatically)` : '';
    await addEvent(env, o.ref, 'customer', 'revision', `Revision ${list.length} requested on Track Order${extra}: ${text}`);
    if (o.progress !== 'Revision') await addEvent(env, o.ref, 'customer', 'progress', `${o.progress} → Revision`, 'Revision');
    await logActivity(env, 'orders', `${o.ref}: customer asked for changes on Track Order`, o.ref);
    ctx.waitUntil(notifyStudio(env, { title: `✎ Changes requested · ${o.ref}`, body: `${o.name}: ${text.slice(0, 120)}`, url: `/admin?order=${o.ref}`, tag: o.ref }));
    next = { ...o, revisions: JSON.stringify(list), revisions_used: list.length, approval_status: 'Revision requested', progress: 'Revision' };
  } else throw new HttpError(400, 'Unknown action.');
  await syncStage(env, o.ref, 'customer');
  return new Response(JSON.stringify(await publicView(env, next)), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}

/* ---------------- draft pictures ---------------- */

/** GET /api/track/file/:id/:exp/:sig — a draft file shown on Track Order (signed link, 2 hours). Videos play on iPhone (Range). */
export async function trackFile(req: Request, env: Env, id: string, exp: string, sig: string) {
  await verifyLink(env, `file|${id}`, exp, sig);
  const f = await env.DB.prepare(`SELECT f.file_key, f.mime, f.name FROM files f JOIN orders o ON o.ref = f.ref WHERE f.id = ? AND f.kind = 'draft' AND o.state = 'submitted'`).bind(id).first<Row>();
  const buf = f && (await env.FILES.get(f.file_key, 'arrayBuffer'));
  if (!f || !buf) throw new HttpError(404, 'This file is no longer available.');
  const headers: Record<string, string> = {
    'content-type': f.mime, 'cache-control': 'private, max-age=600', 'x-content-type-options': 'nosniff', 'accept-ranges': 'bytes',
    'content-disposition': `inline; filename="draft.${f.mime === 'application/pdf' ? 'pdf' : f.mime === 'video/mp4' ? 'mp4' : f.mime.split('/')[1]}"`,
  };
  if (f.mime.startsWith('image/')) headers['content-security-policy'] = "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox";
  const m = /^bytes=(\d*)-(\d*)$/.exec((req.headers.get('Range') || '').trim());
  if (m && (m[1] || m[2])) {
    const size = buf.byteLength;
    let start = m[1] === '' ? Math.max(0, size - Number(m[2])) : Number(m[1]);
    const end = m[1] === '' || m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { ...headers, 'content-range': `bytes */${size}` } });
    start = Math.max(0, start);
    return new Response(buf.slice(start, end + 1), { status: 206, headers: { ...headers, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': String(end - start + 1) } });
  }
  return new Response(buf, { headers: { ...headers, 'content-length': String(buf.byteLength) } });
}

/* ---------------- review ---------------- */

/** POST /api/track/review { ref, phone, rating 1–5, text, name, consent } — saved as pending until the studio publishes it. */
export async function writeReview(req: Request, env: Env, ctx: ExecutionContext) {
  const body = await readJson(req);
  const o = await findForCustomer(req, env, body);
  const extras = await customerExtras(env, o);
  if (!extras.review.canWrite) throw new HttpError(409, extras.review.mine ? 'Thank you, we already have your review.' : 'You can write a review once your invitation is delivered.');
  const errors: Record<string, string> = {};
  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = 'Please choose 1 to 5 stars.';
  const text = typeof body.text === 'string' ? body.text.trim().replace(/\s+\n/g, '\n').slice(0, 600) : '';
  if (text.length < 10) errors.text = 'Please write a sentence or two.';
  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ').slice(0, 60) : '';
  if (name.length < 2) errors.name = 'Please enter the name to show with your review.';
  if (body.consent !== true) errors.consent = 'Please tick the box to let us show your review.';
  if (Object.keys(errors).length) throw new HttpError(422, Object.values(errors)[0], errors);
  const now = nowIso();
  await env.DB.prepare(`INSERT OR IGNORE INTO reviews (ref, name, rating, text, design_code, status, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'pending', 'customer', ?, ?)`)
    .bind(o.ref, name, rating, text, o.design_code ?? null, now, now).run();
  await addEvent(env, o.ref, 'customer', 'review', `Customer wrote a review (${rating}★), waiting for you to publish it`);
  await logActivity(env, 'reviews', `${o.ref}: new ${rating}★ review from ${name}`, o.ref);
  await reviewsChanged(env);
  ctx.waitUntil(notifyStudio(env, { title: `★ New review · ${rating}/5`, body: `${name}: ${text.slice(0, 120)}`, url: '/admin?view=reviews', tag: 'review-' + o.ref }));
  return new Response(JSON.stringify(await publicView(env, o)), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}

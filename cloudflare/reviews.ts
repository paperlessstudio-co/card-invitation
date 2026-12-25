/// <reference types="@cloudflare/workers-types" />
// Reviews (testimonials), owner 2026-12-17: customers write them on Track Order after delivery, the studio publishes
// the ones it wants on the website (Reviews in the Studio Manager), and can add its own (e.g. a kind message on
// Threads, with the customer's permission). Only published reviews reach the website, inside the live catalogue.
import type { PublicReview } from '../src/data/catalogue';
import { catalogueChanged } from './catalogue';
import { HttpError, json, logActivity, nowIso, readJson, type Env } from './lib';

type Row = Record<string, any>;
const STATUSES = ['pending', 'published', 'hidden'];

/** The newest published reviews, for the website. */
export async function publishedReviews(env: Env, limit = 12): Promise<PublicReview[]> {
  const rows = await env.DB.prepare(`SELECT id, name, rating, text, design_code, created_at FROM reviews WHERE status = 'published' ORDER BY created_at DESC LIMIT ?`).bind(limit).all<Row>();
  return rows.results.map((r) => ({ id: r.id, name: r.name, rating: r.rating, text: r.text, design: r.design_code ?? undefined, date: String(r.created_at).slice(0, 10) }));
}

/** A review changed: the website shows it (or stops showing it) straight away. */
export const reviewsChanged = (env: Env) => catalogueChanged(env);

/** GET /api/admin/reviews */
export async function listReviews(env: Env) {
  const rows = await env.DB.prepare(`SELECT r.*, o.name AS customer FROM reviews r LEFT JOIN orders o ON o.ref = r.ref ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END, r.created_at DESC LIMIT 500`).all<Row>();
  return json({ reviews: rows.results });
}

const clean = (body: Row, errors: Record<string, string>) => {
  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = 'Choose 1 to 5 stars.';
  const text = typeof body.text === 'string' ? body.text.trim().slice(0, 600) : '';
  if (text.length < 5) errors.text = 'Write the review.';
  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ').slice(0, 60) : '';
  if (name.length < 2) errors.name = 'Enter the name to show.';
  const design = typeof body.design === 'string' && /^[A-Z]{1,3}\d{2,3}$/.test(body.design.trim().toUpperCase()) ? body.design.trim().toUpperCase() : null;
  return { rating, text, name, design };
};

/** POST /api/admin/reviews { name, rating, text, design?, publish } — the studio adds a review itself. */
export async function addReview(req: Request, env: Env) {
  const errors: Record<string, string> = {};
  const body = await readJson(req);
  const r = clean(body, errors);
  if (Object.keys(errors).length) throw new HttpError(422, Object.values(errors)[0], errors);
  const now = nowIso(), status = body.publish === false ? 'hidden' : 'published';
  await env.DB.prepare(`INSERT INTO reviews (ref, name, rating, text, design_code, status, source, created_at, updated_at) VALUES (NULL, ?, ?, ?, ?, ?, 'studio', ?, ?)`)
    .bind(r.name, r.rating, r.text, r.design, status, now, now).run();
  await logActivity(env, 'reviews', `Review from ${r.name} added (${status})`);
  await reviewsChanged(env);
  return listReviews(env);
}

/** POST /api/admin/reviews/:id { action: 'publish' | 'hide' | 'delete' | 'edit', name?, rating?, text?, design? } */
export async function reviewAction(req: Request, env: Env, id: string) {
  const body = await readJson(req);
  const row = await env.DB.prepare('SELECT * FROM reviews WHERE id = ?').bind(Number(id)).first<Row>();
  if (!row) throw new HttpError(404, 'Review not found.');
  const now = nowIso();
  if (body.action === 'delete') {
    await env.DB.prepare('DELETE FROM reviews WHERE id = ?').bind(row.id).run();
    await logActivity(env, 'reviews', `Review from ${row.name} deleted`, row.ref);
  } else if (body.action === 'publish' || body.action === 'hide') {
    const status = body.action === 'publish' ? 'published' : 'hidden';
    if (!STATUSES.includes(status)) throw new HttpError(400, 'Unknown status.');
    await env.DB.prepare('UPDATE reviews SET status = ?, updated_at = ? WHERE id = ?').bind(status, now, row.id).run();
    await logActivity(env, 'reviews', `Review from ${row.name} ${status === 'published' ? 'published on the website' : 'hidden'}`, row.ref);
  } else if (body.action === 'edit') {
    // For typos only: the studio may tidy a review, never change what the customer meant.
    const errors: Record<string, string> = {};
    const r = clean({ ...row, design: row.design_code, ...body }, errors);
    if (Object.keys(errors).length) throw new HttpError(422, Object.values(errors)[0], errors);
    await env.DB.prepare('UPDATE reviews SET name = ?, rating = ?, text = ?, design_code = ?, updated_at = ? WHERE id = ?').bind(r.name, r.rating, r.text, r.design, now, row.id).run();
    await logActivity(env, 'reviews', `Review from ${r.name} edited`, row.ref);
  } else throw new HttpError(400, 'Unknown action.');
  await reviewsChanged(env);
  return listReviews(env);
}

export async function pendingReviewCount(env: Env) {
  return (await env.DB.prepare(`SELECT COUNT(*) AS n FROM reviews WHERE status = 'pending'`).first<{ n: number }>())?.n ?? 0;
}

/// <reference types="@cloudflare/workers-types" />
// Website statistics for the Studio Manager (owner, 2026-12-17: "Dalam Studio Manager"). Simple daily counters, no
// cookies and nothing about the visitor is stored (no address, no device id):
//   visit        a browser session on the site (counted once per tab session)
//   page/<group> a page view: home, collection, design, order, track, other
//   design/<CODE> a design opened (details or design page), once per session per design
//   funnel/order  the order form opened (once per session); funnel/review and funnel/submit are counted by the
//                 server when an order reaches "Review & pay" and when it is submitted.
// The studio's own phone/computer is left out once it has signed in to /admin (the page remembers it).
import { todayInMalaysia, PAYMENT } from '../src/order/shared';
import { HttpError, json, rateLimit, readJson, visitorKey, type Env } from './lib';

type Row = Record<string, any>;
const PAGE_GROUPS = ['home', 'collection', 'design', 'order', 'track', 'other'];
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|monitor|curl|wget|python|node-fetch|axios/i;
const shift = (d: string, n: number) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

/** Adds 1 to a counter for today (Malaysia time). Never fails the request it is part of. */
export async function countStat(env: Env, kind: string, key = '', by = 1) {
  try {
    await env.DB.prepare(`INSERT INTO stats (day, kind, key, count) VALUES (?, ?, ?, ?) ON CONFLICT(day, kind, key) DO UPDATE SET count = count + excluded.count`)
      .bind(todayInMalaysia(), kind, key, by).run();
  } catch (e) { console.error('stats', e); }
}

/** POST /api/stats { events: [{ kind, key }] } — from the website's pages (navigator.sendBeacon). */
export async function recordStats(req: Request, env: Env) {
  if (BOT.test(req.headers.get('User-Agent') || '')) return new Response(null, { status: 204 });
  await rateLimit(env, 'stats:' + (await visitorKey(req)), 300, 3600, 'Too many.');
  const body = await readJson(req, 4096);
  const events = Array.isArray(body.events) ? body.events.slice(0, 6) : [];
  const ok: [string, string][] = [];
  for (const e of events) {
    const kind = e?.kind, key = typeof e?.key === 'string' ? e.key : '';
    if (kind === 'visit') ok.push(['visit', '']);
    else if (kind === 'page' && PAGE_GROUPS.includes(key)) ok.push(['page', key]);
    else if (kind === 'design' && /^[A-Z]{1,3}\d{2,3}$/.test(key)) ok.push(['design', key]);
    else if (kind === 'funnel' && key === 'order') ok.push(['funnel', 'order']);
  }
  if (!ok.length) throw new HttpError(400, 'Nothing to count.');
  const day = todayInMalaysia();
  await env.DB.batch(ok.map(([kind, key]) => env.DB.prepare(
    `INSERT INTO stats (day, kind, key, count) VALUES (?, ?, ?, 1) ON CONFLICT(day, kind, key) DO UPDATE SET count = count + 1`).bind(day, kind, key)));
  return new Response(null, { status: 204 });
}

/** GET /api/admin/stats?days=7|30|90 */
export async function statsReport(env: Env, url: URL) {
  const days = [7, 30, 90].includes(Number(url.searchParams.get('days'))) ? Number(url.searchParams.get('days')) : 30;
  const today = todayInMalaysia(), from = shift(today, -(days - 1));
  // Orders placed in the same days: submitted (UTC times; +8 h = Malaysia day), paid, per design.
  const fromUtc = new Date(Date.parse(from + 'T00:00:00+08:00')).toISOString();
  const [rows, orders, designs] = await Promise.all([
    env.DB.prepare('SELECT day, kind, key, count FROM stats WHERE day >= ? ORDER BY day').bind(from).all<Row>(),
    env.DB.prepare(`SELECT design_code, payment_status, type FROM orders WHERE state = 'submitted' AND submitted_at >= ?`).bind(fromUtc).all<Row>(),
    env.DB.prepare('SELECT code, data FROM designs').all<Row>(),
  ]);
  const names = new Map(designs.results.map((d) => { try { return [d.code, JSON.parse(d.data).name as string]; } catch { return [d.code, d.code]; } }));
  const sum = (kind: string, key?: string) => rows.results.filter((r) => r.kind === kind && (key === undefined || r.key === key)).reduce((s, r) => s + r.count, 0);
  const daily: { day: string; visits: number; pages: number }[] = [];
  for (let d = from; d <= today; d = shift(d, 1)) {
    const on = rows.results.filter((r) => r.day === d);
    daily.push({ day: d, visits: on.filter((r) => r.kind === 'visit').reduce((s, r) => s + r.count, 0), pages: on.filter((r) => r.kind === 'page').reduce((s, r) => s + r.count, 0) });
  }
  const byDesign = new Map<string, { views: number; orders: number; paid: number }>();
  const get = (c: string) => { let x = byDesign.get(c); if (!x) byDesign.set(c, (x = { views: 0, orders: 0, paid: 0 })); return x; };
  for (const r of rows.results) if (r.kind === 'design') get(r.key).views += r.count;
  for (const o of orders.results) if (o.design_code) { const x = get(o.design_code); x.orders++; if (o.payment_status === PAYMENT.confirmed) x.paid++; }
  return json({
    days, from, to: today,
    totals: {
      visits: sum('visit'), pages: sum('page'), designViews: sum('design'),
      order: sum('funnel', 'order'), review: sum('funnel', 'review'), submit: sum('funnel', 'submit'),
      paid: orders.results.filter((o) => o.payment_status === PAYMENT.confirmed).length,
    },
    pages: PAGE_GROUPS.map((g) => ({ group: g, count: sum('page', g) })),
    daily,
    designs: [...byDesign.entries()].map(([code, x]) => ({ code, name: names.get(code) ?? code, ...x })).sort((a, b) => b.views - a.views || b.orders - a.orders).slice(0, 30),
  });
}

/** Keeps about 13 months of counters. */
export async function trimStats(env: Env) {
  await env.DB.prepare('DELETE FROM stats WHERE day < ?').bind(shift(todayInMalaysia(), -400)).run();
}

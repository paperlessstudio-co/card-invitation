/// <reference types="@cloudflare/workers-types" />
// paperless.co Cloudflare Worker.
// Runs only for /api/* (the order system) and the preview videos (see "run_worker_first" in wrangler.jsonc).
// Every page, picture and font is served directly by Cloudflare as a static file, as before.
import { serveVideo } from './video';
import { HttpError, checkSameSite, ensureSchema, errorResponse, json, type Env } from './lib';
import { approveQuote, saveDraft, submit, track, trackReceipt, upload } from './orders';
import { approveQuoteAsAdmin, exportCsv, file, listOrders, login, logout, orderDetail, requireAdmin, setNotes, setPayment, setProgress, setQuote } from './admin';

async function api(req: Request, env: Env, url: URL, ctx: ExecutionContext): Promise<Response> {
  const p = url.pathname, m = req.method;
  if (!env.DB || !env.FILES) throw new HttpError(503, 'Online ordering isn’t switched on yet. Please message us on Threads @paperlessstudio.co.');
  if (m !== 'GET' && m !== 'HEAD') checkSameSite(req, url);
  await ensureSchema(env);

  // Customer
  if (m === 'POST' && p === '/api/uploads') return upload(req, env, url);
  if (m === 'POST' && p === '/api/orders/draft') return saveDraft(req, env);
  if (m === 'POST' && p === '/api/orders/submit') return submit(req, env, url, ctx);
  if (m === 'POST' && p === '/api/track') return track(req, env);
  if (m === 'POST' && p === '/api/track/approve') return approveQuote(req, env);
  if (m === 'POST' && p === '/api/track/receipt') return trackReceipt(req, env, url, ctx);

  // Admin
  if (m === 'POST' && p === '/api/admin/login') return login(req, env);
  if (m === 'POST' && p === '/api/admin/logout') return logout(req, env, false);
  if (p.startsWith('/api/admin/')) {
    await requireAdmin(req, env);
    if (m === 'GET' && p === '/api/admin/session') return json({ ok: true });
    if (m === 'POST' && p === '/api/admin/logout-everywhere') return logout(req, env, true);
    if (m === 'GET' && p === '/api/admin/orders') return listOrders(env);
    if (m === 'GET' && p === '/api/admin/export.csv') return exportCsv(env);
    let r: RegExpExecArray | null;
    if (m === 'GET' && (r = /^\/api\/admin\/files\/([^/]+)$/.exec(p))) return file(env, r[1], url);
    if ((r = /^\/api\/admin\/orders\/([^/]+)(?:\/([a-z-]+))?$/.exec(p))) {
      const [, ref, action] = r;
      if (m === 'GET' && !action) return orderDetail(env, ref);
      if (m === 'POST' && action === 'payment') return setPayment(req, env, ref);
      if (m === 'POST' && action === 'progress') return setProgress(req, env, ref);
      if (m === 'POST' && action === 'notes') return setNotes(req, env, ref);
      if (m === 'POST' && action === 'quote') return setQuote(req, env, ref);
      if (m === 'POST' && action === 'quote-approve') return approveQuoteAsAdmin(env, ref);
    }
  }
  throw new HttpError(404, 'Not found.');
}

/** Daily clean-up: unfinished drafts (3 days), uploads never attached to an order (1 day), old limits and sessions. */
async function cleanup(env: Env) {
  await ensureSchema(env);
  const day = 86400_000, now = Date.now();
  const draftCutoff = new Date(now - 3 * day).toISOString(), uploadCutoff = new Date(now - day).toISOString();
  const stale = await env.DB.prepare(
    `SELECT id, file_key FROM files WHERE (ref IS NULL AND created_at < ?1) OR ref IN (SELECT ref FROM orders WHERE state = 'draft' AND updated_at < ?2) LIMIT 200`)
    .bind(uploadCutoff, draftCutoff).all<{ id: string; file_key: string }>();
  if (stale.results.length) {
    // KV deletes one key at a time; 200 a day stays well inside the free plan.
    for (const f of stale.results) await env.FILES.delete(f.file_key);
    await env.DB.batch(stale.results.map((f) => env.DB.prepare('DELETE FROM files WHERE id = ?').bind(f.id)));
  }
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM orders WHERE state = 'draft' AND updated_at < ? AND ref NOT IN (SELECT ref FROM files WHERE ref IS NOT NULL)`).bind(draftCutoff),
    env.DB.prepare('DELETE FROM rate_limits WHERE reset_at < ?').bind(Math.floor(now / 1000)),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(new Date(now).toISOString()),
  ]);
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      try { return await api(req, env, url, ctx); } catch (e) { return errorResponse(e); }
    }
    if (url.pathname.startsWith('/portfolio/') && url.pathname.endsWith('/preview.mp4')) return serveVideo(req, env);
    return env.ASSETS.fetch(req);
  },
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(cleanup(env));
  },
} satisfies ExportedHandler<Env>;

/// <reference types="@cloudflare/workers-types" />
// paperless.co Cloudflare Worker.
// Runs for the website's pages (to put the live catalogue in them), /api/* (orders, catalogue, Studio Manager),
// /media/* (uploaded design pictures and videos) and preview videos (see "run_worker_first" in wrangler.jsonc).
// Pictures, fonts and code files are served directly by Cloudflare as static files, as before.
import { serveVideo } from './video';
import { HttpError, checkSameSite, ensureSchema, errorResponse, json, type Env } from './lib';
import { approveQuote, saveDraft, submit, track, trackReceipt, upload } from './orders';
import {
  activity, addExpense, approveQuoteAsAdmin, deleteExpense, exportCsv, file, finance, getTemplates, listCustomers, listOrders, logMessage, login, logout,
  orderDetail, overview, requireAdmin, saveCustomer, saveTemplates, setDelivery, setDetails, setNotes, setPayment, setProgress, setQuote, setRequestStatus,
  setRevision, uploadOrderFile,
} from './admin';
import {
  adminCatalogue, catalogueApi, expirePromotions, orderCategories, orderDesigns, previewCatalogue, promotionAction, saveCategory, saveDesign,
  savePricing, savePromotion, serveMedia, servePage, setCategoryStatus, setDesignStatus, sitemap, uploadMedia,
} from './catalogue';

async function api(req: Request, env: Env, url: URL, ctx: ExecutionContext): Promise<Response> {
  const p = url.pathname, m = req.method;
  if (!env.DB || !env.FILES) throw new HttpError(503, 'Online ordering isn’t switched on yet. Please message us on Threads @paperlessstudio.co.');
  if (m !== 'GET' && m !== 'HEAD') checkSameSite(req, url);
  await ensureSchema(env);

  // Customer
  if (m === 'GET' && p === '/api/catalogue') return catalogueApi(env);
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
    if (m === 'GET' && p === '/api/admin/overview') return overview(env);
    if (m === 'GET' && p === '/api/admin/orders') return listOrders(env);
    if (m === 'GET' && p === '/api/admin/export.csv') return exportCsv(env);
    if (m === 'GET' && p === '/api/admin/customers') return listCustomers(env);
    if (m === 'GET' && p === '/api/admin/finance') return finance(env);
    if (m === 'POST' && p === '/api/admin/expenses') return addExpense(req, env);
    if (m === 'GET' && p === '/api/admin/activity') return activity(env, url);
    if (m === 'GET' && p === '/api/admin/templates') return getTemplates(env);
    if (m === 'POST' && p === '/api/admin/templates') return saveTemplates(req, env);
    // Catalogue, prices, promotions
    if (m === 'GET' && p === '/api/admin/catalogue') return adminCatalogue(env);
    if (m === 'GET' && p === '/api/admin/catalogue/preview') return previewCatalogue(env);
    if (m === 'POST' && p === '/api/admin/media') return uploadMedia(req, env, url);
    if (m === 'POST' && p === '/api/admin/pricing') return savePricing(req, env);
    if (m === 'POST' && p === '/api/admin/designs') return saveDesign(req, env, null);
    if (m === 'POST' && p === '/api/admin/designs/order') return orderDesigns(req, env);
    if (m === 'POST' && p === '/api/admin/categories') return saveCategory(req, env, null);
    if (m === 'POST' && p === '/api/admin/categories/order') return orderCategories(req, env);
    if (m === 'POST' && p === '/api/admin/promotions') return savePromotion(req, env, null);
    let r: RegExpExecArray | null;
    if (m === 'POST' && (r = /^\/api\/admin\/designs\/([A-Z]{1,3}\d{2,3})(?:\/(status))?$/.exec(p))) return r[2] ? setDesignStatus(req, env, r[1]) : saveDesign(req, env, r[1]);
    if (m === 'POST' && (r = /^\/api\/admin\/categories\/([a-z0-9-]{1,80})(?:\/(status))?$/.exec(p))) return r[2] ? setCategoryStatus(req, env, r[1]) : saveCategory(req, env, r[1]);
    if (m === 'POST' && (r = /^\/api\/admin\/promotions\/([a-z0-9-]{1,60})(?:\/(state))?$/.exec(p))) return r[2] ? promotionAction(req, env, r[1]) : savePromotion(req, env, r[1]);
    if (m === 'POST' && (r = /^\/api\/admin\/expenses\/(\d+)\/delete$/.exec(p))) return deleteExpense(env, r[1]);
    if (m === 'POST' && (r = /^\/api\/admin\/customers\/([0-9+]{9,14})$/.exec(p))) return saveCustomer(req, env, r[1]);
    if (m === 'GET' && (r = /^\/api\/admin\/files\/([^/]+)$/.exec(p))) return file(env, r[1], url);
    if ((r = /^\/api\/admin\/orders\/([^/]+)(?:\/([a-z-]+))?$/.exec(p))) {
      const [, ref, action] = r;
      if (m === 'GET' && !action) return orderDetail(env, ref);
      if (m === 'POST' && action === 'payment') return setPayment(req, env, ref);
      if (m === 'POST' && action === 'progress') return setProgress(req, env, ref);
      if (m === 'POST' && action === 'notes') return setNotes(req, env, ref);
      if (m === 'POST' && action === 'details') return setDetails(req, env, ref);
      if (m === 'POST' && action === 'revision') return setRevision(req, env, ref);
      if (m === 'POST' && action === 'delivery') return setDelivery(req, env, ref);
      if (m === 'POST' && action === 'message') return logMessage(req, env, ref);
      if (m === 'POST' && action === 'request-status') return setRequestStatus(req, env, ref);
      if (m === 'POST' && action === 'files') return uploadOrderFile(req, env, ref, url);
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
    if (url.pathname.startsWith('/media/')) return serveMedia(req, env, url);
    if (url.pathname.endsWith('.mp4')) return serveVideo(req, env);
    try {
      if (url.pathname === '/sitemap.xml' && env.DB) { await ensureSchema(env); return await sitemap(env, url); }
      if (env.DB) await ensureSchema(env);
    } catch (e) { console.error('database unavailable', e); return env.ASSETS.fetch(req); }
    return servePage(req, env, url);
  },
  /** Every hour: switch off promotions that reached their end date. Once a day (3 am Malaysia time): clean-up. */
  async scheduled(event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil((async () => {
      await ensureSchema(env);
      await expirePromotions(env);
      if (new Date(event.scheduledTime).getUTCHours() === 19) await cleanup(env);
    })());
  },
} satisfies ExportedHandler<Env>;

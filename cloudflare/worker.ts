/// <reference types="@cloudflare/workers-types" />
// paperless.co Cloudflare Worker.
// Runs for the website's pages (to put the live catalogue in them), /api/* (orders, catalogue, Studio Manager),
// /media/* (uploaded design pictures and videos) and preview videos (see "run_worker_first" in wrangler.jsonc).
// Pictures, fonts and code files are served directly by Cloudflare as static files, as before.
import { setItem } from './items';
import { serveVideo } from './video';
import { HttpError, addEvent, checkSameSite, ensureSchema, errorResponse, json, logActivity, type Env } from './lib';
import { draftReply, trackFile, writeReview } from './customer';
import { addReview, listReviews, reviewAction } from './reviews';
import { recordStats, statsReport, trimStats } from './stats';
import { approveQuote, saveDraft, submit, track, trackDocument, trackDocumentFile, trackReceipt, upload } from './orders';
import { addFileDeletionTasks, addTask, listTasks, openFileDeletionTasks, taskAction } from './checklist';
import { setStage } from './workflow';
import { TEMPLATE_PREFIX, production, serveTemplate, productionAction, renderApi, rendererInfo, saveRenderer, uploadMusic } from './production';
import { notifyStudio, pushInfo, pushSubscribe, pushTest, pushUnsubscribe } from './push';
import {
  activity, addExpense, createCustomOrder, autoCancelUnpaid, backupNow, downloadBackup, listBackups, monthlyBackup, morningSummary, setAutoCancel, approveQuoteAsAdmin, deleteExpense, orderDocument, unfinishedAction, exportCsv, file, finance, getTemplates, listCustomers, listOrders, logMessage, login, logout,
  orderDetail, overview, requireAdmin, saveCustomer, saveTemplates, setDelivery, setDetails, setNotes, setPayment, setProgress, setQuote, setRequestStatus,
  setRevision, uploadOrderFile,
} from './admin';
import { fullBackup } from './backup';
import {
  adminProducts, deleteLibraryDesign, deleteProduct, orderDivisions, orderLibrary, orderProducts, saveDivision, saveLibraryDesign, saveProduct, setExpansion,
  readInvitations, readProducts, setLibraryStatus, setProductStatus,
} from './products';
import { adminBundles, deleteBundle, orderBundles, saveBundle, setBundleStatus } from './bundles';
import {
  adminCatalogue, catalogueApi, catalogueChanged, useLiveCatalogue, ensureCatalogueSeeded, expirePromotions, orderCategories, orderDesigns, previewCatalogue, promotionAction, saveCategory, saveDesign,
  savePricing, savePromotion, saveSubs, setDesignSub, serveMedia, servePage, setCategoryStatus, setDesignStatus, sitemap, uploadMedia,
} from './catalogue';

async function api(req: Request, env: Env, url: URL, ctx: ExecutionContext): Promise<Response> {
  const p = url.pathname, m = req.method;
  if (!env.DB || !env.FILES) throw new HttpError(503, 'Online ordering isn’t switched on yet. Please message us on Threads @paperlessstudio.co.');
  await ensureSchema(env);
  // The renderer (GitHub Actions or a computer) works through signed job links, from outside the website.
  let rj: RegExpExecArray | null;
  if ((rj = /^\/api\/render\/([A-Za-z0-9_-]{16})\/(\d{9,11})\/([A-Za-z0-9_-]{20,64})(?:\/(music|file|done))?$/.exec(p))) return renderApi(req, env, url, rj[1], rj[2], rj[3], rj[4], ctx);
  if (m !== 'GET' && m !== 'HEAD') checkSameSite(req, url);

  // Customer
  if (m === 'GET' && p === '/api/catalogue') return catalogueApi(env);
  if (m === 'POST' && p === '/api/uploads') return upload(req, env, url);
  if (m === 'POST' && p === '/api/orders/draft') return saveDraft(req, env);
  if (m === 'POST' && p === '/api/orders/submit') return submit(req, env, url, ctx);
  if (m === 'POST' && p === '/api/track') return track(req, env);
  if (m === 'POST' && p === '/api/track/approve') return approveQuote(req, env, ctx);
  if (m === 'POST' && p === '/api/track/receipt') return trackReceipt(req, env, url, ctx);
  if (m === 'POST' && p === '/api/track/document') return trackDocument(req, env);
  if (m === 'POST' && p === '/api/track/draft') return draftReply(req, env, ctx);
  if (m === 'POST' && p === '/api/track/review') return writeReview(req, env, ctx);
  if (m === 'POST' && p === '/api/stats') return recordStats(req, env);
  let tf: RegExpExecArray | null;
  if (m === 'GET' && (tf = /^\/api\/track\/file\/([A-Za-z0-9_-]{16,40})\/(\d{9,11})\/([A-Za-z0-9_-]{20,64})$/.exec(p))) return trackFile(req, env, tf[1], tf[2], tf[3]);
  let d: RegExpExecArray | null;
  if (m === 'GET' && (d = /^\/api\/track\/document\/(PS-[2-9A-HJKMNP-Z]{6})\/(receipt|quotation)\/(\d{9,11})\/([A-Za-z0-9_-]{20,64})$/.exec(p))) return trackDocumentFile(env, url, d[1], d[2] as 'receipt' | 'quotation', d[3], d[4]);

  // Admin
  if (m === 'POST' && p === '/api/admin/login') return login(req, env);
  if (m === 'POST' && p === '/api/admin/logout') return logout(req, env, false);
  if (p.startsWith('/api/admin/')) {
    await requireAdmin(req, env);
    if (m === 'GET' && p === '/api/admin/session') return json({ ok: true });
    if (m === 'POST' && p === '/api/admin/logout-everywhere') return logout(req, env, true);
    if (m === 'GET' && p === '/api/admin/overview') return overview(env);
    if (m === 'GET' && p === '/api/admin/orders') return listOrders(env);
    if (m === 'POST' && p === '/api/admin/orders') return createCustomOrder(req, env);
    if (m === 'GET' && p === '/api/admin/export.csv') return exportCsv(env);
    if (m === 'GET' && p === '/api/admin/customers') return listCustomers(env);
    if (m === 'GET' && p === '/api/admin/finance') return finance(env);
    if (m === 'POST' && p === '/api/admin/expenses') return addExpense(req, env);
    if (m === 'GET' && p === '/api/admin/activity') return activity(env, url);
    if (m === 'GET' && p === '/api/admin/templates') return getTemplates(env);
    if (m === 'POST' && p === '/api/admin/templates') return saveTemplates(req, env);
    // Phone notifications
    if (m === 'GET' && p === '/api/admin/push') return pushInfo(env);
    if (m === 'POST' && p === '/api/admin/push/subscribe') return pushSubscribe(req, env);
    if (m === 'POST' && p === '/api/admin/push/unsubscribe') return pushUnsubscribe(req, env);
    if (m === 'POST' && p === '/api/admin/push/test') return pushTest(env);
    if (m === 'POST' && p === '/api/admin/settings/auto-cancel') return setAutoCancel(req, env);
    if (m === 'GET' && p.startsWith('/api/admin' + TEMPLATE_PREFIX)) return serveTemplate(req, env, url);
    if (m === 'GET' && p === '/api/admin/renderer') return rendererInfo(env);
    if (m === 'POST' && p === '/api/admin/renderer') return saveRenderer(req, env);
    if (m === 'GET' && p === '/api/admin/checklist') return listTasks(env);
    if (m === 'GET' && p === '/api/admin/reviews') return listReviews(env);
    if (m === 'POST' && p === '/api/admin/reviews') return addReview(req, env);
    if (m === 'GET' && p === '/api/admin/stats') return statsReport(env, url);
    if (m === 'POST' && p === '/api/admin/checklist') return addTask(req, env);
    // Backups
    if (m === 'GET' && p === '/api/admin/backups') return listBackups(env);
    if (m === 'POST' && p === '/api/admin/backups') return backupNow(env);
    if (m === 'GET' && p === '/api/admin/backup/full') return fullBackup(env);
    // Products, divisions and the Design Library (expansion). Every change refreshes the website's catalogue.
    if (p.startsWith('/api/admin/products') || p.startsWith('/api/admin/divisions') || p.startsWith('/api/admin/library') || p.startsWith('/api/admin/bundles') || p === '/api/admin/expansion') {
      await ensureCatalogueSeeded(env);
      if (m === 'GET' && p === '/api/admin/products') return adminProducts(env);
      if (m === 'GET' && p === '/api/admin/bundles') return adminBundlesApi(env);
      if (m !== 'POST') throw new HttpError(404, 'Not found.');
      const res = await productsApi(req, env, p);
      if (res.ok) await catalogueChanged(env);
      return res;
    }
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
    if (m === 'POST' && (r = /^\/api\/admin\/checklist\/(\d{1,10})$/.exec(p))) return taskAction(req, env, r[1]);
    if (m === 'POST' && (r = /^\/api\/admin\/designs\/([A-Z]{1,3}\d{2,3})\/sub$/.exec(p))) return setDesignSub(req, env, r[1]);
    if (m === 'POST' && (r = /^\/api\/admin\/designs\/([A-Z]{1,3}\d{2,3})(?:\/(status))?$/.exec(p))) return r[2] ? setDesignStatus(req, env, r[1]) : saveDesign(req, env, r[1]);
    if (m === 'POST' && (r = /^\/api\/admin\/categories\/([a-z0-9-]{1,80})\/subs$/.exec(p))) return saveSubs(req, env, r[1]);
    if (m === 'POST' && (r = /^\/api\/admin\/categories\/([a-z0-9-]{1,80})(?:\/(status))?$/.exec(p))) return r[2] ? setCategoryStatus(req, env, r[1]) : saveCategory(req, env, r[1]);
    if (m === 'POST' && (r = /^\/api\/admin\/promotions\/([a-z0-9-]{1,60})(?:\/(state))?$/.exec(p))) return r[2] ? promotionAction(req, env, r[1]) : savePromotion(req, env, r[1]);
    if (m === 'POST' && (r = /^\/api\/admin\/expenses\/(\d+)\/delete$/.exec(p))) return deleteExpense(env, r[1]);
    if (m === 'POST' && (r = /^\/api\/admin\/reviews\/(\d{1,10})$/.exec(p))) return reviewAction(req, env, r[1]);
    if (m === 'POST' && (r = /^\/api\/admin\/unfinished\/(PS-[2-9A-HJKMNP-Z]{6})$/.exec(p))) return unfinishedAction(req, env, r[1]);
    if (m === 'POST' && (r = /^\/api\/admin\/customers\/([0-9+]{9,14})$/.exec(p))) return saveCustomer(req, env, r[1]);
    if (m === 'GET' && (r = /^\/api\/admin\/files\/([^/]+)$/.exec(p))) return file(env, r[1], url);
    if (m === 'GET' && (r = /^\/api\/admin\/backups\/([^/]+)$/.exec(p))) return downloadBackup(env, r[1]);
    if (m === 'POST' && (r = /^\/api\/admin\/orders\/([^/]+)\/items\/(\d{1,10})$/.exec(p))) { await setItem(req, env, r[1], r[2]); return orderDetail(env, r[1]); }
    if ((r = /^\/api\/admin\/orders\/([^/]+)(?:\/([a-z-]+))?$/.exec(p))) {
      const [, ref, action] = r;
      if (m === 'GET' && !action) return orderDetail(env, ref);
      if (m === 'POST' && action === 'payment') return setPayment(req, env, ref);
      if (m === 'POST' && action === 'progress') return setProgress(req, env, ref);
      if (m === 'POST' && action === 'stage') { await setStage(req, env, ref); return orderDetail(env, ref); }
      if (m === 'POST' && action === 'notes') return setNotes(req, env, ref);
      if (m === 'POST' && action === 'details') return setDetails(req, env, ref);
      if (m === 'POST' && action === 'revision') return setRevision(req, env, ref);
      if (m === 'POST' && action === 'delivery') return setDelivery(req, env, ref);
      if (m === 'POST' && action === 'message') return logMessage(req, env, ref);
      if (m === 'POST' && action === 'request-status') return setRequestStatus(req, env, ref);
      if (m === 'POST' && action === 'files') return uploadOrderFile(req, env, ref, url);
      if (m === 'POST' && action === 'quote') return setQuote(req, env, ref);
      if (m === 'POST' && action === 'quote-approve') return approveQuoteAsAdmin(env, ref);
      if (m === 'GET' && (action === 'receipt' || action === 'quotation')) return orderDocument(env, ref, action, url);
      if (m === 'GET' && action === 'production') return production(env, ref, url.origin);
      if (m === 'POST' && action === 'production') return productionAction(req, env, ref, url, ctx);
      if (m === 'POST' && action === 'music') return uploadMusic(req, env, ref, url);
    }
  }
  throw new HttpError(404, 'Not found.');
}

/** GET /api/admin/bundles — the All-in-One packages with what each still needs and its worth at today's prices. */
async function adminBundlesApi(env: Env): Promise<Response> {
  await useLiveCatalogue(env);
  const [a, inv] = await Promise.all([readProducts(env), readInvitations(env)]);
  return json({ ...await adminBundles(env, a, inv), now: new Date().toISOString() });
}

/** The admin's changes to products, divisions and the Design Library (POST only). */
async function productsApi(req: Request, env: Env, p: string): Promise<Response> {
  let r: RegExpExecArray | null;
  if (p === '/api/admin/products') return saveProduct(req, env, null);
  if (p === '/api/admin/products/order') return orderProducts(req, env);
  if (p === '/api/admin/divisions') return saveDivision(req, env, null);
  if (p === '/api/admin/divisions/order') return orderDivisions(req, env);
  if (p === '/api/admin/library') return saveLibraryDesign(req, env, null);
  if (p === '/api/admin/library/order') return orderLibrary(req, env);
  if (p === '/api/admin/expansion') return setExpansion(req, env);
  if (p === '/api/admin/bundles') return saveBundle(req, env, null);
  if (p === '/api/admin/bundles/order') return orderBundles(req, env);
  if ((r = /^\/api\/admin\/bundles\/([a-z0-9-]{1,80})(?:\/(status|delete))?$/.exec(p))) return r[2] === 'status' ? setBundleStatus(req, env, r[1]) : r[2] === 'delete' ? deleteBundle(env, r[1]) : saveBundle(req, env, r[1]);
  if ((r = /^\/api\/admin\/products\/([a-z0-9-]{1,80})(?:\/(status|delete))?$/.exec(p))) return r[2] === 'status' ? setProductStatus(req, env, r[1]) : r[2] === 'delete' ? deleteProduct(env, r[1]) : saveProduct(req, env, r[1]);
  if ((r = /^\/api\/admin\/divisions\/([a-z0-9-]{1,80})$/.exec(p))) return saveDivision(req, env, r[1]);
  if ((r = /^\/api\/admin\/library\/([A-Z]{2,5}\d{2,3})(?:\/(status|delete))?$/.exec(p))) return r[2] === 'status' ? setLibraryStatus(req, env, r[1]) : r[2] === 'delete' ? deleteLibraryDesign(env, r[1]) : saveLibraryDesign(req, env, r[1]);
  throw new HttpError(404, 'Not found.');
}

/**
 * Daily clean-up: unfinished drafts (3 days), uploads never attached to an order (1 day), files of orders finished
 * 90+ days ago, old limits and sessions.
 */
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
  // Storage clean-up: 90 days after an order was delivered (or cancelled), its receipts, reference pictures and
  // uploaded drafts are deleted. The order itself, its history and its payment records are kept.
  const oldCutoff = new Date(now - 90 * day).toISOString();
  const old = await env.DB.prepare(
    `SELECT f.id, f.file_key, f.ref FROM files f JOIN orders o ON o.ref = f.ref
     WHERE o.state = 'submitted' AND o.progress IN ('Delivered', 'Cancelled')
       AND COALESCE((SELECT MAX(e.at) FROM events e WHERE e.ref = o.ref AND e.kind = 'progress' AND e.value = o.progress), o.updated_at) < ? LIMIT 200`)
    .bind(oldCutoff).all<{ id: string; file_key: string; ref: string }>();
  if (old.results.length) {
    for (const f of old.results) await env.FILES.delete(f.file_key);
    await env.DB.batch(old.results.map((f) => env.DB.prepare('DELETE FROM files WHERE id = ?').bind(f.id)));
    const refs = [...new Set(old.results.map((f) => f.ref))];
    for (const ref of refs) await addEvent(env, ref, 'system', 'file', 'Receipts and pictures deleted 90 days after the order ended (storage clean-up). The order and payment records are kept.');
    await logActivity(env, 'storage', `Storage clean-up: ${old.results.length} old file(s) deleted from ${refs.length} order(s) finished 90+ days ago`);
  }
  await env.DB.batch([
    // Products of drafts that are about to be deleted (the same rule as the draft itself).
    env.DB.prepare(`DELETE FROM order_items WHERE ref IN (SELECT ref FROM orders WHERE state = 'draft' AND updated_at < ? AND ref NOT IN (SELECT ref FROM files WHERE ref IS NOT NULL))`).bind(draftCutoff),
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
    // Production templates are never public: the studio's live preview reads them through /api/admin/studio-tpl/
    // (signed in), and the renderer uses the files in the repository.
    if (url.pathname.startsWith(TEMPLATE_PREFIX)) return new Response('Not found', { status: 404 });
    if (url.pathname.endsWith('.mp4')) return serveVideo(req, env);
    try {
      if (url.pathname === '/sitemap.xml' && env.DB) { await ensureSchema(env); return await sitemap(env, url); }
      if (env.DB) await ensureSchema(env);
    } catch (e) { console.error('database unavailable', e); return env.ASSETS.fetch(req); }
    return servePage(req, env, url);
  },
  /**
   * Every hour: switch off promotions that reached their end date.
   * 3.23 am Malaysia time: clean-up, auto-cancel (if switched on) and, on the 1st of the month, the backup.
   * 8.23 am Malaysia time: the morning summary notification, and "delete files" (day 7 after delivery) on the
   * checklist with its own notification.
   */
  async scheduled(event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil((async () => {
      await ensureSchema(env);
      await expirePromotions(env);
      const hour = new Date(event.scheduledTime).getUTCHours();
      if (hour === 19) {
        await cleanup(env);
        await trimStats(env);
        const cancelled = await autoCancelUnpaid(env);
        if (cancelled.length) await notifyStudio(env, { title: `${cancelled.length} unpaid order${cancelled.length === 1 ? '' : 's'} cancelled`, body: `No payment after 3 days: ${cancelled.join(', ')}`, url: '/admin?view=orders', tag: 'auto-cancel' });
        await monthlyBackup(env);
      }
      if (hour === 0) {
        // Day 7 after delivery: "Delete files from Google Drive" goes on the checklist, then its own notification.
        await addFileDeletionTasks(env);
        const files = await openFileDeletionTasks(env);
        const m = await morningSummary(env); if (m) await notifyStudio(env, m);
        if (files.length) await notifyStudio(env, {
          title: `🗑 Delete files from Google Drive · ${files.length} order${files.length === 1 ? '' : 's'}`,
          body: `Customers’ 7 days to save their files are up: ${files.map((f) => `${f.ref} (${f.name})`).join(', ')}. Delete them in Drive, then tick it in My Checklist.`,
          url: '/admin?view=checklist', tag: 'files-delete',
        });
      }
    })());
  },
} satisfies ExportedHandler<Env>;

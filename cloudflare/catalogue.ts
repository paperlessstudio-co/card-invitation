/// <reference types="@cloudflare/workers-types" />
// The catalogue on the server: designs, categories, prices and promotions live in the D1 database (the single
// source of truth for the website, the order form and the admin). This file:
//   • fills the database from the original catalogue files the first time (nothing is lost or changed);
//   • puts the live catalogue into every page of the website (so admin changes show at once);
//   • serves uploaded design pictures and videos (/media/…);
//   • handles the admin's catalogue, price and promotion changes, with checks on every field.
import {
  CODE_PATTERN, applyCatalogue, comboSpecialSeed, seedCatalogue, type AddonDef, type CatalogueData, type CustomPricing, type Design, type DesignStatus,
  type PackageDef, type Promotion,
} from '../src/data/catalogue';
import type { Collection, SubCategory } from '../src/data/collections';
import { HttpError, cleanFileName, extFor, json, logActivity, nowIso, randomId, readJson, sniffType, type Env } from './lib';
import { bufferResponse } from './video';
import { bool, fail, list, mediaPath, price, slugify, str } from './clean';
import { publishedReviews } from './reviews';
import { expansionData } from './products';
import { publicBundles, readBundles } from './bundles';

type Row = Record<string, any>;
export type PromoState = 'active' | 'scheduled' | 'inactive' | 'expired' | 'archived';
export interface AdminPromotion extends Promotion { enabled: boolean; archived: boolean; state: PromoState; createdAt: string; updatedAt: string }
export interface Pricing { packages: PackageDef[]; addons: AddonDef[]; custom: CustomPricing }

/* ================= first run: move the catalogue into the database ================= */

let seeded = false;
async function ensureSeeded(env: Env) {
  if (seeded) return;
  if (!(await env.DB.prepare(`SELECT 1 FROM meta WHERE key = 'catalogue_seeded'`).first())) {
    const s = seedCatalogue(), now = nowIso();
    const { enabled, ...promoData } = comboSpecialSeed();
    await env.DB.batch([
      ...s.categories.map((c) => { const { slug, code, name, status, sort, ...data } = c; return env.DB.prepare(
        `INSERT OR IGNORE INTO categories (slug, code, name, status, sort, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(slug, code, name, status ?? 'published', sort ?? 0, JSON.stringify(data), now, now); }),
      ...s.designs.map((d) => env.DB.prepare(
        `INSERT OR IGNORE INTO designs (code, category, status, sort, data, created_at, updated_at, published_at) VALUES (?, ?, 'published', ?, ?, ?, ?, ?)`)
        .bind(d.code, d.collection, d.order ?? 0, JSON.stringify(stripColumns(d)), (d.added || now.slice(0, 10)) + 'T00:00:00.000Z', now, now)),
      env.DB.prepare(`INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES ('pricing', ?, ?)`).bind(JSON.stringify(s.pricing), now),
      env.DB.prepare(`INSERT OR IGNORE INTO promotions (id, enabled, archived, data, created_at, updated_at) VALUES (?, ?, 0, ?, ?, ?)`)
        .bind(promoData.id, enabled ? 1 : 0, JSON.stringify(promoData), now, now),
      env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('catalogue_seeded', ?)`).bind(now),
      env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('catalogue_version', ?)`).bind(Date.now().toString(36)),
    ]);
    await logActivity(env, 'catalogue', `Catalogue moved into the Studio Manager: ${s.designs.length} designs, ${s.categories.length} categories, standard prices and the Combo Special promotion (${enabled ? 'ON' : 'OFF'}), exactly as on the website.`);
  } else {
    // Designs added to src/data/designs.json after the move (e.g. catalogued from the Drive folder by a developer)
    // are added once, as published. Anything already in the database (edited, unpublished or archived in the
    // Studio Manager) is never touched.
    const s = seedCatalogue(), now = nowIso();
    const have = new Set((await env.DB.prepare('SELECT code FROM designs').all<Row>()).results.map((r) => r.code));
    const cats = new Set((await env.DB.prepare('SELECT slug FROM categories').all<Row>()).results.map((r) => r.slug));
    const fresh = s.designs.filter((d) => !have.has(d.code));
    const freshCats = s.categories.filter((c) => !cats.has(c.slug) && fresh.some((d) => d.collection === c.slug));
    if (fresh.length) {
      await env.DB.batch([
        ...freshCats.map((c) => { const { slug, code, name, status, sort, ...data } = c; return env.DB.prepare(
          `INSERT OR IGNORE INTO categories (slug, code, name, status, sort, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
          .bind(slug, code, name, status ?? 'published', sort ?? 0, JSON.stringify(data), now, now); }),
        ...fresh.map((d) => env.DB.prepare(
          `INSERT OR IGNORE INTO designs (code, category, status, sort, data, created_at, updated_at, published_at) VALUES (?, ?, 'published', ?, ?, ?, ?, ?)`)
          .bind(d.code, d.collection, d.order ?? 0, JSON.stringify(stripColumns(d)), now, now, now)),
      ]);
      await changed(env);
      await logActivity(env, 'catalogue', `New design${fresh.length === 1 ? '' : 's'} from the website update added: ${fresh.map((d) => d.code).join(', ')}`);
    }
  }
  await ensureSubCategories(env);
  await ensureExpressAddon(env);
  await ensureFrontBackTexts(env);
  await ensureProductNames(env);
  seeded = true;
}

/**
 * Once (owner, 2026-12-17): adds the Express add-on (first draft within 24 hours, +RM5) to the live price list,
 * which was copied into the database before it existed. Its price is then changed in /admin → Prices.
 */
async function ensureExpressAddon(env: Env) {
  if (await env.DB.prepare(`SELECT 1 FROM meta WHERE key = 'addon_express_added'`).first()) return;
  const row = await env.DB.prepare(`SELECT value FROM settings WHERE key = 'pricing'`).first<Row>();
  const seed = seedCatalogue().pricing.addons.find((a) => a.id === 'express');
  if (row && seed) {
    const pricing = JSON.parse(row.value) as Pricing;
    if (!pricing.addons.some((a) => a.id === 'express')) {
      pricing.addons.push(seed);
      await env.DB.prepare(`UPDATE settings SET value = ?, updated_at = ? WHERE key = 'pricing'`).bind(JSON.stringify(pricing), nowIso()).run();
      await logActivity(env, 'prices', `New add-on: ${seed.label} +RM${seed.price}`);
      await changed(env);
    }
  }
  await env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('addon_express_added', ?)`).bind(nowIso()).run();
}

/** Package texts before the owner's front-and-back rule (2026-12-19); only these are replaced. */
const OLD_PACKAGE_TEXTS: Record<string, string> = {
  image: 'A personalised digital invitation card delivered as an image file.',
  'video-image': 'The animated video plus the static image card — share both with your guests.',
};

/**
 * Once (owner, 2026-12-19: "static image tu akan dapat dua, ibarat depan belakang card physical tapi in digital"):
 * the live price list was copied into the database with the old package texts, so the Static Image and Combo texts
 * are updated there too. A text the studio changed itself is left as it is.
 */
async function ensureFrontBackTexts(env: Env) {
  if (await env.DB.prepare(`SELECT 1 FROM meta WHERE key = 'package_texts_front_back'`).first()) return;
  const row = await env.DB.prepare(`SELECT value FROM settings WHERE key = 'pricing'`).first<Row>();
  if (row) {
    const pricing = JSON.parse(row.value) as Pricing, seed = seedCatalogue().pricing.packages;
    let n = 0;
    for (const p of pricing.packages) {
      const text = seed.find((s) => s.id === p.id)?.text;
      if (OLD_PACKAGE_TEXTS[p.id] && p.text === OLD_PACKAGE_TEXTS[p.id] && text) { p.text = text; n++; }
    }
    if (n) {
      await env.DB.prepare(`UPDATE settings SET value = ?, updated_at = ? WHERE key = 'pricing'`).bind(JSON.stringify(pricing), nowIso()).run();
      await logActivity(env, 'prices', 'Static Image now described as two images, front and back');
      await changed(env);
    }
  }
  await env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('package_texts_front_back', ?)`).bind(nowIso()).run();
}

/**
 * Product names before the owner's naming update (2026-12-21): Static Image Invitation → Digital E-Card, Video
 * Invitation → Animated Video Invitation, Combo (Video + Static Image) → Digital Invitation Bundle. Only a value that
 * is still exactly the old starting text is replaced; anything the studio wrote itself is left as it is. Package
 * ids, prices and existing orders are never touched.
 */
const OLD_PACKAGE_NAMES: Record<string, { label: string; short: string; text?: string }> = {
  image: { label: 'Static Image Invitation', short: 'Static Image' },
  video: { label: 'Video Invitation', short: 'Video' },
  'video-image': { label: 'Combo Package (Video + Static Image)', short: 'Combo · Video + Image', text: 'The animated video plus the static image cards (front and back) — share them with your guests.' },
};
const OLD_PDF_ADDON = { label: 'PDF of Video Invitation', text: 'Every page of your video invitation as one PDF file, easy to share and print. With the Video or Combo package.' };
const OLD_PROMO = { name: 'Combo Special', description: 'Video Invitation + Static Image Combo at a special price.', banner: 'Promo: Combo Package (Video + Static Image) only RM10 for every design' };

async function ensureProductNames(env: Env) {
  if (await env.DB.prepare(`SELECT 1 FROM meta WHERE key = 'package_names_2026_12'`).first()) return;
  const seed = seedCatalogue(), promoSeed = comboSpecialSeed(), now = nowIso();
  const done: string[] = [];
  const row = await env.DB.prepare(`SELECT value FROM settings WHERE key = 'pricing'`).first<Row>();
  if (row) {
    const pricing = JSON.parse(row.value) as Pricing;
    let n = 0;
    for (const p of pricing.packages) {
      const old = OLD_PACKAGE_NAMES[p.id], fresh = seed.pricing.packages.find((s) => s.id === p.id);
      if (!old || !fresh) continue;
      if (p.label === old.label) { p.label = fresh.label; n++; }
      if (p.short === old.short) { p.short = fresh.short; n++; }
      if (old.text && p.text === old.text) { p.text = fresh.text; n++; }
    }
    const pdf = pricing.addons.find((a) => a.id === 'pdf'), pdfSeed = seed.pricing.addons.find((a) => a.id === 'pdf');
    if (pdf && pdfSeed) {
      if (pdf.label === OLD_PDF_ADDON.label) { pdf.label = pdfSeed.label; n++; }
      if (pdf.text === OLD_PDF_ADDON.text) { pdf.text = pdfSeed.text; n++; }
    }
    if (n) {
      await env.DB.prepare(`UPDATE settings SET value = ?, updated_at = ? WHERE key = 'pricing'`).bind(JSON.stringify(pricing), now).run();
      done.push('price list');
    }
  }
  const promo = await env.DB.prepare(`SELECT data FROM promotions WHERE id = ?`).bind(promoSeed.id).first<Row>();
  if (promo) {
    const p = JSON.parse(promo.data) as Promotion;
    let n = 0;
    if (p.name === OLD_PROMO.name) { p.name = promoSeed.name; n++; }
    if (p.description === OLD_PROMO.description) { p.description = promoSeed.description; n++; }
    if (p.banner === OLD_PROMO.banner) { p.banner = promoSeed.banner; n++; }
    if (n) {
      await env.DB.prepare(`UPDATE promotions SET data = ?, updated_at = ? WHERE id = ?`).bind(JSON.stringify(p), now, promoSeed.id).run();
      done.push(`promotion “${p.name}”`);
    }
  }
  if (done.length) {
    await logActivity(env, 'prices', `Product names updated (${done.join(', ')}): Digital E-Card, Animated Video Invitation, Digital Invitation Bundle. Prices unchanged.`);
    await changed(env);
  }
  await env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('package_names_2026_12', ?)`).bind(now).run();
}

/**
 * Once: adds the starting sub-categories (Wedding → Floral, Fairy Tale…) to categories that have none yet, and
 * puts the existing designs into them. Categories and designs the studio already organised are never changed.
 */
async function ensureSubCategories(env: Env) {
  if (await env.DB.prepare(`SELECT 1 FROM meta WHERE key = 'subcategories_seeded'`).first()) return;
  const seed = seedCatalogue(), now = nowIso();
  const [cats, des] = await env.DB.batch([env.DB.prepare('SELECT slug, data FROM categories'), env.DB.prepare('SELECT code, category, data FROM designs')]);
  const stmts: D1PreparedStatement[] = [];
  const subsBySlug = new Map<string, Set<string>>();
  for (const r of cats.results as Row[]) {
    const data = JSON.parse(r.data);
    if (Array.isArray(data.subs)) { subsBySlug.set(r.slug, new Set(data.subs.map((x: Row) => x.slug))); continue; }
    const subs = seed.categories.find((c) => c.slug === r.slug)?.subs;
    if (!subs?.length) continue;
    subsBySlug.set(r.slug, new Set(subs.map((x) => x.slug)));
    stmts.push(env.DB.prepare('UPDATE categories SET data = ?, updated_at = ? WHERE slug = ?').bind(JSON.stringify({ ...data, subs }), now, r.slug));
  }
  let placed = 0;
  for (const r of des.results as Row[]) {
    const data = JSON.parse(r.data);
    if ('sub' in data) continue;
    const sub = seed.designs.find((d) => d.code === r.code)?.sub;
    if (!sub || !subsBySlug.get(r.category)?.has(sub)) continue;
    stmts.push(env.DB.prepare('UPDATE designs SET data = ? WHERE code = ?').bind(JSON.stringify({ ...data, sub }), r.code));
    placed++;
  }
  stmts.push(env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('subcategories_seeded', ?)`).bind(now));
  await env.DB.batch(stmts);
  if (stmts.length > 1) {
    await changed(env);
    await logActivity(env, 'catalogue', `Sub-categories added (e.g. Wedding → Floral, Fairy Tale) and ${placed} design(s) placed in them. Change them in Catalogue Management → Categories.`);
  }
}

/** Database columns that are stored outside the design's JSON. */
const stripColumns = (d: Design) => { const { status: _s, order: _o, ...rest } = d; return rest; };

/* ================= reading the catalogue ================= */

const promoState = (p: Promotion, enabled: boolean, archived: boolean, now = Date.now()): PromoState =>
  archived ? 'archived'
    : p.endAt && Date.parse(p.endAt) <= now ? 'expired'
    : !enabled ? 'inactive'
    : p.startAt && Date.parse(p.startAt) > now ? 'scheduled'
    : 'active';

const toCategory = (r: Row): Collection => ({ ...JSON.parse(r.data), slug: r.slug, code: r.code, name: r.name, status: r.status, sort: r.sort });
const toDesign = (r: Row): Design => ({ ...JSON.parse(r.data), code: r.code, collection: r.category, status: r.status, order: r.sort });
const toPromotion = (r: Row, now = Date.now()): AdminPromotion => {
  const p = JSON.parse(r.data) as Promotion;
  return { ...p, id: r.id, enabled: !!r.enabled, archived: !!r.archived, state: promoState(p, !!r.enabled, !!r.archived, now), createdAt: r.created_at, updatedAt: r.updated_at };
};

async function readAll(env: Env) {
  await ensureSeeded(env);
  const [cats, des, set, promos, ver] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM categories ORDER BY sort, name'),
    env.DB.prepare('SELECT * FROM designs ORDER BY sort, code'),
    env.DB.prepare(`SELECT value FROM settings WHERE key = 'pricing'`),
    env.DB.prepare('SELECT * FROM promotions ORDER BY created_at'),
    env.DB.prepare(`SELECT value FROM meta WHERE key = 'catalogue_version'`),
  ]);
  const now = Date.now();
  return {
    categories: (cats.results as Row[]).map(toCategory),
    designs: (des.results as Row[]).map((r) => ({ ...toDesign(r), _created: r.created_at, _updated: r.updated_at, _published: r.published_at })),
    pricing: JSON.parse((set.results[0] as Row)?.value ?? JSON.stringify(seedCatalogue().pricing)) as Pricing,
    promotions: (promos.results as Row[]).map((r) => toPromotion(r, now)),
    version: String((ver.results[0] as Row)?.value ?? 'v'),
  };
}

const publicDesign = (d: Design & Row): Design => {
  const { source: _src, _created, _updated, _published, ...rest } = d;
  return rest as Design;
};
const publicPromotion = (p: AdminPromotion): Promotion => {
  const { enabled: _e, archived: _a, state: _s, createdAt: _c, updatedAt: _u, ...rest } = p;
  return rest;
};

/**
 * The catalogue as the website sees it: published designs in published categories, and the promotions that
 * are switched on and inside their dates right now. `preview` (admin only) adds drafts and hidden categories.
 */
export async function loadCatalogue(env: Env, preview = false): Promise<CatalogueData> {
  const a = await readAll(env);
  const cats = a.categories.filter((c) => (preview ? c.status !== 'archived' : c.status === 'published'));
  const slugs = new Set(cats.map((c) => c.slug));
  return {
    version: a.version,
    now: nowIso(),
    categories: cats,
    designs: a.designs.filter((d) => slugs.has(d.collection) && (preview ? d.status !== 'archived' : d.status === 'published')).map(publicDesign),
    pricing: a.pricing,
    promotions: a.promotions.filter((p) => p.state === 'active').map(publicPromotion),
    reviews: await publishedReviews(env).catch(() => []),
    ...(preview ? { preview: true } : {}),
    // The new divisions and products: only once the studio switches them on (or in the preview). If they can't
    // be read, the invitations still work exactly as before.
    ...await expansionData(env, preview, a).then(async (expansion) => {
      if (!expansion) return {};
      // The All-in-One packages: if they can't be read, the products still show.
      const bundles = await readBundles(env).then((list) => publicBundles(list, expansion.products), (e) => { console.error('packages unavailable', e); return []; });
      return { expansion: { ...expansion, bundles } };
    }, (e) => { console.error('products unavailable', e); return {}; }),
  };
}

// The website's copy is kept for a few seconds per server copy, and dropped whenever the admin changes something.
let cache: { at: number; data: CatalogueData } | null = null;
export async function publicCatalogue(env: Env) {
  if (cache && Date.now() - cache.at < 10_000) return cache.data;
  const data = await loadCatalogue(env);
  cache = { at: Date.now(), data };
  return data;
}

/** Loads the live catalogue and makes it the one the price functions use (call right before pricing). */
export async function useLiveCatalogue(env: Env) {
  const data = await loadCatalogue(env);
  applyCatalogue(data);
  return data;
}

/** Makes sure the catalogue was moved into the database (first run), e.g. before the products read its categories. */
export const ensureCatalogueSeeded = (env: Env) => ensureSeeded(env);

/** Something on the website changed outside the catalogue editor (e.g. a review was published). */
export const catalogueChanged = (env: Env) => changed(env);

/** Marks the catalogue as changed: pages get the new version straight away. */
async function changed(env: Env) {
  cache = null;
  await env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('catalogue_version', ?)`).bind(Date.now().toString(36)).run();
}

/** GET /api/catalogue — the website's live catalogue (also inside every page). */
export async function catalogueApi(env: Env) {
  return json(await publicCatalogue(env), 200, { 'cache-control': 'no-cache' });
}

/* ================= pages: put the live catalogue into the HTML ================= */

const safeJson = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const escHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 200 if the address is a live design or category page, 404 if it is one that is not on the website (any more). */
function routeStatus(path: string, data: CatalogueData): { status: 200 | 404 | null; design?: Design; category?: Collection; sub?: SubCategory; title?: string; description?: string } {
  // The new products (only while the studio has them switched on; hidden ones are never in the data).
  let m = /^\/products(?:\/([^/]+))?(?:\/([^/]+))?\/?$/.exec(path);
  if (m) {
    const x = data.expansion;
    if (!x) return { status: 404 };
    if (!m[1]) return { status: 200, title: 'Products — paperless.co', description: 'Digital invitations, stationery, event essentials, editable templates and videos by paperless.co.' };
    const division = x.divisions.find((d) => d.slug === m![1] && x.products.some((p) => p.division === d.slug));
    if (!division) return { status: 404 };
    if (!m[2]) return { status: 200, title: `${division.name} — paperless.co`, description: division.intro || division.short };
    const product = x.products.find((p) => p.slug === m![2] && p.division === division.slug && p.kind === 'product');
    return product ? { status: 200, title: `${product.name} — paperless.co`, description: product.short } : { status: 404 };
  }
  // The All-in-One packages (same switch; hidden packages are never in the data).
  m = /^\/packages(?:\/([^/]+))?\/?$/.exec(path);
  if (m) {
    const list = data.expansion?.bundles ?? [];
    if (!list.length) return { status: 404 };
    if (!m[1]) return { status: 200, title: 'All-in-One Packages — paperless.co', description: 'Matching invitation and event sets by paperless.co, in one style and one price.' };
    const b = list.find((x) => x.slug === m![1]);
    return b ? { status: 200, title: `${b.code ? `Package ${b.code} · ` : ''}${b.name} — paperless.co`, description: b.short } : { status: 404 };
  }
  m = /^\/designs\/([^/]+)\/?$/.exec(path);
  if (m) {
    const p = decodeURIComponent(m[1]).toUpperCase();
    const design = data.designs.find((d) => p === d.code || p.startsWith(d.code + '-'));
    return design ? { status: 200, design } : { status: 404 };
  }
  m = /^\/collections\/([^/]+)(?:\/([^/]+))?\/?$/.exec(path);
  if (m) {
    const category = data.categories.find((c) => c.slug === m![1]);
    if (!category) return { status: 404 };
    if (!m[2]) return { status: 200, category };
    const sub = category.subs?.find((x) => x.slug === m![2] && (x.status ?? 'published') === 'published');
    return sub ? { status: 200, category, sub } : { status: 404 };
  }
  return { status: null };
}

/**
 * Serves a website page with the live catalogue inside it. Pages were pre-rendered when the site was built; a
 * design or category added later has no pre-rendered page, so it gets the app's empty page and is drawn in the
 * browser. If the database can't be reached, the pre-rendered page is served unchanged (the site keeps working).
 */
export async function servePage(req: Request, env: Env, url: URL): Promise<Response> {
  const res = await env.ASSETS.fetch(req);
  if ((req.method !== 'GET' && req.method !== 'HEAD') || !env.DB) return res;
  const html = (res.headers.get('content-type') || '').includes('text/html');
  if (!html && res.status !== 404) return res;
  let data: CatalogueData;
  try { data = await publicCatalogue(env); } catch (e) { console.error('catalogue unavailable, serving the static page', e); return res; }
  const route = routeStatus(url.pathname, data);
  let base = res, status = res.status;
  if (res.status === 404 && route.status === 200) {
    base = await env.ASSETS.fetch(new Request(new URL('/404', url), { headers: req.headers }));
    status = 200;
  } else if (res.status === 200 && route.status === 404) status = 404;
  if (!(base.headers.get('content-type') || '').includes('text/html')) return res;

  const headers = new Headers(base.headers);
  headers.delete('etag'); headers.delete('content-length');
  headers.set('cache-control', 'no-cache');
  let rw = new HTMLRewriter().on('head', { element(el) { el.append(`<script id="ps-catalogue" type="application/json">${safeJson(data)}</script>`, { html: true }); } });
  // Pages drawn in the browser get their own title for link previews and search engines.
  if (base !== res && route.design) {
    const d = route.design, title = `${d.name} · ${d.code} — paperless.co`, desc = d.summary || d.description || d.occasion;
    rw = rw.on('title', { element(el) { el.setInnerContent(title); } })
      .on('meta[name="description"]', { element(el) { el.setAttribute('content', desc); } })
      .on('meta[property="og:title"]', { element(el) { el.setAttribute('content', title); } });
  } else if (base !== res && route.title) {
    const title = route.title, desc = route.description ?? '';
    rw = rw.on('title', { element(el) { el.setInnerContent(title); } })
      .on('meta[name="description"]', { element(el) { el.setAttribute('content', desc); } })
      .on('meta[property="og:title"]', { element(el) { el.setAttribute('content', title); } });
  } else if (base !== res && route.category) {
    const c = route.category, sub = route.sub;
    const title = sub ? `${sub.name} ${c.name} Invitations — paperless.co` : `${c.name} Invitations — paperless.co`, desc = (sub ? sub.intro : '') || c.intro || c.short;
    rw = rw.on('title', { element(el) { el.setInnerContent(title); } })
      .on('meta[name="description"]', { element(el) { el.setAttribute('content', desc); } })
      .on('meta[property="og:title"]', { element(el) { el.setAttribute('content', title); } });
  }
  return new Response(rw.transform(new Response(base.body, base)).body, { status, headers });
}

/** /sitemap.xml with every live design and category (new ones included). */
export async function sitemap(env: Env, url: URL) {
  const data = await publicCatalogue(env);
  const pages = ['/', '/collections', '/about', '/how-to-order', '/custom-design', '/contact', '/terms', '/order', '/order/track',
    ...data.categories.map((c) => `/collections/${c.slug}`),
    ...data.categories.flatMap((c) => (c.subs ?? []).filter((x) => (x.status ?? 'published') === 'published' && data.designs.some((d) => d.collection === c.slug && d.sub === x.slug)).map((x) => `/collections/${c.slug}/${x.slug}`)),
    ...data.designs.map((d) => `/designs/${d.code.toLowerCase()}-${d.slug}`),
    ...(data.expansion ? ['/products',
      ...data.expansion.divisions.filter((d) => data.expansion!.products.some((p) => p.division === d.slug)).map((d) => `/products/${d.slug}`),
      ...data.expansion.products.filter((p) => p.kind === 'product').map((p) => `/products/${p.division}/${p.slug}`),
      ...(data.expansion.bundles?.length ? ['/packages', ...data.expansion.bundles.map((b) => `/packages/${b.slug}`)] : [])] : [])];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${escHtml(url.origin + p)}</loc></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}

/* ================= media (public design pictures and videos) ================= */

const MEDIA_NAME = /^[A-Za-z0-9_-]{16,40}\.(webp|jpg|png|mp4)$/;
export const MEDIA_LIMITS = { image: 10 * 1024 * 1024, video: 25 * 1024 * 1024 } as const;

/** GET /media/<id>.<ext> — an uploaded design picture or video. File names never change, so browsers keep them. */
export async function serveMedia(req: Request, env: Env, url: URL) {
  const name = url.pathname.slice('/media/'.length);
  if (!MEDIA_NAME.test(name) || !env.FILES) return new Response('Not found', { status: 404 });
  const { value, metadata } = await env.FILES.getWithMetadata<{ mime: string }>(`media/${name}`, 'arrayBuffer');
  if (!value) return new Response('Not found', { status: 404 });
  const headers = new Headers({
    'content-type': metadata?.mime || 'application/octet-stream',
    'cache-control': 'public, max-age=31536000, immutable',
    'x-content-type-options': 'nosniff',
  });
  return bufferResponse(value, headers, req.headers.get('Range'), req.method);
}

/** POST /api/admin/media?kind=image|video — body is the file. The browser has already resized pictures. */
export async function uploadMedia(req: Request, env: Env, url: URL) {
  const kind = url.searchParams.get('kind');
  if (kind !== 'image' && kind !== 'video') throw new HttpError(400, 'Unknown upload type.');
  const max = MEDIA_LIMITS[kind];
  if (Number(req.headers.get('content-length') || 0) > max) throw new HttpError(413, `This file is larger than ${max / 1048576} MB.`);
  const buf = new Uint8Array(await req.arrayBuffer());
  if (!buf.length) throw new HttpError(400, 'This file is empty.');
  if (buf.length > max) throw new HttpError(413, `This file is larger than ${max / 1048576} MB.`);
  const mime = sniffType(buf);
  const ok = kind === 'image' ? ['image/jpeg', 'image/png', 'image/webp'] : ['video/mp4'];
  if (!mime || !ok.includes(mime)) throw new HttpError(415, kind === 'image' ? 'Please upload a JPG, PNG or WebP picture.' : 'Please upload an MP4 video.');
  const id = randomId(15), file = `${id}.${extFor(mime)}`;
  const w = Number(req.headers.get('x-width')) || null, h = Number(req.headers.get('x-height')) || null;
  await env.FILES.put(`media/${file}`, buf, { metadata: { mime } });
  await env.DB.prepare('INSERT INTO media (id, file_key, mime, size, width, height, name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, `media/${file}`, mime, buf.length, w, h, cleanFileName(req.headers.get('x-file-name'), mime), nowIso()).run();
  return json({ id, src: `media/${file}`, mime, size: buf.length, width: w, height: h }, 201);
}

/* ================= admin: reading ================= */

/** GET /api/admin/catalogue — everything, archived items and every promotion included. */
export async function adminCatalogue(env: Env) {
  await expirePromotions(env);
  const a = await readAll(env);
  return json({ ...a, now: nowIso(), codes: a.designs.map((d) => d.code) });
}

/** GET /api/admin/catalogue/preview — the website's catalogue with drafts, for "Preview on website". */
export async function previewCatalogue(env: Env) {
  return json(await loadCatalogue(env, true));
}

/* ================= checks on what the admin sends ================= */

/** Builds a clean design from what the admin sent, keeping everything the admin page doesn't edit (colour themes…). */
function cleanDesign(r: Row, prev: Design | null, cats: Collection[], pricing: Pricing, errors: Record<string, string>): Design {
  const code = str(r.code, 6).toUpperCase();
  if (!CODE_PATTERN.test(code)) errors.code = 'Design codes are 1–3 letters and 2–3 digits, e.g. W07.';
  const name = str(r.name, 120);
  if (name.length < 2) errors.name = 'Please enter the design name.';
  const cat = cats.find((c) => c.slug === r.collection && c.status !== 'archived');
  if (!cat) errors.collection = 'Please choose a category.';

  const pkgIds = pricing.packages.map((p) => p.id), addonIds = pricing.addons.map((a) => a.id);
  const disabled = list(r.disabledPackages, 10).filter((id) => pkgIds.includes(id));
  if (disabled.length >= pkgIds.length) errors.disabledPackages = 'Keep at least one package available.';
  let own: Record<string, number> | undefined;
  if (r.price && typeof r.price === 'object' && Object.keys(r.price).length) {
    own = {};
    for (const id of [...pkgIds, ...addonIds]) {
      const v = price(r.price[id], `price.${id}`, errors);
      if (v !== null) own[id] = v;
    }
    if (!Object.keys(own).length) own = undefined;
  }
  const fromPrice = price(r.fromPrice, 'fromPrice', errors);

  const swatches = list(r.swatches, 8, 9).filter((h) => /^#[0-9a-fA-F]{6}$/.test(h));
  const cover = { image: mediaPath(r.cover?.image, 'cover', errors), thumb: mediaPath(r.cover?.thumb || r.cover?.image, 'cover', errors) };
  const pages = (Array.isArray(r.pages) ? r.pages : []).slice(0, 12).map((p: Row, i: number) => ({
    image: mediaPath(p?.image, `pages.${i}`, errors), thumb: mediaPath(p?.thumb || p?.image, `pages.${i}`, errors), alt: str(p?.alt, 160) || `${name} · page ${i + 2}`,
  })).filter((p: Row) => p.image);
  const videoSrc = mediaPath(r.video?.src, 'video', errors);
  const video = videoSrc ? {
    ...(prev?.video?.src === videoSrc ? prev.video : {}),
    src: videoSrc, poster: mediaPath(r.video?.poster, 'video', errors) || cover.image, aspect: str(r.video?.aspect, 8) || prev?.video?.aspect || '9/16',
  } : undefined;
  const labels = list(r.labels, 2).filter((l): l is 'new' | 'bestseller' => l === 'new' || l === 'bestseller');
  const enabled = pkgIds.filter((id) => !disabled.includes(id));
  const formats: Design['formats'] = [];
  if (enabled.some((id) => id !== 'video')) formats.push('static');
  if (enabled.some((id) => id !== 'image')) formats.push('video');

  const firstCw = prev?.colourways[0];
  const mainColour = str(r.colourName, 80) || firstCw?.name || 'As shown';
  // Colour options customers can choose (owner, 2026-12-13: edited in the admin). Only replaced when the admin sends
  // the list; otherwise the design keeps the ones it has.
  let colourThemes = prev?.colourThemes;
  if (Array.isArray(r.colourThemes)) {
    const seen = new Set([mainColour.toLowerCase()]);
    colourThemes = (r.colourThemes as Row[]).slice(0, 6).map((t, i) => {
      const tName = str(t?.name, 80);
      if (tName.length < 2) errors[`colourThemes.${i}`] = `Colour option ${i + 1} needs a name.`;
      else if (seen.has(tName.toLowerCase())) errors[`colourThemes.${i}`] = `“${tName}” is used twice. Each colour option needs its own name.`;
      seen.add(tName.toLowerCase());
      const image = mediaPath(t?.image, `colourThemes.${i}`, errors);
      const tPages = image ? (Array.isArray(t?.pages) ? t.pages : []).slice(0, 12).map((p: Row, j: number) => ({
        image: mediaPath(p?.image, `colourThemes.${i}`, errors), thumb: mediaPath(p?.thumb || p?.image, `colourThemes.${i}`, errors), alt: `${name} · ${tName} · page ${j + 2}`,
      })).filter((p: Row) => p.image) : [];
      return {
        name: tName, palette: str(t?.palette, 80) || tName,
        swatches: list(t?.swatches, 8, 9).filter((h) => /^#[0-9a-fA-F]{6}$/.test(h)),
        ...(image ? { image, thumb: mediaPath(t?.thumb || t?.image, `colourThemes.${i}`, errors) || image } : {}),
        ...(tPages.length ? { pages: tPages } : {}),
      };
    });
    if (!colourThemes.length) colourThemes = undefined;
  }
  return {
    ...(prev ?? {}),
    code, catalogueCode: code, category: cat?.code ?? prev?.category, kind: prev?.kind ?? 'portfolio',
    slug: slugify(str(r.slug, 80) || name.replace(new RegExp(`^${cat?.name ?? ''}\\s+`, 'i'), '')) || code.toLowerCase(),
    name, collection: cat?.slug ?? '',
    // Only a sub-category of this design's own category; anything else means "no sub-category".
    sub: cat?.subs?.some((x) => x.slug === r.sub) ? String(r.sub) : undefined,
    occasion: str(r.occasion, 160), summary: str(r.summary, 220), description: str(r.description, 4000),
    theme: str(r.theme, 160), palette: str(r.palette, 80) || firstCw?.palette || '',
    styles: list(r.styles, 12, 40), language: str(r.language, 60) || prev?.language || 'Bahasa Melayu',
    notes: str(r.notes, 1500), packageInfo: str(r.packageInfo, 1500), promoText: str(r.promoText, 300),
    labels, featured: bool(r.featured), homepage: bool(r.homepage),
    formats, added: prev?.added ?? nowIso().slice(0, 10), order: prev?.order ?? 0,
    colourways: [
      { name: mainColour, palette: str(r.palette, 80) || firstCw?.palette || '', swatches: swatches.length ? swatches : firstCw?.swatches ?? [], image: cover.image, thumb: cover.thumb },
      ...(prev?.colourways.slice(1) ?? []),
    ],
    mockups: prev?.mockups ?? [],
    pages,
    video,
    price: own,
    disabledPackages: disabled.length ? disabled : undefined,
    rsvp: r.rsvp === false ? false : undefined,
    fromPrice: fromPrice ?? undefined,
    colourThemes,
  };
}

/** What a design needs before it can go on the website. */
function publishProblems(d: Design, pricing: Pricing): string | null {
  if (!d.colourways[0]?.image) return 'Add a cover picture before publishing.';
  if (!d.collection) return 'Choose a category before publishing.';
  const available = pricing.packages.filter((p) => !d.disabledPackages?.includes(p.id) && (d.price?.[p.id] ?? p.price) != null);
  if (!available.length) return 'Set at least one package price before publishing.';
  return null;
}

/** Human list of price changes, e.g. ["Combo: RM20 → RM18"]. */
function priceChanges(before: Design, after: Design, pricing: Pricing) {
  const out: string[] = [];
  const label = (id: string) => pricing.packages.find((p) => p.id === id)?.short ?? pricing.addons.find((a) => a.id === id)?.label ?? id;
  const eff = (d: Design, id: string) => {
    if (d.disabledPackages?.includes(id) || (id === 'rsvp' && d.rsvp === false)) return 'off';
    const v = d.price?.[id] ?? pricing.packages.find((p) => p.id === id)?.price ?? pricing.addons.find((a) => a.id === id)?.price;
    return v == null ? '—' : `RM${v}`;
  };
  for (const id of [...pricing.packages.map((p) => p.id), ...pricing.addons.map((a) => a.id)]) {
    const a = eff(before, id), b = eff(after, id);
    if (a !== b) out.push(`${label(id)}: ${a} → ${b}`);
  }
  if ((before.fromPrice ?? null) !== (after.fromPrice ?? null)) out.push(`Starting price: ${before.fromPrice != null ? 'RM' + before.fromPrice : 'automatic'} → ${after.fromPrice != null ? 'RM' + after.fromPrice : 'automatic'}`);
  return out;
}

const STATUS: DesignStatus[] = ['draft', 'published', 'unpublished', 'archived'];

/* ================= admin: designs ================= */

/** POST /api/admin/designs (new) or /api/admin/designs/:code (edit) { design, status?, confirmPrices? } */
export async function saveDesign(req: Request, env: Env, code: string | null) {
  const body = await readJson(req, 256 * 1024);
  const a = await readAll(env);
  const prevRow = code ? a.designs.find((d) => d.code === code) : null;
  if (code && !prevRow) throw new HttpError(404, 'Design not found.');
  const errors: Record<string, string> = {};
  const d = cleanDesign(body.design ?? {}, prevRow ? publicDesign(prevRow) : null, a.categories, a.pricing, errors);
  fail(errors);

  const renamed = !!prevRow && d.code !== prevRow.code;
  if (!prevRow || renamed) {
    if (a.designs.some((x) => x.code === d.code) || await env.DB.prepare('SELECT 1 FROM library_designs WHERE code = ?').bind(d.code).first()) throw new HttpError(409, `${d.code} is already used by another design. Codes are never reused.`, { code: `${d.code} is already used.` });
    if (renamed && (prevRow!.status !== 'draft' || prevRow!._published)) throw new HttpError(409, 'The code of a design that has been on the website can’t change (existing orders and links use it).', { code: 'This code can’t change any more.' });
  }
  let status: DesignStatus = STATUS.includes(body.status) ? body.status : prevRow?.status ?? 'draft';
  if (status === 'published') { const p = publishProblems(d, a.pricing); if (p) throw new HttpError(422, p); }

  // Price changes on a design that customers can already see need a yes from the studio first.
  const changes = prevRow ? priceChanges(publicDesign(prevRow), d, a.pricing) : [];
  if (changes.length && prevRow?.status === 'published' && body.confirmPrices !== true) {
    return json({ confirm: true, changes, message: `Change the prices of ${d.code}? Existing orders keep the price they were placed at.` }, 409);
  }

  const now = nowIso();
  const sort = prevRow ? prevRow.order : Math.max(0, ...a.designs.filter((x) => x.collection === d.collection).map((x) => x.order ?? 0)) + 10;
  const publishedAt = status === 'published' ? prevRow?._published ?? now : prevRow?._published ?? null;
  const data = JSON.stringify(stripColumns({ ...d, order: sort }));
  const stmts = [];
  if (renamed) stmts.push(env.DB.prepare('DELETE FROM designs WHERE code = ?').bind(prevRow!.code));
  if (prevRow && !renamed) {
    stmts.push(env.DB.prepare('UPDATE designs SET category = ?, status = ?, data = ?, updated_at = ?, published_at = ? WHERE code = ?')
      .bind(d.collection, status, data, now, publishedAt, d.code));
  } else {
    stmts.push(env.DB.prepare('INSERT INTO designs (code, category, status, sort, data, created_at, updated_at, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(d.code, d.collection, status, sort, data, prevRow?._created ?? now, now, publishedAt));
  }
  await env.DB.batch(stmts);
  await changed(env);
  if (!prevRow) await logActivity(env, 'catalogue', `Design ${d.code} ${d.name} created (${status})`, d.code);
  else {
    await logActivity(env, 'catalogue', `Design ${d.code} ${d.name} edited${renamed ? ` (code was ${prevRow.code})` : ''}${status !== prevRow.status ? ` · ${prevRow.status} → ${status}` : ''}`, d.code);
    if (changes.length) await logActivity(env, 'prices', `${d.code} prices changed: ${changes.join(', ')}`, d.code);
  }
  return json({ ok: true, code: d.code, status });
}

/** POST /api/admin/designs/:code/status { status } — publish, unpublish, archive or restore (as a draft). */
export async function setDesignStatus(req: Request, env: Env, code: string) {
  const body = await readJson(req);
  if (!STATUS.includes(body.status)) throw new HttpError(400, 'Unknown status.');
  const a = await readAll(env);
  const d = a.designs.find((x) => x.code === code);
  if (!d) throw new HttpError(404, 'Design not found.');
  if (body.status === 'published') {
    const p = publishProblems(d, a.pricing);
    if (p) throw new HttpError(422, p);
    if (!a.categories.find((c) => c.slug === d.collection && c.status === 'published')) throw new HttpError(422, 'Its category is hidden or archived. Publish the category first.');
  }
  const now = nowIso();
  await env.DB.prepare('UPDATE designs SET status = ?, updated_at = ?, published_at = COALESCE(published_at, ?) WHERE code = ?')
    .bind(body.status, now, body.status === 'published' ? now : null, code).run();
  await changed(env);
  const words: Record<string, string> = { published: 'published on the website', unpublished: 'unpublished (hidden from the website)', archived: 'archived', draft: 'restored as a draft' };
  await logActivity(env, 'catalogue', `Design ${code} ${d.name} ${words[body.status]}`, code);
  return json({ ok: true });
}

/** POST /api/admin/designs/:code/sub { sub } — moves a design into one of its category's sub-categories ('' = none). */
export async function setDesignSub(req: Request, env: Env, code: string) {
  const body = await readJson(req);
  const a = await readAll(env);
  const d = a.designs.find((x) => x.code === code);
  if (!d) throw new HttpError(404, 'Design not found.');
  const cat = a.categories.find((c) => c.slug === d.collection);
  const sub = typeof body.sub === 'string' && body.sub ? cat?.subs?.find((x) => x.slug === body.sub) : undefined;
  if (body.sub && !sub) throw new HttpError(422, 'That sub-category isn’t in this design’s category.');
  await env.DB.prepare('UPDATE designs SET data = ?, updated_at = ? WHERE code = ?').bind(JSON.stringify(stripColumns({ ...publicDesign(d), sub: sub?.slug })), nowIso(), code).run();
  await changed(env);
  await logActivity(env, 'catalogue', `Design ${code} ${d.name} moved to ${sub ? `${cat!.name} → ${sub.name}` : `${cat?.name ?? ''} → More designs (no sub-category)`}`, code);
  return json({ ok: true });
}

/** POST /api/admin/designs/order { codes } — display order (the codes in the new order). */
export async function orderDesigns(req: Request, env: Env) {
  const body = await readJson(req);
  const codes = list(body.codes, 500, 6);
  if (!codes.length) throw new HttpError(400, 'Nothing to reorder.');
  await env.DB.batch(codes.map((c, i) => env.DB.prepare('UPDATE designs SET sort = ? WHERE code = ?').bind((i + 1) * 10, c)));
  await changed(env);
  await logActivity(env, 'catalogue', `Display order changed: ${codes.slice(0, 12).join(', ')}${codes.length > 12 ? '…' : ''}`);
  return json({ ok: true });
}

/* ================= admin: categories ================= */

/** POST /api/admin/categories (new) or /api/admin/categories/:slug { category } */
export async function saveCategory(req: Request, env: Env, slug: string | null) {
  const body = await readJson(req);
  const r = body.category ?? {};
  const a = await readAll(env);
  const prev = slug ? a.categories.find((c) => c.slug === slug) : null;
  if (slug && !prev) throw new HttpError(404, 'Category not found.');
  const errors: Record<string, string> = {};
  const name = str(r.name, 60);
  if (name.length < 2) errors.name = 'Please enter the category name.';
  const code = str(r.code, 3).toUpperCase();
  if (!/^[A-Z]{1,3}$/.test(code)) errors.code = 'Use 1–3 letters, e.g. Q for Aqiqah.';
  else if (a.categories.some((c) => c.code === code && c.slug !== prev?.slug)) errors.code = `${code} is already used by another category.`;
  else if ((await env.DB.prepare('SELECT data FROM products').all<Row>()).results.some((r) => JSON.parse(r.data).code === code)) errors.code = `${code} is already used by a product in Products (its design codes).`;
  const lower = name.toLowerCase();
  if (a.categories.some((c) => c.name.toLowerCase() === lower && c.slug !== prev?.slug)) errors.name = `There is already a category called ${name}.`;
  const status = ['published', 'hidden', 'archived'].includes(r.status) ? r.status : prev?.status ?? 'hidden';
  const coverImage = mediaPath(r.coverImage, 'coverImage', errors);
  fail(errors);
  const newSlug = prev?.slug ?? (slugify(name) || code.toLowerCase());
  if (!prev && a.categories.some((c) => c.slug === newSlug)) throw new HttpError(409, `There is already a category at /collections/${newSlug}.`);
  const data = {
    short: str(r.short, 160), intro: str(r.intro, 800), cover: str(r.cover, 6).toUpperCase(), covers: list(r.covers, 8, 40),
    ...(coverImage ? { coverImage } : {}),
    ...(prev?.subs ? { subs: prev.subs } : {}),
  };
  const now = nowIso();
  if (prev) {
    await env.DB.prepare('UPDATE categories SET code = ?, name = ?, status = ?, data = ?, updated_at = ? WHERE slug = ?').bind(code, name, status, JSON.stringify(data), now, prev.slug).run();
  } else {
    const sort = Math.max(0, ...a.categories.map((c) => c.sort ?? 0)) + 10;
    await env.DB.prepare('INSERT INTO categories (slug, code, name, status, sort, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(newSlug, code, name, status, sort, JSON.stringify(data), now, now).run();
  }
  await changed(env);
  await logActivity(env, 'catalogue', prev ? `Category ${name} edited${status !== prev.status ? ` · ${prev.status} → ${status}` : ''}` : `Category ${name} (${code}) created (${status})`);
  return json({ ok: true, slug: newSlug });
}

/**
 * POST /api/admin/categories/:slug/subs { subs: [{ slug?, name, intro, status }] } — the category's whole list of
 * sub-categories, in display order. Existing ones keep their address (slug); new ones get one from their name.
 * Designs of a sub-category that is removed go to "More designs" (nothing else about them changes).
 */
export async function saveSubs(req: Request, env: Env, slug: string) {
  const body = await readJson(req);
  const a = await readAll(env);
  const cat = a.categories.find((c) => c.slug === slug);
  if (!cat) throw new HttpError(404, 'Category not found.');
  if (!Array.isArray(body.subs)) throw new HttpError(400, 'Nothing to save.');
  if (body.subs.length > 40) throw new HttpError(422, 'A category can have up to 40 sub-categories.');
  const old = new Map((cat.subs ?? []).map((x) => [x.slug, x]));
  const used = new Set<string>(), names = new Set<string>();
  const errors: Record<string, string> = {};
  const subs = (body.subs as Row[]).map((r, i) => {
    const name = str(r?.name, 40);
    if (name.length < 2) errors[`subs.${i}`] = 'Each sub-category needs a name.';
    else if (names.has(name.toLowerCase())) errors[`subs.${i}`] = `There are two sub-categories called ${name}.`;
    names.add(name.toLowerCase());
    let s2 = typeof r?.slug === 'string' && old.has(r.slug) ? r.slug : '';
    // A new one gets an address from its name that no other sub-category has, or had (old links stay unambiguous).
    if (!s2) { const b = slugify(name) || 'group'; s2 = b; for (let n = 2; used.has(s2) || old.has(s2); n++) s2 = `${b}-${n}`; }
    if (used.has(s2)) errors[`subs.${i}`] = 'This sub-category is listed twice.';
    used.add(s2);
    return { slug: s2, name, intro: str(r?.intro, 300), status: r?.status === 'hidden' ? 'hidden' as const : 'published' as const };
  });
  fail(errors);
  const removed = [...old.keys()].filter((k) => !used.has(k));
  const moved = a.designs.filter((d) => d.collection === slug && d.sub && removed.includes(d.sub));
  const now = nowIso();
  const { slug: _s, code: _c, name: _n, status: _st, sort: _so, ...data } = cat;
  await env.DB.batch([
    env.DB.prepare('UPDATE categories SET data = ?, updated_at = ? WHERE slug = ?').bind(JSON.stringify({ ...data, subs }), now, slug),
    ...moved.map((d) => env.DB.prepare('UPDATE designs SET data = ?, updated_at = ? WHERE code = ?').bind(JSON.stringify(stripColumns({ ...publicDesign(d), sub: undefined })), now, d.code)),
  ]);
  await changed(env);
  const before = (cat.subs ?? []).map((x) => x.name + (x.status === 'hidden' ? ' (hidden)' : '')).join(', ') || 'none', after = subs.map((x) => x.name + (x.status === 'hidden' ? ' (hidden)' : '')).join(', ') || 'none';
  await logActivity(env, 'catalogue', `${cat.name} sub-categories: ${after}${removed.length ? ` · removed ${removed.map((k) => old.get(k)!.name).join(', ')}${moved.length ? ` (${moved.map((d) => d.code).join(', ')} moved to More designs)` : ''}` : ''} (was: ${before})`);
  return json({ ok: true, subs });
}

/** POST /api/admin/categories/:slug/status { status } */
export async function setCategoryStatus(req: Request, env: Env, slug: string) {
  const body = await readJson(req);
  if (!['published', 'hidden', 'archived'].includes(body.status)) throw new HttpError(400, 'Unknown status.');
  const row = await env.DB.prepare('SELECT name, status FROM categories WHERE slug = ?').bind(slug).first<Row>();
  if (!row) throw new HttpError(404, 'Category not found.');
  await env.DB.prepare('UPDATE categories SET status = ?, updated_at = ? WHERE slug = ?').bind(body.status, nowIso(), slug).run();
  await changed(env);
  await logActivity(env, 'catalogue', `Category ${row.name}: ${row.status} → ${body.status}`);
  return json({ ok: true });
}

/** POST /api/admin/categories/order { slugs } */
export async function orderCategories(req: Request, env: Env) {
  const body = await readJson(req);
  const slugs = list(body.slugs, 100, 80);
  await env.DB.batch(slugs.map((s, i) => env.DB.prepare('UPDATE categories SET sort = ? WHERE slug = ?').bind((i + 1) * 10, s)));
  await changed(env);
  await logActivity(env, 'catalogue', `Category order changed: ${slugs.join(', ')}`);
  return json({ ok: true });
}

/* ================= admin: standard prices ================= */

/** POST /api/admin/pricing { packages: {id: price}, addons: {id: price}, custom: {id: price}, customFrom, confirmPrices } */
export async function savePricing(req: Request, env: Env) {
  const body = await readJson(req);
  const a = await readAll(env);
  const errors: Record<string, string> = {};
  const next: Pricing = JSON.parse(JSON.stringify(a.pricing));
  const changes: string[] = [];
  for (const p of next.packages) {
    const v = price(body.packages?.[p.id], `packages.${p.id}`, errors);
    if (v === null) errors[`packages.${p.id}`] ??= 'Enter a price.';
    else if (v !== p.price) { changes.push(`${p.short}: RM${p.price} → RM${v}`); p.price = v; }
  }
  for (const ad of next.addons) {
    if (body.addons?.[ad.id] === undefined) continue; // an add-on the page didn't send (e.g. added since it loaded) keeps its price
    const v = price(body.addons?.[ad.id], `addons.${ad.id}`, errors);
    if (v === null) errors[`addons.${ad.id}`] ??= 'Enter a price.';
    else if (v !== ad.price) { changes.push(`${ad.label} add-on: RM${ad.price} → RM${v}`); ad.price = v; }
  }
  for (const id of Object.keys(next.custom.packages)) {
    const v = price(body.custom?.[id], `custom.${id}`, errors);
    if (v !== null && v !== next.custom.packages[id]) { changes.push(`Custom ${id}: RM${next.custom.packages[id]} → RM${v}`); next.custom.packages[id] = v; }
  }
  const from = price(body.customFrom, 'customFrom', errors);
  if (from !== null && from !== next.custom.from) { changes.push(`Custom "starting from": RM${next.custom.from} → RM${from}`); next.custom.from = from; }
  fail(errors);
  if (!changes.length) return json({ ok: true, changes });
  if (body.confirmPrices !== true) return json({ confirm: true, changes, message: 'Change the standard prices? Every design that uses standard prices changes too. Existing orders keep their prices.' }, 409);
  await env.DB.prepare(`INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('pricing', ?, ?)`).bind(JSON.stringify(next), nowIso()).run();
  await changed(env);
  await logActivity(env, 'prices', `Standard prices changed: ${changes.join(', ')}`);
  return json({ ok: true, changes });
}

/* ================= admin: promotions ================= */

function cleanPromotion(r: Row, a: Awaited<ReturnType<typeof readAll>>, errors: Record<string, string>): Omit<Promotion, 'id'> {
  const name = str(r.name, 80);
  if (name.length < 2) errors.name = 'Please name the promotion.';
  const type: Promotion['type'] = ['price', 'percent', 'amount'].includes(r.type) ? r.type : 'price';
  const value = Number(r.value);
  if (!Number.isFinite(value) || value <= 0 || Math.round(value * 100) !== value * 100) errors.value = 'Enter the discount, e.g. 10.';
  else if (type === 'percent' && value > 100) errors.value = 'A percentage can be at most 100.';
  else if (value > 100000) errors.value = 'That amount is too large.';
  const scope: Promotion['scope'] = ['all', 'categories', 'designs'].includes(r.scope) ? r.scope : 'all';
  const categories = list(r.categories, 50, 80).filter((s) => a.categories.some((c) => c.slug === s));
  const designs = list(r.designs, 500, 6).filter((c) => a.designs.some((d) => d.code === c));
  if (scope === 'categories' && !categories.length) errors.categories = 'Choose at least one category.';
  if (scope === 'designs' && !designs.length) errors.designs = 'Choose at least one design.';
  const packages = list(r.packages, 10).filter((id) => a.pricing.packages.some((p) => p.id === id));
  const iso = (v: unknown, field: string) => {
    if (!v) return null;
    const t = Date.parse(String(v));
    if (!Number.isFinite(t)) { errors[field] = 'This date isn’t valid.'; return null; }
    return new Date(t).toISOString();
  };
  const startAt = iso(r.startAt, 'startAt'), endAt = iso(r.endAt, 'endAt');
  if (startAt && endAt && endAt <= startAt) errors.endAt = 'The end must be after the start.';
  const errs: Record<string, string> = {};
  const image = mediaPath(r.image, 'image', errs);
  return {
    name, description: str(r.description, 600), badge: str(r.badge, 30) || name.slice(0, 30),
    scope, categories: scope === 'categories' ? categories : [], designs: scope === 'designs' ? designs : [], packages,
    type, value: Number.isFinite(value) ? value : 0, stackable: bool(r.stackable),
    startAt, endAt, showExpiry: r.showExpiry !== false, banner: str(r.banner, 160), image: image || undefined,
  };
}

const describePromo = (p: Promotion) => `${p.type === 'price' ? `RM${p.value}` : p.type === 'percent' ? `${p.value}% off` : `RM${p.value} off`}`;

/** POST /api/admin/promotions (new) or /api/admin/promotions/:id { promotion, enabled? } */
export async function savePromotion(req: Request, env: Env, id: string | null) {
  const body = await readJson(req);
  const a = await readAll(env);
  const prev = id ? a.promotions.find((p) => p.id === id) : null;
  if (id && !prev) throw new HttpError(404, 'Promotion not found.');
  const errors: Record<string, string> = {};
  const p = cleanPromotion(body.promotion ?? {}, a, errors);
  fail(errors);
  const enabled = typeof body.enabled === 'boolean' ? body.enabled : prev?.enabled ?? false;
  if (enabled && p.endAt && Date.parse(p.endAt) <= Date.now()) throw new HttpError(422, 'The end date has already passed. Change or clear it to switch this promotion on.', { endAt: 'This end date has passed.' });
  const now = nowIso();
  const newId = prev?.id ?? (slugify(p.name).slice(0, 30) || 'promo') + '-' + randomId(4).toLowerCase().replace(/[^a-z0-9]/g, 'x');
  if (prev) {
    await env.DB.prepare('UPDATE promotions SET enabled = ?, data = ?, updated_at = ? WHERE id = ?').bind(enabled ? 1 : 0, JSON.stringify({ ...p, id: newId }), now, newId).run();
  } else {
    await env.DB.prepare('INSERT INTO promotions (id, enabled, archived, data, created_at, updated_at) VALUES (?, ?, 0, ?, ?, ?)').bind(newId, enabled ? 1 : 0, JSON.stringify({ ...p, id: newId }), now, now).run();
  }
  await changed(env);
  await logActivity(env, 'promotions', prev
    ? `Promotion “${p.name}” edited (${describePromo(p as Promotion)})${enabled !== prev.enabled ? ` · switched ${enabled ? 'ON' : 'OFF'}` : ''}`
    : `Promotion “${p.name}” created (${describePromo(p as Promotion)}, ${enabled ? 'ON' : 'OFF'})`, newId);
  return json({ ok: true, id: newId });
}

/** POST /api/admin/promotions/:id/state { action: on | off | archive | restore | duplicate } */
export async function promotionAction(req: Request, env: Env, id: string) {
  const body = await readJson(req);
  const a = await readAll(env);
  const p = a.promotions.find((x) => x.id === id);
  if (!p) throw new HttpError(404, 'Promotion not found.');
  const now = nowIso();
  const set = (enabled: number, archived: number) => env.DB.prepare('UPDATE promotions SET enabled = ?, archived = ?, updated_at = ? WHERE id = ?').bind(enabled, archived, now, id).run();
  switch (body.action) {
    case 'on':
      if (p.archived) throw new HttpError(409, 'Restore this promotion first.');
      if (p.endAt && Date.parse(p.endAt) <= Date.now()) throw new HttpError(422, 'This promotion’s end date has passed. Edit it to change or clear the end date, then switch it on.');
      await set(1, 0);
      await logActivity(env, 'promotions', `Promotion “${p.name}” switched ON${p.startAt && Date.parse(p.startAt) > Date.now() ? ' (scheduled to start ' + p.startAt + ')' : ''}`, id);
      break;
    case 'off':
      await set(0, p.archived ? 1 : 0);
      await logActivity(env, 'promotions', `Promotion “${p.name}” switched OFF · normal prices are back`, id);
      break;
    case 'archive':
      await set(0, 1);
      await logActivity(env, 'promotions', `Promotion “${p.name}” archived`, id);
      break;
    case 'restore':
      await set(0, 0);
      await logActivity(env, 'promotions', `Promotion “${p.name}” restored (OFF)`, id);
      break;
    case 'duplicate': {
      const newId = (slugify(p.name).slice(0, 26) || 'promo') + '-' + randomId(4).toLowerCase().replace(/[^a-z0-9]/g, 'x');
      const copy = publicPromotion(p);
      await env.DB.prepare('INSERT INTO promotions (id, enabled, archived, data, created_at, updated_at) VALUES (?, 0, 0, ?, ?, ?)')
        .bind(newId, JSON.stringify({ ...copy, id: newId, name: `${p.name} (copy)`, startAt: null, endAt: null }), now, now).run();
      await logActivity(env, 'promotions', `Promotion “${p.name}” duplicated (copy is OFF)`, newId);
      await changed(env);
      return json({ ok: true, id: newId });
    }
    default: throw new HttpError(400, 'Unknown action.');
  }
  await changed(env);
  return json({ ok: true });
}

/**
 * Switches off promotions whose end date has passed and records it (prices already stop using them at the exact
 * end time; this keeps the switch and the log honest). Runs every hour and whenever the admin opens promotions.
 */
export async function expirePromotions(env: Env) {
  await ensureSeeded(env);
  const rows = await env.DB.prepare('SELECT id, data FROM promotions WHERE enabled = 1 AND archived = 0').all<Row>();
  const now = Date.now();
  const ended = rows.results.filter((r) => { const p = JSON.parse(r.data) as Promotion; return p.endAt && Date.parse(p.endAt) <= now; });
  if (!ended.length) return 0;
  await env.DB.batch(ended.map((r) => env.DB.prepare('UPDATE promotions SET enabled = 0, updated_at = ? WHERE id = ?').bind(nowIso(), r.id)));
  for (const r of ended) await logActivity(env, 'promotions', `Promotion “${JSON.parse(r.data).name}” ended automatically at its end date · normal prices are back`, r.id);
  await changed(env);
  return ended.length;
}

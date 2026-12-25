/// <reference types="@cloudflare/workers-types" />
// Products, divisions and the Design Library on the server (expansion Phase 2, owner's brief 2026-12-19).
//   • fills the tables once from the starting data (src/data/products.ts): 5 divisions, 28 products, all new
//     products Coming Soon, invitation products linked to the existing categories (prices untouched);
//   • gives the website the products part of the catalogue, only when the studio has switched the expansion on
//     (or in the admin's preview), never with private details (Canva links, after-purchase notes);
//   • the admin's changes, with checks on every field. A product only becomes Available when the studio sets it
//     AND it is ready (price and order details; Canva templates also a published design); nothing is switched on automatically.
import { nextCode, type Design, type DesignStatus } from '../src/data/catalogue';
import type { Collection } from '../src/data/collections';
import {
  CANVA_AFTER_PURCHASE, LIBRARY_CODE, PRODUCT_CODE, PRODUCT_FIELDS, PRODUCT_STATUSES, designPricesApply, productPrices, productProblems, productStatusText, seedDivisions, seedProducts, sellableInPackage, shownStatus,
  type Division, type ExpansionData, type LibraryDesign, type LibraryPrivate, type Product, type ProductPrivate, type ProductPromo, type ProductStatus,
} from '../src/data/products';
import { bool, fail, list, mediaPath, price, slugify, str } from './clean';
import { HttpError, json, logActivity, nowIso, readJson, type Env } from './lib';

type Row = Record<string, any>;
const parse = <T,>(s: string | null | undefined, fallback: T): T => { try { return s ? JSON.parse(s) as T : fallback; } catch { return fallback; } };

/* ================= first run ================= */

let seeded = false;
export async function ensureProductsSeeded(env: Env) {
  if (seeded) return;
  if (!(await env.DB.prepare(`SELECT 1 FROM meta WHERE key = 'products_seeded'`).first())) {
    const now = nowIso(), divs = seedDivisions(), prods = seedProducts();
    await env.DB.batch([
      ...divs.map((d) => { const { slug, name, status, sort, ...data } = d; return env.DB.prepare(
        `INSERT OR IGNORE INTO divisions (slug, name, status, sort, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(slug, name, status, sort, JSON.stringify(data), now, now); }),
      ...prods.map((p) => env.DB.prepare(
        `INSERT OR IGNORE INTO products (slug, division, status, sort, data, private, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(p.slug, p.division, p.status, p.sort, JSON.stringify(stripProduct(p)), JSON.stringify(p.fulfilment === 'canva' ? { afterPurchase: CANVA_AFTER_PURCHASE } : {}), now, now)),
      env.DB.prepare(`INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES ('expansion', '{"live":false}', ?)`).bind(now),
      env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('products_seeded', ?)`).bind(now),
    ]);
    const fresh = prods.filter((p) => p.kind === 'product');
    await logActivity(env, 'products', `Products added: ${divs.length} divisions, ${prods.length} products. The ${fresh.length} new products are Coming Soon (not on the website until you switch them on); invitations are unchanged.`);
  }
  await ensureProductNames(env);
  seeded = true;
}

/** Starting texts before the owner's naming update (2026-12-21: Digital E-Card, Animated Video Invitation, Digital Invitation Bundle). */
const OLD_TEXTS = {
  divisionShort: 'Static and video invitations for every celebration',
  divisionIntro: 'Personalised digital invitations, as a picture, a video or both.',
  receive: 'A personalised invitation as a picture, a video, or both (Combo).',
  weddingShort: 'Static, video or combo wedding invitations',
};

/** Once: the starting texts that named the old packages get the new names; texts the studio wrote are kept. */
async function ensureProductNames(env: Env) {
  if (await env.DB.prepare(`SELECT 1 FROM meta WHERE key = 'product_texts_2026_12'`).first()) return;
  const now = nowIso(), divSeed = seedDivisions().find((d) => d.slug === 'invitations')!, prodSeed = seedProducts();
  const [divs, prods] = await env.DB.batch([env.DB.prepare(`SELECT slug, data FROM divisions`), env.DB.prepare(`SELECT slug, data FROM products`)]);
  const stmts: D1PreparedStatement[] = [];
  for (const r of divs.results as Row[]) {
    const d = parse<Row>(r.data, {});
    let n = 0;
    if (d.short === OLD_TEXTS.divisionShort) { d.short = divSeed.short; n++; }
    if (d.intro === OLD_TEXTS.divisionIntro) { d.intro = divSeed.intro; n++; }
    if (n) stmts.push(env.DB.prepare(`UPDATE divisions SET data = ?, updated_at = ? WHERE slug = ?`).bind(JSON.stringify(d), now, r.slug));
  }
  const receive = prodSeed[0].receive, weddingShort = prodSeed.find((p) => p.slug === 'wedding-invitation')!.short;
  for (const r of prods.results as Row[]) {
    const p = parse<Row>(r.data, {});
    let n = 0;
    if (p.receive === OLD_TEXTS.receive) { p.receive = receive; n++; }
    if (r.slug === 'wedding-invitation' && p.short === OLD_TEXTS.weddingShort) { p.short = weddingShort; n++; }
    if (n) stmts.push(env.DB.prepare(`UPDATE products SET data = ?, updated_at = ? WHERE slug = ?`).bind(JSON.stringify(p), now, r.slug));
  }
  stmts.push(env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('product_texts_2026_12', ?)`).bind(now));
  await env.DB.batch(stmts);
  if (stmts.length > 1) await logActivity(env, 'products', `Product names updated in ${stmts.length - 1} product and division texts: Digital E-Card, Animated Video Invitation, Digital Invitation Bundle.`);
}

/** Columns stored outside the product's JSON. */
const stripProduct = (p: Product) => { const { slug: _s, division: _d, status: _st, sort: _so, ...rest } = p; return rest; };
const stripDesign = (d: LibraryDesign) => { const { code: _c, product: _p, status: _s, sort: _so, ...rest } = d; return rest; };

const toDivision = (r: Row): Division => ({ ...parse(r.data, {} as Division), slug: r.slug, name: r.name, status: r.status, sort: r.sort });
const toProduct = (r: Row): Product => ({ ...parse(r.data, {} as Product), slug: r.slug, division: r.division, status: r.status, sort: r.sort });
const toDesign = (r: Row): LibraryDesign => ({ ...parse(r.data, {} as LibraryDesign), code: r.code, product: r.product, status: r.status, sort: r.sort });

/* ================= reading ================= */

export interface Invitations { categories: Pick<Collection, 'slug' | 'code' | 'name' | 'status' | 'subs'>[]; designs: Pick<Design, 'code' | 'collection' | 'sub' | 'status'>[] }

/** Published invitation designs a linked product stands for (its category, or its sub-category). */
const invitationCount = (p: Product, inv: Invitations) => {
  if (!p.link) return 0;
  const cat = inv.categories.find((c) => c.slug === p.link!.category && c.status === 'published');
  if (!cat) return 0;
  if (p.link.sub && !(cat.subs ?? []).some((x) => x.slug === p.link!.sub && (x.status ?? 'published') === 'published')) return 0;
  return inv.designs.filter((d) => d.collection === cat.slug && (d.status ?? 'published') === 'published' && (!p.link!.sub || d.sub === p.link!.sub)).length;
};

export async function readInvitations(env: Env): Promise<Invitations> {
  const [c, d] = await env.DB.batch([env.DB.prepare('SELECT slug, code, name, status, data FROM categories'), env.DB.prepare('SELECT code, category, status, data FROM designs')]);
  return {
    categories: (c.results as Row[]).map((r) => ({ slug: r.slug, code: r.code, name: r.name, status: r.status, subs: parse<Row>(r.data, {}).subs })),
    designs: (d.results as Row[]).map((r) => ({ code: r.code, collection: r.category, status: r.status, sub: parse<Row>(r.data, {}).sub })),
  };
}

export async function readProducts(env: Env) {
  await ensureProductsSeeded(env);
  const [d, p, l, s] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM divisions ORDER BY sort, name'),
    env.DB.prepare('SELECT * FROM products ORDER BY sort, slug'),
    env.DB.prepare('SELECT * FROM library_designs ORDER BY sort, code'),
    env.DB.prepare(`SELECT value FROM settings WHERE key = 'expansion'`),
  ]);
  return {
    live: !!parse<Row>((s.results[0] as Row)?.value, {}).live,
    divisions: (d.results as Row[]).map(toDivision),
    products: (p.results as Row[]).map((r) => ({ ...toProduct(r), _private: parse<ProductPrivate>(r.private, {}) })),
    designs: (l.results as Row[]).map((r) => ({ ...toDesign(r), _private: parse<LibraryPrivate>(r.private, {}), _created: r.created_at as string, _updated: r.updated_at as string, _published: r.published_at as string | null })),
  };
}
export type All = Awaited<ReturnType<typeof readProducts>>;

const publishedOf = (a: All, slug: string) => a.designs.filter((d) => d.product === slug && d.status === 'published').length;
export const problemsOf = (a: All, p: Product, inv: Invitations) => productProblems(p, publishedOf(a, p.slug), invitationCount(p, inv));

/**
 * The products part of the website's catalogue. Only sent when the studio has switched the expansion on, or in the
 * admin's preview. Hidden products and divisions are left out; an Available product that isn't ready shows as
 * Coming Soon; designs are only shown for products that can be bought or ordered as custom work. Private details
 * (Canva links, after-purchase notes) are never included.
 */
export async function expansionData(env: Env, preview: boolean, inv: Invitations): Promise<ExpansionData | undefined> {
  const flag = await env.DB.prepare(`SELECT value FROM settings WHERE key = 'expansion'`).first<Row>().catch(() => null);
  const live = !!parse<Row>(flag?.value, {}).live;
  if (!live && !preview) return undefined;
  const a = await readProducts(env);
  const divs = a.divisions.filter((d) => d.status === 'published');
  const ids = new Set(divs.map((d) => d.slug));
  const products = a.products.filter((p) => p.status !== 'hidden' && ids.has(p.division))
    .map(({ _private, ...p }) => ({ ...p, status: shownStatus(p, problemsOf(a, p, inv)) }));
  // Sample designs: for products that can be bought or asked for, and (owner, 2026-12-19) for made-to-order products
  // sold inside packages. For made products they are inspiration only: customers never pick one.
  const open = new Set(products.filter((p) => p.kind === 'product' && (p.status === 'available' || p.status === 'custom' || sellableInPackage(p))).map((p) => p.slug));
  const designs = a.designs.filter((d) => open.has(d.product) && d.status === 'published')
    .map(({ _private, _created, _updated, _published, ...d }) => d);
  return { live, divisions: divs, products, designs };
}

/** GET /api/admin/products — everything for the Products and Design Library pages. */
export async function adminProducts(env: Env) {
  const [a, inv] = await Promise.all([readProducts(env), readInvitations(env)]);
  return json({
    live: a.live,
    now: nowIso(),
    divisions: a.divisions,
    products: a.products.map((p) => {
      const problems = problemsOf(a, p, inv);
      return { ...p, problems, shown: shownStatus(p, problems), published: publishedOf(a, p.slug), designs: a.designs.filter((d) => d.product === p.slug && d.status !== 'archived').length, invitationDesigns: invitationCount(p, inv) };
    }),
    designs: a.designs,
    categories: inv.categories,
    codes: [...inv.designs.map((d) => d.code), ...a.designs.map((d) => d.code)],
    fields: PRODUCT_FIELDS,
  });
}

/* ================= checks ================= */

const iso = (v: unknown, field: string, errors: Record<string, string>) => {
  if (!v) return null;
  const t = Date.parse(String(v));
  if (!Number.isFinite(t)) { errors[field] = 'This date isn’t valid.'; return null; }
  return new Date(t).toISOString();
};
export const labelsOf = (v: unknown) => list(v, 2).filter((l): l is 'new' | 'bestseller' => l === 'new' || l === 'bestseller');
export const picture = (v: Row | null | undefined, field: string, errors: Record<string, string>) => {
  const image = mediaPath(v?.image, field, errors);
  return image ? { image, thumb: mediaPath(v?.thumb || v?.image, field, errors) || image } : null;
};
/** A product's or package's own promotion (fixed price / % off / RM off, optional dates), or null. */
export function cleanPromo(v: Row | null | undefined, base: number | null, errors: Record<string, string>): ProductPromo | null {
  if (!v || typeof v !== 'object' || v.value === '' || v.value == null) return null;
  const type: ProductPromo['type'] = ['price', 'percent', 'amount'].includes(v.type) ? v.type : 'price';
  const value = Number(v.value);
  if (!Number.isFinite(value) || value <= 0 || Math.round(value * 100) !== value * 100) errors.promo = 'Enter the promotion, e.g. 8 (price), 10 (% off) or 2 (RM off).';
  else if (type === 'percent' && value > 100) errors.promo = 'A percentage can be at most 100.';
  const startAt = iso(v.startAt, 'promo', errors), endAt = iso(v.endAt, 'promo', errors);
  if (startAt && endAt && endAt <= startAt) errors.promo = 'The promotion must end after it starts.';
  if (type === 'price' && base != null && value >= base && !errors.promo) errors.promo = `The promotional price must be lower than the normal price (RM${base}).`;
  return { type, value: Number.isFinite(value) ? value : 0, startAt, endAt, label: str(v.label, 30) || 'Promo' };
}
export const promoText = (p: ProductPromo | null) => (p ? `${p.type === 'price' ? `RM${p.value}` : p.type === 'percent' ? `${p.value}% off` : `RM${p.value} off`}${p.endAt ? ` until ${p.endAt.slice(0, 10)}` : ''}` : 'none');

const CANVA_LINK = /^https:\/\/(?:www\.)?(?:canva\.com|canva\.link)\/\S+$/i;

function cleanProduct(r: Row, prev: (Product & { _private?: ProductPrivate }) | null, a: All, categoryCodes: string[], errors: Record<string, string>): { p: Product; priv: ProductPrivate } {
  const kind = prev?.kind ?? 'product';
  const name = str(r.name, 80);
  if (name.length < 2) errors.name = 'Please enter the product name.';
  else if (a.products.some((x) => x.name.toLowerCase() === name.toLowerCase() && x.slug !== prev?.slug)) errors.name = `There is already a product called ${name}.`;
  const division = a.divisions.find((d) => d.slug === r.division);
  if (!division) errors.division = 'Please choose a division.';

  let code = prev?.code ?? '';
  if (kind === 'product') {
    code = str(r.code, 5).toUpperCase();
    const hasDesigns = !!prev && a.designs.some((d) => d.product === prev.slug);
    if (prev && hasDesigns && code !== prev.code) { errors.code = 'Its designs already use these letters, so they can’t change.'; code = prev.code; }
    else if (!PRODUCT_CODE.test(code)) errors.code = 'Use 2–5 capital letters, e.g. RSVP.';
    else if (a.products.some((x) => x.code === code && x.slug !== prev?.slug)) errors.code = `${code} is already used by another product.`;
    else if (categoryCodes.includes(code)) errors.code = `${code} is already the code of an invitation category.`;
  }

  // Prices (invitation products keep theirs in Catalogue & Designs / Prices).
  let regular: number | null = null, variations: Product['variations'] = [], promo: ProductPromo | null = null;
  if (kind === 'product') {
    regular = price(r.price, 'price', errors);
    const seen = new Set<string>();
    variations = (Array.isArray(r.variations) ? r.variations : []).slice(0, 8).map((v: Row, i: number) => {
      const label = str(v?.label, 60);
      if (label.length < 1) errors[`variations.${i}`] = `Option ${i + 1} needs a name, e.g. 30 seconds.`;
      const vp = price(v?.price, `variations.${i}`, errors);
      if (vp === null) errors[`variations.${i}`] ??= `Option ${i + 1} needs a price.`;
      const keep = typeof v?.id === 'string' && prev?.variations.some((x) => x.id === v.id) ? v.id : '';
      let id = keep || slugify(label) || `option-${i + 1}`;
      for (let n = 2; seen.has(id); n++) id = `${slugify(label) || 'option'}-${n}`;
      seen.add(id);
      return { id, label, price: vp ?? 0 };
    });
    promo = cleanPromo(r.promo, variations.length ? Math.min(...variations.map((v) => v.price)) : regular, errors);
  }

  const slugs = new Set(a.products.map((x) => x.slug));
  const p: Product = {
    ...(prev ?? {} as Product),
    slug: prev?.slug ?? '',
    division: division?.slug ?? prev?.division ?? '',
    code, name, kind,
    short: str(r.short, 160), description: str(r.description, 2000), receive: str(r.receive, 600),
    fulfilment: kind === 'product' && r.fulfilment === 'canva' ? 'canva' : 'made',
    status: prev?.status ?? 'coming_soon', sort: prev?.sort ?? 0,
    price: regular, priceFrom: kind === 'product' && bool(r.priceFrom), priceNote: str(r.priceNote, 200), promo, variations,
    fields: kind === 'product' ? list(r.fields, 20).filter((f) => PRODUCT_FIELDS.some((x) => x.id === f)) : [],
    recommends: list(r.recommends, 8, 80).filter((s) => slugs.has(s) && s !== prev?.slug),
    labels: labelsOf(r.labels), featured: bool(r.featured),
    cover: picture(r.cover, 'cover', errors),
    link: prev?.link ?? null,
  };
  const priv: ProductPrivate = { afterPurchase: str(r.afterPurchase, 2000) };
  return { p, priv };
}

/** What changes in a product's prices, e.g. ["Price: RM10 → RM12"]. */
function priceChanges(a: Product, b: Product) {
  const out: string[] = [];
  const fmt = (p: Product) => productPrices(p, null, 0).map((l) => `${l.id === 'base' ? '' : l.label + ' '}RM${l.regular}`).join(', ') || 'none';
  if (fmt(a) !== fmt(b)) out.push(`Price: ${fmt(a)} → ${fmt(b)}`);
  const pr = (p: Product) => promoText(p.promo);
  if (pr(a) !== pr(b)) out.push(`Promotion: ${pr(a)} → ${pr(b)}`);
  return out;
}

/* ================= admin: products ================= */

/** POST /api/admin/products (new) or /api/admin/products/:slug { product, confirmPrices? } */
export async function saveProduct(req: Request, env: Env, slug: string | null) {
  const body = await readJson(req, 128 * 1024);
  const [a, inv] = await Promise.all([readProducts(env), readInvitations(env)]);
  const prev = slug ? a.products.find((p) => p.slug === slug) ?? null : null;
  if (slug && !prev) throw new HttpError(404, 'Product not found.');
  const errors: Record<string, string> = {};
  const { p, priv } = cleanProduct(body.product ?? {}, prev, a, inv.categories.map((c) => c.code), errors);
  fail(errors);
  if (!prev) {
    p.slug = slugify(p.name) || p.code.toLowerCase();
    if (a.products.some((x) => x.slug === p.slug)) throw new HttpError(409, `There is already a product at ${p.slug}. Please choose another name.`, { name: 'Please choose another name.' });
    p.status = (['coming_soon', 'custom', 'hidden'] as ProductStatus[]).includes(body.status) ? body.status : 'coming_soon';
    p.sort = Math.max(0, ...a.products.filter((x) => x.division === p.division).map((x) => x.sort)) + 10;
  }
  const changes = prev ? priceChanges(prev, p) : [];
  if (changes.length && prev?.status === 'available' && body.confirmPrices !== true) {
    return json({ confirm: true, changes, message: `Change the prices of ${p.name}? Existing orders keep the price they were placed at.` }, 409);
  }
  // A product that is Available must stay ready after the edit (e.g. its price can't be removed).
  if (prev?.status === 'available') {
    const problems = problemsOf(a, p, inv);
    if (problems.length) throw new HttpError(422, `${p.name} is Available, so it needs: ${problems.join(' ')} Set it to Coming Soon first to make this change.`);
  }
  const now = nowIso();
  if (prev) {
    await env.DB.prepare('UPDATE products SET division = ?, data = ?, private = ?, updated_at = ? WHERE slug = ?')
      .bind(p.division, JSON.stringify(stripProduct(p)), JSON.stringify(priv), now, p.slug).run();
  } else {
    await env.DB.prepare('INSERT INTO products (slug, division, status, sort, data, private, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(p.slug, p.division, p.status, p.sort, JSON.stringify(stripProduct(p)), JSON.stringify(priv), now, now).run();
  }
  await logActivity(env, 'products', prev ? `Product ${p.name} edited` : `Product ${p.name} (${p.code}) created (${productStatusText[p.status]})`, p.slug);
  if (changes.length) await logActivity(env, 'prices', `${p.name}: ${changes.join(', ')}`, p.slug);
  return json({ ok: true, slug: p.slug });
}

/** POST /api/admin/products/:slug/status { status } — Coming Soon, Available (only when ready), Custom Order or Hidden. */
export async function setProductStatus(req: Request, env: Env, slug: string) {
  const body = await readJson(req);
  const status = body.status as ProductStatus;
  if (!PRODUCT_STATUSES.includes(status)) throw new HttpError(400, 'Unknown status.');
  const [a, inv] = await Promise.all([readProducts(env), readInvitations(env)]);
  const p = a.products.find((x) => x.slug === slug);
  if (!p) throw new HttpError(404, 'Product not found.');
  if (status === 'available') {
    const problems = problemsOf(a, p, inv);
    if (problems.length) throw new HttpError(422, `${p.name} isn’t ready to sell yet. ${problems.join(' ')}`, { status: problems.join(' ') });
  }
  if (status === p.status) return json({ ok: true });
  await env.DB.prepare('UPDATE products SET status = ?, updated_at = ? WHERE slug = ?').bind(status, nowIso(), slug).run();
  await logActivity(env, 'products', `${p.name}: ${productStatusText[p.status]} → ${productStatusText[status]}`, slug);
  return json({ ok: true });
}

/** POST /api/admin/products/:slug/delete — only a new product with no designs (invitation products stay). */
export async function deleteProduct(env: Env, slug: string) {
  const a = await readProducts(env);
  const p = a.products.find((x) => x.slug === slug);
  if (!p) throw new HttpError(404, 'Product not found.');
  if (p.kind === 'invitation') throw new HttpError(409, 'Invitation products can’t be deleted. Set it to Hidden instead.');
  if (a.designs.some((d) => d.product === slug)) throw new HttpError(409, `${p.name} still has designs in the Design Library. Delete or move them first, or set the product to Hidden.`);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM products WHERE slug = ?').bind(slug),
    // Other products stop suggesting it.
    ...a.products.filter((x) => x.recommends.includes(slug)).map((x) => env.DB.prepare('UPDATE products SET data = ? WHERE slug = ?')
      .bind(JSON.stringify(stripProduct({ ...x, recommends: x.recommends.filter((s) => s !== slug) })), x.slug)),
  ]);
  await logActivity(env, 'products', `Product ${p.name} deleted`, slug);
  return json({ ok: true });
}

/** POST /api/admin/products/order { slugs } — display order within the divisions. */
export async function orderProducts(req: Request, env: Env) {
  const body = await readJson(req);
  const slugs = list(body.slugs, 300, 80);
  if (!slugs.length) throw new HttpError(400, 'Nothing to reorder.');
  await env.DB.batch(slugs.map((s, i) => env.DB.prepare('UPDATE products SET sort = ? WHERE slug = ?').bind((i + 1) * 10, s)));
  await logActivity(env, 'products', 'Product order changed');
  return json({ ok: true });
}

/* ================= admin: divisions ================= */

/** POST /api/admin/divisions (new) or /api/admin/divisions/:slug { division } */
export async function saveDivision(req: Request, env: Env, slug: string | null) {
  const body = await readJson(req);
  const r = body.division ?? {};
  const a = await readProducts(env);
  const prev = slug ? a.divisions.find((d) => d.slug === slug) : null;
  if (slug && !prev) throw new HttpError(404, 'Division not found.');
  const errors: Record<string, string> = {};
  const name = str(r.name, 60);
  if (name.length < 2) errors.name = 'Please enter the division name.';
  else if (a.divisions.some((d) => d.name.toLowerCase() === name.toLowerCase() && d.slug !== prev?.slug)) errors.name = `There is already a division called ${name}.`;
  fail(errors);
  const status = r.status === 'hidden' ? 'hidden' : 'published';
  const data = { short: str(r.short, 160), intro: str(r.intro, 600) };
  const now = nowIso();
  if (prev) {
    await env.DB.prepare('UPDATE divisions SET name = ?, status = ?, data = ?, updated_at = ? WHERE slug = ?').bind(name, status, JSON.stringify(data), now, prev.slug).run();
  } else {
    const newSlug = slugify(name);
    if (!newSlug || a.divisions.some((d) => d.slug === newSlug)) throw new HttpError(409, 'Please choose another name.', { name: 'Please choose another name.' });
    await env.DB.prepare('INSERT INTO divisions (slug, name, status, sort, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(newSlug, name, status, Math.max(0, ...a.divisions.map((d) => d.sort)) + 10, JSON.stringify(data), now, now).run();
  }
  await logActivity(env, 'products', prev ? `Division ${name} edited${status !== prev.status ? ` (${status === 'hidden' ? 'hidden' : 'shown'})` : ''}` : `Division ${name} created`);
  return json({ ok: true });
}

/** POST /api/admin/divisions/order { slugs } */
export async function orderDivisions(req: Request, env: Env) {
  const body = await readJson(req);
  const slugs = list(body.slugs, 50, 80);
  await env.DB.batch(slugs.map((s, i) => env.DB.prepare('UPDATE divisions SET sort = ? WHERE slug = ?').bind((i + 1) * 10, s)));
  await logActivity(env, 'products', 'Division order changed');
  return json({ ok: true });
}

/* ================= admin: Design Library ================= */

const DESIGN_STATUSES: DesignStatus[] = ['draft', 'published', 'unpublished', 'archived'];

function cleanLibraryDesign(r: Row, prev: (LibraryDesign & { _published?: string | null }) | null, a: All, codes: string[], errors: Record<string, string>): { d: LibraryDesign; priv: LibraryPrivate } {
  const product = a.products.find((p) => p.slug === r.product && p.kind === 'product');
  if (!product) errors.product = 'Please choose the product this design is for.';
  const locked = !!prev && (prev.status !== 'draft' || !!prev._published);
  let code = str(r.code, 8).toUpperCase();
  if (locked) code = prev!.code;
  else if (!LIBRARY_CODE.test(code) || (product && !new RegExp(`^${product.code}\\d{2,3}$`).test(code))) errors.code = `Use the product’s letters and a number, e.g. ${product ? product.code : 'RSVP'}01.`;
  else if (code !== prev?.code && codes.includes(code)) errors.code = `${code} is already used by another design.`;
  if (locked && product && product.slug !== prev!.product) errors.product = 'A design that has been on the website stays with its product.';
  const name = str(r.name, 120);
  if (name.length < 2) errors.name = 'Please enter the design name.';
  const pages = (Array.isArray(r.pages) ? r.pages : []).slice(0, 12).map((p: Row, i: number) => picture(p, `pages.${i}`, errors)).filter(Boolean) as LibraryDesign['pages'];
  const cover = picture(r.cover, 'cover', errors);
  const videoSrc = mediaPath(r.video?.src, 'video', errors);
  let own: Record<string, number> | undefined;
  if (r.price && typeof r.price === 'object') {
    const keys = product?.variations.length ? product.variations.map((v) => v.id) : ['base'];
    own = {};
    for (const k of keys) { const v = price(r.price[k], `price.${k}`, errors); if (v !== null) own[k] = v; }
    if (!Object.keys(own).length) own = undefined;
  }
  const link = str(r.canvaLink, 500);
  if (link && !CANVA_LINK.test(link)) errors.canvaLink = 'Paste the Canva template link, starting with https://www.canva.com/';
  const d: LibraryDesign = {
    code, product: product?.slug ?? prev?.product ?? '', name,
    summary: str(r.summary, 220), description: str(r.description, 3000),
    status: prev?.status ?? 'draft', sort: prev?.sort ?? 0,
    cover, pages,
    video: videoSrc ? { src: videoSrc, poster: cover?.image, aspect: str(r.video?.aspect, 8) || '9/16' } : null,
    price: own, labels: labelsOf(r.labels), featured: bool(r.featured),
    added: prev?.added ?? nowIso().slice(0, 10),
  };
  return { d, priv: { canvaLink: link || undefined } };
}

/** What a design needs before it can go on the website. */
function designProblems(d: LibraryDesign, priv: LibraryPrivate, a: All) {
  const p = a.products.find((x) => x.slug === d.product);
  if (!p) return 'Choose the product first.';
  if (!d.cover) return 'Add a cover picture before publishing.';
  if (p.fulfilment === 'canva' && !priv.canvaLink) return 'Add the Canva template link before publishing: customers receive it after paying.';
  return null;
}

/** POST /api/admin/library (new) or /api/admin/library/:code { design, status?, confirmPrices? } */
export async function saveLibraryDesign(req: Request, env: Env, code: string | null) {
  const body = await readJson(req, 256 * 1024);
  const [a, inv] = await Promise.all([readProducts(env), readInvitations(env)]);
  const prev = code ? a.designs.find((d) => d.code === code) ?? null : null;
  if (code && !prev) throw new HttpError(404, 'Design not found.');
  const codes = [...inv.designs.map((d) => d.code), ...a.designs.map((d) => d.code)];
  const errors: Record<string, string> = {};
  const { d, priv } = cleanLibraryDesign(body.design ?? {}, prev, a, codes, errors);
  fail(errors);
  const status: DesignStatus = DESIGN_STATUSES.includes(body.status) ? body.status : prev?.status ?? 'draft';
  if (status === 'published') { const p = designProblems(d, priv, a); if (p) throw new HttpError(422, p); }
  // Own prices of a design customers can see need a yes first.
  const product = a.products.find((p) => p.slug === d.product)!;
  if (prev?.status === 'published' && designPricesApply(product) && body.confirmPrices !== true) {
    const fmt = (x: LibraryDesign) => productPrices(product, x, 0).map((l) => `${l.id === 'base' ? '' : l.label + ' '}RM${l.regular}`).join(', ');
    if (fmt(prev) !== fmt(d)) return json({ confirm: true, changes: [`${d.code}: ${fmt(prev)} → ${fmt(d)}`], message: `Change the price of ${d.code}? Existing orders keep their price.` }, 409);
  }
  // Unpublishing the last design of an Available Canva template turns it back into Coming Soon on the website
  // (made products need no designs: their samples are optional).
  const lastOne = prev?.status === 'published' && status !== 'published' && product.status === 'available' && product.fulfilment === 'canva' && publishedOf(a, product.slug) === 1;
  const now = nowIso();
  const renamed = !!prev && d.code !== prev.code;
  const sort = prev ? prev.sort : Math.max(0, ...a.designs.filter((x) => x.product === d.product).map((x) => x.sort)) + 10;
  const data = JSON.stringify(stripDesign(d)), privData = JSON.stringify(priv);
  const publishedAt = status === 'published' ? prev?._published ?? now : prev?._published ?? null;
  if (prev && !renamed) {
    await env.DB.prepare('UPDATE library_designs SET product = ?, status = ?, data = ?, private = ?, updated_at = ?, published_at = ? WHERE code = ?')
      .bind(d.product, status, data, privData, now, publishedAt, d.code).run();
  } else {
    await env.DB.batch([
      ...(renamed ? [env.DB.prepare('DELETE FROM library_designs WHERE code = ?').bind(prev!.code)] : []),
      env.DB.prepare('INSERT INTO library_designs (code, product, status, sort, data, private, created_at, updated_at, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(d.code, d.product, status, sort, data, privData, prev?._created ?? now, now, publishedAt),
    ]);
  }
  await logActivity(env, 'catalogue', prev
    ? `Design Library: ${d.code} ${d.name} edited${renamed ? ` (code was ${prev.code})` : ''}${status !== prev.status ? ` · ${prev.status} → ${status}` : ''}`
    : `Design Library: ${d.code} ${d.name} added to ${product.name} (${status})`, d.code);
  return json({ ok: true, code: d.code, status, ...(lastOne ? { warning: `${product.name} has no published designs now, so the website shows it as Coming Soon.` } : {}) });
}

/** POST /api/admin/library/:code/status { status } */
export async function setLibraryStatus(req: Request, env: Env, code: string) {
  const body = await readJson(req);
  if (!DESIGN_STATUSES.includes(body.status)) throw new HttpError(400, 'Unknown status.');
  const a = await readProducts(env);
  const d = a.designs.find((x) => x.code === code);
  if (!d) throw new HttpError(404, 'Design not found.');
  if (body.status === 'published') { const p = designProblems(d, d._private, a); if (p) throw new HttpError(422, p); }
  const product = a.products.find((p) => p.slug === d.product);
  const lastOne = d.status === 'published' && body.status !== 'published' && product?.status === 'available' && product.fulfilment === 'canva' && publishedOf(a, d.product) === 1;
  const now = nowIso();
  await env.DB.prepare('UPDATE library_designs SET status = ?, updated_at = ?, published_at = COALESCE(published_at, ?) WHERE code = ?')
    .bind(body.status, now, body.status === 'published' ? now : null, code).run();
  await logActivity(env, 'catalogue', `Design Library: ${code} ${d.name} ${body.status === 'published' ? 'published' : body.status === 'draft' ? 'restored as a draft' : body.status}`, code);
  return json({ ok: true, ...(lastOne ? { warning: `${product!.name} has no published designs now, so the website shows it as Coming Soon.` } : {}) });
}

/** POST /api/admin/library/:code/delete — a design that isn't on the website (unpublish it first). */
export async function deleteLibraryDesign(env: Env, code: string) {
  const row = await env.DB.prepare('SELECT status, data FROM library_designs WHERE code = ?').bind(code).first<Row>();
  if (!row) throw new HttpError(404, 'Design not found.');
  if (row.status === 'published') throw new HttpError(409, 'Unpublish this design first: it is on the website.');
  await env.DB.prepare('DELETE FROM library_designs WHERE code = ?').bind(code).run();
  await logActivity(env, 'catalogue', `Design Library: ${code} ${parse<Row>(row.data, {}).name ?? ''} deleted`, code);
  return json({ ok: true });
}

/** POST /api/admin/library/order { codes } */
export async function orderLibrary(req: Request, env: Env) {
  const body = await readJson(req);
  const codes = list(body.codes, 1000, 8);
  if (!codes.length) throw new HttpError(400, 'Nothing to reorder.');
  await env.DB.batch(codes.map((c, i) => env.DB.prepare('UPDATE library_designs SET sort = ? WHERE code = ?').bind((i + 1) * 10, c)));
  return json({ ok: true });
}

/** The next free code for a product's designs (RSVP → RSVP01), counting invitation and library codes. */
export const nextLibraryCode = (prefix: string, codes: string[]) => nextCode(prefix, codes);

/* ================= the switch ================= */

/** POST /api/admin/expansion { live } — shows (or hides) the new divisions and products on the website. */
export async function setExpansion(req: Request, env: Env) {
  const body = await readJson(req);
  if (typeof body.live !== 'boolean') throw new HttpError(400, 'Say on or off.');
  await ensureProductsSeeded(env);
  await env.DB.prepare(`INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('expansion', ?, ?)`).bind(JSON.stringify({ live: body.live }), nowIso()).run();
  await logActivity(env, 'products', body.live ? 'New products and divisions switched ON on the website' : 'New products and divisions switched OFF (hidden from the website)');
  return json({ ok: true, live: body.live });
}

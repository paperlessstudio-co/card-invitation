/// <reference types="@cloudflare/workers-types" />
// All-in-One packages on the server (expansion Phase 4, owner's brief 2026-12-19).
//   • fills the table once with packages A–E (Hidden: the studio publishes them);
//   • the admin's changes, checked field by field. A package is Available only when the studio sets it AND every
//     product inside can be sold in a package (sellableInPackage: no sample designs needed); a price change on an
//     Available package asks first;
//   • the website's copy (no hidden packages; an Available package that stops being ready shows as Coming Soon).
// Prices of the products inside are read from the live catalogue: call useLiveCatalogue(env) before these.
import { packages as invitationPackages } from '../src/data/catalogue';
import { bundleLabel, bundleProblems, bundleValue, seedBundles } from '../src/data/packages';
import { BUNDLE_STATUSES, productStatusText, shownStatus, type Bundle, type BundleItem, type BundleStatus, type Product } from '../src/data/products';
import { bool, fail, list, price, slugify, str } from './clean';
import { HttpError, json, logActivity, nowIso, readJson, type Env } from './lib';
import { cleanPromo, labelsOf, picture, problemsOf, promoText, readInvitations, readProducts, type All, type Invitations } from './products';

type Row = Record<string, any>;
const parse = <T,>(s: string | null | undefined, fallback: T): T => { try { return s ? JSON.parse(s) as T : fallback; } catch { return fallback; } };
const strip = (b: Bundle) => { const { slug: _s, status: _st, sort: _so, ...rest } = b; return rest; };
const toBundle = (r: Row): Bundle => ({ ...parse(r.data, {} as Bundle), slug: r.slug, status: r.status, sort: r.sort });

let seeded = false;
export async function ensureBundlesSeeded(env: Env) {
  if (seeded) return;
  if (!(await env.DB.prepare(`SELECT 1 FROM meta WHERE key = 'bundles_seeded'`).first())) {
    const now = nowIso(), list = seedBundles();
    await env.DB.batch([
      ...list.map((b) => env.DB.prepare('INSERT OR IGNORE INTO bundles (slug, status, sort, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(b.slug, b.status, b.sort, JSON.stringify(strip(b)), now, now)),
      env.DB.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('bundles_seeded', ?)`).bind(now),
    ]);
    await logActivity(env, 'products', `All-in-One packages added: ${list.map((b) => `${b.code} ${b.name} RM${b.price}`).join(', ')}. They are Hidden until you publish them.`);
  }
  seeded = true;
}

export async function readBundles(env: Env): Promise<Bundle[]> {
  await ensureBundlesSeeded(env);
  return ((await env.DB.prepare('SELECT * FROM bundles ORDER BY sort, slug').all<Row>()).results).map(toBundle);
}

/** Products with the status customers see (Available only while really ready). */
const shownProducts = (a: All, inv: Invitations): Product[] =>
  a.products.map(({ _private, ...p }) => ({ ...p, status: shownStatus(p, problemsOf(a, p, inv)) }));

/** Packages for the website: none hidden, Available only while every product inside is Available. */
export function publicBundles(list: Bundle[], shown: Product[]): Bundle[] {
  const visible = shown.filter((p) => p.status !== 'hidden');
  return list.filter((b) => b.status !== 'hidden').map((b) => ({ ...b, status: b.status === 'available' && bundleProblems(b, visible).length ? 'coming_soon' as const : b.status }));
}

/** The admin's list: every package with what it still needs, its worth and saving at today's prices. */
export async function adminBundles(env: Env, a: All, inv: Invitations) {
  const list = await readBundles(env);
  const shown = shownProducts(a, inv);
  const designs = a.designs.filter((d) => d.status === 'published');
  return {
    bundles: list.map((b) => {
      const problems = bundleProblems(b, shown);
      return { ...b, problems, shown: b.status === 'available' && problems.length ? 'coming_soon' : b.status, worth: bundleValue(b, shown, designs) };
    }),
    invitationParts: invitationPackages.map((p) => ({ id: p.id, label: p.label })),
  };
}

function cleanBundle(r: Row, prev: Bundle | null, all: Bundle[], a: All, errors: Record<string, string>): Bundle {
  const name = str(r.name, 80);
  if (name.length < 2) errors.name = 'Please enter the package name.';
  else if (all.some((x) => x.name.toLowerCase() === name.toLowerCase() && x.slug !== prev?.slug)) errors.name = `There is already a package called ${name}.`;
  const code = str(r.code, 3).toUpperCase();
  if (code && !/^[A-Z0-9]{1,3}$/.test(code)) errors.code = 'Use up to 3 letters or numbers, e.g. F.';
  else if (code && all.some((x) => x.code === code && x.slug !== prev?.slug)) errors.code = `Package ${code} already exists.`;
  const regular = price(r.price, 'price', errors);

  const seen = new Set<string>();
  const items: BundleItem[] = [];
  (Array.isArray(r.items) ? r.items : []).slice(0, 20).forEach((v: Row, i: number) => {
    const p = a.products.find((x) => x.slug === v?.product);
    if (!p) { errors[`items.${i}`] = 'Choose a product.'; return; }
    const item: BundleItem = { product: p.slug };
    if (p.kind === 'invitation') {
      const pkg = str(v.pkg, 20) || 'video-image';
      if (!invitationPackages.some((x) => x.id === pkg)) errors[`items.${i}`] = 'Choose Digital E-Card, Animated Video Invitation or Digital Invitation Bundle.';
      item.pkg = pkg;
    } else if (v.variation) {
      if (!p.variations.some((x) => x.id === v.variation)) errors[`items.${i}`] = `${p.name} has no option “${v.variation}”.`;
      item.variation = String(v.variation);
    }
    const key = `${item.product}|${item.pkg ?? ''}|${item.variation ?? ''}`;
    if (seen.has(key)) errors[`items.${i}`] = `${p.name} is in the package twice.`;
    seen.add(key);
    items.push(item);
  });
  const inside = new Set(items.map((i) => i.product));
  const slugs = new Set(a.products.map((p) => p.slug));
  return {
    slug: prev?.slug ?? '',
    code, name,
    short: str(r.short, 160), description: str(r.description, 2000),
    status: prev?.status ?? 'hidden', sort: prev?.sort ?? 0,
    price: regular, promo: cleanPromo(r.promo, regular, errors), items,
    recommends: list(r.recommends, 10, 80).filter((s) => slugs.has(s) && !inside.has(s)),
    labels: labelsOf(r.labels), featured: bool(r.featured),
    cover: picture(r.cover, 'cover', errors),
  };
}

const priceLine = (b: Bundle) => `RM${b.price ?? '—'}, promotion ${promoText(b.promo)}`;

/** POST /api/admin/bundles (new) or /api/admin/bundles/:slug { bundle, confirmPrices? } */
export async function saveBundle(req: Request, env: Env, slug: string | null) {
  const body = await readJson(req, 128 * 1024);
  const [a, inv, all] = await Promise.all([readProducts(env), readInvitations(env), readBundles(env)]);
  const prev = slug ? all.find((b) => b.slug === slug) ?? null : null;
  if (slug && !prev) throw new HttpError(404, 'Package not found.');
  const errors: Record<string, string> = {};
  const b = cleanBundle(body.bundle ?? {}, prev, all, a, errors);
  fail(errors);
  if (!prev) {
    b.slug = slugify(b.name);
    if (!b.slug || all.some((x) => x.slug === b.slug)) throw new HttpError(409, 'Please choose another name.', { name: 'Please choose another name.' });
    b.status = (['coming_soon', 'hidden'] as BundleStatus[]).includes(body.status) ? body.status : 'hidden';
    b.sort = Math.max(0, ...all.map((x) => x.sort)) + 10;
  }
  const changed = !!prev && priceLine(prev) !== priceLine(b);
  if (changed && prev!.status === 'available' && body.confirmPrices !== true) {
    return json({ confirm: true, changes: [`${bundleLabel(b)}: ${priceLine(prev!)} → ${priceLine(b)}`], message: `Change the price of ${b.name}? Existing orders keep the price they were placed at.` }, 409);
  }
  if (prev?.status === 'available') {
    const problems = bundleProblems(b, shownProducts(a, inv));
    if (problems.length) throw new HttpError(422, `${b.name} is Available, so it needs: ${problems.join(' ')} Set it to Coming Soon first to make this change.`);
  }
  const now = nowIso();
  if (prev) await env.DB.prepare('UPDATE bundles SET data = ?, updated_at = ? WHERE slug = ?').bind(JSON.stringify(strip(b)), now, b.slug).run();
  else await env.DB.prepare('INSERT INTO bundles (slug, status, sort, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)').bind(b.slug, b.status, b.sort, JSON.stringify(strip(b)), now, now).run();
  await logActivity(env, 'products', prev ? `Package ${bundleLabel(b)} edited` : `Package ${bundleLabel(b)} created (${productStatusText[b.status]})`, b.slug);
  if (changed) await logActivity(env, 'prices', `${bundleLabel(b)}: ${priceLine(prev!)} → ${priceLine(b)}`, b.slug);
  return json({ ok: true, slug: b.slug });
}

/** POST /api/admin/bundles/:slug/status { status } */
export async function setBundleStatus(req: Request, env: Env, slug: string) {
  const body = await readJson(req);
  const status = body.status as BundleStatus;
  if (!BUNDLE_STATUSES.includes(status)) throw new HttpError(400, 'Unknown status.');
  const [a, inv, all] = await Promise.all([readProducts(env), readInvitations(env), readBundles(env)]);
  const b = all.find((x) => x.slug === slug);
  if (!b) throw new HttpError(404, 'Package not found.');
  if (status === 'available') {
    const problems = bundleProblems(b, shownProducts(a, inv));
    if (problems.length) throw new HttpError(422, `${b.name} can’t be sold yet. ${problems.join(' ')}`, { status: problems.join(' ') });
  }
  if (status === b.status) return json({ ok: true });
  await env.DB.prepare('UPDATE bundles SET status = ?, updated_at = ? WHERE slug = ?').bind(status, nowIso(), slug).run();
  await logActivity(env, 'products', `Package ${bundleLabel(b)}: ${productStatusText[b.status]} → ${productStatusText[status]}`, slug);
  return json({ ok: true });
}

/** POST /api/admin/bundles/:slug/delete — not while Available. */
export async function deleteBundle(env: Env, slug: string) {
  const all = await readBundles(env);
  const b = all.find((x) => x.slug === slug);
  if (!b) throw new HttpError(404, 'Package not found.');
  if (b.status === 'available') throw new HttpError(409, `${b.name} is Available. Set it to Coming Soon or Hidden first.`);
  await env.DB.prepare('DELETE FROM bundles WHERE slug = ?').bind(slug).run();
  await logActivity(env, 'products', `Package ${bundleLabel(b)} deleted`, slug);
  return json({ ok: true });
}

/** POST /api/admin/bundles/order { slugs } */
export async function orderBundles(req: Request, env: Env) {
  const body = await readJson(req);
  const slugs = list(body.slugs, 100, 80);
  if (!slugs.length) throw new HttpError(400, 'Nothing to reorder.');
  await env.DB.batch(slugs.map((s, i) => env.DB.prepare('UPDATE bundles SET sort = ? WHERE slug = ?').bind((i + 1) * 10, s)));
  await logActivity(env, 'products', 'Package order changed');
  return json({ ok: true });
}

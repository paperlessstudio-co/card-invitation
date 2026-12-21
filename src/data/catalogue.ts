/**
 * The catalogue: designs, categories, prices and promotions, and every price calculation on the site.
 *
 * SOURCE OF TRUTH (since the Studio Manager upgrade): the D1 database, edited in /admin. The Cloudflare Worker puts
 * the live catalogue into every page (a <script id="ps-catalogue"> tag), and main.tsx calls applyCatalogue() with it
 * before the first render. The same functions run on the server (cloudflare/), which loads the catalogue from the
 * database and calls applyCatalogue() right before pricing an order, so the order form, the design cards and the
 * server can never disagree on a price.
 *
 * designs.json, collections.ts and site.ts are now only the STARTING DATA: they fill the database the first time
 * (seedCatalogue) and are what the static pages are pre-rendered with.
 */
import raw from './designs.json';
import { collectionBySlug, collections, seedCollections, setCollections, type Collection, type SubCategory } from './collections';
import { site } from '../config/site';
import type { ExpansionData } from './products';

export type Format = 'static' | 'video';

export interface Colourway { name: string; palette: string; swatches: string[]; image: string; thumb: string }
export interface Mockup { image: string; thumb: string; alt: string }
export type DesignStatus = 'draft' | 'published' | 'unpublished' | 'archived';
export interface Design {
  code: string;
  slug: string;
  name: string;
  collection: string;
  occasion: string;
  description: string;
  styles: string[];
  palette: string;
  language: string;
  formats: Format[];
  featured: boolean;
  added: string;
  order: number;
  colourways: Colourway[];
  mockups: Mockup[];
  video?: { src: string; poster: string; style?: string; aspect?: string; duration?: number; audio?: boolean };
  /** 'portfolio' = a completed studio design (W01, E01…); otherwise a catalogue sample. */
  kind?: 'portfolio' | 'sample';
  /** Studio catalogue code (W01, E01…) and category letter (W, E, B, A, M, S). */
  catalogueCode?: string;
  category?: string;
  theme?: string;
  /** Extra pages of the same design (save the date, thank you…). */
  pages?: Mockup[];
  /** Where the original files live, with fingerprints used to prevent duplicates. */
  source?: { folder: string; files: { name: string; driveId: string; sha256: string; bytes: number }[] };
  /** Optional per-design prices by package/add-on id (override the standard price list). */
  price?: Record<string, number>;
  /** Optional badges shown on the card and in the design details: set by hand, never automatically. */
  labels?: Label[];
  /**
   * Alternative colour themes the customer can choose (1–2 per design), with a colour preview of the same artwork
   * (`image`, `thumb`, `pages`: made by scripts/recolour.py, only the colours changed, never redesigned).
   * Catalogue designs can only be ordered in "as shown" or one of these; any other colour is a Custom Design.
   */
  colourThemes?: ColourTheme[];

  /* ---- Studio Manager fields (all optional, so the original data stays valid) ---- */
  /** Publishing state. Only "published" designs are on the website and can be ordered. Missing = published. */
  status?: DesignStatus;
  /** One-line description for cards (the full description is `description`). */
  summary?: string;
  /** Extra notes shown in the design details (e.g. "photo can be replaced on request"). */
  notes?: string;
  /** Package information shown in the design details. */
  packageInfo?: string;
  /** Optional promotional line shown in the design details. */
  promoText?: string;
  /** Packages this design is NOT offered in (ids). */
  disabledPackages?: string[];
  /** false = RSVP add-on not offered for this design. */
  rsvp?: boolean;
  /** Optional "from RMx" shown on cards instead of the lowest package price. */
  fromPrice?: number;
  /** Shown in the homepage hero (in display order). */
  homepage?: boolean;
  /** Sub-category within its category (the sub-category's slug, e.g. "fairy-tale"). Empty = "More designs". */
  sub?: string;
}

export interface ColourTheme { name: string; palette: string; swatches: string[]; image?: string; thumb?: string; pages?: Mockup[] }
/**
 * A colour choice offered for a design. `colourway` is set for the design's own colourways; `image`/`thumb`/`pages`
 * hold the preview artwork for this colour (absent = swatches only).
 */
export interface ColourOption {
  name: string; palette: string; swatches: string[]; asShown: boolean; colourway?: number;
  image?: string; thumb?: string; pages?: Mockup[];
}

export type Label = 'new' | 'bestseller';
export const labelText: Record<Label, string> = { new: 'New', bestseller: 'Best Seller' };

export interface PackageDef { id: string; label: string; short: string; price: number; text: string }
export interface AddonDef { id: string; label: string; price: number; text: string; packages?: string[] }
export interface CustomPricing { from: number; packages: Record<string, number> }

/**
 * A promotion. Only promotions that are switched on AND inside their dates reach the website (the server
 * filters them), so everything below only has to decide which designs and packages a promotion covers.
 */
export interface Promotion {
  id: string;
  name: string;
  description?: string;
  /** Short badge text shown on cards and next to prices, e.g. "Bundle Special". */
  badge: string;
  scope: 'all' | 'categories' | 'designs';
  categories: string[];
  designs: string[];
  /** Package ids it applies to (empty = every package). */
  packages: string[];
  /** price = fixed promotional price (RM) · percent = % off · amount = RM off. */
  type: 'price' | 'percent' | 'amount';
  value: number;
  /** Allowed to combine with another promotion on the same package (off unless the studio turns it on). */
  stackable?: boolean;
  startAt?: string | null;
  endAt?: string | null;
  showExpiry?: boolean;
  /** Line for the banner at the top of every page ('' = no banner). */
  banner?: string;
  /** Optional promotional picture (shown in the design details). */
  image?: string;
}

/** Everything the website needs, as sent by the server (and as pre-rendered at build time). */
export interface CatalogueData {
  version: string;
  /** Server time when this was made (keeps promotion end times right even if a phone's clock is wrong). */
  now?: string;
  designs: Design[];
  categories: Collection[];
  pricing: { packages: PackageDef[]; addons: AddonDef[]; custom: CustomPricing };
  /** Promotions running now. */
  promotions: Promotion[];
  /** True when this is the admin's preview (drafts included). */
  preview?: boolean;
  /** The new divisions and products (src/data/products.ts): only when the studio has switched them on, or in the preview. */
  expansion?: ExpansionData;
  /** Published customer reviews (newest first), shown on the home page. */
  reviews?: PublicReview[];
}

export interface PublicReview { id: number; name: string; rating: number; text: string; design?: string; date: string }

/* ================= starting data ================= */

/** The original promotion from site.ts, as a promotion record ("Bundle Special"; id kept as combo-special). */
export const comboSpecialSeed = (): Promotion & { enabled: boolean } => ({
  id: 'combo-special',
  name: 'Bundle Special',
  description: 'Digital Invitation Bundle (Animated Video Invitation + Digital E-Card) at a special price.',
  badge: 'Promo',
  scope: 'all', categories: [], designs: [],
  packages: ['video-image'],
  type: 'price',
  value: site.pricing.promo.prices['video-image'] ?? 10,
  stackable: false,
  startAt: null, endAt: null, showExpiry: true,
  banner: site.pricing.promo.banner,
  enabled: site.pricing.promo.active,
});

/** The catalogue exactly as it was before the database existed (designs.json + collections.ts + site.ts). */
export function seedCatalogue(): CatalogueData {
  const homepage = new Set(['W01', 'E04', 'E01']); // the designs the homepage hero showed
  const designs = (raw as Design[]).map((d) => ({
    ...d,
    status: 'published' as const,
    // `featured` was set on every design but never shown anywhere; it now means "Featured", so it starts off.
    featured: false,
    homepage: homepage.has(d.code),
  }));
  const combo = comboSpecialSeed();
  return {
    version: 'seed',
    designs,
    categories: seedCollections,
    pricing: {
      packages: site.pricing.packages.map((p) => ({ ...p })),
      addons: site.pricing.addons.map((a) => ({ ...a })),
      custom: { from: site.pricing.custom.from, packages: { ...site.pricing.custom.packages } },
    },
    promotions: combo.enabled ? [combo] : [],
  };
}

/* ================= live state ================= */

export let catalogueVersion = 'seed';
export let previewMode = false;
/** All designs on the website, in catalogue order (category order, then display order, then code). */
export let designs: Design[] = [];
export let packages: PackageDef[] = [];
export let addons: AddonDef[] = [];
export let customPricing: CustomPricing = { from: 25, packages: {} };
export let promotions: Promotion[] = [];
export let reviews: PublicReview[] = [];
export let portfolio: Design[] = [];
export let featured: Design[] = [];
export let allStyles: string[] = [];
export let allPalettes: string[] = [];
export let rsvpAddon: AddonDef;
/** The new divisions and products (only when the studio switched them on, or in the admin preview). */
export let expansion: ExpansionData | null = null;
let clockOffset = 0;

const sortDesigns = (list: Design[], cats: Collection[]) => {
  const collOrder = new Map(cats.map((c, i) => [c.slug, i]));
  return list.slice().sort((a, b) =>
    (collOrder.get(a.collection) ?? 99) - (collOrder.get(b.collection) ?? 99) || (a.order ?? 0) - (b.order ?? 0) || a.code.localeCompare(b.code));
};

/**
 * Makes `data` the live catalogue. On the public website only published designs in published categories are
 * kept; the admin preview keeps drafts too.
 */
export function applyCatalogue(data: CatalogueData) {
  const cats = data.categories
    .filter((c) => data.preview ? c.status !== 'archived' : (c.status ?? 'published') === 'published')
    .slice().sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
  const catSlugs = new Set(cats.map((c) => c.slug));
  const visible = data.designs.filter((d) => catSlugs.has(d.collection) &&
    (data.preview ? d.status !== 'archived' : (d.status ?? 'published') === 'published'));
  catalogueVersion = data.version;
  previewMode = !!data.preview;
  setCollections(cats);
  designs = sortDesigns(visible, cats);
  packages = data.pricing.packages;
  addons = data.pricing.addons;
  rsvpAddon = addons.find((a) => a.id === 'rsvp') ?? { id: 'rsvp', label: 'RSVP', price: 15, text: '' };
  customPricing = data.pricing.custom;
  promotions = data.promotions;
  reviews = data.reviews ?? [];
  expansion = data.expansion ?? null;
  clockOffset = data.now ? Date.parse(data.now) - Date.now() : 0;
  portfolio = designs.filter(isPortfolio);
  featured = designs.filter((d) => d.featured);
  allStyles = [...new Set(designs.flatMap((d) => d.styles))].sort();
  allPalettes = [...new Set(designs.flatMap((d) => [d.palette, ...d.colourways.map((c) => c.palette)]))].sort();
}

/* ================= lookups ================= */

export const designPath = (d: Design) => `/designs/${d.code.toLowerCase()}-${d.slug}`;
/** The design for a design-page address such as "w01-blush-rose-garden" (or just "w01"). */
export const findDesign = (param: string) => {
  const p = param.toUpperCase();
  return designs.find((d) => p === d.code || p.startsWith(d.code + '-'));
};
export const designsIn = (slug: string) => designs.filter((d) => d.collection === slug);

/* ---- sub-categories (Wedding → Floral, Fairy Tale…) ---- */

/** The sub-categories of a category that are on the website (published), in display order. */
export const subsOf = (slug: string): SubCategory[] => (collectionBySlug(slug)?.subs ?? []).filter((s) => (s.status ?? 'published') === 'published');
export const subBySlug = (slug: string, sub: string) => subsOf(slug).find((s) => s.slug === sub);
export const subPath = (slug: string, sub: string) => `/collections/${slug}/${sub}`;
/** The design's sub-category if it is on the website. */
export const subOf = (d: Design) => (d.sub ? subBySlug(d.collection, d.sub) : undefined);
export const designsInSub = (slug: string, sub: string) => designsIn(slug).filter((d) => d.sub === sub);
/**
 * A category's designs grouped for its page: one group per published sub-category that has designs, then
 * "More designs" for the rest (no sub-category, or a hidden one). Empty when the category has no sub-categories.
 */
export function subGroups(slug: string, list: Design[] = designsIn(slug)) {
  const subs = subsOf(slug);
  if (!subs.length) return [];
  const groups = subs.map((sub) => ({ sub, designs: list.filter((d) => d.sub === sub.slug) })).filter((g) => g.designs.length);
  const shown = new Set(groups.map((g) => g.sub.slug));
  const rest = list.filter((d) => !d.sub || !shown.has(d.sub));
  return [...groups, ...(rest.length ? [{ sub: null, designs: rest }] : [])];
}
export const isPortfolio = (d: Design) => d.kind === 'portfolio';
export const byCode = (code: string) => designs.find((d) => d.code === code);
/** The designs for these codes that exist (missing codes are skipped). */
export const pick = (...codes: string[]) => codes.map(byCode).filter((d): d is Design => !!d);
/** Designs chosen for the homepage, in display order. */
export const homepageDesigns = () => designs.filter((d) => d.homepage).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
/** Main display image: first mockup, or the invitation itself for portfolio pieces. */
export const coverImage = (d: Design) => d.mockups[0]?.image ?? d.colourways[0].image;

export type PackageId = string;

/** The packages this design is offered in. */
export const designPackages = (d: Design) => packages.filter((p) => !d.disabledPackages?.includes(p.id));

/** True when an add-on can be put on this package (e.g. the PDF of the video needs the Animated Video Invitation or the Digital Invitation Bundle). */
export const addonFits = (id: string, pkg: string, d?: Design) => {
  const a = addons.find((x) => x.id === id);
  if (!a || (a.packages && a.packages.length && !a.packages.includes(pkg))) return false;
  return !d || addonPrice(d, id) !== null;
};
/** The chosen add-ons that fit the package, in price-list order. */
export const fittingAddons = (pkg: string, chosen: string[] = [], d?: Design) =>
  addons.filter((a) => chosen.includes(a.id) && addonFits(a.id, pkg, d)).map((a) => a.id);

/* ================= prices & promotions ================= */

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Normal price of a package for a design, without any promotion (shown crossed out during a promotion). */
export const regularPrice = (d: Design, id: string): number | null => {
  if (!site.pricing.showPrices || d.disabledPackages?.includes(id)) return null;
  return d.price?.[id] ?? packages.find((p) => p.id === id)?.price ?? null;
};

/** True while a promotion is inside its dates (by the server's clock). */
const running = (p: Promotion, at = Date.now() + clockOffset) =>
  (!p.startAt || Date.parse(p.startAt) <= at) && (!p.endAt || Date.parse(p.endAt) > at);

/** True when a promotion covers this design and package. */
export const promoCovers = (p: Promotion, d: Design, id: string) =>
  (!p.packages.length || p.packages.includes(id)) &&
  (p.scope === 'all' || (p.scope === 'categories' && p.categories.includes(d.collection)) || (p.scope === 'designs' && p.designs.includes(d.code)));

/** Price after one promotion (never more than the price before it, never below zero). */
export const applyPromo = (p: Promotion, before: number) => {
  const after = p.type === 'price' ? Math.min(before, p.value) : p.type === 'percent' ? before * (1 - p.value / 100) : before - p.value;
  return Math.max(0, round2(after));
};

export interface Deal { regular: number; price: number; applied: Promotion[] }

/**
 * The price a customer pays for one package of a design right now. Promotions never stack: the one giving the
 * lowest price wins, and a promotion marked "can combine" is applied on top only when the studio allowed it.
 */
export function deal(d: Design, id: string): Deal | null {
  const regular = regularPrice(d, id);
  if (regular === null) return null;
  const live = promotions.filter((p) => running(p) && promoCovers(p, d, id));
  let best: Promotion | null = null, price = regular;
  for (const p of live.filter((x) => !x.stackable)) { const v = applyPromo(p, regular); if (v < price) { price = v; best = p; } }
  const applied = best ? [best] : [];
  for (const p of live.filter((x) => x.stackable)) { const v = applyPromo(p, price); if (v < price) { price = v; applied.push(p); } }
  return { regular, price, applied };
}

/**
 * Price of one package for a design (promotion included). THE single source of every price shown on the site.
 */
export const packagePrice = (d: Design, id: string): number | null => deal(d, id)?.price ?? null;

/** The promotion applied to this design's package right now (the first one, for its badge), or null. */
export const promoFor = (d: Design, id: string): Promotion | null => deal(d, id)?.applied[0] ?? null;

/** True when this design's package is on promotion right now (promotional price lower than the normal price). */
export const onPromo = (d: Design, id: string) => { const x = deal(d, id); return !!x && x.price < x.regular; };

/** The lowest promotional price of a package across the whole catalogue (for the standard price list). */
export const promoPrice = (id: string): number | null => {
  const std = packages.find((p) => p.id === id)?.price;
  if (std == null) return null;
  const vals = promotions.filter((p) => running(p) && p.scope === 'all' && (!p.packages.length || p.packages.includes(id))).map((p) => applyPromo(p, std));
  return vals.length ? Math.min(...vals) : null;
};

/** Promotions running now that have a banner line. */
export const bannerPromotions = () => promotions.filter((p) => running(p) && p.banner);

/** Price of an add-on (e.g. RSVP) for a design: per-design override, else the standard add-on price. */
export const addonPrice = (d: Design, id: string): number | null => {
  if (!site.pricing.showPrices || (id === 'rsvp' && d.rsvp === false)) return null;
  return d.price?.[id] ?? addons.find((a) => a.id === id)?.price ?? null;
};

/** Total for a package plus the chosen add-ons (ids; add-ons that don't fit the package are ignored). */
export function totalPrice(d: Design, pkg: string, chosen: string[] = []): number | null {
  const base = packagePrice(d, pkg);
  if (base === null) return null;
  let total = base;
  for (const id of fittingAddons(pkg, chosen, d)) {
    const add = addonPrice(d, id);
    if (add === null) return null;
    total += add;
  }
  return round2(total);
}

/** "From" price for a design: its own starting price if set, else its lowest package price (promotions included). */
export function priceFrom(d: Design): number | null {
  if (!site.pricing.showPrices) return null;
  const vals = designPackages(d).map((p) => packagePrice(d, p.id)).filter((v): v is number => typeof v === 'number');
  const lowest = vals.length ? Math.min(...vals) : null;
  if (d.fromPrice != null && d.fromPrice > 0) return lowest !== null ? Math.min(d.fromPrice, lowest) : d.fromPrice;
  return lowest;
}

/** Formats a price, e.g. RM12 or RM9.60. */
export const money = (n: number) => `${site.pricing.currency}${Number.isInteger(n) ? n : n.toFixed(2)}`;

/** True when a design has prices of its own (different from the standard list). */
export const hasOwnPrices = (d: Design) => !!d.price && Object.keys(d.price).length > 0;

/** "Digital Invitation Bundle + RSVP add-on + PDF of Animated Video Invitation add-on" */
export const selectionLabel = (pkg: string, chosen: string[] = [], d?: Design) =>
  [packages.find((p) => p.id === pkg)?.label ?? pkg, ...fittingAddons(pkg, chosen, d).map((id) => `${addons.find((a) => a.id === id)!.label} add-on`)].join(' + ');

/** "until 31 Dec, 11:59 pm" in Malaysia time, for promotions that show their end date. */
export const promoUntil = (p: Promotion) => {
  if (!p.endAt || !p.showExpiry) return '';
  const t = new Date(p.endAt);
  return 'until ' + t.toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
};

/** Colour themes a customer can choose for a design: the colours as shown first, then the alternatives. */
export const colourOptions = (d: Design): ColourOption[] => [
  ...d.colourways.map((c, i) => ({ name: c.name, palette: c.palette, swatches: c.swatches, asShown: i === 0, colourway: i, image: c.image, thumb: c.thumb, pages: i === 0 ? d.pages : undefined })),
  ...(d.colourThemes ?? []).map((t) => ({ name: t.name, palette: t.palette, swatches: t.swatches, asShown: false, image: t.image, thumb: t.thumb, pages: t.pages })),
];

/** The pages to show for a colour option: its own artwork when it has some, otherwise the design's original. */
export const colourPages = (d: Design, o?: ColourOption): Mockup[] => {
  const cw = d.colourways[0];
  if (o?.image) return [{ image: o.image, thumb: o.thumb ?? o.image, alt: `${d.name} invitation · ${o.name}` }, ...(o.pages ?? [])];
  return [{ image: cw.image, thumb: cw.thumb, alt: `${d.name} invitation` }, ...(d.pages ?? [])];
};

/** Formats offered, as words. */
export const formatNames = (d: Design) => d.formats.map((f) => (f === 'video' ? 'Animated Video Invitation' : 'Digital E-Card')).join(' · ');

const STOP = new Set(['with', 'from', 'that', 'this', 'their', 'into', 'over', 'under', 'layout', 'invitation', 'design', 'name', 'names', 'details', 'soft', 'classic', 'delicate']);
const words = (s = '') => new Set((s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !STOP.has(w)));

/**
 * Designs most like this one (never the design itself): same occasion first, then the same colour
 * palette, shared design styles (illustrated, floral…) and shared theme words.
 */
export function similarDesigns(d: Design, n = 4): Design[] {
  const theme = words(`${d.theme} ${d.description}`);
  const score = (x: Design) => {
    let s = 0;
    if (x.collection === d.collection) s += 6;
    if (x.palette === d.palette) s += 3;
    s += 1.5 * x.styles.filter((st) => d.styles.includes(st)).length;
    for (const w of words(`${x.theme} ${x.description}`)) if (theme.has(w)) s += 0.25;
    return s;
  };
  return designs
    .filter((x) => x.code !== d.code)
    .map((x) => ({ x, s: score(x) }))
    .sort((a, b) => b.s - a.s || a.x.code.localeCompare(b.x.code))
    .slice(0, n)
    .map((e) => e.x);
}

/* ================= design codes ================= */

export const CODE_PATTERN = /^[A-Z]{1,3}\d{2,3}$/;

/** Next free design code for a category prefix (W → W07). Codes are never reused, archived ones included. */
export function nextCode(prefix: string, allCodes: string[]) {
  const re = new RegExp(`^${prefix}(\\d{2,3})$`);
  const nums = allCodes.map((c) => re.exec(c)?.[1]).filter(Boolean).map(Number);
  const n = (nums.length ? Math.max(...nums) : 0) + 1;
  return prefix + String(n).padStart(2, '0');
}

export { collections };

// Start with the built-in catalogue (replaced by the live one as soon as it is known).
applyCatalogue(seedCatalogue());

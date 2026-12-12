import raw from './designs.json';
import { collections } from './collections';
import { site } from '../config/site';

export type Format = 'static' | 'video';

export interface Colourway { name: string; palette: string; swatches: string[]; image: string; thumb: string }
export interface Mockup { image: string; thumb: string; alt: string }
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
  /** Optional per-design prices by package id (override the standard price list in site.ts). */
  price?: Record<string, number>;
  /** Optional badges shown on the card and in the design details: set by hand, never automatically. */
  labels?: Label[];
  /**
   * Alternative colour themes the customer can choose (1–2 per design), with a colour preview of the same artwork
   * (`image`, `thumb`, `pages`: made by scripts/recolour.py, only the colours changed, never redesigned).
   * Catalogue designs can only be ordered in "as shown" or one of these; any other colour is a Custom Design.
   */
  colourThemes?: ColourTheme[];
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
export const labelText: Record<Label, string> = { new: 'New', bestseller: 'Bestseller' };

const collOrder = new Map(collections.map((c, i) => [c.slug, i]));

/** All designs, in catalogue order (collection, then code). */
export const designs: Design[] = (raw as Design[]).slice().sort((a, b) =>
  (collOrder.get(a.collection) ?? 99) - (collOrder.get(b.collection) ?? 99) || a.code.localeCompare(b.code));

export const designPath = (d: Design) => `/designs/${d.code.toLowerCase()}-${d.slug}`;
export const findDesign = (param: string) => designs.find((d) => param.toUpperCase().startsWith(d.code));
export const designsIn = (slug: string) => designs.filter((d) => d.collection === slug);
export const isPortfolio = (d: Design) => d.kind === 'portfolio';
export const byCode = (code: string) => designs.find((d) => d.code === code);
/** The designs for these codes that exist (missing codes are skipped). */
export const pick = (...codes: string[]) => codes.map(byCode).filter((d): d is Design => !!d);
export const featured = designs.filter((d) => d.featured && !isPortfolio(d));
/** Completed studio designs, newest catalogue code first within each category. */
export const portfolio = designs.filter(isPortfolio);
/** Main display image: first mockup, or the invitation itself for portfolio pieces. */
export const coverImage = (d: Design) => d.mockups[0]?.image ?? d.colourways[0].image;

export const allStyles = [...new Set(designs.flatMap((d) => d.styles))].sort();
export const allPalettes = [...new Set(designs.flatMap((d) => [d.palette, ...d.colourways.map((c) => c.palette)]))].sort();

export type PackageId = (typeof site.pricing.packages)[number]['id'];
export const packages = site.pricing.packages;
export const addons = site.pricing.addons;
export const rsvpAddon = addons.find((a) => a.id === 'rsvp')!;
/** True when an add-on can be put on this package (e.g. the PDF of the video needs the Video or Combo package). */
export const addonFits = (id: string, pkg: string) => {
  const a = addons.find((x) => x.id === id);
  return !!a && (!a.packages || a.packages.includes(pkg));
};
/** The chosen add-ons that fit the package, in price-list order. */
export const fittingAddons = (pkg: string, chosen: string[] = []) =>
  addons.filter((a) => chosen.includes(a.id) && addonFits(a.id, pkg)).map((a) => a.id);

/**
 * Price of one package for a design (per-design override, else the standard price list).
 * THE single source of every price shown on the site.
 */
export const packagePrice = (d: Design, id: string): number | null => {
  const regular = regularPrice(d, id);
  const promo = promoPrice(id);
  return regular !== null && promo !== null && promo < regular ? promo : regular;
};

/** Normal price of a package for a design, without any promo (shown crossed out during a promo). */
export const regularPrice = (d: Design, id: string): number | null =>
  site.pricing.showPrices ? (d.price?.[id] ?? packages.find((p) => p.id === id)?.price ?? null) : null;

/** Promo price of a package while the promo in site.ts is on, else null. */
export const promoPrice = (id: string): number | null => {
  const pr = site.pricing.promo;
  return pr.active ? (pr.prices[id] ?? null) : null;
};

/** True when this design's package is on promo right now (promo price lower than the normal price). */
export const onPromo = (d: Design, id: string) => packagePrice(d, id) !== regularPrice(d, id);

/** Price of an add-on (e.g. RSVP) for a design: per-design override, else the standard add-on price. */
export const addonPrice = (d: Design, id: string): number | null =>
  site.pricing.showPrices ? (d.price?.[id] ?? addons.find((a) => a.id === id)?.price ?? null) : null;

/** Total for a package plus the chosen add-ons (ids; add-ons that don't fit the package are ignored). */
export function totalPrice(d: Design, pkg: string, chosen: string[] = []): number | null {
  const base = packagePrice(d, pkg);
  if (base === null) return null;
  let total = base;
  for (const id of fittingAddons(pkg, chosen)) {
    const add = addonPrice(d, id);
    if (add === null) return null;
    total += add;
  }
  return total;
}

/** Lowest price for a design if pricing is switched on. */
export function priceFrom(d: Design): number | null {
  const vals = packages.map((p) => packagePrice(d, p.id)).filter((v): v is number => typeof v === 'number');
  return vals.length ? Math.min(...vals) : null;
}

/** Formats a price, e.g. RM12. */
export const money = (n: number) => `${site.pricing.currency}${n}`;

/** True when a design has prices of its own (different from the standard list). */
export const hasOwnPrices = (d: Design) => !!d.price && Object.keys(d.price).length > 0;

/** "Combo Package (Video + Static Image) + RSVP add-on + PDF of Video Invitation add-on" */
export const selectionLabel = (pkg: string, chosen: string[] = []) =>
  [packages.find((p) => p.id === pkg)?.label ?? pkg, ...fittingAddons(pkg, chosen).map((id) => `${addons.find((a) => a.id === id)!.label} add-on`)].join(' + ');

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
export const formatNames = (d: Design) => d.formats.map((f) => (f === 'video' ? 'Video invitation' : 'Static image')).join(' · ');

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

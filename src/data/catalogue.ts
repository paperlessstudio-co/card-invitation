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
  video?: { src: string; poster: string; style?: string };
  /** Optional per-design prices (override the defaults in site.ts). */
  price?: { static?: number; video?: number };
}

const collOrder = new Map(collections.map((c, i) => [c.slug, i]));

/** All designs, in catalogue order (collection, then code). */
export const designs: Design[] = (raw as Design[]).slice().sort((a, b) =>
  (collOrder.get(a.collection) ?? 99) - (collOrder.get(b.collection) ?? 99) || a.code.localeCompare(b.code));

export const designPath = (d: Design) => `/designs/${d.code.toLowerCase()}-${d.slug}`;
export const findDesign = (param: string) => designs.find((d) => param.toUpperCase().startsWith(d.code));
export const designsIn = (slug: string) => designs.filter((d) => d.collection === slug);
export const featured = designs.filter((d) => d.featured);

export const allStyles = [...new Set(designs.flatMap((d) => d.styles))].sort();
export const allPalettes = [...new Set(designs.flatMap((d) => [d.palette, ...d.colourways.map((c) => c.palette)]))].sort();

/** Lowest price for a design if pricing is switched on. */
export function priceFrom(d: Design): number | null {
  if (!site.pricing.showPrices) return null;
  const vals = [d.price?.static ?? site.pricing.static.from, d.price?.video ?? site.pricing.video.from].filter((v): v is number => typeof v === 'number');
  return vals.length ? Math.min(...vals) : null;
}

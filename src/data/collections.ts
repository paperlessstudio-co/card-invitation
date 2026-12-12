/**
 * Occasion collections (categories).
 *
 * Since the Studio Manager upgrade, categories are managed in /admin → Catalogue → Categories and stored in the
 * D1 database. The list below is only the STARTING DATA: it fills the database the first time, and it is what the
 * pages are pre-rendered with at build time. The live list replaces it as soon as a page loads (see
 * applyCatalogue() in catalogue.ts), so editing this file no longer changes the live website.
 */
export interface Collection {
  slug: string;
  /** Letter(s) that start this category's design codes (W → W01, W02…). Unique per category. */
  code: string;
  name: string;
  short: string;
  intro: string;
  /** Design code whose artwork is used as the collection banner/thumbnail. */
  cover: string;
  /** Optional uploaded cover picture (overrides `cover`). */
  coverImage?: string;
  /** Concepts this collection covers (shown as small text). */
  covers: string[];
  /** published = shown on the website; hidden = not shown; archived = hidden and filed away. */
  status?: 'published' | 'hidden' | 'archived';
  /** Display order (lower first). */
  sort?: number;
}

export const seedCollections: Collection[] = [
  {
    slug: 'wedding', code: 'W', name: 'Wedding', cover: 'W01',
    short: 'Walimatulurus, nikah & receptions',
    intro: 'From hushed, reverent walimatulurus to black-tie ballroom evenings — wedding invitations designed to feel like the first page of your story.',
    covers: ['Majlis Raja Sehari', 'Walimatulurus', 'Floral', 'Fairytale'],
  },
  {
    slug: 'engagement', code: 'E', name: 'Engagement', cover: 'E04',
    short: 'Pertunangan, merisik & announcements',
    intro: 'Sweet, soft and full of doa — for merisik, bertunang and modern “we’re engaged” announcements.',
    covers: ['Majlis Pertunangan', 'Save the date', 'Floral', 'Satin & roses'],
  },
  {
    slug: 'birthday', code: 'B', name: 'Birthday', cover: 'B01',
    short: 'Kids’ parties & milestone celebrations',
    intro: 'From sweet little parties to milestone celebrations — birthday invitations full of joy, ribbons and cake.',
    covers: ['Kids’ birthday', 'Ribbons & teddy', 'Pastel'],
  },
  {
    slug: 'baby-family', code: 'A', name: 'Baby & Family', cover: 'A01',
    short: 'Aqiqah, cukur jambul, gender reveals & baby showers',
    intro: 'Gentle designs for the littlest celebrations: aqiqah, cukur jambul, baby showers, gender reveals and first birthdays.',
    covers: ['Aqiqah', 'Cukur jambul', 'Gender reveal', 'Baby shower'],
  },
].map((c, i) => ({ ...c, status: 'published' as const, sort: (i + 1) * 10 }));

/** The categories shown on the website (live: replaced by setCollections when the page loads). */
export let collections: Collection[] = seedCollections;

/** Replaces the live list (called by applyCatalogue). Only published categories, in display order. */
export function setCollections(list: Collection[]) {
  collections = list;
}

export const collectionBySlug = (slug: string) => collections.find((c) => c.slug === slug);

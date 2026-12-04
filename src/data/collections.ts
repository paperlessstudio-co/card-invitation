/**
 * Occasion collections. To add a collection (e.g. for S Special Occasions or M Modern & Minimalist designs):
 * add an entry here, then add designs to designs.json with "collection" set to the new slug.
 */
export interface Collection {
  slug: string;
  code: string;
  name: string;
  short: string;
  intro: string;
  /** Design code whose mockup is used as the collection banner/thumbnail. */
  cover: string;
  /** Concepts this collection covers (shown as small text). */
  covers: string[];
}

export const collections: Collection[] = [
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
];

export const collectionBySlug = (slug: string) => collections.find((c) => c.slug === slug);

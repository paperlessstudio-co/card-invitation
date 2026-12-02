/**
 * Occasion collections. To add a collection: add an entry here, then add designs
 * to designs.json with "collection" set to the new slug.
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
    slug: 'wedding', code: 'WED', name: 'Wedding', cover: 'WED-003',
    short: 'Walimatulurus, nikah & receptions',
    intro: 'From hushed, reverent walimatulurus to black-tie ballroom evenings — wedding invitations designed to feel like the first page of your story.',
    covers: ['Islamic', 'Minimal editorial', 'Floral', 'Botanical', 'Vintage', 'Monochrome', 'Traditional', 'Contemporary luxury'],
  },
  {
    slug: 'engagement', code: 'ENG', name: 'Engagement', cover: 'ENG-001',
    short: 'Pertunangan, merisik & announcements',
    intro: 'Sweet, soft and full of doa — for merisik, bertunang and modern “we’re engaged” announcements.',
    covers: ['Traditional Malay', 'Minimal', 'Floral', 'Soft pastel'],
  },
  {
    slug: 'birthday', code: 'BDY', name: 'Birthday', cover: 'BDY-003',
    short: 'Milestones, dinners & parties',
    intro: 'Editorial milestone birthdays, candlelit dinners, pastel parties and playful kids’ celebrations.',
    covers: ['Adult', 'Kids', 'Minimal', 'Elegant dinner', 'Pastel', 'Editorial'],
  },
  {
    slug: 'baby-family', code: 'BAB', name: 'Baby & Family', cover: 'BAB-001',
    short: 'Aqiqah, cukur jambul, showers & first birthdays',
    intro: 'Gentle designs for the littlest celebrations: aqiqah, cukur jambul, baby showers, gender reveals and first birthdays.',
    covers: ['Aqiqah', 'Cukur jambul', 'Baby shower', 'Gender reveal', 'Baby announcement', 'First birthday', 'Family celebration'],
  },
  {
    slug: 'bridal-events', code: 'BRD', name: 'Bridal Events', cover: 'BRD-001',
    short: 'Showers, hen nights & luncheons',
    intro: 'Bows, bubbles and lemons — invitations for the parties that lead up to the big day.',
    covers: ['Bridal shower', 'Hen party', 'Bachelorette', 'Bridal luncheon', 'Bridesmaid'],
  },
  {
    slug: 'graduation', code: 'GRD', name: 'Graduation', cover: 'GRD-001',
    short: 'Convocation, grad parties & announcements',
    intro: 'Celebrate the scroll — from formal convocation dinners to loud-and-proud graduation parties.',
    covers: ['University graduation', 'Graduation party', 'Announcement', 'Minimal academic'],
  },
  {
    slug: 'corporate', code: 'CRP', name: 'Corporate & Special Events', cover: 'CRP-001',
    short: 'Launches, openings & appreciation dinners',
    intro: 'Clean, confident invitations for product launches, grand openings, networking nights and exclusive dinners.',
    covers: ['Corporate event', 'Product launch', 'Business opening', 'Appreciation dinner', 'Networking', 'Private event'],
  },
  {
    slug: 'festive', code: 'FST', name: 'Festive & Seasonal', cover: 'FST-001',
    short: 'Hari Raya, Eid, Christmas & New Year',
    intro: 'Rumah terbuka, Eid dinners, Christmas suppers and New Year countdowns — festive invitations with warmth and polish.',
    covers: ['Hari Raya', 'Open house', 'Eid', 'Christmas', 'New Year', 'Festive dinner'],
  },
  {
    slug: 'special-occasions', code: 'SPC', name: 'Other Special Occasions', cover: 'SPC-002',
    short: 'Housewarmings, anniversaries & retirements',
    intro: 'For every other moment worth gathering for: new homes, anniversaries, retirements, reunions and private celebrations.',
    covers: ['Housewarming', 'Anniversary', 'Retirement', 'Family reunion', 'Private celebration'],
  },
];

export const collectionBySlug = (slug: string) => collections.find((c) => c.slug === slug);

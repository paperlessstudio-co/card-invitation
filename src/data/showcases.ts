/**
 * Package showcase mockups (owner's brief, 2026-12-19): one premium picture per All-in-One package, showing every
 * item inside it together (invitation card, video invitation on a phone, the matching stationery), each package in
 * its own theme. Files: public/brand/packages/<slug>.webp (full size) and <slug>-sm.webp (600 px), made from the
 * owner's own images without cropping or edits.
 *
 * Matched by the package slug (packages A–E from seedBundles). A picture uploaded by the studio in
 * /admin → All-in-One Packages still comes first; the showcase is used when there is none. A package without a
 * showcase keeps the branded placeholder.
 */
import type { Bundle } from './products';

export interface ShowcaseTheme {
  /** Soft background for the "What's inside" icon circles. */
  tint: string;
  /** Icon / accent colour. */
  ink: string;
  /** Metallic accent for ornaments (default: champagne). */
  gold?: string;
}

export interface Showcase {
  image: string;
  thumb: string;
  width: number;
  height: number;
  /** Short description of the look, used in the picture's alt text. */
  look: string;
  theme: ShowcaseTheme;
  /**
   * Items listed on the picture but not drawn as their own card in it (product slugs). The package page shows them
   * as matching mini cards under the picture, so every item inside can be seen.
   */
  notPictured?: string[];
}

const pic = (slug: string, width: number, height: number, look: string, theme: ShowcaseTheme, notPictured?: string[]): Showcase =>
  ({ image: `brand/packages/${slug}.webp`, thumb: `brand/packages/${slug}-sm.webp`, width, height, look, theme, notPictured });

export const SHOWCASES: Record<string, Showcase> = {
  'engagement-essentials': pic('engagement-essentials', 1211, 1299, 'romantic blush pink florals on soft ivory and champagne', { tint: '#f5e6e1', ink: '#9b6a60' }),
  'wedding-essentials': pic('wedding-essentials', 1211, 1299, 'sage green, champagne and ivory with a ribbon and wax seal', { tint: '#e7e9de', ink: '#6a7458' }),
  'complete-wedding-kit': pic('complete-wedding-kit', 1211, 1299, 'dusty blue florals on ivory with soft silver accents', { tint: '#e3e9f0', ink: '#5a7090' }),
  'premium-wedding-experience': pic('premium-wedding-experience', 1211, 1299, 'burgundy wine florals, champagne and antique gold', { tint: '#f2e3e1', ink: '#7c2832', gold: '#b8954f' },
    ['seating-chart', 'direction-card', 'countdown-video']),
  'birthday-celebration-kit': pic('birthday-celebration-kit', 1215, 1295, 'pastel pink and lavender with bows, gingham and sparkles', { tint: '#fbe4ec', ink: '#b25c7b' }),
};

export const showcaseOf = (b: Pick<Bundle, 'slug'>): Showcase | null => SHOWCASES[b.slug] ?? null;

/** Alt text that names what the picture shows, so the inclusions are clear without seeing it. */
export const showcaseAlt = (b: Pick<Bundle, 'name' | 'code'>, s: Showcase, items: string[]) =>
  `${b.code ? `Package ${b.code}, ` : ''}${b.name} showcase in ${s.look}, with the ${items.length} items inside: ${items.join(', ')}.`;

/** Short card titles, as printed on the stationery in the showcases. */
const CARD_TITLES: Record<string, string> = {
  'seating-chart': 'Seating Chart', 'direction-card': 'Directions', 'countdown-video': 'Countdown', 'welcome-screen': 'Welcome',
  'wedding-menu': 'Wedding Menu', 'programme-card': 'Programme', 'qr-guestbook': 'Guestbook', 'rsvp-card': 'RSVP',
  'thank-you-card': 'Thank You', 'save-the-date': 'Save the Date', 'animated-poster': 'Event Poster',
};
export const cardTitle = (slug: string, name: string) => CARD_TITLES[slug] ?? name.replace(/^Digital /, '');

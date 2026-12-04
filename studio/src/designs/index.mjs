import { page } from '../lib/page.mjs';
import { card } from '../lib/kit.mjs';
import wedding from './wedding.mjs';
import engagement from './engagement.mjs';
import birthday from './birthday.mjs';
import baby from './baby.mjs';
import bridal from './bridal.mjs';
import graduation from './graduation.mjs';
import corporate from './corporate.mjs';
import festive from './festive.mjs';
import special from './special.mjs';

export const collections = [
  { slug: 'wedding', code: 'WED', name: 'Wedding' },
  { slug: 'engagement', code: 'ENG', name: 'Engagement' },
  { slug: 'birthday', code: 'BDY', name: 'Birthday' },
  { slug: 'baby-family', code: 'BAB', name: 'Baby & Family' },
  { slug: 'bridal-events', code: 'BRD', name: 'Bridal Events' },
  { slug: 'graduation', code: 'GRD', name: 'Graduation' },
  { slug: 'corporate', code: 'CRP', name: 'Corporate & Special Events' },
  { slug: 'festive', code: 'FST', name: 'Festive & Seasonal' },
  { slug: 'special-occasions', code: 'SPC', name: 'Other Special Occasions' },
];

// All generated samples are retired: wedding, engagement & birthday on 2026-12-03, the rest on 2026-12-04.
// The site now shows only the studio's own designs; these definitions are kept for reference only. — those collections now show the studio's own
// portfolio designs (W01…, E01…). Their definitions are kept in wedding.mjs / engagement.mjs for reference only.
export const retired = [wedding, engagement, birthday, baby, bridal, graduation, corporate, festive, special].flat().map((d) => d.code);
const mods = [];
export const allDesigns = mods.flat();

/** Pieces of an invitation for embedding in other pages (videos). */
export function buildInvitationParts(d, cwIndex = 0) {
  const c = d.colourways[cwIndex].c;
  const r = d.render(c);
  return { fonts: [...d.fonts, 'Jost'], css: r.css || '', card: card({ bg: r.bg ?? c.paper, html: r.html, shape: d.shape || 'rect', clip: r.clip, radius: r.radius }) };
}

export function buildInvitationHTML(d, cwIndex = 0) {
  const c = d.colourways[cwIndex].c;
  const r = d.render(c);
  return page({
    fonts: [...d.fonts, 'Jost'],
    css: r.css || '',
    body: card({ bg: r.bg ?? c.paper, html: r.html, shape: d.shape || 'rect', clip: r.clip, radius: r.radius }),
  });
}

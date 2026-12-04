import { site } from '../config/site';
import type { Design } from '../data/catalogue';
import { collectionBySlug } from '../data/collections';

/** Prefix a public asset path with the deploy base (works on root and sub-path hosting). */
export const asset = (p: string) => `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`;

/** Package label with price, e.g. "Video + Image (RM15)". */
export function packageLabel(d: Design, id: string) {
  const p = site.pricing.packages.find((x) => x.id === id);
  const price = site.pricing.showPrices ? (d.price?.[id] ?? p?.price) : null;
  return p ? `${p.label}${price != null ? ` (${site.pricing.currency}${price})` : ''}` : id;
}

/** Order message for a catalogue design (the studio's order template). */
export function orderMessage(d: Design, opts: { pkg?: string; colour?: string; date?: string } = {}) {
  const occasion = collectionBySlug(d.collection)?.name ?? d.collection;
  return [
    `Hello ${site.name}! I am interested in ordering a digital invitation.`,
    '',
    `Design name: ${d.name}`,
    `Design code: ${d.code}`,
    `Occasion: ${occasion} — ${d.occasion}`,
    `Preferred package: ${packageLabel(d, opts.pkg ?? site.pricing.packages[0].id)}`,
    `Colour theme: ${opts.colour ?? d.colourways[0].name} (as shown) — or change to: `,
    `Song (video): as shown — or change to: `,
    `Event date: ${opts.date ?? ''}`,
    '',
    'I would also like to request customisation.',
    '',
    'Please share the next steps.',
  ].join('\n');
}

/** Message for a custom design request. */
export function customMessage(extra = '') {
  return [
    `Hello ${site.name}! I would like to request a custom invitation design.`,
    '',
    'Occasion: ',
    'Event date: ',
    `Preferred package (${site.pricing.packages.map((p) => p.label.replace(' Invitation', '')).join(' / ')}): `,
    'Colours & style I like: ',
    extra ? `Reference: ${extra}` : 'I will share my reference images in this chat.',
    '',
    'Please share the next steps.',
  ].join('\n');
}

export const helloMessage = () => `Hello ${site.name}! I have a question about your digital invitations.`;

/** Direct WhatsApp link — only used if a WhatsApp number is set in site.ts. */
export const waLink = (text: string) => (site.contact.whatsapp ? `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(text)}` : null);

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

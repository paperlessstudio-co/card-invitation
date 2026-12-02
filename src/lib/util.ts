import { site } from '../config/site';
import type { Design } from '../data/catalogue';
import { collectionBySlug } from '../data/collections';

/** Prefix a public asset path with the deploy base (works on root and sub-path hosting). */
export const asset = (p: string) => `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`;

const wa = (text: string) => `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(text)}`;

export const formatLabel: Record<string, string> = { static: 'Static Invitation', video: 'Video Invitation', both: 'Static + Video', custom: 'Custom Design' };

/** WhatsApp order link, pre-filled with the selected design. */
export function orderLink(d: Design, opts: { format?: string; colour?: string } = {}) {
  const occasion = collectionBySlug(d.collection)?.name ?? d.collection;
  const text = [
    `Hello ${site.name}! I am interested in ordering a digital invitation.`,
    '',
    `Design name: ${d.name}`,
    `Design code: ${d.code}`,
    `Occasion: ${occasion} — ${d.occasion}`,
    `Preferred format: ${formatLabel[opts.format ?? 'static'] ?? opts.format}`,
    `Colour preference: ${opts.colour ?? d.colourways[0].name}`,
    'Event date: ',
    '',
    'I would also like to request customisation.',
    '',
    'Please share the next steps.',
  ].join('\n');
  return wa(text);
}

/** WhatsApp link for a custom design request. */
export function customLink(extra = '') {
  return wa([
    `Hello ${site.name}! I would like to request a custom invitation design.`,
    '',
    'Occasion: ',
    'Event date: ',
    'Preferred format (static / video): ',
    'Colours & style I like: ',
    extra ? `Reference: ${extra}` : 'I will share my reference images here.',
    '',
    'Please share the next steps.',
  ].join('\n'));
}

/** General enquiry link. */
export const helloLink = () => wa(`Hello ${site.name}! I have a question about your digital invitations.`);

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

import { addonPrice, addons, colourOptions, designPackages, fittingAddons, money, packages, totalPrice, type Design } from '../data/catalogue';

/** Prefix a public asset path with the deploy base (works on root and sub-path hosting). */
export const asset = (p: string) => `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`;

/**
 * Enquiry message for a catalogue design (the studio's enquiry template).
 * Threads cannot pre-fill a message, so the site shows this text for the customer to copy and paste.
 */
export function orderMessage(d: Design, opts: { pkg?: string; addons?: string[]; colour?: string } = {}) {
  const colour = colourOptions(d).find((c) => c.name === opts.colour) ?? colourOptions(d)[0];
  const pkg = designPackages(d).find((p) => p.id === opts.pkg) ?? designPackages(d)[0] ?? packages[0];
  const price = totalPrice(d, pkg.id, opts.addons);
  // "Combo Package (Video + Static Image) + RSVP add-on (+RM15) + PDF of Video Invitation add-on (+RM2)"
  const extras = fittingAddons(pkg.id, opts.addons, d).map((id) => {
    const add = addonPrice(d, id);
    return ` + ${addons.find((a) => a.id === id)!.label} add-on${add !== null ? ` (+${money(add)})` : ''}`;
  });
  return [
    "Hi Paperless Studio! I'm interested in this design.",
    '',
    `Design: ${d.name}`,
    `Design Code: ${d.code}`,
    `Package: ${pkg.label}${extras.join('')}`,
    `Colour Theme: ${colour.name}${colour.asShown ? ' (as shown)' : ''}`,
    `Price: ${price != null ? money(price) : 'please advise'}`,
    '',
    "I'd like to enquire about the customisation process. Thank you!",
  ].join('\n');
}

/** Message for a custom design request. `reference` pre-fills the Reference line (e.g. a design code). */
export function customMessage(reference = '') {
  return [
    "Hi Paperless Studio! I'd like to enquire about a custom invitation design.",
    '',
    'Occasion: ',
    'Preferred theme/colour: ',
    `Reference: ${reference}`,
    'Additional details: ',
    '',
    'Please share more information about the custom design process. Thank you!',
  ].join('\n');
}

export const helloMessage = () => 'Hi Paperless Studio! I have a question about your digital invitations.';

/** Copy text to the clipboard, with a fallback for older browsers. */
export async function copyText(text: string, el?: HTMLTextAreaElement | null) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back */ }
  const area = el ?? Object.assign(document.createElement('textarea'), { value: text });
  if (!el) { area.setAttribute('readonly', ''); area.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(area); }
  area.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  if (!el) area.remove();
  return ok;
}

/**
 * Locks page scrolling while any modal is open. Counted, so a panel opened on top of another
 * (e.g. the Threads panel over the design details) does not unlock the page when it closes.
 */
let locks = 0;
export function lockScroll() {
  if (locks++ === 0) { document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden'; }
  let done = false;
  return () => {
    if (done) return;
    done = true;
    if (--locks === 0) { document.documentElement.style.overflow = ''; document.body.style.overflow = ''; }
  };
}

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** Link to the order form with a design and the customer's choices filled in. */
export function orderLink(d: Design, opts: { pkg?: string; addons?: string[]; colour?: string } = {}) {
  const q = new URLSearchParams({ code: d.code });
  if (opts.pkg) q.set('package', opts.pkg);
  if (opts.addons?.length) q.set('addons', opts.addons.join(','));
  if (opts.colour) q.set('colour', opts.colour);
  return `/order?${q}`;
}
/** Link to the custom request form, optionally mentioning the design it starts from. */
export const customOrderLink = (d?: Design) => `/order?type=custom${d ? `&from=${d.code}` : ''}`;

/**
 * Products & divisions (owner's expansion brief, 2026-12-19): the studio sells more than invitations. Five
 * divisions hold products (Save the Date, Digital RSVP Card…); each product has an admin-set status and its own
 * designs in the Design Library.
 *
 * SOURCE OF TRUTH: the D1 database (tables divisions, products, library_designs), edited in /admin → Products and
 * /admin → Design Library. The lists below are only the STARTING DATA, copied into the database once.
 *
 * The invitation products (Wedding, Engagement…) point at the existing invitation categories: their designs,
 * prices and order form stay exactly as before (Catalogue & Designs, Prices).
 *
 * Rules (owner): a product is never made available automatically; "Available" needs a price and the order details it
 * asks for. Design-first ordering (owner, 2026-12-19): products the studio makes (`fulfilment: 'made'`) are custom
 * designed to match the customer's invitation design, so they need NO sample designs; Design Library samples are
 * optional, for inspiration only, and their own prices are not used. Canva template products still need a published
 * design (the design is what the customer buys). A product set to Available that stops being ready shows as Coming
 * Soon until it is ready again.
 */
import type { DesignStatus, Label } from './catalogue';

export type ProductStatus = 'coming_soon' | 'available' | 'custom' | 'hidden';
export const PRODUCT_STATUSES: ProductStatus[] = ['coming_soon', 'available', 'custom', 'hidden'];
export const productStatusText: Record<ProductStatus, string> = { coming_soon: 'Coming Soon', available: 'Available', custom: 'Custom Order', hidden: 'Hidden' };

export interface Division {
  slug: string;
  name: string;
  /** One line for menus and cards. */
  short: string;
  /** A sentence or two at the top of the division's page. */
  intro: string;
  status: 'published' | 'hidden';
  sort: number;
}

export interface ProductVariation { id: string; label: string; price: number }
/** A product's own promotion: fixed price, % off or RM off, optionally between two dates. */
export interface ProductPromo { type: 'price' | 'percent' | 'amount'; value: number; startAt?: string | null; endAt?: string | null; label?: string }
export interface Picture { image: string; thumb: string; alt?: string }

export interface Product {
  slug: string;
  division: string;
  /** Letters that start its design codes (RSVP → RSVP01). Empty for invitation products (they use the category codes). */
  code: string;
  name: string;
  /** One line on cards. */
  short: string;
  description: string;
  /** What the customer receives (files, formats). */
  receive: string;
  /** invitation = an existing invitation category (designs, prices and ordering unchanged); product = everything new. */
  kind: 'invitation' | 'product';
  /** made = the studio makes it from the customer's details; canva = an editable Canva template link is delivered. */
  fulfilment: 'made' | 'canva';
  status: ProductStatus;
  sort: number;
  /** Regular price in RM (null = not set). With variations, the variations' prices are used instead. */
  price: number | null;
  /** Show the price as "from RMx" (e.g. videos priced by length or complexity). */
  priceFrom: boolean;
  /** Small print under the price. */
  priceNote: string;
  promo: ProductPromo | null;
  /** Options at different prices, e.g. video length. */
  variations: ProductVariation[];
  /** Order details this product needs (ids of PRODUCT_FIELDS). */
  fields: string[];
  /** Products suggested with this one (slugs). Only Available ones are ever shown. */
  recommends: string[];
  labels: Label[];
  featured: boolean;
  /** Optional picture for the product card (without one, a branded placeholder is shown). */
  cover?: Picture | null;
  /** Invitation products: the existing category (and sub-category) they stand for. */
  link?: { category: string; sub?: string } | null;
}

/** Product details only the studio sees (never in the public catalogue), e.g. what to send after payment. */
export interface ProductPrivate { afterPurchase?: string }

export interface LibraryDesign {
  code: string;
  product: string;
  name: string;
  summary: string;
  description: string;
  status: DesignStatus;
  sort: number;
  cover: Picture | null;
  pages: Picture[];
  video?: { src: string; poster?: string; aspect: string } | null;
  /** Own prices: 'base' (products without variations) or a variation id → RM. Missing = the product's price. */
  price?: Record<string, number>;
  labels: Label[];
  featured: boolean;
  added: string;
}
/** Design details only the studio sees: the Canva template link of an editable template. */
export interface LibraryPrivate { canvaLink?: string }

/* ================= All-in-One packages (Phase 4) ================= */

/** Package statuses: set only by the studio; Available only when every product inside can be sold in a package (`sellableInPackage`). */
export type BundleStatus = 'coming_soon' | 'available' | 'hidden';
export const BUNDLE_STATUSES: BundleStatus[] = ['coming_soon', 'available', 'hidden'];

/**
 * One thing inside a package: a product (any of its designs), with the invitation package for invitation products
 * (image = Digital E-Card / video = Animated Video Invitation / video-image = Digital Invitation Bundle) or one of the product's options.
 */
export interface BundleItem { product: string; pkg?: string; variation?: string }

export interface Bundle {
  slug: string;
  /** Short label, e.g. "A" → "Package A". Optional. */
  code: string;
  name: string;
  short: string;
  description: string;
  status: BundleStatus;
  sort: number;
  price: number | null;
  promo: ProductPromo | null;
  items: BundleItem[];
  /** Products suggested with the package (only Available ones that aren't inside it are ever shown). */
  recommends: string[];
  labels: Label[];
  featured: boolean;
  cover?: Picture | null;
}

/** What the website gets (only when the expansion is switched on, or in the admin's preview). */
export interface ExpansionData {
  live: boolean;
  divisions: Division[];
  /** Products customers can see, with their status as shown on the website (never "hidden"). */
  products: Product[];
  designs: LibraryDesign[];
  /** Packages customers can see, with their status as shown (never "hidden"). */
  bundles?: Bundle[];
}

/* ================= order details a product can ask for ================= */

export interface ProductField { id: string; label: string; help: string }
/** The details a product can ask for when ordered (Phase 5 builds the order form from these). */
export const PRODUCT_FIELDS: ProductField[] = [
  { id: 'names', label: 'Names', help: 'Couple, host or birthday child, as they should appear' },
  { id: 'date', label: 'Event date', help: '' },
  { id: 'time', label: 'Event time', help: '' },
  { id: 'venue', label: 'Venue & address', help: '' },
  { id: 'message', label: 'Message / wording', help: 'Text to put on the design' },
  { id: 'rsvp', label: 'RSVP details', help: 'Reply-by date, contacts or form link' },
  { id: 'menu', label: 'Menu', help: 'Dishes and drinks' },
  { id: 'programme', label: 'Programme / atur cara', help: 'Times and activities' },
  { id: 'directions', label: 'Directions', help: 'Map link, landmarks, parking' },
  { id: 'tables', label: 'Table numbers or names', help: '' },
  { id: 'seating', label: 'Seating list', help: 'Guests per table' },
  { id: 'link', label: 'Link for the QR code', help: 'e.g. your guestbook form or page' },
  { id: 'photos', label: 'Photos', help: 'Uploaded with the order' },
  { id: 'music', label: 'Song / music', help: '' },
  { id: 'duration', label: 'Video length', help: '' },
  { id: 'notes', label: 'Notes & special requests', help: 'Wording, colours or anything else to add or change' },
];
export const fieldLabel = (id: string) => PRODUCT_FIELDS.find((f) => f.id === id)?.label ?? id;

/* ================= codes ================= */

/** Product code (design code prefix): 2–5 capital letters. */
export const PRODUCT_CODE = /^[A-Z]{2,5}$/;
/** Design Library code: the product's letters and 2–3 digits, e.g. RSVP01. */
export const LIBRARY_CODE = /^[A-Z]{2,5}\d{2,3}$/;

/* ================= prices ================= */

const round2 = (n: number) => Math.round(n * 100) / 100;

/** True while a product promotion is inside its dates. */
export const promoRunning = (p: ProductPromo | null | undefined, at = Date.now()) =>
  !!p && p.value > 0 && (!p.startAt || Date.parse(p.startAt) <= at) && (!p.endAt || Date.parse(p.endAt) > at);

export const afterPromo = (p: ProductPromo, before: number) =>
  Math.max(0, round2(p.type === 'price' ? Math.min(before, p.value) : p.type === 'percent' ? before * (1 - p.value / 100) : before - p.value));

export interface ProductPrice { id: string; label: string; regular: number; price: number }

/**
 * Prices of a product (one line, or one per variation), for a design when given (its own prices win), with the
 * product's promotion applied while it runs. Empty when no price is set. Invitation products have none here: their
 * prices are the invitation packages.
 */
export function productPrices(p: Product, d?: LibraryDesign | null, at = Date.now()): ProductPrice[] {
  if (p.kind === 'invitation') return [];
  const lines = p.variations.length
    ? p.variations.map((v) => ({ id: v.id, label: v.label, regular: d?.price?.[v.id] ?? v.price }))
    : p.price != null || d?.price?.base != null ? [{ id: 'base', label: p.name, regular: (d?.price?.base ?? p.price) as number }] : [];
  const promo = promoRunning(p.promo, at) ? p.promo! : null;
  return lines.map((l) => ({ ...l, price: promo ? afterPromo(promo, l.regular) : l.regular }));
}

/**
 * True when a design's own prices apply: only Canva templates, where the customer buys that design. Made products are
 * custom designed to match the invitation, so their samples are inspiration only and the product's price is used.
 */
export const designPricesApply = (p: Pick<Product, 'fulfilment'>) => p.fulfilment === 'canva';
/** True when customers choose one of the product's designs when ordering (Canva templates only). */
export const picksDesign = designPricesApply;

/** Lowest price a customer can pay for the product now (any design, any variation), or null. */
export function productFrom(p: Product, designs: LibraryDesign[] = [], at = Date.now()): ProductPrice | null {
  const own = designPricesApply(p) ? designs.filter((d) => d.product === p.slug).flatMap((d) => productPrices(p, d, at)) : [];
  const all = [...productPrices(p, null, at), ...own];
  return all.length ? all.reduce((a, b) => (b.price < a.price ? b : a)) : null;
}

/* ================= readiness ================= */

/**
 * What a product still needs before customers can buy it ([] = ready). `published` = its published designs in the
 * Design Library (only Canva templates need one); for invitation products, `invitationDesigns` = published designs in
 * its category. Sample designs are never needed for products the studio makes (owner, 2026-12-19).
 */
export function productProblems(p: Product, published: number, invitationDesigns = 0): string[] {
  if (p.kind === 'invitation') return invitationDesigns > 0 ? [] : ['No published invitation designs in this category yet.'];
  const out: string[] = [];
  if (!productPrices(p).length) out.push('Set a price.');
  if (p.fulfilment === 'canva' && published < 1) out.push('Publish at least one design (with its Canva link) in the Design Library.');
  if (p.fulfilment === 'made' && !p.fields.length) out.push('Choose the details customers fill in when they order.');
  return out;
}

/**
 * True when a product can be sold inside an All-in-One package (owner, 2026-12-19, decision D1): when it is Available,
 * or when it is made by the studio and has a price and its order details, even while it is still Coming Soon on its
 * own (then it is sold inside packages only). Never when Hidden. `p.status` must be the shown status.
 */
export const sellableInPackage = (p: Product) =>
  p.status === 'available' || (p.kind === 'product' && p.fulfilment === 'made' && p.status !== 'hidden' && productProblems(p, 0).length === 0);

/** The status customers see: Available only while the product is really ready, else Coming Soon. */
export const shownStatus = (p: Product, problems: string[]): ProductStatus =>
  p.status === 'available' && problems.length ? 'coming_soon' : p.status;

/* ================= starting data ================= */

export const seedDivisions = (): Division[] => [
  { slug: 'invitations', name: 'Digital Invitations', short: 'Digital E-Cards and Animated Video Invitations for every celebration', intro: 'Personalised digital invitations: a Digital E-Card, an Animated Video Invitation or the Digital Invitation Bundle.', status: 'published', sort: 10 },
  { slug: 'stationery', name: 'Digital Stationery', short: 'Save the date, RSVP, thank you cards and more', intro: 'Matching digital stationery for before, during and after your event.', status: 'published', sort: 20 },
  { slug: 'event-essentials', name: 'Wedding & Event Essentials', short: 'Welcome screens, seating charts, signage', intro: 'Screens, signs and cards that guide your guests on the day.', status: 'published', sort: 30 },
  { slug: 'templates', name: 'Editable Digital Templates', short: 'Canva templates you edit yourself', intro: 'Editable templates you personalise in Canva, at your own pace.', status: 'published', sort: 40 },
  { slug: 'video', name: 'Video & Animation', short: 'Countdowns, slideshows and animated posters', intro: 'Short videos and animations made for your celebration.', status: 'published', sort: 50 },
];

type Seed = Partial<Product> & Pick<Product, 'slug' | 'division' | 'name' | 'short'>;
const base = (s: Seed, sort: number): Product => ({
  code: '', description: '', receive: '', kind: 'product', fulfilment: 'made', status: 'coming_soon', price: null, priceFrom: false, priceNote: '',
  promo: null, variations: [], fields: [], recommends: [], labels: [], featured: false, cover: null, link: null, ...s, sort,
});

const INVITATION_RECEIVE = 'A personalised invitation as a Digital E-Card, an Animated Video Invitation, or both (Digital Invitation Bundle).';
const VIDEO_NOTE = 'Starting price. Longer or more detailed videos are quoted before you pay.';
const CANVA_RECEIVE = 'A Canva template link with step-by-step instructions, shown on Track Order once your payment is confirmed. You edit it yourself in Canva (a Canva account is needed).';

export function seedProducts(): Product[] {
  const list: Seed[] = [
    // Digital Invitations: the existing categories, unchanged.
    { slug: 'wedding-invitation', division: 'invitations', name: 'Wedding Invitation', short: 'Digital E-Card, Animated Video Invitation or Digital Invitation Bundle', receive: INVITATION_RECEIVE, kind: 'invitation', status: 'available', link: { category: 'wedding' }, recommends: ['save-the-date', 'rsvp-card', 'welcome-screen', 'wedding-menu', 'qr-guestbook'] },
    { slug: 'engagement-invitation', division: 'invitations', name: 'Engagement Invitation', short: 'Invitations for your tunang', receive: INVITATION_RECEIVE, kind: 'invitation', status: 'available', link: { category: 'engagement' }, recommends: ['save-the-date', 'thank-you-card', 'welcome-screen'] },
    { slug: 'birthday-invitation', division: 'invitations', name: 'Birthday Invitation', short: 'Fun, sweet birthday invitations', receive: INVITATION_RECEIVE, kind: 'invitation', status: 'available', link: { category: 'birthday' }, recommends: ['animated-poster', 'photo-slideshow', 'thank-you-card'] },
    { slug: 'aqiqah-invitation', division: 'invitations', name: 'Aqiqah Invitation', short: 'Aqiqah and cukur jambul invitations', receive: INVITATION_RECEIVE, kind: 'invitation', status: 'available', link: { category: 'baby-family', sub: 'aqiqah' }, recommends: ['welcome-screen', 'thank-you-card', 'programme-card'] },
    { slug: 'baby-shower-invitation', division: 'invitations', name: 'Baby Shower Invitation', short: 'Soft, sweet baby shower invitations', receive: INVITATION_RECEIVE, kind: 'invitation', status: 'available', link: { category: 'baby-family', sub: 'baby-shower' } },
    { slug: 'gender-reveal-invitation', division: 'invitations', name: 'Gender Reveal Invitation', short: 'Boy or girl? Invite them to find out', receive: INVITATION_RECEIVE, kind: 'invitation', status: 'available', link: { category: 'baby-family', sub: 'gender-reveal' } },
    { slug: 'other-invitation', division: 'invitations', name: 'Other Event Invitations', short: 'Housewarming, graduation, kenduri and more', description: 'Any other celebration: tell us about it and we design it for you.', receive: INVITATION_RECEIVE, kind: 'invitation', status: 'custom' },

    // Digital Stationery
    { slug: 'save-the-date', division: 'stationery', code: 'STD', name: 'Save the Date', short: 'Let guests mark the date early', price: 10, receive: 'A personalised save-the-date card as an image file, ready to share with your guests.', fields: ['names', 'date', 'message'] },
    { slug: 'rsvp-card', division: 'stationery', code: 'RSVP', name: 'Digital RSVP Card', short: 'A card that asks guests to reply', price: 15, receive: 'A personalised RSVP card as an image file with your reply-by date and contacts or form link.', fields: ['names', 'date', 'rsvp'] },
    { slug: 'thank-you-card', division: 'stationery', code: 'TY', name: 'Digital Thank You Card', short: 'Thank your guests after the day', price: 10, receive: 'A personalised thank-you card as an image file.', fields: ['names', 'message'] },
    { slug: 'wedding-menu', division: 'stationery', code: 'MENU', name: 'Digital Wedding Menu', short: 'Your menu in your event’s style', price: 15, receive: 'A digital menu card as an image file, for screens or printing.', fields: ['names', 'date', 'menu'] },
    { slug: 'programme-card', division: 'stationery', code: 'PROG', name: 'Digital Programme Card', short: 'Atur cara for your guests', price: 15, receive: 'A programme (atur cara) card as an image file.', fields: ['names', 'date', 'programme'] },
    { slug: 'direction-card', division: 'stationery', code: 'DIR', name: 'Digital Direction Card', short: 'Help guests find the venue', price: 10, receive: 'A direction card as an image file with the venue, map link and landmarks.', fields: ['venue', 'directions'] },

    // Wedding & Event Essentials
    { slug: 'welcome-screen', division: 'event-essentials', code: 'WEL', name: 'Digital Welcome Screen', short: 'A welcome sign for the TV or projector', price: 25, receive: 'A landscape (16:9) welcome screen image for a TV or projector at your venue.', fields: ['names', 'date', 'message'] },
    { slug: 'seating-chart', division: 'event-essentials', code: 'SEAT', name: 'Digital Seating Chart', short: 'Guests find their table at a glance', price: 25, receive: 'A seating chart image with your guests’ names by table, for a screen or printing.', fields: ['names', 'seating'] },
    { slug: 'qr-guestbook', division: 'event-essentials', code: 'QRG', name: 'QR Guestbook Design', short: 'A QR code design for your guestbook link', price: 20, description: 'A matching QR code design that opens your own guestbook form or page. This is the QR code design only: it does not include a guestbook system for collecting messages.', receive: 'A QR code design as an image file, linked to the guestbook link you give us.', fields: ['names', 'link'] },
    { slug: 'table-numbers', division: 'event-essentials', code: 'TBL', name: 'Digital Table Numbers', short: 'Matching table numbers', price: 15, receive: 'A set of matching table number cards as image files.', fields: ['tables'] },
    { slug: 'wedding-signage', division: 'event-essentials', code: 'SIGN', name: 'Digital Wedding Signage', short: 'Welcome, photo corner and gift signs', price: 20, receive: 'Matching signs for your event (e.g. photo corner, gifts) as image files.', fields: ['names', 'message'] },

    // Editable Digital Templates (Canva)
    { slug: 'wedding-templates', division: 'templates', code: 'TWED', name: 'Editable Wedding Invitation Templates', short: 'Edit your wedding invitation in Canva', price: 25, fulfilment: 'canva', receive: CANVA_RECEIVE },
    { slug: 'birthday-templates', division: 'templates', code: 'TBD', name: 'Birthday Invitation Templates', short: 'Edit your birthday invitation in Canva', price: 15, fulfilment: 'canva', receive: CANVA_RECEIVE },
    { slug: 'baby-shower-templates', division: 'templates', code: 'TBS', name: 'Baby Shower Templates', short: 'Edit your baby shower invitation in Canva', price: 15, fulfilment: 'canva', receive: CANVA_RECEIVE },
    { slug: 'poster-templates', division: 'templates', code: 'TPOS', name: 'Event Poster Templates', short: 'Edit an event poster in Canva', price: 20, fulfilment: 'canva', receive: CANVA_RECEIVE },
    { slug: 'social-templates', division: 'templates', code: 'TSOC', name: 'Social Media Event Templates', short: 'Posts and stories for your event, in Canva', price: 25, fulfilment: 'canva', receive: CANVA_RECEIVE },

    // Video & Animation
    { slug: 'countdown-video', division: 'video', code: 'CDV', name: 'Wedding Countdown Video', short: 'Count down to the big day', price: 20, priceFrom: true, priceNote: VIDEO_NOTE, receive: 'A short vertical countdown video (MP4) for stories and status.', fields: ['names', 'date', 'music'] },
    { slug: 'photo-slideshow', division: 'video', code: 'SLD', name: 'Photo Slideshow', short: 'Your photos set to music', price: 35, priceFrom: true, priceNote: VIDEO_NOTE, receive: 'A photo slideshow video (MP4) made from your photos, set to music.', fields: ['photos', 'music', 'duration'] },
    { slug: 'animated-poster', division: 'video', code: 'APOS', name: 'Animated Event Poster', short: 'A poster that moves', price: 25, priceFrom: true, priceNote: VIDEO_NOTE, receive: 'An animated poster video (MP4) for your event.', fields: ['names', 'date', 'time', 'venue', 'message'] },
    { slug: 'highlight-video', division: 'video', code: 'HLV', name: 'Event Highlight Video', short: 'The best moments of your day', price: 50, priceFrom: true, priceNote: VIDEO_NOTE, receive: 'A highlight video (MP4) edited from your event photos and clips.', fields: ['photos', 'music', 'duration', 'notes'] },
    { slug: 'event-animation', division: 'video', code: 'ANIM', name: 'Digital Event Animation', short: 'An animated intro or name reveal', price: 30, priceFrom: true, priceNote: VIDEO_NOTE, receive: 'A short custom animation (MP4) for your event.', fields: ['names', 'date', 'message', 'notes'] },
  ];
  // Display order within each division follows the list.
  const n = new Map<string, number>();
  return list.map((s) => { const i = (n.get(s.division) ?? 0) + 10; n.set(s.division, i); return base(s, i); });
}

/** After-purchase instructions for Canva templates (private until the payment is confirmed). */
export const CANVA_AFTER_PURCHASE = 'Open the Canva link below while signed in to Canva, tap “Use template”, then change the text, photos and colours. Your copy is saved in your own Canva account. Download it as PNG, PDF or MP4 when you are done.';

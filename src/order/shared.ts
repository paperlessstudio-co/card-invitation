/**
 * Order system rules shared by the order form (browser) and the Cloudflare Worker (server).
 * Prices come from src/data/catalogue.ts, the same functions the catalogue uses, so checkout can never
 * show a different price than the design cards. The server recalculates every total with these functions.
 */
import { addons, byCode, colourOptions, customPricing, deal, designPackages, expansion, fittingAddons, addonPrice, packages, type Design } from '../data/catalogue';
import { bundleLabel, bundlePrice } from '../data/packages';
import { PRODUCT_FIELDS, picksDesign, productPrices, sellableInPackage, type Bundle, type BundleItem, type LibraryDesign, type Product, type ProductPrice } from '../data/products';
import { invitationDesigns } from '../data/shop';

export const EVENT_TYPES = ['Tunang / Engagement', 'Kahwin / Wedding', 'Aqiqah', 'Cukur Jambul', 'Birthday', 'Baby Shower', 'Gender Reveal', 'Other Events'] as const;
/** Events that ask for the bride's and groom's names. */
export const isCoupleEvent = (t: string) => t === EVENT_TYPES[0] || t === EVENT_TYPES[1];

export const PAYMENT = {
  notRequired: 'Not Required Yet',
  awaiting: 'Awaiting Payment',
  pending: 'Pending Verification',
  confirmed: 'Payment Confirmed',
  issue: 'Payment Issue',
  partial: 'Partially Paid',
  refunded: 'Refunded',
} as const;
export const PAYMENT_STATUSES = Object.values(PAYMENT);

/** Production stage of each product in an order (order_items.stage), set by the studio. */
export const ITEM_STAGES = ['To do', 'In progress', 'Draft sent', 'Revision', 'Approved', 'Delivered'] as const;

/**
 * Order progress, set by the admin by hand (the first three are for custom requests only). 'Awaiting Payment' is a
 * catalogue order submitted without a receipt (the customer pays and uploads it later on Track Order).
 */
export const PROGRESS = ['Quotation Pending', 'Quotation Sent', 'Quotation Approved', 'New Order', 'Awaiting Payment', 'Awaiting Payment Verification', 'Payment Confirmed',
  'In Design', 'Draft Sent', 'Awaiting Customer Approval', 'Revision', 'Completed', 'Delivered', 'Cancelled'] as const;
export type Progress = (typeof PROGRESS)[number];

/** What the customer sees on Track Order for each progress status. */
export const CUSTOMER_STAGE: Record<Progress, string> = {
  'Quotation Pending': 'Request Received',
  'Quotation Sent': 'Quotation Ready',
  'Quotation Approved': 'Awaiting Payment',
  'New Order': 'Order Received',
  'Awaiting Payment': 'Awaiting Payment',
  'Awaiting Payment Verification': 'Payment Verification',
  'Payment Confirmed': 'Payment Confirmed',
  'In Design': 'In Design',
  'Draft Sent': 'Draft Sent',
  'Awaiting Customer Approval': 'Awaiting Approval',
  Revision: 'Revision',
  Completed: 'Completed',
  Delivered: 'Delivered',
  Cancelled: 'Cancelled',
};
/** The customer's timeline, in order. Revision is shown only while an order is in revision. */
export const customerSteps = (type: OrderType, current: string) => [
  ...(type === 'custom' ? ['Request Received', 'Quotation Ready', 'Awaiting Payment'] : ['Order Received', ...(current === 'Awaiting Payment' ? ['Awaiting Payment'] : [])]),
  'Payment Verification', 'Payment Confirmed', 'In Design', 'Draft Sent', 'Awaiting Approval',
  ...(current === 'Revision' ? ['Revision'] : []), 'Completed', 'Delivered',
];

/** Custom design request stages (the studio sets them; quotation steps also set them automatically). */
export const REQUEST_STATUSES = ['New Request', 'Under Review', 'Quotation Prepared', 'Quotation Sent', 'Awaiting Confirmation', 'Approved', 'Rejected', 'Converted to Order'] as const;

/** Included minor revisions per order (studio policy: draft first, approval, 2 minor revisions, final delivery). */
export const INCLUDED_REVISIONS = 2;
/** Days the customer has to check a draft and reply; no reply = approved (owner, 2026-12-23; was 24 hours). */
export const DRAFT_REPLY_DAYS = 3;
/** First draft: at most this many working days (Mon–Fri) after the payment is confirmed; Express = 24 hours. */
export const DRAFT_WORKING_DAYS = 2;
/** The day n working days (Mon–Fri) after a day (YYYY-MM-DD). Public holidays are not known here. */
export const workingDaysAfter = (day: string, n: number) => {
  const d = new Date(day + 'T00:00:00Z');
  while (n > 0) { d.setUTCDate(d.getUTCDate() + 1); if (d.getUTCDay() % 6) n--; }
  return d.toISOString().slice(0, 10);
};

export const LIMITS = {
  fileBytes: 10 * 1024 * 1024,
  references: 6,
  receiptTypes: ['image/jpeg', 'image/png', 'application/pdf'],
  referenceTypes: ['image/jpeg', 'image/png', 'image/webp'],
} as const;

export type OrderType = 'catalogue' | 'custom';
export interface OrderInput {
  type: OrderType;
  you: { name: string; phone: string; email: string; threads: string };
  design: { code: string; colour: string };
  pkg: string;
  addons: string[];
  custom: { desc: string; theme: string; palette: string };
  ev: { type: string; bride: string; groom: string; main: string; bp: string; gp: string; date: string; time: string; venue: string; wording: string; colours: string; music: string; need: string };
  /** Upload ids of reference pictures. */
  refs: string[];
  /* ---- the cart (expansion Phase 5; only while the new products are on the website) ---- */
  /**
   * false = no invitation (ignored with a package: the package decides). Design-first ordering (owner, 2026-12-19):
   * `design` is then the style reference the products are made to match (empty only for Canva templates).
   */
  invite: boolean;
  /** All-in-One package slug, or ''. With a package its invitation (if any) is `design` and its part is fixed. */
  bundle: string;
  /** The option (and, for Canva templates, the design) of each item of the package, by position (the invitation item's entry is unused). */
  picks: ItemPick[];
  /** Extra products, one line each. */
  items: CartItem[];
  /** Answers to the products' questions (PRODUCT_FIELDS ids). */
  details: Record<string, string>;
}
export interface ItemPick { design: string; option: string }
export interface CartItem { product: string; design: string; option: string }

export const emptyOrder = (): OrderInput => ({
  type: 'catalogue',
  you: { name: '', phone: '', email: '', threads: '' },
  design: { code: '', colour: '' },
  pkg: 'video-image',
  addons: [],
  custom: { desc: '', theme: '', palette: '' },
  ev: { type: '', bride: '', groom: '', main: '', bp: '', gp: '', date: '', time: '', venue: '', wording: '', colours: '', music: '', need: '' },
  refs: [],
  invite: true,
  bundle: '',
  picks: [],
  items: [],
  details: {},
});

/** Longest text accepted per field (the server cuts anything longer). */
const MAX: Record<string, number> = { name: 120, phone: 24, email: 160, threads: 60, desc: 3000, wording: 3000, venue: 600, bride: 160, groom: 160, main: 160, bp: 300, gp: 300 };
const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Cleans untrusted input into a well-formed OrderInput (unknown keys dropped, strings trimmed and capped). */
export function cleanOrder(raw: unknown): OrderInput {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>;
  const o = emptyOrder();
  o.type = r.type === 'custom' ? 'custom' : 'catalogue';
  for (const k of Object.keys(o.you) as (keyof OrderInput['you'])[]) o.you[k] = str(r.you?.[k], MAX[k]);
  o.you.threads = normaliseThreads(o.you.threads);
  o.design = { code: str(r.design?.code, 10).toUpperCase(), colour: str(r.design?.colour, 120) };
  o.pkg = packages.some((p) => p.id === r.pkg) ? r.pkg : '';
  o.addons = Array.isArray(r.addons) ? addons.filter((a) => r.addons.includes(a.id)).map((a) => a.id) : [];
  for (const k of Object.keys(o.custom) as (keyof OrderInput['custom'])[]) o.custom[k] = str(r.custom?.[k], MAX[k]);
  for (const k of Object.keys(o.ev) as (keyof OrderInput['ev'])[]) o.ev[k] = str(r.ev?.[k], MAX[k] ?? 200);
  o.refs = Array.isArray(r.refs) ? r.refs.filter((x: unknown) => typeof x === 'string' && /^[A-Za-z0-9_-]{16,40}$/.test(x)).slice(0, LIMITS.references) : [];
  // The cart.
  o.invite = r.invite !== false;
  o.bundle = typeof r.bundle === 'string' && /^[a-z0-9-]{1,80}$/.test(r.bundle) ? r.bundle : '';
  const pickOf = (x: any): ItemPick => ({ design: str(x?.design, 10).toUpperCase(), option: str(x?.option, 60) });
  o.picks = Array.isArray(r.picks) ? r.picks.slice(0, 20).map(pickOf) : [];
  o.items = Array.isArray(r.items) ? r.items.slice(0, MAX_ITEMS).map((x: any) => ({ product: /^[a-z0-9-]{1,80}$/.test(x?.product) ? x.product : '', ...pickOf(x) })).filter((x: CartItem) => x.product) : [];
  for (const f of PRODUCT_FIELDS) { const v = str(r.details?.[f.id], 2000); if (v) o.details[f.id] = v; }
  if (o.type === 'custom') { o.design = { code: '', colour: '' }; o.invite = true; o.bundle = ''; o.picks = []; o.items = []; o.details = {}; }
  if (!o.bundle) o.picks = [];
  // Without an invitation the design stays as the style reference (design-first ordering), when it is a real design.
  if (!hasInvite(o)) { if (o.type !== 'catalogue' || !byCode(o.design.code)) o.design = { code: '', colour: '' }; o.addons = []; o.pkg = PRODUCTS_ONLY; }
  else if (o.bundle) o.pkg = bundleInvite(orderBundle(o))?.pkg ?? o.pkg;
  return o;
}

/* ---------------- the cart (expansion Phase 5) ---------------- */

/** Most extra products in one order. */
export const MAX_ITEMS = 10;
/** `package` value of an order with products only (no invitation). */
export const PRODUCTS_ONLY = 'products';
/** Product questions that an invitation's own details already answer (not asked twice). */
const ANSWERED_BY_INVITATION = new Set(['names', 'date', 'time', 'venue', 'music']);
/** Product questions customers may leave empty. */
const OPTIONAL_FIELDS = new Set(['notes', 'music', 'photos', 'duration']);

const shopProducts = (): Product[] => expansion?.products ?? [];
export const cartProduct = (slug: string) => shopProducts().find((p) => p.slug === slug);
/** A published Design Library design of a product that can be ordered. */
export const cartDesign = (product: string, code: string): LibraryDesign | undefined => expansion?.designs.find((d) => d.product === product && d.code === code);
export const cartDesigns = (product: string) => (expansion?.designs ?? []).filter((d) => d.product === product);
export const orderBundle = (o: Pick<OrderInput, 'bundle'>): Bundle | undefined => (o.bundle ? expansion?.bundles?.find((b) => b.slug === o.bundle) : undefined);
/** The invitation inside a package (none for a package of products only). */
export const bundleInvite = (b?: Bundle): BundleItem | undefined => b?.items.find((i) => cartProduct(i.product)?.kind === 'invitation');
/** True when the order includes an invitation (custom requests always do). */
export const hasInvite = (o: Pick<OrderInput, 'type' | 'bundle' | 'invite'>) => o.type === 'custom' || (o.bundle ? !!bundleInvite(orderBundle(o)) : o.invite);
/** True when the order has anything from the new products (a package or extra products). */
export const isCart = (o: Pick<OrderInput, 'bundle' | 'items'>) => !!o.bundle || o.items.length > 0;

/**
 * One product line of the order, with what it costs now (null price when it can't be ordered as chosen).
 * Design-first ordering (owner, 2026-12-19): products the studio makes are custom designed to match the order's
 * invitation design, so they have no design of their own (`design` undefined) and use the product's price. Only
 * Canva templates need a design picked. Inside a package a made product may still be Coming Soon on its own (D1).
 */
export interface CartLine { pos: number; inBundle: boolean; product: Product | undefined; design: LibraryDesign | undefined; price: ProductPrice | undefined; ok: boolean }
const lineOf = (pos: number, inBundle: boolean, productSlug: string, pick: ItemPick, fixedOption?: string): CartLine => {
  const product = cartProduct(productSlug);
  const picks = !!product && picksDesign(product);
  const design = product && picks ? cartDesign(product.slug, pick.design) : undefined;
  const prices = product ? productPrices(product, design) : [];
  const option = fixedOption || pick.option;
  const price = product?.variations.length ? prices.find((l) => l.id === option) : prices[0];
  const sellable = !!product && (inBundle ? sellableInPackage(product) : product.status === 'available');
  const ok = !!product && product.kind === 'product' && sellable && (!picks || !!design) && !!price;
  return { pos, inBundle, product, design, price, ok };
};
/** The products of the package (not its invitation), each with the design the customer picked. */
export function bundleLines(o: OrderInput): CartLine[] {
  const b = orderBundle(o);
  if (!b) return [];
  return b.items.map((it, i) => ({ it, i })).filter(({ it }) => cartProduct(it.product)?.kind !== 'invitation')
    .map(({ it, i }) => lineOf(i, true, it.product, o.picks[i] ?? { design: '', option: '' }, it.variation));
}
export const itemLines = (o: OrderInput): CartLine[] => o.items.map((it, i) => lineOf(i, false, it.product, it));

/** True when the order has products the studio makes (custom designed to match the invitation design). */
export const hasMadeProducts = (o: OrderInput) => [...bundleLines(o), ...itemLines(o)].some((l) => l.product?.fulfilment === 'made');

/**
 * The questions the chosen products ask (made by the studio; Canva templates ask none). Orders with made products
 * always offer the optional "notes" box (customisation requests for the stationery, owner 2026-12-19).
 */
export function neededFields(o: OrderInput): string[] {
  const ids = new Set<string>();
  for (const l of [...bundleLines(o), ...itemLines(o)]) if (l.product?.fulfilment === 'made') for (const f of l.product.fields) ids.add(f);
  if (hasMadeProducts(o)) ids.add('notes');
  if (hasInvite(o)) for (const f of ANSWERED_BY_INVITATION) ids.delete(f);
  return PRODUCT_FIELDS.map((f) => f.id).filter((id) => ids.has(id));
}
/** True when the studio makes something for this order (so it needs a "needed by" date). */
export const needsWork = (o: OrderInput) => hasInvite(o) || [...bundleLines(o), ...itemLines(o)].some((l) => l.product?.fulfilment !== 'canva');
export const isOptionalField = (id: string) => OPTIONAL_FIELDS.has(id);

/**
 * Threads username → "@name". Also accepts a pasted profile link (threads.net/@name or threads.com/@name).
 * Returns the text unchanged (trimmed) when it isn't a valid username, so the form can say what's wrong.
 */
export function normaliseThreads(raw: string) {
  const t = raw.trim();
  const m = /^(?:https?:\/\/)?(?:www\.)?threads\.(?:net|com)\/@?([A-Za-z0-9._]+)\/?(?:[?#].*)?$/i.exec(t) ?? /^@*([A-Za-z0-9._]+)$/.exec(t);
  return m && m[1].length <= 30 ? '@' + m[1].toLowerCase() : t;
}
export const isThreadsName = (s: string) => /^@[a-z0-9._]{1,30}$/.test(s);
export const threadsUrl = (s: string) => `https://www.threads.com/@${s.replace(/^@/, '')}`;

/** Malaysian mobile number → 01XXXXXXXX (digits only), or '' if it doesn't look like one. */
export function normalisePhone(p: string) {
  let d = p.replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  if (d.startsWith('60')) d = '0' + d.slice(2);
  return /^01\d{8,9}$/.test(d) ? d : '';
}

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));

/** The design for a catalogue order (only real catalogue designs): the invitation, or the style reference without one. */
export const orderDesign = (o: OrderInput): Design | undefined => (o.type === 'catalogue' ? byCode(o.design.code) : undefined);
/**
 * True when the order needs an invitation design: for its invitation, or as the style reference of the products the
 * studio makes (design-first ordering). Orders of Canva templates only don't.
 */
export const needsDesign = (o: OrderInput) => o.type === 'catalogue' && (hasInvite(o) || !!o.bundle || !!o.design.code || hasMadeProducts(o));

/** Parts of the order form, in order (the form shows only the ones an order needs). */
export type OrderPart = 'you' | 'design' | 'package' | 'extras' | 'details';

/**
 * Field errors for one part of the form, or for every part when `part` is omitted. `today` is YYYY-MM-DD.
 * Messages are written for customers.
 */
export function validateOrder(o: OrderInput, today: string, part?: OrderPart): Record<string, string> {
  const e: Record<string, string> = {};
  const all = part === undefined;
  const invite = hasInvite(o);
  if (all || part === 'you') {
    if (o.you.name.length < 2) e['you.name'] = 'Please enter your full name.';
    if (!normalisePhone(o.you.phone)) e['you.phone'] = 'Please enter a Malaysian mobile number, e.g. 012-345 6789.';
    if (o.you.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.you.email)) e['you.email'] = 'This email address doesn’t look right.';
    if (!o.you.threads) e['you.threads'] = 'Please enter your Threads username, so we can reach you if there’s a problem with your order.';
    else if (!isThreadsName(normaliseThreads(o.you.threads))) e['you.threads'] = 'Please enter your Threads username, e.g. @yourname (letters, numbers, . and _ only).';
  }
  if (all || part === 'design') {
    if (o.type === 'catalogue') {
      const b = orderBundle(o);
      if (o.bundle && (!b || b.status !== 'available')) e.bundle = 'This package can’t be ordered right now. Please choose another or remove it.';
      else if (needsDesign(o)) {
        const d = orderDesign(o);
        const inv = invite ? bundleInvite(b) : undefined;
        const invProduct = inv ? cartProduct(inv.product) : undefined;
        if (!d) e['design.code'] = invite ? 'Please choose a design.' : 'Please choose the invitation design your products should match.';
        else if (invProduct && (!invitationDesigns(invProduct).some((x) => x.code === d.code) || !designPackages(d).some((p) => p.id === inv!.pkg))) e['design.code'] = `Please choose one of the ${invProduct.name} designs for this package.`;
        else if (o.design.colour && !colourOptions(d).some((c) => c.name === o.design.colour)) e['design.colour'] = 'Please choose one of the colour themes shown.';
      }
    } else if (o.custom.desc.length < 10) e['custom.desc'] = 'Please describe your idea in a sentence or two.';
  }
  if (all || part === 'package') {
    if (invite && !o.bundle && !o.pkg) e.pkg = 'Please choose a package.';
    for (const l of bundleLines(o)) if (!l.ok) e[`picks.${l.pos}`] = !l.product || !sellableInPackage(l.product) ? `${l.product?.name ?? 'This product'} can’t be ordered right now.` : !l.price ? `Please choose an option for ${l.product.name}.` : `Please choose a design for ${l.product.name}.`;
  }
  if (o.type === 'catalogue' && (all || part === 'extras')) {
    const seen = new Set<string>();
    // Never charged twice: a product already inside the package can't be added again as an extra.
    const inPackage = new Set(orderBundle(o)?.items.map((i) => i.product) ?? []);
    for (const l of itemLines(o)) {
      const it = o.items[l.pos];
      const key = l.product && !picksDesign(l.product) ? `${it.product}|${it.option}` : `${it.product}|${it.design}|${it.option}`;
      if (!l.product || l.product.kind !== 'product' || l.product.status !== 'available') e[`items.${l.pos}`] = `${l.product?.name ?? 'This product'} can’t be ordered right now. Please remove it.`;
      else if (inPackage.has(l.product.slug)) e[`items.${l.pos}`] = `${l.product.name} is already in your package. Please remove it here.`;
      else if (picksDesign(l.product) && !l.design) e[`items.${l.pos}`] = `Please choose a design for ${l.product.name}.`;
      else if (!l.price) e[`items.${l.pos}`] = `Please choose an option for ${l.product.name}.`;
      else if (seen.has(key)) e[`items.${l.pos}`] = `${l.product.name} is in your order twice.`;
      seen.add(key);
    }
    if (!invite && !o.bundle && !o.items.length) e.items = 'Please add at least one product, or choose an invitation.';
  }
  if (all || part === 'details') {
    const v = o.ev;
    if (invite) {
      if (!(EVENT_TYPES as readonly string[]).includes(v.type)) e['ev.type'] = 'Please choose the event type.';
      else if (isCoupleEvent(v.type)) {
        if (v.bride.length < 2) e['ev.bride'] = 'Please enter the bride’s full name.';
        if (v.groom.length < 2) e['ev.groom'] = 'Please enter the groom’s full name.';
      } else if (v.main.length < 2) e['ev.main'] = v.type === 'Other Events' ? 'Please enter the event name.' : 'Please enter the full name.';
      if (!isDate(v.date)) e['ev.date'] = 'Please pick the event date.';
      else if (v.date < today) e['ev.date'] = 'The event date can’t be in the past.';
      if (!v.time) e['ev.time'] = 'Please enter the event time.';
      if (v.venue.length < 6) e['ev.venue'] = 'Please enter the venue and full address.';
    }
    if (o.type === 'catalogue') for (const id of neededFields(o)) {
      const val = (o.details[id] ?? '').trim();
      if (id === 'date') { if (!isDate(val)) e['details.date'] = 'Please pick the event date.'; else if (val < today) e['details.date'] = 'The event date can’t be in the past.'; }
      else if (!OPTIONAL_FIELDS.has(id) && val.length < 2) e[`details.${id}`] = 'Please fill this in.';
    }
    if (needsWork(o)) {
      const eventDate = invite ? v.date : o.details.date ?? '';
      if (!isDate(v.need)) e['ev.need'] = invite ? 'Please tell us when you need your invitation.' : 'Please tell us when you need your order.';
      else if (v.need < today) e['ev.need'] = 'This date has already passed.';
      else if (isDate(eventDate) && v.need > eventDate) e['ev.need'] = 'This should be on or before your event date.';
    }
  }
  return e;
}

export interface PriceLine { label: string; amount: number }
export interface Priced {
  lines: PriceLine[];
  /** What the customer pays (promotions included). */
  total: number;
  estimate: boolean;
  /** The same order at normal prices, and the difference (kept separately in the order record). */
  original: number;
  discount: number;
  /** Promotions used: id, name and how much each saved. */
  promotions: { id: string; name: string; saved: number }[];
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Price of an order from the catalogue's own price functions. Catalogue orders get an exact total; custom
 * requests get the starting price ("estimate"), and the real price is set later by the admin's quotation.
 * The server runs this with the live catalogue and running promotions, so a customer can never use a promotion
 * that has ended or a price the studio did not set.
 */
export function priceOrder(o: OrderInput): Priced | null {
  if (o.type === 'custom') {
    const pkg = packages.find((p) => p.id === o.pkg);
    if (!pkg) return null;
    const base = customPricing.packages[pkg.id];
    if (base == null) return null;
    const chosen = fittingAddons(pkg.id, o.addons);
    const lines = [{ label: `Custom ${pkg.label} (starting price)`, amount: base },
      ...chosen.map((id) => { const a = addons.find((x) => x.id === id)!; return { label: `${a.label} add-on`, amount: a.price }; })];
    const total = r2(lines.reduce((s, l) => s + l.amount, 0));
    return { lines, total, estimate: true, original: total, discount: 0, promotions: [] };
  }
  const lines: PriceLine[] = [];
  const promotions: Priced['promotions'] = [];
  let original = 0;
  const addAddons = (d: Design, pkgId: string) => {
    for (const id of fittingAddons(pkgId, o.addons, d)) {
      const p = addonPrice(d, id);
      if (p === null) return false;
      original += p;
      lines.push({ label: `${addons.find((a) => a.id === id)!.label} add-on`, amount: p });
    }
    return true;
  };

  if (o.bundle) {
    // An All-in-One package: one price for everything inside it (the same for every design).
    const b = orderBundle(o);
    const bp = b && b.status === 'available' ? bundlePrice(b) : null;
    if (!b || !bp) return null;
    const inv = bundleInvite(b);
    let d: Design | undefined;
    if (inv) {
      d = orderDesign(o);
      const invProduct = cartProduct(inv.product);
      if (!d || !invProduct || !invitationDesigns(invProduct).some((x) => x.code === d!.code) || !designPackages(d).some((p) => p.id === inv.pkg)) return null;
    }
    if (bundleLines(o).some((l) => !l.ok)) return null;
    const promo = bp.price < bp.regular;
    lines.push({ label: `${bundleLabel(b)}${d ? ` · ${d.code}` : ''}${promo ? ` (${b.promo?.label || 'Promo'})` : ''}`, amount: bp.price });
    original += bp.regular;
    if (promo) promotions.push({ id: `bundle:${b.slug}`, name: b.promo?.label || 'Package promotion', saved: r2(bp.regular - bp.price) });
    if (d && inv && !addAddons(d, inv.pkg!)) return null;
  } else if (o.invite) {
    // The invitation, exactly as before the cart.
    const pkg = packages.find((p) => p.id === o.pkg);
    const d = orderDesign(o);
    if (!pkg || !d || !designPackages(d).some((p) => p.id === pkg.id)) return null;
    const x = deal(d, pkg.id);
    if (!x) return null;
    const promo = x.applied.map((p) => p.badge || p.name).join(' + ');
    lines.push({ label: `${d.code} · ${pkg.label}${x.price < x.regular ? ` (${promo})` : ''}`, amount: x.price });
    original += x.regular;
    if (!addAddons(d, pkg.id)) return null;
    // How much each promotion saved, in the order they were applied.
    let before = x.regular;
    for (const p of x.applied) {
      const after = Math.max(x.price, p.type === 'price' ? Math.min(before, p.value) : p.type === 'percent' ? before * (1 - p.value / 100) : before - p.value);
      promotions.push({ id: p.id, name: p.name, saved: r2(before - after) }); before = after;
    }
  }

  // Extra products: each at its own price today (its promotion included). A product already inside the package is
  // never charged again. Made products match the invitation design; Canva templates carry their design's code.
  const inPackage = new Set(orderBundle(o)?.items.map((i) => i.product) ?? []);
  for (const l of itemLines(o)) {
    if (!l.ok || inPackage.has(l.product!.slug)) return null;
    const p = l.product!, pr = l.price!, promo = pr.price < pr.regular;
    lines.push({ label: `${p.name}${l.design ? ` · ${l.design.code}` : ''}${p.variations.length ? ` · ${pr.label}` : ''}${promo ? ` (${p.promo?.label || 'Promo'})` : ''}`, amount: pr.price });
    original += pr.regular;
    if (promo) {
      const id = `product:${p.slug}`, saved = r2(pr.regular - pr.price), had = promotions.find((x) => x.id === id);
      if (had) had.saved = r2(had.saved + saved); else promotions.push({ id, name: `${p.name} ${p.promo?.label || 'promotion'}`, saved });
    }
  }
  if (!lines.length) return null;
  const total = r2(lines.reduce((s, l) => s + l.amount, 0));
  original = r2(original);
  return { lines, total, estimate: false, original, discount: r2(original - total), promotions };
}

/** What the order holds besides the invitation, as stored with it (names and prices at the time of ordering). */
export interface CartRecord {
  bundle: { slug: string; code: string; name: string; price: number; regular: number; items: string[] } | null;
  /** The invitation design the products are custom designed to match (design-first ordering; older orders have none). */
  style?: { code: string; name: string; colour: string; invitation: boolean } | null;
  items: { pos: number; inBundle: boolean; product: string; name: string; design: string; designName: string; option: string; optionLabel: string; price: number; regular: number; fulfilment: 'made' | 'canva' }[];
  /** What the customer chose, to check the price again before submitting (`design` since design-first ordering). */
  input: Pick<OrderInput, 'invite' | 'bundle' | 'picks' | 'items' | 'details'> & Partial<Pick<OrderInput, 'design'>>;
}
export function cartRecord(o: OrderInput): CartRecord | null {
  if (o.type !== 'catalogue' || !isCart(o)) return null;
  const b = orderBundle(o), bp = b ? bundlePrice(b) : null;
  const rec = (l: CartLine): CartRecord['items'][number] => ({
    pos: l.pos, inBundle: l.inBundle, product: l.product!.slug, name: l.product!.name, design: l.design?.code ?? '', designName: l.design?.name ?? '',
    option: l.product!.variations.length ? l.price!.id : '', optionLabel: l.product!.variations.length ? l.price!.label : '',
    price: l.inBundle ? 0 : l.price!.price, regular: l.inBundle ? 0 : l.price!.regular, fulfilment: l.product!.fulfilment,
  });
  const d = orderDesign(o);
  return {
    bundle: b && bp ? { slug: b.slug, code: b.code, name: b.name, price: bp.price, regular: bp.regular, items: b.items.map((i) => cartProduct(i.product)?.name ?? i.product) } : null,
    style: d ? { code: d.code, name: d.name, colour: o.design.colour || colourOptions(d)[0].name, invitation: hasInvite(o) } : null,
    items: [...bundleLines(o).filter((l) => l.ok).map(rec), ...itemLines(o).filter((l) => l.ok).map(rec)],
    input: { invite: o.invite, bundle: o.bundle, picks: o.picks, items: o.items, details: o.details, design: o.design },
  };
}

/** Express add-on (owner, 2026-12-17): first draft within 24 hours of the payment being confirmed. Orders keep add-on labels. */
export const isExpress = (addonLabels: string[] | string | null | undefined) => {
  let list: unknown = addonLabels;
  if (typeof list === 'string') { try { list = JSON.parse(list); } catch { list = []; } }
  return Array.isArray(list) && list.some((l) => typeof l === 'string' && /^Express\b/.test(l));
};

export const packageLabel = (id: string) => (id === PRODUCTS_ONLY ? 'Products only' : packages.find((p) => p.id === id)?.label ?? id);
export const addonLabels = (pkg: string, ids: string[], d?: Design) => fittingAddons(pkg, ids, d).map((id) => addons.find((a) => a.id === id)!.label);

/** Today's date (YYYY-MM-DD) in Malaysia, used by the server. The browser uses the customer's own date. */
export const todayInMalaysia = (now = new Date()) => new Date(now.getTime() + 8 * 3600_000).toISOString().slice(0, 10);

/** Order numbers: PS- + 6 characters without look-alikes (no 0/O, 1/I/L). */
export const REF_PATTERN = /^PS-[2-9A-HJKMNP-Z]{6}$/;

/* ---------------- studio workflow (owner, 2026-12-19) ---------------- */

/**
 * The studio's own production track for each order, separate for catalogue ("standard") orders and custom orders.
 * It is worked out from what has really happened on the order (payment, draft files, revisions, approval, final
 * files, Drive link, delivery), so it can never claim a step that didn't happen. The studio can also set it by hand;
 * a hand-set stage holds until the next real change on the order. Customers never see it: Track Order keeps showing
 * the customer-facing `progress` (CUSTOMER_STAGE).
 */
export const STANDARD_STAGES = ['Order Submitted', 'Payment Pending Verification', 'Payment Approved', 'Generating Draft', 'Draft Ready',
  'Draft Sent to Customer', 'Revision Requested', 'Revised Draft Sent', 'Customer Approved Draft', 'Final Files Generated', 'Google Drive Link Added',
  'Delivered / Completed'] as const;
export const CUSTOM_STAGES = ['Order Submitted', 'Payment Pending Verification', 'Payment Approved', 'Awaiting Customer Information', 'In Manual Production',
  'Draft Ready', 'Draft Sent to Customer', 'Revision Requested', 'Customer Approved Draft', 'Final Files Ready', 'Google Drive Link Added',
  'Delivered / Completed'] as const;
export const CANCELLED_STAGE = 'Cancelled';
export const stagesFor = (type: string): readonly string[] => (type === 'custom' ? CUSTOM_STAGES : STANDARD_STAGES);

export interface StageFacts {
  type: string; progress: string; payment_status: string; approval_status?: string | null; final_approved_at?: string | null;
  revisions_used?: number | null; delivery?: { status?: string; links?: Record<string, string> } | null;
  /** Draft / final files uploaded (or generated) for the order. */
  drafts: number; finals: number;
  /** A draft is being made from the design's production template right now. */
  generating?: boolean;
}

/** The workflow stage that follows from the order's facts. */
export function deriveStage(o: StageFacts): string {
  const custom = o.type === 'custom';
  const dl = o.delivery ?? {};
  if (o.progress === 'Cancelled') return CANCELLED_STAGE;
  if (o.progress === 'Delivered' || dl.status === 'Delivered' || dl.status === 'Files removed') return 'Delivered / Completed';
  if (o.final_approved_at || o.progress === 'Completed') {
    if (dl.links?.drive) return 'Google Drive Link Added';
    if (o.finals > 0) return custom ? 'Final Files Ready' : 'Final Files Generated';
    return 'Customer Approved Draft';
  }
  if (o.progress === 'Revision' || o.approval_status === 'Revision requested') return 'Revision Requested';
  if (o.progress === 'Awaiting Customer Approval' || o.progress === 'Draft Sent') return !custom && (o.revisions_used ?? 0) > 0 ? 'Revised Draft Sent' : 'Draft Sent to Customer';
  if (o.payment_status === PAYMENT.confirmed || o.progress === 'Payment Confirmed' || o.progress === 'In Design') {
    if (o.generating) return 'Generating Draft';
    if (o.drafts > 0) return 'Draft Ready';
    if (custom && o.progress === 'In Design') return 'In Manual Production';
    return 'Payment Approved';
  }
  if (o.payment_status === PAYMENT.pending) return 'Payment Pending Verification';
  return 'Order Submitted';
}

/** Stage shown: the hand-set one while nothing has changed since it was set (its base), else the derived one. */
export const currentStage = (derived: string, manual?: string | null, manualBase?: string | null) => (manual && manualBase === derived ? manual : derived);

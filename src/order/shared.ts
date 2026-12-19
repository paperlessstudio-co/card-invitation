/**
 * Order system rules shared by the order form (browser) and the Cloudflare Worker (server).
 * Prices come from src/data/catalogue.ts, the same functions the catalogue uses, so checkout can never
 * show a different price than the design cards. The server recalculates every total with these functions.
 */
import { addons, byCode, colourOptions, customPricing, deal, designPackages, fittingAddons, addonPrice, packages, type Design } from '../data/catalogue';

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
}

export const emptyOrder = (): OrderInput => ({
  type: 'catalogue',
  you: { name: '', phone: '', email: '', threads: '' },
  design: { code: '', colour: '' },
  pkg: 'video-image',
  addons: [],
  custom: { desc: '', theme: '', palette: '' },
  ev: { type: '', bride: '', groom: '', main: '', bp: '', gp: '', date: '', time: '', venue: '', wording: '', colours: '', music: '', need: '' },
  refs: [],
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
  if (o.type === 'custom') o.design = { code: '', colour: '' };
  return o;
}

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

/** The design for a catalogue order (only real catalogue designs). */
export const orderDesign = (o: OrderInput): Design | undefined => (o.type === 'catalogue' ? byCode(o.design.code) : undefined);

/**
 * Field errors for one step of the form (1 = you, 2 = design, 3 = package, 4 = event details), or for every step
 * when step is omitted. `today` is YYYY-MM-DD. Messages are written for customers.
 */
export function validateOrder(o: OrderInput, today: string, step?: number): Record<string, string> {
  const e: Record<string, string> = {};
  const all = step === undefined;
  if (all || step === 1) {
    if (o.you.name.length < 2) e['you.name'] = 'Please enter your full name.';
    if (!normalisePhone(o.you.phone)) e['you.phone'] = 'Please enter a Malaysian mobile number, e.g. 012-345 6789.';
    if (o.you.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.you.email)) e['you.email'] = 'This email address doesn’t look right.';
    if (!o.you.threads) e['you.threads'] = 'Please enter your Threads username, so we can message you about your order.';
    else if (!isThreadsName(normaliseThreads(o.you.threads))) e['you.threads'] = 'Please enter your Threads username, e.g. @yourname (letters, numbers, . and _ only).';
  }
  if (all || step === 2) {
    if (o.type === 'catalogue') {
      const d = orderDesign(o);
      if (!d) e['design.code'] = 'Please choose a design.';
      else if (o.design.colour && !colourOptions(d).some((c) => c.name === o.design.colour)) e['design.colour'] = 'Please choose one of the colour themes shown.';
    } else if (o.custom.desc.length < 10) e['custom.desc'] = 'Please describe your idea in a sentence or two.';
  }
  if (all || step === 3) {
    if (!o.pkg) e.pkg = 'Please choose a package.';
  }
  if (all || step === 4) {
    const v = o.ev;
    if (!(EVENT_TYPES as readonly string[]).includes(v.type)) e['ev.type'] = 'Please choose the event type.';
    else if (isCoupleEvent(v.type)) {
      if (v.bride.length < 2) e['ev.bride'] = 'Please enter the bride’s full name.';
      if (v.groom.length < 2) e['ev.groom'] = 'Please enter the groom’s full name.';
    } else if (v.main.length < 2) e['ev.main'] = v.type === 'Other Events' ? 'Please enter the event name.' : 'Please enter the full name.';
    if (!isDate(v.date)) e['ev.date'] = 'Please pick the event date.';
    else if (v.date < today) e['ev.date'] = 'The event date can’t be in the past.';
    if (!v.time) e['ev.time'] = 'Please enter the event time.';
    if (v.venue.length < 6) e['ev.venue'] = 'Please enter the venue and full address.';
    if (!isDate(v.need)) e['ev.need'] = 'Please tell us when you need your invitation.';
    else if (v.need < today) e['ev.need'] = 'This date has already passed.';
    else if (isDate(v.date) && v.need > v.date) e['ev.need'] = 'This should be on or before your event date.';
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
  const pkg = packages.find((p) => p.id === o.pkg);
  if (!pkg) return null;
  if (o.type === 'custom') {
    const base = customPricing.packages[pkg.id];
    if (base == null) return null;
    const chosen = fittingAddons(pkg.id, o.addons);
    const lines = [{ label: `Custom ${pkg.label} (starting price)`, amount: base },
      ...chosen.map((id) => { const a = addons.find((x) => x.id === id)!; return { label: `${a.label} add-on`, amount: a.price }; })];
    const total = r2(lines.reduce((s, l) => s + l.amount, 0));
    return { lines, total, estimate: true, original: total, discount: 0, promotions: [] };
  }
  const d = orderDesign(o);
  if (!d || !designPackages(d).some((p) => p.id === pkg.id)) return null;
  const x = deal(d, pkg.id);
  if (!x) return null;
  const promo = x.applied.map((p) => p.badge || p.name).join(' + ');
  const lines: PriceLine[] = [{ label: `${d.code} · ${pkg.label}${x.price < x.regular ? ` (${promo})` : ''}`, amount: x.price }];
  let extras = 0;
  for (const id of fittingAddons(pkg.id, o.addons, d)) {
    const p = addonPrice(d, id);
    if (p === null) return null;
    extras += p;
    lines.push({ label: `${addons.find((a) => a.id === id)!.label} add-on`, amount: p });
  }
  const total = r2(lines.reduce((s, l) => s + l.amount, 0));
  const original = r2(x.regular + extras);
  // How much each promotion saved, in the order they were applied.
  let before = x.regular;
  const promotions = x.applied.map((p) => {
    const after = Math.max(x.price, p.type === 'price' ? Math.min(before, p.value) : p.type === 'percent' ? before * (1 - p.value / 100) : before - p.value);
    const saved = r2(before - after); before = after;
    return { id: p.id, name: p.name, saved };
  });
  return { lines, total, estimate: false, original, discount: r2(original - total), promotions };
}

/** Express add-on (owner, 2026-12-17): first draft within 24 hours of the payment being confirmed. Orders keep add-on labels. */
export const isExpress = (addonLabels: string[] | string | null | undefined) => {
  let list: unknown = addonLabels;
  if (typeof list === 'string') { try { list = JSON.parse(list); } catch { list = []; } }
  return Array.isArray(list) && list.some((l) => typeof l === 'string' && /^Express\b/.test(l));
};

export const packageLabel = (id: string) => packages.find((p) => p.id === id)?.label ?? id;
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

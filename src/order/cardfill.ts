/**
 * Fills a production template's text straight from the order form, with rules only (no AI, no paid service).
 * Used by the server (first fill of an order's card details) and the Studio Manager (the "Fill again from the order"
 * button and the field checks). Anything the rules can't be sure about becomes a flag for the studio to check: the
 * studio always reviews the card before a draft is made, and nothing is sent to the customer automatically.
 */
import { isCoupleEvent } from './shared';

/** Card fields a template can show. The editor shows only a design's own fields, and the checks only ask for them. */
export type Field = 'names' | 'bin' | 'short' | 'monogram' | 'heading' | 'event_label' | 'child' | 'hosts' | 'parents2' | 'grandparents'
  | 'date' | 'times' | 'venue' | 'venue_short' | 'contacts' | 'omit_couple' | 'map' | 'dress' | 'rsvp_by';
/** The page size of a template in CSS pixels and the scale it is rendered at (the file is w×scale by h×scale). */
export interface Size { w: number; h: number; scale: number }
export interface TemplateInfo {
  name: string;
  products: ('card' | 'video')[];
  videoSeconds: number;
  card: Size;
  video: Size;
  /** What each product shows: the fields a draft of that product needs. */
  fields: { card: Field[]; video: Field[] };
}

/** Designs that have a production template (files in public/studio-tpl/<CODE>/: static.html, video.html). */
export const TEMPLATES: Record<string, TemplateInfo> = {
  W04: {
    name: 'Wedding Wine Songket Hibiscus', products: ['card', 'video'], videoSeconds: 41.86,
    card: { w: 1080, h: 1920, scale: 1 }, video: { w: 720, h: 1280, scale: 1.5 },
    fields: {
      card: ['monogram', 'heading', 'names', 'date', 'times', 'venue', 'contacts'],
      video: ['names', 'bin', 'short', 'monogram', 'heading', 'event_label', 'child', 'hosts', 'grandparents', 'date', 'times', 'venue', 'venue_short', 'contacts', 'omit_couple'],
    },
  },
  W05: {
    name: 'Wedding Sage Calla Arch', products: ['card', 'video'], videoSeconds: 44,
    card: { w: 540, h: 675, scale: 4 }, video: { w: 540, h: 960, scale: 2 },
    fields: {
      card: ['monogram', 'date', 'venue_short'],
      video: ['heading', 'names', 'short', 'monogram', 'child', 'hosts', 'parents2', 'date', 'venue_short'],
    },
  },
  W06: {
    name: 'Wedding Champagne Royale', products: ['card', 'video'], videoSeconds: 41.6,
    card: { w: 1080, h: 1920, scale: 1 }, video: { w: 1080, h: 1920, scale: 1 },
    fields: {
      card: ['heading', 'names', 'monogram', 'date', 'venue_short'],
      video: ['heading', 'names', 'short', 'monogram', 'event_label', 'child', 'hosts', 'parents2', 'date', 'times', 'venue_short', 'map', 'dress', 'rsvp_by', 'contacts'],
    },
  },
  E06: {
    name: 'Engagement Coquette Pink Ribbon', products: ['card', 'video'], videoSeconds: 60.4,
    card: { w: 1080, h: 1920, scale: 1 }, video: { w: 1080, h: 1920, scale: 1 },
    fields: {
      card: ['short', 'monogram', 'date', 'venue_short'],
      video: ['names', 'short', 'monogram', 'event_label', 'child', 'hosts', 'parents2', 'date', 'times', 'venue', 'venue_short'],
    },
  },
};
export const hasTemplate = (code: string | null | undefined) => !!code && code.toUpperCase() in TEMPLATES;
/** Every field the design shows, card and video together (what the editor offers). */
export const templateFields = (code: string) => new Set<Field>([...(TEMPLATES[code]?.fields.card ?? []), ...(TEMPLATES[code]?.fields.video ?? [])]);

export interface Person { name: string; bin: string }
/** The text of one card, as the templates read it. Every field can be edited by hand in the studio. */
export interface CardData {
  /** Heading on the static card, e.g. "Walimatulurus". */
  heading: string;
  /** Event line in the video, e.g. "Majlis Perkahwinan" / "Majlis Bertandang". */
  event_label: string;
  /** The hosts' child is named first. */
  first: Person;
  second: Person;
  /** "puteri" / "putera" / "cucunda dan puteri"… (invitation line: "ke majlis perkahwinan puteri kami"). */
  child: string;
  /** Short names (cover page) and monogram letters. */
  short: [string, string];
  monogram: [string, string];
  /** Hosts (usually the parents) and optional grandparents shown above them. */
  hosts: [string, string];
  /** The other side's parents, for designs that name both families (W05: "putera kepada …"). */
  parents2: [string, string];
  grandparents: [string, string];
  day: string; dd: string; month: string; yyyy: string;
  times: [string, string][];
  venue: string[];
  venue_short: string;
  contacts: [string, string][];
  /** Scenes to leave out of the video (W04: "couple" = the couple illustration). */
  omit: string[];
  /** Map link (Google Maps / Waze), shown as a QR code (W06). Empty = no QR. */
  map: string;
  /** Dress code ("Kod pakaian", W06) and the RSVP reply date (W06), both optional. */
  dress: string;
  rsvp_by: string;
}

export interface Flag { field: string; level: 'missing' | 'check'; text: string }

export const MALAY_DAYS = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
export const MALAY_MONTHS = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];

/** "SITI NUR AISHAH  binti norizan" → "Siti Nur Aishah Binti Norizan" (keeps Mc/Al-/apostrophes readable). */
export function titleCase(s: string) {
  const small = new Set(['bin', 'binti', 'bt', 'bte', 'b', 'a/l', 'a/p', 'al', 'ap', 'dan', 'van', 'de']);
  return s.trim().replace(/\s+/g, ' ').toLowerCase().split(' ').map((w, i) =>
    i > 0 && small.has(w) ? w : w.replace(/(^|[-'’(])(\p{L})/gu, (_, p, c) => p + c.toUpperCase())).join(' ');
}

const BIN_RE = /\s+(bin|binti|bt\.?|bte\.?|b\.|a\/l|a\/p|anak)\s+/i;

/** Splits "Siti Nur Aishah binti Norizan" into the name and the "binti Norizan" part; drops notes in brackets. */
export function splitName(raw: string): Person & { note: string; tag: string } {
  const note = (raw.match(/\(([^)]*)\)/g) ?? []).join(' ').trim();
  const s = titleCase(raw.replace(/\([^)]*\)/g, ' '));
  const m = BIN_RE.exec(s);
  if (!m) return { name: s, bin: '', note, tag: '' };
  let tag = m[1].toLowerCase().replace(/\.$/, '');
  if (tag === 'bt' || tag === 'bte') tag = 'binti';
  if (tag === 'b') tag = 'bin';
  return { name: s.slice(0, m.index).trim(), bin: `${tag} ${s.slice(m.index + m[0].length).trim()}`, note, tag };
}

/** The name people use: the first given name, skipping "Muhammad/Nur/Siti…" when another name follows. */
export function shortName(name: string) {
  const skip = new Set(['muhammad', 'mohammad', 'mohamad', 'mohd', 'muhd', 'md', 'ahmad', 'nur', 'nurul', 'siti', 'nor', 'noor', 'abdul', 'abd', 'wan', 'nik', 'tengku', 'tunku', 'raja', 'syed', 'sharifah', 'puteri', 'putera', 'megat', 'che', 'mior', 'ku', 'dayang', 'awang', 'ab']);
  const words = name.split(' ').filter(Boolean);
  const w = words.find((x, i) => !skip.has(x.toLowerCase()) && !(x.toLowerCase() === 'al' && i < words.length - 1)) ?? words[0] ?? '';
  return w;
}

/** "0123456789" / "+60 12-345 6789" → "012-345 6789" (Malaysian mobile style), or the text unchanged. */
export function formatPhone(p: string) {
  let d = p.replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  if (d.startsWith('60')) d = '0' + d.slice(2);
  if (/^01[0-9]\d{7}$/.test(d)) return `${d.slice(0, 3)}-${d.slice(3, 6)} ${d.slice(6)}`;
  if (/^011\d{8}$/.test(d)) return `${d.slice(0, 3)}-${d.slice(3, 7)} ${d.slice(7)}`;
  if (/^0[3-9]\d{7,8}$/.test(d)) return `${d.slice(0, 2)}-${d.slice(2, d.length - 4)} ${d.slice(-4)}`;
  return p.trim();
}

const MAP_RE = /https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|(?:www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|(?:www\.)?waze\.com|ul\.waze\.com)\S*/i;
const PHONE_RE = /(\+?6?0\s?1[0-9][\s-]?\d{3,4}[\s-]?\d{3,4})/g;

/** Contact names and numbers found anywhere in the customer's text ("Ali 012-3456789", "012 3456789 (Aminah)"). */
export function findContacts(text: string): [string, string][] {
  const out: [string, string][] = [];
  for (const line of text.split(/\n|;|,(?=\s*\D{2,}\s*[:\-–]?\s*\+?\d)/)) {
    for (const m of line.matchAll(PHONE_RE)) {
      const phone = formatPhone(m[1]);
      if (out.some(([, p]) => p === phone)) continue;
      const before = line.slice(0, m.index).replace(/^.*(?:no\.?\s*(?:tel|telefon|phone)|hubungi|contact|pertanyaan)[^a-z]*$/i, '').replace(/[:\-–()]+\s*$/, '').trim();
      const after = line.slice((m.index ?? 0) + m[0].length).match(/^\s*[(\-–]\s*([^)\d]{2,30})\)?/)?.[1]?.trim() ?? '';
      const name = titleCase((before.split(/[:,\-–]/).pop() ?? '').replace(/\b(encik|en\.?|puan|pn\.?|cik)\b/gi, '').trim() || after);
      out.push([name.split(' ').slice(0, 2).join(' '), phone]);
    }
  }
  return out;
}

/** "11.30 am - 4.30 pm" / "11:30 pagi hingga 4 petang" → "11.30 Pagi – 4.30 Petang"; null when no time is found. */
export function malayTimeRange(raw: string): string | null {
  const parts = [...raw.matchAll(/(\d{1,2})(?:[.:](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|pagi|tengah\s*hari|tengahari|petang|malam|ptg|pg)?/gi)]
    .filter((m) => +m[1] >= 0 && +m[1] <= 24);
  if (!parts.length) return null;
  const word = (h: number, min: number, suffix: string | undefined, other?: string) => {
    const s = (suffix ?? other ?? '').toLowerCase().replace(/\./g, '').replace(/\s+/g, '');
    let h24 = h;
    if (s === 'pm' && h < 12) h24 = h + 12;
    if (s === 'am' && h === 12) h24 = 0;
    if (['petang', 'ptg', 'malam'].includes(s) && h < 12) h24 = h + 12;
    if (!s && h >= 13) h24 = h;
    const m = min ? `.${String(min).padStart(2, '0')}` : '';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    const w = ['tengahhari', 'tengahari'].includes(s) ? 'Tengahari'
      : h24 < 12 ? 'Pagi' : h24 < 14 ? 'Tengahari' : h24 < 19 ? 'Petang' : 'Malam';
    return `${h12}${m} ${w}`;
  };
  const [a, b] = parts;
  const sa = a[3], sb = b?.[3];
  const first = word(+a[1], +(a[2] ?? 0), sa, sa ? undefined : (sb && +a[1] <= +b![1] ? sb : undefined));
  if (!b) return first;
  return `${first} – ${word(+b[1], +(b[2] ?? 0), sb)}`;
}

/** Venue text → lines for the card (split at commas, about 34 characters a line, at most 4 lines). */
export function venueLines(raw: string, width = 34): string[] {
  const bits = raw.replace(/\s+/g, ' ').trim().split(/\s*,\s*/).filter(Boolean).map((b) => (b.length < 4 ? b : b.replace(/^(\d{5}\s*)?(.*)$/, (_, pc, rest) => (pc ?? '') + titleCase(rest))));
  const lines: string[] = [];
  for (const b of bits) {
    const last = lines[lines.length - 1];
    if (last && (last + ', ' + b).length <= width) lines[lines.length - 1] = last + ', ' + b;
    else lines.push(b);
  }
  return lines.map((l, i) => (i < lines.length - 1 ? l + ',' : l));
}

/** "A bin B & C binti D" → ["A bin B", "C binti D"]. */
export function splitPair(raw: string): [string, string] {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (!s) return ['', ''];
  const parts = s.split(/\s*(?:&|\band\b|\bdan\b|\n|\/|,(?=\s*\S+\s+(?:bin|binti)\b))\s*/i).filter(Boolean);
  return [titleCase(parts[0] ?? ''), titleCase(parts.slice(1).join(' '))];
}

export interface OrderForFill {
  ref: string;
  design_code: string | null;
  pkg?: string | null;
  input: { ev: Record<string, string>; you?: Record<string, string> };
}

/** First fill of a card from the order. `flags` say what's missing or needs a look before the draft. */
export function fillCard(o: OrderForFill): { card: CardData; flags: Flag[] } {
  const ev = o.input.ev ?? {};
  const flags: Flag[] = [];
  const miss = (field: string, text: string) => flags.push({ field, level: 'missing', text });
  const check = (field: string, text: string) => flags.push({ field, level: 'check', text });

  if (!isCoupleEvent(ev.type ?? '')) check('first', `The event type is “${ev.type || 'not given'}”: this template is for weddings and engagements. Check every line.`);

  const bride = splitName(ev.bride ?? ''), groom = splitName(ev.groom ?? '');
  for (const [p, who, want] of [[bride, 'bride', 'binti'], [groom, 'groom', 'bin']] as const) {
    if (!p.name) miss(who === 'bride' ? 'second' : 'first', `The ${who}’s name is missing.`);
    if (p.tag && p.tag !== want && (p.tag === 'bin' || p.tag === 'binti')) check(who, `The ${who}’s name says “${p.tag}”; a ${who} usually takes “${want}”. Changed to “${want}”, please confirm with the customer.`);
    if (p.note) check(who, `The ${who}’s name has a note in brackets: “${p.note}”. It was left off the card.`);
  }
  const fixTag = (p: ReturnType<typeof splitName>, want: string) => (p.tag === 'bin' || p.tag === 'binti' ? p.bin.replace(/^(bin|binti)\b/, want) : p.bin);
  const brideP: Person = { name: bride.name, bin: fixTag(bride, 'binti') };
  const groomP: Person = { name: groom.name, bin: fixTag(groom, 'bin') };

  // Hosts: the bride's parents if given (majlis at the bride's side), else the groom's.
  const bp = splitPair(ev.bp ?? ''), gp = splitPair(ev.gp ?? '');
  const brideSide = !!bp[0] || !gp[0];
  const hosts = brideSide ? bp : gp;
  if (!hosts[0]) miss('hosts', 'No parents’ names were given: the invitation page needs the hosts’ names.');
  else if (!hosts[1]) check('hosts', 'Only one parent’s name was found. Check the hosts’ names.');
  if (bp[0] && gp[0]) check('hosts', 'Both sides’ parents were given. The card uses the bride’s parents as hosts; switch them if the majlis is at the groom’s side.');
  const [first, second] = brideSide ? [brideP, groomP] : [groomP, brideP];
  const child = brideSide ? 'puteri' : 'putera';
  const engagement = ev.type === 'Tunang / Engagement';
  const label = engagement ? 'Majlis Pertunangan' : brideSide ? 'Majlis Perkahwinan' : 'Majlis Bertandang';
  if (!brideSide && !engagement) check('event_label', 'Only the groom’s parents were given, so the card reads “Majlis Bertandang … putera kami”. Confirm with the customer.');

  const short: [string, string] = [shortName(first.name), shortName(second.name)];
  const monogram: [string, string] = [short[0].charAt(0).toUpperCase(), short[1].charAt(0).toUpperCase()];

  // Date
  let day = '', dd = '', month = '', yyyy = '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(ev.date ?? '')) {
    const d = new Date(ev.date + 'T00:00:00Z');
    day = MALAY_DAYS[d.getUTCDay()]; dd = String(d.getUTCDate()).padStart(2, '0'); month = MALAY_MONTHS[d.getUTCMonth()]; yyyy = String(d.getUTCFullYear());
  } else miss('day', 'The event date is missing.');

  // Time
  const t = malayTimeRange(ev.time ?? '');
  const times: [string, string][] = t ? [['Waktu Majlis', t]] : [];
  if (!t) miss('times', `The time could not be read (“${ev.time || 'not given'}”). Type it in.`);
  else if (!/[–]/.test(t)) check('times', 'Only a start time was given.');
  if (/\d.*\d.*\d.*\d/.test(ev.time ?? '') && (ev.time ?? '').split(/\n|;|\//).length > 1) check('times', `The time text has more than one part: “${ev.time}”. Add a second line if needed.`);

  // Venue
  const venueText = (ev.venue ?? '').replace(/https?:\/\/\S+/g, ' ').replace(/\s+,/g, ',').trim(); // a map link is not part of the address
  const venue = venueLines(venueText);
  if (!venue.length) miss('venue', 'The venue is missing.');
  if (venue.length > 4) check('venue', 'The venue is long: it needs more than 4 lines. Shorten it.');
  const vbits = venueText.split(',').map((x) => x.trim()).filter(Boolean);
  const venue_short = titleCase(vbits.filter((b) => !/^\d/.test(b) && !/^(no|lot|jalan|jln|lorong|taman)\b/i.test(b)).slice(0, 2).join(', ') || vbits[0] || '');

  // Contacts: from the wording and other notes.
  const contacts = findContacts([ev.wording, ev.need && !/^\d{4}-\d{2}-\d{2}$/.test(ev.need) ? ev.need : '', ev.colours].filter(Boolean).join('\n'));
  if (!contacts.length) miss('contacts', 'No contact numbers were found. The card has a “Untuk sebarang pertanyaan” section: ask the customer for 2–4 names and numbers, or type them in.');
  for (const [n, p] of contacts) if (!n) check('contacts', `The number ${p} has no name next to it.`);
  if (contacts.length > 6) check('contacts', 'More than 6 numbers were found; the card fits 6.');

  const notes = (ev.wording ?? '').replace(PHONE_RE, ' ').replace(new RegExp(contacts.map(([n]) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).filter(Boolean).join('|') || '(?!)', 'gi'), ' ').replace(/[\s,;:()\-–]+/g, ' ').trim();
  if (notes.length > 20) check('wording', 'The customer wrote their own wording or notes. Read them and change the card where needed.');
  if (ev.colours) check('colours', `Colour note from the customer: “${ev.colours}”.`);
  // A map link anywhere in the customer's text (Google Maps / Waze) becomes the location QR on designs that have one.
  const map = [ev.venue, ev.wording, ev.need].filter(Boolean).join(' ').match(MAP_RE)?.[0] ?? '';

  // Music (video)
  const pkg = o.pkg ?? '';
  if (pkg !== 'image') {
    if (!ev.music) check('music', 'No song was chosen: the video uses the design’s own music unless you upload one.');
    else check('music', `Song asked for: “${ev.music}”. Upload the music file before making the video.`);
  }

  const card: CardData = {
    heading: engagement ? 'Majlis Pertunangan' : 'Walimatulurus', event_label: label, first, second, child, short, monogram,
    hosts: [hosts[0] ?? '', hosts[1] ?? ''], parents2: brideSide ? [gp[0] ?? '', gp[1] ?? ''] : ['', ''], grandparents: ['', ''],
    day, dd, month, yyyy, times, venue, venue_short, contacts: contacts.slice(0, 6), omit: [], map, dress: '', rsvp_by: '',
  };
  return { card, flags };
}

const s = (v: unknown, max = 160) => (typeof v === 'string' ? v.replace(/[<>]/g, '').trim().slice(0, max) : '');
const pair = (v: unknown, max = 160): [string, string] => (Array.isArray(v) ? [s(v[0], max), s(v[1], max)] : ['', '']);

/** Cleans card text sent by the admin (unknown keys dropped, no HTML, length caps). */
export function cleanCard(raw: unknown): CardData {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>;
  const person = (p: any): Person => ({ name: s(p?.name), bin: s(p?.bin) });
  const list = (v: unknown, n: number, max = 120) => (Array.isArray(v) ? v.slice(0, n).map((x) => pair(x, max)).filter(([a, b]) => a || b) : []);
  return {
    heading: s(r.heading, 60), event_label: s(r.event_label, 60), first: person(r.first), second: person(r.second),
    child: s(r.child, 60), short: pair(r.short, 40), monogram: pair(r.monogram, 2), hosts: pair(r.hosts), parents2: pair(r.parents2), grandparents: pair(r.grandparents),
    day: s(r.day, 20), dd: s(r.dd, 2), month: s(r.month, 20), yyyy: s(r.yyyy, 4),
    times: list(r.times, 3, 60), venue: Array.isArray(r.venue) ? r.venue.slice(0, 5).map((x: unknown) => s(x, 80)).filter(Boolean) : [],
    venue_short: s(r.venue_short, 80), contacts: list(r.contacts, 6, 40),
    omit: Array.isArray(r.omit) ? r.omit.filter((x: unknown) => x === 'couple') : [],
    map: typeof r.map === 'string' && /^https:\/\/[^\s<>"]{4,300}$/.test(r.map.trim()) ? r.map.trim() : '',
    dress: s(r.dress, 60), rsvp_by: s(r.rsvp_by, 40),
  };
}

/** Checks on the card as it is now (shown above the editor; empty = ready for a draft). Only the fields the design
 *  shows for the products in the package are asked for (no template given = the W04 set). */
export function checkCard(c: CardData, pkg: string, code = 'W04'): Flag[] {
  const f: Flag[] = [];
  const t = TEMPLATES[code] ?? TEMPLATES.W04;
  const products = pkg === 'image' ? ['card'] : pkg === 'video' ? ['video'] : ['card', 'video'];
  const uses = new Set(products.filter((p) => t.products.includes(p as 'card' | 'video')).flatMap((p) => t.fields[p as 'card' | 'video']));
  const need = (field: Field, ok: unknown, flag: string, text: string) => { if (uses.has(field) && !ok) f.push({ field: flag, level: 'missing', text }); };
  need('names', c.first.name && c.second.name, 'first', 'Both names are needed.');
  need('monogram', c.monogram[0] && c.monogram[1], 'monogram', 'The monogram needs two letters.');
  need('short', c.short[0] && c.short[1], 'monogram', 'Both short names are needed.');
  need('date', c.day && c.dd && c.month && c.yyyy, 'day', 'The date is incomplete.');
  need('times', c.times.length, 'times', 'Add the time.');
  need('venue', c.venue.length, 'venue', 'Add the venue.');
  need('venue_short', c.venue_short, 'venue', 'Add the short venue.');
  need('hosts', c.hosts[0], 'hosts', 'Add the hosts’ names (invitation page of the video).');
  if (products.includes('card')) need('contacts', c.contacts.length, 'contacts', 'Add at least one contact (static card).');
  if (/^\d{4}$/.test(c.yyyy) && c.dd && c.month) {
    const m = MALAY_MONTHS.indexOf(c.month);
    if (m >= 0) {
      const d = new Date(Date.UTC(+c.yyyy, m, +c.dd));
      if (d.getUTCDate() === +c.dd && MALAY_DAYS[d.getUTCDay()] !== c.day) f.push({ field: 'day', level: 'check', text: `${+c.dd} ${c.month} ${c.yyyy} is a ${MALAY_DAYS[d.getUTCDay()]}, not ${c.day}.` });
    }
  }
  return f;
}

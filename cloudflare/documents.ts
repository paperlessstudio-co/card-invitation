/// <reference types="@cloudflare/workers-types" />
// Customer documents as real PDF files: the payment receipt (after the studio confirms the payment) and the custom
// quotation (once the studio has set it). Both are made on the fly from the order, so they always match it.
//
// Who can get them:
//  • Customer, on Track Order (order number + phone number): the receipt only while the payment is Payment Confirmed;
//    the quotation once it is set (sent, approved).
//  • Studio, signed in at /admin: the same documents, to send by hand on Threads.
//
// The PDF is written by hand (no library: Workers have no PDF tools and the file is simple): one A4 page, the
// built-in Helvetica fonts (WinAnsi text, so Malay and English names print as typed) and the logo as a JPEG.
import { site } from '../src/config/site';
import { PAYMENT, isCoupleEvent, packageLabel, todayInMalaysia } from '../src/order/shared';
import { HttpError, addEvent, nowIso, randomId, type Env } from './lib';

type Row = Record<string, any>;

/* ---------------- receipt numbers ---------------- */

/**
 * Gives the order its receipt number (RC-2026-0001, counting up per year) if it has none yet. The counter is in
 * `meta` and goes up in one statement, so two receipts can never get the same number.
 */
export async function ensureReceiptNo(env: Env, o: Row): Promise<string> {
  if (o.receipt_no) return o.receipt_no;
  const year = todayInMalaysia().slice(0, 4);
  const row = await env.DB.prepare(
    `INSERT INTO meta (key, value) VALUES (?1, '1')
     ON CONFLICT(key) DO UPDATE SET value = CAST(value AS INTEGER) + 1 RETURNING value`).bind(`receipt_seq:${year}`).first<{ value: string }>();
  const no = `RC-${year}-${String(row?.value ?? 1).padStart(4, '0')}`;
  const at = nowIso();
  // Only set when still empty (another request may have given it a number a moment ago).
  await env.DB.prepare('UPDATE orders SET receipt_no = ?, receipt_at = ? WHERE ref = ? AND receipt_no IS NULL').bind(no, at, o.ref).run();
  const saved = await env.DB.prepare('SELECT receipt_no, receipt_at FROM orders WHERE ref = ?').bind(o.ref).first<Row>();
  o.receipt_no = saved?.receipt_no ?? no;
  o.receipt_at = saved?.receipt_at ?? at;
  if (o.receipt_no === no) await addEvent(env, o.ref, 'system', 'receipt', `Receipt ${no} issued`);
  return o.receipt_no;
}

/** Is a receipt available for this order right now? (Only when the studio has confirmed the payment.) */
export const receiptReady = (o: Row) => o.state === 'submitted' && o.payment_status === PAYMENT.confirmed && o.progress !== 'Cancelled';
/** Is there a quotation the customer can download? */
export const quotationReady = (o: Row) => o.state === 'submitted' && o.type === 'custom' && (o.quote_status === 'sent' || o.quote_status === 'approved') && o.quote_amount != null;

/* ---------------- customer links ---------------- */

// Customers open their PDF through a short link (GET, so it works in every browser, including the Threads and
// Instagram in-app browsers, which can't save downloads made by a page's script). The link is signed with a
// key made once and kept in the database (never in this public repository), and works for 15 minutes.
const LINK_MINUTES = 15;

async function linkKey(env: Env) {
  const read = () => env.DB.prepare(`SELECT value FROM meta WHERE key = 'document_link_key'`).first<{ value: string }>();
  let row = await read();
  if (!row) { await env.DB.prepare(`INSERT OR IGNORE INTO meta (key, value) VALUES ('document_link_key', ?)`).bind(randomId(32)).run(); row = await read(); }
  return crypto.subtle.importKey('raw', new TextEncoder().encode(row!.value), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
const b64url = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** Signs `payload` with an expiry: returns { exp, sig } for a link. */
export async function signLink(env: Env, payload: string, minutes = LINK_MINUTES) {
  const exp = Math.floor(Date.now() / 1000) + minutes * 60;
  const sig = b64url(await crypto.subtle.sign('HMAC', await linkKey(env), new TextEncoder().encode(`${payload}|${exp}`)));
  return { exp, sig };
}

/** Checks a link made with signLink(); throws 410 when it is wrong or too old. */
export async function verifyLink(env: Env, payload: string, exp: string, sig: string, message = 'This link has expired. Please open Track Order again.') {
  const expired = new HttpError(410, message);
  if (!/^\d{9,11}$/.test(exp) || Number(exp) < Date.now() / 1000) throw expired;
  let ok = false;
  try { ok = await crypto.subtle.verify('HMAC', await linkKey(env), fromB64url(sig), new TextEncoder().encode(`${payload}|${exp}`)); } catch { ok = false; }
  if (!ok) throw expired;
}

/** A signed address for one order's receipt or quotation, valid for 15 minutes. */
export async function documentLink(env: Env, ref: string, kind: 'receipt' | 'quotation') {
  const { exp, sig } = await signLink(env, `${ref}|${kind}`);
  return `/api/track/document/${ref}/${kind}/${exp}/${sig}`;
}

/** Checks a link made by documentLink(); throws when it is wrong or too old. */
export const checkDocumentLink = (env: Env, ref: string, kind: string, exp: string, sig: string) =>
  verifyLink(env, `${ref}|${kind}`, exp, sig, 'This download link has expired. Please open Track Order again and tap Download.');

/* ---------------- responses ---------------- */

const pdfResponse = (bytes: Uint8Array, filename: string, inline: boolean) => new Response(bytes, {
  headers: {
    'content-type': 'application/pdf',
    'content-disposition': `${inline ? 'inline' : 'attachment'}; filename="${filename}"`,
    'cache-control': 'private, no-store',
    'x-content-type-options': 'nosniff',
  },
});

/** The receipt PDF for an order (gives it a receipt number the first time). */
export async function receiptPdf(env: Env, o: Row, origin: string, inline = false) {
  if (!receiptReady(o)) throw new HttpError(409, o.payment_status === PAYMENT.confirmed ? 'This order was cancelled, so there is no receipt.' : 'The receipt is ready once the payment is confirmed.');
  const no = await ensureReceiptNo(env, o);
  const pays = await env.DB.prepare(`SELECT kind, amount, received_on, method FROM payments WHERE ref = ? ORDER BY received_on, id`).bind(o.ref).all<Row>();
  const bytes = buildDocument('receipt', o, pays.results, no, origin, await logo(env, origin));
  return pdfResponse(bytes, `paperless-receipt-${no}.pdf`, inline);
}

/** The quotation PDF of a custom request. */
export async function quotationPdf(env: Env, o: Row, origin: string, inline = false) {
  if (!quotationReady(o)) throw new HttpError(409, 'There is no quotation on this order yet.');
  const no = quotationNo(o);
  const bytes = buildDocument('quotation', o, [], no, origin, await logo(env, origin));
  return pdfResponse(bytes, `paperless-quotation-${o.ref}.pdf`, inline);
}

export const quotationNo = (o: Row) => `QT-${String(o.ref).replace(/^PS-/, '')}`;

/* ---------------- logo ---------------- */

interface Jpeg { bytes: Uint8Array; width: number; height: number; components: number }
let logoCache: Jpeg | null | undefined;

/** public/brand/logo-document.jpg (the logo on white), read from the site's own files once per Worker. */
async function logo(env: Env, origin: string): Promise<Jpeg | null> {
  if (logoCache !== undefined) return logoCache;
  try {
    const r = await env.ASSETS.fetch(new Request(new URL('/brand/logo-document.jpg', origin)));
    logoCache = r.ok ? readJpeg(new Uint8Array(await r.arrayBuffer())) : null;
  } catch { logoCache = null; }
  return logoCache;
}

/** Size and colour channels of a JPEG, from its SOF marker. */
export function readJpeg(b: Uint8Array): Jpeg | null {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    const len = (b[i + 2] << 8) | b[i + 3];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      return { bytes: b, height: (b[i + 5] << 8) | b[i + 6], width: (b[i + 7] << 8) | b[i + 8], components: b[i + 9] };
    }
    i += 2 + len;
  }
  return null;
}

/* ---------------- text helpers ---------------- */

// Helvetica and Helvetica-Bold widths (1/1000 em) for characters 32–126, from the standard font metrics.
const W_REG = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const W_BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
const W_OTHER: Record<number, number> = { 0x91: 222, 0x92: 222, 0x93: 333, 0x94: 333, 0x95: 350, 0x96: 556, 0x97: 1000, 0x85: 1000, 0xb7: 278, 0x80: 556 };

// Characters outside Latin-1 that WinAnsiEncoding has (curly quotes, dashes, bullet, euro…).
const WIN_ANSI: Record<number, number> = {
  0x20ac: 0x80, 0x201a: 0x82, 0x0192: 0x83, 0x201e: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02c6: 0x88, 0x2030: 0x89, 0x0160: 0x8a,
  0x2039: 0x8b, 0x0152: 0x8c, 0x017d: 0x8e, 0x2018: 0x91, 0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97,
  0x02dc: 0x98, 0x2122: 0x99, 0x0161: 0x9a, 0x203a: 0x9b, 0x0153: 0x9c, 0x017e: 0x9e, 0x0178: 0x9f, 0x2212: 0x2d, 0x00a0: 0x20,
};

/** Text → WinAnsi codes (one char per byte). Letters it can't print become their plain form, or "?". */
export function winAnsi(text: string): string {
  let out = '';
  for (const ch of String(text ?? '').normalize('NFC')) {
    const c = ch.codePointAt(0)!;
    if (c === 0x0a || c === 0x09) { out += ' '; continue; }
    if (c >= 0x20 && c <= 0x7e) { out += ch; continue; }
    if (c >= 0xa0 && c <= 0xff) { out += String.fromCharCode(c === 0xa0 ? 0x20 : c); continue; }
    if (c >= 0x80 && c <= 0x9f) { out += ch; continue; } // already WinAnsi (text converted once before), so converting twice is safe
    if (WIN_ANSI[c] !== undefined) { out += String.fromCharCode(WIN_ANSI[c]); continue; }
    const base = ch.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    out += base && /^[\x20-\x7e]+$/.test(base) ? base : c >= 0x1f300 ? '' : '?'; // emoji are left out
  }
  return out;
}

type Font = 'R' | 'B';
const charWidth = (code: number, f: Font) => (code >= 32 && code <= 126 ? (f === 'B' ? W_BOLD : W_REG)[code - 32] : W_OTHER[code] ?? 556);
/** Width in points of text already converted with winAnsi(). */
const width = (s: string, f: Font, size: number) => { let w = 0; for (let i = 0; i < s.length; i++) w += charWidth(s.charCodeAt(i), f); return (w * size) / 1000; };

/** Splits text into lines that fit in maxWidth (long words are cut). Keeps the writer's own line breaks. */
export function wrap(text: string, f: Font, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const para of String(text ?? '').split(/\r?\n/)) {
    const words = winAnsi(para).split(/ +/).filter(Boolean);
    if (!words.length) { lines.push(''); continue; }
    let line = '';
    for (let w of words) {
      while (width(w, f, size) > maxWidth) { // a very long word: cut it
        let cut = w.length;
        while (cut > 1 && width(w.slice(0, cut), f, size) > maxWidth) cut--;
        if (line) { lines.push(line); line = ''; }
        lines.push(w.slice(0, cut)); w = w.slice(cut);
      }
      const next = line ? `${line} ${w}` : w;
      if (width(next, f, size) <= maxWidth) line = next;
      else { if (line) lines.push(line); line = w; }
    }
    if (line) lines.push(line);
  }
  while (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

/* ---------------- page drawing ---------------- */

const PAGE_W = 595.28, PAGE_H = 841.89;
type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
const INK = hex('#2b2420'), SOFT = hex('#7a6c62'), GOLD = hex('#9c7a55'), LINE = hex('#e4d9cc'), CREAM = hex('#f6f0e7'), GREEN = hex('#3f6b4a');

class Page {
  ops: string[] = [];
  private c = (rgb: RGB) => rgb.map((v) => v.toFixed(3)).join(' ');
  /** Text at x, top y (y counted from the top of the page, like a web page). align right: x is the right edge. */
  text(s: string, x: number, y: number, o: { size?: number; font?: Font; color?: RGB; align?: 'left' | 'right' | 'center'; spacing?: number } = {}) {
    const size = o.size ?? 10, f = o.font ?? 'R', t = winAnsi(s);
    const spacing = o.spacing ?? 0;
    const w = width(t, f, size) + spacing * Math.max(0, t.length - 1);
    const left = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
    this.ops.push(`BT /${f === 'B' ? 'F2' : 'F1'} ${size} Tf ${spacing ? `${spacing} Tc ` : ''}${this.c(o.color ?? INK)} rg 1 0 0 1 ${left.toFixed(2)} ${(PAGE_H - y - size * 0.8).toFixed(2)} Tm (${esc(t)}) Tj${spacing ? ' 0 Tc' : ''} ET`);
    return w;
  }
  line(x1: number, y1: number, x2: number, y2: number, color: RGB = LINE, w = 0.8) {
    this.ops.push(`${w} w ${this.c(color)} RG ${x1.toFixed(2)} ${(PAGE_H - y1).toFixed(2)} m ${x2.toFixed(2)} ${(PAGE_H - y2).toFixed(2)} l S`);
  }
  rect(x: number, y: number, w: number, h: number, fill: RGB) {
    this.ops.push(`${this.c(fill)} rg ${x.toFixed(2)} ${(PAGE_H - y - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  }
  box(x: number, y: number, w: number, h: number, stroke: RGB, lw = 1.2) {
    this.ops.push(`${lw} w ${this.c(stroke)} RG ${x.toFixed(2)} ${(PAGE_H - y - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
  }
  image(x: number, y: number, w: number, h: number) {
    this.ops.push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${(PAGE_H - y - h).toFixed(2)} cm /Im1 Do Q`);
  }
}

/** Puts the page into a PDF file. */
function pdfFile(page: Page, title: string, img: Jpeg | null): Uint8Array {
  const bytes = (s: string) => { const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 0xff; return a; };
  const content = bytes(page.ops.join('\n'));
  const objs: (Uint8Array | string)[][] = [];
  const font = (name: string) => [`<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`];
  objs.push(['<< /Type /Catalog /Pages 2 0 R >>']);
  objs.push(['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']);
  objs.push([`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >>${img ? ' /XObject << /Im1 7 0 R >>' : ''} >> >>`]);
  objs.push([`<< /Length ${content.length} >>\nstream\n`, content, '\nendstream']);
  objs.push(font('Helvetica'));
  objs.push(font('Helvetica-Bold'));
  if (img) objs.push([`<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /${img.components === 1 ? 'DeviceGray' : img.components === 4 ? 'DeviceCMYK' : 'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n`, img.bytes, '\nendstream']);
  objs.push([`<< /Title (${esc(winAnsi(title))}) /Producer (paperlessstudio.co) /CreationDate (D:${new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)}Z) >>`]);
  const infoId = objs.length;

  const parts: Uint8Array[] = [];
  let length = 0;
  const push = (p: Uint8Array | string) => { const b = typeof p === 'string' ? bytes(p) : p; parts.push(b); length += b.length; };
  push('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  const offsets: number[] = [];
  objs.forEach((o, i) => { offsets.push(length); push(`${i + 1} 0 obj\n`); o.forEach(push); push('\nendobj\n'); });
  const xref = length;
  push(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}`);
  push(`trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${infoId} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(length);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/* ---------------- the document ---------------- */

const rm = (n: number | null | undefined) => `RM${Number(n ?? 0).toFixed(2)}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-12-17" or an ISO time → "17 Dec 2026" (Malaysia time). */
export const docDate = (iso?: string | null) => {
  if (!iso) return '';
  const day = iso.length > 10 ? todayInMalaysia(new Date(iso)) : iso;
  const [y, m, d] = day.split('-').map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : '';
};
const docTime = (iso?: string | null) => {
  if (!iso) return '';
  const t = new Date(Date.parse(iso) + 8 * 3600_000);
  const h = t.getUTCHours(), mm = String(t.getUTCMinutes()).padStart(2, '0');
  return `${docDate(iso)}, ${((h + 11) % 12) + 1}:${mm} ${h < 12 ? 'am' : 'pm'}`;
};

/**
 * Draws the receipt or quotation. `payments` = the order's payment records (receipt only). Exported for tests.
 */
export function buildDocument(kind: 'receipt' | 'quotation', o: Row, payments: Row[], no: string, origin: string, img: Jpeg | null): Uint8Array {
  const p = new Page();
  const L = 48, R = PAGE_W - 48, W = R - L;
  const receipt = kind === 'receipt';
  const ev = safeJson(o.event, {} as Record<string, string>);
  const addonsList: string[] = safeJson(o.addons, []);
  const host = origin.replace(/^https?:\/\//, '');

  // Header: logo left, title + numbers right.
  if (img) { const h = 70, w = (img.width / img.height) * h; p.image(L, 40, w, h); }
  else p.text(site.name, L, 60, { size: 22, font: 'B', color: GOLD });
  p.text(receipt ? 'RECEIPT' : 'QUOTATION', R, 44, { size: 22, font: 'B', align: 'right', spacing: 2 });
  const meta: [string, string][] = receipt
    ? [['Receipt no.', no], ['Date', docDate(o.receipt_at || nowIso())], ['Order no.', o.ref]]
    : [['Quotation no.', no], ['Date', docDate(o.updated_at)], ['Order no.', o.ref], ['Valid until', docTime(o.quote_valid_until)]];
  meta.forEach(([k, v], i) => {
    const y = 76 + i * 14;
    p.text(v, R, y, { size: 9.5, font: 'B', align: 'right' });
    p.text(k, R - width(winAnsi(v), 'B', 9.5) - 8, y, { size: 9.5, color: SOFT, align: 'right' });
  });
  let y = 76 + meta.length * 14 + 14;
  y = Math.max(y, 128);
  p.line(L, y, R, y, GOLD, 0.8);
  y += 18;

  // Billed to / Event.
  const colW = W / 2 - 12, x2 = L + W / 2 + 12;
  p.text(receipt ? 'RECEIVED FROM' : 'PREPARED FOR', L, y, { size: 7.5, font: 'B', color: GOLD, spacing: 1.2 });
  p.text('EVENT', x2, y, { size: 7.5, font: 'B', color: GOLD, spacing: 1.2 });
  let ly = y + 15, ry = y + 15;
  for (const [i, t] of [o.name, o.threads ? `Threads ${o.threads}` : '', o.phone, o.email].filter(Boolean).entries()) {
    for (const line of wrap(t, i === 0 ? 'B' : 'R', i === 0 ? 11 : 9.5, colW)) { p.text(line, L, ly, { size: i === 0 ? 11 : 9.5, font: i === 0 ? 'B' : 'R', color: i === 0 ? INK : SOFT }); ly += i === 0 ? 15 : 13; }
  }
  const names = isCoupleEvent(ev.type ?? '') ? [ev.bride, ev.groom].filter(Boolean).join(' & ') : ev.main;
  const eventLines: [string, Font, number, RGB][] = [];
  if (names) eventLines.push([names, 'B', 11, INK]);
  if (ev.type) eventLines.push([ev.type, 'R', 9.5, SOFT]);
  if (ev.date) eventLines.push([`${docDate(ev.date)}${ev.time ? ' · ' + ev.time : ''}`, 'R', 9.5, SOFT]);
  for (const [t, f, size, color] of eventLines) for (const line of wrap(t, f, size, colW)) { p.text(line, x2, ry, { size, font: f, color }); ry += size === 11 ? 15 : 13; }
  y = Math.max(ly, ry) + 16;

  // Items.
  p.rect(L, y, W, 22, CREAM);
  p.text('DESCRIPTION', L + 10, y + 7.5, { size: 7.5, font: 'B', color: GOLD, spacing: 1.2 });
  p.text('AMOUNT', R - 10, y + 7.5, { size: 7.5, font: 'B', color: GOLD, spacing: 1.2, align: 'right' });
  y += 30;
  const descW = W - 130;
  const items: { label: string; sub: string[]; amount: string }[] = [];
  if (o.type === 'custom') {
    const sub = [`Package: ${packageLabel(o.package)}${addonsList.length ? ` + ${addonsList.join(', ')}` : ''}`];
    if (o.quote_note) sub.push(...String(o.quote_note).split(/\r?\n/));
    items.push({ label: 'Custom invitation design', sub, amount: rm(o.quote_amount) });
  } else {
    const lines: { label: string; amount: number }[] = safeJson(o.price_lines, []);
    lines.forEach((l, i) => items.push({
      label: l.label,
      sub: i === 0 ? [[o.design_name, o.colour ? `Colour theme: ${o.colour}` : ''].filter(Boolean).join(' · ')].filter(Boolean) : [],
      amount: rm(l.amount),
    }));
  }
  for (const it of items) {
    const top = y;
    for (const line of wrap(it.label, 'B', 10, descW)) { p.text(line, L + 10, y, { size: 10, font: 'B' }); y += 14; }
    for (const s of it.sub) for (const line of wrap(s, 'R', 9, descW)) { if (y > 600) break; p.text(line, L + 10, y, { size: 9, color: SOFT }); y += 12.5; }
    p.text(it.amount, R - 10, top, { size: 10, font: 'B', align: 'right' });
    y += 8;
    p.line(L, y, R, y);
    y += 12;
  }

  // Totals.
  const total = o.type === 'custom' ? Number(o.quote_amount ?? 0) : Number(o.total ?? 0);
  const discount = o.type === 'custom' ? 0 : Number(o.discount ?? 0);
  const tx = R - 210, totalsTop = y;
  const totalRow = (label: string, value: string, o2: { bold?: boolean; color?: RGB; size?: number } = {}) => {
    const size = o2.size ?? 10;
    p.text(label, tx, y, { size, font: o2.bold ? 'B' : 'R', color: o2.color ?? SOFT });
    p.text(value, R - 10, y, { size, font: o2.bold ? 'B' : 'R', align: 'right', color: o2.color ?? INK });
    y += size + 8;
  };
  if (discount > 0) {
    const promos: { name: string }[] = safeJson(o.promotions, []);
    totalRow('Normal price', rm(o.original_total));
    totalRow(`Promotion${promos.length ? ` (${promos.map((x) => x.name).join(' + ')})` : ''}`.slice(0, 40), `-${rm(discount)}`, { color: GREEN });
  }
  totalRow('Total', rm(total), { bold: true, color: INK, size: 12 });

  if (receipt) {
    const net = payments.reduce((s, x) => s + (x.kind === 'refund' ? -x.amount : x.amount), 0);
    const paid = Math.round(net * 100) / 100;
    totalRow('Amount paid', rm(paid), { bold: true, color: GREEN, size: 12 });
    const balance = Math.max(0, Math.round((total - paid) * 100) / 100);
    totalRow('Balance', rm(balance));
    // PAID stamp on the left of the totals.
    const sy = totalsTop + 2;
    p.box(L + 4, sy, 92, 34, GREEN, 1.6);
    p.text('PAID', L + 50, sy + 9, { size: 17, font: 'B', color: GREEN, align: 'center', spacing: 3 });

    y += 10;
    p.text('PAYMENT DETAILS', L, y, { size: 7.5, font: 'B', color: GOLD, spacing: 1.2 });
    y += 16;
    const shown = payments.slice(0, 8);
    if (!shown.length) { p.text(`Payment confirmed by ${site.name}`, L, y, { size: 9.5, color: SOFT }); y += 14; }
    for (const x of shown) {
      p.text(`${docDate(x.received_on)} · ${x.method || 'DuitNow QR'}${x.kind === 'refund' ? ' · Refund' : ''}`, L, y, { size: 9.5, color: SOFT });
      p.text(`${x.kind === 'refund' ? '-' : ''}${rm(x.amount)}`, R - 10, y, { size: 9.5, align: 'right' });
      y += 14;
    }
    y += 6;
    p.text(`Status: ${o.payment_status}. Thank you, your payment has been received.`, L, y, { size: 9.5 });
    y += 14;
  } else {
    y += 10;
    p.text('HOW TO ACCEPT', L, y, { size: 7.5, font: 'B', color: GOLD, spacing: 1.2 });
    y += 16;
    const steps = o.quote_status === 'approved'
      ? ['You have approved this quotation. Thank you!', `Pay ${rm(total)} with our DuitNow QR on Track Order and upload your receipt there.`, 'Your receipt will be ready on Track Order once we confirm the payment.']
      : [`Open Track Order at ${host}/order/track with your order number (${o.ref}) and phone number.`, `Tap “Approve quotation”, then pay ${rm(total)} with our DuitNow QR and upload your receipt.`,
        `Want changes first? Message us on Threads ${site.ordering.handle} before approving.`];
    steps.forEach((s, i) => {
      const lines = wrap(s, 'R', 9.5, W - 18);
      p.text(`${i + 1}.`, L, y, { size: 9.5, font: 'B', color: GOLD });
      for (const line of lines) { p.text(line, L + 16, y, { size: 9.5 }); y += 13.5; }
      y += 3;
    });
    y += 4;
    for (const line of wrap(`This quotation is valid until ${docTime(o.quote_valid_until)}. Your delivery date is held only after your payment is confirmed. RSVP is not included unless it is listed above.`, 'R', 8.5, W)) {
      p.text(line, L, y, { size: 8.5, color: SOFT }); y += 12;
    }
  }

  // Footer.
  const fy = PAGE_H - 92;
  p.line(L, fy, R, fy, GOLD, 0.6);
  p.text(`Thank you for choosing ${site.name}!`, PAGE_W / 2, fy + 14, { size: 11, font: 'B', color: GOLD, align: 'center' });
  p.text(`${host} · Threads ${site.ordering.handle}`, PAGE_W / 2, fy + 32, { size: 9, color: SOFT, align: 'center' });
  p.text(receipt ? 'This is a computer-generated receipt. No signature is required.' : 'This is a computer-generated quotation. No signature is required.', PAGE_W / 2, fy + 46, { size: 8, color: SOFT, align: 'center' });

  return pdfFile(p, `${receipt ? 'Receipt' : 'Quotation'} ${no} · ${site.name}`, img);
}

function safeJson<T>(s: unknown, fallback: T): T {
  if (typeof s !== 'string' || !s) return fallback;
  try { return JSON.parse(s) as T; } catch { return fallback; }
}

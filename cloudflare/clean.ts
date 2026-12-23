// Checks on what the admin sends (shared by the catalogue and the products): trimmed text, lists, prices in RM,
// picture/video paths and field errors.
import { HttpError } from './lib';

export const str = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+$/g, '').replace(/^\s+/, '').slice(0, max) : '');
export const bool = (v: unknown) => v === true;
export const list = (v: unknown, max: number, each = 60) => (Array.isArray(v) ? v.map((x) => str(x, each)).filter(Boolean).slice(0, max) : []);
export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
export const MEDIA_PATH = /^(portfolio|media)\/[A-Za-z0-9._/-]+\.(webp|jpg|jpeg|png|mp4)$/;
export const mediaPath = (v: unknown, field: string, errors: Record<string, string>) => {
  const s = str(v, 200);
  if (s && (!MEDIA_PATH.test(s) || s.includes('..'))) errors[field] = 'This picture or video could not be used. Please upload it again.';
  return MEDIA_PATH.test(s) && !s.includes('..') ? s : '';
};

/** A price in RM: 0–100000 with at most 2 decimals, or null if empty. Throws a field error if it isn't valid. */
export function price(v: unknown, field: string, errors: Record<string, string>): number | null {
  if (v === '' || v === null || v === undefined) return null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(/^RM/i, '').trim());
  if (!Number.isFinite(n) || n < 0 || n > 100000 || Math.round(n * 100) !== n * 100) { errors[field] = 'Enter a price in RM, e.g. 12 or 9.90.'; return null; }
  return n;
}

export function fail(errors: Record<string, string>) {
  if (Object.keys(errors).length) throw new HttpError(422, Object.values(errors)[0], errors);
}


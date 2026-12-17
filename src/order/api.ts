// Browser side of the order system API (cloudflare/worker.ts). Every call goes to this website's own server.
import { LIMITS } from './shared';

export class ApiError extends Error {
  constructor(message: string, public status = 0, public fields: Record<string, string> = {}, public data: any = null) { super(message); }
}

const OFFLINE = 'We couldn’t reach our server. Please check your connection and try again.';

async function parse(r: Response) {
  let data: any = null;
  try { data = await r.json(); } catch { /* not JSON */ }
  if (!r.ok) throw new ApiError(data?.error || data?.message || (r.status === 404 ? 'Online ordering isn’t available here yet.' : 'Something went wrong. Please try again.'), r.status, data?.fields || {}, data);
  return data;
}

export async function post<T = any>(path: string, body: unknown): Promise<T> {
  let r: Response;
  try { r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' }); }
  catch { throw new ApiError(OFFLINE); }
  return parse(r);
}

/**
 * Opens the customer's receipt or quotation PDF. The server checks the order number and phone number, then gives
 * a short-lived link; opening it in this tab works in every browser, also inside the Threads and Instagram apps.
 */
export async function openDocument(body: { ref: string; phone: string; kind: 'receipt' | 'quotation' }) {
  const { url } = await post<{ url: string }>('/api/track/document', body);
  window.location.assign(url);
}

export async function get<T = any>(path: string): Promise<T> {
  let r: Response;
  try { r = await fetch(path, { credentials: 'same-origin' }); } catch { throw new ApiError(OFFLINE); }
  return parse(r);
}

export interface Uploaded { id: string; name: string; size: number; mime: string }
export type UploadKind = 'receipt' | 'reference';

const BY_EXT: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf', heic: 'image/heic', heif: 'image/heif', gif: 'image/gif' };
/** The file's type, also when the phone doesn't say (in-app browsers often give "") or says "image/jpg". */
function typeOf(f: File) {
  let t = (f.type || '').toLowerCase();
  if (t === 'image/jpg' || t === 'image/pjpeg') t = 'image/jpeg';
  if (!t || t === 'application/octet-stream') t = BY_EXT[(f.name.split('.').pop() || '').toLowerCase()] ?? '';
  return t;
}

/** Re-draws a picture as a JPG (max 2400 px): turns iPhone HEIC photos and very large photos into a normal JPG. */
async function toJpeg(f: File): Promise<File | null> {
  const url = URL.createObjectURL(f);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * scale)); c.height = Math.max(1, Math.round(img.naturalHeight * scale));
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.86));
    return blob ? new File([blob], f.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }) : null;
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}

/**
 * Gets a file ready to upload: returns the file (converted to JPG when needed) or a message for the customer.
 * The server checks every file again by its real contents.
 */
export async function prepareFile(f: File, kind: UploadKind): Promise<File | string> {
  const ok: readonly string[] = kind === 'receipt' ? LIMITS.receiptTypes : LIMITS.referenceTypes;
  const t = typeOf(f);
  if (!f.size) return `“${f.name}” is empty.`;
  if (ok.includes(t) && f.size <= LIMITS.fileBytes) return t === f.type ? f : new File([f], f.name, { type: t });
  if (t.startsWith('image/')) {
    const jpg = await toJpeg(f);
    if (jpg && jpg.size <= LIMITS.fileBytes) return jpg;
    return /heic|heif/.test(t) ? 'This iPhone photo couldn’t be opened here. Please take a screenshot of it and upload the screenshot.' : `“${f.name}” couldn’t be uploaded. Please upload a screenshot instead.`;
  }
  if (!t) return f.size <= LIMITS.fileBytes ? f : `“${f.name}” is larger than 10 MB.`; // unknown type: let the server check it
  if (t === 'application/pdf') return f.size <= LIMITS.fileBytes ? (kind === 'receipt' ? f : 'Please upload a picture (JPG, PNG or WebP), not a PDF.') : `“${f.name}” is larger than 10 MB.`;
  return kind === 'receipt' ? `“${f.name}” isn’t a picture or PDF. Please upload a screenshot of your receipt.` : `“${f.name}” isn’t a picture.`;
}

/** Uploads one file with progress (0–100). XMLHttpRequest is used because fetch can't report upload progress. */
export function uploadFile(file: File, kind: UploadKind, onProgress: (pct: number) => void): Promise<Uploaded> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', `/api/uploads?kind=${kind}`);
    x.setRequestHeader('x-file-name', encodeURIComponent(file.name));
    x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100))); };
    x.onload = () => {
      let data: any = null;
      try { data = JSON.parse(x.responseText); } catch { /* not JSON */ }
      if (x.status >= 200 && x.status < 300 && data?.id) { onProgress(100); resolve(data); }
      else reject(new ApiError(data?.error || 'The upload didn’t finish. Please try again.', x.status));
    };
    x.onerror = () => reject(new ApiError(OFFLINE));
    x.send(file);
  });
}

export const fileSize = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`);

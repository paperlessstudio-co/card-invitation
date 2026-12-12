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

export async function get<T = any>(path: string): Promise<T> {
  let r: Response;
  try { r = await fetch(path, { credentials: 'same-origin' }); } catch { throw new ApiError(OFFLINE); }
  return parse(r);
}

export interface Uploaded { id: string; name: string; size: number; mime: string }
export type UploadKind = 'receipt' | 'reference';

/** Checks a file in the browser before uploading (the server checks again, by the file's real contents). */
export function checkFile(f: File, kind: UploadKind): string | null {
  const ok: readonly string[] = kind === 'receipt' ? LIMITS.receiptTypes : LIMITS.referenceTypes;
  if (/heic|heif/i.test(f.type) || /\.(heic|heif)$/i.test(f.name)) return 'iPhone HEIC photos can’t be uploaded. Please take a screenshot of it and upload the screenshot.';
  if (!ok.includes(f.type)) return kind === 'receipt' ? `“${f.name}” isn’t a JPG, PNG or PDF file.` : `“${f.name}” isn’t a JPG, PNG or WebP picture.`;
  if (f.size > LIMITS.fileBytes) return `“${f.name}” is larger than 10 MB.`;
  if (!f.size) return `“${f.name}” is empty.`;
  return null;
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

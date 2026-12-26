// Pictures are made web-ready on the phone before upload: resized to at most 1080 px wide (and a 540 px thumbnail),
// keeping the aspect ratio and never enlarging. WebP where the browser can make it, otherwise high-quality JPEG.
// iPhone HEIC photos work too: Safari opens them and they are saved as WebP/JPEG.
import { ApiError } from '../order/api';

export interface Uploaded { src: string; width?: number | null; height?: number | null }

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { resolve(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This picture could not be opened. Please use JPG, PNG, WebP or an iPhone photo.')); };
    img.src = url;
  });
}

async function encode(img: HTMLImageElement, maxW: number): Promise<{ blob: Blob; w: number; h: number }> {
  const scale = Math.min(1, maxW / img.naturalWidth);
  const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  const as = (type: string, q: number) => new Promise<Blob | null>((r) => c.toBlob(r, type, q));
  let blob = await as('image/webp', 0.9);
  if (!blob || blob.type !== 'image/webp') blob = await as('image/jpeg', 0.92);
  if (!blob) throw new Error('This picture could not be prepared.');
  return { blob, w, h };
}

function send(blob: Blob, kind: 'image' | 'video', name: string, w: number | null, h: number | null, onProgress?: (p: number) => void): Promise<Uploaded> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', `/api/admin/media?kind=${kind}`);
    x.setRequestHeader('x-file-name', encodeURIComponent(name));
    if (w) x.setRequestHeader('x-width', String(w));
    if (h) x.setRequestHeader('x-height', String(h));
    x.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100)); };
    x.onload = () => {
      let d: any = null; try { d = JSON.parse(x.responseText); } catch { /* not JSON */ }
      if (x.status >= 200 && x.status < 300 && d?.src) resolve(d); else reject(new ApiError(d?.error || 'The upload didn’t finish. Please try again.', x.status));
    };
    x.onerror = () => reject(new ApiError('We couldn’t reach the server. Please check your connection and try again.'));
    x.send(blob);
  });
}

/** Resizes and uploads one picture: returns the full-size and thumbnail addresses. */
export async function uploadPicture(file: File, onProgress?: (p: number) => void) {
  if (file.size > 40 * 1024 * 1024) throw new Error(`“${file.name}” is very large (over 40 MB). Please choose a smaller picture.`);
  const img = await loadImage(file);
  const main = await encode(img, 1080), thumb = await encode(img, 540);
  const a = await send(main.blob, 'image', file.name, main.w, main.h, (p) => onProgress?.(Math.round(p * 0.8)));
  const b = await send(thumb.blob, 'image', 'thumb-' + file.name, thumb.w, thumb.h, (p) => onProgress?.(80 + Math.round(p * 0.2)));
  return { image: a.src, thumb: b.src, width: main.w, height: main.h };
}

/** Uploads an MP4 preview video as it is (max 25 MB), with its shape (e.g. 9/16) for the player. */
export async function uploadVideo(file: File, onProgress?: (p: number) => void) {
  if (!/mp4$/i.test(file.type) && !/\.mp4$/i.test(file.name)) throw new Error('Please choose an MP4 video. On iPhone, export or save the video as MP4 first.');
  if (file.size > 25 * 1024 * 1024) throw new Error(`“${file.name}” is ${(file.size / 1048576).toFixed(1)} MB. Preview videos can be up to 25 MB; please export a smaller (720p) version.`);
  const shape = await new Promise<{ w: number; h: number; duration: number }>((resolve) => {
    const v = document.createElement('video');
    const url = URL.createObjectURL(file);
    v.preload = 'metadata'; v.muted = true;
    v.onloadedmetadata = () => { resolve({ w: v.videoWidth, h: v.videoHeight, duration: v.duration }); URL.revokeObjectURL(url); };
    v.onerror = () => { resolve({ w: 9, h: 16, duration: 0 }); URL.revokeObjectURL(url); };
    v.src = url;
  });
  const up = await send(file, 'video', file.name, shape.w || null, shape.h || null, onProgress);
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const g = shape.w && shape.h ? gcd(shape.w, shape.h) : 1;
  return { src: up.src, aspect: shape.w && shape.h ? `${shape.w / g}/${shape.h / g}` : '9/16' };
}

/** Image address for showing in the admin (paths are relative to the site root). */
export const mediaUrl = (p?: string | null) => (p ? '/' + p.replace(/^\//, '') : '');

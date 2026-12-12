import { useEffect } from 'react';
import { site } from '../config/site';
import { asset } from './util';

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', value);
}

/** Filled during server pre-rendering so the build can write per-page <head> tags. */
export const ssrHead: { title: string; description: string; image: string; path: string; noindex?: boolean } = { title: '', description: '', image: '', path: '' };

/** Public site address; a build can override it with VITE_SITE_URL. */
const SITE_URL = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, '') || site.url;

const fullTitle = (title?: string) => (title ? `${title} — ${site.name}` : `${site.name} · ${site.tagline}`);

/** Sets the page title, description and social-sharing tags. */
export function useSeo({ title, description, image, path = '', noindex = false }: { title?: string; description: string; image?: string; path?: string; noindex?: boolean }) {
  if (typeof document === 'undefined') Object.assign(ssrHead, { title: fullTitle(title), description, image: image ?? 'og-image.jpg', path, noindex });
  useEffect(() => {
    const full = fullTitle(title);
    document.title = full;
    const img = new URL(asset(image ?? 'og-image.jpg'), window.location.origin).href;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', full);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:image', img);
    setMeta('property', 'og:url', SITE_URL + path);
    setMeta('name', 'twitter:card', 'summary_large_image');
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = SITE_URL + path;
    // Private pages (admin, order confirmation) ask search engines not to list them.
    const robots = document.head.querySelector('meta[name="robots"]');
    if (noindex && !robots) setMeta('name', 'robots', 'noindex, nofollow');
    if (!noindex) robots?.remove();
  }, [title, description, image, path, noindex]);
}

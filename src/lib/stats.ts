// Website statistics (Studio Manager → Website Stats): small anonymous counters, no cookies, nothing about the
// visitor is sent. The studio's own devices are left out once they have signed in to /admin.
import { findDesign } from '../data/catalogue';

const STUDIO = 'ps-studio';
type Ev = { kind: 'visit' | 'page' | 'design' | 'funnel'; key?: string };

/** Called by the Studio Manager after sign-in: this browser is the studio's, don't count it. */
export const markStudioDevice = () => { try { localStorage.setItem(STUDIO, '1'); } catch { /* private mode */ } };

const once = (k: string) => {
  try { if (sessionStorage.getItem(k)) return false; sessionStorage.setItem(k, '1'); return true; } catch { return true; }
};

const group = (path: string) =>
  path === '/' ? 'home' : path.startsWith('/collections') ? 'collection' : path.startsWith('/designs/') ? 'design'
    : path === '/order' ? 'order' : path === '/order/track' ? 'track' : 'other';

/**
 * Counts one page view (and the visit, the design and the order form when they apply). With page false only a
 * design opened in the details window is counted (the address changed, the page didn't).
 */
export function countPage(pathname: string, search: string, page = true) {
  // Only on the live site (served by the Worker, which puts the catalogue in the page). The static copies
  // (GitHub Pages backup, local preview) have no /api.
  if (!document.getElementById('ps-catalogue')) return;
  try {
    if (localStorage.getItem(STUDIO) === '1') return;
  } catch { /* storage blocked: count anyway */ }
  const path = pathname.replace(/\/+$/, '') || '/';
  const events: Ev[] = [];
  if (page) {
    if (once('ps-stat-visit')) events.push({ kind: 'visit' });
    events.push({ kind: 'page', key: group(path) });
  }
  const modal = new URLSearchParams(search).get('design');
  const d = modal ? findDesign(modal) : path.startsWith('/designs/') ? findDesign(decodeURIComponent(path.slice(9))) : undefined;
  if (d && once('ps-stat-d-' + d.code)) events.push({ kind: 'design', key: d.code });
  if (page && path === '/order' && once('ps-stat-order')) events.push({ kind: 'funnel', key: 'order' });
  if (!events.length) return;
  const body = JSON.stringify({ events });
  try {
    if (navigator.sendBeacon?.('/api/stats', new Blob([body], { type: 'application/json' }))) return;
  } catch { /* fall back */ }
  fetch('/api/stats', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {});
}

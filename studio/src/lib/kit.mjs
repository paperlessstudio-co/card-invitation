// Shared building blocks for invitation layouts.
import { grainURI, washURI } from './orn.mjs';

export const W = 1000, H = 1400;

/** Full-card SVG layer. `l` = reveal order used by the video renderer. */
export const svg = (content, { l = 0, cls = '', style = '', vb = `0 0 ${W} ${H}` } = {}) =>
  `<svg class="abs ${cls}" data-l="${l}" style="left:0;top:0;${style}" width="${W}" height="${H}" viewBox="${vb}">${content}</svg>`;

/** Positioned HTML block. */
export const block = (html, { l = 0, top, left = 0, right = 0, bottom, cls = '', style = '' } = {}) =>
  `<div class="abs ${cls}" data-l="${l}" style="${top !== undefined ? `top:${top}px;` : ''}${bottom !== undefined ? `bottom:${bottom}px;` : ''}left:${left}px;right:${right}px;${style}">${html}</div>`;

export const at = (x, y, inner, { r = 0, s = 1, filter = '', l = null, op = 1 } = {}) =>
  `<g transform="translate(${x},${y}) rotate(${r}) scale(${s})"${filter ? ` filter="url(#${filter})"` : ''}${op !== 1 ? ` opacity="${op}"` : ''}>${inner}</g>`;

/** Paper surface overlays: fine grain + optional cloudy wash. */
export function paper({ grain = 0.08, wash = null, washOp = 0.3, seed = 3, dark = false } = {}) {
  let out = '';
  if (wash) out += `<div class="fill" style="background:${washURI({ color: wash, op: washOp, seed })};mix-blend-mode:multiply"></div>`;
  out += `<div class="fill paper-grain" style="background:${grainURI({ op: grain, seed })};${dark ? 'mix-blend-mode:screen;opacity:.6' : 'mix-blend-mode:multiply'}"></div>`;
  return out;
}

export const sample = (color, extra = '') => `<div class="sample" data-l="99" style="color:${color};${extra}">Sample design</div>`;

/** Wraps everything into the card root. shape: rect | arch | scallop | rounded */
export function card({ bg, html, shape = 'rect', radius = 0, clip = null }) {
  let style = `position:relative;width:${W}px;height:${H}px;overflow:hidden;background:${bg};`;
  if (shape === 'arch') style += `border-radius:${W / 2}px ${W / 2}px 0 0;`;
  if (shape === 'rounded') style += `border-radius:${radius}px;`;
  if (clip) style += `clip-path:${clip};`;
  return `<div id="card" class="card" data-shape="${shape}" style="${style}">${html}</div>`;
}

/** Torn / deckle-edge clip-path polygon for handmade paper. */
export function deckle({ seed = 1, amp = 7, step = 9 } = {}) {
  let a = seed * 9301 + 49297;
  const r = () => ((a = (a * 9301 + 49297) % 233280) / 233280);
  const pts = [];
  const j = () => (r() * amp).toFixed(1);
  for (let x = 0; x <= W; x += step) pts.push(`${x}px ${j()}px`);
  for (let y = 0; y <= H; y += step) pts.push(`${W - j()}px ${y}px`);
  for (let x = W; x >= 0; x -= step) pts.push(`${x}px ${H - j()}px`);
  for (let y = H; y >= 0; y -= step) pts.push(`${j()}px ${y}px`);
  return `polygon(${pts.join(',')})`;
}

/** Gold-foil style gradient for CSS text / fills. */
export const foil = (a = '#b8925a', b = '#f3e2b8', c2 = '#a07a43') => `linear-gradient(115deg, ${c2} 0%, ${a} 22%, ${b} 45%, ${a} 62%, ${c2} 80%, ${b} 100%)`;
export const foilText = (a, b, c2) => `background:${foil(a, b, c2)};-webkit-background-clip:text;background-clip:text;color:transparent;`;

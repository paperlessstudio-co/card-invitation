// Procedural surfaces for mockups, rendered once to JPG and cached in out/surfaces.
import fs from 'node:fs';
import path from 'node:path';
import { STUDIO_ROOT } from './page.mjs';

const hex = (h) => { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round((v + (B[i] - v) * t) * 255).toString(16).padStart(2, '0')).join(''); };
export const shade = (c, t) => mix(c, '#000000', t);
export const tintc = (c, t) => mix(c, '#ffffff', t);

/** Surface presets: base colour + SVG filter recipe. */
export const SURFACES = {
  linen: { base: '#e7dfd1', kind: 'linen' },
  'linen-sage': { base: '#c7cdba', kind: 'linen' },
  'linen-dark': { base: '#3f3a36', kind: 'linen' },
  travertine: { base: '#e2d4c0', kind: 'travertine' },
  marble: { base: '#eeece8', kind: 'marble', vein: '#a9a39b' },
  'marble-dark': { base: '#1d1c1c', kind: 'marble', vein: '#8d8578' },
  plaster: { base: '#e6e0d6', kind: 'plaster' },
  wood: { base: '#b98d64', kind: 'wood' },
  'wood-dark': { base: '#56392a', kind: 'wood' },
  slate: { base: '#2c2d2f', kind: 'plaster' },
  concrete: { base: '#bcb8b1', kind: 'concrete' },
  velvet: { base: null, kind: 'velvet' },
  satin: { base: null, kind: 'satin' },
  'paper-pastel': { base: null, kind: 'plaster' },
  batik: { base: '#ece2cc', kind: 'batik' },
};

function filterFor(kind, base, vein) {
  const [r, g, b] = hex(base);
  const dark = shade(base, .25), light = tintc(base, .25);
  switch (kind) {
    case 'linen': return `
      <filter id="f" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9 0.012" numOctaves="2" seed="3" result="h"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.012 0.9" numOctaves="2" seed="5" result="v"/>
        <feComposite in="h" in2="v" operator="arithmetic" k2=".5" k3=".5" result="hv"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.004" numOctaves="3" seed="9" result="lo"/>
        <feComposite in="hv" in2="lo" operator="arithmetic" k2=".85" k3=".18" k4=".0" result="n"/>
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.1 0 0 0 .62" result="sh"/>
        <feFlood flood-color="${base}" result="bg"/><feComposite in="sh" in2="bg" operator="over"/>
      </filter>`;
    case 'travertine': return `
      <filter id="f" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.0015 0.03" numOctaves="4" seed="7" result="n"/>
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 ${r * .82}  0 0 0 0 ${g * .8}  0 0 0 0 ${b * .76}  -1.2 0 0 0 .75" result="band"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="2" result="p"/>
        <feComponentTransfer in="p" result="pits"><feFuncA type="discrete" tableValues="0 0 0 0 0 0 0 0 .35"/></feComponentTransfer>
        <feColorMatrix in="pits" type="matrix" values="0 0 0 0 .45 0 0 0 0 .4 0 0 0 0 .34 0 0 0 1 0" result="pc"/>
        <feFlood flood-color="${base}" result="bg"/><feComposite in="band" in2="bg" operator="over" result="b2"/><feComposite in="pc" in2="b2" operator="over"/>
      </filter>`;
    case 'marble': return `
      <filter id="f" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="turbulence" baseFrequency="0.0007 0.0042" numOctaves="7" seed="17" result="t"/>
        <feComponentTransfer in="t" result="v"><feFuncR type="table" tableValues="0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .5 0 0 0 0 0 0 0 0 0"/></feComponentTransfer>
        <feColorMatrix in="v" type="matrix" values="0 0 0 0 ${hex(vein)[0]}  0 0 0 0 ${hex(vein)[1]}  0 0 0 0 ${hex(vein)[2]}  .55 0 0 0 0" result="veins"/>
        <feGaussianBlur in="veins" stdDeviation=".7" result="vb"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.003" numOctaves="4" seed="4" result="cl"/>
        <feColorMatrix in="cl" type="matrix" values="0 0 0 0 ${hex(vein)[0]}  0 0 0 0 ${hex(vein)[1]}  0 0 0 0 ${hex(vein)[2]}  .22 0 0 0 -.06" result="cloud"/>
        <feFlood flood-color="${base}" result="bg"/><feComposite in="cloud" in2="bg" operator="over" result="b2"/><feComposite in="vb" in2="b2" operator="over"/>
      </filter>`;
    case 'plaster': return `
      <filter id="f" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.0025" numOctaves="4" seed="12" result="lo"/>
        <feColorMatrix in="lo" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -.3 0 0 0 .17" result="sh"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="1" result="gr"/>
        <feColorMatrix in="gr" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -.25 0 0 0 .16" result="grain"/>
        <feFlood flood-color="${base}" result="bg"/><feComposite in="sh" in2="bg" operator="over" result="b2"/><feComposite in="grain" in2="b2" operator="over"/>
      </filter>`;
    case 'concrete': return `
      <filter id="f" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="5" seed="21" result="lo"/>
        <feColorMatrix in="lo" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -.45 0 0 0 .26" result="sh"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="1" seed="8" result="sp"/>
        <feComponentTransfer in="sp" result="dots"><feFuncA type="discrete" tableValues="0 0 0 0 0 0 0 0 0 .5"/></feComponentTransfer>
        <feColorMatrix in="dots" type="matrix" values="0 0 0 0 .3 0 0 0 0 .3 0 0 0 0 .3 0 0 0 .6 0" result="d2"/>
        <feFlood flood-color="${base}" result="bg"/><feComposite in="sh" in2="bg" operator="over" result="b2"/><feComposite in="d2" in2="b2" operator="over"/>
      </filter>`;
    case 'wood': return `
      <filter id="f" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="turbulence" baseFrequency="0.0009 0.018" numOctaves="4" seed="31" result="g"/>
        <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.3 0 0 0 .55" result="rings"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.002 0.45" numOctaves="2" seed="8" result="fib"/>
        <feColorMatrix in="fib" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -.7 0 0 0 .4" result="fibers"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.0006 0.006" numOctaves="3" seed="6" result="g2"/>
        <feColorMatrix in="g2" type="matrix" values="0 0 0 0 ${hex(light)[0]}  0 0 0 0 ${hex(light)[1]}  0 0 0 0 ${hex(light)[2]}  1 0 0 0 -.4" result="hl"/>
        <feFlood flood-color="${base}" result="bg"/><feComposite in="hl" in2="bg" operator="over" result="b2"/><feComposite in="rings" in2="b2" operator="over" result="b3"/><feComposite in="fibers" in2="b3" operator="over"/>
      </filter>`;
    case 'velvet': return `
      <filter id="f" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.0016 0.0026" numOctaves="3" seed="14" result="n"/>
        <feDiffuseLighting in="n" surfaceScale="70" diffuseConstant="1.1" lighting-color="#ffffff" result="lit"><feDistantLight azimuth="235" elevation="38"/></feDiffuseLighting>
        <feColorMatrix in="lit" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.3 0 0 0 .85" result="sh"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="3" result="nap"/>
        <feColorMatrix in="nap" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .12 0 0 0 -.03" result="nap2"/>
        <feFlood flood-color="${base}" result="bg"/><feComposite in="sh" in2="bg" operator="over" result="b2"/><feComposite in="nap2" in2="b2" operator="over"/>
      </filter>`;
    case 'satin': return `
      <filter id="f" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.0011 0.003" numOctaves="2" seed="19" result="n"/>
        <feDiffuseLighting in="n" surfaceScale="90" diffuseConstant="1.15" lighting-color="#ffffff" result="dif"><feDistantLight azimuth="225" elevation="40"/></feDiffuseLighting>
        <feColorMatrix in="dif" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.4 0 0 0 .9" result="sh"/>
        <feColorMatrix in="dif" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.2 0 0 0 -1.55" result="hi"/>
        <feGaussianBlur in="hi" stdDeviation="3" result="hib"/>
        <feFlood flood-color="${base}" result="bg"/><feComposite in="sh" in2="bg" operator="over" result="b2"/><feComposite in="hib" in2="b2" operator="over"/>
      </filter>`;
    case 'batik': return null;
  }
}

function batikPattern(base) {
  const a = shade(base, .12), b = tintc(base, .3);
  return `<defs><pattern id="bp" width="220" height="220" patternUnits="userSpaceOnUse">
    <g fill="none" stroke="${a}" stroke-width="3" opacity=".55">
      <circle cx="110" cy="110" r="42"/><circle cx="110" cy="110" r="22"/>
      ${[0, 45, 90, 135, 180, 225, 270, 315].map((d) => `<ellipse cx="110" cy="52" rx="12" ry="22" transform="rotate(${d} 110 110)"/>`).join('')}
      <path d="M0,0 q55,30 110,0 t110,0 M0,220 q55,-30 110,0 t110,0" stroke-dasharray="2 9"/></g>
    <g fill="${a}" opacity=".45">${[[0, 0], [220, 0], [0, 220], [220, 220]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16"/>`).join('')}</g></pattern>
    <filter id="crk"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter></defs>
    <rect width="100%" height="100%" fill="${base}"/><rect width="100%" height="100%" fill="url(#bp)" filter="url(#crk)"/>`;
}

export function surfaceHTML(name, tint) {
  const s = SURFACES[name];
  const base = s.base || tint;
  const W = 1600, H = 2000;
  const inner = s.kind === 'batik'
    ? batikPattern(base) + `<rect width="100%" height="100%" filter="url(#f2)" opacity=".5"/><filter id="f2">${filterFor('linen', base).replace(/<\/?filter[^>]*>/g, '')}</filter>`
    : `<defs>${filterFor(s.kind, base, s.vein || '#999999')}</defs><rect width="100%" height="100%" filter="url(#f)"/>`;
  const blur = s.kind === 'satin' || s.kind === 'velvet' ? 'filter:blur(2.5px);transform:scale(1.02)' : '';
  return `<!doctype html><html><body style="margin:0;width:${W}px;height:${H}px;overflow:hidden"><svg width="${W}" height="${H}" style="display:block;${blur}">${inner}</svg></body></html>`;
}

const CACHE = path.join(STUDIO_ROOT, 'out', 'surfaces');
export function surfacePath(name, tint) {
  const key = `${name}${SURFACES[name].base ? '' : '-' + tint.replace('#', '')}`;
  return path.join(CACHE, key + '.jpg');
}

/** Renders a surface if not cached. `page` is a Playwright page. */
export async function ensureSurface(page, name, tint) {
  const out = surfacePath(name, tint);
  if (fs.existsSync(out)) return out;
  fs.mkdirSync(CACHE, { recursive: true });
  const f = out.replace('.jpg', '.html');
  fs.writeFileSync(f, surfaceHTML(name, tint));
  await page.setViewportSize({ width: 1600, height: 2000 });
  await page.goto('file://' + f);
  await page.screenshot({ path: out, type: 'jpeg', quality: 92 });
  return out;
}

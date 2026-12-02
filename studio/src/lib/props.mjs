// Stationery props for mockup scenes. All return SVG drawn around the origin.
import * as O from './orn.mjs';
import { rng, id, f } from './rng.mjs';
import { shade, tintc } from './surfaces.mjs';

const rad = (d) => (d * Math.PI) / 180;

/** Envelope (back view). open=true shows the flap raised with a patterned liner. Origin = top-left of body. */
export function envelope({ w = 760, h = 540, color = '#efe6d8', liner = '#c98580', pattern = 'floral', open = true, flapH = null }) {
  const g = id('eg'), lp = id('lp'), sh = shade(color, .1), hi = tintc(color, .35);
  const fh = flapH || h * .62;
  const pat = {
    dots: `<circle cx="10" cy="10" r="3.2" fill="${tintc(liner, .55)}"/>`,
    stripes: `<rect width="10" height="20" fill="${tintc(liner, .45)}"/>`,
    floral: `<g transform="translate(10,10)">${O.blossom({ r: 6, color: tintc(liner, .6), center: tintc(liner, .2) })}</g>`,
    geo: `<g transform="translate(10,10)">${O.star8({ r: 7, color: tintc(liner, .55), sw: 1, inner: false })}</g>`,
    solid: '',
  }[pattern] || '';
  let out = `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".55" stop-color="${color}"/><stop offset="1" stop-color="${sh}"/></linearGradient>
   <pattern id="${lp}" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="scale(1.6) rotate(20)"><rect width="20" height="20" fill="${liner}"/>${pat}</pattern></defs>`;
  if (open) {
    out += `<path d="M0,0 L${w / 2},${-fh} L${w},0Z" fill="${color}"/><path d="M14,0 L${w / 2},${-fh + 16} L${w - 14},0Z" fill="url(#${lp})"/>`;
  }
  out += `<rect x="0" y="0" width="${w}" height="${h}" rx="3" fill="url(#${g})"/>
   <path d="M0,${h} L${w * .5},${h * .42} L${w},${h}" fill="none" stroke="${sh}" stroke-width="1.4" opacity=".7"/>
   <path d="M0,0 L${w * .42},${h * .52} M${w},0 L${w * .58},${h * .52}" fill="none" stroke="${sh}" stroke-width="1.2" opacity=".55"/>`;
  if (!open) out += `<path d="M0,0 L${w / 2},${h * .55} L${w},0" fill="${color}" stroke="${sh}" stroke-width="1.2"/>`;
  return out;
}

/** Wax seal with embossed mark. */
export function seal({ r = 60, color = '#9c3b3b', mark = 'S', font = 'Cinzel', seed = 3 }) {
  const R = rng(seed), g = id('sg'), g2 = id('sg2');
  let d = '';
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * 360, rr = r * (1 + (R() - .5) * .14 + (i % 7 === 0 ? .06 : 0));
    d += `${i ? 'L' : 'M'}${f(rr * Math.cos(rad(a)))},${f(rr * Math.sin(rad(a)))}`;
  }
  const dark = shade(color, .45), light = tintc(color, .35);
  return `<defs><radialGradient id="${g}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${light}"/><stop offset=".5" stop-color="${color}"/><stop offset="1" stop-color="${dark}"/></radialGradient>
   <radialGradient id="${g2}" cx=".6" cy=".65" r=".7"><stop offset="0" stop-color="${tintc(color, .1)}"/><stop offset="1" stop-color="${shade(color, .25)}"/></radialGradient></defs>
   <path d="${d}Z" fill="url(#${g})"/>
   <circle r="${r * .7}" fill="url(#${g2})"/>
   <circle r="${r * .7}" fill="none" stroke="${dark}" stroke-width="3" opacity=".6"/>
   <circle r="${r * .7}" fill="none" stroke="${light}" stroke-width="1.5" opacity=".5" transform="translate(1.5,1.5)"/>
   <text y="${r * .26}" text-anchor="middle" font-family="${font}" font-size="${r * .78}" fill="${light}" opacity=".7" transform="translate(1.2,1.2)">${mark}</text>
   <text y="${r * .26}" text-anchor="middle" font-family="${font}" font-size="${r * .78}" fill="${dark}" opacity=".85">${mark}</text>`;
}

/** Silk ribbon following a quadratic curve from p0 to p2 via p1. */
export function ribbon({ p0 = [0, 0], p1 = [300, 80], p2 = [600, 0], w = 34, color = '#d9b3a9', tails = true }) {
  const g = id('rb');
  const pts = [], n = 40;
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]), dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    const L = Math.hypot(dx, dy) || 1;
    pts.push([x, y, -dy / L, dx / L]);
  }
  const a = pts.map(([x, y, nx, ny]) => `${f(x + nx * w / 2)},${f(y + ny * w / 2)}`);
  const b = pts.slice().reverse().map(([x, y, nx, ny]) => `${f(x - nx * w / 2)},${f(y - ny * w / 2)}`);
  const end = pts[n], st = pts[0];
  const vEnd = tails ? `${f(end[0] - end[3] * w * .0 - (end[2] === 0 ? 0 : 0))},${f(end[1])}` : '';
  const dark = shade(color, .28), light = tintc(color, .5);
  // highlight line along the middle
  const mid = pts.map(([x, y, nx, ny]) => `${f(x + nx * w * .12)},${f(y + ny * w * .12)}`).join(' ');
  return `<defs><linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="${p0[0]}" y1="${p0[1] - w}" x2="${p0[0]}" y2="${p0[1] + w}"><stop offset="0" stop-color="${dark}"/><stop offset=".5" stop-color="${color}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>
   <polygon points="${a.join(' ')} ${b.join(' ')}" fill="${color}"/>
   <polyline points="${mid}" fill="none" stroke="${light}" stroke-width="${f(w * .3)}" opacity=".28" stroke-linecap="round"/>
   <polyline points="${a.join(' ')}" fill="none" stroke="${dark}" stroke-width="1.6" opacity=".45"/>
   <polyline points="${b.join(' ')}" fill="none" stroke="${dark}" stroke-width="1.6" opacity=".45"/>
   ${tails ? `<path d="M${f(end[0] + end[2] * w / 2)},${f(end[1] + end[3] * w / 2)} L${f(end[0] - end[3] * w * .0 - end[2] * 0)},${f(end[1])} L${f(end[0] - end[2] * w / 2)},${f(end[1] - end[3] * w / 2)}" fill="none"/>` : ''}`;
}

export function pearls({ n = 9, spread = 120, r = 9, seed = 2, color = '#f6f1ea' }) {
  const R = rng(seed), g = id('pg');
  let out = `<defs><radialGradient id="${g}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="${color}"/><stop offset="1" stop-color="${shade(color, .28)}"/></radialGradient></defs>`;
  for (let i = 0; i < n; i++) {
    const x = R.range(-spread, spread), y = R.range(-spread * .6, spread * .6), rr = r * R.range(.75, 1.25);
    out += `<circle cx="${f(x + 2)}" cy="${f(y + 3)}" r="${f(rr)}" fill="#000" opacity=".18" filter="url(#psh)"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="url(#${g})"/>`;
  }
  return `<defs><filter id="psh"><feGaussianBlur stdDeviation="2.5"/></filter></defs>` + out;
}

export function paperClip({ color = '#c7a466', len = 120 }) {
  const g = id('cg');
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(color, .25)}"/><stop offset=".5" stop-color="${tintc(color, .55)}"/><stop offset="1" stop-color="${shade(color, .2)}"/></linearGradient></defs>
   <path d="M0,${len * .75} L0,${len * .12} A14,14 0 0 1 28,${len * .12} L28,${len * .9} A20,20 0 0 1 -12,${len * .9} L-12,${len * .2}" fill="none" stroke="url(#${g})" stroke-width="5" stroke-linecap="round"/>`;
}

export function pen({ color = '#1d1d1f', metal = '#c7a466', len = 420 }) {
  const g = id('pn'), m = id('pm');
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tintc(color, .35)}"/><stop offset=".35" stop-color="${color}"/><stop offset="1" stop-color="${shade(color, .5)}"/></linearGradient>
   <linearGradient id="${m}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tintc(metal, .6)}"/><stop offset=".5" stop-color="${metal}"/><stop offset="1" stop-color="${shade(metal, .35)}"/></linearGradient></defs>
   <path d="M0,-11 L${len * .78},-13 L${len * .78},13 L0,11 Q-10,0 0,-11Z" fill="url(#${g})"/>
   <rect x="${len * .52}" y="-14" width="10" height="28" fill="url(#${m})"/>
   <path d="M${len * .1},-14 L${len * .48},-16 L${len * .48},-12 L${len * .1},-10Z" fill="url(#${m})"/>
   <path d="M${len * .78},-13 L${len * .9},-8 L${len},0 L${len * .9},8 L${len * .78},13Z" fill="url(#${m})"/>
   <line x1="${len * .82}" y1="0" x2="${len * .98}" y2="0" stroke="${shade(metal, .5)}" stroke-width="1"/>`;
}

export function twine({ len = 700, color = '#b38f6a', seed = 4, wave = 30 }) {
  const R = rng(seed);
  let d = 'M0,0';
  for (let x = 60; x <= len; x += 60) d += ` Q${x - 30},${f(R.range(-wave, wave))} ${x},${f(R.range(-wave * .3, wave * .3))}`;
  return `<path d="${d}" fill="none" stroke="${shade(color, .3)}" stroke-width="5" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="3.6" stroke-dasharray="5 3" stroke-linecap="round"/><path d="${d}" transform="translate(0,-1)" fill="none" stroke="${tintc(color, .4)}" stroke-width="1" stroke-dasharray="3 5"/>`;
}

export function driedFlowers({ seed = 5, colors = ['#d8c3a0', '#b89a76', '#e9dcc4', '#9c8a73'] }) {
  const R = rng(seed);
  let out = '';
  for (let i = 0; i < 7; i++) {
    const a = -100 + i * 10 + R.range(-6, 6), L = R.range(240, 360);
    const x2 = L * Math.cos(rad(a)), y2 = L * Math.sin(rad(a));
    out += `<path d="M0,0 Q${f(x2 * .5 + R.range(-20, 20))},${f(y2 * .5)} ${f(x2)},${f(y2)}" stroke="#a08a6c" stroke-width="2" fill="none"/>`;
    const c = R.pick(colors);
    if (i % 3 === 0) out += `<ellipse cx="${f(x2)}" cy="${f(y2)}" rx="16" ry="26" transform="rotate(${f(a + 90)} ${f(x2)} ${f(y2)})" fill="${tintc(c, .3)}" filter="url(#fluff)"/>`;
    else if (i % 3 === 1) { for (let k = 0; k < 8; k++) out += `<ellipse cx="${f(x2 - k * 7 * Math.cos(rad(a)))}" cy="${f(y2 - k * 7 * Math.sin(rad(a)))}" rx="5" ry="7" fill="${c}"/>`; }
    else out += `<g transform="translate(${f(x2)},${f(y2)})">${O.blossom({ r: 14, petals: 6, color: c, center: shade(c, .3), seed: i })}</g>`;
  }
  return `<defs><filter id="fluff"><feTurbulence baseFrequency=".25" numOctaves="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="10"/><feGaussianBlur stdDeviation="1.2"/></filter></defs>` + out;
}

export function tealight({ r = 46 }) {
  const g = id('tl');
  return `<defs><radialGradient id="${g}"><stop offset="0" stop-color="#ffe7a8" stop-opacity=".85"/><stop offset="1" stop-color="#ffe7a8" stop-opacity="0"/></radialGradient></defs>
   <circle r="${r * 2.6}" fill="url(#${g})"/><circle r="${r}" fill="#d5d5d2" stroke="#9c9c98" stroke-width="2"/><circle r="${r * .86}" fill="#f7f3ea"/>
   <circle r="3" fill="#3b3028"/><ellipse cx="0" cy="-7" rx="6" ry="12" fill="#ffd36e"/><ellipse cx="0" cy="-5" rx="3" ry="6" fill="#fff6d8"/>`;
}

export function tassel({ color = '#c9a35f', len = 220 }) {
  let s = '';
  for (let i = -8; i <= 8; i++) s += `<path d="M${i * 1.6},30 Q${i * 3},${len * .6} ${i * 3.6},${len}" stroke="${i % 2 ? shade(color, .2) : tintc(color, .25)}" stroke-width="2.4" fill="none"/>`;
  return `<path d="M0,-120 C30,-80 -30,-40 0,0" stroke="${color}" stroke-width="3" fill="none"/>${s}<rect x="-16" y="0" width="32" height="34" rx="6" fill="${shade(color, .1)}"/><rect x="-16" y="12" width="32" height="5" fill="${tintc(color, .4)}"/>`;
}

export function ringGold({ r = 34, color = '#c9a35f' }) {
  const g = id('rg');
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tintc(color, .6)}"/><stop offset=".5" stop-color="${color}"/><stop offset="1" stop-color="${shade(color, .35)}"/></linearGradient></defs>
   <ellipse rx="${r}" ry="${r * .9}" fill="none" stroke="url(#${g})" stroke-width="9"/><path d="M-10,${-r - 4} L0,${-r - 20} L10,${-r - 4} L0,${-r + 4}Z" fill="#eef4f8" stroke="#b9c3c9"/>`;
}

export function satinBow({ color = '#e3b1aa', s = 1 }) {
  return `<g filter="url(#wcp)">${O.bow({ s, color, dark: shade(color, .2) })}</g><defs><filter id="wcp"><feTurbulence baseFrequency=".02" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter></defs>`;
}

/** Small coordinating details card. */
export function detailCard({ w = 300, h = 420, paper = '#fbf6ef', ink = '#5b4a3a', font = 'Cormorant Garamond', label = 'Kindly Reply' }) {
  return `<rect width="${w}" height="${h}" fill="${paper}"/><rect x="16" y="16" width="${w - 32}" height="${h - 32}" fill="none" stroke="${ink}" stroke-width="1" opacity=".5"/>
   <text x="${w / 2}" y="${h * .42}" text-anchor="middle" font-family="${font}" font-size="30" fill="${ink}">${label}</text>
   <line x1="${w * .25}" y1="${h * .52}" x2="${w * .75}" y2="${h * .52}" stroke="${ink}" opacity=".5"/>
   <text x="${w / 2}" y="${h * .62}" text-anchor="middle" font-family="Jost" font-size="12" letter-spacing="4" fill="${ink}" opacity=".7">BY WHATSAPP</text>`;
}

/** Dappled leaf shadow overlay (to be blurred & multiplied). */
export function leafShadow({ seed = 7 }) {
  const R = rng(seed);
  let out = '';
  for (let i = 0; i < 7; i++) out += `<g transform="translate(${f(R.range(600, 1300))},${f(R.range(-200, 700))}) rotate(${f(R.range(100, 170))}) scale(${f(R.range(2, 3.2))})">${O.sprig({ len: 240, bend: R.range(-40, 40), n: 9, kind: R.pick(['olive', 'willow', 'eucalyptus']), colors: ['#000'], stem: '#000', sw: 3, seed: i })}</g>`;
  return out;
}

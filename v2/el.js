// Realistic element library (SVG) for the Serambi invitation, v2.
// Everything is drawn in a 540x960 design space (rendered at 2x = 1080x1920).
const W = 540, H = 960;
const TEX = (window.TEXBASE || 'tex/');

function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const PAL = {
  ivory: '#F3ECDF', linen: '#E6DBC7', sage: '#97A185', sageDeep: '#6C765A', olive: '#4E5440',
  cocoa: '#5A3D30', cocoaDeep: '#3B281F', ink: '#3B281F',
};
let UID = 0; const uid = p => p + (++UID);

function goldDefs(id) {
  return `
    <linearGradient id="${id}" x1="0" y1="0" x2="1" y2=".35">
      <stop offset="0" stop-color="#8A6B38"/><stop offset=".22" stop-color="#D9C189"/><stop offset=".36" stop-color="#F3E6BE"/>
      <stop offset=".5" stop-color="#A9894F"/><stop offset=".7" stop-color="#E4D09C"/><stop offset=".86" stop-color="#9E7F47"/>
      <stop offset="1" stop-color="#C9AE72"/>
    </linearGradient>`;
}

// ---------- paper sheet helper: fill + real texture + edge core ----------
// d: path (evenodd), returns group with texture clipped to the path
function paperShape(d, fill, o = {}) {
  const c = uid('pc'), f = uid('pf');
  const sh = o.shadow ?? [0, 8, 12, .30];
  const tx = o.tx ?? 0, ty = o.ty ?? 0, tw = o.tw || W, th = o.th || H;
  return `
  <defs><clipPath id="${c}"><path d="${d}" clip-rule="evenodd"/></clipPath>
  <filter id="${f}" filterUnits="userSpaceOnUse" x="${tx - 40}" y="${ty - 40}" width="${tw + 80}" height="${th + 80}" color-interpolation-filters="sRGB">
    <feImage href="${o.tex || TEX + 'paper.png'}" x="${tx}" y="${ty}" width="${tw}" height="${th}" preserveAspectRatio="none" result="t"/>
    <feBlend in="SourceGraphic" in2="t" mode="multiply" result="b"/>
    <feComposite in="b" in2="SourceAlpha" operator="in" result="p"/>
    <feDropShadow in="p" dx="0" dy="1" stdDeviation="1" flood-color="#2a1b10" flood-opacity="${sh[3] ? .25 : 0}" result="p2"/>
    <feDropShadow in="p2" dx="${sh[0]}" dy="${sh[1]}" stdDeviation="${sh[2] || .01}" flood-color="#2a1b10" flood-opacity="${sh[3]}"/>
  </filter></defs>
  <g filter="url(#${f})">
    <path d="${d}" fill="${fill}" fill-rule="evenodd"/>
    <g clip-path="url(#${c})">
      ${o.light !== false ? `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" fill="url(#litg)"/>` : ''}
      ${o.inner || ''}
    </g>
    ${o.edge ? `<path d="${o.edge}" fill="none" stroke="rgba(255,252,244,.7)" stroke-width="1.2"/>` : ''}
  </g>`;
}
const LIGHTDEF = `<linearGradient id="litg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="420" y2="960"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#2a1b10" stop-opacity=".10"/></linearGradient>`;

// ---------- arch geometry ----------
function archOpen(cx, by, w, h) {
  const l = cx - w / 2, r = cx + w / 2, top = by - h, sy = top + w * 0.66;
  return `M${l} ${by} L${l} ${sy} C${l} ${sy - w * 0.36} ${cx - w * 0.06} ${top + w * 0.16} ${cx} ${top}` +
    ` C${cx + w * 0.06} ${top + w * 0.16} ${r} ${sy - w * 0.36} ${r} ${sy} L${r} ${by}`;
}
const arch = (cx, by, w, h) => archOpen(cx, by, w, h) + ' Z';

// One arch layer (full sheet with arch cut out), as standalone SVG.
function archLayerSVG({ w, h, fill, perf, foil, depth = 1, motif, gild }) {
  const by = H + 40, hole = arch(W / 2, by, w, h);
  const d = `M-60 -60 H${W + 60} V${H + 60} H-60 Z ${hole}`;
  let inner = '';
  if (perf) {
    const p = archOpen(W / 2, by, w + perf.off * 2, h + perf.off * 1.4);
    inner += `<path d="${p}" fill="none" stroke="${perf.color}" stroke-width="${perf.size}" stroke-linecap="round" stroke-dasharray="0 ${perf.gap}"/>`;
    if (perf.second) {
      const p2 = archOpen(W / 2, by, w + perf.off * 3.6, h + perf.off * 2.5);
      inner += `<path d="${p2}" fill="none" stroke="${perf.color}" stroke-width="${perf.size * .55}" stroke-linecap="round" stroke-dasharray="0 ${perf.gap * .5}"/>`;
    }
  }
  if (motif) inner += motif;
  let s = `<defs>${LIGHTDEF}${goldDefs('g1')}</defs>`;
  s += paperShape(d, fill, { shadow: [0, 6 + depth * 3, 9 + depth * 4, .34], edge: archOpen(W / 2, by, w, h), inner, tx: -60, ty: -60, tw: W + 120, th: H + 120 });
  if (foil) s += `<path d="${archOpen(W / 2, by, w - 7, h - 5)}" fill="none" stroke="url(#g1)" stroke-width="1.5"/>`;
  if (gild) s += `<path d="${archOpen(W / 2, by, w, h)}" fill="none" stroke="url(#g1)" stroke-width="1.6"/>`;
  return svg(s);
}
function svg(inner, w = W, h = H, extra = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" ${extra}>${inner}</svg>`;
}

// ---------- bunga cengkih ----------
function cengkih(x, y, s, fill, rot = 45) {
  let p = '';
  for (let i = 0; i < 4; i++) p += `<path d="M0 0 C${s * .35} ${-s * .35} ${s * .25} ${-s * .9} 0 ${-s} C${-s * .25} ${-s * .9} ${-s * .35} ${-s * .35} 0 0Z" transform="rotate(${i * 90})"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${rot})" fill="${fill}">${p}<circle r="${s * .14}"/></g>`;
}

// ---------- WAX SEAL (height-map lit) ----------
function blob(seed, cx, cy, rx, ry, amp = .06, n = 52) {
  const R = rng(seed); const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    const k = 1 + (R() - .35) * amp * (i % 4 === 0 ? 2.6 : 1) + Math.sin(a * 3 + seed) * amp * .4;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  let d = `M${(pts[n - 1][0] + pts[0][0]) / 2} ${(pts[n - 1][1] + pts[0][1]) / 2} `;
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; d += `Q${p[0]} ${p[1]} ${(p[0] + q[0]) / 2} ${(p[1] + q[1]) / 2} `; }
  return d + 'Z';
}
function sealSVG({ size = 300, mono = ['F', 'A'], seed = 4, tone = 'gold' }) {
  const S = 300, cx = 150, cy = 150, r = 100;
  const col = tone === 'gold' ? '#B8975A' : '#8E987C';
  const f = uid('sf'), m = uid('sm');
  const outer = blob(seed, cx, cy, r * 1.17, r * 1.13, .07);
  const R = rng(seed + 3);
  let bubbles = '';
  for (let i = 0; i < 9; i++) { const a = R() * 6.28, rr = r * (1.0 + R() * .1); bubbles += `<circle cx="${cx + Math.cos(a) * rr}" cy="${cy + Math.sin(a) * rr}" r="${1 + R() * 2.2}" fill="#6a6a6a"/>`; }
  let wreath = '';
  const n = 30;
  for (let i = 0; i < n; i++) {
    if (Math.abs(i - n / 2) < 1.6) continue;
    const a = Math.PI / 2 + (i / n) * Math.PI * 2, x = cx + Math.cos(a) * r * .7, y = cy + Math.sin(a) * r * .7;
    wreath += `<ellipse cx="${x}" cy="${y}" rx="${r * .07}" ry="${r * .026}" transform="rotate(${a * 180 / Math.PI + (i % 2 ? 38 : -38)} ${x} ${y})" fill="#e6e6e6"/>`;
  }
  wreath += cengkih(cx, cy + r * .7, r * .07, '#ececec', 45);
  const height = `
    <path d="${outer}" fill="#7d7d7d" filter="url(#${f}-b5)"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${r * .93}" ry="${r * .93}" fill="#a2a2a2" filter="url(#${f}-b2)"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${r * .86}" ry="${r * .86}" fill="none" stroke="#dcdcdc" stroke-width="5" filter="url(#${f}-b1)"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${r * .8}" ry="${r * .8}" fill="#9a9a9a"/>
    ${wreath}
    <text x="${cx - r * .2}" y="${cy - r * .02}" font-family="Cormorant Garamond" font-style="italic" font-weight="500" font-size="${r * .62}" fill="#f0f0f0" text-anchor="middle" filter="url(#${f}-b05)">${mono[0]}</text>
    <text x="${cx}" y="${cy + r * .16}" font-family="Cormorant Garamond" font-style="italic" font-size="${r * .26}" fill="#e0e0e0" text-anchor="middle">&amp;</text>
    <text x="${cx + r * .22}" y="${cy + r * .48}" font-family="Cormorant Garamond" font-style="italic" font-weight="500" font-size="${r * .62}" fill="#f0f0f0" text-anchor="middle" filter="url(#${f}-b05)">${mono[1]}</text>
    ${bubbles}`;
  const s = `
  <defs>
    <filter id="${f}-b5" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter>
    <filter id="${f}-b2"><feGaussianBlur stdDeviation="2.4"/></filter>
    <filter id="${f}-b1"><feGaussianBlur stdDeviation="1.2"/></filter>
    <filter id="${f}-b05"><feGaussianBlur stdDeviation=".6"/></filter>
    <filter id="${f}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feColorMatrix in="SourceGraphic" type="luminanceToAlpha" result="h0"/>
      <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="${seed}" result="tn"/>
      <feColorMatrix in="tn" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .022 0" result="tna"/>
      <feComposite in="h0" in2="tna" operator="arithmetic" k2="1" k3="1" result="h1"/>
      <feGaussianBlur in="h1" stdDeviation="1.1" result="h"/>
      <feDiffuseLighting in="h" surfaceScale="9" diffuseConstant="1.05" lighting-color="#ffffff" result="diff"><feDistantLight azimuth="230" elevation="48"/></feDiffuseLighting>
      <feSpecularLighting in="h" surfaceScale="9" specularConstant="1.15" specularExponent="22" lighting-color="#fff6df" result="spec"><feDistantLight azimuth="230" elevation="52"/></feSpecularLighting>
      <feFlood flood-color="${col}" result="c"/>
      <feComposite in="c" in2="diff" operator="arithmetic" k1="1.22" result="sh"/>
      <feComposite in="sh" in2="spec" operator="arithmetic" k2="1" k3="${tone === 'gold' ? .85 : .5}"/>
    </filter>
    <mask id="${m}"><path d="${outer}" fill="#fff"/></mask>
    <filter id="${f}-ds" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="2" dy="7" stdDeviation="7" flood-color="#2a1b10" flood-opacity=".45"/></filter>
  </defs>
  <g filter="url(#${f}-ds)"><g mask="url(#${m})"><g filter="url(#${f})"><rect width="${S}" height="${S}" fill="#000"/>${height}</g></g></g>`;
  return svg(s, S, S);
}

// ---------- melati (jasmine sambac) ----------
function melati(x, y, r, rot = 0, o = {}) {
  const g = uid('mg');
  let s = `<defs><radialGradient id="${g}" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#E9E2C8"/><stop offset=".35" stop-color="#FBF8EE"/><stop offset="1" stop-color="#FFFFFF"/></radialGradient>
    <radialGradient id="${g}b" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#DCD3B4"/><stop offset=".4" stop-color="#F3EEDF"/><stop offset="1" stop-color="#FAF7EE"/></radialGradient></defs>`;
  const petal = (rr, w, fill) => `M0 0 C${rr * w} ${-rr * .15} ${rr * (w + .12)} ${-rr * .85} 0 ${-rr} C${-rr * (w + .12)} ${-rr * .85} ${-rr * w} ${-rr * .15} 0 0Z`;
  const R = rng(Math.floor(x * 13 + y * 7));
  let back = '', mid = '', front = '';
  const n1 = 7;
  for (let i = 0; i < n1; i++) back += `<path d="${petal(r, .36)}" fill="url(#${g}b)" stroke="rgba(140,125,95,.35)" stroke-width=".5" transform="rotate(${i * 360 / n1 + R() * 8})"/>`;
  for (let i = 0; i < 6; i++) mid += `<path d="${petal(r * .78, .38)}" fill="url(#${g})" stroke="rgba(140,125,95,.3)" stroke-width=".45" transform="rotate(${i * 60 + 25 + R() * 10})"/>`;
  for (let i = 0; i < 5; i++) front += `<path d="${petal(r * .48, .42)}" fill="url(#${g})" stroke="rgba(140,125,95,.32)" stroke-width=".4" transform="rotate(${i * 72 + 10 + R() * 10})"/>`;
  s += `<g transform="translate(${x} ${y}) rotate(${rot}) scale(1 ${o.squash || 1})" filter="url(#softsh)">${back}${mid}${front}<circle r="${r * .1}" fill="#E8DDB0"/></g>`;
  return s;
}
function melatiBud(x, y, r, rot = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#softsh)">
    <path d="M0 0 C${r * .5} ${-r * .4} ${r * .45} ${-r * 1.5} 0 ${-r * 2.1} C${-r * .45} ${-r * 1.5} ${-r * .5} ${-r * .4} 0 0Z" fill="#FBF6EA" stroke="rgba(150,130,100,.4)" stroke-width=".5"/>
    <path d="M${-r * .32} ${-r * 1.2} Q0 ${-r * 1.9} ${r * .1} ${-r * 2.05}" stroke="rgba(160,140,110,.35)" fill="none" stroke-width=".5"/>
    <path d="M0 ${r * .5} C${r * .45} ${r * .2} ${r * .35} ${-r * .3} ${r * .1} ${-r * .35} L0 ${r * .1} L${-r * .1} ${-r * .35} C${-r * .35} ${-r * .3} ${-r * .45} ${r * .2} 0 ${r * .5}Z" fill="#7F8A62"/>
    <path d="M0 ${r * .5} L0 ${r * 1.6}" stroke="#7F8A62" stroke-width="${r * .18}"/></g>`;
}

// ---------- olive / sage leaf sprig ----------
function leafSprig(seed, x, y, len, ang, o = {}) {
  const R = rng(seed), g = uid('lg'), sc = o.scale || 1;
  let s = `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${o.c1 || '#A5AE92'}"/><stop offset="1" stop-color="${o.c2 || '#66704F'}"/></linearGradient></defs>`;
  const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
  const bend = (R() - .5) * len * .3, mx = (x + ex) / 2 + Math.cos(ang + 1.57) * bend, my = (y + ey) / 2 + Math.sin(ang + 1.57) * bend;
  const pt = t => [(1 - t) ** 2 * x + 2 * (1 - t) * t * mx + t * t * ex, (1 - t) ** 2 * y + 2 * (1 - t) * t * my + t * t * ey];
  let leaves = '';
  const n = o.leaves || 11;
  for (let i = 0; i < n; i++) {
    const t = .12 + .88 * i / n, [px, py] = pt(t), side = i % 2 ? 1 : -1;
    const la = ang + side * (.55 + R() * .35), ll = (18 + R() * 10) * sc * (1.15 - t * .35), lw = ll * .26;
    const lx = px + Math.cos(la) * ll / 2, ly = py + Math.sin(la) * ll / 2, deg = la * 180 / Math.PI;
    leaves += `<g transform="translate(${lx} ${ly}) rotate(${deg})"><path d="M${-ll / 2} 0 C${-ll * .2} ${-lw} ${ll * .25} ${-lw} ${ll / 2} 0 C${ll * .25} ${lw} ${-ll * .2} ${lw} ${-ll / 2} 0Z" fill="url(#${g})"/>
      <path d="M${-ll / 2} 0 L${ll * .45} 0" stroke="rgba(235,238,220,.55)" stroke-width=".5"/></g>`;
  }
  const tip = `<g transform="translate(${ex} ${ey}) rotate(${ang * 180 / Math.PI})"><path d="M0 0 C6 -4 14 -3 18 0 C14 3 6 4 0 0Z" fill="url(#${g})"/></g>`;
  s += `<g filter="url(#softsh)"><path d="M${x} ${y} Q${mx} ${my} ${ex} ${ey}" stroke="#6E6A4C" stroke-width="${1.4 * sc}" fill="none" stroke-linecap="round"/>${leaves}${tip}</g>`;
  return s;
}

// ---------- gypsophila ----------
function gyps(seed, x, y, len, ang, o = {}) {
  const R = rng(seed), sc = o.scale || 1, stem = '#7E8566';
  let out = '';
  const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
  const bend = (R() - .5) * len * .25, mx = (x + ex) / 2 + Math.cos(ang + 1.57) * bend, my = (y + ey) / 2 + Math.sin(ang + 1.57) * bend;
  out += `<path d="M${x} ${y} Q${mx} ${my} ${ex} ${ey}" stroke="${stem}" stroke-width="${1.2 * sc}" fill="none" stroke-linecap="round"/>`;
  const pt = t => [(1 - t) ** 2 * x + 2 * (1 - t) * t * mx + t * t * ex, (1 - t) ** 2 * y + 2 * (1 - t) * t * my + t * t * ey];
  const fl = [];
  const nB = o.branches || 8;
  for (let i = 0; i < nB; i++) {
    const t = .3 + .7 * i / nB, [bx, by] = pt(t), side = i % 2 ? 1 : -1;
    const ba = ang + side * (.35 + R() * .55), bl = len * (.15 + R() * .18) * (1.1 - t * .4);
    const bx2 = bx + Math.cos(ba) * bl, by2 = by + Math.sin(ba) * bl;
    out += `<path d="M${bx} ${by} L${bx2} ${by2}" stroke="${stem}" stroke-width="${.7 * sc}"/>`;
    const nS = 2 + Math.floor(R() * 3);
    for (let j = 0; j < nS; j++) {
      const sa = ba + (R() - .5) * 1.6, sl = bl * (.25 + R() * .35), sx = bx2 + Math.cos(sa) * sl, sy = by2 + Math.sin(sa) * sl;
      out += `<path d="M${bx2} ${by2} L${sx} ${sy}" stroke="${stem}" stroke-width="${.45 * sc}"/>`;
      for (let k = 0; k < 2 + R() * 4; k++) fl.push([sx + (R() - .5) * 7 * sc, sy + (R() - .5) * 7 * sc, (1.5 + R() * 1.5) * sc]);
    }
  }
  for (let k = 0; k < 5; k++) fl.push([ex + (R() - .5) * 8 * sc, ey + (R() - .5) * 8 * sc, (1.6 + R() * 1.5) * sc]);
  for (const [fx, fy, r] of fl) out += `<circle cx="${fx}" cy="${fy}" r="${r}" fill="url(#floret)"/>`;
  return `<g filter="url(#softsh)">${out}</g>`;
}

// ---------- pearls ----------
function pearl(x, y, r) {
  return `<g filter="url(#pearlsh)"><circle cx="${x}" cy="${y}" r="${r}" fill="url(#pearlg)"/>
    <ellipse cx="${x - r * .32}" cy="${y - r * .36}" rx="${r * .28}" ry="${r * .18}" fill="#fff" opacity=".9" transform="rotate(-35 ${x - r * .32} ${y - r * .36})"/>
    <circle cx="${x + r * .25}" cy="${y + r * .3}" r="${r * .55}" fill="url(#pearlIri)" opacity=".35"/></g>`;
}

// ---------- satin ribbon (straight run with sheen) ----------
function ribbonStrip(x1, y1, x2, y2, w, color = 'sage') {
  const g = uid('rg');
  const c = color === 'sage' ? ['#5F684D', '#8F9A78', '#C8D0B5', '#909B7A', '#6E785A', '#AEB898', '#5F684D'] : ['#C9BDA4', '#EDE5D4', '#FFFDF6', '#E6DCC8', '#D5C8AF', '#F4EDDF', '#C9BDA4'];
  const ang = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(ang) * w / 2, ny = Math.cos(ang) * w / 2;
  return `<defs><linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="${x1 + nx}" y1="${y1 + ny}" x2="${x1 - nx}" y2="${y1 - ny}">
    ${c.map((cc, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${cc}"/>`).join('')}</linearGradient></defs>
    <path d="M${x1 + nx} ${y1 + ny} L${x2 + nx} ${y2 + ny} L${x2 - nx} ${y2 - ny} L${x1 - nx} ${y1 - ny} Z" fill="url(#${g})" filter="url(#ribsh)"/>`;
}
function ribbonTail(x, y, len, ang, w, curl = .25) { // loose end with V-cut
  const g = uid('rt');
  const pts = [], n = 18;
  for (let i = 0; i <= n; i++) { const t = i / n, a = ang + Math.sin(t * Math.PI * 1.3) * curl; pts.push([x + Math.cos(ang) * len * t + Math.cos(a + 1.57) * Math.sin(t * 3) * 12, y + Math.sin(ang) * len * t + Math.sin(a + 1.57) * Math.sin(t * 3) * 12]); }
  const L = [], Rr = [];
  for (let i = 0; i <= n; i++) {
    const p = pts[i], q = pts[Math.min(i + 1, n)], pp = pts[Math.max(i - 1, 0)], a = Math.atan2(q[1] - pp[1], q[0] - pp[0]);
    const ww = w / 2 * (1 - .15 * Math.sin(i / n * Math.PI * 2));
    L.push([p[0] - Math.sin(a) * ww, p[1] + Math.cos(a) * ww]); Rr.push([p[0] + Math.sin(a) * ww, p[1] - Math.cos(a) * ww]);
  }
  const end = pts[n], a = Math.atan2(end[1] - pts[n - 1][1], end[0] - pts[n - 1][0]);
  const notch = [end[0] - Math.cos(a) * w * .6, end[1] - Math.sin(a) * w * .6];
  const d = 'M' + L.map(p => p.join(' ')).join(' L') + ` L${notch[0]} ${notch[1]} L` + Rr.reverse().map(p => p.join(' ')).join(' L') + 'Z';
  return `<defs><linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="${x}" y1="${y}" x2="${x + Math.cos(ang) * len}" y2="${y + Math.sin(ang) * len}">
    <stop offset="0" stop-color="#7C8766"/><stop offset=".25" stop-color="#C3CBAE"/><stop offset=".45" stop-color="#7E8968"/><stop offset=".7" stop-color="#B4BE9F"/><stop offset="1" stop-color="#6B7556"/></linearGradient></defs>
    <path d="${d}" fill="url(#${g})" filter="url(#ribsh)"/>`;
}

// common defs for organic elements
const ORGDEFS = `<defs>
  <filter id="softsh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="1.5" dy="3" stdDeviation="2.6" flood-color="#2a1b10" flood-opacity=".32"/></filter>
  <filter id="pearlsh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="1.5" dy="3" stdDeviation="2" flood-color="#2a1b10" flood-opacity=".4"/></filter>
  <filter id="ribsh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="1" dy="4" stdDeviation="3.5" flood-color="#2a1b10" flood-opacity=".35"/></filter>
  <radialGradient id="floret" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#F7F2E4"/><stop offset="1" stop-color="#D8CEB3"/></radialGradient>
  <radialGradient id="pearlg" cx=".38" cy=".35" r=".75"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#F4EFE6"/><stop offset=".8" stop-color="#D9D0C0"/><stop offset="1" stop-color="#B9AE9B"/></radialGradient>
  <radialGradient id="pearlIri" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#F3D9E0"/><stop offset="1" stop-color="#D8E8E2" stop-opacity="0"/></radialGradient>
</defs>`;

// ---------- calla lily ----------
function calla(x, y, size, rot, stemLen = 160, o = {}) {
  const g = uid('cl'), s = size / 100;
  const spathe = `M0 0 C-9 -22 -30 -52 -27 -80 C-25 -96 -9 -104 6 -106 C20 -109 36 -121 44 -138 C39 -116 33 -99 26 -88 C21 -60 11 -24 0 0Z`;
  const throat = `M-22 -82 C-18 -94 -4 -101 8 -102 C18 -103 27 -96 25 -88 C16 -84 -6 -80 -22 -82Z`;
  return `<defs>
    <linearGradient id="${g}" x1="0" y1="1" x2=".4" y2="0"><stop offset="0" stop-color="#C9CFA8"/><stop offset=".22" stop-color="#F3F1E6"/><stop offset=".6" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F6F2E6"/></linearGradient>
    <linearGradient id="${g}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5E6B45"/><stop offset=".45" stop-color="#9AA77A"/><stop offset="1" stop-color="#56623F"/></linearGradient>
    <radialGradient id="${g}t" cx=".45" cy=".6" r=".7"><stop offset="0" stop-color="#E4DCC2"/><stop offset="1" stop-color="#FBF8EF"/></radialGradient></defs>
  <g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#softsh)">
    <path d="M-3 0 C-2 ${stemLen * .5} -4 ${stemLen * .8} -2 ${stemLen} L3 ${stemLen} C4 ${stemLen * .8} 3 ${stemLen * .5} 3 0Z" fill="url(#${g}s)" transform="scale(${s * 1.3} 1)"/>
    <g transform="scale(${s})">
      <path d="${spathe}" fill="url(#${g})" stroke="rgba(150,140,110,.45)" stroke-width=".7"/>
      <path d="${throat}" fill="url(#${g}t)" opacity=".95"/>
      <path d="M-1 -62 C0 -72 3 -82 6 -92" stroke="#E2B94A" stroke-width="5.5" stroke-linecap="round" fill="none"/>
      <path d="M-1 -62 C0 -72 3 -82 6 -92" stroke="#F3D57E" stroke-width="2" stroke-linecap="round" fill="none" transform="translate(-1 0)"/>
      <path d="M-10 -40 C-12 -60 -18 -72 -20 -80" stroke="rgba(170,160,130,.35)" stroke-width=".8" fill="none"/>
      <path d="M10 -40 C16 -62 24 -80 32 -110" stroke="rgba(170,160,130,.3)" stroke-width=".7" fill="none"/>
    </g></g>`;
}
// pearl strand along quadratic curve
function pearlStrand(x1, y1, cx, cy, x2, y2, r = 4) {
  let s = '', t = 0; const pt = t => [(1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t * t * x2, (1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t * t * y2];
  let [px, py] = pt(0); s += pearl(px, py, r);
  while (t < 1) { let t2 = t; let q; do { t2 += .002; q = pt(t2); } while (Math.hypot(q[0] - px, q[1] - py) < r * 2.05 && t2 < 1); if (t2 >= 1) break; [px, py] = q; s += pearl(px, py, r); t = t2; }
  return s;
}

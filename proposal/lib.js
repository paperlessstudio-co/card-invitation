// Shared drawing library for the "Serambi" invitation system (and the two alternative directions).
// Everything is vector SVG so it can be rendered at any resolution.

const W = 540, H = 960; // design units (rendered at 2x => 1080x1920)

function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PAL = {
  ivory: '#F4EEE2', linen: '#E7DDCB', sand: '#D9CBB2',
  sage: '#98A287', sageDeep: '#6E775C', olive: '#4F5440',
  cocoa: '#5A3D30', cocoaDeep: '#3E2A21',
  gold1: '#8C6E3C', gold2: '#D9C38E', gold3: '#A98A52', gold4: '#EADBB0',
};

// ---------- shared <defs> ----------
function defs(id = 'd') {
  return `
  <defs>
    <linearGradient id="${id}-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8A6C3A"/><stop offset=".28" stop-color="#E2CD97"/>
      <stop offset=".5" stop-color="#A3844C"/><stop offset=".72" stop-color="#EEDFB4"/>
      <stop offset="1" stop-color="#8E7041"/>
    </linearGradient>
    <linearGradient id="${id}-goldH" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#9B7D47" stop-opacity="0"/><stop offset=".2" stop-color="#C7AE74"/>
      <stop offset=".5" stop-color="#EBDDB2"/><stop offset=".8" stop-color="#B89B62"/>
      <stop offset="1" stop-color="#9B7D47" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="${id}-sealGold" cx=".38" cy=".32" r=".85">
      <stop offset="0" stop-color="#F1E3B8"/><stop offset=".35" stop-color="#CDB27A"/>
      <stop offset=".75" stop-color="#9C7D47"/><stop offset="1" stop-color="#6E5530"/>
    </radialGradient>
    <radialGradient id="${id}-sealSage" cx=".38" cy=".32" r=".85">
      <stop offset="0" stop-color="#C9CFB8"/><stop offset=".4" stop-color="#99A287"/>
      <stop offset="1" stop-color="#5E6650"/>
    </radialGradient>
    <radialGradient id="${id}-glow" cx=".5" cy=".42" r=".6">
      <stop offset="0" stop-color="#FFF8E6" stop-opacity=".95"/><stop offset="1" stop-color="#FFF8E6" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${id}-vignette" cx=".5" cy=".5" r=".75">
      <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2a1c12" stop-opacity=".28"/>
    </radialGradient>
    <filter id="${id}-shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="6" stdDeviation="9" flood-color="#2b1d12" flood-opacity=".28"/>
    </filter>
    <filter id="${id}-shadowS" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#2b1d12" flood-opacity=".25"/>
    </filter>
    <filter id="${id}-bevel" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="2.6" result="b"/>
      <feSpecularLighting in="b" surfaceScale="5" specularConstant=".9" specularExponent="16" lighting-color="#fff8e8" result="s">
        <feDistantLight azimuth="235" elevation="38"/>
      </feSpecularLighting>
      <feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>
      <feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k2="1" k3=".55"/>
    </filter>
    <filter id="${id}-deboss" x="-5%" y="-5%" width="110%" height="110%">
      <feOffset in="SourceAlpha" dx="0" dy="1.2" result="o"/>
      <feGaussianBlur in="o" stdDeviation=".7" result="ob"/>
      <feComposite in="SourceAlpha" in2="ob" operator="out" result="inner"/>
      <feFlood flood-color="#6b5a40" flood-opacity=".55"/><feComposite in2="inner" operator="in" result="sh"/>
      <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="sh"/></feMerge>
    </filter>
    <filter id="${id}-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 .32  0 0 0 0 .26  0 0 0 0 .18  0 0 0 -1.1 .62"/>
    </filter>
    <filter id="${id}-fibers" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".02 .05" numOctaves="2" seed="3" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 .4  0 0 0 0 .33  0 0 0 0 .24  0 0 0 -1.3 .7"/>
    </filter>
  </defs>`;
}

function grain(id = 'd', op = .55) {
  return `<rect width="${W}" height="${H}" filter="url(#${id}-grain)" opacity="${op}" style="mix-blend-mode:multiply"/>`;
}

// ---------- the Serambi arch (pointed, slightly onion-shouldered) ----------
function archPath(cx, by, w, h) {
  const l = cx - w / 2, r = cx + w / 2, top = by - h, sy = top + w * 0.66;
  return `M${l} ${by} L${l} ${sy} C${l} ${sy - w * 0.36} ${cx - w * 0.06} ${top + w * 0.16} ${cx} ${top}` +
         ` C${cx + w * 0.06} ${top + w * 0.16} ${r} ${sy - w * 0.36} ${r} ${sy} L${r} ${by} Z`;
}
function archOpenPath(cx, by, w, h) { // without the base line (for strokes)
  const l = cx - w / 2, r = cx + w / 2, top = by - h, sy = top + w * 0.66;
  return `M${l} ${by} L${l} ${sy} C${l} ${sy - w * 0.36} ${cx - w * 0.06} ${top + w * 0.16} ${cx} ${top}` +
         ` C${cx + w * 0.06} ${top + w * 0.16} ${r} ${sy - w * 0.36} ${r} ${sy} L${r} ${by}`;
}

// A paper layer = full sheet with an arch cut out of it.
function archLayer({ id = 'd', cx = W / 2, by = H + 2, w, h, fill, perf = null, foil = false, shadow = true }) {
  const hole = archPath(cx, by, w, h);
  let s = `<path d="M-20 -20 H${W + 20} V${H + 20} H-20 Z ${hole}" fill="${fill}" fill-rule="evenodd" ${shadow ? `filter="url(#${id}-shadow)"` : ''}/>`;
  if (perf) { // laser-cut perforation row following the arch, a nod to ukiran / kerawang lattice
    const p = archOpenPath(cx, by, w + perf.off * 2, h + perf.off * 1.4);
    s += `<path d="${p}" fill="none" stroke="${perf.color}" stroke-width="${perf.size}" stroke-linecap="round" stroke-dasharray="0 ${perf.gap}"/>`;
    if (perf.diamonds) {
      const p2 = archOpenPath(cx, by, w + perf.off * 4, h + perf.off * 2.8);
      s += `<path d="${p2}" fill="none" stroke="${perf.color}" stroke-width="${perf.size * .6}" stroke-linecap="round" stroke-dasharray="0 ${perf.gap / 2}" opacity=".7"/>`;
    }
  }
  if (foil) s += `<path d="${archOpenPath(cx, by, w, h)}" fill="none" stroke="url(#${id}-gold)" stroke-width="1.6"/>`;
  return s;
}

// ---------- gypsophila (baby's breath) sprig ----------
function sprig(seed, x, y, len, ang, opts = {}) {
  const R = rng(seed), sc = opts.scale || 1;
  const stem = opts.stem || '#7E8768', fl = opts.flower || '#FFFCF4', fs = opts.flowerStroke || 'rgba(110,100,80,.45)';
  let out = '';
  const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
  const bend = (R() - .5) * len * .25;
  const mx = (x + ex) / 2 + Math.cos(ang + Math.PI / 2) * bend, my = (y + ey) / 2 + Math.sin(ang + Math.PI / 2) * bend;
  out += `<path d="M${x} ${y} Q${mx} ${my} ${ex} ${ey}" stroke="${stem}" stroke-width="${1.4 * sc}" fill="none" stroke-linecap="round"/>`;
  const flowers = [];
  const pt = t => [(1 - t) * (1 - t) * x + 2 * (1 - t) * t * mx + t * t * ex, (1 - t) * (1 - t) * y + 2 * (1 - t) * t * my + t * t * ey];
  const nB = opts.branches || 9;
  for (let i = 0; i < nB; i++) {
    const t = .3 + .7 * (i / nB) + R() * .05;
    const [bx, by] = pt(Math.min(t, 1));
    const side = i % 2 ? 1 : -1;
    const ba = ang + side * (.35 + R() * .55);
    const bl = len * (.16 + R() * .2) * (1.1 - t * .4);
    const bx2 = bx + Math.cos(ba) * bl, by2 = by + Math.sin(ba) * bl;
    out += `<path d="M${bx} ${by} L${bx2} ${by2}" stroke="${stem}" stroke-width="${.8 * sc}" stroke-linecap="round"/>`;
    const nS = 2 + Math.floor(R() * 3);
    for (let j = 0; j < nS; j++) {
      const sa = ba + (R() - .5) * 1.6, sl = bl * (.25 + R() * .35);
      const sx = bx2 + Math.cos(sa) * sl, sy = by2 + Math.sin(sa) * sl;
      out += `<path d="M${bx2} ${by2} L${sx} ${sy}" stroke="${stem}" stroke-width="${.55 * sc}" stroke-linecap="round"/>`;
      const nF = 2 + Math.floor(R() * 4);
      for (let k = 0; k < nF; k++) flowers.push([sx + (R() - .5) * 7 * sc, sy + (R() - .5) * 7 * sc, (1.5 + R() * 1.6) * sc]);
    }
  }
  for (let k = 0; k < 5; k++) flowers.push([ex + (R() - .5) * 9 * sc, ey + (R() - .5) * 9 * sc, (1.6 + R() * 1.6) * sc]);
  for (const [fx, fy, r] of flowers) {
    out += `<circle cx="${fx}" cy="${fy}" r="${r}" fill="${fl}" stroke="${fs}" stroke-width=".45"/>`;
    out += `<circle cx="${fx}" cy="${fy}" r="${r * .28}" fill="#D9CDA8"/>`;
  }
  return `<g ${opts.shadow ? `filter="url(#${opts.id || 'd'}-shadowS)"` : ''} opacity="${opts.opacity ?? 1}">${out}</g>`;
}

// ---------- wax seal ----------
function blob(seed, cx, cy, rx, ry, amp = .05, n = 44) {
  const R = rng(seed); const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, k = 1 + (R() - .3) * amp * (i % 3 === 0 ? 2.2 : 1);
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  let d = '';
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    d += i === 0 ? `M${(pts[n - 1][0] + p[0]) / 2} ${(pts[n - 1][1] + p[1]) / 2} ` : '';
    d += `Q${p[0]} ${p[1]} ${m[0]} ${m[1]} `;
  }
  return d + 'Z';
}

function seal({ id = 'd', cx, cy, r = 70, tone = 'gold', mono = 'A&B', seed = 11, wreath = true, monoFont = "'Cormorant Garamond'" }) {
  const g = tone === 'gold' ? `url(#${id}-sealGold)` : `url(#${id}-sealSage)`;
  const ink = tone === 'gold' ? '#7A5E33' : '#535B46', hi = tone === 'gold' ? '#F6EBC9' : '#DCE0CF';
  const rx = r, ry = r * 1.08;
  let s = `<g filter="url(#${id}-shadow)"><path d="${blob(seed, cx, cy, rx * 1.18, ry * 1.16, .07)}" fill="${g}" filter="url(#${id}-bevel)"/></g>`;
  s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx * .86}" ry="${ry * .86}" fill="none" stroke="${ink}" stroke-width="2.2" opacity=".55"/>`;
  s += `<ellipse cx="${cx + .8}" cy="${cy + 1.4}" rx="${rx * .86}" ry="${ry * .86}" fill="none" stroke="${hi}" stroke-width="1" opacity=".6"/>`;
  if (wreath) { // tiny leaf wreath, kerawang-like
    const n = 34;
    for (let i = 0; i < n; i++) {
      if (i > n / 2 - 2 && i < n / 2 + 2) continue;
      const a = Math.PI / 2 + (i / n) * Math.PI * 2;
      const x = cx + Math.cos(a) * rx * .72, y = cy + Math.sin(a) * ry * .72;
      const rot = a * 180 / Math.PI + (i % 2 ? 35 : -35);
      s += `<ellipse cx="${x}" cy="${y}" rx="${r * .055}" ry="${r * .022}" transform="rotate(${rot} ${x} ${y})" fill="${ink}" opacity=".5"/>`;
    }
  }
  const [a, b] = mono.split('&');
  const fs = r * .5;
  const txt = (dx, dy, col, op) => `
    <text x="${cx - r * .2 + dx}" y="${cy - r * .05 + dy}" font-family="${monoFont}" font-style="italic" font-size="${fs}" fill="${col}" opacity="${op}" text-anchor="middle">${a}</text>
    <text x="${cx + dx}" y="${cy + r * .14 + dy}" font-family="'Cormorant Garamond'" font-style="italic" font-size="${fs * .42}" fill="${col}" opacity="${op}" text-anchor="middle">&amp;</text>
    <text x="${cx + r * .2 + dx}" y="${cy + r * .45 + dy}" font-family="${monoFont}" font-style="italic" font-size="${fs}" fill="${col}" opacity="${op}" text-anchor="middle">${b}</text>`;
  s += txt(.9, 1.4, hi, .55) + txt(0, 0, ink, .85);
  return s;
}

// ---------- text helpers ----------
const BISMILLAH = 'بِسْمِ اللَّهِ الرَّحْمٰنِ الرَّحِيْمِ';
function t(x, y, str, o = {}) {
  const attrs = Object.entries({
    'font-family': o.font || "'Cormorant Garamond'", 'font-size': o.size || 20, 'font-weight': o.weight || 400,
    'font-style': o.italic ? 'italic' : 'normal', fill: o.fill || PAL.cocoa, 'text-anchor': o.anchor || 'middle',
    'letter-spacing': o.ls || 0, opacity: o.opacity ?? 1, direction: o.dir || 'ltr',
  }).map(([k, v]) => `${k}="${v}"`).join(' ');
  return `<text x="${x}" y="${y}" ${attrs} ${o.filter ? `filter="${o.filter}"` : ''}>${str}</text>`;
}
function rule(x1, x2, y, id = 'd', op = 1) {
  return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="url(#${id}-goldH)" stroke-width="1" opacity="${op}"/>`;
}
function diamond(x, y, s, fill) { return `<path d="M${x} ${y - s} L${x + s} ${y} L${x} ${y + s} L${x - s} ${y} Z" fill="${fill}"/>`; }

function svgWrap(inner, id = 'd', w = W, h = H) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${defs(id)}${inner}</svg>`;
}

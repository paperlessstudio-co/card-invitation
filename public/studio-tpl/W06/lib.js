// The Champagne Royale — shared SVG design library
// Paper, gold foil, filigree, frames, florals, monogram. Pure SVG strings.

const MONO = window.MONO || ['K', 'F']; // the couple's initials (set by the template before this file loads)
const C = {
  ivory: '#F8F5EF', champagne: '#E9DDC8', brown: '#514237', gold: '#C6AA7C',
  cream: '#FFFDF8', beige: '#D8C9B5',
};

// deterministic PRNG so every render is identical
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
let _uid = 0; const uid = (p) => `${p}${++_uid}`;

// ---------- global defs: gradients + filters ----------
function defs() {
  return `
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#9E8158"/><stop offset=".28" stop-color="#D9C39A"/>
    <stop offset=".45" stop-color="#EFE2C4"/><stop offset=".62" stop-color="#C6AA7C"/>
    <stop offset="1" stop-color="#8F744E"/></linearGradient>
  <linearGradient id="goldH" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#A68A5F"/><stop offset=".5" stop-color="#E8D8B4"/><stop offset="1" stop-color="#A68A5F"/></linearGradient>
  <linearGradient id="goldSoft" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#D6C09A"/><stop offset="1" stop-color="#B0946A"/></linearGradient>
  <filter id="paper" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .32  0 0 0 0 .26  0 0 0 0 .2  0 0 0 .07 0" result="g"/>
    <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="2" seed="3" result="m"/>
    <feColorMatrix in="m" type="matrix" values="0 0 0 0 .4  0 0 0 0 .33  0 0 0 0 .25  0 0 0 .06 0" result="mm"/>
    <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="mm"/><feMergeNode in="g"/></feMerge>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
  <filter id="foil" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="11" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .85  0 0 0 .22 0" result="s"/>
    <feComposite in="s" in2="SourceGraphic" operator="in" result="sp"/>
    <feOffset in="SourceAlpha" dx=".6" dy=".9" result="o"/><feGaussianBlur in="o" stdDeviation=".5" result="ob"/>
    <feFlood flood-color="#5a4630" flood-opacity=".35"/><feComposite in2="ob" operator="in" result="sh"/>
    <feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/><feMergeNode in="sp"/></feMerge>
  </filter>
  <filter id="emboss" x="-10%" y="-10%" width="120%" height="120%">
    <feOffset in="SourceAlpha" dx="-1" dy="-1" result="hi"/><feFlood flood-color="#fff" flood-opacity=".9"/><feComposite in2="hi" operator="in" result="h"/>
    <feOffset in="SourceAlpha" dx="1.2" dy="1.4" result="lo"/><feGaussianBlur in="lo" stdDeviation=".6" result="lob"/><feFlood flood-color="#7a6248" flood-opacity=".35"/><feComposite in2="lob" operator="in" result="l"/>
    <feMerge><feMergeNode in="l"/><feMergeNode in="h"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <filter id="cardShadow" x="-20%" y="-20%" width="140%" height="150%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="14" result="b"/><feOffset dx="8" dy="22" result="o"/>
    <feFlood flood-color="#4a3a2c" flood-opacity=".28"/><feComposite in2="o" operator="in" result="s"/>
    <feGaussianBlur in="SourceAlpha" stdDeviation="2" result="b2"/><feOffset in="b2" dx="1" dy="3" result="o2"/>
    <feFlood flood-color="#4a3a2c" flood-opacity=".25"/><feComposite in2="o2" operator="in" result="s2"/>
    <feMerge><feMergeNode in="s"/><feMergeNode in="s2"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <filter id="flowerShadow" x="-30%" y="-30%" width="160%" height="170%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="9" result="b"/><feOffset dx="6" dy="14" result="o"/>
    <feFlood flood-color="#3d2f24" flood-opacity=".32"/><feComposite in2="o" operator="in" result="s"/>
    <feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <radialGradient id="bgLight" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="#F6F0E6"/><stop offset=".6" stop-color="#ECE2D2"/><stop offset="1" stop-color="#D9CBB6"/></radialGradient>
  <linearGradient id="fold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#8a735a" stop-opacity=".10"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <filter id="blur30"><feGaussianBlur stdDeviation="30"/></filter>
  <filter id="petalSoft"><feGaussianBlur stdDeviation=".35"/></filter>
  <filter id="silk" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".004 .03" numOctaves="3" seed="5" result="n"/>
    <feDiffuseLighting in="n" surfaceScale="6" lighting-color="#F3EADB" result="l"><feDistantLight azimuth="235" elevation="55"/></feDiffuseLighting>
    <feComposite in="l" in2="SourceGraphic" operator="arithmetic" k1="1.05" k2="0" k3="0" k4="0"/>
  </filter>`;
}

// ---------- paper ----------
function backdrop(w, h) {
  return `<rect width="${w}" height="${h}" fill="url(#bgLight)"/>
   <g filter="url(#blur30)" opacity=".9">${[0, 1, 2, 3].map(i => `<rect x="${-w * .3 + i * w * .32}" y="${-h * .2}" width="${w * .35}" height="${h * 1.4}" fill="url(#fold)" transform="rotate(${-18 + i * 4} ${w / 2} ${h / 2})"/>`).join('')}</g>
   <rect width="${w}" height="${h}" fill="#F3EBDD" filter="url(#paper)" opacity=".5"/>`;
}
function backdropDark(w, h) {
  return `<defs><radialGradient id="bgDark" cx=".4" cy=".3" r=".95"><stop offset="0" stop-color="#6E5B4C"/><stop offset=".55" stop-color="#514237"/><stop offset="1" stop-color="#3A2F27"/></radialGradient></defs>
   <rect width="${w}" height="${h}" fill="url(#bgDark)"/>
   <g filter="url(#blur30)" opacity=".55">${[0, 1, 2, 3].map(i => `<rect x="${-w * .3 + i * w * .32}" y="${-h * .2}" width="${w * .35}" height="${h * 1.4}" fill="url(#fold)" transform="rotate(${-18 + i * 4} ${w / 2} ${h / 2})"/>`).join('')}</g>
   <rect width="${w}" height="${h}" fill="#514237" filter="url(#paper)" opacity=".6"/>`;
}
function paperRect(x, y, w, h, fill = C.cream, extra = '') {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" filter="url(#paper)" ${extra}/>`;
}

// ---------- shapes ----------
function archPath(x, y, w, h) { // semicircular-topped arch
  const r = w / 2;
  return `M${x},${y + h} L${x},${y + r} A${r},${r} 0 0 1 ${x + w},${y + r} L${x + w},${y + h} Z`;
}
function ovalPath(x, y, w, h) {
  const rx = w / 2, ry = h / 2, cx = x + rx, cy = y + ry;
  return `M${cx - rx},${cy} A${rx},${ry} 0 1 0 ${cx + rx},${cy} A${rx},${ry} 0 1 0 ${cx - rx},${cy} Z`;
}
// scalloped edge along any closed shape sampled as points
function scallopRect(x, y, w, h, size = 14) {
  let d = '';
  const nx = Math.max(2, Math.round(w / size)), ny = Math.max(2, Math.round(h / size));
  const sx = w / nx, sy = h / ny;
  d += `M${x},${y}`;
  for (let i = 0; i < nx; i++) d += ` a${sx / 2},${sx / 2.4} 0 0 1 ${sx},0`;
  for (let i = 0; i < ny; i++) d += ` a${sy / 2.4},${sy / 2} 0 0 1 0,${sy}`;
  for (let i = 0; i < nx; i++) d += ` a${sx / 2},${sx / 2.4} 0 0 1 ${-sx},0`;
  for (let i = 0; i < ny; i++) d += ` a${sy / 2.4},${sy / 2} 0 0 1 0,${-sy}`;
  return d + 'Z';
}
function scallopOval(cx, cy, rx, ry, n = 48, depth = 7) {
  let pts = [];
  for (let i = 0; i <= n * 8; i++) {
    const t = (i / (n * 8)) * Math.PI * 2;
    const k = Math.abs(Math.sin(t * n / 2));
    const rr = 1 + (depth * k) / Math.min(rx, ry);
    pts.push([cx + Math.cos(t) * rx * rr, cy + Math.sin(t) * ry * rr]);
  }
  return 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L') + 'Z';
}
function scallopArch(x, y, w, h, n = 44, depth = 6) { // scallops around an arch outline
  const r = w / 2, pts = [];
  const per = [];
  // sample outline: left side up, arc, right side down, bottom
  const seg = (ax, ay, bx, by, k) => { for (let i = 0; i < k; i++) per.push([ax + (bx - ax) * i / k, ay + (by - ay) * i / k]); };
  seg(x, y + h, x, y + r, 60);
  for (let i = 0; i < 120; i++) { const a = Math.PI + Math.PI * i / 120; per.push([x + r + Math.cos(a) * r, y + r + Math.sin(a) * r]); }
  seg(x + w, y + r, x + w, y + h, 60); seg(x + w, y + h, x, y + h, 80);
  // offset outward by scallop bumps
  const L = per.length;
  for (let i = 0; i < L; i++) {
    const p = per[i], q = per[(i + 1) % L], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1;
    const nxv = dy / len, nyv = -dx / len;
    const k = Math.abs(Math.sin((i / L) * Math.PI * n));
    pts.push([p[0] + nxv * depth * k, p[1] + nyv * depth * k]);
  }
  return 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L') + 'Z';
}

// ---------- filigree ----------
// one acanthus C-scroll in a 100-unit box, origin at its base
const SCROLL = 'M0,0 C20,0 36,8 42,22 C47,34 40,45 30,45 C22,45 19,37 25,33 C29,31 33,34 32,38';
const LEAF = 'M0,0 C8,-10 20,-12 30,-6 C20,-4 10,0 0,0 Z';
function scroll(x, y, s, rot = 0, flip = false, sw = 1.2, col = 'url(#gold)') {
  const sc = flip ? `${s},${-s}` : `${s},${s}`;
  return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${sc})" fill="none" stroke="${col}" stroke-width="${sw / s}" stroke-linecap="round">
    <path d="${SCROLL}"/>
    <path d="M12,1 C16,-8 26,-11 33,-7 C29,-3 24,-3 21,-6"/>
    <path d="${LEAF}" transform="translate(42,22) rotate(80) scale(.45)" fill="${col}" stroke="none"/>
    <circle cx="32" cy="38" r="1.5" fill="${col}" stroke="none"/>
  </g>`;
}
// baroque corner: mirrored scroll pair + fan + bead trail. (x,y)=corner point, dir: rotation in deg
function corner(x, y, s = 1, rot = 0, col = 'url(#gold)', sw = 1.1) {
  // engraved baroque corner: double L-rule ending in curls, mirrored scrolls, palmette on the diagonal
  const half = (m) => `<g transform="${m}">
      <path d="M6,6 L120,6 M12,12 L96,12" fill="none" stroke="${col}" stroke-width="${sw * .8}"/>
      ${scroll(120, 6, .55, 0, false, sw, col)}
      ${scroll(18, 12, .8, 0, false, sw, col)}
      ${[0, 1, 2].map(i => `<circle cx="${104 + i * 0}" cy="${12}" r="0" />`).join('')}
      <circle cx="${100}" cy="12" r="1.5" fill="${col}"/><circle cx="${92}" cy="12" r="1" fill="${col}"/>
    </g>`;
  return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})" filter="url(#foil)">
    ${half('')}${half('matrix(0,1,1,0,0,0)')}
    <g transform="translate(26,26) rotate(45)" fill="${col}">
      <path d="M0,-14 C5,-7 5,7 0,14 C-5,7 -5,-7 0,-14Z"/><circle cy="-19" r="2.2"/>
      <path d="M0,2 C8,-4 15,-2 17,5 C11,2 6,4 0,2Z"/><path d="M0,2 C-8,-4 -15,-2 -17,5 C-11,2 -6,4 0,2Z"/>
    </g>
  </g>`;
}
// symmetric crest ornament (top-centre), e.g. above an arch
function crest(cx, cy, s = 1, col = 'url(#gold)') {
  return `<g transform="translate(${cx},${cy}) scale(${s})" filter="url(#foil)">
    ${scroll(4, 0, .75, -10, true, 1.1, col)}
    <g transform="scale(-1,1)">${scroll(4, 0, .75, -10, true, 1.1, col)}</g>
    <g fill="${col}"><path d="M0,-34 C6,-24 6,-12 0,-2 C-6,-12 -6,-24 0,-34Z"/><circle cy="-40" r="2.6"/>
    <path d="M0,-14 C10,-22 20,-20 24,-12 C16,-14 8,-12 0,-14Z"/><path d="M0,-14 C-10,-22 -20,-20 -24,-12 C-16,-14 -8,-12 0,-14Z"/></g>
    ${[...Array(5)].map((_, i) => `<circle cx="${70 + i * 9}" cy="${-2 + i * 0}" r="${1.4 - i * .18}" fill="${col}"/><circle cx="${-70 - i * 9}" cy="-2" r="${1.4 - i * .18}" fill="${col}"/>`).join('')}
  </g>`;
}
// lace band: rows of tiny scallops + eyelets between two rules, drawn along a path via pattern (rect only)
function laceBorderRect(x, y, w, h, inset = 10, col = C.gold) {
  const id = uid('lace');
  return `<defs><pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse">
      <circle cx="6" cy="6" r="2.2" fill="none" stroke="${col}" stroke-width=".7"/><circle cx="0" cy="0" r=".8" fill="${col}"/><circle cx="12" cy="12" r=".8" fill="${col}"/><circle cx="0" cy="12" r=".8" fill="${col}"/><circle cx="12" cy="0" r=".8" fill="${col}"/></pattern>
    <mask id="${id}m"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/><rect x="${x + inset}" y="${y + inset}" width="${w - inset * 2}" height="${h - inset * 2}" fill="#000"/></mask></defs>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})" mask="url(#${id}m)" opacity=".75"/>`;
}

// double thin border on any path, via two strokes
function doubleBorder(d, col = 'url(#gold)', w1 = 1.4, w2 = .6, t = 'none') {
  return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w1}" transform="${t}" filter="url(#foil)"/>`;
}

// ---------- florals ----------
function petalPath(R, w, wav = 0, r = Math.random) {
  // cupped petal from base (0,0) to tip (0,-R), optional ruffled tip
  if (!wav) return `M0,0 C${-w},${-R * .35} ${-w * 1.05},${-R * .95} 0,${-R} C${w * 1.05},${-R * .95} ${w},${-R * .35} 0,0Z`;
  let d = `M0,0 C${-w},${-R * .3} ${-w * 1.15},${-R * .78} ${-w * .8},${-R * .93}`;
  const n = 5; let px = -w * .8;
  for (let i = 1; i <= n; i++) {
    const nx = -w * .8 + (w * 1.6) * i / n, ny = -R * (.93 + .05 * Math.sin(i / n * Math.PI));
    const mx = (px + nx) / 2, my = ny - R * (.05 + r() * .05) * wav;
    d += ` Q${mx.toFixed(1)},${my.toFixed(1)} ${nx.toFixed(1)},${ny.toFixed(1)}`; px = nx;
  }
  return d + ` C${w * 1.15},${-R * .78} ${w},${-R * .3} 0,0Z`;
}
function petalGrad(id, a, b, c) {
  return `<radialGradient id="${id}" cx=".5" cy="1" r="1.05" gradientUnits="objectBoundingBox" fx=".5" fy="1">
    <stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
}
function rose(cx, cy, R, seed = 1, tint = 'ivory', rot = 0) {
  const r = rng(seed), id = uid('r');
  const pal = tint === 'champ' ? ['#B89F7E', '#E5D5BC', '#F6EEDF'] : tint === 'blush' ? ['#BFA48E', '#EBDDCC', '#FBF4EA'] : ['#C2AE94', '#EFE6D6', '#FFFCF5'];
  let g = `<defs>${petalGrad(id + 'a', pal[0], pal[1], pal[2])}${petalGrad(id + 'b', '#A88F72', pal[1], pal[2])}
   <radialGradient id="${id}c" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#8E7660"/><stop offset=".5" stop-color="#C9B395"/><stop offset="1" stop-color="${pal[1]}"/></radialGradient></defs>`;
  g += `<g transform="translate(${cx},${cy}) rotate(${rot})" filter="url(#flowerShadow)">`;
  const layers = [[1, 7, .62], [.82, 6, .6], [.64, 6, .58], [.47, 5, .56], [.32, 5, .55]];
  layers.forEach(([f, n, wf], li) => {
    const off = r() * 360;
    for (let i = 0; i < n; i++) {
      const a = off + i * 360 / n + (r() - .5) * 14, RR = R * f * (.92 + r() * .14);
      g += `<path d="${petalPath(RR, RR * wf, li < 2 ? 1 : 0, r)}" transform="rotate(${a.toFixed(1)})" fill="url(#${id}${li % 2 ? 'b' : 'a'})" stroke="#B9A385" stroke-opacity=".35" stroke-width=".6"/>`;
      // petal highlight edge
      g += `<path d="M${-RR * wf * .55},${-RR * .82} Q0,${-RR * 1.02} ${RR * wf * .55},${-RR * .82}" transform="rotate(${a.toFixed(1)})" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="${Math.max(.6, R * .02)}"/>`;
    }
  });
  // cupped inner crescents (garden-rose cup)
  for (let i = 0; i < 6; i++) {
    const rr = R * (.36 - i * .045), a0 = r() * 360;
    g += `<path d="M${-rr},0 A${rr},${rr * .9} 0 0 0 ${rr},0 A${rr * .9},${rr * .55} 0 0 1 ${-rr},0Z" transform="rotate(${a0.toFixed(0)})" fill="url(#${id}${i % 2 ? 'a' : 'b'})" stroke="#A88F72" stroke-opacity=".4" stroke-width=".5"/>`;
  }
  // swirled bud centre
  g += `<circle r="${R * .12}" fill="url(#${id}c)" opacity=".9"/>`;
  for (let i = 0; i < 3; i++) {
    const rr = R * (.11 - i * .03), a0 = r() * 360;
    g += `<path d="M${rr},0 A${rr},${rr * .85} 0 1 1 ${-rr * .6},${rr * .7}" transform="rotate(${a0})" fill="none" stroke="#7E6754" stroke-opacity=".45" stroke-width="${R * .018}"/>`;
  }
  return g + '</g>';
}
function peony(cx, cy, R, seed = 2, rot = 0) {
  const r = rng(seed), id = uid('p');
  let g = `<defs>${petalGrad(id, '#C9B79C', '#F2E9DA', '#FFFBF3')}${petalGrad(id + 'w', '#BBA688', '#EADFCB', '#FFF9EF')}</defs><g transform="translate(${cx},${cy}) rotate(${rot})" filter="url(#flowerShadow)">`;
  [[1, 9, .7], [.86, 9, .68], [.72, 9, .66], [.58, 8, .64], [.45, 8, .62], [.33, 7, .6], [.22, 6, .6]].forEach(([f, n, wf], li) => {
    const off = r() * 360;
    for (let i = 0; i < n; i++) {
      const a = off + i * 360 / n + (r() - .5) * 20, RR = R * f * (.88 + r() * .2);
      g += `<path d="${petalPath(RR, RR * wf, 1.6, r)}" transform="rotate(${a.toFixed(1)})" fill="url(#${li % 2 ? id : id + 'w'})" stroke="#BCA88B" stroke-opacity=".3" stroke-width=".5"/>`;
      g += `<path d="M0,${-RR * .2} L0,${-RR * .7}" transform="rotate(${a.toFixed(1)})" stroke="#CDBBA0" stroke-opacity=".35" stroke-width=".6"/>`;
    }
  });
  // stamen hint
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = r() * R * .12; g += `<circle cx="${Math.cos(a) * d}" cy="${Math.sin(a) * d}" r="${R * .018}" fill="#D8C08E"/>`; }
  return g + '</g>';
}
function orchid(cx, cy, R, rot = 0) {
  const id = uid('o');
  return `<defs><radialGradient id="${id}" cx=".5" cy=".9" r="1"><stop offset="0" stop-color="#E6DCCB"/><stop offset=".6" stop-color="#FBF8F1"/><stop offset="1" stop-color="#FFFFFF"/></radialGradient>
   <radialGradient id="${id}l" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#C9A77E"/><stop offset=".6" stop-color="#E9D7BE"/><stop offset="1" stop-color="#F7EEE1"/></radialGradient></defs>
  <g transform="translate(${cx},${cy}) rotate(${rot})" filter="url(#flowerShadow)">
    ${[0, 125, 235].map(a => `<path d="${petalPath(R * .95, R * .28)}" transform="rotate(${a})" fill="url(#${id})" stroke="#CDBFA8" stroke-opacity=".5" stroke-width=".5"/>`).join('')}
    ${[62, -62].map(a => `<path d="M0,0 C${-R * .55},${-R * .1} ${-R * .7},${-R * .85} 0,${-R * .9} C${R * .7},${-R * .85} ${R * .55},${-R * .1} 0,0Z" transform="rotate(${a})" fill="url(#${id})" stroke="#CDBFA8" stroke-opacity=".5" stroke-width=".5"/>`).join('')}
    <path d="M0,${-R * .05} C${-R * .25},${R * .1} ${-R * .22},${R * .45} 0,${R * .5} C${R * .22},${R * .45} ${R * .25},${R * .1} 0,${-R * .05}Z" fill="url(#${id}l)"/>
    <ellipse cx="0" cy="${-R * .06}" rx="${R * .07}" ry="${R * .1}" fill="#F3E3C6" stroke="#C9A77E" stroke-width=".5"/>
  </g>`;
}
function leaf(x, y, L, rot, seed = 3, tone = 0) {
  const id = uid('l'), w = L * .32, cols = [['#5F6448', '#8C8F6C', '#A7A889'], ['#6B6A4E', '#959376', '#B4B095']][tone];
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${cols[0]}"/><stop offset=".5" stop-color="${cols[1]}"/><stop offset="1" stop-color="${cols[2]}"/></linearGradient></defs>
  <g transform="translate(${x},${y}) rotate(${rot})" filter="url(#flowerShadow)" opacity=".92">
    <path d="M0,0 C${w},${-L * .2} ${w * .9},${-L * .75} 0,${-L} C${-w * .9},${-L * .75} ${-w},${-L * .2} 0,0Z" fill="url(#${id})"/>
    <path d="M0,0 Q${w * .1},${-L * .5} 0,${-L * .97}" stroke="#D3D0B6" stroke-opacity=".55" stroke-width="${L * .012}" fill="none"/>
    ${[.25, .45, .65].map(t => `<path d="M0,${-L * t} q${w * .5},${-L * .08} ${w * .75},${-L * .16} M0,${-L * t} q${-w * .5},${-L * .08} ${-w * .75},${-L * .16}" stroke="#D3D0B6" stroke-opacity=".3" stroke-width="${L * .006}" fill="none"/>`).join('')}
  </g>`;
}
function sprig(x, y, L, rot, seed = 4) { // olive/eucalyptus trailing stem
  const r = rng(seed); let g = `<g transform="translate(${x},${y}) rotate(${rot})">
   <path d="M0,0 C${L * .15},${L * .3} ${-L * .1},${L * .6} ${L * .05},${L}" stroke="#7B7A5E" stroke-width="${Math.max(1, L * .01)}" fill="none"/>`;
  for (let i = 1; i < 9; i++) { const t = i / 9, px = Math.sin(t * 3) * L * .05, py = t * L; g += leaf(px, py, L * (.2 - t * .08), (i % 2 ? 60 : -60) + 180 + (r() - .5) * 20, i, i % 2); }
  return g + '</g>';
}
function babysBreath(x, y, n, spread, seed = 5) {
  const r = rng(seed); let g = `<g transform="translate(${x},${y})">`;
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, d = r() * spread, px = Math.cos(a) * d, py = Math.sin(a) * d;
    g += `<path d="M0,0 Q${px * .5},${py * .3} ${px},${py}" stroke="#9A9A7E" stroke-width=".5" fill="none" opacity=".6"/>`;
    for (let k = 0; k < 3; k++) g += `<circle cx="${px + (r() - .5) * 6}" cy="${py + (r() - .5) * 6}" r="${1.4 + r() * 1.6}" fill="#FFFDF8" stroke="#D9CDBA" stroke-width=".4"/>`;
  }
  return g + '</g>';
}
function bud(x, y, R, rot) {
  const id = uid('b');
  return `<defs>${petalGrad(id, '#BBA68A', '#EFE6D6', '#FFFBF3')}</defs><g transform="translate(${x},${y}) rotate(${rot})" filter="url(#flowerShadow)">
   <path d="M0,${R * 1.4} L0,${R * .2}" stroke="#7B7A5E" stroke-width="1.4"/>
   <path d="${petalPath(R * 1.2, R * .55)}" fill="url(#${id})" stroke="#BCA88B" stroke-width=".5"/>
   <path d="${petalPath(R, R * .45)}" transform="rotate(14)" fill="url(#${id})" stroke="#BCA88B" stroke-width=".5" opacity=".9"/>
   <path d="M0,${R * .1} C${-R * .5},${-R * .1} ${-R * .6},${-R * .5} ${-R * .2},${-R * .45}" fill="#8C8F6C"/></g>`;
}

// Large asymmetrical cascade for upper-right; s = scale. anchor at top-right corner
function cascadeTR(x, y, s = 1, seed = 1) {
  const g = [];
  g.push(sprig(-40 * s, 40 * s, 420 * s, 18, seed + 1), sprig(10 * s, 120 * s, 520 * s, 8, seed + 2), sprig(-150 * s, 0, 300 * s, 70, seed + 3));
  g.push(leaf(-240 * s, 40 * s, 140 * s, -70, 1, 0), leaf(-30 * s, 260 * s, 150 * s, 170, 2, 1), leaf(40 * s, 300 * s, 120 * s, 200, 3, 0));
  g.push(babysBreath(-210 * s, 120 * s, 14, 70 * s, seed + 9), babysBreath(-20 * s, 420 * s, 10, 60 * s, seed + 10));
  g.push(orchid(-10 * s, 470 * s, 46 * s, 200), orchid(30 * s, 560 * s, 38 * s, 160), orchid(-30 * s, 380 * s, 42 * s, 220), orchid(15 * s, 640 * s, 30 * s, 180));
  g.push(peony(-170 * s, 60 * s, 110 * s, seed + 4, 10));
  g.push(rose(-40 * s, 110 * s, 95 * s, seed + 5, 'ivory', 30));
  g.push(bud(-290 * s, 30 * s, 22 * s, -60));
  g.push(rose(-70 * s, 260 * s, 70 * s, seed + 6, 'champ', 0));
  g.push(rose(-260 * s, 140 * s, 55 * s, seed + 7, 'blush', 40));
  g.push(rose(10 * s, 330 * s, 52 * s, seed + 8, 'ivory', 70));
  g.push(babysBreath(-120 * s, 200 * s, 8, 40 * s, seed + 11));
  return `<g transform="translate(${x},${y})">${g.join('')}</g>`;
}
function clusterBL(x, y, s = 1, seed = 20) {
  const g = [];
  g.push(sprig(60 * s, -20 * s, 260 * s, -120, seed), leaf(150 * s, 10 * s, 120 * s, 80, 1, 1), leaf(-10 * s, -40 * s, 110 * s, -20, 2, 0));
  g.push(babysBreath(130 * s, -60 * s, 9, 50 * s, seed + 3));
  g.push(rose(30 * s, -20 * s, 70 * s, seed + 1, 'ivory', 10), rose(120 * s, 10 * s, 48 * s, seed + 2, 'champ', 50), orchid(-30 * s, -90 * s, 34 * s, 20));
  return `<g transform="translate(${x},${y})">${g.join('')}</g>`;
}

// ---------- monogram ----------
// Direction A: script S + F interlaced with a flourish, gold foil
function monogramScript(cx, cy, s = 1, col = 'url(#gold)') {
  return `<g transform="translate(${cx},${cy}) scale(${s})" filter="url(#foil)">
    <text x="-18" y="30" font-family="Pinyon" font-size="150" fill="${col}" text-anchor="middle">${MONO[0]}</text>
    <text x="22" y="40" font-family="Pinyon" font-size="150" fill="${col}" text-anchor="middle" opacity=".96">${MONO[1]}</text>
    <path d="M-70,58 C-30,40 30,72 72,48" fill="none" stroke="${col}" stroke-width="1.4"/>
    <circle cx="-74" cy="60" r="2.2" fill="${col}"/><circle cx="76" cy="46" r="2.2" fill="${col}"/>
  </g>`;
}
// Direction B: engraved serif monogram in beaded oval medallion
function monogramMedallion(cx, cy, s = 1, col = 'url(#gold)') {
  const beads = [...Array(64)].map((_, i) => { const a = i / 64 * Math.PI * 2; return `<circle cx="${Math.cos(a) * 74}" cy="${Math.sin(a) * 92}" r="1.4" fill="${col}"/>`; }).join('');
  return `<g transform="translate(${cx},${cy}) scale(${s})" filter="url(#foil)">
    <ellipse rx="82" ry="100" fill="none" stroke="${col}" stroke-width="1.3"/><ellipse rx="66" ry="84" fill="none" stroke="${col}" stroke-width=".6"/>${beads}
    <text x="-14" y="22" font-family="Bodoni" font-size="92" font-weight="400" fill="${col}" text-anchor="middle" letter-spacing="0">${MONO[0]}</text>
    <text x="16" y="34" font-family="Pinyon" font-size="120" fill="${col}" text-anchor="middle">${MONO[1]}</text>
    <g transform="translate(0,-108)">${laurelTop(col)}</g>
    <g transform="translate(0,104) scale(.7)"><path d="M-30,0 C-14,-8 14,8 30,0" stroke="${col}" fill="none" stroke-width="1.4"/><circle r="3" fill="${col}"/></g>
  </g>`;
}
function laurelTop(col) {
  let g = '';
  for (let side of [-1, 1]) for (let i = 0; i < 5; i++) {
    const x = side * (8 + i * 9), y = 6 + i * 4;
    g += `<path d="M${x},${y} c${side * 4},-8 ${side * 10},-9 ${side * 12},-6 c${-side * 2},5 ${-side * 7},8 ${-side * 12},6z" fill="${col}"/>`;
  }
  return g + `<circle r="3.2" fill="${col}"/>`;
}

// ---------- wax seal ----------
function waxSeal(cx, cy, R, mono = 'SF') {
  const id = uid('w');
  let blob = ''; const r = rng(9);
  for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, rr = R * (1 + (r() - .5) * .09 + Math.sin(a * 7) * .03); blob += (i ? 'L' : 'M') + (Math.cos(a) * rr).toFixed(1) + ',' + (Math.sin(a) * rr).toFixed(1); }
  return `<defs><radialGradient id="${id}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#F0E2C6"/><stop offset=".45" stop-color="#CDB287"/><stop offset="1" stop-color="#8C7150"/></radialGradient></defs>
  <g transform="translate(${cx},${cy})" filter="url(#flowerShadow)">
    <path d="${blob}Z" fill="url(#${id})"/>
    <circle r="${R * .74}" fill="none" stroke="#8C7150" stroke-opacity=".6" stroke-width="${R * .05}"/>
    <circle r="${R * .74}" fill="none" stroke="#F6EBD3" stroke-opacity=".6" stroke-width="${R * .02}" transform="translate(-1,-1)"/>
    <text y="${R * .26}" font-family="Pinyon" font-size="${R * .9}" text-anchor="middle" fill="#8C7150">${MONO[0]}</text>
    <text x="${R * .22}" y="${R * .34}" font-family="Pinyon" font-size="${R * .9}" text-anchor="middle" fill="#8C7150" opacity=".85">${MONO[1]}</text>
    <text y="${R * .26 - 1}" x="-1" font-family="Pinyon" font-size="${R * .9}" text-anchor="middle" fill="#F3E6CC" opacity=".5">${MONO[0]}</text>
  </g>`;
}
function ribbon(x1, y1, x2, y2, w = 26, col = C.champagne) {
  const id = uid('rb');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF9EE"/><stop offset=".4" stop-color="${col}"/><stop offset=".7" stop-color="#F7EEDD"/><stop offset="1" stop-color="#CDBB9C"/></linearGradient></defs>
  <path d="M${x1},${y1} C${(x1 + x2) / 2},${y1 - 60} ${(x1 + x2) / 2},${y2 + 60} ${x2},${y2} l0,${w} C${(x1 + x2) / 2},${y2 + w + 60} ${(x1 + x2) / 2},${y1 + w - 60} ${x1},${y1 + w}Z" fill="url(#${id})" filter="url(#flowerShadow)"/>`;
}

if (typeof module !== 'undefined') module.exports = { C, defs, backdrop, backdropDark, rng, paperRect, archPath, ovalPath, scallopRect, scallopOval, scallopArch, scroll, corner, crest, laceBorderRect, doubleBorder, rose, peony, orchid, leaf, sprig, babysBreath, bud, cascadeTR, clusterBL, monogramScript, monogramMedallion, waxSeal, ribbon };

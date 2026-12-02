// Ornament library: every illustration on the invitations is drawn here as SVG.
// Functions return SVG fragments (strings) positioned around the origin unless noted.
import { rng, id, f } from './rng.mjs';

const rad = (d) => (d * Math.PI) / 180;
const pol = (r, a) => [r * Math.cos(rad(a)), r * Math.sin(rad(a))];

/* ------------------------------------------------------------------ filters */
export function defs() {
  return `
  <filter id="wc" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="4" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="11" result="m"/>
    <feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.1 0 0 0 0.32" result="ma"/>
    <feComposite in="d" in2="ma" operator="in" result="mot"/>
    <feGaussianBlur in="d" stdDeviation="1.6" result="bl"/>
    <feComponentTransfer in="bl" result="bl2"><feFuncA type="linear" slope=".55"/></feComponentTransfer>
    <feMorphology in="d" operator="erode" radius="1.2" result="er"/>
    <feComposite in="d" in2="er" operator="out" result="rim"/>
    <feComponentTransfer in="rim" result="rim2"><feFuncR type="linear" slope=".82"/><feFuncG type="linear" slope=".8"/><feFuncB type="linear" slope=".8"/><feFuncA type="linear" slope=".5"/></feComponentTransfer>
    <feMerge><feMergeNode in="bl2"/><feMergeNode in="mot"/><feMergeNode in="rim2"/></feMerge>
  </filter>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="2" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="3"/>
  </filter>
  <filter id="ink" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="5" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="1.2"/>
  </filter>`;
}

/* -------------------------------------------------------------------- leaves */
export function leafPath(L, W, tip = 1) {
  return `M0,0 C${f(L * 0.25)},${f(-W)} ${f(L * 0.7)},${f(-W * 0.9)} ${f(L)},0 C${f(L * 0.7)},${f(W * 0.9 * tip)} ${f(L * 0.25)},${f(W * tip)} 0,0Z`;
}

function quad(p0, p1, p2, t) {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
}
function quadTan(p0, p1, p2, t) {
  const dx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
  const dy = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

/**
 * A stem with leaves. Grows along +x from origin.
 * kind: 'olive' | 'willow' | 'eucalyptus' | 'fern' | 'laurel' | 'bud'
 */
export function sprig({ len = 220, bend = 30, n = 9, kind = 'olive', colors = ['#7d8a6a'], stem = null, line = false, sw = 1.4, seed = 1, leafScale = 1, opacity = 1, berries = null } = {}) {
  const r = rng(seed);
  const p0 = [0, 0], p1 = [len * 0.5, bend], p2 = [len, 0];
  const sc = stem || colors[0];
  let out = `<path d="M0,0 Q${f(p1[0])},${f(p1[1])} ${len},0" fill="none" stroke="${sc}" stroke-width="${sw}" stroke-linecap="round"/>`;
  for (let i = 0; i < n; i++) {
    const t = 0.1 + (0.86 * i) / Math.max(1, n - 1);
    const [x, y] = quad(p0, p1, p2, t);
    const a = quadTan(p0, p1, p2, t);
    const fade = 1 - 0.45 * t;
    const c = colors[Math.floor(r() * colors.length)];
    for (const side of kind === 'fern' || kind === 'laurel' ? [-1, 1] : [i % 2 ? -1 : 1]) {
      let L, W, ang;
      if (kind === 'eucalyptus') { L = 34 * leafScale * fade; W = 15 * leafScale * fade; ang = 70; }
      else if (kind === 'willow') { L = 62 * leafScale * fade; W = 7 * leafScale * fade; ang = 32; }
      else if (kind === 'fern') { L = 30 * leafScale * (1 - 0.6 * t); W = 5 * leafScale; ang = 62; }
      else if (kind === 'laurel') { L = 40 * leafScale * fade; W = 11 * leafScale * fade; ang = 40; }
      else { L = 46 * leafScale * fade; W = 10 * leafScale * fade; ang = 38; }
      const rot = a + side * (ang + r.range(-8, 8));
      const sw2 = line ? `fill="none" stroke="${c}" stroke-width="${sw}"` : `fill="${c}" fill-opacity="${f(r.range(0.78, 1) * opacity)}"`;
      if (kind === 'eucalyptus') {
        out += `<g transform="translate(${f(x)},${f(y)}) rotate(${f(rot)})"><ellipse cx="${f(L * 0.55)}" cy="0" rx="${f(L * 0.55)}" ry="${f(W)}" ${sw2}/></g>`;
      } else {
        out += `<g transform="translate(${f(x)},${f(y)}) rotate(${f(rot)})"><path d="${leafPath(L, W)}" ${sw2}/>${line ? '' : `<path d="M1,0 L${f(L * 0.85)},0" stroke="${sc}" stroke-opacity=".35" stroke-width=".7"/>`}</g>`;
      }
    }
    if (berries && i % 3 === 1) {
      const [bx, by] = pol(10, a + 90 * (i % 2 ? 1 : -1));
      out += `<circle cx="${f(x + bx)}" cy="${f(y + by)}" r="${f(4.5 * leafScale)}" fill="${berries}"/>`;
    }
  }
  const tipA = quadTan(p0, p1, p2, 1);
  if (kind !== 'fern') {
    const L = (kind === 'eucalyptus' ? 22 : 34) * leafScale, W = (kind === 'eucalyptus' ? 11 : 8) * leafScale;
    out += `<g transform="translate(${len},0) rotate(${f(tipA)})">${kind === 'eucalyptus' ? `<ellipse cx="${f(L * .5)}" cy="0" rx="${f(L * .5)}" ry="${f(W)}" fill="${colors[0]}"/>` : `<path d="${leafPath(L, W)}" ${line ? `fill="none" stroke="${colors[0]}" stroke-width="${sw}"` : `fill="${colors[0]}"`}/>`}</g>`;
  }
  return `<g opacity="${opacity}">${out}</g>`;
}

/** Big rose leaf with a serrated-ish edge and veins. Points along +x. */
export function bigLeaf({ L = 90, W = 34, color = '#8e9a7b', vein = '#5f6b52', line = false, sw = 1.3 } = {}) {
  const d = `M0,0 C${f(L * .2)},${f(-W)} ${f(L * .65)},${f(-W * 1.05)} ${f(L)},0 C${f(L * .62)},${f(W * .95)} ${f(L * .2)},${f(W * .9)} 0,0Z`;
  let v = `<path d="M2,0 Q${f(L * .5)},${f(-2)} ${f(L * .95)},0" stroke="${vein}" stroke-width="${line ? sw : 1}" fill="none" opacity="${line ? 1 : .55}"/>`;
  for (let i = 1; i < 5; i++) {
    const x = L * (0.15 + i * 0.16);
    v += `<path d="M${f(x)},0 q${f(L * .1)},${f(-W * .35)} ${f(L * .16)},${f(-W * .55 * (1 - i * .12))} M${f(x)},0 q${f(L * .1)},${f(W * .35)} ${f(L * .16)},${f(W * .5 * (1 - i * .12))}" stroke="${vein}" stroke-width="${line ? sw * .7 : .7}" fill="none" opacity="${line ? .9 : .35}"/>`;
  }
  return line ? `<path d="${d}" fill="none" stroke="${vein}" stroke-width="${sw}"/>${v}` : `<path d="${d}" fill="${color}"/>${v}`;
}

/* ------------------------------------------------------------------- flowers */
/** Painterly rose seen from above. Use inside a group with filter="url(#wc)". */
export function rose({ r = 60, light = '#f3d9d1', mid = '#e2a99c', dark = '#a8645a', seed = 1, edge = null } = {}) {
  const R = rng(seed);
  const g = id('rg');
  let out = `<defs><radialGradient id="${g}" cx="0" cy="0" r="${r}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${dark}"/><stop offset=".45" stop-color="${mid}"/><stop offset="1" stop-color="${light}"/></radialGradient>
  <radialGradient id="${g}b" cx="0" cy="0" r="${r}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${dark}" stop-opacity=".9"/><stop offset=".6" stop-color="${mid}" stop-opacity=".0"/></radialGradient></defs>`;
  const layers = [[1, 6, 1.0], [0.8, 5, 0.95], [0.6, 5, 0.9], [0.42, 4, 0.9]];
  const ec = edge || light;
  layers.forEach(([s, n, o], li) => {
    const off = R.range(0, 360);
    for (let i = 0; i < n; i++) {
      const a = off + (360 * i) / n + R.range(-10, 10);
      const h = r * s * R.range(0.92, 1.05), w = h * R.range(0.62, 0.78);
      const d = `M0,${f(-h * .12)} C${f(-w * 1.05)},${f(-h * .25)} ${f(-w * .95)},${f(-h * 1.02)} 0,${f(-h)} C${f(w * .95)},${f(-h * 1.02)} ${f(w * 1.05)},${f(-h * .25)} 0,${f(-h * .12)}Z`;
      out += `<path d="${d}" transform="rotate(${f(a)})" fill="url(#${g})" fill-opacity="${o}" stroke="${ec}" stroke-opacity=".75" stroke-width="${f(Math.max(1, r / 40))}"/>`;
    }
    if (li === 1) out += `<circle r="${f(r * .75)}" fill="url(#${g}b)"/>`;
  });
  // swirling heart
  let sw = '';
  for (let i = 0; i < 5; i++) {
    const rr = r * (0.28 - i * 0.045), a0 = R.range(0, 360);
    const [x1, y1] = pol(rr, a0), [x2, y2] = pol(rr, a0 + 200);
    sw += `<path d="M${f(x1)},${f(y1)} A${f(rr)},${f(rr * .85)} 0 0 1 ${f(x2)},${f(y2)}" fill="none" stroke="${dark}" stroke-opacity=".7" stroke-width="${f(Math.max(1.2, r / 28))}" stroke-linecap="round"/>`;
  }
  out += `<circle r="${f(r * .26)}" fill="${mid}" fill-opacity=".85"/>` + sw;
  return out;
}

/** Simple n-petal blossom (cherry/plum/daisy-ish). */
export function blossom({ r = 18, petals = 5, color = '#f1cfc6', center = '#c9936f', stroke = null, line = false, sw = 1.2, seed = 1, round = 0.75 } = {}) {
  const R = rng(seed);
  let out = '';
  const off = R.range(0, 360);
  for (let i = 0; i < petals; i++) {
    const a = off + (360 * i) / petals;
    const h = r, w = r * round * (5 / petals) * 1.05;
    const d = `M0,0 C${f(-w)},${f(-h * .35)} ${f(-w * .8)},${f(-h)} 0,${f(-h)} C${f(w * .8)},${f(-h)} ${f(w)},${f(-h * .35)} 0,0Z`;
    out += line
      ? `<path d="${d}" transform="rotate(${f(a)})" fill="none" stroke="${stroke || color}" stroke-width="${sw}"/>`
      : `<path d="${d}" transform="rotate(${f(a)})" fill="${color}" ${stroke ? `stroke="${stroke}" stroke-width="${sw}"` : ''}/>`;
  }
  out += line ? `<circle r="${f(r * .16)}" fill="${stroke || color}"/>` : `<circle r="${f(r * .22)}" fill="${center}"/>`;
  return out;
}

/** Daisy with many thin petals. */
export function daisy({ r = 26, petals = 16, color = '#fffaf0', center = '#e2b45a', stroke = '#d8cbb5', seed = 3 } = {}) {
  let out = '';
  for (let i = 0; i < petals; i++) {
    out += `<ellipse cx="0" cy="${f(-r * .55)}" rx="${f(r * .14)}" ry="${f(r * .48)}" transform="rotate(${f((360 * i) / petals)})" fill="${color}" stroke="${stroke}" stroke-width=".8"/>`;
  }
  return out + `<circle r="${f(r * .26)}" fill="${center}"/>`;
}

/** Baby's breath spray, grows upward (−y). */
export function babysBreath({ h = 120, color = '#fbf6ee', stem = '#a5ad93', seed = 2, density = 1, dot = 3.4 } = {}) {
  const R = rng(seed);
  let out = '';
  const branch = (x, y, a, len, depth) => {
    const [dx, dy] = pol(len, a);
    out += `<path d="M${f(x)},${f(y)} L${f(x + dx)},${f(y + dy)}" stroke="${stem}" stroke-width="${f(0.6 + depth * .35)}" stroke-linecap="round"/>`;
    if (depth === 0) {
      const s = dot * R.range(.8, 1.2);
      for (let k = 0; k < 5; k++) { const [px, py] = pol(s * .55, k * 72 + R.range(0, 60)); out += `<circle cx="${f(x + dx + px)}" cy="${f(y + dy + py)}" r="${f(s * .55)}" fill="${color}"/>`; }
      out += `<circle cx="${f(x + dx)}" cy="${f(y + dy)}" r="${f(s * .35)}" fill="#e9dcc3"/>`;
      return;
    }
    const kids = Math.round((depth > 1 ? 3 : 3) * density);
    for (let k = 0; k < kids; k++) branch(x + dx, y + dy, a + R.range(-48, 48), len * R.range(.45, .7), depth - 1);
  };
  branch(0, 0, -90, h * 0.42, 3);
  return out;
}

/** Wildflower stem: thin stem with a small bloom on top. Grows upward. */
export function wildflower({ h = 140, bend = 12, bloom = 'blossom', color = '#e8b7a7', center = '#c58b5c', stem = '#8f9b7c', seed = 1, r = 12 } = {}) {
  const R = rng(seed);
  let out = `<path d="M0,0 Q${f(bend)},${f(-h * .5)} ${f(bend * .3)},${f(-h)}" stroke="${stem}" stroke-width="1.3" fill="none"/>`;
  const lx = bend * .6, ly = -h * .35;
  out += `<g transform="translate(${f(lx)},${f(ly)}) rotate(${f(-60 + R.range(-10, 10))})"><path d="${leafPath(28, 5)}" fill="${stem}"/></g>`;
  const tx = bend * .3, ty = -h;
  if (bloom === 'daisy') out += `<g transform="translate(${f(tx)},${f(ty)})">${daisy({ r: r * 1.3, color, center })}</g>`;
  else if (bloom === 'bell') {
    for (let i = 0; i < 4; i++) out += `<g transform="translate(${f(tx + 6 + i * 2)},${f(ty + 14 + i * 16)})"><path d="M-5,0 Q-6,10 -1,11 Q0,8 1,11 Q6,10 5,0 Q0,-4 -5,0Z" fill="${color}"/></g>`;
  } else if (bloom === 'lavender') {
    for (let i = 0; i < 9; i++) out += `<ellipse cx="${f(tx + (i % 2 ? 3 : -3))}" cy="${f(ty + i * 6)}" rx="3.2" ry="4.6" fill="${color}" opacity="${f(1 - i * .04)}"/>`;
  } else out += `<g transform="translate(${f(tx)},${f(ty)})">${blossom({ r, color, center, seed })}</g>`;
  return out;
}

/** Tulip head (line or fill). */
export function tulip({ s = 1, color = '#e9b4a5', line = false, stroke = '#6b4a3a', sw = 1.3 } = {}) {
  const d = `M0,0 C-22,-4 -24,-36 -16,-52 L-8,-40 L0,-56 L8,-40 L16,-52 C24,-36 22,-4 0,0Z`;
  return `<g transform="scale(${s})">${line ? `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}"/>` : `<path d="${d}" fill="${color}"/>`}</g>`;
}

/** Corner bouquet: painterly roses + leaves + sprigs + baby's breath. Origin = anchor, fans out towards `dir` degrees. */
export function bouquet({ dir = 45, scale = 1, seed = 1, roses = [], leaf = ['#9aa588', '#7f8c6e', '#b7bfa5'], vein = '#55604a', breath = '#fffaf2', sprigColors = null, small = ['#f2cfc4', '#e8b7aa'], extra = 'blossom', spread = 70, reach = 1 } = {}) {
  const R = rng(seed);
  const P = (d, a) => pol(d * scale * reach, dir + a);
  let back = '', mid = '', front = '';
  // long sprigs reaching outwards
  for (let i = 0; i < 6; i++) {
    const a = -spread + (2 * spread * (i + R.range(.1, .9))) / 6;
    const [x, y] = P(R.range(20, 60), a * .5);
    back += `<g transform="translate(${f(x)},${f(y)}) rotate(${f(dir + a)}) scale(${f(scale)})">${sprig({ len: R.range(200, 290), bend: R.range(-40, 40), n: 9, kind: R.pick(['olive', 'eucalyptus', 'willow', 'eucalyptus']), colors: sprigColors || leaf, stem: vein, seed: seed * 13 + i })}</g>`;
  }
  // big leaves fanned
  for (let i = 0; i < 9; i++) {
    const a = -spread * 1.1 + (2.2 * spread * (i + R.range(.2, .8))) / 9;
    const [x, y] = P(R.range(40, 120), a * .4);
    mid += `<g transform="translate(${f(x)},${f(y)}) rotate(${f(dir + a)}) scale(${f(scale)})">${bigLeaf({ L: R.range(95, 135), W: R.range(30, 40), color: R.pick(leaf), vein })}</g>`;
  }
  // baby's breath
  let bb = '';
  for (let i = 0; i < 5; i++) {
    const a = -spread + (2 * spread * (i + R.range(.2, .8))) / 5;
    const [x, y] = P(R.range(140, 200), a * .7);
    bb += `<g transform="translate(${f(x)},${f(y)}) rotate(${f(dir + a + 90)}) scale(${f(scale)})">${babysBreath({ h: R.range(100, 150), color: breath, stem: vein, seed: seed * 7 + i })}</g>`;
  }
  // small blossoms
  for (let i = 0; i < 5; i++) {
    const a = R.range(-spread, spread);
    const [x, y] = P(R.range(130, 230), a * .8);
    front += `<g transform="translate(${f(x)},${f(y)}) scale(${f(scale)})">${extra === 'daisy' ? daisy({ r: 22 }) : blossom({ r: R.range(14, 21), color: R.pick(small), center: vein, seed: i + seed })}</g>`;
  }
  roses.forEach((ro, i) => {
    const [x, y] = P(ro.d ?? [90, 175, 170, 240][i % 4], ro.a ?? [0, 34, -36, 8][i % 4]);
    front += `<g transform="translate(${f(x)},${f(y)}) scale(${f(scale)})">${rose({ ...ro, seed: seed * 3 + i })}</g>`;
  });
  return `<g><g filter="url(#soft)">${back}${mid}</g>${bb}<g filter="url(#wc)">${front}</g></g>`;
}

/* -------------------------------------------------------------------- frames */
export const archPath = (x, y, w, h) => `M${x},${y + h} L${x},${y + w / 2} A${w / 2},${w / 2} 0 0 1 ${x + w},${y + w / 2} L${x + w},${y + h}Z`;

/** Pointed (mihrab) arch, opening downward to y+h. */
export function mihrabPath(x, y, w, h, peak = 0.32) {
  const cx = x + w / 2, sh = w * peak;
  return `M${x},${y + h} L${x},${y + sh + w * .32} C${x},${y + sh * .9} ${cx - w * .18},${y + sh * .35} ${cx},${y} C${cx + w * .18},${y + sh * .35} ${x + w},${y + sh * .9} ${x + w},${y + sh + w * .32} L${x + w},${y + h}Z`;
}

/** Scalloped rectangle path. */
export function scallopPath(x, y, w, h, s = 30) {
  const nx = Math.round(w / s), ny = Math.round(h / s), sx = w / nx, sy = h / ny;
  let d = `M${x},${y}`;
  for (let i = 0; i < nx; i++) d += ` a${f(sx / 2)},${f(sx / 2.2)} 0 0 1 ${f(sx)},0`;
  for (let i = 0; i < ny; i++) d += ` a${f(sy / 2.2)},${f(sy / 2)} 0 0 1 0,${f(sy)}`;
  for (let i = 0; i < nx; i++) d += ` a${f(sx / 2)},${f(sx / 2.2)} 0 0 1 ${f(-sx)},0`;
  for (let i = 0; i < ny; i++) d += ` a${f(sy / 2.2)},${f(sy / 2)} 0 0 1 0,${f(-sy)}`;
  return d + 'Z';
}

/** Cartouche (rectangle with concave notched corners). */
export function cartouchePath(x, y, w, h, c = 40) {
  return `M${x + c},${y} L${x + w - c},${y} A${c},${c} 0 0 0 ${x + w},${y + c} L${x + w},${y + h - c} A${c},${c} 0 0 0 ${x + w - c},${y + h} L${x + c},${y + h} A${c},${c} 0 0 0 ${x},${y + h - c} L${x},${y + c} A${c},${c} 0 0 0 ${x + c},${y}Z`;
}

/** Calligraphic flourish (horizontal), centred on origin. */
export function flourish({ w = 240, color = '#8a6a4f', sw = 1.4, style = 1 } = {}) {
  const h = w / 2;
  if (style === 2) {
    return `<g fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round">
      <path d="M${-h},0 C${-h * .6},-14 ${-h * .35},14 ${-h * .12},0 C${-h * .05},-6 -10,-10 0,-4 C10,-10 ${h * .05},-6 ${h * .12},0 C${h * .35},14 ${h * .6},-14 ${h},0"/>
      <circle cx="0" cy="3" r="2.6" fill="${color}" stroke="none"/></g>`;
  }
  if (style === 3) {
    return `<g fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round">
      <path d="M${-h},0 L-22,0 M22,0 L${h},0"/><path d="M-14,0 L0,-8 L14,0 L0,8Z"/></g>`;
  }
  return `<g fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round">
    <path d="M${-h},2 C${-h * .7},2 ${-h * .55},-10 ${-h * .35},-10 C${-h * .2},-10 ${-h * .2},4 ${-h * .32},4 C${-h * .42},4 ${-h * .38},-6 ${-h * .25},-4 C${-h * .12},-2 -16,2 0,2 C16,2 ${h * .12},-2 ${h * .25},-4 C${h * .38},-6 ${h * .42},4 ${h * .32},4 C${h * .2},4 ${h * .2},-10 ${h * .35},-10 C${h * .55},-10 ${h * .7},2 ${h},2"/>
    <circle cx="0" cy="2" r="2.4" fill="${color}" stroke="none"/></g>`;
}

/** Corner flourish for classic frames; draws in the top-left corner, pointing into +x,+y. */
export function cornerFlourish({ s = 60, color = '#9b7b55', sw = 1.4 } = {}) {
  return `<g fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round">
   <path d="M0,${s} C0,${s * .4} ${s * .4},0 ${s},0"/>
   <path d="M${s * .18},${s * .9} C${s * .2},${s * .45} ${s * .45},${s * .2} ${s * .9},${s * .18}"/>
   <path d="M${s * .3},${s * .3} c${s * .12},-${s * .2} ${s * .35},-${s * .1} ${s * .2},${s * .05} c-${s * .1},${s * .1} -${s * .25},${s * .05} -${s * .2},-${s * .05}"/>
   <circle cx="${s * .28}" cy="${s * .28}" r="${s * .05}" fill="${color}" stroke="none"/></g>`;
}

/* ------------------------------------------------------- islamic & malay */
/** 8-point star (two rotated squares). */
export function star8({ r = 30, color = '#b8955a', fill = 'none', sw = 1.3, inner = true } = {}) {
  const sq = (a) => [0, 1, 2, 3].map((i) => pol(r, a + i * 90)).map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
  let out = `<polygon points="${sq(0)}" fill="${fill}" stroke="${color}" stroke-width="${sw}"/><polygon points="${sq(45)}" fill="${fill}" stroke="${color}" stroke-width="${sw}"/>`;
  if (inner) out += `<circle r="${f(r * .38)}" fill="none" stroke="${color}" stroke-width="${f(sw * .8)}"/>`;
  return out;
}

/** Repeating girih-like pattern as an SVG <pattern>. Returns {def, fill}. */
export function islamicPattern({ s = 80, color = '#c9ab78', sw = 1, op = 0.5 } = {}) {
  const pid = id('ip');
  const h = s / 2;
  const def = `<pattern id="${pid}" width="${s}" height="${s}" patternUnits="userSpaceOnUse"><g opacity="${op}" transform="translate(${h},${h})">${star8({ r: h * .62, color, sw, inner: false })}</g>
  <g opacity="${op}" fill="none" stroke="${color}" stroke-width="${sw}"><path d="M0,0 L${f(h * .38)},${f(h * .38)} M${s},0 L${f(s - h * .38)},${f(h * .38)} M0,${s} L${f(h * .38)},${f(s - h * .38)} M${s},${s} L${f(s - h * .38)},${f(s - h * .38)}"/></g></pattern>`;
  return { def, fill: `url(#${pid})` };
}

export function crescent({ r = 40, color = '#c8a76a', off = 0.36 } = {}) {
  const m = id('cm');
  return `<defs><mask id="${m}"><circle r="${r}" fill="#fff"/><circle cx="${f(r * off)}" cy="${f(-r * off * .55)}" r="${f(r * .86)}" fill="#000"/></mask></defs><circle r="${r}" fill="${color}" mask="url(#${m})"/>`;
}

export function star5({ r = 10, color = '#c8a76a', inner = 0.45 } = {}) {
  const pts = [];
  for (let i = 0; i < 10; i++) pts.push(pol(i % 2 ? r * inner : r, -90 + i * 36));
  return `<polygon points="${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' ')}" fill="${color}"/>`;
}

export function sparkle({ r = 12, color = '#c8a76a', thin = 0.18 } = {}) {
  const t = r * thin;
  return `<path d="M0,${-r} C${t},${-t} ${t},${-t} ${r},0 C${t},${t} ${t},${t} 0,${r} C${-t},${t} ${-t},${t} ${-r},0 C${-t},${-t} ${-t},${-t} 0,${-r}Z" fill="${color}"/>`;
}

/** Pucuk rebung (bamboo shoot) songket band: a row of stacked triangles with inner motifs. */
export function pucukRebung({ w = 800, h = 70, color = '#c8a35f', bg = 'none', sw = 1.2, n = 10, flip = false } = {}) {
  const tw = w / n;
  let out = bg !== 'none' ? `<rect x="0" y="0" width="${w}" height="${h}" fill="${bg}"/>` : '';
  for (let i = 0; i < n; i++) {
    const x = i * tw;
    out += `<path d="M${f(x)},${h} L${f(x + tw / 2)},0 L${f(x + tw)},${h}" fill="none" stroke="${color}" stroke-width="${sw}"/>`;
    out += `<path d="M${f(x + tw * .2)},${h} L${f(x + tw / 2)},${f(h * .35)} L${f(x + tw * .8)},${h}" fill="none" stroke="${color}" stroke-width="${f(sw * .8)}"/>`;
    out += `<path d="M${f(x + tw / 2)},${f(h * .55)} l${f(tw * .09)},${f(h * .16)} l${f(-tw * .09)},${f(h * .16)} l${f(-tw * .09)},${f(-h * .16)}Z" fill="${color}"/>`;
    out += `<circle cx="${f(x + tw / 2)}" cy="${f(h * .18)}" r="${f(sw * 1.3)}" fill="${color}"/>`;
  }
  out += `<line x1="0" y1="${h + 6}" x2="${w}" y2="${h + 6}" stroke="${color}" stroke-width="${sw}"/><line x1="0" y1="${h + 11}" x2="${w}" y2="${h + 11}" stroke="${color}" stroke-width="${f(sw * .6)}"/>`;
  return flip ? `<g transform="translate(0,${h + 11}) scale(1,-1)">${out}</g>` : out;
}

/** Ketupat (woven rice-cake diamond) with tails. */
export function ketupat({ s = 50, a = '#6f8a5a', b = '#c7b36b', line = '#3f5235' } = {}) {
  const cp = id('kc');
  let out = `<defs><clipPath id="${cp}"><path d="M0,${-s} L${s},0 L0,${s} L${-s},0Z"/></clipPath></defs>`;
  out += `<path d="M0,${-s} L${s},0 L0,${s} L${-s},0Z" fill="${a}"/>`;
  let weave = '';
  const st = s / 3;
  for (let i = -3; i <= 3; i++) {
    weave += `<path d="M${f(i * st - s)},${f(-s)} l${2 * s},${2 * s}" stroke="${b}" stroke-width="${f(st * .42)}"/>`;
    weave += `<path d="M${f(i * st + s)},${f(-s)} l${-2 * s},${2 * s}" stroke="${line}" stroke-opacity=".35" stroke-width="1"/>`;
  }
  out += `<g clip-path="url(#${cp})">${weave}</g><path d="M0,${-s} L${s},0 L0,${s} L${-s},0Z" fill="none" stroke="${line}" stroke-width="1.4"/>`;
  out += `<path d="M0,${-s} C${-s * .2},${-s * 1.5} ${s * .3},${-s * 1.7} ${s * .1},${-s * 2.3} M0,${-s} C${s * .25},${-s * 1.4} ${s * .5},${-s * 1.6} ${s * .45},${-s * 2.1}" fill="none" stroke="${a}" stroke-width="${f(s * .1)}" stroke-linecap="round"/>`;
  return out;
}

/** Pelita (clay oil lamp) with flame. */
export function pelita({ s = 1, body = '#b07a4f', flame = '#f2c46b', dark = '#7a5236' } = {}) {
  return `<g transform="scale(${s})">
   <ellipse cx="0" cy="-58" rx="13" ry="22" fill="${flame}" opacity=".35"/>
   <path d="M0,-74 C9,-58 8,-46 0,-42 C-8,-46 -9,-58 0,-74Z" fill="${flame}"/>
   <path d="M0,-64 C4,-55 3,-48 0,-46 C-3,-48 -4,-55 0,-64Z" fill="#fff6dc"/>
   <path d="M-2,-42 L2,-42 L2,-30 L-2,-30Z" fill="${dark}"/>
   <path d="M-46,-30 C-40,-6 40,-6 46,-30Z" fill="${body}"/>
   <path d="M-46,-30 L46,-30" stroke="${dark}" stroke-width="2"/>
   <path d="M-12,-10 L-16,8 L16,8 L12,-10Z" fill="${dark}"/>
   <ellipse cx="0" cy="9" rx="24" ry="4" fill="${dark}"/></g>`;
}

/** Hanging lantern (fanous) line drawing. Origin at the top of its string. */
export function lantern({ s = 1, color = '#c9a35f', glow = '#f6d690', string = 60, line = 1.4 } = {}) {
  return `<g transform="scale(${s})" fill="none" stroke="${color}" stroke-width="${line}" stroke-linejoin="round">
   <line x1="0" y1="0" x2="0" y2="${string}"/>
   <circle cx="0" cy="${string + 6}" r="6"/>
   <path d="M-18,${string + 22} L0,${string + 12} L18,${string + 22}Z" fill="${color}" fill-opacity=".25"/>
   <ellipse cx="0" cy="${string + 75}" rx="28" ry="36" fill="${glow}" fill-opacity=".22" stroke="none"/>
   <path d="M-22,${string + 22} L22,${string + 22} L28,${string + 92} L-28,${string + 92}Z"/>
   <path d="M-11,${string + 22} L-14,${string + 92} M11,${string + 22} L14,${string + 92} M0,${string + 22} L0,${string + 92}"/>
   <path d="M-24,${string + 46} L24,${string + 46} M-26,${string + 70} L26,${string + 70}" stroke-opacity=".6"/>
   <path d="M-28,${string + 92} L-16,${string + 108} L16,${string + 108} L28,${string + 92}"/>
   <line x1="0" y1="${string + 108}" x2="0" y2="${string + 124}"/><circle cx="0" cy="${string + 127}" r="3" fill="${color}"/></g>`;
}

/* ----------------------------------------------------------- celebrations */
export function balloon({ r = 46, color = '#e8b4a6', hi = '#fff', string = '#9b8f84', len = 160, sway = 18, seed = 1 } = {}) {
  const g = id('bg');
  return `<defs><radialGradient id="${g}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="${hi}" stop-opacity=".55"/><stop offset=".4" stop-color="${color}"/><stop offset="1" stop-color="${color}"/></radialGradient></defs>
   <path d="M0,${f(r * 1.18)} C${sway},${f(r * 1.18 + len * .3)} ${-sway},${f(r * 1.18 + len * .6)} ${f(sway * .4)},${f(r * 1.18 + len)}" fill="none" stroke="${string}" stroke-width="1.2"/>
   <path d="M0,${f(-r)} C${f(r * .62)},${f(-r)} ${f(r * 1.02)},${f(-r * .45)} ${f(r * .98)},${f(r * .08)} C${f(r * .92)},${f(r * .66)} ${f(r * .4)},${f(r * 1.08)} 0,${f(r * 1.12)} C${f(-r * .4)},${f(r * 1.08)} ${f(-r * .92)},${f(r * .66)} ${f(-r * .98)},${f(r * .08)} C${f(-r * 1.02)},${f(-r * .45)} ${f(-r * .62)},${f(-r)} 0,${f(-r)}Z" fill="url(#${g})"/>
   <path d="M-5,${f(r * 1.12)} L5,${f(r * 1.12)} L0,${f(r * 1.2)}Z" fill="${color}"/>`;
}

export function confetti({ w = 1000, h = 1400, n = 60, colors = ['#e8b4a6'], seed = 1, avoid = null, size = 1 } = {}) {
  const R = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = R.range(0, w), y = R.range(0, h);
    if (avoid && x > avoid[0] && x < avoid[2] && y > avoid[1] && y < avoid[3]) continue;
    const c = R.pick(colors), t = R();
    const a = R.range(0, 360);
    if (t < 0.4) out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R.range(3, 7) * size)}" fill="${c}"/>`;
    else if (t < 0.75) out += `<rect x="${f(x)}" y="${f(y)}" width="${f(R.range(10, 18) * size)}" height="${f(5 * size)}" rx="2" fill="${c}" transform="rotate(${f(a)} ${f(x)} ${f(y)})"/>`;
    else out += `<path d="M${f(x)},${f(y)} q6,-8 12,0 t12,0" fill="none" stroke="${c}" stroke-width="${f(3 * size)}" stroke-linecap="round" transform="rotate(${f(a)} ${f(x)} ${f(y)})"/>`;
  }
  return out;
}

/** Bunting flags hanging along a curve from (0,0) to (w,0). */
export function bunting({ w = 800, sag = 70, n = 11, colors = ['#e9b8a8', '#a9c3b5', '#f1d79a'], string = '#9d8f80' } = {}) {
  let out = `<path d="M0,0 Q${w / 2},${sag * 2} ${w},0" fill="none" stroke="${string}" stroke-width="1.4"/>`;
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n;
    const [x, y] = quad([0, 0], [w / 2, sag * 2], [w, 0], t);
    const a = quadTan([0, 0], [w / 2, sag * 2], [w, 0], t);
    out += `<g transform="translate(${f(x)},${f(y)}) rotate(${f(a)})"><path d="M-20,0 L20,0 L0,42Z" fill="${colors[i % colors.length]}"/></g>`;
  }
  return out;
}

export function candle({ h = 120, w = 18, color = '#f3e6d3', flame = '#f0b65a', line = null } = {}) {
  const s = line ? `fill="none" stroke="${line}" stroke-width="1.3"` : `fill="${color}"`;
  return `<ellipse cx="0" cy="${-h - 30}" rx="16" ry="26" fill="${flame}" opacity=".18"/>
   <path d="M0,${-h - 34} C7,${-h - 20} 6,${-h - 10} 0,${-h - 6} C-6,${-h - 10} -7,${-h - 20} 0,${-h - 34}Z" fill="${flame}"/>
   <line x1="0" y1="${-h - 6}" x2="0" y2="${-h}" stroke="#5b4636" stroke-width="1.4"/>
   <rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="2" ${s}/>`;
}

export function coupe({ s = 1, color = '#c9a96e', sw = 1.4, fill = null } = {}) {
  return `<g transform="scale(${s})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round">
   <path d="M-34,0 C-30,22 30,22 34,0Z" ${fill ? `fill="${fill}"` : ''}/>
   <path d="M-30,6 C-24,16 24,16 30,6" stroke-opacity=".4"/>
   <path d="M0,16 L0,70 M-20,72 C-10,66 10,66 20,72"/></g>`;
}

export function rings({ r = 26, color = '#b89463', sw = 2 } = {}) {
  return `<g fill="none" stroke="${color}" stroke-width="${sw}"><circle cx="${-r * .55}" cy="0" r="${r}"/><circle cx="${r * .55}" cy="0" r="${r}"/>
   <path d="M${-r * .55},${-r} l-6,-9 l6,-6 l6,6Z" fill="${color}" fill-opacity=".35"/></g>`;
}

export function bow({ s = 1, color = '#c98b82', line = false, sw = 1.6, dark = null } = {}) {
  const d = dark || color;
  const st = line ? `fill="none" stroke="${color}" stroke-width="${sw}"` : `fill="${color}"`;
  return `<g transform="scale(${s})" stroke-linejoin="round">
   <path d="M0,0 C-20,-30 -62,-36 -60,-8 C-58,14 -22,10 0,0Z" ${st}/>
   <path d="M0,0 C20,-30 62,-36 60,-8 C58,14 22,10 0,0Z" ${st}/>
   <path d="M-3,4 C-12,26 -26,50 -36,72 L-24,70 L-18,80 C-10,56 -4,30 0,6Z" ${st}/>
   <path d="M3,4 C12,26 26,50 36,72 L24,70 L18,80 C10,56 4,30 0,6Z" ${st}/>
   <ellipse cx="0" cy="1" rx="8" ry="9" ${line ? `fill="none" stroke="${color}" stroke-width="${sw}"` : `fill="${d}"`}/>
   ${line ? '' : `<path d="M-50,-12 C-38,-14 -22,-8 -6,-1 M50,-12 C38,-14 22,-8 6,-1" stroke="${d}" stroke-width="1.2" fill="none" opacity=".5"/>`}</g>`;
}

export function heart({ s = 10, color = '#c98b82', line = false, sw = 1.2 } = {}) {
  const d = `M0,${s * .9} C${-s * 1.4},${-s * .1} ${-s * .7},${-s * 1.1} 0,${-s * .35} C${s * .7},${-s * 1.1} ${s * 1.4},${-s * .1} 0,${s * .9}Z`;
  return line ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}"/>` : `<path d="${d}" fill="${color}"/>`;
}

export function cloud({ s = 1, color = '#fff', stroke = null } = {}) {
  return `<g transform="scale(${s})"><path d="M-60,20 C-80,20 -82,-8 -60,-10 C-62,-34 -30,-42 -18,-24 C-10,-48 30,-46 32,-18 C52,-28 76,-10 64,10 C80,14 76,22 60,20Z" fill="${color}" ${stroke ? `stroke="${stroke}" stroke-width="1.5"` : ''}/></g>`;
}

export function mortarboard({ s = 1, color = '#2f3a52', tassel = '#c9a35f', line = false, sw = 1.6 } = {}) {
  const st = line ? `fill="none" stroke="${color}" stroke-width="${sw}"` : `fill="${color}"`;
  return `<g transform="scale(${s})" stroke-linejoin="round">
    <path d="M-34,6 L-34,28 C-20,38 20,38 34,28 L34,6" ${st}/>
    <path d="M0,-24 L70,0 L0,24 L-70,0Z" ${st}/>
    ${line ? '' : `<path d="M0,-24 L70,0 L0,24 L-70,0Z" fill="#fff" fill-opacity=".08"/>`}
    <path d="M0,0 L50,10 L50,52" fill="none" stroke="${tassel}" stroke-width="2.2"/>
    <path d="M46,52 L54,52 L57,74 L43,74Z" fill="${tassel}"/><circle r="4" fill="${tassel}"/></g>`;
}

/** Laurel wreath (two arcs of leaves), centred, radius r, open at the top. */
export function laurel({ r = 120, color = '#9c8456', n = 13, line = false, sw = 1.2, open = 50, leaf = 1 } = {}) {
  let out = '';
  for (const side of [-1, 1]) {
    const a0 = 90, a1 = 90 - side * (180 - open);
    out += `<path d="M${f(pol(r, a0)[0])},${f(pol(r, a0)[1])} A${r},${r} 0 0 ${side > 0 ? 0 : 1} ${f(pol(r, a1)[0])},${f(pol(r, a1)[1])}" fill="none" stroke="${color}" stroke-width="${sw}"/>`;
    for (let i = 1; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / (n + .5);
      const [x, y] = pol(r, a);
      const tang = a - side * 90;
      for (const k of [-1, 1]) {
        const L = 30 * leaf * (1 - i * 0.025), W = 8 * leaf;
        out += `<g transform="translate(${f(x)},${f(y)}) rotate(${f(tang + k * 32 + (side < 0 ? 180 : 0))})"><path d="${leafPath(L, W)}" ${line ? `fill="none" stroke="${color}" stroke-width="${sw}"` : `fill="${color}"`}/></g>`;
      }
    }
  }
  return out;
}

export function houseLine({ s = 1, color = '#7a5a46', sw = 1.6 } = {}) {
  return `<g transform="scale(${s})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round">
   <path d="M-80,0 L0,-70 L80,0"/><path d="M-64,-12 L-64,80 L64,80 L64,-12"/>
   <path d="M-18,80 L-18,28 L18,28 L18,80"/><circle cx="10" cy="56" r="2.4" fill="${color}"/>
   <path d="M-50,10 h24 v24 h-24Z M-38,10 v24 M-50,22 h24"/><path d="M26,10 h24 v24 h-24Z M38,10 v24 M26,22 h24"/>
   <path d="M40,-36 L40,-60 L54,-60 L54,-24"/>
   <path d="M47,-70 c-6,-8 4,-12 -2,-20 M53,-74 c-6,-8 4,-12 -2,-20" stroke-opacity=".6"/>
   <path d="M-120,80 L120,80"/>
   <path d="M-100,80 c-4,-20 8,-30 0,-46 c-10,14 -6,30 0,46Z M100,80 c-4,-16 6,-26 0,-38 c-8,12 -5,24 0,38Z" fill="${color}" fill-opacity=".15"/></g>`;
}

export function keyLine({ s = 1, color = '#7a5a46', sw = 1.6 } = {}) {
  return `<g transform="scale(${s})" fill="none" stroke="${color}" stroke-width="${sw}"><circle cx="-40" cy="0" r="16"/><circle cx="-40" cy="0" r="6"/><path d="M-24,0 L44,0 M30,0 v12 M40,0 v9"/></g>`;
}

export function pine({ len = 200, color = '#3e5a46', seed = 1, n = 22, sw = 1.3 } = {}) {
  const R = rng(seed);
  let out = `<path d="M0,0 L${len},0" stroke="${color}" stroke-width="${sw * 1.4}"/>`;
  for (let i = 0; i < n; i++) {
    const x = (len * (i + 1)) / (n + 1);
    for (const sd of [-1, 1]) {
      const L = R.range(22, 30) * (1 - (i / n) * .35);
      out += `<path d="M${f(x)},0 l${f(L * .6)},${f(sd * L * .8)}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`;
    }
  }
  return out;
}

export function bauble({ r = 22, color = '#a7473f', hi = '#fff', cap = '#c9a35f', string = 50 } = {}) {
  const g = id('bb');
  return `<defs><radialGradient id="${g}" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="${hi}" stop-opacity=".6"/><stop offset=".35" stop-color="${color}"/><stop offset="1" stop-color="${color}"/></radialGradient></defs>
  <line x1="0" y1="${-string}" x2="0" y2="${-r - 6}" stroke="${cap}" stroke-width="1"/><rect x="-6" y="${-r - 7}" width="12" height="8" rx="1" fill="${cap}"/><circle r="${r}" fill="url(#${g})"/>`;
}

export function holly({ s = 1, leaf = '#3f5c46', berry = '#a2443c' } = {}) {
  const hl = 'M0,0 C8,-6 14,-4 18,-10 C20,-4 26,-4 30,-8 C30,-2 36,0 40,0 C36,0 30,2 30,8 C26,4 20,4 18,10 C14,4 8,6 0,0Z';
  return `<g transform="scale(${s})"><path d="${hl}" fill="${leaf}" transform="rotate(-20)"/><path d="${hl}" fill="${leaf}" transform="rotate(200)"/><circle cx="-2" cy="-6" r="5" fill="${berry}"/><circle cx="6" cy="2" r="5" fill="${berry}"/><circle cx="-6" cy="4" r="5" fill="${berry}"/></g>`;
}

export function firework({ r = 80, color = '#d8b874', n = 18, seed = 1, sw = 1.4, dots = true } = {}) {
  const R = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) {
    const a = (360 * i) / n + R.range(-4, 4);
    const r0 = r * R.range(.25, .4), r1 = r * R.range(.75, 1);
    const [x0, y0] = pol(r0, a), [x1, y1] = pol(r1, a);
    out += `<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`;
    if (dots) { const [x2, y2] = pol(r1 + 8, a); out += `<circle cx="${f(x2)}" cy="${f(y2)}" r="${f(sw * 1.2)}" fill="${color}"/>`; }
  }
  return out;
}

export function lemon({ s = 1, color = '#f0d46b', dark = '#d7b441', leaf = '#7e9a62' } = {}) {
  return `<g transform="scale(${s})"><path d="M-46,0 C-50,-6 -44,-10 -40,-12 C-30,-34 30,-34 40,-12 C44,-10 50,-6 46,0 C50,6 44,10 40,12 C30,34 -30,34 -40,12 C-44,10 -50,6 -46,0Z" fill="${color}"/>
   <path d="M-30,-14 C-20,-24 10,-26 24,-18" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/>
   <path d="M-40,12 C-30,34 30,34 40,12" fill="none" stroke="${dark}" stroke-width="2" opacity=".6"/>
   <g transform="translate(28,-20) rotate(-40)"><path d="${leafPath(46, 13)}" fill="${leaf}"/><path d="M2,0 L40,0" stroke="#5d7547" stroke-width=".8"/></g></g>`;
}

export function lemonSlice({ r = 34, rind = '#e8c64e', flesh = '#f6e39a', pith = '#fff8df' } = {}) {
  let out = `<circle r="${r}" fill="${rind}"/><circle r="${r * .88}" fill="${pith}"/><circle r="${r * .8}" fill="${flesh}"/>`;
  for (let i = 0; i < 10; i++) { const [x, y] = pol(r * .78, i * 36); out += `<line x1="0" y1="0" x2="${f(x)}" y2="${f(y)}" stroke="${pith}" stroke-width="2"/>`; }
  return out + `<circle r="${r * .1}" fill="${pith}"/>`;
}

export function rattle({ s = 1, color = '#c7a68a', line = '#8a6f5c' } = {}) {
  return `<g transform="scale(${s})" stroke="${line}" stroke-width="1.5"><circle cx="0" cy="-40" r="26" fill="${color}"/><path d="M-26,-40 h52 M-22,-54 h44 M-22,-26 h44" stroke-opacity=".5" fill="none"/><rect x="-5" y="-14" width="10" height="44" rx="4" fill="${color}"/><circle cx="0" cy="40" r="12" fill="none" stroke-width="5" stroke="${color}"/></g>`;
}

export function bookOpen({ s = 1, color = '#3f5d5c', sw = 1.6 } = {}) {
  return `<g transform="scale(${s})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round">
   <path d="M0,-30 C-30,-44 -70,-44 -100,-34 L-100,40 C-70,30 -30,30 0,44 C30,30 70,30 100,40 L100,-34 C70,-44 30,-44 0,-30Z"/>
   <path d="M0,-30 L0,44"/>${[0, 1, 2, 3].map((i) => `<path d="M-84,${-18 + i * 14} C-60,${-26 + i * 14} -30,${-26 + i * 14} -14,${-16 + i * 14} M14,${-16 + i * 14} C30,${-26 + i * 14} 60,${-26 + i * 14} 84,${-18 + i * 14}" stroke-opacity=".45"/>`).join('')}</g>`;
}

export function sailboat({ s = 1, color = '#3f5d5c', sw = 1.6 } = {}) {
  return `<g transform="scale(${s})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round">
   <path d="M-60,30 L60,30 L44,52 L-44,52Z"/><path d="M0,30 L0,-80"/><path d="M4,-74 L54,20 L4,20Z"/><path d="M-4,-60 L-40,20 L-4,20Z"/>
   <path d="M-120,64 c20,-8 40,8 60,0 s40,-8 60,0 s40,8 60,0 s40,-8 60,0" stroke-opacity=".6"/></g>`;
}

export function ribbonCut({ w = 600, color = '#a9473c', dark = '#7e3029' } = {}) {
  return `<path d="M0,0 C${w * .2},-14 ${w * .3},14 ${w * .45},0 L${w * .45},26 C${w * .3},40 ${w * .2},12 0,26Z" fill="${color}"/>
  <path d="M${w},0 C${w * .8},-14 ${w * .7},14 ${w * .55},0 L${w * .55},26 C${w * .7},40 ${w * .8},12 ${w},26Z" fill="${color}"/>
  <path d="M${w * .45},0 L${w * .48},13 L${w * .45},26 M${w * .55},0 L${w * .52},13 L${w * .55},26" stroke="${dark}" stroke-width="1.4" fill="none"/>`;
}

/** Single-line drawing of two interlocking rings (minimal engagement). */
export function lineRings({ color = '#3b302a', sw = 1.6 } = {}) {
  return `<g fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">
   <path d="M-260,48 C-180,48 -120,52 -38,48 A58,58 0 1 1 -37.9,48 C-10,49 10,47 38,48 A58,58 0 1 1 38.1,48 C120,52 180,48 260,48"/>
   <path d="M-38,-68 l-11,-11 l11,-12 l11,12Z M-49,-79 h22"/></g>`;
}

/** Concentric medallion of petals for luxe/islamic designs. */
export function medallion({ r = 60, color = '#c3a067', sw = 1.2, n = 12 } = {}) {
  let out = `<circle r="${r}" fill="none" stroke="${color}" stroke-width="${sw}"/><circle r="${r * .82}" fill="none" stroke="${color}" stroke-width="${sw * .6}"/>`;
  for (let i = 0; i < n; i++) {
    const a = (360 * i) / n;
    out += `<path d="M0,${-r * .28} C${r * .14},${-r * .45} ${r * .1},${-r * .7} 0,${-r * .78} C${-r * .1},${-r * .7} ${-r * .14},${-r * .45} 0,${-r * .28}Z" transform="rotate(${a})" fill="none" stroke="${color}" stroke-width="${sw}"/>`;
  }
  return out + star8({ r: r * .24, color, sw: sw * .8, inner: false });
}

/** Paper grain overlay (SVG data URI for CSS background). */
export function grainURI({ freq = 0.8, op = 0.08, seed = 3, size = 360, rgb = '0 0 0' } = {}) {
  const [r, g, b] = rgb.split(' ').map(Number);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='3' seed='${seed}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  ${f(op * 4)} 0 0 0 ${f(-op * 1.4)}'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
  return `url("data:image/svg+xml;utf8,${svg.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23')}")`;
}

/** Large-scale cloudy mottling (watercolour paper wash). */
export function washURI({ color = '#e9d6c4', op = 0.35, seed = 9, freq = 0.004 } = {}) {
  const c = color.replace('#', '');
  const r = parseInt(c.slice(0, 2), 16) / 255, g = parseInt(c.slice(2, 4), 16) / 255, b = parseInt(c.slice(4, 6), 16) / 255;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1000' height='1400'><filter id='w'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='4' seed='${seed}'/><feColorMatrix values='0 0 0 0 ${f(r)}  0 0 0 0 ${f(g)}  0 0 0 0 ${f(b)}  ${op * 3} 0 0 0 -${op}'/></filter><rect width='100%' height='100%' filter='url(%23w)'/></svg>`;
  return `url("data:image/svg+xml;utf8,${svg.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23')}")`;
}

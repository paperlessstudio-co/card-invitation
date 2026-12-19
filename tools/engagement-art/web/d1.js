// DESIGN 1 — painted garden waterfall, cream scalloped plaque, gouache florals with ink linework
import { R, TAU, clamp, lerp, col, shade, H as hx, tf, wash, ink, spline, bristle, dab, paper, mottle, ellipsePts, canvas, text, measure, seed, petalPts } from './lib.js';
import { flower, rose, lily, bell, leaf, stem, bud, flowerCenter } from './flora.js';
import { Scene, drawBlock, drawQR, ease, easeOut } from './scene.js';
import { D } from './data.js';

const C = {
  ink: '#4a2a2c', leafInk: '#2e432c',
  brown: '#6e4232', mauve: '#9b4a6c', peri: '#6670c0', cream: '#fbf1d5',
  g1: '#4b6b3c', g2: '#7f9e55', g3: '#a9bf6e', g4: '#5f8a63', olive: '#8d9650',
};

export function layout(W, H, page) {
  const u = W / 1000;
  let P;
  if (page === 'back') P = { x0: 0.085 * W, x1: 0.915 * W, y0: 0.07 * H, y1: 0.915 * H };
  else if (page === 'video') P = { x0: 0.115 * W, x1: 0.885 * W, y0: 0.215 * H, y1: 0.80 * H };
  else P = { x0: 0.165 * W, x1: 0.835 * W, y0: 0.205 * H, y1: 0.83 * H };
  P.w = P.x1 - P.x0; P.h = P.y1 - P.y0; P.cx = (P.x0 + P.x1) / 2; P.cy = (P.y0 + P.y1) / 2;
  const pondY = page === 'back' ? 0.8 : page === 'video' ? 0.78 : 0.76;
  return { W, H, u, P, page, pondY: pondY * H, st: { ink: C.ink, inkW: 2.2 * u, leafInk: C.leafInk, layers: 12, alpha: 0.09, spread: 0.16, crisp: 0.88, veinA: 0.35, tex: 1 } };
}

// ---------------- background painting ----------------
function weightFoliage(x, y, W, H, L) {
  const l = Math.exp(-Math.pow(x / (0.22 * W), 2)) * (y < L.pondY + 0.02 * H ? 1 : 0.2);
  const r = Math.exp(-Math.pow((W - x) / (0.22 * W), 2)) * (y < L.pondY + 0.02 * H ? 1 : 0.2);
  const t = Math.exp(-Math.pow(y / (0.1 * H), 2)) * 0.8;
  return Math.max(l, r, t);
}
function shoreline(L) {
  const { W, pondY, u } = L; const p = [];
  for (let i = 0; i <= 24; i++) { const x = i / 24 * W; p.push({ x, y: pondY + Math.sin(i * 0.9) * 10 * u + R.gauss() * 6 * u - Math.exp(-Math.pow((x - W / 2) / (0.3 * W), 2)) * 18 * u }); }
  return p;
}
const FALLS = (L) => {
  const { W, H } = L;
  return [
    { x0: 0.36 * W, x1: 0.8 * W, y0: -0.02 * H, y1: 0.085 * H },
    { x0: 0.28 * W, x1: 0.9 * W, y0: 0.095 * H, y1: 0.19 * H },
    { x0: 0.3 * W, x1: 0.84 * W, y0: 0.2 * H, y1: L.pondY - 0.02 * H },
  ];
};

export function paintBackground(ctx, L) {
  const { W, H, u } = L;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#d3dbc6'); g.addColorStop(0.4, '#c0ccb0'); g.addColorStop(L.pondY / H - 0.02, '#b9c9b4'); g.addColorStop(L.pondY / H + 0.01, '#a9c5c6'); g.addColorStop(1, '#8db1b6');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  mottle(ctx, W, H, '#b7c4a4', 40, 0.05, 80 * u, 260 * u);

  // misty distant foliage
  const greens = ['#7e9457', '#97a96a', '#b3c07f', '#5f7a4a', '#c9d3a0', '#a7b48a', '#6f8b62', '#d4d9bb', '#8aa07a'];
  const blossom = ['#ecc6cc', '#f3efe2', '#e8dc9a', '#d9b7d6'];
  const N = Math.floor(W * H / (1400 * u * u) * 1.0);
  for (let i = 0; i < N; i++) {
    const x = R() * W, y = R() * H; if (R() > weightFoliage(x, y, W, H, L)) continue;
    const c = R() < 0.06 ? R.pick(blossom) : R.pick(greens);
    dab(ctx, x, y, R.range(18, 50) * u, R.range(8, 20) * u, R.range(-1.2, 1.2) + (x < W / 2 ? -0.5 : 0.5), c, R.range(0.3, 0.6), 6);
  }
  // waterfall rock tiers
  const falls = FALLS(L);
  const rocks = ['#5f746f', '#7a8f88', '#4b5e5a', '#93a49d', '#6d806d', '#869478', '#3f514d'];
  for (const f of falls) {
    for (let i = 0; i < 520 * (f.x1 - f.x0) / W; i++) {
      const x = R.range(f.x0 - 30 * u, f.x1 + 30 * u), y = R.range(f.y0, f.y1);
      dab(ctx, x, y, R.range(30, 80) * u, R.range(10, 24) * u, R.gauss() * 0.3 + (R() < 0.5 ? 0 : 1.4), R.pick(rocks), 0.45, 7);
    }
    // ledge shadow line
    const lp = []; for (let k = 0; k <= 12; k++) lp.push({ x: lerp(f.x0, f.x1, k / 12), y: f.y0 + Math.sin(k * 1.3) * 4 * u });
    bristle(ctx, lp, { w: 14 * u, c: '#4e605b', n: 8, a: 0.35, dry: 0.1, taper: 0.4 });
  }
  // pond
  const sh = shoreline(L);
  const pg = ctx.createLinearGradient(0, L.pondY, 0, H);
  pg.addColorStop(0, '#b4cfcc'); pg.addColorStop(0.4, '#9cbec0'); pg.addColorStop(1, '#86aeb3');
  ctx.save(); ctx.beginPath(); ctx.moveTo(0, H); sh.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.lineTo(W, H); ctx.closePath();
  ctx.fillStyle = pg; ctx.globalAlpha = 0.92; ctx.fill(); ctx.clip();
  ctx.globalAlpha = 1;
  // reflections of greenery
  for (let i = 0; i < 260; i++) {
    const x = R() * W, y = R.range(L.pondY, L.pondY + 0.07 * H);
    const w = weightFoliage(x, L.pondY - 0.05 * H, W, H, L); if (R() > w) continue;
    dab(ctx, x, y, R.range(30, 70) * u, R.range(6, 12) * u, R.gauss() * 0.08, R.pick(['#7f9b78', '#8fac8d', '#6e8f7a']), 0.3, 5);
  }
  for (let i = 0; i < 420; i++) {
    const x = R() * W, y = R.range(L.pondY, H);
    dab(ctx, x, y, R.range(40, 140) * u, R.range(4, 10) * u, R.gauss() * 0.05, R.pick(['#6f9da3', '#7ea8ad', '#9cc2c3', '#5f8f98']), 0.35, 5);
  }
  ctx.restore();
  // soften
  const tmp = canvas(W, H); const tx = tmp.getContext('2d'); tx.filter = `blur(${1.3 * u}px)`; tx.drawImage(ctx.canvas, 0, 0);
  ctx.drawImage(tmp, 0, 0);
  // crisp foliage highlights
  for (let i = 0; i < N * 0.45; i++) {
    const x = R() * W, y = R() * L.pondY; if (R() > weightFoliage(x, y, W, H, L) * 0.9) continue;
    dab(ctx, x, y, R.range(10, 26) * u, R.range(4, 9) * u, R.range(-1.4, 1.4), R.pick(['#c9d49c', '#e2e5c6', '#93a965', '#6c8650', '#4f6b40', '#b6c48a']), 0.5, 4);
  }
  // mist at the foot of each fall
  for (const f of falls.slice(0, 2)) {
    for (let k = 0; k < 7; k++) {
      const x = R.range(f.x0, f.x1), y = f.y1 + R.gauss() * 6 * u;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, 120 * u); rg.addColorStop(0, 'rgba(250,252,250,0.55)'); rg.addColorStop(1, 'rgba(250,252,250,0)');
      ctx.fillStyle = rg; ctx.fillRect(x - 140 * u, y - 140 * u, 280 * u, 280 * u);
    }
  }
}

// animated water: scrolling streak texture through a soft mask
export function makeWater(L) {
  const { W, H, u } = L;
  const falls = FALLS(L);
  const maxY = L.pondY + 0.02 * H;
  const Ht = Math.round(0.35 * H);
  const tile = canvas(W, Ht), tc = tile.getContext('2d');
  const wc = ['#ffffff', '#f2f7f6', '#e1ecec', '#cfe0e0', '#bfd4d5'];
  tc.fillStyle = 'rgba(214,232,232,0.55)'; tc.fillRect(0, 0, W, Ht);
  for (let i = 0; i < 4200; i++) {
    const f = R.pick(falls); const x = R.range(f.x0, f.x1), y0 = R() * Ht, len = R.range(0.08, 0.32) * Ht, w = R.range(1.5, 6) * u;
    const c = R.pick(wc), a = R.range(0.25, 0.75);
    for (const off of [0, -Ht, Ht]) {
      const p = []; for (let k = 0; k <= 6; k++) p.push({ x: x + Math.sin(k + i) * 1.2 * u, y: y0 + off + len * k / 6 });
      bristle(tc, p, { w, c, n: 3, a, dry: 0.15, taper: 0.7 });
    }
  }
  const mask = canvas(W, H), mc = mask.getContext('2d');
  mc.filter = `blur(${10 * u}px)`; mc.fillStyle = '#fff';
  for (const f of falls) {
    mc.beginPath();
    const n = 10;
    mc.moveTo(f.x0 + 20 * u, f.y0);
    for (let k = 0; k <= n; k++) mc.lineTo(lerp(f.x0, f.x1, k / n), f.y0 + Math.sin(k * 2.1) * 5 * u);
    for (let k = n; k >= 0; k--) {
      const gapIn = (k === 3 || k === 7) && f.y1 < 0.5 * H; // rocks splitting the sheet
      mc.lineTo(lerp(f.x0, f.x1, k / n) + Math.sin(k) * 10 * u, gapIn ? f.y1 - 30 * u : Math.min(maxY, f.y1 + 6 * u));
    }
    mc.closePath(); mc.fill();
  }
  mc.filter = 'none';
  // gentle shading so the bottom of the tall fall dissolves into mist
  const tmp = canvas(W, H), tx = tmp.getContext('2d');
  return {
    draw(ctx, t) {
      tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, W, H);
      const o = ((t * 0.09 * H) % Ht + Ht) % Ht;
      for (let y = o - Ht; y < maxY; y += Ht) tx.drawImage(tile, 0, y);
      tx.globalCompositeOperation = 'destination-in'; tx.drawImage(mask, 0, 0);
      ctx.globalAlpha = 0.9; ctx.drawImage(tmp, 0, 0);
    },
  };
}
export function makePond(L) {
  const { W, H, u } = L;
  const layers = [0, 1].map(() => {
    const c = canvas(W, H), x = c.getContext('2d');
    for (let i = 0; i < 160; i++) {
      const px = R() * W, py = R.range(L.pondY + 0.01 * H, H);
      dab(x, px, py, R.range(30, 110) * u, R.range(2, 5) * u, R.gauss() * 0.04, R.pick(['#ffffff', '#e8f3f1', '#d4e8e6']), R.range(0.35, 0.7), 3);
    }
    return c;
  });
  return {
    draw(ctx, t) {
      ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 1.4); ctx.drawImage(layers[0], 9 * u * Math.sin(t * 0.7), 0);
      ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 1.4 + Math.PI); ctx.drawImage(layers[1], -9 * u * Math.sin(t * 0.6 + 1), 0);
    },
  };
}

// ---------------- cartouche plaque ----------------
export function plaqueOutline(P, u) {
  const { x0, x1, y0, y1, cx, cy, w, h } = P;
  const c = 0.07 * w, s = 0.028 * w, aw = 0.2 * w, ah = 0.045 * h, bh = 0.07 * h;
  const q = [];
  // quarter: top-centre -> left-mid
  for (let i = 0; i <= 16; i++) { const t = i / 16; const a = Math.PI * 0.5 * t; q.push({ x: cx - Math.sin(a) * aw, y: y0 - ah * Math.cos(a) }); }
  // straight to scallops
  const sx0 = x0 + c + 4 * s;
  q.push({ x: sx0, y: y0 });
  for (let k = 0; k < 2; k++) { const ccx = sx0 - s - k * 2 * s; for (let i = 1; i <= 8; i++) { const a = Math.PI * i / 8; q.push({ x: ccx + Math.cos(a) * s, y: y0 - Math.sin(a) * s * 0.9 }); } }
  // concave corner
  for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.5 * (1 - i / 10); q.push({ x: x0 + Math.cos(a) * c * 0 + (x0 + c - x0) * Math.cos(Math.PI * 0.5 * i / 10) - 0, y: y0 + c * Math.sin(Math.PI * 0.5 * i / 10) }); }
  // side down to mid bump
  q.push({ x: x0, y: cy - bh * 1.6 });
  for (let i = 0; i <= 12; i++) { const a = Math.PI * 0.5 * i / 12; q.push({ x: x0 - Math.sin(a) * 0.022 * w, y: cy - bh + bh * (1 - Math.cos(a)) - bh * 0.0 }); }
  // mirror to full outline
  const left = q; // top-centre -> left-mid
  const lb = [...q].reverse().map((p) => ({ x: p.x, y: 2 * cy - p.y })); // left-mid -> bottom-centre
  const full = [...left, ...lb];
  const right = [...full].reverse().map((p) => ({ x: 2 * cx - p.x, y: p.y }));
  return [...full, ...right.slice(1)];
}
export function paintPlaque(ctx, L) {
  const { P, u } = L;
  const o = plaqueOutline(P, u);
  const path = () => { ctx.beginPath(); ctx.moveTo(o[0].x, o[0].y); o.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.closePath(); };
  ctx.save(); ctx.lineJoin = 'round';
  // pink bloom halo
  ctx.filter = `blur(${12 * u}px)`; path(); ctx.lineWidth = 48 * u; ctx.strokeStyle = 'rgba(232,160,192,0.85)'; ctx.stroke(); ctx.fillStyle = 'rgba(236,170,196,0.75)'; ctx.fill();
  ctx.filter = `blur(${1.2 * u}px)`; path(); ctx.lineWidth = 18 * u; ctx.strokeStyle = 'rgba(199,194,138,1)'; ctx.stroke();
  ctx.filter = 'none';
  path(); ctx.lineWidth = 3 * u; ctx.strokeStyle = 'rgba(160,150,90,0.6)'; ctx.stroke();
  const g = ctx.createRadialGradient(P.cx, P.cy, P.w * 0.1, P.cx, P.cy, P.h * 0.65);
  g.addColorStop(0, '#fdf5df'); g.addColorStop(1, '#f7e9c8');
  path(); ctx.fillStyle = g; ctx.fill();
  path(); ctx.clip();
  mottle(ctx, ctx.canvas.width, ctx.canvas.height, '#f1dfb8', 30, 0.05, 80 * u, 240 * u);
  // inner edge stain
  ctx.filter = `blur(${6 * u}px)`; path(); ctx.lineWidth = 16 * u; ctx.strokeStyle = 'rgba(214,190,140,0.35)'; ctx.stroke(); ctx.filter = 'none';
  ctx.restore();
}

// ---------------- botanicals (palette for this design) ----------------
const K = {
  pinkStar: (ctx, x, y, r, L) => flower(ctx, { x, y, r, n: 5, prof: 'obovate', wid: 0.78, base: '#d24f76', tip: '#f3a8bb', st: L.st, rot: R.gauss() * 0.3, sy: R.range(0.8, 1), center: { type: 'stamens', r: r * 0.35, c1: '#7a2238', c2: '#e8c04a', c3: '#7a2238', n: 7 } }),
  bigPink: (ctx, x, y, r, L) => flower(ctx, { x, y, r, n: 5, prof: 'round', wid: 0.95, base: '#de6f8e', tip: '#f8c9d4', st: L.st, rot: R.gauss() * 0.3, sy: R.range(0.75, 0.95), veins: 3, center: { type: 'stamens', r: r * 0.35, c1: '#b03a5a', c2: '#f2c94c', c3: '#c9435f', n: 10 } }),
  orange: (ctx, x, y, r, L) => flower(ctx, { x, y, r, n: 6, prof: 'lance', wid: 0.42, base: '#e0552a', tip: '#f6a54b', st: L.st, rot: R() * TAU, sy: R.range(0.75, 1), bend: 0.08, center: { type: 'stamens', r: r * 0.4, c1: '#8b2a18', c2: '#5b1f12', n: 6 } }),
  coral: (ctx, x, y, r, L) => flower(ctx, { x, y, r, n: 5, prof: 'round', wid: 0.9, base: '#b9302c', tip: '#e8684f', st: L.st, rot: R() * TAU, sy: R.range(0.8, 1), center: { type: 'disc', r: r * 0.22, c1: '#5a1416', c2: '#2e0a0c' } }),
  blue: (ctx, x, y, r, L) => flower(ctx, { x, y, r, n: 5, prof: 'ellipse', wid: 0.72, base: '#5d73c9', tip: '#aebbee', st: { ...L.st, inkW: L.st.inkW * 0.7 }, rot: R() * TAU, sy: R.range(0.75, 1), veins: 1, center: { type: 'disc', r: r * 0.2, c1: '#f4e7a8', c2: '#d4a64a' } }),
  yellow: (ctx, x, y, r, L) => flower(ctx, { x, y, r, n: 6, prof: 'lance', wid: 0.45, base: '#e0aa22', tip: '#f8df6e', st: { ...L.st, inkW: L.st.inkW * 0.7 }, rot: R() * TAU, sy: R.range(0.75, 1), veins: 1, center: { type: 'disc', r: r * 0.16, c1: '#d0711e', c2: '#9a4a12' } }),
  magenta: (ctx, x, y, r, L) => flower(ctx, { x, y, r, n: 5, prof: 'lance', wid: 0.42, base: '#a92a62', tip: '#e58ab0', st: { ...L.st, inkW: L.st.inkW * 0.7 }, rot: R() * TAU, sy: R.range(0.8, 1), veins: 1, center: { type: 'disc', r: r * 0.14, c1: '#f2d0de', c2: '#6c1238' } }),
  white: (ctx, x, y, r, L) => flower(ctx, { x, y, r, n: 6, prof: 'obovate', wid: 0.6, base: '#ddd6e3', tip: '#fffdf8', st: L.st, rot: R() * TAU, sy: R.range(0.75, 1), veins: 2, vein: '#b7aebf', center: { type: 'disc', r: r * 0.2, c1: '#f2c94c', c2: '#c98a1c' } }),
  carnation: (ctx, x, y, r, L) => flower(ctx, { x, y, r, n: 11, rings: 2, prof: 'wedge', teeth: 4, wid: 0.5, base: '#9e1f3a', tip: '#de5266', st: { ...L.st, inkW: L.st.inkW * 0.8 }, rot: R.gauss() * 0.3, sy: R.range(0.7, 0.85), veins: 1, ring2: 0.6 }),
  rosePink: (ctx, x, y, r, L) => rose(ctx, { x, y, r, light: '#fbe0e5', mid: '#efa5b6', dark: '#c45a78', st: L.st, rot: R.gauss() * 0.3, sy: R.range(0.8, 0.95) }),
  roseRed: (ctx, x, y, r, L) => rose(ctx, { x, y, r, light: '#e88f8f', mid: '#c8485a', dark: '#6f1a2c', st: L.st, rot: R.gauss() * 0.3, sy: R.range(0.8, 0.95) }),
  lily: (ctx, x, y, r, L) => lily(ctx, { x, y, r, base: '#dc8aa5', tip: '#fbe1e8', spot: '#9e2d55', st: L.st, rot: R() * TAU, sy: R.range(0.7, 0.9), stamen: '#8a3b2a', anther: '#b5541f' }),
  waterlily: (ctx, x, y, r, L) => flower(ctx, { x, y, r, n: 9, rings: 2, prof: 'lance', wid: 0.42, base: '#df86a3', tip: '#fde8ee', st: L.st, rot: 0, sy: 0.42, veins: 1, ring2: 0.7, spin: 0.15, center: { type: 'disc', r: r * 0.17, c1: '#f2c94c', c2: '#d08a1e' } }),
};

function leafy(ctx, x, y, ang, len, L, o = {}) {
  const pal = o.pal || R.pick([['#46663a', '#8fae5c'], ['#557a48', '#a8c070'], ['#3f6a52', '#86ad7c'], ['#5e7d3c', '#b2c27a']]);
  leaf(ctx, x, y, ang, len, len * (o.w || 0.34), { base: pal[0], tip: pal[1], st: L.st, prof: o.prof || 'lance', bend: o.bend ?? R.gauss() * 0.12, veins: o.veins ?? 4 });
}
function sprig(ctx, a, b, L, { bend = 0.18, w = 5, leaves = 2, leafLen = 70, green = '#5a7d45' } = {}) {
  const { u } = L;
  const mx = (a.x + b.x) / 2 + (b.y - a.y) * bend, my = (a.y + b.y) / 2 - (b.x - a.x) * bend;
  const p = stem(ctx, [a, { x: mx, y: my }, b], w * u, green, L.st);
  for (let i = 0; i < leaves; i++) {
    const k = Math.floor(p.length * (0.3 + 0.55 * (i + R() * 0.5) / Math.max(1, leaves)));
    const q = p[Math.min(p.length - 2, k)], q2 = p[Math.min(p.length - 1, k + 1)];
    const ta = Math.atan2(q2.y - q.y, q2.x - q.x);
    leafy(ctx, q.x, q.y, ta + (i % 2 ? 0.8 : -0.8) + R.gauss() * 0.15, leafLen * u * R.range(0.8, 1.2), L);
  }
  return p;
}
function grassClump(ctx, x, y, L, n = 7, h = 0.25, dir = -Math.PI / 2, spreadA = 0.5) {
  for (let i = 0; i < n; i++) {
    const a = dir + R.gauss() * spreadA;
    const len = L.H * h * R.range(0.5, 1.1);
    leaf(ctx, x + R.gauss() * 10 * L.u, y, a, len, len * R.range(0.035, 0.055), { base: R.pick(['#4b6b3c', '#5f7f45', '#6e8a4f']), tip: R.pick(['#a7bb6c', '#93ab62', '#c2cf8a']), prof: 'needle', bend: R.gauss() * 0.15, st: L.st, veins: 0 });
  }
}
function bellBranch(ctx, a, b, L, n = 4, cols = ['#b5679e', '#ecbcd8']) {
  const { u } = L;
  const p = stem(ctx, [a, { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - 40 * u }, b], 4 * u, '#6b7d45', L.st);
  for (let i = 0; i < n; i++) {
    const q = p[Math.floor(p.length * (0.35 + 0.6 * i / n))];
    const len = R.range(38, 52) * u;
    const hang = { x: q.x + R.gauss() * 8 * u, y: q.y + R.range(25, 55) * u };
    stem(ctx, [q, { x: (q.x + hang.x) / 2 + 6 * u, y: (q.y + hang.y) / 2 }, hang], 2 * u, '#6b7d45', L.st);
    bell(ctx, hang.x, hang.y, len, Math.PI / 2 + R.gauss() * 0.25, cols[0], cols[1], L.st);
  }
  bud(ctx, b.x, b.y, 22 * u, Math.atan2(b.y - a.y, b.x - a.x), '#6b8a45', '#b5679e', L.st);
}

// item factory: anchor at stem base, draws sprig + head
function plant(S, L, spec) {
  const { W, H, u } = L;
  const x = spec.x * W, y = spec.y * H, r = spec.r * u * (L.page === 'back' ? 1.1 : L.page === 'video' ? 0.98 : 1.18);
  const fr = spec.from ? { x: spec.from[0] * W, y: spec.from[1] * H } : { x, y: y + 80 * u };
  return S.add({
    z: spec.z ?? 5, ax: fr.x, ay: fr.y,
    sway: { a: spec.sa ?? 0.012, f: 0.18 + R() * 0.1, p: R() * TAU, a2: 0.004 },
    enter: { t: spec.t ?? 0.3, d: 1.6, kind: 'grow', rot: (fr.x < W / 2 ? 0.15 : -0.15) },
    draw: (ctx) => {
      if (spec.kind === 'bells') { bellBranch(ctx, fr, { x, y }, L, spec.n || 4, spec.cols); return; }
      if (spec.kind === 'grass') { grassClump(ctx, x, y, L, spec.n || 7, spec.h || 0.22, spec.dir ?? -Math.PI / 2, spec.sp ?? 0.45); return; }
      if (spec.kind === 'leaves') { for (let i = 0; i < (spec.n || 6); i++) leafy(ctx, x, y, (spec.dir ?? -Math.PI / 2) + R.gauss() * (spec.sp ?? 0.7), r * R.range(0.7, 1.2), L, { w: spec.w || 0.34 }); return; }
      if (spec.kind === 'pads') { lilyPads(ctx, x, y, r, L); return; }
      if (spec.stem !== false) sprig(ctx, fr, { x, y }, L, { leaves: spec.leaves ?? 2, leafLen: spec.ll ?? r * 0.9 / u, bend: spec.bend ?? 0.15 });
      const f = K[spec.kind];
      if (spec.extra) for (const e of spec.extra) { const ex = x + e[0] * u, ey = y + e[1] * u; stem(ctx, [{ x, y }, { x: (x + ex) / 2, y: (y + ey) / 2 + 10 * u }, { x: ex, y: ey }], 3 * u, '#5a7d45', L.st); (K[e[3] || spec.kind])(ctx, ex, ey, e[2] * u, L); }
      f(ctx, x, y, r, L);
    },
  });
}
function lilyPads(ctx, x, y, r, L) {
  for (let i = 0; i < 3; i++) {
    const px = x + (i - 1) * r * 1.4 + R.gauss() * r * 0.2, py = y + R.gauss() * r * 0.15, rr = r * R.range(0.7, 1.05);
    const p = []; const notch = R() * TAU;
    for (let k = 0; k <= 30; k++) { const a = notch + 0.25 + k / 30 * (TAU - 0.5); p.push({ x: px + Math.cos(a) * rr, y: py + Math.sin(a) * rr * 0.32, v: 1 }); }
    p.push({ x: px, y: py, v: 1 });
    const g = ctx.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, col('#5d8a55')); g.addColorStop(1, col('#9fbf72'));
    wash(ctx, p, g, { layers: 10, alpha: 0.1, spread: 0.1, crisp: 0.55 });
    ink(ctx, p, { w: L.st.inkW, c: L.st.leafInk, a: 0.6, gap: 0.12 });
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; ink(ctx, [{ x: px, y: py }, { x: px + Math.cos(a) * rr * 0.8, y: py + Math.sin(a) * rr * 0.26 }], { w: L.u, c: '#c6d89a', a: 0.5, gap: 0 }); }
  }
}

function crown(S, L, cx, cy, s = 1) {
  // floral swag that sits on the top arch of the plaque
  const { u, W } = L;
  S.add({
    z: 6, ax: cx, ay: cy, sway: { a: 0.004, f: 0.15, p: 1 }, enter: { t: 1.4, d: 1.6, kind: 'grow', rot: 0 },
    draw: (ctx) => {
      for (let i = 0; i < 16; i++) { const sd = i % 2 ? 1 : -1; const a = (sd < 0 ? Math.PI : 0) + sd * (-0.25 + R.gauss() * 0.25); leafy(ctx, cx + sd * R.range(20, 160) * u * s, cy + R.gauss() * 18 * u * s, a, R.range(70, 120) * u * s, L); }
      // trailing vines with bells
      for (const sd of [-1, 1]) bellBranch(ctx, { x: cx + sd * 120 * u * s, y: cy }, { x: cx + sd * 320 * u * s, y: cy + 40 * u * s }, L, 3, ['#8e8fd6', '#c9cdf3']);
      const H2 = [[-150, 10, 34, 'blue'], [150, 14, 34, 'blue'], [-105, -22, 42, 'white'], [110, -20, 40, 'white'], [-62, 12, 58, 'rosePink'], [64, 10, 56, 'rosePink'], [-185, 32, 26, 'yellow'], [190, 30, 26, 'yellow'], [0, -8, 78, 'roseRed']];
      for (const [dx, dy, r, k] of H2) K[k](ctx, cx + dx * u * s, cy + dy * u * s, r * u * s, L);
      for (let i = 0; i < 5; i++) bud(ctx, cx + R.range(-200, 200) * u * s, cy + R.range(-40, -10) * u * s, 18 * u * s, -Math.PI / 2 + R.gauss() * 0.4, '#6b8a45', '#f0a9bd', L.st);
    },
  });
}

function edgeFoliage(S, L, page) {
  const { W, H, u } = L;
  const ys = page === 'back' ? [0.02, 0.1, 0.18, 0.7, 0.8, 0.9, 0.98] : [0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.68, 0.76, 0.84, 0.92, 1.0];
  for (const side of [-1, 1]) for (const fy of ys) {
    const ex = side < 0 ? -0.01 * W : 1.01 * W, ey = fy * H;
    S.add({ z: 4, ax: ex, ay: ey, sway: { a: 0.01, f: 0.2 + R() * 0.1, p: R() * TAU }, enter: { t: 0.1 + fy, d: 1.4, kind: 'grow', rot: side * -0.1 },
      draw: (ctx) => {
        for (let i = 0; i < 5; i++) {
          const a = (side < 0 ? 0 : Math.PI) + side * -1 * (R.gauss() * 0.7 - 0.2);
          leafy(ctx, ex, ey + R.gauss() * 30 * u, a, R.range(110, 200) * u * (page === 'video' ? 0.85 : 1), L, { w: R.range(0.26, 0.4) });
        }
        for (let i = 0; i < 3; i++) bud(ctx, ex - side * R.range(60, 170) * u, ey + R.gauss() * 60 * u, R.range(14, 22) * u, (side < 0 ? 0 : Math.PI) + R.gauss() * 0.6, '#6b8a45', R.pick(['#f0a9bd', '#e8c04a', '#aebbee', '#f6a54b']), L.st);
      } });
  }
}

// ---------------- compositions ----------------
const FRONT_PLANTS = [
  // left column
  { kind: 'grass', x: 0.03, y: 0.99, h: 0.4, n: 9, z: 4, dir: -Math.PI / 2 - 0.15, sp: 0.3 },
  { kind: 'grass', x: 0.97, y: 0.99, h: 0.36, n: 7, z: 4, dir: -Math.PI / 2 + 0.15, sp: 0.3 },
  { kind: 'bells', x: 0.2, y: 0.25, from: [-0.02, 0.17], n: 4 },
  { kind: 'pinkStar', x: 0.075, y: 0.27, r: 70, from: [-0.03, 0.36] },
  { kind: 'yellow', x: 0.17, y: 0.35, r: 34, from: [-0.03, 0.42], extra: [[40, 60, 26], [-20, 85, 22]] },
  { kind: 'orange', x: 0.05, y: 0.4, r: 62, from: [-0.03, 0.5] },
  { kind: 'blue', x: 0.13, y: 0.46, r: 32, from: [-0.03, 0.52], extra: [[60, 40, 28], [-40, 70, 24]] },
  { kind: 'leaves', x: -0.01, y: 0.56, r: 140, n: 6, dir: -0.3, z: 4 },
  { kind: 'lily', x: 0.075, y: 0.55, r: 88, from: [-0.03, 0.66] },
  { kind: 'orange', x: 0.17, y: 0.63, r: 44, from: [-0.03, 0.7] },
  { kind: 'roseRed', x: 0.06, y: 0.7, r: 58, from: [-0.03, 0.8] },
  { kind: 'bigPink', x: 0.13, y: 0.78, r: 84, from: [-0.02, 0.9] },
  { kind: 'white', x: 0.05, y: 0.86, r: 50, from: [-0.02, 0.96], extra: [[70, 40, 36]] },
  { kind: 'yellow', x: 0.2, y: 0.9, r: 36, from: [0.12, 1.0], extra: [[-60, 30, 28]] },
  { kind: 'roseRed', x: 0.1, y: 0.95, r: 52, from: [0.05, 1.02] },
  // right column
  { kind: 'carnation', x: 0.86, y: 0.12, r: 50, from: [1.02, 0.18], extra: [[60, -30, 36]] },
  { kind: 'magenta', x: 0.79, y: 0.2, r: 30, from: [1.02, 0.26], extra: [[30, 50, 24]] },
  { kind: 'rosePink', x: 0.93, y: 0.27, r: 100, from: [1.03, 0.36] },
  { kind: 'leaves', x: 1.01, y: 0.42, r: 150, n: 6, dir: Math.PI + 0.3, z: 4 },
  { kind: 'roseRed', x: 0.88, y: 0.38, r: 62, from: [1.03, 0.46] },
  { kind: 'yellow', x: 0.96, y: 0.46, r: 36, from: [1.03, 0.5], extra: [[-50, 40, 28]] },
  { kind: 'blue', x: 0.84, y: 0.5, r: 30, from: [1.03, 0.56] },
  { kind: 'bigPink', x: 0.93, y: 0.58, r: 80, from: [1.03, 0.68] },
  { kind: 'white', x: 0.85, y: 0.66, r: 46, from: [1.03, 0.72] },
  { kind: 'pinkStar', x: 0.93, y: 0.73, r: 60, from: [1.03, 0.82] },
  { kind: 'orange', x: 0.85, y: 0.8, r: 46, from: [1.03, 0.86] },
  { kind: 'magenta', x: 0.9, y: 0.88, r: 34, from: [1.0, 1.0], extra: [[-60, 20, 28], [40, 40, 26], [-30, 70, 24]] },
  { kind: 'coral', x: 0.8, y: 0.93, r: 48, from: [0.88, 1.02] },
  // pond
  { kind: 'pads', x: 0.5, y: 0.94, r: 90, z: 6, t: 2 },
  { kind: 'waterlily', x: 0.42, y: 0.92, r: 95, stem: false, z: 7, t: 2.2, sa: 0.004 },
  { kind: 'waterlily', x: 0.6, y: 0.95, r: 75, stem: false, z: 7, t: 2.4, sa: 0.004 },
];
const BACK_PLANTS = [
  // top-left corner
  { kind: 'leaves', x: 0.0, y: 0.06, r: 150, n: 7, dir: 0.5, z: 4 },
  { kind: 'pinkStar', x: 0.06, y: 0.1, r: 62, from: [-0.03, 0.02] },
  { kind: 'orange', x: 0.14, y: 0.05, r: 44, from: [-0.02, 0.0] },
  { kind: 'blue', x: 0.03, y: 0.2, r: 30, from: [-0.03, 0.25], extra: [[40, -40, 24]] },
  { kind: 'bells', x: 0.08, y: 0.31, from: [-0.02, 0.26], n: 3 },
  // top-right
  { kind: 'leaves', x: 1.0, y: 0.07, r: 150, n: 7, dir: Math.PI - 0.5, z: 4 },
  { kind: 'rosePink', x: 0.93, y: 0.09, r: 80, from: [1.03, 0.0] },
  { kind: 'carnation', x: 0.84, y: 0.04, r: 40, from: [1.02, 0.0] },
  { kind: 'yellow', x: 0.98, y: 0.19, r: 30, from: [1.03, 0.24], extra: [[-40, 30, 24]] },
  { kind: 'magenta', x: 0.96, y: 0.3, r: 28, from: [1.03, 0.34] },
  // mid edges
  { kind: 'white', x: 0.03, y: 0.5, r: 36, from: [-0.03, 0.56] },
  { kind: 'blue', x: 0.97, y: 0.55, r: 30, from: [1.03, 0.6] },
  // bottom-left
  { kind: 'leaves', x: 0.0, y: 0.9, r: 160, n: 7, dir: -0.6, z: 4 },
  { kind: 'lily', x: 0.06, y: 0.76, r: 70, from: [-0.03, 0.84] },
  { kind: 'roseRed', x: 0.05, y: 0.88, r: 56, from: [-0.03, 0.95] },
  { kind: 'bigPink', x: 0.15, y: 0.95, r: 66, from: [0.06, 1.02] },
  { kind: 'yellow', x: 0.03, y: 0.68, r: 28, from: [-0.03, 0.72] },
  // bottom-right
  { kind: 'leaves', x: 1.0, y: 0.9, r: 160, n: 7, dir: Math.PI + 0.6, z: 4 },
  { kind: 'pinkStar', x: 0.95, y: 0.78, r: 58, from: [1.03, 0.86] },
  { kind: 'coral', x: 0.95, y: 0.89, r: 48, from: [1.03, 0.95] },
  { kind: 'magenta', x: 0.84, y: 0.96, r: 30, from: [0.92, 1.02], extra: [[50, -20, 26], [-40, 20, 24]] },
  { kind: 'orange', x: 0.97, y: 0.69, r: 36, from: [1.03, 0.74] },
  // pond
  { kind: 'pads', x: 0.5, y: 0.985, r: 60, z: 6 },
  { kind: 'waterlily', x: 0.45, y: 0.975, r: 52, stem: false, z: 7 },
  { kind: 'waterlily', x: 0.56, y: 0.99, r: 42, stem: false, z: 7 },
];
const VIDEO_PLANTS = FRONT_PLANTS.map((p) => {
  // the 9:16 frame is narrower: pull side flowers to the edges a little, shrink heads
  const q = { ...p, r: p.r ? p.r * 1.05 : p.r };
  if (q.x < 0.5) q.x = q.x * 0.85; else q.x = 1 - (1 - q.x) * 0.85;
  if (q.kind === 'pads' || q.kind === 'waterlily') { q.x = p.x; q.y = 0.88 + (p.y - 0.92) * 0.8; q.r = p.r * 1.25; }
  return q;
});

// ---------------- text ----------------
const F = {
  hand: '600 $ Caveat', head: '700 $ "Playfair Display"', script: '400 $ "Pinyon Script"', amp: '400 $ "Great Vibes"',
  body: '500 $ "Cormorant Garamond"', bodyI: 'italic 500 $ "Cormorant Garamond"', bodyB: '700 $ "Cormorant Garamond"', semi: '600 $ "Playfair Display"',
};
function flourish(w, c = C.brown) {
  return (ctx, x, y, f) => {
    const half = w * f / 2; const pts = (s) => { const p = []; for (let i = 0; i <= 20; i++) { const t = i / 20; p.push({ x: x + s * (14 * f + t * half), y: y + Math.sin(t * Math.PI * 2) * 4 * f * (1 - t) }); } return p; };
    seed(42); ink(ctx, pts(-1), { w: 2.4 * f, c, a: 0.85, gap: 0 }); ink(ctx, pts(1), { w: 2.4 * f, c, a: 0.85, gap: 0 });
    ctx.fillStyle = C.mauve; ctx.beginPath(); ctx.moveTo(x, y - 9 * f); ctx.quadraticCurveTo(x + 9 * f, y, x, y + 9 * f); ctx.quadraticCurveTo(x - 9 * f, y, x, y - 9 * f); ctx.fill();
  };
}
export function frontLines(d0 = 0) {
  return [
    { s: 'Assalamualaikum', font: F.hand, size: 128, c: C.brown, y: 360, d: d0 },
    { s: 'MAJLIS PERTUNANGAN', font: F.head, size: 104, c: C.mauve, y: 510, ls: 0.02, d: d0 + 0.5, lsAnim: 0.15 },
    { kind: 'rule', y: 590, d: d0 + 0.8, draw: flourish(560) },
    { s: D.bride, font: F.script, size: 330, c: C.peri, y: 940, d: d0 + 1.2, dur: 1.4 },
    { s: '&', font: F.amp, size: 210, c: C.mauve, y: 1190, d: d0 + 1.8 },
    { s: D.groom, font: F.script, size: 330, c: C.peri, y: 1500, d: d0 + 2.2, dur: 1.4 },
    { s: D.day.toUpperCase(), font: F.head, size: 84, c: C.mauve, y: 1730, ls: 0.25, d: d0 + 3.0 },
    { s: D.dateNum, font: F.head, size: 136, c: C.mauve, y: 1880, ls: 0.06, d: d0 + 3.3, lsAnim: 0.2 },
  ];
}

function qrBlock(qr, size, label, c = C.brown) {
  return (ctx, x, y, f) => {
    drawQR(ctx, qr, x, y + size * f / 2, size * f, '#3f2427', '#fffaf0');
    ctx.save(); ctx.strokeStyle = 'rgba(155,74,108,0.6)'; ctx.lineWidth = 3 * f; ctx.beginPath(); ctx.roundRect(x - size * f / 2 - 8 * f, y - 8 * f, size * f + 16 * f, size * f + 16 * f, 14 * f); ctx.stroke(); ctx.restore();
    text(ctx, label, x, y + size * f + 70 * f, { font: F.hand, size: 58 * f, c });
  };
}
function rows(list, { tf = F.semi, df = F.body, ts = 54, ds = 58, gap = 76, split = null, tc = C.mauve, dc = C.brown }) {
  return (ctx, x, y, f) => {
    if (split === null) { const tw = Math.max(...list.map((r) => measure(ctx, r[0], tf, ts))), dw = Math.max(...list.map((r) => measure(ctx, r[1], df, ds))); split = (tw - dw - 46) / 2; }
    list.forEach(([a, b], i) => {
      text(ctx, a, x + split * f, y + i * gap * f, { font: tf, size: ts * f, c: tc, align: 'right' });
      ctx.fillStyle = C.mauve; ctx.beginPath(); ctx.arc(x + (split + 22) * f, y + i * gap * f - 16 * f, 5 * f, 0, TAU); ctx.fill();
      text(ctx, b, x + (split + 46) * f, y + i * gap * f, { font: df, size: ds * f, c: dc, align: 'left' });
    });
  };
}

export function backLines(qr) {
  // designed for the A4 back plaque (f = 1 at 2480px wide)
  const L = [];
  let y = 270;
  const add = (o, dy) => { L.push({ ...o, y }); y += dy; };
  add({ s: 'Assalamualaikum warahmatullahi wabarakatuh', font: F.hand, size: 96, c: C.brown }, 115);
  add({ s: 'MAJLIS PERTUNANGAN', font: F.head, size: 100, c: C.mauve, ls: 0.03 }, 66);
  add({ kind: 'rule', draw: flourish(620) }, 96);
  add({ s: D.invite1, font: F.bodyI, size: 64, c: C.brown }, 78);
  add({ s: D.hostParents.toUpperCase(), font: F.head, size: 58, c: C.mauve, maxW: 1640 }, 78);
  add({ s: D.invite2, font: F.bodyI, size: 64, c: C.brown }, 72);
  add({ s: D.invite3, font: F.bodyB, size: 60, c: C.brown, maxW: 1640 }, 72);
  add({ s: D.invite4, font: F.bodyI, size: 64, c: C.brown }, 150);
  add({ s: D.brideFull, font: F.script, size: 132, c: C.peri, maxW: 1640 }, 100);
  add({ s: 'dengan', font: F.bodyI, size: 64, c: C.brown }, 132);
  add({ s: D.groomFull, font: F.script, size: 132, c: C.peri, maxW: 1640 }, 80);
  add({ s: 'putera kepada ' + D.groomParents, font: F.bodyI, size: 54, c: C.brown, maxW: 1640 }, 92);
  add({ kind: 'rule', draw: flourish(620) }, 104);
  add({ s: `${D.day.toUpperCase()}  ·  ${D.dateLong.toUpperCase()}`, font: F.head, size: 82, c: C.mauve, ls: 0.04 }, 80);
  add({ s: `${D.hijri}  ·  ${D.time}`, font: F.bodyB, size: 60, c: C.brown }, 92);
  add({ s: D.venue, font: F.head, size: 74, c: C.peri }, 74);
  add({ s: D.address1, font: F.body, size: 58, c: C.brown }, 62);
  add({ s: D.address2, font: F.body, size: 58, c: C.brown }, 96);
  add({ s: 'Aturcara Majlis', font: F.hand, size: 92, c: C.mauve }, 86);
  add({ kind: 'custom', draw: rows(D.tentative, { gap: 68 }) }, 3 * 68 + 70);
  add({ kind: 'rule', draw: flourish(620) }, 60);
  // RSVP + QR side by side
  L.push({ kind: 'custom', y, dx: -330, draw: (ctx, x, yy, f) => {
    text(ctx, 'Hubungi / RSVP', x, yy + 70 * f, { font: F.hand, size: 84 * f, c: C.mauve });
    D.rsvp.forEach(([n, p], i) => {
      text(ctx, n, x, yy + (160 + i * 140) * f, { font: F.bodyB, size: 58 * f, c: C.brown });
      text(ctx, p, x, yy + (226 + i * 140) * f, { font: F.head, size: 62 * f, c: C.peri, ls: 0.03 });
    });
  } });
  L.push({ kind: 'custom', y: y + 14, dx: 400, draw: qrBlock(qr, 250, 'Imbas untuk lokasi') });
  y += 500;
  add({ s: D.rsvpBy, font: F.bodyI, size: 56, c: C.brown }, 110);
  add({ s: `${D.verseMy}  (${D.verseRef})`, font: F.hand, size: 64, c: C.brown, maxW: 1480 }, 0);
  return L;
}

// video scenes (designed in front-plaque units: width 1640)
export function videoScenes(qr) {
  const s2 = [
    { s: D.invite1, font: F.bodyI, size: 80, c: C.brown, y: 300, d: 0, maxW: 1500 },
    { s: D.hostParents.split(' & ')[0].toUpperCase(), font: F.head, size: 76, c: C.mauve, y: 420, d: 0.3, maxW: 1500 },
    { s: '& ' + D.hostParents.split(' & ')[1].toUpperCase(), font: F.head, size: 76, c: C.mauve, y: 520, d: 0.45, maxW: 1500 },
    { s: D.invite2, font: F.bodyI, size: 80, c: C.brown, y: 650, d: 0.7 },
    { s: "Dato' | Datin | Tuan | Puan", font: F.bodyB, size: 78, c: C.brown, y: 760, d: 0.85 },
    { s: 'Encik | Cik sekeluarga', font: F.bodyB, size: 78, c: C.brown, y: 860, d: 0.95 },
    { s: 'ke Majlis Pertunangan', font: F.bodyI, size: 80, c: C.brown, y: 990, d: 1.15 },
    { s: 'puteri kesayangan kami', font: F.bodyI, size: 80, c: C.brown, y: 1080, d: 1.25 },
    { s: 'Nur Aisyah Sofea', font: F.script, size: 180, maxW: 1320, c: C.peri, y: 1330, d: 1.7, dur: 1.2 },
    { s: 'binti Ahmad Faizal', font: F.bodyB, size: 70, c: C.mauve, y: 1440, d: 1.9 },
    { s: 'dengan', font: F.bodyI, size: 76, c: C.brown, y: 1560, d: 2.3 },
    { s: 'Muhammad Haris Iskandar', font: F.script, size: 170, c: C.peri, y: 1780, d: 2.6, dur: 1.2, maxW: 1320 },
    { s: 'bin Rosli', font: F.bodyB, size: 70, c: C.mauve, y: 1890, d: 2.8 },
  ];
  const s3 = [
    { s: 'Dengan izin-Nya, majlis akan', font: F.bodyI, size: 80, c: C.brown, y: 330, d: 0 },
    { s: 'berlangsung pada', font: F.bodyI, size: 80, c: C.brown, y: 420, d: 0.15 },
    { kind: 'rule', y: 520, d: 0.3, draw: flourish(560) },
    { s: D.day.toUpperCase(), font: F.head, size: 96, c: C.mauve, y: 690, ls: 0.25, d: 0.5 },
    { s: D.dateLong.toUpperCase(), font: F.head, size: 140, c: C.mauve, y: 860, ls: 0.04, d: 0.7, lsAnim: 0.15 },
    { s: D.hijri, font: F.hand, size: 96, c: C.brown, y: 980, d: 0.9 },
    { s: D.time, font: F.bodyB, size: 86, c: C.brown, y: 1110, d: 1.1 },
    { kind: 'rule', y: 1220, d: 1.3, draw: flourish(560) },
    { s: D.venue, font: F.head, size: 108, c: C.peri, y: 1430, d: 1.6 },
    { s: 'Lot 12, Jalan Kenanga 7/3,', font: F.body, size: 80, c: C.brown, y: 1560, d: 1.85 },
    { s: 'Seksyen 7, 40000 Shah Alam,', font: F.body, size: 80, c: C.brown, y: 1660, d: 1.95 },
    { s: 'Selangor', font: F.body, size: 80, c: C.brown, y: 1760, d: 2.05 },
  ];
  const s4 = [
    { s: 'Aturcara Majlis', font: F.hand, size: 150, c: C.mauve, y: 420, d: 0 },
    { kind: 'rule', y: 520, d: 0.3, draw: flourish(560) },
    ...D.tentative.flatMap(([a, b], i) => [
      { s: a, font: F.head, size: 84, c: C.mauve, y: 760 + i * 300, d: 0.6 + i * 0.4, ls: 0.03 },
      { s: b, font: F.body, size: 84, c: C.brown, y: 870 + i * 300, d: 0.75 + i * 0.4, maxW: 1500 },
    ]),
  ];
  const s5 = [
    { s: 'Hubungi / RSVP', font: F.hand, size: 140, c: C.mauve, y: 380, d: 0 },
    ...D.rsvp.flatMap(([n, p], i) => [
      { s: n, font: F.bodyB, size: 82, c: C.brown, y: 560 + i * 230, d: 0.4 + i * 0.3 },
      { s: p, font: F.head, size: 92, c: C.peri, y: 670 + i * 230, d: 0.5 + i * 0.3, ls: 0.03 },
    ]),
    { kind: 'custom', y: 1100, d: 1.2, draw: qrBlock(qr, 430, 'Imbas untuk lokasi') },
    { s: 'Mohon sahkan kehadiran', font: F.bodyI, size: 76, c: C.brown, y: 1800, d: 1.6 },
    { s: 'sebelum 6 Mac 2027', font: F.bodyI, size: 76, c: C.brown, y: 1890, d: 1.7 },
  ];
  const s6 = [
    { s: D.verseMy.slice(0, 18) + '', font: F.hand, size: 104, c: C.brown, y: 420, d: 0, s2: true },
    { s: 'berpasang-pasangan"', font: F.hand, size: 104, c: C.brown, y: 540, d: 0.2 },
    { s: `(${D.verseRef})`, font: F.hand, size: 80, c: C.brown, y: 650, d: 0.4 },
    { kind: 'rule', y: 760, d: 0.7, draw: flourish(560) },
    { s: 'Kehadiran dan doa restu', font: F.bodyI, size: 86, c: C.brown, y: 920, d: 1.0 },
    { s: 'tuan/puan amat kami hargai', font: F.bodyI, size: 86, c: C.brown, y: 1020, d: 1.1 },
    { s: D.bride, font: F.script, size: 250, c: C.peri, y: 1360, d: 1.6, dur: 1.4 },
    { s: '&', font: F.amp, size: 160, c: C.mauve, y: 1530, d: 2.0 },
    { s: D.groom, font: F.script, size: 250, c: C.peri, y: 1760, d: 2.3, dur: 1.4 },
    { s: D.dateNum, font: F.head, size: 96, c: C.mauve, y: 1930, d: 2.8, ls: 0.06 },
  ];
  s6[0].s = '"Dan Kami jadikan kamu';
  return [
    { t0: 2.6, t1: 10.0, lines: frontLines(0) },
    { t0: 10.6, t1: 18.0, lines: s2 },
    { t0: 18.6, t1: 25.0, lines: s3 },
    { t0: 25.6, t1: 31.4, lines: s4 },
    { t0: 32.0, t1: 38.6, lines: s5 },
    { t0: 39.2, t1: 47.5, lines: s6 },
  ];
}
export const VIDEO_LEN = 48;

// ---------------- scene builders ----------------
export function build(W, H, page, qr) {
  const L = layout(W, H, page);
  const S = new Scene(W, H);
  const video = page === 'video';
  S.add({ z: 0, seed: 11, draw: (ctx) => paintBackground(ctx, L), enter: { t: 0, d: 1.2, kind: 'zoom', from: 1.06 }, ax: W / 2, ay: H * 0.3, breathe: 0.004 });
  let water, pond;
  S.add({ z: 1, seed: 12, prep: () => { water = makeWater(L); }, dyn: (ctx, t, st) => { if (st) { seed(12 + 1); water = makeWater(L); } ctx.globalAlpha = clamp(t / 1.2, 0, 1); water.draw(ctx, t); } });
  S.add({ z: 2, seed: 13, prep: () => { pond = makePond(L); }, dyn: (ctx, t, st) => { if (st) { seed(13 + 1); pond = makePond(L); } const a = clamp(t / 1.2, 0, 1); ctx.globalAlpha = a; pond.draw(ctx, st ? 0.6 : t); } });
  S.add({ z: 3, seed: 14, draw: (ctx) => paintPlaque(ctx, L), enter: { t: 1.2, d: 1.4, kind: 'zoom', from: 0.9 }, ax: L.P.cx, ay: L.P.cy });
  const list = page === 'back' ? BACK_PLANTS : video ? VIDEO_PLANTS : FRONT_PLANTS;
  seed(99);
  edgeFoliage(S, L, page);
  list.forEach((sp, i) => plant(S, L, { ...sp, t: sp.t ?? (0.2 + (i % 9) * 0.12) }));
  crown(S, L, L.P.cx, L.P.y0 - (page === 'back' ? 0.005 : 0.03) * H, page === 'back' ? 0.62 : video ? 1.05 : 1);
  // paper grain overall
  S.add({ z: 8, seed: 15, dyn: (ctx) => paper(ctx, W, H, 0.12, L.u * 0.6) });
  // text
  const f = L.P.w / 1640;
  if (page === 'front') S.add({ z: 9, dyn: (ctx) => drawBlock(ctx, frontLines(), L.P, f) });
  else if (page === 'back') S.add({ z: 9, dyn: (ctx) => drawBlock(ctx, backLines(qr), L.P, W / 2480) });
  else {
    const sc = videoScenes(qr);
    S.add({ z: 9, dyn: (ctx, t) => { for (const s of sc) { if (t < s.t0 - 0.1 || t > s.t1 + 1) continue; drawBlock(ctx, s.lines, L.P, f, t - s.t0, { out: s.t1 - s.t0, outDur: 0.6 }); } } });
    // falling petals
    const petals = Array.from({ length: 18 }, (_, i) => ({ x: R() * W, s: R.range(10, 18) * L.u, sp: R.range(0.035, 0.06), ph: R() * 50, c: R.pick(['#f3a8bb', '#fbe0e5', '#e58ab0', '#f6a54b']), w: R.range(0.5, 1.2) }));
    S.add({ z: 8.5, dyn: (ctx, t) => {
      const a = clamp((t - 2) / 2, 0, 1) * (1 - clamp((t - VIDEO_LEN + 1.5) / 1.2, 0, 1));
      for (const p of petals) {
        const yy = ((p.ph + t) * p.sp * H) % (H * 1.1) - 0.05 * H;
        const xx = p.x + Math.sin((t + p.ph) * p.w) * 40 * L.u;
        ctx.save(); ctx.globalAlpha = 0.85 * a; ctx.translate(xx, yy); ctx.rotate((t + p.ph) * p.w * 1.5); ctx.scale(1, 0.55 + 0.45 * Math.sin((t + p.ph) * 2.2));
        ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * 0.6, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(74,42,44,0.5)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
      }
    } });
    // opening + closing veil
    S.add({ z: 10, dyn: (ctx, t) => {
      const a = Math.max(1 - clamp(t / 1.0, 0, 1), clamp((t - (VIDEO_LEN - 1.2)) / 1.2, 0, 1));
      if (a > 0) { ctx.fillStyle = `rgba(251,241,213,${a})`; ctx.fillRect(0, 0, W, H); }
    } });
  }
  return S;
}

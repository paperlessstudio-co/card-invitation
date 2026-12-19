// DESIGN 2 — airy cream page, spaced gold serif type, gold monogram, purple script, watercolour wildflower meadow
import { R, TAU, clamp, lerp, col, shade, tf, wash, ink, spline, bristle, paper, mottle, ellipsePts, canvas, text, measure, seed, petalPts } from './lib.js';
import { flower, rose, leaf, stem, bud, fern, pompom, fluff, butterfly, wingSet, flowerCenter } from './flora.js';
import { Scene, drawBlock, drawQR, ease, easeOut } from './scene.js';
import { D } from './data.js';

const C = { gold: '#c39248', goldD: '#a77a34', purple: '#5b3d9f', purpleL: '#7a5cb8', taupe: '#6b5236', cream: '#fcf8ee' };
const F = {
  cap: '600 $ Cinzel', capB: '700 $ Cinzel', mono: '500 $ "Cormorant Garamond"', script: '400 $ "Great Vibes"',
  ital: 'italic 700 $ "Playfair Display"', italS: 'italic 600 $ "Playfair Display"', body: '600 $ "Cormorant Garamond"', bodyI: 'italic 600 $ "Cormorant Garamond"', bodyB: '700 $ "Cormorant Garamond"',
  ar: '700 $ Amiri', ampG: 'italic 500 $ "Cormorant Garamond"',
};
const ST = { layers: 16, alpha: 0.07, spread: 0.2, crisp: 0.5, tex: 0.55, fine: 1.6, veinA: 0.25 };

export function layout(W, H, page) {
  const u = W / 1000;
  const video = page === 'video';
  // meadow top profile: low in the centre, climbing at the sides
  const mc = page === 'back' ? 0.935 : video ? 0.83 : 0.81, ms = page === 'back' ? 0.76 : video ? 0.64 : 0.6;
  const top = (x) => H * (mc - (mc - ms) * Math.pow(Math.abs(x / W - 0.5) * 2, 2.2));
  return { W, H, u, page, top, st: { ...ST, fine: 1.3 * u } };
}

// ---------------- botanicals (this design's palette) ----------------
const K = {
  gerbera: (ctx, x, y, r, L, o = {}) => flower(ctx, { x, y, r, n: 18, rings: 2, prof: 'lance', wid: 0.24, base: '#e9a21c', tip: '#f9d25a', st: L.st, rot: o.rot ?? R.gauss() * 0.2, sy: o.sy ?? R.range(0.55, 0.9), veins: 1, ring2: 0.78, center: { type: 'dome', r: r * 0.24, c1: '#e08a1a', c2: '#9a5512', c3: '#c86f10' } }),
  daisy: (ctx, x, y, r, L, o = {}) => flower(ctx, { x, y, r, n: 14, prof: 'obovate', wid: 0.28, base: '#d9d6e2', tip: '#fffefb', st: { ...L.st, fineL: -30 }, rot: o.rot ?? R.gauss() * 0.3, sy: o.sy ?? R.range(0.5, 0.95), veins: 1, center: { type: 'dome', r: r * 0.2, c1: '#f0c43c', c2: '#c98a1c' } }),
  cosmosPink: (ctx, x, y, r, L, o = {}) => flower(ctx, { x, y, r, n: 8, prof: 'wedge', teeth: 3, wid: 0.62, base: '#e37fa4', tip: '#f9c7d8', st: L.st, rot: o.rot ?? R.gauss() * 0.3, sy: o.sy ?? R.range(0.55, 0.95), veins: 3, center: { type: 'dome', r: r * 0.17, c1: '#f2c94c', c2: '#b9821e' } }),
  cosmosOrange: (ctx, x, y, r, L, o = {}) => flower(ctx, { x, y, r, n: 8, prof: 'wedge', teeth: 3, wid: 0.6, base: '#e4642a', tip: '#f6a45a', st: L.st, rot: o.rot ?? R.gauss() * 0.3, sy: o.sy ?? R.range(0.55, 0.95), veins: 3, center: { type: 'dome', r: r * 0.16, c1: '#e8b23a', c2: '#a55a12' } }),
  narcissus: (ctx, x, y, r, L, o = {}) => {
    flower(ctx, { x, y, r, n: 6, prof: 'ellipse', wid: 0.62, base: '#e6e2d6', tip: '#fffdf6', st: { ...L.st, fineL: -30 }, rot: o.rot ?? R() * TAU, sy: o.sy ?? R.range(0.6, 0.95), veins: 2 });
    const sy = 0.85; wash(ctx, ellipsePts(x, y, r * 0.3, r * 0.3 * sy, 16), col('#f3b23a'), { layers: 8, alpha: 0.15, spread: 0.12, crisp: 0.7 });
    wash(ctx, ellipsePts(x, y, r * 0.2, r * 0.2 * sy, 14), col('#e48a26'), { layers: 6, alpha: 0.15, spread: 0.1, crisp: 0.6 });
    ink(ctx, ellipsePts(x, y, r * 0.3, r * 0.3 * sy, 30), { w: L.st.fine, c: '#c9701c', a: 0.6, closed: true, gap: 0.1 });
  },
  marigold: (ctx, x, y, r, L, o = {}) => flower(ctx, { x, y, r, n: 13, rings: 3, prof: 'round', wid: 0.55, teeth: 0, base: '#ec9a1c', tip: '#f8cf4e', st: L.st, rot: R() * TAU, sy: o.sy ?? R.range(0.6, 0.95), veins: 1, ring2: 0.68, center: { type: 'dome', r: r * 0.14, c1: '#d77a12', c2: '#a9520e' } }),
  aster: (ctx, x, y, r, L, o = {}) => flower(ctx, { x, y, r, n: 20, prof: 'needle', wid: 0.18, base: '#8c7bc7', tip: '#c3b8ea', st: L.st, rot: R() * TAU, sy: o.sy ?? R.range(0.6, 0.95), veins: 0, center: { type: 'dome', r: r * 0.22, c1: '#f0c84a', c2: '#b9821e' } }),
  anemone: (ctx, x, y, r, L, o = {}) => flower(ctx, { x, y, r, n: 6, prof: 'round', wid: 0.85, base: '#efe8ee', tip: '#ffffff', st: { ...L.st, fineL: -32 }, rot: R() * TAU, sy: o.sy ?? R.range(0.6, 0.95), veins: 3, center: { type: 'stamens', r: r * 0.32, c1: '#5a5a7a', c2: '#3c3a52', c3: '#6f8a4a', n: 14 } }),
  scabiosa: (ctx, x, y, r, L) => pompom(ctx, x, y, r, ['#8a77c4', '#a596d8', '#6b5aa8', '#c0b4e8'], L.st),
  mimosa: (ctx, x, y, r, L) => { for (let i = 0; i < 9; i++) fluff(ctx, x + R.gauss() * r * 0.9, y + R.gauss() * r * 0.7, r * R.range(0.18, 0.28), '#f2c935', '#d69a18'); },
};

function stalk(ctx, x0, y0, x1, y1, L, w = 3) {
  const { u } = L;
  const bend = (x1 - x0) * 0.4 + R.gauss() * 20 * u;
  return stem(ctx, [{ x: x0, y: y0 }, { x: (x0 + x1) / 2 + bend * 0.5, y: (y0 + y1) / 2 }, { x: x1, y: y1 }], w * u, R.pick(['#6f8f4a', '#7c9a55', '#5f7f45']), L.st);
}
function leaves(ctx, p, L, n = 2, len = 70) {
  for (let i = 0; i < n; i++) {
    const k = Math.floor(p.length * (0.15 + 0.6 * R())), q = p[k], q2 = p[Math.min(p.length - 1, k + 1)];
    const a = Math.atan2(q2.y - q.y, q2.x - q.x) + (R() < 0.5 ? -1 : 1) * R.range(0.5, 1.0);
    const pal = R.pick([['#5d8048', '#a4bd78'], ['#6f9152', '#b8c98a'], ['#577a4c', '#97b57a']]);
    leaf(ctx, q.x, q.y, a, len * L.u * R.range(0.7, 1.3), len * L.u * R.range(0.16, 0.26), { base: pal[0], tip: pal[1], st: L.st, prof: 'lance', bend: R.gauss() * 0.2, veins: 0 });
  }
}

function meadow(S, L) {
  const { W, H, u, top } = L;
  const video = L.page === 'video';
  const ground = H * 1.02;
  const items = [];
  const plant = (z, x, hy, kind, r, extra = {}) => items.push({ z, x, hy, kind, r, ...extra });
  // back row: grasses, ferns, mimosa, scabiosa, small daisies
  const nb = Math.round(W / u / 30);
  for (let i = 0; i < nb; i++) {
    const x = (i + R()) / nb * W; const t = top(x) - R.range(0, 0.05) * H;
    plant(4, x, t, R.pick(['fern', 'fern', 'mimosa', 'scabiosa', 'daisy', 'grass', 'aster', 'buds']), R.range(30, 46));
  }
  // foliage clumps filling the base
  const nc = Math.round(W / u / 55);
  for (let i = 0; i < nc; i++) { const x = (i + R()) / nc * W; plant(4.5, x, lerp(top(x), H, R.range(0.25, 0.6)), 'foliage', 0); }
  // middle row
  const nm = Math.round(W / u / 42);
  for (let i = 0; i < nm; i++) {
    const x = (i + R()) / nm * W; const t = lerp(top(x), H, R.range(0.12, 0.35));
    plant(5, x, t, R.pick(['cosmosPink', 'cosmosOrange', 'narcissus', 'daisy', 'anemone', 'marigold', 'daisy', 'scabiosa', 'mimosa']), R.range(42, 62));
  }
  // front row: big gold gerberas and white daisies at the bottom edge
  const nf = Math.round(W / u / (L.page === 'back' ? 140 : 120));
  for (let i = 0; i < nf; i++) {
    const x = (i + 0.2 + R() * 0.6) / nf * W; const t = H * (L.page === 'back' ? R.range(0.95, 1.0) : R.range(0.9, 0.99)) - (Math.abs(x / W - 0.5) > 0.38 ? 0.06 * H : 0);
    plant(6, x, t, R() < 0.68 ? 'gerbera' : 'daisy', R.range(82, 108));
  }
  // corner climbers
  for (const sd of [0, 1]) {
    const x = sd ? W * R.range(0.93, 0.98) : W * R.range(0.02, 0.07);
    plant(5, x, top(x) - 0.03 * H, 'daisy', 52);
    plant(5, sd ? W * 0.88 : W * 0.12, top(sd ? W * 0.88 : W * 0.12) + 0.04 * H, 'cosmosPink', 56);
  }
  items.sort((a, b) => a.z - b.z || a.hy - b.hy);
  items.forEach((p, i) => {
    const x0 = p.x + R.gauss() * 30 * u;
    S.add({
      z: p.z + i * 0.0001, ax: x0, ay: ground,
      sway: { a: 0.006 + R() * 0.006, f: 0.15 + R() * 0.12, p: R() * TAU, a2: 0.002 },
      enter: { t: 0.3 + (p.z === 4 ? 0 : p.z === 5 ? 0.5 : 1.0) + Math.abs(p.x / W - 0.5) * 0.6 + R() * 0.3, d: 1.8, kind: 'rise', dy: 0.25 * H },
      draw: (ctx) => {
        const r = p.r * u;
        if (p.kind === 'grass') { for (let k = 0; k < 3; k++) leaf(ctx, p.x + R.gauss() * 10 * u, ground, -Math.PI / 2 + R.gauss() * 0.18, ground - p.hy + R.range(-40, 60) * u, R.range(6, 10) * u, { base: '#6a8a4c', tip: '#b8c98a', prof: 'needle', st: L.st, veins: 0 }); return; }
        if (p.kind === 'foliage') { for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + R.gauss() * 0.55; const len = (ground - p.hy) * R.range(0.5, 1.05); const pal = R.pick([['#5d8048', '#a4bd78'], ['#6f9152', '#b8c98a'], ['#4f7445', '#97b57a']]); leaf(ctx, p.x + R.gauss() * 25 * u, ground, a, len, len * R.range(0.1, 0.16), { base: pal[0], tip: pal[1], st: L.st, prof: 'lance', bend: R.gauss() * 0.25, veins: 0 }); } return; }
        if (p.kind === 'fern') { const hx = p.x + R.gauss() * 50 * u; fern(ctx, [{ x: x0, y: ground }, { x: (x0 + hx) / 2 + R.gauss() * 30 * u, y: (ground + p.hy) / 2 }, { x: hx, y: p.hy }], { size: R.range(38, 55) * u, base: R.pick(['#5f8248', '#6d8d4f', '#4f7445']), tip: R.pick(['#a9c07a', '#9cb56f', '#bdcc8f']), st: L.st, stemW: 2.4 * u, prof: 'lance', lw: 0.28, density: 0.8 }); return; }
        if (p.kind === 'buds') { const pp = stalk(ctx, x0, ground, p.x, p.hy, L, 2.2); for (let k = 0; k < 4; k++) { const q = pp[Math.floor(pp.length * (0.6 + k * 0.1))] || pp[pp.length - 1]; bud(ctx, q.x, q.y, 16 * u, -Math.PI / 2 + R.gauss() * 0.6, '#7c9a55', R.pick(['#f2c94c', '#e9a7c0', '#f6f0e0']), L.st); } return; }
        const pp = stalk(ctx, x0, ground, p.x, p.hy, L, p.z === 6 ? 4.2 : 2.8);
        leaves(ctx, pp, L, p.z === 6 ? 4 : 4, p.z === 6 ? 120 : 80);
        K[p.kind](ctx, p.x, p.hy, r, L);
        if (p.kind === 'mimosa' || p.kind === 'scabiosa') { const q = pp[Math.floor(pp.length * 0.7)]; K[p.kind](ctx, q.x + 40 * u, q.y + 10 * u, r * 0.7, L); }
      },
    });
  });
}

// butterflies
const BF = {
  pink: { kind: 'round', c: { fore: ['#f1a7c3', '#f7cfdc'], hind: ['#ee96b6', '#f6c4d6'], edge: null, vein: '#b0577c', body: '#5a3a4a' } },
  lilac: { kind: 'round', c: { fore: ['#b5a5ea', '#d9d1f6'], hind: ['#a594e0', '#cfc5f2'], edge: null, vein: '#6a58a8', body: '#3f3558' } },
  apricot: { kind: 'round', c: { fore: ['#f2b77e', '#fbe3c6'], hind: ['#eea56c', '#f9d8b6'], edge: '#9c6a3c', vein: '#8a5a30', body: '#3a2a22' } },
};
function bfly(ctx, x, y, s, rot, open, type, L, wings) { butterfly(ctx, { x, y, s, rot, open, kind: BF[type].kind, c: BF[type].c, st: L.st, wings }); }

function divider(w, c = C.gold) {
  return (ctx, x, y, f) => {
    ctx.save(); ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 2.2 * f;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * 26 * f, y); ctx.lineTo(x + s * w * f / 2, y); ctx.stroke(); ctx.beginPath(); ctx.arc(x + s * (w * f / 2 + 10 * f), y, 4 * f, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(x, y - 12 * f); ctx.lineTo(x + 12 * f, y); ctx.lineTo(x, y + 12 * f); ctx.lineTo(x - 12 * f, y); ctx.closePath(); ctx.fill();
    ctx.restore();
  };
}
function dateRow(size, c = C.gold, parts = [D.dd, D.mm, D.yyyy.slice(2)]) {
  return (ctx, x, y, f) => {
    const s = size * f, gap = s * 0.42;
    const ws = parts.map((p) => measure(ctx, p, F.capB, s));
    const total = ws.reduce((a, b) => a + b, 0) + gap * 2 * (parts.length - 1);
    let cx = x - total / 2;
    parts.forEach((p, i) => {
      text(ctx, p, cx + ws[i] / 2, y, { font: F.capB, size: s, c });
      cx += ws[i];
      if (i < parts.length - 1) { ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 3.5 * f; ctx.beginPath(); ctx.moveTo(cx + gap, y - s * 0.78); ctx.lineTo(cx + gap, y + s * 0.12); ctx.stroke(); ctx.restore(); cx += gap * 2; }
    });
  };
}
function monogram(size, dx = 170, dy = 230) {
  return (ctx, x, y, f) => {
    text(ctx, D.bride[0], x - dx * f, y, { font: F.mono, size: size * f, c: C.gold });
    text(ctx, D.groom[0], x + dx * f, y + dy * f, { font: F.mono, size: size * f, c: C.gold });
  };
}
function names(size, ampSize, sep = 120) {
  return (ctx, x, y, f) => {
    text(ctx, D.bride, x - sep * f, y, { font: F.script, size: size * f, c: C.purple, align: 'right' });
    text(ctx, '&', x, y - 8 * f, { font: F.ampG, size: ampSize * f, c: C.gold });
    text(ctx, D.groom, x + sep * f, y, { font: F.script, size: size * f, c: C.purple, align: 'left' });
  };
}
function rows(list, { ts = 50, ds = 56, gap = 70 } = {}) {
  return (ctx, x, y, f) => {
    const tw = Math.max(...list.map((r) => measure(ctx, r[0], F.capB, ts * f))), dw = Math.max(...list.map((r) => measure(ctx, r[1], F.body, ds * f)));
    const split = (tw - dw - 50 * f) / 2;
    list.forEach(([a, b], i) => {
      text(ctx, a, x + split, y + i * gap * f, { font: F.capB, size: ts * f, c: C.goldD, align: 'right' });
      ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(x + split + 25 * f, y + i * gap * f - 15 * f, 5 * f, 0, TAU); ctx.fill();
      text(ctx, b, x + split + 50 * f, y + i * gap * f, { font: F.body, size: ds * f, c: C.taupe, align: 'left' });
    });
  };
}
function qrBlock(qr, size, label) {
  return (ctx, x, y, f) => {
    drawQR(ctx, qr, x, y + size * f / 2, size * f, '#3d2d5c', '#fffdf7');
    ctx.save(); ctx.strokeStyle = C.gold; ctx.lineWidth = 2.5 * f; ctx.strokeRect(x - size * f / 2 - 10 * f, y - 10 * f, size * f + 20 * f, size * f + 20 * f); ctx.restore();
    text(ctx, label, x, y + size * f + 64 * f, { font: F.italS, size: 44 * f, c: C.purple });
  };
}

// ---------------- text sets ----------------
// A4 front (f = W/2480)
export function frontLines(d0 = 0) {
  return [
    { s: 'MAJLIS PERTUNANGAN', font: F.cap, size: 90, c: C.gold, ls: 0.34, y: 330, d: d0, lsAnim: 0.3, dur: 1.4 },
    { kind: 'custom', y: 860, d: d0 + 0.6, dur: 1.4, draw: monogram(600) },
    { kind: 'custom', y: 1480, d: d0 + 1.6, dur: 1.4, draw: names(250, 150, 110) },
    { s: D.day.toUpperCase(), font: F.capB, size: 84, c: C.gold, ls: 0.08, y: 1730, d: d0 + 2.4 },
    { kind: 'custom', y: 1895, d: d0 + 2.7, draw: dateRow(160) },
    { s: D.hijri.toUpperCase(), font: F.capB, size: 74, c: C.gold, ls: 0.04, y: 2030, d: d0 + 3.0 },
    { s: 'السَّلَامُ عَلَيْكُمْ', font: F.ar, size: 130, c: C.purple, y: 2245, d: d0 + 3.5 },
    { s: 'Assalamualaikum', font: F.ital, size: 86, c: C.purple, y: 2375, d: d0 + 3.8, ls: 0.02 },
  ];
}
export function backLines(qr) {
  const L = []; let y = 190;
  const add = (o, dy) => { L.push({ ...o, y }); y += dy; };
  add({ s: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', font: F.ar, size: 92, c: C.purple }, 150);
  add({ s: 'Assalamualaikum warahmatullahi wabarakatuh', font: F.italS, size: 58, c: C.purple }, 130);
  add({ s: 'MAJLIS PERTUNANGAN', font: F.cap, size: 88, c: C.gold, ls: 0.3 }, 70);
  add({ kind: 'rule', draw: divider(560) }, 100);
  add({ s: D.invite1, font: F.bodyI, size: 64, c: C.taupe }, 80);
  add({ s: D.hostParents.toUpperCase(), font: F.capB, size: 54, c: C.goldD, maxW: 2050, ls: 0.03 }, 80);
  add({ s: D.invite2, font: F.bodyI, size: 64, c: C.taupe }, 72);
  add({ s: D.invite3, font: F.bodyB, size: 62, c: C.taupe }, 72);
  add({ s: D.invite4, font: F.bodyI, size: 64, c: C.taupe }, 160);
  add({ s: D.brideFull, font: F.script, size: 140, c: C.purple, maxW: 2050 }, 100);
  add({ s: 'dengan', font: F.ampG, size: 70, c: C.gold }, 140);
  add({ s: D.groomFull, font: F.script, size: 140, c: C.purple, maxW: 2050 }, 84);
  add({ s: 'putera kepada ' + D.groomParents, font: F.bodyI, size: 56, c: C.taupe }, 100);
  add({ kind: 'rule', draw: divider(560) }, 120);
  add({ s: D.day.toUpperCase(), font: F.capB, size: 64, c: C.gold, ls: 0.1 }, 120);
  add({ kind: 'custom', draw: dateRow(110, C.gold, [D.dd, D.mm, D.yyyy]) }, 95);
  add({ s: `${D.hijri.toUpperCase()}  ·  ${D.time.toUpperCase()}`, font: F.capB, size: 50, c: C.goldD, ls: 0.03 }, 110);
  add({ s: D.venue.toUpperCase(), font: F.capB, size: 70, c: C.purple, ls: 0.06 }, 76);
  add({ s: `${D.address1} ${D.address2}`, font: F.body, size: 58, c: C.taupe, maxW: 2050 }, 130);
  // three columns: Aturcara | RSVP | QR
  const colY = y;
  L.push({ kind: 'custom', y: colY, dx: -600, draw: (ctx, x, yy, f) => {
    text(ctx, 'ATURCARA MAJLIS', x, yy, { font: F.cap, size: 50 * f, c: C.gold, ls: 0.2 });
    rows(D.tentative, { ts: 37, ds: 46, gap: 64 })(ctx, x, yy + 96 * f, f);
  } });
  L.push({ kind: 'custom', y: colY, dx: 330, draw: (ctx, x, yy, f) => {
    text(ctx, 'RSVP', x, yy, { font: F.cap, size: 50 * f, c: C.gold, ls: 0.2 });
    D.rsvp.forEach(([n, p], i) => {
      text(ctx, n, x, yy + (90 + i * 130) * f, { font: F.bodyB, size: 50 * f, c: C.taupe });
      text(ctx, p, x, yy + (150 + i * 130) * f, { font: F.capB, size: 52 * f, c: C.purple, ls: 0.04 });
    });
  } });
  L.push({ kind: 'custom', y: colY - 50, dx: 0, draw: (ctx, x, yy, f) => { ctx.save(); ctx.strokeStyle = C.gold; ctx.globalAlpha *= 0.6; ctx.lineWidth = 2 * f; for (const dx of [-20, 640]) { ctx.beginPath(); ctx.moveTo(x + dx * f, yy); ctx.lineTo(x + dx * f, yy + 380 * f); ctx.stroke(); } ctx.restore(); } });
  L.push({ kind: 'custom', y: colY - 50, dx: 880, draw: qrBlock(qr, 250, 'Imbas untuk lokasi') });
  y = colY + 400;
  add({ s: D.rsvpBy, font: F.bodyI, size: 54, c: C.taupe }, 150);
  add({ s: D.verseAr, font: F.ar, size: 96, c: C.purple }, 100);
  add({ s: `${D.verseEn}  (${D.verseRef})`, font: F.italS, size: 50, c: C.purple }, 0);
  return L;
}
// video scenes, designed in units where the frame width = 1500
export function videoScenes(qr) {
  const s1 = [
    { s: 'MAJLIS PERTUNANGAN', font: F.cap, size: 70, c: C.gold, ls: 0.3, y: 330, d: 0, lsAnim: 0.35, dur: 1.4 },
    { kind: 'custom', y: 760, d: 0.6, dur: 1.4, draw: monogram(430, 120, 170) },
    { kind: 'custom', y: 1200, d: 1.6, dur: 1.4, draw: names(190, 110, 80) },
    { s: D.day.toUpperCase(), font: F.capB, size: 64, c: C.gold, ls: 0.08, y: 1420, d: 2.4 },
    { kind: 'custom', y: 1560, d: 2.7, draw: dateRow(120) },
    { s: D.hijri.toUpperCase(), font: F.capB, size: 56, c: C.gold, ls: 0.04, y: 1670, d: 3.0 },
    { s: 'السَّلَامُ عَلَيْكُمْ', font: F.ar, size: 100, c: C.purple, y: 1860, d: 3.5 },
    { s: 'Assalamualaikum', font: F.ital, size: 68, c: C.purple, y: 1970, d: 3.8 },
  ];
  const s2 = [
    { s: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', font: F.ar, size: 84, c: C.purple, y: 300, d: 0 },
    { s: D.invite1, font: F.bodyI, size: 62, c: C.taupe, y: 450, d: 0.3, maxW: 1300 },
    { s: D.hostParents.split(' & ')[0].toUpperCase(), font: F.capB, size: 54, c: C.goldD, y: 560, d: 0.5, maxW: 1300 },
    { s: '& ' + D.hostParents.split(' & ')[1].toUpperCase(), font: F.capB, size: 54, c: C.goldD, y: 640, d: 0.6, maxW: 1300 },
    { s: D.invite2, font: F.bodyI, size: 62, c: C.taupe, y: 750, d: 0.8 },
    { s: "Dato' | Datin | Tuan | Puan | Encik | Cik", font: F.bodyB, size: 58, c: C.taupe, y: 840, d: 0.95, maxW: 1320 },
    { s: 'sekeluarga ke Majlis Pertunangan', font: F.bodyI, size: 62, c: C.taupe, y: 930, d: 1.05 },
    { s: 'puteri kesayangan kami', font: F.bodyI, size: 62, c: C.taupe, y: 1020, d: 1.15 },
    { s: D.brideFull, font: F.script, size: 112, c: C.purple, y: 1220, d: 1.6, dur: 1.2, maxW: 1360 },
    { s: 'dengan', font: F.ampG, size: 64, c: C.gold, y: 1340, d: 2.0 },
    { s: D.groomFull, font: F.script, size: 112, c: C.purple, y: 1480, d: 2.3, dur: 1.2, maxW: 1360 },
    { s: 'putera kepada', font: F.bodyI, size: 54, c: C.taupe, y: 1580, d: 2.6 },
    { s: D.groomParents, font: F.bodyI, size: 54, c: C.taupe, y: 1650, d: 2.7, maxW: 1360 },
  ];
  const s3 = [
    { s: 'DENGAN IZIN-NYA, MAJLIS', font: F.cap, size: 50, c: C.gold, ls: 0.15, y: 380, d: 0 },
    { s: 'AKAN BERLANGSUNG PADA', font: F.cap, size: 50, c: C.gold, ls: 0.15, y: 460, d: 0.15 },
    { kind: 'rule', y: 540, d: 0.3, draw: divider(460) },
    { s: D.day.toUpperCase(), font: F.capB, size: 72, c: C.gold, ls: 0.1, y: 720, d: 0.5 },
    { kind: 'custom', y: 880, d: 0.7, draw: dateRow(130, C.gold, [D.dd, D.mm, D.yyyy]) },
    { s: D.hijri.toUpperCase(), font: F.capB, size: 56, c: C.goldD, ls: 0.04, y: 990, d: 0.9 },
    { s: D.time, font: F.ital, size: 64, c: C.purple, y: 1110, d: 1.1 },
    { kind: 'rule', y: 1200, d: 1.3, draw: divider(460) },
    { s: D.venue.toUpperCase(), font: F.capB, size: 78, c: C.purple, ls: 0.05, y: 1370, d: 1.6 },
    { s: D.address1, font: F.body, size: 62, c: C.taupe, y: 1480, d: 1.85 },
    { s: D.address2, font: F.body, size: 62, c: C.taupe, y: 1560, d: 1.95 },
  ];
  const s4 = [
    { s: 'ATURCARA MAJLIS', font: F.cap, size: 74, c: C.gold, ls: 0.22, y: 420, d: 0, lsAnim: 0.3 },
    { kind: 'rule', y: 510, d: 0.3, draw: divider(460) },
    ...D.tentative.flatMap(([a, b], i) => [
      { s: a.toUpperCase(), font: F.capB, size: 60, c: C.goldD, y: 700 + i * 250, d: 0.6 + i * 0.4, ls: 0.06 },
      { s: b, font: F.ital, size: 64, c: C.purple, y: 790 + i * 250, d: 0.75 + i * 0.4, maxW: 1300 },
    ]),
  ];
  const s5 = [
    { s: 'RSVP', font: F.cap, size: 84, c: C.gold, ls: 0.3, y: 380, d: 0 },
    ...D.rsvp.flatMap(([n, p], i) => [
      { s: n, font: F.bodyB, size: 64, c: C.taupe, y: 540 + i * 200, d: 0.4 + i * 0.3 },
      { s: p, font: F.capB, size: 70, c: C.purple, y: 630 + i * 200, d: 0.5 + i * 0.3, ls: 0.05 },
    ]),
    { kind: 'custom', y: 1000, d: 1.2, draw: qrBlock(qr, 360, 'Imbas untuk lokasi') },
    { s: D.rsvpBy, font: F.bodyI, size: 58, c: C.taupe, y: 1560, d: 1.6, maxW: 1300 },
  ];
  const s6 = [
    { s: D.verseAr, font: F.ar, size: 120, c: C.purple, y: 420, d: 0 },
    { s: D.verseEn, font: F.ital, size: 64, c: C.purple, y: 560, d: 0.3 },
    { s: `(${D.verseRef})`, font: F.ital, size: 56, c: C.purple, y: 640, d: 0.45 },
    { kind: 'rule', y: 740, d: 0.7, draw: divider(460) },
    { s: 'Kehadiran dan doa restu', font: F.bodyI, size: 66, c: C.taupe, y: 880, d: 1.0 },
    { s: 'tuan/puan amat kami hargai', font: F.bodyI, size: 66, c: C.taupe, y: 960, d: 1.1 },
    { kind: 'custom', y: 1220, d: 1.6, dur: 1.4, draw: names(190, 110, 80) },
    { kind: 'custom', y: 1420, d: 2.4, draw: dateRow(100, C.gold, [D.dd, D.mm, D.yyyy]) },
    { s: 'TERIMA KASIH', font: F.cap, size: 56, c: C.gold, ls: 0.3, y: 1560, d: 2.8, lsAnim: 0.3 },
  ];
  return [
    { t0: 1.2, t1: 9.2, lines: s1 },
    { t0: 9.8, t1: 17.6, lines: s2.map((l) => ({ ...l, y: l.y + 60 })) },
    { t0: 18.2, t1: 24.6, lines: s3.map((l) => ({ ...l, y: l.y + 140 })) },
    { t0: 25.2, t1: 31.0, lines: s4.map((l) => ({ ...l, y: l.y + 110 })) },
    { t0: 31.6, t1: 38.4, lines: s5.map((l) => ({ ...l, y: l.y + 140 })) },
    { t0: 39.0, t1: 47.5, lines: s6 },
  ];
}
export const VIDEO_LEN = 48;

// ---------------- scene builder ----------------
export function build(W, H, page, qr) {
  const L = layout(W, H, page);
  const S = new Scene(W, H); S.base = C.cream;
  const video = page === 'video';
  // paper
  S.add({ z: 0, seed: 21, draw: (ctx) => {
    ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.16); g.addColorStop(0, 'rgba(200,197,190,0.5)'); g.addColorStop(1, 'rgba(205,200,190,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.16);
    mottle(ctx, W, H, '#f2e9d6', 30, 0.02, 120 * L.u, 360 * L.u);
    // soft warm wash behind the meadow
    const g2 = ctx.createLinearGradient(0, H * 0.55, 0, H); g2.addColorStop(0, 'rgba(244,236,214,0)'); g2.addColorStop(1, 'rgba(236,226,196,0.6)');
    ctx.fillStyle = g2; ctx.fillRect(0, H * 0.55, W, H * 0.45);
  } });
  seed(2024);
  meadow(S, L);
  S.add({ z: 8, dyn: (ctx) => paper(ctx, W, H, 0.1, L.u * 0.6) });
  const f = W / 2480;
  // butterflies
  const bf = video
    ? [{ type: 'pink', s: 40 }, { type: 'lilac', s: 38 }, { type: 'apricot', s: 50 }, { type: 'apricot', s: 44 }]
    : [];
  if (page === 'front') {
    S.add({ z: 7, draw: (ctx) => {
      bfly(ctx, W / 2 - 470 * f, 720 * f, 46 * L.u, -0.35, 0.95, 'pink', L);
      bfly(ctx, W / 2 + 470 * f, 1010 * f, 44 * L.u, 0.4, 0.85, 'lilac', L);
      bfly(ctx, W * 0.07, H * 0.6, 62 * L.u, 0.5, 0.9, 'apricot', L);
      bfly(ctx, W * 0.93, H * 0.58, 56 * L.u, -0.45, 0.8, 'apricot', L);
    } });
    S.add({ z: 9, dyn: (ctx) => drawBlock(ctx, frontLines(), { cx: W / 2, y0: 0 }, f) });
  } else if (page === 'back') {
    S.add({ z: 7, draw: (ctx) => {
      bfly(ctx, W * 0.06, H * 0.8, 50 * L.u, 0.5, 0.9, 'apricot', L);
      bfly(ctx, W * 0.94, H * 0.79, 44 * L.u, -0.4, 0.8, 'lilac', L);
      bfly(ctx, W * 0.87, H * 0.05, 36 * L.u, 0.3, 0.9, 'pink', L);
    } });
    S.add({ z: 9, dyn: (ctx) => drawBlock(ctx, backLines(qr), { cx: W / 2, y0: 0 }, f) });
  } else {
    const fv = W / 1500;
    const sc = videoScenes(qr);
    S.add({ z: 9, dyn: (ctx, t) => { for (const s of sc) { if (t < s.t0 - 0.1 || t > s.t1 + 1) continue; drawBlock(ctx, s.lines, { cx: W / 2, y0: 0 }, fv, t - s.t0, { out: s.t1 - s.t0, outDur: 0.6 }); } } });
    // fluttering butterflies on drifting paths
    const sprites = {};
    S.add({ z: 7.5, prep: () => {
      for (const b of bf) { const key = b.type + b.s; if (sprites[key]) continue; const c = canvas(Math.ceil(3 * b.s * L.u), Math.ceil(3 * b.s * L.u)); const x = c.getContext('2d'); x.translate(c.width * 0.75, c.height / 2); seed(5); wingSet(x, BF[b.type].kind, b.s * L.u, BF[b.type].c, L.st); sprites[key] = { img: c, x0: -c.width * 0.75, y0: -c.height / 2 }; }
    }, dyn: (ctx, t) => {
      const paths = [
        (t) => ({ x: W * (0.2 + 0.04 * Math.sin(t * 0.4)), y: H * (0.25 + 0.025 * Math.sin(t * 0.55 + 1)) }),
        (t) => ({ x: W * (0.8 + 0.04 * Math.sin(t * 0.37 + 2)), y: H * (0.35 + 0.025 * Math.sin(t * 0.5)) }),
        (t) => ({ x: W * (0.12 + 0.06 * Math.sin(t * 0.3 + 4)), y: H * (0.68 + 0.04 * Math.sin(t * 0.45 + 2)) }),
        (t) => ({ x: W * (0.88 + 0.05 * Math.sin(t * 0.33 + 1)), y: H * (0.7 + 0.04 * Math.sin(t * 0.6 + 3)) }),
      ];
      bf.forEach((b, i) => {
        const tt = t - 1.5 - i * 0.6; if (tt < 0) return;
        const enterP = easeOut(tt / 2.5);
        const p = paths[i](t), p2 = paths[i](t + 0.05);
        const sx = i % 2 ? W * 1.1 : -W * 0.1;
        const x = lerp(sx, p.x, enterP), y = lerp(H * 0.5, p.y, enterP);
        const rot = Math.atan2(p2.x - p.x, -(p2.y - p.y)) * 0.25;
        const open = 0.25 + 0.75 * Math.abs(Math.cos(t * (7 + i) + i));
        let vis = 1;
        if (i < 2) { const w1 = clamp((t - 1.5) / 0.8, 0, 1) * (1 - clamp((t - 9.0) / 0.8, 0, 1)); const w2 = clamp((t - 40.5) / 0.8, 0, 1); vis = Math.max(w1, w2); }
        ctx.globalAlpha = vis * clamp(tt / 0.8, 0, 1) * (1 - clamp((t - VIDEO_LEN + 1.5) / 1.2, 0, 1));
        if (ctx.globalAlpha <= 0) return;
        bfly(ctx, x, y, b.s * L.u, rot, open, b.type, L, sprites[b.type + b.s]);
      });
    } });
    S.add({ z: 10, dyn: (ctx, t) => {
      const a = Math.max(1 - clamp(t / 1.0, 0, 1), clamp((t - (VIDEO_LEN - 1.2)) / 1.2, 0, 1));
      if (a > 0) { ctx.fillStyle = `rgba(252,248,238,${a})`; ctx.fillRect(0, 0, W, H); }
    } });
  }
  return S;
}

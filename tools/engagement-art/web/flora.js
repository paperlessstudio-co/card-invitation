// Botanical painters (shared drawing hand; each design passes its own style + palette)
import { R, TAU, clamp, col, shade, mix, H, tf, petalPts, midline, wash, ink, spline, bristle, ellipsePts, deform, poly } from './lib.js';

const S = (st, k, d) => (st && st[k] !== undefined ? st[k] : d);

function petalFill(ctx, x, y, r, base, tip, mid = 0.3) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(2, r));
  g.addColorStop(0, col(base, 1, 0.5)); g.addColorStop(mid, col(base, 1, 0.5)); g.addColorStop(1, col(tip, 1, 0.5));
  return g;
}

// gouache brush marks inside a petal (clipped)
export function petalTexture(ctx, P, it, L, wid, base, tip, o) {
  ctx.save(); poly(ctx, P); ctx.clip();
  for (let k = 0; k < 4; k++) {
    const off = (R() - 0.5) * 0.6 * wid * L;
    const loc = []; for (let i = 0; i <= 8; i++) { const t = 0.02 + i / 8 * 0.9; loc.push({ x: o.gap + L * t, y: off * Math.sin(Math.PI * t) + R.gauss() * 0.3 }); }
    const pth = tf(loc, { a: it.th, sy: o.sy, rot: o.rot, x: o.x, y: o.y });
    const light = k % 2 === 0;
    bristle(ctx, pth, { w: L * wid * R.range(0.18, 0.32), c: light ? shade(tip, 10, -5) : shade(base, -10, 5), n: 6, a: 0.28 * o.a, dry: 0.2, taper: 0.5 });
  }
  // shadow at the petal base
  const q = tf([{ x: o.gap + L * 0.12, y: 0 }], { a: it.th, sy: o.sy, rot: o.rot, x: o.x, y: o.y })[0];
  const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, L * 0.45);
  g.addColorStop(0, col(shade(base, -18, 8), 0.35 * o.a)); g.addColorStop(1, col(shade(base, -18, 8), 0));
  ctx.fillStyle = g; ctx.fillRect(q.x - L, q.y - L, 2 * L, 2 * L);
  ctx.restore();
}

// generic radial flower
export function flower(ctx, o) {
  const { x, y, r, n = 5, rot = 0, sy = 1, prof = 'ellipse', wid = 0.5, teeth = 0, base, tip, center, st = {}, rings = 1, veins = 2, lenJ = 0.12, gap = 0.1, bend = 0, ring2 = 0.72 } = o;
  const spin = o.spin ?? R() * TAU;
  const items = [];
  for (let ring = 0; ring < rings; ring++) for (let i = 0; i < n; i++) {
    const th = spin + (i + ring * 0.5) / n * TAU + R.gauss() * 0.06;
    items.push({ th, ring, len: r * (ring ? ring2 : 1) * (1 - lenJ / 2 + R() * lenJ) });
  }
  items.sort((a, b) => (a.ring - b.ring) || (Math.sin(a.th) - Math.sin(b.th)));
  const inkC = S(st, 'ink', null), inkW = S(st, 'inkW', r * 0.025);
  for (const it of items) {
    const L = it.len * (1 - gap);
    let p = petalPts(L, L * wid, { prof, teeth, bend: bend * (Math.cos(it.th) >= 0 ? 1 : -1), n: 12 });
    p = p.map((q) => ({ x: q.x + it.len * gap, y: q.y, v: 1 }));
    const P = tf(p, { a: it.th, sy, rot, x, y });
    const b2 = it.ring ? shade(base, -4, 4) : base;
    wash(ctx, P, petalFill(ctx, x, y, r, b2, tip, 0.25), { layers: S(st, 'layers', 14), alpha: S(st, 'alpha', 0.08), spread: S(st, 'spread', 0.18), crisp: S(st, 'crisp', 0.35), edge: S(st, 'edge', null) && col(S(st, 'edge'), 1), edgeW: S(st, 'edgeW', 2), edgeA: S(st, 'edgeA', 0.35) });
    if (S(st, 'tex', 0)) petalTexture(ctx, P, it, L, wid, base, tip, { sy, rot, x, y, gap: it.len * gap, a: S(st, 'tex', 0) });
    // veins
    for (let v = 0; v < veins; v++) {
      const off = (v - (veins - 1) / 2) * 0.12 + R.gauss() * 0.04;
      const ml = []; for (let k = 0; k <= 5; k++) { const t = 0.08 + k / 5 * 0.55; ml.push({ x: it.len * gap + L * t, y: off * L * wid * t }); }
      ink(ctx, tf(ml, { a: it.th, sy, rot, x, y }), { w: S(st, 'veinW', r * 0.012), c: S(st, 'vein', col(shade(base, -18, 5))), a: S(st, 'veinA', 0.3), gap: 0.2, wob: 0.3 });
    }
    if (inkC) ink(ctx, P, { w: inkW, c: inkC, a: S(st, 'inkA', 0.75), closed: false, gap: S(st, 'inkGap', 0.1), wob: inkW * 0.15 });
    if (S(st, 'fine', 0)) ink(ctx, P, { w: st.fine, c: col(shade(base, S(st, 'fineL', -24), 6)), a: S(st, 'fineA', 0.55), gap: 0.25, wob: 0.2 });
  }
  if (center) flowerCenter(ctx, x, y, center, sy, rot, st);
}

export function flowerCenter(ctx, x, y, c, sy = 1, rot = 0, st = {}) {
  const { type = 'disc', r, c1, c2, c3 } = c;
  if (type === 'disc' || type === 'dome') {
    wash(ctx, ellipsePts(x, y, r, r * sy, 18, rot), col(c1), { layers: 8, alpha: 0.18, spread: 0.12, crisp: 0.75 });
    // shading
    ctx.save(); const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3 * sy, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(255,255,220,0.35)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,20,0,0.25)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, r * sy, rot, 0, TAU); ctx.fill(); ctx.restore();
    const m = Math.floor(r * r * 0.09) + 12;
    for (let i = 0; i < m; i++) {
      const a = R() * TAU, d = Math.sqrt(R()) * r * 0.95;
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * sy;
      ctx.fillStyle = col(R() < 0.6 ? c2 : (c3 || c1), 0.85); ctx.beginPath(); ctx.arc(px, py, Math.max(0.8, r * R.range(0.035, 0.09)), 0, TAU); ctx.fill();
    }
    if (S(st, 'ink', null) && type === 'disc') ink(ctx, ellipsePts(x, y, r, r * sy, 28, rot), { w: S(st, 'inkW', 2) * 0.8, c: S(st, 'ink'), a: 0.6, closed: true, gap: 0.25 });
  } else if (type === 'stamens') {
    const k = c.n || 9;
    for (let i = 0; i < k; i++) {
      const a = R() * TAU, L = r * R.range(0.7, 1.2);
      const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L * sy;
      ink(ctx, [{ x, y }, { x: (x + ex) / 2 + R.gauss() * 2, y: (y + ey) / 2 }, { x: ex, y: ey }], { w: Math.max(1, r * 0.05), c: col(c1), a: 0.85, gap: 0 });
      ctx.fillStyle = col(c2, 0.95); ctx.beginPath(); ctx.ellipse(ex, ey, r * 0.11, r * 0.07, a, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = col(c3 || c1, 0.9); ctx.beginPath(); ctx.arc(x, y, r * 0.18, 0, TAU); ctx.fill();
  }
}

function crescent(rr, a0, span, thick, cyo = 0, n = 18) {
  const o = [], i = [];
  for (let k = 0; k <= n; k++) { const a = a0 + span * k / n; o.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr + cyo, v: 1 }); }
  for (let k = n; k >= 0; k--) { const a = a0 + span * k / n, t = Math.sin(Math.PI * k / n); const r2 = rr - thick * (0.15 + 0.85 * t); i.push({ x: Math.cos(a) * r2, y: Math.sin(a) * r2 + cyo - thick * 0.25 * t, v: 1 }); }
  return [...o, ...i];
}

// cupped garden rose / camellia
export function rose(ctx, o) {
  const { x, y, r, rot = 0, sy = 0.88, light, mid, dark, st = {}, outer = 6, open = 1 } = o;
  const inkC = S(st, 'ink', null), inkW = S(st, 'inkW', r * 0.02);
  const spin = R() * TAU;
  // outer petals
  for (let i = 0; i < outer; i++) {
    const th = spin + i / outer * TAU + R.gauss() * 0.1;
    const L = r * (0.92 + R() * 0.12) * open;
    const P = tf(petalPts(L, L * 0.95, { prof: 'round', n: 12 }).map((q) => ({ x: q.x + r * 0.05, y: q.y })), { a: th, sy, rot, x, y });
    wash(ctx, P, petalFill(ctx, x, y, r, mid, light, 0.35), { layers: S(st, 'layers', 14), alpha: S(st, 'alpha', 0.08), spread: 0.16, crisp: S(st, 'crisp', 0.4) });
    if (inkC) ink(ctx, P.slice(Math.floor(P.length * 0.25), Math.floor(P.length * 0.8)), { w: inkW, c: inkC, a: 0.7, gap: 0.12 });
  }
  // inner cupped crescents
  const m = 6;
  for (let k = 0; k < m; k++) {
    const rr = r * (0.74 - k * 0.11);
    const down = k % 2 === 0;
    const a0 = (down ? 0.05 * Math.PI : 1.05 * Math.PI) + R.gauss() * 0.25, span = Math.PI * R.range(0.8, 1.05);
    const P = tf(crescent(rr, a0, span, rr * 0.55, down ? rr * 0.08 : -rr * 0.02), { sy, rot, x, y });
    const t = k / m;
    wash(ctx, P, col(mix(mid, dark, t * 0.9)), { layers: 8, alpha: 0.13, spread: 0.1, crisp: 0.55 });
    // highlight on rim
    ink(ctx, P.slice(0, 19), { w: inkW * 1.2, c: col(light, 1), a: 0.45, gap: 0.2, wob: 0.3 });
    if (inkC) ink(ctx, P.slice(0, 19), { w: inkW * 0.9, c: inkC, a: 0.75, gap: 0.15 });
  }
  // core
  ctx.save(); ctx.fillStyle = col(dark, 0.85); ctx.beginPath(); ctx.ellipse(x, y - r * 0.02, r * 0.13, r * 0.1 * sy, rot, 0, TAU); ctx.fill(); ctx.restore();
  if (inkC) { const sp = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU * 1.6, d = r * 0.03 + i * r * 0.006; sp.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * sy }); } ink(ctx, sp, { w: inkW, c: inkC, a: 0.8, gap: 0.05 }); }
}

// lily / star lily
export function lily(ctx, o) {
  const { x, y, r, rot = 0, sy = 0.9, base, tip, spot, st = {}, n = 6, wid = 0.34, stamen = '#7a3b1c', anther = '#b8501e', recurve = 0.18 } = o;
  const spin = R() * TAU; const inkC = S(st, 'ink', null);
  const items = []; for (let i = 0; i < n; i++) items.push(spin + i / n * TAU + R.gauss() * 0.08);
  items.sort((a, b) => Math.sin(a) - Math.sin(b));
  for (const th of items) {
    const L = r * (0.9 + R() * 0.15);
    const loc = petalPts(L, L * wid, { prof: 'lance', bend: recurve * (R() < 0.5 ? 1 : -1), n: 14 });
    const P = tf(loc, { a: th, sy, rot, x, y });
    wash(ctx, P, petalFill(ctx, x, y, r, base, tip, 0.2), { layers: S(st, 'layers', 12), alpha: S(st, 'alpha', 0.09), spread: 0.15, crisp: S(st, 'crisp', 0.4) });
    const ml = tf(midline(L * 0.85, recurve * 0.5, 8), { a: th, sy, rot, x, y });
    ink(ctx, ml, { w: r * 0.012, c: col(shade(base, -20)), a: 0.4, gap: 0.1 });
    if (spot) for (let k = 0; k < 7; k++) {
      const t = 0.12 + R() * 0.45, q = tf([{ x: L * t, y: (R() - 0.5) * L * wid * 0.5 }], { a: th, sy, rot, x, y })[0];
      ctx.fillStyle = col(spot, 0.85); ctx.beginPath(); ctx.arc(q.x, q.y, r * R.range(0.012, 0.025), 0, TAU); ctx.fill();
    }
    if (inkC) ink(ctx, P, { w: S(st, 'inkW', 2), c: inkC, a: 0.75, gap: 0.1 });
  }
  flowerCenter(ctx, x, y, { type: 'stamens', r: r * 0.55, c1: stamen, c2: anther, n: 6 }, sy, rot, st);
}

// hanging bell flower
export function bell(ctx, x, y, len, ang, base, tip, st = {}) {
  const loc = petalPts(len, len * 0.62, { prof: (t) => 0.14 + 0.86 * Math.pow(t, 1.7), teeth: 3, n: 10 });
  const P = tf(loc, { a: ang, x, y });
  const g = ctx.createLinearGradient(x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
  g.addColorStop(0, col(base)); g.addColorStop(1, col(tip));
  wash(ctx, P, g, { layers: S(st, 'layers', 10), alpha: 0.1, spread: 0.14, crisp: 0.45 });
  const ml = tf(midline(len * 0.9, 0, 5), { a: ang, x, y }); ink(ctx, ml, { w: len * 0.03, c: col(shade(base, -15)), a: 0.35 });
  if (S(st, 'ink', null)) ink(ctx, P, { w: S(st, 'inkW', 2), c: S(st, 'ink'), a: 0.75, gap: 0.1 });
}

// leaf with midrib and veins
export function leaf(ctx, x, y, ang, len, wid, o = {}) {
  const { base = '#5f7a45', tip = '#9fb06a', prof = 'lance', bend = 0, st = {}, veins = 4, ribC = null, asym = 0 } = o;
  const loc = petalPts(len, wid, { prof, bend, n: 14, asym });
  const P = tf(loc, { a: ang, x, y });
  const g = ctx.createLinearGradient(x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
  g.addColorStop(0, col(base)); g.addColorStop(1, col(tip));
  wash(ctx, P, g, { layers: S(st, 'layers', 10), alpha: S(st, 'alpha', 0.1), spread: S(st, 'spread', 0.14), crisp: S(st, 'crisp', 0.45) });
  if (S(st, 'tex', 0)) {
    ctx.save(); poly(ctx, P); ctx.clip();
    for (let k = 0; k < 3; k++) { const side = k === 0 ? -1 : 1; const loc = []; for (let i = 0; i <= 8; i++) { const t = 0.05 + i / 8 * 0.85; loc.push({ x: len * t, y: bend * len * t * t + side * wid * 0.22 * Math.sin(Math.PI * t) }); }
      bristle(ctx, tf(loc, { a: ang, x, y }), { w: wid * 0.35, c: k === 0 ? shade(base, -8, 5) : shade(tip, 10, -5), n: 6, a: 0.3 * S(st, 'tex', 0), dry: 0.2, taper: 0.5 }); }
    ctx.restore();
  }
  const ml = tf(midline(len * 0.95, bend, 10), { a: ang, x, y });
  ink(ctx, ml, { w: Math.max(1, wid * 0.04), c: ribC || col(shade(tip, 12, -8)), a: 0.55, gap: 0.05 });
  for (let v = 1; v <= veins; v++) {
    const t = v / (veins + 1);
    for (const sgn of [-1, 1]) {
      const pts = [{ x: len * t, y: bend * len * t * t }, { x: len * (t + 0.12), y: bend * len * (t + 0.12) ** 2 + sgn * wid * 0.32 * Math.sin(Math.PI * t) }];
      ink(ctx, tf(pts, { a: ang, x, y }), { w: Math.max(0.8, wid * 0.02), c: ribC || col(shade(tip, 10, -8)), a: 0.35, gap: 0 });
    }
  }
  if (S(st, 'ink', null)) ink(ctx, P, { w: S(st, 'inkW', 2), c: S(st, 'leafInk', S(st, 'ink')), a: S(st, 'leafInkA', 0.65), gap: 0.14 });
  if (S(st, 'fine', 0)) ink(ctx, P, { w: st.fine * 0.9, c: col(shade(base, -10, 0)), a: 0.45, gap: 0.3, wob: 0.2 });
}

export function stem(ctx, ctrl, w, c, st = {}) {
  const p = spline(ctrl, 10);
  bristle(ctx, p, { w, c, n: Math.max(2, Math.round(w / 2.5)), a: 0.85, dry: 0.02, taper: 0.15, bw: 2 });
  if (S(st, 'ink', null)) ink(ctx, p.map((q) => ({ x: q.x + w * 0.45, y: q.y })), { w: S(st, 'inkW', 2) * 0.7, c: S(st, 'leafInk', S(st, 'ink')), a: 0.5, gap: 0.25 });
  return p;
}

export function bud(ctx, x, y, s, ang, base, tip, st = {}) {
  const P = tf(petalPts(s, s * 0.6, { prof: 'ellipse', n: 10 }), { a: ang, x, y });
  const g = ctx.createLinearGradient(x, y, x + Math.cos(ang) * s, y + Math.sin(ang) * s); g.addColorStop(0, col(base)); g.addColorStop(1, col(tip));
  wash(ctx, P, g, { layers: 8, alpha: 0.12, spread: 0.12, crisp: 0.5 });
  if (S(st, 'ink', null)) ink(ctx, P, { w: S(st, 'inkW', 2) * 0.8, c: S(st, 'ink'), a: 0.7, gap: 0.12 });
}

// pinnate fern / feathery leaf
export function fern(ctx, ctrl, o = {}) {
  const { size = 30, base = '#6b8a4e', tip = '#a7bb7c', st = {}, density = 1, stemW = 3, prof = 'ellipse', lw = 0.36 } = o;
  const p = spline(ctrl, 12);
  stem(ctx, ctrl, stemW, base, st);
  const N = p.length;
  for (let i = 3; i < N - 1; i += Math.max(1, Math.round(3 / density))) {
    const t = i / N, a = Math.atan2(p[i + 1].y - p[i - 1].y, p[i + 1].x - p[i - 1].x);
    const s = size * (1 - t * 0.75) * (0.85 + R() * 0.3);
    for (const sg of [-1, 1]) leaf(ctx, p[i].x, p[i].y, a + sg * (0.9 + R.gauss() * 0.12), s, s * lw, { base, tip, prof, bend: sg * 0.1, st: { ...st, ink: st.fernInk ?? st.ink }, veins: 0 });
  }
  leaf(ctx, p[N - 1].x, p[N - 1].y, Math.atan2(p[N - 1].y - p[N - 2].y, p[N - 1].x - p[N - 2].x), size * 0.4, size * 0.16, { base, tip, st, veins: 0 });
}

// sphere of tiny florets (allium / scabiosa / pincushion)
export function pompom(ctx, x, y, r, cols, st = {}, n = 0) {
  wash(ctx, ellipsePts(x, y, r * 0.9, r * 0.85, 14), col(cols[0], 1), { layers: 6, alpha: 0.08, spread: 0.3 });
  const m = n || Math.floor(r * 1.4) + 20;
  for (let i = 0; i < m; i++) {
    const a = R() * TAU, d = Math.pow(R(), 0.6) * r;
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    const s = r * R.range(0.07, 0.14);
    const c = R.pick(cols);
    for (let k = 0; k < 4; k++) { const b = a + k / 4 * TAU + R() * 0.3; ctx.fillStyle = col(c, 0.55); ctx.beginPath(); ctx.ellipse(px + Math.cos(b) * s * 0.5, py + Math.sin(b) * s * 0.5, s * 0.55, s * 0.25, b, 0, TAU); ctx.fill(); }
    if (R() < 0.4) { ctx.fillStyle = col(shade(c, -20), 0.6); ctx.beginPath(); ctx.arc(px, py, s * 0.18, 0, TAU); ctx.fill(); }
  }
  if (S(st, 'pomInk', null)) ink(ctx, ellipsePts(x, y, r * 0.95, r * 0.9, 30), { w: 1.2, c: st.pomInk, a: 0.35, closed: true, gap: 0.4 });
}

// fluffy mimosa / wattle balls
export function fluff(ctx, x, y, r, c1, c2) {
  for (let i = 0; i < 26; i++) {
    const a = R() * TAU, d = Math.sqrt(R()) * r;
    ctx.fillStyle = col(R() < 0.7 ? c1 : c2, 0.7); ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * R.range(0.18, 0.32), 0, TAU); ctx.fill();
  }
  for (let i = 0; i < 10; i++) { const a = R() * TAU; ctx.strokeStyle = col(c2, 0.6); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2); ctx.stroke(); }
}

// butterfly wing sprite parts (local: body along -y, left wings toward -x)
export function wingPts(kind, s) {
  const F = kind === 'swallow'
    ? [[0, -0.1], [-0.25, -0.75], [-0.75, -1.15], [-1.25, -1.05], [-1.15, -0.55], [-0.8, -0.1], [-0.2, 0.05]]
    : [[0, -0.1], [-0.3, -0.8], [-0.8, -1.12], [-1.2, -0.95], [-1.15, -0.5], [-0.75, -0.08], [-0.2, 0.05]];
  const Hh = kind === 'swallow'
    ? [[0, 0], [-0.6, 0.02], [-0.95, 0.35], [-0.8, 0.75], [-0.55, 0.85], [-0.45, 1.35], [-0.32, 0.85], [-0.1, 0.45]]
    : [[0, 0], [-0.55, 0.0], [-0.95, 0.3], [-0.85, 0.75], [-0.45, 0.85], [-0.15, 0.5]];
  const sc = (a) => spline(a.map(([px, py]) => ({ x: px * s, y: py * s })).concat([{ x: a[0][0] * s, y: a[0][1] * s }]), 6).map((q) => ({ ...q, v: 1 }));
  return { fore: sc(F), hind: sc(Hh) };
}
export function wingSet(ctx, kind, s, c, st = {}) {
  // draws the LEFT pair centred at (0,0)
  const { fore, hind } = wingPts(kind, s);
  for (const [p, cc] of [[hind, c.hind], [fore, c.fore]]) {
    const g = ctx.createRadialGradient(0, 0, s * 0.1, 0, 0, s * 1.3);
    g.addColorStop(0, col(cc[0])); g.addColorStop(1, col(cc[1]));
    wash(ctx, p, g, { layers: 10, alpha: 0.1, spread: 0.08, crisp: 0.5 });
    if (c.edge) ink(ctx, p, { w: s * 0.022, c: c.edge, a: 0.7, closed: true, gap: 0.1, wob: 0.2 });
    // veins
    for (let k = 0; k < 4; k++) { const q = p[Math.floor((k + 1) / 5 * p.length * 0.7)]; ink(ctx, [{ x: 0, y: 0 }, { x: q.x * 0.85, y: q.y * 0.85 }], { w: s * 0.012, c: c.vein || 'rgba(60,40,60,1)', a: 0.35, gap: 0 }); }
    if (c.spots) for (let k = 0; k < 3; k++) { const q = p[Math.floor(R() * p.length)]; ctx.fillStyle = col(c.spots, 0.9); ctx.beginPath(); ctx.arc(q.x * 0.82, q.y * 0.82, s * 0.05, 0, TAU); ctx.fill(); }
  }
}
export function butterfly(ctx, { x, y, s, rot = 0, open = 1, kind = 'round', c, st = {}, wings = null }) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  for (const side of [-1, 1]) {
    ctx.save(); ctx.scale(side * -1 * Math.max(0.08, open), 1);
    if (wings) ctx.drawImage(wings.img, wings.x0, wings.y0); else wingSet(ctx, kind, s, c, st);
    ctx.restore();
  }
  // body + antennae
  ctx.fillStyle = c.body || '#3a2a30'; ctx.beginPath(); ctx.ellipse(0, s * 0.05, s * 0.06, s * 0.5, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = c.body || '#3a2a30'; ctx.lineWidth = Math.max(1, s * 0.02);
  for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -s * 0.4); ctx.quadraticCurveTo(sg * s * 0.1, -s * 0.8, sg * s * 0.25, -s * 0.95); ctx.stroke(); ctx.beginPath(); ctx.arc(sg * s * 0.25, -s * 0.95, s * 0.03, 0, TAU); ctx.fill(); }
  ctx.restore();
}

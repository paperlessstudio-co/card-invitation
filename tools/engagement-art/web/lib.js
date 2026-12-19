// Core hand-painted rendering toolkit (watercolour / gouache / bristle brush) on canvas 2D.
export function RNG(seed) {
  let s = (Math.imul(seed | 0, 2654435761) >>> 0) || 1;
  const r = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  r.range = (a, b) => a + (b - a) * r();
  r.gauss = () => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  r.pick = (a) => a[Math.floor(r() * a.length)];
  return r;
}
export let R = RNG(1);
export function seed(s) { R = RNG(s); }

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;

// ---------- colour ----------
export function H(hex) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
  }
  return [h, s * 100, l * 100];
}
const toC = (c) => (typeof c === 'string' ? H(c) : c);
export function col(c, a = 1, j = 1, dl = 0) {
  c = toC(c);
  const h = c[0] + R.gauss() * 3 * j, s = clamp(c[1] + R.gauss() * 4 * j, 0, 100), l = clamp(c[2] + dl + R.gauss() * 3 * j, 0, 100);
  return `hsla(${h.toFixed(1)},${s.toFixed(1)}%,${l.toFixed(1)}%,${a})`;
}
export const shade = (c, dl, ds = 0) => { c = toC(c); return [c[0], clamp(c[1] + ds, 0, 100), clamp(c[2] + dl, 0, 100)]; };
export const mix = (a, b, t) => { a = toC(a); b = toC(b); let dh = b[0] - a[0]; if (dh > 180) dh -= 360; if (dh < -180) dh += 360; return [a[0] + dh * t, lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };

// ---------- geometry ----------
export function poly(ctx, p) { ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y); ctx.closePath(); }
export function tf(pts, { x = 0, y = 0, a = 0, sx = 1, sy = 1, ox = 0, oy = 0, rot = 0 } = {}) {
  // local -> rotate a -> translate (ox,oy) -> scale (sx,sy) -> rotate rot -> translate (x,y)
  const ca = Math.cos(a), sa = Math.sin(a), cr = Math.cos(rot), sr = Math.sin(rot);
  return pts.map((p) => {
    let px = p.x * ca - p.y * sa + ox, py = p.x * sa + p.y * ca + oy;
    px *= sx; py *= sy;
    return { x: px * cr - py * sr + x, y: px * sr + py * cr + y, v: p.v ?? 1 };
  });
}
export function deform(pts, depth, vr) {
  let p = pts;
  for (let d = 0; d < depth; d++) {
    const o = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      o.push(a);
      const L = Math.hypot(b.x - a.x, b.y - a.y), v = ((a.v ?? 1) + (b.v ?? 1)) / 2;
      o.push({ x: (a.x + b.x) / 2 + R.gauss() * L * vr * v, y: (a.y + b.y) / 2 + R.gauss() * L * vr * v, v: v * 0.85 });
    }
    p = o;
  }
  return p;
}
export function ellipsePts(cx, cy, rx, ry, n = 16, rot = 0) {
  const p = [];
  for (let i = 0; i < n; i++) { const t = i / n * TAU; const x = Math.cos(t) * rx, y = Math.sin(t) * ry; p.push({ x: cx + x * Math.cos(rot) - y * Math.sin(rot), y: cy + x * Math.sin(rot) + y * Math.cos(rot), v: 1 }); }
  return p;
}

// petal / leaf outline in local space: base at origin, pointing +x
const PROF = {
  ellipse: (t) => Math.pow(Math.sin(Math.PI * t), 0.75),
  obovate: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.7),
  round: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.55)), 0.55),
  lance: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 1.15)), 0.9),
  needle: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 1.5)), 1.2),
  wedge: (t) => Math.min(1, 0.22 + 0.95 * Math.pow(t, 0.8)),
  heart: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 1.25)), 0.6) * (1 + 0.25 * Math.sin(Math.PI * t)),
};
export function petalPts(len, wid, { prof = 'ellipse', n = 12, teeth = 0, bend = 0, asym = 0, curl = 0 } = {}) {
  const f = PROF[prof] || prof, up = [], lo = [];
  const B = (x, y, t) => ({ x, y: y + bend * len * t * t, v: 1 });
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = wid * 0.5 * f(t);
    up.push(B(len * t, -w * (1 + asym) * (1 - curl * t), t));
    lo.push(B(len * t, w * (1 - asym), t));
  }
  const tip = [];
  const fw = f(1) * wid * 0.5;
  if (teeth && fw > 0.01) {
    for (let k = 1; k < teeth * 2; k++) {
      const u = k / (teeth * 2), yy = -fw + 2 * fw * u;
      tip.push(B(len * (k % 2 ? 1 : 0.92 + R() * 0.03), yy, 1));
    }
  }
  return [...up, ...tip, ...lo.reverse()];
}
export function midline(len, bend, n = 8) { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push({ x: len * t, y: bend * len * t * t }); } return p; }

// ---------- paint primitives ----------
export function wash(ctx, pts, fill, { layers = 18, alpha = 0.07, spread = 0.22, crisp = 0, edge = null, edgeW = 2, edgeA = 0.3, base = 2, depth = 2 } = {}) {
  const P = pts.map((p) => ({ x: p.x, y: p.y, v: 1 }));
  const b = deform(P, base, spread * 0.5);
  ctx.save(); ctx.fillStyle = fill;
  for (let i = 0; i < layers; i++) { ctx.globalAlpha = alpha; poly(ctx, deform(b, depth, spread)); ctx.fill(); }
  if (crisp) { ctx.globalAlpha = crisp; poly(ctx, deform(P, 1, 0.03)); ctx.fill(); }
  if (edge) { ctx.globalAlpha = edgeA; ctx.strokeStyle = edge; ctx.lineWidth = edgeW; ctx.lineJoin = 'round'; poly(ctx, deform(P, 1, 0.03)); ctx.stroke(); }
  ctx.restore();
}

// hand-inked line along a polyline (variable width, occasional gaps)
export function ink(ctx, pts, { w = 3, c = '#4a2a2a', a = 0.8, closed = false, gap = 0.08, wob = 0.6 } = {}) {
  const p = closed ? [...pts, pts[0]] : pts;
  ctx.save(); ctx.strokeStyle = typeof c === 'string' && c[0] === '#' ? c : c; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  let i = 0;
  while (i < p.length - 1) {
    const run = 6 + Math.floor(R() * 9);
    if (R() < gap) { i += Math.ceil(run / 3); continue; }
    ctx.globalAlpha = a * (0.88 + R() * 0.12);
    ctx.lineWidth = w * (0.8 + R() * 0.35);
    ctx.beginPath();
    ctx.moveTo(p[i].x + R.gauss() * wob, p[i].y + R.gauss() * wob);
    for (let k = 1; k <= run && i + k < p.length; k++) ctx.lineTo(p[i + k].x + R.gauss() * wob * 0.5, p[i + k].y + R.gauss() * wob * 0.5);
    ctx.stroke();
    i += run;
  }
  ctx.restore();
}

// smooth a polyline (Catmull-Rom sampled)
export function spline(ctrl, per = 8) {
  const out = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}

// bristle brush stroke along a path
export function bristle(ctx, path, { w = 20, c = '#888', n = 8, a = 0.55, dry = 0.15, taper = 0.5, j = 1, bw = 1.6 } = {}) {
  if (path.length < 2) return;
  const L = path.length;
  const nr = path.map((p, i) => {
    const a2 = path[Math.min(L - 1, i + 1)], b2 = path[Math.max(0, i - 1)];
    const dx = a2.x - b2.x, dy = a2.y - b2.y, d = Math.hypot(dx, dy) || 1;
    return { x: -dy / d, y: dx / d };
  });
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let b = 0; b < n; b++) {
    const off = ((n === 1 ? 0.5 : b / (n - 1)) - 0.5) * w + R.gauss() * w * 0.04;
    const s = Math.floor(R() * dry * L), e = L - Math.floor(R() * dry * L);
    if (e - s < 2) continue;
    ctx.strokeStyle = col(c, 1, j); ctx.globalAlpha = a * (0.5 + R() * 0.5);
    ctx.lineWidth = Math.max(0.6, (w / n) * bw * (0.7 + R() * 0.6));
    ctx.beginPath();
    for (let i = s; i < e; i++) {
      const t = i / (L - 1), tp = taper ? Math.pow(Math.sin(Math.PI * clamp(t, 0.02, 0.98)), taper) : 1;
      const x = path[i].x + nr[i].x * off * tp, y = path[i].y + nr[i].y * off * tp;
      i === s ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// a short painterly dab
export function dab(ctx, x, y, len, w, ang, c, a = 0.5, n = 6) {
  const p = [];
  const cx = Math.cos(ang), sy = Math.sin(ang);
  const bend = R.gauss() * 0.15;
  for (let i = 0; i <= 6; i++) { const t = i / 6 - 0.5; p.push({ x: x + cx * len * t - sy * bend * len * t * t, y: y + sy * len * t + cx * bend * len * t * t }); }
  bristle(ctx, p, { w, c, n, a, dry: 0.2, taper: 0.6 });
}

// ---------- texture ----------
let _grain = null;
export function grainCanvas() {
  if (_grain) return _grain;
  const g = document.createElement('canvas'); g.width = g.height = 512;
  const x = g.getContext('2d'), im = x.createImageData(512, 512);
  const rr = RNG(777);
  for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (rr() - 0.5) * 120; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  x.putImageData(im, 0, 0);
  // fibres
  for (let k = 0; k < 900; k++) {
    x.strokeStyle = rr() < 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)'; x.lineWidth = 0.6;
    const px = rr() * 512, py = rr() * 512, an = rr() * TAU, l = 4 + rr() * 14;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(an) * l * 0.5 + rr() * 3, py + Math.sin(an) * l * 0.5, px + Math.cos(an) * l, py + Math.sin(an) * l); x.stroke();
  }
  _grain = g; return g;
}
export function paper(ctx, W, H, strength = 0.09, scale = 1) {
  const g = grainCanvas();
  ctx.save();
  const pat = ctx.createPattern(g, 'repeat');
  if (scale !== 1) pat.setTransform(new DOMMatrix().scale(scale));
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = strength; ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
// mottled watercolour paper bloom
export function mottle(ctx, W, H, c, n = 60, a = 0.04, rmin = 80, rmax = 360) {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const x = R() * W, y = R() * H, r = R.range(rmin, rmax);
    wash(ctx, ellipsePts(x, y, r, r * R.range(0.6, 1), 10, R() * 6), col(c, 1, 1.5), { layers: 6, alpha: a, spread: 0.35 });
  }
  ctx.restore();
}

// ---------- text ----------
export function text(ctx, s, x, y, { font, size, c = '#000', align = 'center', ls = 0, a = 1, base = 'alphabetic', shadow = null, maxW = 0, stroke = 0 } = {}) {
  ctx.save();
  let sz = size;
  ctx.font = `${font.replace('$', sz + 'px')}`;
  ctx.letterSpacing = ls ? `${ls * sz}px` : '0px';
  if (maxW) { let w = ctx.measureText(s).width; while (w > maxW && sz > 8) { sz *= 0.97; ctx.font = font.replace('$', sz + 'px'); ctx.letterSpacing = ls ? `${ls * sz}px` : '0px'; w = ctx.measureText(s).width; } }
  ctx.textAlign = align; ctx.textBaseline = base; ctx.globalAlpha = a; ctx.fillStyle = c;
  // compensate trailing letter-spacing for centred text
  let dx = 0; if (ls && align === 'center') dx = ls * sz / 2;
  if (shadow) { ctx.shadowColor = shadow.c; ctx.shadowBlur = shadow.b; ctx.shadowOffsetY = shadow.y || 0; }
  ctx.fillText(s, x + dx, y);
  if (stroke) { ctx.lineWidth = stroke; ctx.strokeStyle = c; ctx.strokeText(s, x + dx, y); }
  ctx.restore();
  return sz;
}
export function wrap(ctx, s, font, size, maxW, ls = 0) {
  ctx.save(); ctx.font = font.replace('$', size + 'px'); ctx.letterSpacing = ls ? `${ls * size}px` : '0px';
  const words = s.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  ctx.restore(); return lines;
}
export function measure(ctx, s, font, size, ls = 0) { ctx.save(); ctx.font = font.replace('$', size + 'px'); ctx.letterSpacing = ls ? `${ls * size}px` : '0px'; const w = ctx.measureText(s).width; ctx.restore(); return w; }

export function canvas(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }

// crop a canvas to its non-transparent bounds
export function cropSprite(cv) {
  const x = cv.getContext('2d'), { width: W, height: H } = cv;
  const d = x.getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y += 2) { const row = y * W * 4; for (let xx = 0; xx < W; xx += 2) { if (d[row + xx * 4 + 3] > 2) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; } } }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(W, x1 + 6); y1 = Math.min(H, y1 + 6);
  const c = canvas(x1 - x0, y1 - y0); c.getContext('2d').drawImage(cv, -x0, -y0);
  return { img: c, x0, y0 };
}

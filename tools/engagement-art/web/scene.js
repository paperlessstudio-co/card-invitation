// Minimal scene engine: items drawn statically, or as cached sprites animated per video frame.
import { seed, clamp, canvas, cropSprite, text, ink, R, TAU } from './lib.js';

export const ease = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

export class Scene {
  constructor(W, H) { this.W = W; this.H = H; this.items = []; }
  add(it) { it.seed ??= this.items.length * 977 + 13; it.z ??= 5; this.items.push(it); return it; }
  sorted() { return [...this.items].sort((a, b) => a.z - b.z); }
  renderStatic(ctx) {
    for (const it of this.sorted()) {
      seed(it.seed); ctx.save();
      if (it.dyn) it.dyn(ctx, it.staticT ?? 0, true); else it.draw(ctx);
      ctx.restore();
    }
  }
  async prepare(onProgress) {
    let i = 0;
    for (const it of this.items) {
      if (!it.dyn) {
        const c = canvas(this.W, this.H); const x = c.getContext('2d');
        seed(it.seed); it.draw(x); it.sprite = cropSprite(c);
      }
      if (it.prep) { seed(it.seed + 1); it.prep(); }
      if (onProgress) onProgress(++i, this.items.length);
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  frame(ctx, t) {
    ctx.globalAlpha = 1; ctx.fillStyle = this.base || '#fbf1d5'; ctx.fillRect(0, 0, this.W, this.H);
    for (const it of this.sorted()) {
      if (it.dyn) { ctx.save(); it.dyn(ctx, t, false); ctx.restore(); continue; }
      const sp = it.sprite; if (!sp) continue;
      const en = it.enter || { t: 0, d: 0.01, kind: 'none' };
      const p = en.kind === 'none' ? 1 : ease((t - en.t) / en.d);
      const ex = it.exit ? 1 - ease((t - it.exit.t) / it.exit.d) : 1;
      if (p <= 0 || ex <= 0) continue;
      ctx.save();
      const ax = it.ax ?? this.W / 2, ay = it.ay ?? this.H / 2;
      ctx.globalAlpha = Math.min(p, ex) * (it.alpha ?? 1);
      ctx.translate(ax, ay);
      if (it.sway) { const s = it.sway; ctx.rotate(s.a * Math.sin(TAU * s.f * t + s.p) + (s.a2 || 0) * Math.sin(TAU * s.f * 2.3 * t + s.p * 1.7)); }
      if (en.kind === 'grow') { const s = 0.55 + 0.45 * p; ctx.scale(s, s); ctx.rotate((1 - p) * (en.rot || 0.12)); }
      if (en.kind === 'rise') ctx.translate(0, (1 - p) * (en.dy || 60));
      if (en.kind === 'zoom') { const s = (en.from || 0.92) + (1 - (en.from || 0.92)) * p; ctx.scale(s, s); }
      if (it.breathe) { const b = 1 + it.breathe * Math.sin(TAU * 0.12 * t); ctx.scale(b, b); }
      ctx.translate(-ax, -ay);
      ctx.drawImage(sp.img, sp.x0, sp.y0);
      ctx.restore();
    }
  }
}

// A block of typographic lines placed relative to a frame box P, scaled by f.
// line: {s, font, size, c, y, ls, d (delay s), align, dx, maxW, kind:'rule'|'qr'|'custom'}
export function drawBlock(ctx, lines, P, f, lt = Infinity, opts = {}) {
  const { rise = 22, dur = 0.9, out = Infinity, outDur = 0.7 } = opts;
  const fo = 1 - ease((lt - out) / outDur);
  if (fo <= 0) return;
  for (const l of lines) {
    const p = lt === Infinity ? 1 : easeOut((lt - (l.d ?? 0)) / (l.dur ?? dur));
    if (p <= 0) continue;
    const a = p * fo;
    const x = P.cx + (l.dx || 0) * f, y = P.y0 + l.y * f + (1 - p) * rise * f;
    if (l.kind === 'custom') { ctx.save(); ctx.globalAlpha = a; l.draw(ctx, x, y, f, p); ctx.restore(); continue; }
    if (l.kind === 'rule') { ctx.save(); ctx.globalAlpha = a; l.draw(ctx, x, y, f, p); ctx.restore(); continue; }
    const lsAnim = l.lsAnim && lt !== Infinity ? (1 - p) * l.lsAnim : 0;
    text(ctx, l.s, x, y, { font: l.font, size: l.size * f, c: l.c, ls: (l.ls || 0) + lsAnim, a: a * (l.a ?? 1), align: l.align || 'center', maxW: (l.maxW || 0) * f });
  }
}

export function drawQR(ctx, qr, x, y, size, dark, light, round = true) {
  const n = qr.size, q = 2, cell = size / (n + q * 2);
  ctx.save();
  ctx.fillStyle = light; ctx.beginPath(); ctx.roundRect(x - size / 2, y - size / 2, size, size, cell * 1.5); ctx.fill();
  ctx.fillStyle = dark;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!qr.data[r * n + c]) continue;
    const px = x - size / 2 + (c + q) * cell, py = y - size / 2 + (r + q) * cell;
    ctx.fillRect(px - 0.25, py - 0.25, cell + 0.5, cell + 0.5);
  }
  ctx.restore();
}

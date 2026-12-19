// Vintage botanical sketch generator: ink outlines, engraved hatching, soft colour washes.
(function (G) {
  let UID = 0;
  const uid = (p) => `${p}${++UID}`;
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const f = (n) => (Math.round(n * 10) / 10).toString();
  function hex2rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); }
  function rgb2hex(r) { return '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  function mix(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A.map((v, i) => v + (B[i] - v) * t)); }
  const inkOf = (c, k = 0.62) => mix(c, '#1c0e08', k);

  class Ctx {
    constructor(seed) { this.defs = []; this.r = rng(seed || 7); }
    lin(stops, x1 = 0.5, y1 = 1, x2 = 0.5, y2 = 0) {
      const i = uid('lg');
      this.defs.push(`<linearGradient id="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`);
      return `url(#${i})`;
    }
    rad(stops, cx = 0.5, cy = 0.5, r = 0.5) {
      const i = uid('rg');
      this.defs.push(`<radialGradient id="${i}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`);
      return `url(#${i})`;
    }
    clip(d) { const i = uid('c'); this.defs.push(`<clipPath id="${i}"><path d="${d}"/></clipPath>`); return i; }
  }

  function petal(shape, L, W, r) {
    const j = () => (r ? 1 + (r() - 0.5) * 0.14 : 1);
    switch (shape) {
      case 'round': {
        const a = W * j(), b = W * j(), n = r ? (r() - 0.5) * W * 0.25 : 0;
        return `M0,0 C${f(a * 0.9)},${f(-L * 0.1)} ${f(a * 1.15)},${f(-L * 0.78)} ${f(a * 0.35 + n)},${f(-L * 0.98)} Q${f(n)},${f(-L * 0.9)} ${f(-b * 0.35 + n)},${f(-L * 0.99)} C${f(-b * 1.15)},${f(-L * 0.78)} ${f(-b * 0.9)},${f(-L * 0.1)} 0,0Z`;
      }
      case 'pointed':
        return `M0,0 C${f(W)},${f(-L * 0.28)} ${f(W * 0.62)},${f(-L * 0.78)} 0,${f(-L)} C${f(-W * 0.62)},${f(-L * 0.78)} ${f(-W)},${f(-L * 0.28)} 0,0Z`;
      case 'blade':
        return `M0,0 C${f(W * 0.6)},${f(-L * 0.3)} ${f(W * 1.1)},${f(-L * 0.82)} ${f(W * 0.35)},${f(-L * 0.98)} Q0,${f(-L * 1.02)} ${f(-W * 0.35)},${f(-L * 0.98)} C${f(-W * 1.1)},${f(-L * 0.82)} ${f(-W * 0.6)},${f(-L * 0.3)} 0,0Z`;
      case 'notched': {
        const t = -L;
        return `M0,0 C${f(W * 0.55)},${f(-L * 0.25)} ${f(W * 1.05)},${f(-L * 0.65)} ${f(W * 0.95)},${f(t * 0.93)} L${f(W * 0.62)},${f(t * 0.88)} L${f(W * 0.38)},${f(t * 1.0)} L${f(W * 0.12)},${f(t * 0.9)} L${f(-W * 0.12)},${f(t * 1.0)} L${f(-W * 0.38)},${f(t * 0.89)} L${f(-W * 0.62)},${f(t * 0.98)} L${f(-W * 0.95)},${f(t * 0.9)} C${f(-W * 1.05)},${f(-L * 0.65)} ${f(-W * 0.55)},${f(-L * 0.25)} 0,0Z`;
      }
      case 'ruffle': {
        let d = `M0,0 C${f(W * 0.7)},${f(-L * 0.2)} ${f(W * 1.15)},${f(-L * 0.55)} ${f(W * 1.0)},${f(-L * 0.8)}`;
        const n = 7; let px = W, py = -L * 0.8;
        for (let i = 1; i <= n; i++) {
          const a = Math.PI * (0.12 + 0.76 * (i / n));
          const x = Math.cos(a) * W, y = -L * 0.55 - Math.sin(a) * L * 0.45;
          const mx = (px + x) / 2, my = (py + y) / 2;
          const k = r ? 0.6 + r() * 0.8 : 1;
          d += ` Q${f(mx + Math.cos(a - 0.3) * W * 0.14 * k)},${f(my - Math.sin(a - 0.3) * L * 0.07 * k)} ${f(x)},${f(y)}`;
          px = x; py = y;
        }
        return d + ` C${f(-W * 1.15)},${f(-L * 0.55)} ${f(-W * 0.7)},${f(-L * 0.2)} 0,0Z`;
      }
      case 'lily':
        return `M0,0 C${f(W * 0.9)},${f(-L * 0.25)} ${f(W * 0.9)},${f(-L * 0.6)} ${f(W * 0.15)},${f(-L * 0.97)} Q${f(-W * 0.05)},${f(-L * 1.05)} ${f(-W * 0.2)},${f(-L * 0.93)} C${f(-W * 0.85)},${f(-L * 0.6)} ${f(-W * 0.8)},${f(-L * 0.25)} 0,0Z`;
      case 'cup':
        return `M${f(-W)},0 Q0,${f(-L * 1.9)} ${f(W)},0 Q0,${f(-L * 0.55)} ${f(-W)},0Z`;
    }
  }

  function shape(c, d, o) {
    const R = c.r;
    const { L = 100, W = 40, ink = '#2a1a10', dens = 1, hatch = 'petal', sw = 1 } = o;
    const fill = o.wash ? c.lin([[0, o.wash[0]], [0.55, mix(o.wash[0], o.wash[1], 0.6)], [1, o.wash[1]]]) : 'none';
    let s = `<path d="${d}" fill="${fill}"/>`;
    if (hatch !== 'none') {
      const cid = c.clip(d);
      const hs = Math.max(0.6, L * 0.0075) * sw;
      let h = '';
      if (hatch === 'petal') {
        const n = Math.round(9 * dens + W / 9);
        for (let i = 0; i <= n; i++) {
          const t = (i / n) * 2 - 1;
          const hl = 0.3 + R() * 0.38 + (1 - Math.abs(t)) * 0.12;
          h += `M${f(t * W * 0.12)},${f(-L * 0.02)} Q${f(t * W * 0.85)},${f(-L * hl * 0.55)} ${f(t * W * (0.9 + R() * 0.15))},${f(-L * hl)} `;
        }
        for (let y = 0.07; y < 0.24; y += 0.055) h += `M${f(-W * 1.1)},${f(-L * y)} Q0,${f(-L * (y + 0.07))} ${f(W * 1.1)},${f(-L * y)} `;
        if (R() < 0.6) h += `M${f(-W * 0.5)},${f(-L * 0.9)} Q0,${f(-L * 0.84)} ${f(W * 0.45)},${f(-L * 0.92)} `;
      } else if (hatch === 'leaf') {
        const n = Math.round(12 * dens);
        for (let i = 1; i < n; i++) { const y = -L * (i / n); h += `M0,${f(y)} L${f(W * 1.2)},${f(y - L * 0.09)} `; }
      } else if (hatch === 'cup') {
        for (let i = 0; i < 7; i++) { const k = i / 6; h += `M${f(-W * (0.9 - k * 0.5))},${f(-L * 0.05 - k * L * 0.4)} Q0,${f(-L * (0.35 + k * 0.6))} ${f(W * (0.9 - k * 0.5))},${f(-L * 0.05 - k * L * 0.4)} `; }
      }
      s += `<path clip-path="url(#${cid})" d="${h}" fill="none" stroke="${ink}" stroke-width="${f(hs)}" stroke-opacity="${o.hop || 0.5}" stroke-linecap="round"/>`;
    }
    s += `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${f(Math.max(1.1, L * 0.013) * sw)}" stroke-linejoin="round" stroke-opacity="${o.oop || 0.9}"/>`;
    return o.tr ? `<g transform="${o.tr}">${s}</g>` : s;
  }

  function rose(c, o) {
    const { r = 100, col } = o; const R = c.r; const ink = col.ink || inkOf(col.dark);
    let s = ''; const base = R() * 360;
    [{ n: 5, L: 1.0, W: 0.4, off: 0 }, { n: 5, L: 0.84, W: 0.36, off: 36 }, { n: 4, L: 0.66, W: 0.34, off: 15 }].forEach((rg, k) => {
      for (let i = 0; i < rg.n; i++) {
        const a = base + rg.off + (360 / rg.n) * i + (R() - 0.5) * 18;
        s += shape(c, petal('round', r * rg.L, r * rg.W, R), { wash: [col.dark, k ? col.mid : col.light], ink, L: r * rg.L, W: r * rg.W, tr: `rotate(${f(a)})`, dens: 0.9 });
      }
    });
    for (let i = 0; i < 10; i++) {
      const t = i / 10; const d = r * (0.4 - t * 0.34), w = r * (0.36 - t * 0.24), h = r * (0.17 - t * 0.09);
      s += shape(c, petal('cup', h, w), { wash: [col.mid, col.light], ink, L: h * 2, W: w, hatch: 'cup', tr: `rotate(${f(base + i * 137.5)}) translate(0,${f(-d)})`, hop: 0.55 });
    }
    s += `<path d="M${f(-r * 0.05)},0 a${f(r * 0.05)},${f(r * 0.05)} 0 1,1 ${f(r * 0.1)},0 a${f(r * 0.09)},${f(r * 0.09)} 0 1,1 ${f(-r * 0.17)},${f(r * 0.02)}" fill="none" stroke="${ink}" stroke-width="${f(r * 0.015)}"/>`;
    return s;
  }

  function peony(c, o) {
    const { r = 100, col } = o; const R = c.r; const ink = col.ink || inkOf(col.dark);
    let s = ''; const base = R() * 360;
    [[7, 1.0, 0.46], [7, 0.85, 0.42], [6, 0.68, 0.4], [6, 0.5, 0.36]].forEach(([n, L, W], k) => {
      for (let i = 0; i < n; i++) {
        const a = base + k * 23 + (360 / n) * i + (R() - 0.5) * 20;
        s += shape(c, petal('ruffle', r * L, r * W, R), { wash: [col.dark, k > 1 ? col.mid : col.light], ink, L: r * L, W: r * W, tr: `rotate(${f(a)})`, dens: 0.8 });
      }
    });
    for (let i = 0; i < 26; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * r * 0.17; s += `<path d="M0,0 L${f(Math.cos(a) * d)},${f(Math.sin(a) * d)}" stroke="${ink}" stroke-width="${f(r * 0.008)}"/><circle cx="${f(Math.cos(a) * d)}" cy="${f(Math.sin(a) * d)}" r="${f(r * 0.022)}" fill="${col.center || '#e0b64a'}" stroke="${ink}" stroke-width="${f(r * 0.006)}"/>`; }
    return s;
  }

  function dahlia(c, o) {
    const { r = 100, col, rings = 6, shape: shp = 'blade', narrow = 0.2 } = o; const R = c.r; const ink = col.ink || inkOf(col.dark);
    let s = ''; const base = R() * 360;
    for (let j = 0; j < rings; j++) {
      const t = j / rings, n = Math.round(15 - t * 4), L = r * (1 - t * 0.78), W = L * (narrow + t * 0.08);
      for (let i = 0; i < n; i++) {
        const a = base + (360 / n) * i + j * (180 / n) + (R() - 0.5) * 8; const LL = L * (0.92 + R() * 0.14);
        s += shape(c, petal(shp, LL, W, R), { wash: [col.dark, mix(col.light, col.mid, t)], ink, L: LL, W, tr: `rotate(${f(a)})`, dens: 0.45, hop: 0.45 });
      }
    }
    if (col.center) {
      s += `<circle r="${f(r * 0.13)}" fill="${col.center}" stroke="${ink}" stroke-width="${f(r * 0.012)}"/>`;
      for (let i = 0; i < 30; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * r * 0.12; s += `<circle cx="${f(Math.cos(a) * d)}" cy="${f(Math.sin(a) * d)}" r="${f(r * 0.012)}" fill="${ink}" opacity="0.75"/>`; }
    }
    return s;
  }

  function cosmos(c, o) {
    const { r = 100, col, n = 8 } = o; const R = c.r; const ink = col.ink || inkOf(col.dark);
    let s = ''; const base = R() * 360;
    for (let i = 0; i < n; i++) {
      const a = base + (360 / n) * i + (R() - 0.5) * 10, L = r * (0.95 + R() * 0.1), W = r * 0.42;
      s += shape(c, petal('notched', L, W), { wash: [col.dark, col.light], ink, L, W, tr: `rotate(${f(a)})`, dens: 0.8 });
    }
    s += `<circle r="${f(r * 0.2)}" fill="${col.center || '#d9b23a'}" stroke="${ink}" stroke-width="${f(r * 0.014)}"/>`;
    for (let i = 0; i < 36; i++) { const a = R() * 6.283, d = r * (0.03 + R() * 0.16); s += `<circle cx="${f(Math.cos(a) * d)}" cy="${f(Math.sin(a) * d)}" r="${f(r * 0.014)}" fill="${ink}" opacity=".7"/>`; }
    return s;
  }

  function anthurium(c, o) {
    const { r = 100, col } = o; const R = c.r; const ink = col.ink || inkOf(col.dark);
    const W = r * 0.62, H = r;
    const d = `M0,${f(-H * 0.18)} C${f(W * 0.5)},${f(-H * 0.75)} ${f(W * 1.15)},${f(-H * 0.45)} ${f(W * 1.0)},${f(H * 0.1)} C${f(W * 0.9)},${f(H * 0.6)} ${f(W * 0.45)},${f(H * 0.95)} ${f(W * 0.12)},${f(H * 1.5)} C${f(-W * 0.3)},${f(H * 0.95)} ${f(-W * 0.88)},${f(H * 0.55)} ${f(-W * 1.0)},${f(H * 0.1)} C${f(-W * 1.15)},${f(-H * 0.45)} ${f(-W * 0.5)},${f(-H * 0.75)} 0,${f(-H * 0.18)}Z`;
    const cid = c.clip(d);
    let s = `<path d="${d}" fill="${c.rad([[0, col.light], [0.55, col.mid], [1, col.dark]], 0.35, 0.3, 0.9)}"/>`;
    let h = '';
    for (const k of [-0.8, -0.55, -0.3, 0.3, 0.55, 0.8]) h += `M0,${f(-H * 0.05)} C${f(W * k * 1.1)},${f(-H * 0.25)} ${f(W * k * 1.15)},${f(H * 0.45)} ${f(W * k * 0.1 + W * 0.1)},${f(H * 1.4)} `;
    let sh = '';
    for (let i = 0; i < 22; i++) { const y = -H * 0.3 + i * H * 0.08; sh += `M${f(W * 0.35)},${f(y)} L${f(W * 1.2)},${f(y - H * 0.12)} `; }
    s += `<g clip-path="url(#${cid})"><path d="${h}" fill="none" stroke="${ink}" stroke-width="${f(r * 0.012)}" opacity=".55"/><path d="${sh}" fill="none" stroke="${ink}" stroke-width="${f(r * 0.008)}" opacity=".35"/></g>`;
    s += `<path d="M${f(-W * 0.55)},${f(-H * 0.15)} C${f(-W * 0.75)},${f(H * 0.1)} ${f(-W * 0.55)},${f(H * 0.4)} ${f(-W * 0.3)},${f(H * 0.55)}" fill="none" stroke="#fff" stroke-width="${f(r * 0.04)}" stroke-linecap="round" opacity=".3"/>`;
    s += `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${f(r * 0.016)}"/>`;
    const sp = col.spadix || '#efe0a6';
    s += `<g transform="translate(0,${f(-H * 0.05)}) rotate(${f(-25 + R() * 12)})"><path d="M${f(-r * 0.06)},0 C${f(-r * 0.09)},${f(-r * 0.4)} ${f(-r * 0.02)},${f(-r * 0.7)} ${f(r * 0.06)},${f(-r * 0.82)} C${f(r * 0.06)},${f(-r * 0.6)} ${f(r * 0.06)},${f(-r * 0.3)} ${f(r * 0.06)},0Z" fill="${sp}" stroke="${ink}" stroke-width="${f(r * 0.012)}"/>`;
    for (let i = 0; i < 9; i++) s += `<path d="M${f(-r * 0.05)},${f(-r * (0.06 + i * 0.08))} q${f(r * 0.05)},${f(-r * 0.03)} ${f(r * 0.1)},${f(-r * 0.02)}" fill="none" stroke="${ink}" stroke-width="${f(r * 0.007)}" opacity=".6"/>`;
    return s + `</g>`;
  }

  function orchid(c, o) {
    const { r = 100, col } = o; const ink = col.ink || inkOf(col.dark, 0.35);
    let s = '';
    for (const [a, L, W] of [[0, 0.95, 0.27], [128, 0.9, 0.25], [-128, 0.9, 0.25]]) s += shape(c, petal('pointed', r * L, r * W), { wash: [col.mid, col.light], ink, L: r * L, W: r * W, tr: `rotate(${a})`, dens: 0.6, hop: 0.4 });
    for (const a of [66, -66]) s += shape(c, petal('round', r * 0.92, r * 0.38), { wash: [col.mid, col.light], ink, L: r * 0.92, W: r * 0.38, tr: `rotate(${a})`, dens: 1.1, hop: 0.4 });
    s += `<path d="M${f(-r * 0.16)},${f(r * 0.02)} C${f(-r * 0.25)},${f(r * 0.25)} ${f(-r * 0.08)},${f(r * 0.42)} 0,${f(r * 0.46)} C${f(r * 0.08)},${f(r * 0.42)} ${f(r * 0.25)},${f(r * 0.25)} ${f(r * 0.16)},${f(r * 0.02)} Q0,${f(-r * 0.08)} ${f(-r * 0.16)},${f(r * 0.02)}Z" fill="${col.lip}" stroke="${ink}" stroke-width="${f(r * 0.014)}"/>`;
    s += `<path d="M${f(-r * 0.08)},${f(r * 0.12)} Q0,${f(r * 0.2)} ${f(r * 0.08)},${f(r * 0.12)} M${f(-r * 0.06)},${f(r * 0.22)} Q0,${f(r * 0.3)} ${f(r * 0.06)},${f(r * 0.22)}" fill="none" stroke="${ink}" stroke-width="${f(r * 0.008)}"/>`;
    s += `<path d="M${f(-r * 0.1)},${f(-r * 0.02)} Q0,${f(-r * 0.2)} ${f(r * 0.1)},${f(-r * 0.02)} Q0,${f(r * 0.06)} ${f(-r * 0.1)},${f(-r * 0.02)}Z" fill="#efcf5a" stroke="${ink}" stroke-width="${f(r * 0.01)}"/>`;
    return s;
  }

  function hibiscus(c, o) {
    const { r = 100, col } = o; const R = c.r; const ink = col.ink || inkOf(col.dark);
    let s = ''; const base = R() * 360;
    for (let i = 0; i < 5; i++) s += shape(c, petal('ruffle', r, r * 0.52, R), { wash: [col.dark, col.light], ink, L: r, W: r * 0.52, tr: `rotate(${f(base + i * 72 + (R() - 0.5) * 10)})`, dens: 1.2 });
    s += `<g transform="rotate(${f(base + 30)})"><path d="M0,0 L0,${f(-r * 0.85)}" stroke="${ink}" stroke-width="${f(r * 0.04)}" stroke-linecap="round"/><path d="M0,0 L0,${f(-r * 0.85)}" stroke="${col.mid}" stroke-width="${f(r * 0.022)}" stroke-linecap="round"/>`;
    for (let i = 0; i < 12; i++) s += `<circle cx="${f((R() - 0.5) * r * 0.16)}" cy="${f(-r * (0.55 + R() * 0.28))}" r="${f(r * 0.022)}" fill="#efcf5a" stroke="${ink}" stroke-width="${f(r * 0.006)}"/>`;
    return s + `</g>`;
  }

  function lily(c, o) {
    const { r = 100, col } = o; const R = c.r; const ink = col.ink || inkOf(col.dark);
    let s = ''; const base = R() * 360;
    for (let i = 0; i < 6; i++) {
      const a = base + i * 60 + (R() - 0.5) * 12, L = r * (i % 2 ? 0.92 : 1);
      s += shape(c, petal('lily', L, r * 0.24, R), { wash: [col.light, col.dark], ink, L, W: r * 0.24, tr: `rotate(${f(a)})`, dens: 0.6 });
      s += `<g transform="rotate(${f(a)})">`; for (let k = 0; k < 7; k++) s += `<circle cx="${f((R() - 0.5) * r * 0.14)}" cy="${f(-L * (0.15 + R() * 0.4))}" r="${f(r * 0.013)}" fill="${ink}" opacity=".8"/>`; s += `</g>`;
    }
    for (let i = 0; i < 6; i++) s += `<g transform="rotate(${f(base + i * 60 + 30)})"><path d="M0,0 Q${f(r * 0.05)},${f(-r * 0.3)} 0,${f(-r * 0.55)}" stroke="${ink}" stroke-width="${f(r * 0.01)}" fill="none"/><ellipse cy="${f(-r * 0.57)}" rx="${f(r * 0.025)}" ry="${f(r * 0.06)}" fill="#8b3a1a" stroke="${ink}" stroke-width="${f(r * 0.006)}"/></g>`;
    return s;
  }

  function blossom(c, o) {
    const { r = 20, col } = o; const R = c.r; const ink = col.ink || inkOf(col.mid);
    let s = ''; const base = R() * 72;
    for (let i = 0; i < 5; i++) s += shape(c, petal('round', r, r * 0.42), { wash: [col.mid, col.light], ink, L: r, W: r * 0.42, hatch: 'none', tr: `rotate(${f(base + i * 72)})`, sw: 0.8 });
    return s + `<circle r="${f(r * 0.2)}" fill="${col.center || col.mid}" stroke="${ink}" stroke-width="${f(Math.max(0.8, r * 0.04))}"/>`;
  }

  function star(c, o) {
    const { r = 40, col } = o; const R = c.r; const ink = col.ink || inkOf(col.dark);
    let s = ''; const base = R() * 60;
    for (let i = 0; i < 6; i++) s += shape(c, petal('pointed', r, r * 0.22), { wash: [col.dark, col.light], ink, L: r, W: r * 0.22, tr: `rotate(${f(base + i * 60)})`, dens: 0.4 });
    return s + `<circle r="${f(r * 0.14)}" fill="${col.dark}" stroke="${ink}"/>`;
  }

  function berry(c, o) {
    const { r = 40, col } = o; const R = c.r; const ink = col.ink || inkOf(col.dark);
    let s = '';
    for (let i = 0; i < 9; i++) {
      const a = (R() - 0.5) * 2.2 - Math.PI / 2, d = r * (0.4 + R() * 0.7);
      const x = Math.cos(a) * d, y = Math.sin(a) * d, rr = r * (0.13 + R() * 0.08);
      s += `<path d="M0,0 Q${f(x * 0.3)},${f(y * 0.7)} ${f(x)},${f(y)}" stroke="${ink}" stroke-width="${f(r * 0.025)}" fill="none"/>`;
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="${c.rad([[0, col.light], [1, col.dark]], 0.35, 0.35, 0.7)}" stroke="${ink}" stroke-width="${f(r * 0.022)}"/><path d="M${f(x - rr * 0.3)},${f(y - rr * 0.45)} q${f(rr * 0.25)},${f(-rr * 0.1)} ${f(rr * 0.45)},0" stroke="#fff" stroke-width="${f(rr * 0.2)}" opacity=".5" fill="none"/>`;
    }
    return s;
  }
  function ball(c, o) { return berry(c, o); }

  function bud(c, o) {
    const { r = 40, col } = o; const ink = col.ink || inkOf(col.dark);
    const d = `M0,0 C${f(r * 0.5)},${f(-r * 0.3)} ${f(r * 0.35)},${f(-r * 0.85)} 0,${f(-r)} C${f(-r * 0.35)},${f(-r * 0.85)} ${f(-r * 0.5)},${f(-r * 0.3)} 0,0Z`;
    const lf = o.leaf || '#7d8f52';
    return shape(c, d, { wash: [col.dark, col.light], ink, L: r, W: r * 0.4, dens: 0.6 }) +
      shape(c, petal('pointed', r * 0.55, r * 0.16), { wash: [lf, lf], ink: inkOf(lf), L: r * 0.55, W: r * 0.16, hatch: 'none', tr: 'rotate(28)' }) +
      shape(c, petal('pointed', r * 0.55, r * 0.16), { wash: [lf, lf], ink: inkOf(lf), L: r * 0.55, W: r * 0.16, hatch: 'none', tr: 'rotate(-28)' }) +
      `<path d="M0,0 L0,${f(r * 0.5)}" stroke="${inkOf(lf)}" stroke-width="${f(r * 0.05)}"/>`;
  }

  function leaf(c, o) {
    const { L = 160, W = 40, col, bend = 0 } = o; const ink = col.ink || inkOf(col.dark, 0.55);
    const b = bend * L;
    const d = `M0,0 C${f(W * 1.1)},${f(-L * 0.25)} ${f(W * 0.85 + b * 0.6)},${f(-L * 0.75)} ${f(b)},${f(-L)} C${f(-W * 0.85 + b * 0.6)},${f(-L * 0.75)} ${f(-W * 1.1)},${f(-L * 0.25)} 0,0Z`;
    let s = shape(c, d, { wash: [col.dark, col.light], ink, L, W, hatch: 'leaf', dens: 1.1, hop: 0.4 });
    let v = `M0,${f(L * 0.06)} Q${f(b * 0.4)},${f(-L * 0.55)} ${f(b)},${f(-L)} `;
    for (let i = 1; i < 7; i++) { const t = i / 7, y = -L * t, x = b * t * t * 0.9, w = W * Math.sin(Math.PI * t) * 0.85; v += `M${f(x)},${f(y)} q${f(w * 0.6)},${f(-L * 0.06)} ${f(w)},${f(-L * 0.12)} M${f(x)},${f(y)} q${f(-w * 0.6)},${f(-L * 0.06)} ${f(-w)},${f(-L * 0.12)} `; }
    const cid = c.clip(d);
    return s + `<path clip-path="url(#${cid})" d="${v}" fill="none" stroke="${ink}" stroke-width="${f(Math.max(0.8, L * 0.007))}" opacity=".75"/>`;
  }

  function bigLeaf(c, o) {
    const { L = 260, W = 140, col } = o; const ink = col.ink || inkOf(col.dark, 0.55);
    const d = `M0,0 C${f(-W * 0.2)},${f(L * 0.15)} ${f(-W * 0.9)},${f(L * 0.05)} ${f(-W * 1.0)},${f(-L * 0.25)} C${f(-W * 1.0)},${f(-L * 0.55)} ${f(-W * 0.45)},${f(-L * 0.85)} 0,${f(-L)} C${f(W * 0.45)},${f(-L * 0.85)} ${f(W * 1.0)},${f(-L * 0.55)} ${f(W * 1.0)},${f(-L * 0.25)} C${f(W * 0.9)},${f(L * 0.05)} ${f(W * 0.2)},${f(L * 0.15)} 0,0Z`;
    let s = shape(c, d, { wash: [col.dark, col.light], ink, L, W, hatch: 'leaf', dens: 1.6, hop: 0.35 });
    let v = `M0,0 L0,${f(-L * 0.97)} `;
    for (let i = 1; i <= 5; i++) { const y = -L * (0.12 + i * 0.14), w = W * (1 - Math.abs(i - 2.2) * 0.18); v += `M0,${f(y + L * 0.1)} Q${f(w * 0.5)},${f(y)} ${f(w * 0.85)},${f(y - L * 0.08)} M0,${f(y + L * 0.1)} Q${f(-w * 0.5)},${f(y)} ${f(-w * 0.85)},${f(y - L * 0.08)} `; }
    const cid = c.clip(d);
    return s + `<path clip-path="url(#${cid})" d="${v}" fill="none" stroke="${ink}" stroke-width="${f(L * 0.007)}" opacity=".75"/>`;
  }

  function fern(c, o) {
    const { L = 220, col, n = 14, bend = 0.2 } = o; const ink = col.ink || inkOf(col.dark, 0.5);
    let s = `<path d="M0,0 Q${f(L * bend)},${f(-L * 0.5)} ${f(L * bend * 0.6)},${f(-L)}" stroke="${ink}" stroke-width="${f(L * 0.01)}" fill="none"/>`;
    for (let i = 1; i < n; i++) {
      const t = i / n, x = 2 * (1 - t) * t * L * bend + t * t * L * bend * 0.6, y = -L * t, ll = L * 0.2 * (1 - t * 0.7);
      for (const sd of [1, -1]) s += shape(c, petal('pointed', ll, ll * 0.24), { wash: [col.dark, col.light], ink, L: ll, W: ll * 0.24, hatch: 'none', tr: `translate(${f(x)},${f(y)}) rotate(${f(sd * (55 + t * 10))})`, sw: 0.7 });
    }
    return s;
  }

  function sprig(c, o) {
    const { L = 200, col, n = 8, bend = 0.15 } = o; const R = c.r; const ink = col.ink || inkOf(col.dark, 0.5);
    let s = `<path d="M0,0 Q${f(L * bend)},${f(-L * 0.5)} ${f(L * bend * 0.4)},${f(-L)}" stroke="${ink}" stroke-width="${f(L * 0.01)}" fill="none"/>`;
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 0.5), x = 2 * (1 - t) * t * L * bend + t * t * L * bend * 0.4, y = -L * t, rr = L * 0.075 * (1 - t * 0.4), sd = i % 2 ? 1 : -1;
      s += `<ellipse cx="${f(x + sd * rr * 0.9)}" cy="${f(y)}" rx="${f(rr)}" ry="${f(rr * 0.8)}" fill="${c.rad([[0, col.light], [1, col.mid]])}" stroke="${ink}" stroke-width="${f(Math.max(0.8, rr * 0.07))}" transform="rotate(${f((R() - 0.5) * 30)},${f(x)},${f(y)})"/>`;
    }
    return s;
  }

  function amaranth(c, o) {
    const { L = 260, col, sway = 0.15, w = 14 } = o; const R = c.r; const ink = col.ink || inkOf(col.dark, 0.5);
    let s = ''; const n = Math.round(L / (w * 0.5));
    for (let i = 0; i < n; i++) {
      const t = i / n, x = Math.sin(t * Math.PI * 0.9) * L * sway, y = L * t, rr = w * (1 - t * 0.6) * (0.7 + R() * 0.5);
      s += `<ellipse cx="${f(x + (R() - 0.5) * w * 0.6)}" cy="${f(y)}" rx="${f(rr)}" ry="${f(rr * 0.7)}" fill="${R() < 0.5 ? col.mid : col.light}" stroke="${ink}" stroke-width="${f(Math.max(0.6, rr * 0.12))}"/>`;
    }
    return s;
  }

  function goldLeafLine(c, o) {
    const { L = 160, W = 45, stroke = '#c9a14a', sw = 2.2, bend = 0.1 } = o; const b = bend * L;
    let s = `<path d="M0,0 C${f(W * 1.1)},${f(-L * 0.25)} ${f(W * 0.85 + b * 0.6)},${f(-L * 0.75)} ${f(b)},${f(-L)} C${f(-W * 0.85 + b * 0.6)},${f(-L * 0.75)} ${f(-W * 1.1)},${f(-L * 0.25)} 0,0Z" fill="none" stroke="${stroke}" stroke-width="${sw}"/>`;
    s += `<path d="M0,${f(L * 0.08)} Q${f(b * 0.4)},${f(-L * 0.55)} ${f(b)},${f(-L)}" stroke="${stroke}" stroke-width="${sw * 0.8}" fill="none"/>`;
    for (let i = 1; i < 6; i++) { const t = i / 6, y = -L * t, x = b * t * t * 0.9, w = W * Math.sin(Math.PI * t) * 0.8; s += `<path d="M${f(x)},${f(y)} q${f(w * 0.6)},${f(-L * 0.06)} ${f(w)},${f(-L * 0.13)} M${f(x)},${f(y)} q${f(-w * 0.6)},${f(-L * 0.06)} ${f(-w)},${f(-L * 0.13)}" stroke="${stroke}" stroke-width="${sw * 0.6}" fill="none"/>`; }
    return s;
  }
  function goldFrond(c, o) {
    const { L = 260, stroke = '#c9a14a', sw = 2, n = 14, bend = 0.25 } = o;
    let s = `<path d="M0,0 Q${f(L * bend)},${f(-L * 0.5)} ${f(L * bend * 0.5)},${f(-L)}" stroke="${stroke}" stroke-width="${sw}" fill="none"/>`;
    for (let i = 1; i < n; i++) { const t = i / n, x = 2 * (1 - t) * t * L * bend + t * t * L * bend * 0.5, y = -L * t, ll = L * 0.3 * (1 - t * 0.7); for (const sd of [1, -1]) s += `<path d="M${f(x)},${f(y)} q${f(sd * ll * 0.5)},${f(-ll * 0.15)} ${f(sd * ll)},${f(-ll * 0.55)} q${f(-sd * ll * 0.55)},${f(ll * 0.1)} ${f(-sd * ll)},${f(ll * 0.55)}" stroke="${stroke}" stroke-width="${sw * 0.7}" fill="none"/>`; }
    return s;
  }

  const GEN = { rose, peony, dahlia, cosmos, anthurium, orchid, hibiscus, lily, blossom, star, ball, berry, bud, leaf, bigLeaf, fern, sprig, amaranth, goldLeafLine, goldFrond };

  function render(items, opts = {}) {
    const c = new Ctx(opts.seed || 11);
    let body = '';
    for (const it of items) {
      const g = GEN[it.t]; if (!g) throw new Error('unknown ' + it.t);
      const op = it.op != null ? ` opacity="${it.op}"` : '';
      const flt = it.sh ? ` filter="url(#fds)"` : '';
      body += `<g${flt} transform="translate(${f(it.x)},${f(it.y)}) rotate(${f(it.rot || 0)}) scale(${it.sx != null ? it.sx : (it.s || 1)},${it.sy != null ? it.sy : (it.s || 1)})"${op}>${g(c, it)}</g>`;
    }
    return { defs: c.defs.join('') + `<filter id="fds" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="1" dy="3" stdDeviation="3.5" flood-color="#1b0d05" flood-opacity="0.3"/></filter>`, body };
  }

  function watercolorFilter(idName, strength = 1, seed = 3) {
    return `<filter id="${idName}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="${seed}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="${3.2 * strength}" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${seed + 5}" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0.2 0 0 0 0.82  0.2 0 0 0 0.82  0.2 0 0 0 0.82  0 0 0 0 1" result="gg"/>
      <feBlend in="d" in2="gg" mode="multiply" result="m1"/>
      <feComposite in="m1" in2="d" operator="in"/>
    </filter>`;
  }

  G.Flora = { render, watercolorFilter, rng, mix, petal };
})(typeof window !== 'undefined' ? window : globalThis);

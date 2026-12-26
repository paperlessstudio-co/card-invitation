/* Paperless Studio — procedural artwork library.
   Every function returns an SVG fragment string drawn around (0,0).
   All artwork is original and generated from code. */
(function () {
  let UID = 0;
  const uid = (p) => `${p}${++UID}`;

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const f = (n) => (Math.round(n * 100) / 100).toString();

  /* ---------- colour helpers ---------- */
  function hex2rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); }
  function rgb2hex(r) { return '#' + r.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  function mix(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A.map((v, i) => v + (B[i] - v) * t)); }
  const shade = (c, t) => mix(c, '#000000', t);
  const tint = (c, t) => mix(c, '#ffffff', t);

  /* ---------- shared defs (filters) ---------- */
  function defs(extra = '') {
    return `<defs>
<filter id="paint" x="-20%" y="-20%" width="140%" height="140%">
  <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="7" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="g"/>
  <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 0.55" result="ga"/>
  <feComposite in="ga" in2="d" operator="in" result="gm"/>
  <feBlend in="d" in2="gm" mode="multiply"/>
</filter>
<filter id="gouache" x="-20%" y="-20%" width="140%" height="140%">
  <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" seed="11" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.3" numOctaves="3" seed="5" result="g"/>
  <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.6 0.72" result="ga"/>
  <feComposite in="ga" in2="d" operator="in" result="gm"/>
  <feBlend in="gm" in2="d" mode="screen"/>
</filter>
<filter id="softshadow" x="-30%" y="-30%" width="160%" height="160%">
  <feGaussianBlur in="SourceAlpha" stdDeviation="6"/><feOffset dx="3" dy="8" result="b"/>
  <feComponentTransfer><feFuncA type="linear" slope="0.35"/></feComponentTransfer>
  <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
<filter id="liftshadow" x="-30%" y="-30%" width="160%" height="160%">
  <feGaussianBlur in="SourceAlpha" stdDeviation="14"/><feOffset dx="6" dy="18" result="b"/>
  <feComponentTransfer><feFuncA type="linear" slope="0.28"/></feComponentTransfer>
  <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
<filter id="emboss" x="-5%" y="-5%" width="110%" height="110%">
  <feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="b"/>
  <feSpecularLighting in="b" surfaceScale="3" specularConstant="0.9" specularExponent="18" lighting-color="#ffffff" result="s">
    <feDistantLight azimuth="235" elevation="38"/></feSpecularLighting>
  <feComposite in="s" in2="SourceAlpha" operator="in" result="sp"/>
  <feOffset in="b" dx="2" dy="3" result="o"/>
  <feComponentTransfer in="o" result="sh"><feFuncA type="linear" slope="0.22"/></feComponentTransfer>
  <feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/><feMergeNode in="sp"/></feMerge>
</filter>
<filter id="glitter" x="-10%" y="-10%" width="120%" height="120%">
  <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="21" result="n"/>
  <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 0.93  0 0 0 0 0.7  3 0 0 0 -1.6" result="sp"/>
  <feComposite in="sp" in2="SourceAlpha" operator="in" result="spk"/>
  <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="spk"/></feMerge>
</filter>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
  <feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
${extra}
</defs>`;
  }

  /* ---------- petals & flowers ---------- */
  // Petal pointing up (towards -y), base at origin. tip: 0 pointed … 1 round
  function petalPath(L, W, tip = 0.4, ruffle = 0, r) {
    const tx = W * (0.25 + tip * 0.55);
    if (!ruffle) {
      return `M0 0 C${f(W * 0.95)} ${f(-L * 0.12)} ${f(W * 1.05)} ${f(-L * 0.62)} ${f(tx)} ${f(-L * 0.9)} Q0 ${f(-L * (1.0 + tip * 0.08))} ${f(-tx)} ${f(-L * 0.9)} C${f(-W * 1.05)} ${f(-L * 0.62)} ${f(-W * 0.95)} ${f(-L * 0.12)} 0 0Z`;
    }
    // ruffled top edge
    let d = `M0 0 C${f(W * 0.95)} ${f(-L * 0.12)} ${f(W * 1.08)} ${f(-L * 0.6)} ${f(tx)} ${f(-L * 0.88)}`;
    const n = 4 + ruffle;
    for (let i = 0; i < n; i++) {
      const x0 = tx - (2 * tx) * (i / n), x1 = tx - (2 * tx) * ((i + 1) / n);
      const xm = (x0 + x1) / 2;
      const arch = 1 - Math.pow(xm / (tx + 0.001), 2);
      const y1 = -L * (0.88 + 0.1 * (1 - Math.pow(x1 / (tx + 0.001), 2)));
      const ym = -L * (0.9 + 0.12 * arch) - (r ? (r() * 0.04 * L) : 0.02 * L);
      d += ` Q${f(xm)} ${f(ym)} ${f(x1)} ${f(y1)}`;
    }
    d += ` C${f(-W * 1.08)} ${f(-L * 0.6)} ${f(-W * 0.95)} ${f(-L * 0.12)} 0 0Z`;
    return d;
  }

  function linGrad(id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = -1, units = 'userSpaceOnUse') {
    return `<linearGradient id="${id}" gradientUnits="${units}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}">${stops.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}" stop-opacity="${s[2] == null ? 1 : s[2]}"/>`).join('')}</linearGradient>`;
  }
  function radGrad(id, stops, cx = 0, cy = 0, r = 1, units = 'userSpaceOnUse', fx, fy) {
    return `<radialGradient id="${id}" gradientUnits="${units}" cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" ${fx != null ? `fx="${f(fx)}" fy="${f(fy)}"` : ''}>${stops.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}" stop-opacity="${s[2] == null ? 1 : s[2]}"/>`).join('')}</radialGradient>`;
  }

  /* Generic layered flower.
     o = { r, rings:[{n, L(0..1 of r), W(rel to L), tip, ruffle, c1(base), c2(tip), off(rot offset deg), cup}], center:{r,c1,c2,type}, seed, tilt(0..1 squash), rot, stroke }
  */
  function flower(o) {
    const r = rng(o.seed || 1);
    const R = o.r;
    let g = '', d = '';
    const rings = o.rings;
    rings.forEach((ring, ri) => {
      const L = ring.L * R, W = ring.W * L;
      const gid = uid('pg');
      d += linGrad(gid, [[0, ring.c1], [ring.mid || 0.55, ring.cm || mix(ring.c1, ring.c2, 0.6)], [1, ring.c2]], 0, 0, 0, -L);
      const n = ring.n;
      for (let i = 0; i < n; i++) {
        const a = (360 / n) * i + (ring.off || 0) + (r() - 0.5) * (ring.jit == null ? 10 : ring.jit);
        const s = 1 + (r() - 0.5) * 0.18;
        const p = petalPath(L * s, W * (1 + (r() - 0.5) * 0.2), ring.tip, ring.ruffle || 0, r);
        const stroke = ring.edge || shade(ring.c1, 0.25);
        g += `<g transform="rotate(${f(a)})"><path d="${p}" fill="url(#${gid})" stroke="${stroke}" stroke-opacity="${ring.so == null ? 0.35 : ring.so}" stroke-width="${f(Math.max(0.6, R * 0.006))}"/>`;
        if (ring.veins) {
          for (let v = -1; v <= 1; v++) {
            g += `<path d="M0 ${f(-L * 0.08)} Q${f(v * W * 0.3)} ${f(-L * 0.5)} ${f(v * W * 0.45)} ${f(-L * 0.85)}" fill="none" stroke="${ring.veins}" stroke-opacity="0.28" stroke-width="${f(R * 0.005)}"/>`;
          }
        }
        if (ring.hi) g += `<path d="${p}" fill="none" stroke="${ring.hi}" stroke-opacity="0.5" stroke-width="${f(R * 0.01)}" stroke-dasharray="${f(L * 0.9)} ${f(L * 4)}" stroke-dashoffset="${f(-L * 0.9)}"/>`;
        g += `</g>`;
      }
      if (ring.shadeIn) {
        const sid = uid('sh');
        d += radGrad(sid, [[0, '#000', 0.45], [0.6, '#000', 0.12], [1, '#000', 0]], 0, 0, L * 0.9);
        g += `<circle r="${f(L * 0.9)}" fill="url(#${sid})"/>`;
      }
    });
    if (o.center) {
      const c = o.center, cr = c.r * R;
      const cid = uid('cg');
      d += radGrad(cid, [[0, c.c2], [1, c.c1]], -cr * 0.25, -cr * 0.3, cr * 1.2);
      if (c.type === 'stamens') {
        const n = c.n || 26;
        for (let i = 0; i < n; i++) {
          const a = r() * Math.PI * 2, len = cr * (1.2 + r() * 1.3);
          const x = Math.cos(a) * len, y = Math.sin(a) * len;
          g += `<path d="M0 0 Q${f(x * 0.5 + (r() - .5) * cr * .4)} ${f(y * 0.5)} ${f(x)} ${f(y)}" stroke="${c.filament || c.c1}" stroke-width="${f(R * 0.008)}" fill="none"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(R * 0.022)}" fill="${c.anther || c.c2}"/>`;
        }
        g += `<circle r="${f(cr * 0.6)}" fill="url(#${cid})"/>`;
      } else if (c.type === 'dots') {
        g += `<circle r="${f(cr)}" fill="url(#${cid})"/>`;
        const n = c.n || 40;
        for (let i = 0; i < n; i++) {
          const a = i * 2.39996, rr = cr * Math.sqrt(i / n) * 0.95;
          g += `<circle cx="${f(Math.cos(a) * rr)}" cy="${f(Math.sin(a) * rr)}" r="${f(cr * 0.09)}" fill="${c.dot || shade(c.c1, 0.3)}" opacity="0.8"/>`;
        }
      } else if (c.type === 'spiral') {
        g += `<circle r="${f(cr)}" fill="url(#${cid})"/>`;
        let p = 'M0 0';
        for (let t = 0; t < 14; t += 0.35) { const rr = cr * t / 14; p += ` L${f(Math.cos(t) * rr)} ${f(Math.sin(t) * rr)}`; }
        g += `<path d="${p}" fill="none" stroke="${shade(c.c1, 0.35)}" stroke-width="${f(R * 0.012)}" stroke-linecap="round" opacity="0.7"/>`;
      } else {
        g += `<circle r="${f(cr)}" fill="url(#${cid})"/>`;
      }
    }
    const tilt = o.tilt == null ? 1 : o.tilt;
    return `<defs>${d}</defs><g transform="rotate(${f(o.rot || 0)}) scale(1 ${f(tilt)})" ${o.filter ? `filter="url(#${o.filter})"` : ''}>${g}</g>`;
  }

  /* ---------- presets ---------- */
  const P = {
    dahlia(R, c, seed, tilt = 0.85, rot = 0) {
      const dark = c[0], light = c[1];
      return flower({ r: R, seed, tilt, rot, rings: [
        { n: 16, L: 1, W: 0.26, tip: 0.15, c1: shade(dark, 0.15), c2: light, off: 0, veins: shade(dark, 0.4) },
        { n: 14, L: 0.82, W: 0.28, tip: 0.2, c1: shade(dark, 0.3), c2: mix(light, dark, 0.35), off: 12 },
        { n: 12, L: 0.62, W: 0.32, tip: 0.3, c1: shade(dark, 0.45), c2: mix(light, dark, 0.55), off: 6 },
        { n: 10, L: 0.42, W: 0.38, tip: 0.4, c1: shade(dark, 0.55), c2: mix(light, dark, 0.7), off: 20, shadeIn: true },
        { n: 8, L: 0.24, W: 0.45, tip: 0.6, c1: shade(dark, 0.65), c2: shade(dark, 0.2), off: 3 },
      ]});
    },
    rose(R, c, seed, tilt = 0.9, rot = 0) {
      const [base, edge] = c;
      return flower({ r: R, seed, tilt, rot, rings: [
        { n: 6, L: 1, W: 0.78, tip: 1, ruffle: 2, c1: shade(base, 0.25), c2: edge, mid: 0.65, cm: base, off: 0, hi: tint(edge, 0.5) },
        { n: 6, L: 0.82, W: 0.75, tip: 1, ruffle: 2, c1: shade(base, 0.35), c2: tint(edge, 0.05), off: 30, hi: tint(edge, 0.5) },
        { n: 5, L: 0.6, W: 0.78, tip: 1, ruffle: 1, c1: shade(base, 0.45), c2: mix(edge, base, 0.3), off: 10, shadeIn: true },
        { n: 5, L: 0.4, W: 0.8, tip: 1, ruffle: 1, c1: shade(base, 0.55), c2: mix(edge, base, 0.45), off: 45 },
        { n: 4, L: 0.22, W: 0.9, tip: 1, c1: shade(base, 0.65), c2: shade(base, 0.2), off: 20 },
      ], center: { r: 0.08, c1: shade(base, 0.7), c2: shade(base, 0.4), type: 'spiral' } });
    },
    peony(R, c, seed, tilt = 0.88, rot = 0) {
      const [base, edge] = c;
      return flower({ r: R, seed, tilt, rot, rings: [
        { n: 7, L: 1, W: 0.72, tip: 1, ruffle: 3, c1: shade(base, 0.2), c2: edge, off: 0, so: 0.5, edge: shade(base, 0.45), hi: tint(edge, 0.6) },
        { n: 7, L: 0.86, W: 0.7, tip: 1, ruffle: 3, c1: shade(base, 0.3), c2: tint(edge, 0.1), off: 25, so: 0.5, edge: shade(base, 0.45) },
        { n: 6, L: 0.66, W: 0.75, tip: 1, ruffle: 2, c1: shade(base, 0.4), c2: mix(edge, base, 0.25), off: 8, shadeIn: true, so: 0.5 },
        { n: 6, L: 0.46, W: 0.8, tip: 1, ruffle: 2, c1: shade(base, 0.5), c2: mix(edge, base, 0.4), off: 40, so: 0.5 },
        { n: 5, L: 0.28, W: 0.85, tip: 1, ruffle: 1, c1: shade(base, 0.6), c2: mix(edge, base, 0.55), off: 15 },
      ], center: { r: 0.1, c1: shade(base, 0.5), c2: '#d9b36a', type: 'stamens', n: 22, filament: '#cfa85a', anther: '#e8c77a' } });
    },
    cosmos(R, c, seed, tilt = 0.9, rot = 0) {
      const [petal, centre] = c;
      return flower({ r: R, seed, tilt, rot, rings: [
        { n: 8, L: 1, W: 0.42, tip: 0.85, ruffle: 2, c1: mix(petal, centre, 0.25), c2: petal, off: 0, veins: shade(petal, 0.3), so: 0.25 },
      ], center: { r: 0.2, c1: shade(centre, 0.2), c2: tint(centre, 0.2), type: 'dots', dot: shade(centre, 0.5) } });
    },
    anemone(R, c, seed, tilt = 0.9, rot = 0) {
      const [petal, centre] = c;
      return flower({ r: R, seed, tilt, rot, rings: [
        { n: 6, L: 1, W: 0.62, tip: 1, ruffle: 1, c1: mix(petal, centre, 0.15), c2: petal, off: 0, veins: shade(petal, 0.2), so: 0.3 },
        { n: 6, L: 0.86, W: 0.6, tip: 1, ruffle: 1, c1: mix(petal, centre, 0.2), c2: tint(petal, 0.2), off: 30, so: 0.3 },
      ], center: { r: 0.22, c1: centre, c2: tint(centre, 0.25), type: 'stamens', n: 36, filament: shade(centre, 0.2), anther: shade(centre, 0.4) } });
    },
    lily(R, c, seed, tilt = 0.8, rot = 0) {
      const [petal, throat, spot] = c;
      const r = rng(seed);
      let s = flower({ r: R, seed, tilt, rot, rings: [
        { n: 3, L: 1, W: 0.3, tip: 0.05, c1: throat, c2: petal, mid: 0.35, cm: petal, off: 0, veins: shade(petal, 0.25), so: 0.3 },
        { n: 3, L: 0.95, W: 0.34, tip: 0.05, c1: throat, c2: tint(petal, 0.2), mid: 0.35, cm: petal, off: 60, veins: shade(petal, 0.25), so: 0.3 },
      ], center: { r: 0.06, c1: throat, c2: throat, type: 'stamens', n: 6, filament: tint(throat, 0.3), anther: spot || '#7a4a2a' } });
      if (spot) {
        let dots = '';
        for (let i = 0; i < 30; i++) { const a = r() * Math.PI * 2, rr = R * (0.15 + r() * 0.35); dots += `<ellipse cx="${f(Math.cos(a) * rr)}" cy="${f(Math.sin(a) * rr * tilt)}" rx="${f(R * 0.012)}" ry="${f(R * 0.02)}" fill="${spot}" opacity="0.7"/>`; }
        s += `<g transform="rotate(${f(rot)})">${dots}</g>`;
      }
      return s;
    },
    plumeria(R, c, seed, tilt = 0.92, rot = 0) {
      const [petal, centre] = c;
      return flower({ r: R, seed, tilt, rot, rings: [
        { n: 5, L: 1, W: 0.5, tip: 1, c1: centre, c2: petal, mid: 0.4, cm: petal, off: 0, jit: 4, so: 0.25 },
      ], center: { r: 0.08, c1: shade(centre, 0.15), c2: centre } });
    },
    daisy(R, c, seed, tilt = 0.9, rot = 0) {
      const [petal, centre] = c;
      return flower({ r: R, seed, tilt, rot, rings: [
        { n: 16, L: 1, W: 0.17, tip: 0.8, c1: tint(petal, 0.05), c2: petal, off: 0, so: 0.25 },
        { n: 14, L: 0.88, W: 0.17, tip: 0.8, c1: shade(petal, 0.08), c2: petal, off: 11, so: 0.25 },
      ], center: { r: 0.26, c1: shade(centre, 0.15), c2: tint(centre, 0.3), type: 'dots', dot: shade(centre, 0.4) } });
    },
    star(R, c, seed, tilt = 0.9, rot = 0) { // star / lily-like small 5-6 petal
      const [petal, centre] = c;
      return flower({ r: R, seed, tilt, rot, rings: [
        { n: 6, L: 1, W: 0.3, tip: 0.1, c1: mix(petal, centre, 0.3), c2: petal, off: 0, veins: shade(petal, 0.3), so: 0.3 },
      ], center: { r: 0.12, c1: centre, c2: tint(centre, 0.4), type: 'stamens', n: 6, filament: centre, anther: shade(centre, 0.4) } });
    },
    blossom(R, c, seed, tilt = 0.92, rot = 0) { // 5 round petals
      const [petal, centre] = c;
      return flower({ r: R, seed, tilt, rot, rings: [
        { n: 5, L: 1, W: 0.7, tip: 1, ruffle: 1, c1: mix(petal, centre, 0.35), c2: petal, off: 0, so: 0.3, veins: shade(petal, 0.25) },
      ], center: { r: 0.16, c1: centre, c2: tint(centre, 0.4), type: 'dots', dot: shade(centre, 0.4), n: 12 } });
    },
  };

  /* ---------- leaves / stems ---------- */
  function leaf(L, W, c1, c2, o = {}) {
    const id = uid('lg');
    const p = `M0 0 C${f(W)} ${f(-L * 0.2)} ${f(W * 1.05)} ${f(-L * 0.65)} 0 ${f(-L)} C${f(-W * 1.05)} ${f(-L * 0.65)} ${f(-W)} ${f(-L * 0.2)} 0 0Z`;
    let veins = '';
    if (o.veins !== false) {
      veins += `<path d="M0 0 Q${f(W * 0.08)} ${f(-L * 0.5)} 0 ${f(-L * 0.97)}" stroke="${o.vein || tint(c2, 0.35)}" stroke-width="${f(Math.max(0.8, W * 0.05))}" fill="none" opacity="0.75"/>`;
      for (let i = 1; i <= 5; i++) {
        const y = -L * (0.12 + i * 0.14);
        veins += `<path d="M0 ${f(y)} Q${f(W * 0.45)} ${f(y - L * 0.06)} ${f(W * 0.72)} ${f(y - L * 0.16)} M0 ${f(y)} Q${f(-W * 0.45)} ${f(y - L * 0.06)} ${f(-W * 0.72)} ${f(y - L * 0.16)}" stroke="${o.vein || tint(c2, 0.35)}" stroke-width="${f(Math.max(0.5, W * 0.025))}" fill="none" opacity="0.45"/>`;
      }
    }
    return `<defs>${linGrad(id, [[0, c1], [1, c2]], -W, 0, W, -L)}</defs><path d="${p}" fill="url(#${id})" stroke="${shade(c1, 0.3)}" stroke-opacity="0.35" stroke-width="${f(Math.max(0.6, W * 0.02))}"/>${veins}`;
  }
  // heart-shaped leaf (anthurium / caladium-like), points up
  function heartLeaf(L, W, c1, c2, vein) {
    const id = uid('hl');
    const p = `M0 0 C${f(W * 0.5)} ${f(L * 0.12)} ${f(W * 1.1)} ${f(-L * 0.1)} ${f(W * 0.9)} ${f(-L * 0.45)} C${f(W * 0.7)} ${f(-L * 0.78)} ${f(W * 0.2)} ${f(-L * 0.92)} 0 ${f(-L)} C${f(-W * 0.2)} ${f(-L * 0.92)} ${f(-W * 0.7)} ${f(-L * 0.78)} ${f(-W * 0.9)} ${f(-L * 0.45)} C${f(-W * 1.1)} ${f(-L * 0.1)} ${f(-W * 0.5)} ${f(L * 0.12)} 0 0Z`;
    let v = `<path d="M0 0 L0 ${f(-L * 0.95)}" stroke="${vein}" stroke-width="${f(W * 0.04)}" opacity="0.7"/>`;
    for (let i = 0; i < 5; i++) {
      const y = -L * (0.08 + i * 0.16);
      v += `<path d="M0 ${f(y)} Q${f(W * 0.55)} ${f(y - L * 0.02)} ${f(W * 0.82)} ${f(y - L * 0.2)} M0 ${f(y)} Q${f(-W * 0.55)} ${f(y - L * 0.02)} ${f(-W * 0.82)} ${f(y - L * 0.2)}" stroke="${vein}" stroke-width="${f(W * 0.022)}" fill="none" opacity="0.55"/>`;
    }
    return `<defs>${linGrad(id, [[0, c1], [1, c2]], -W, 0, W, -L)}</defs><path d="${p}" fill="url(#${id})" stroke="${shade(c1, 0.3)}" stroke-opacity="0.4" stroke-width="${f(W * 0.015)}"/>${v}`;
  }
  // stem with leaves along a quadratic path from (0,0) to (x2,y2) with control (cx,cy)
  function stem(x2, y2, cx, cy, w, color) {
    return `<path d="M0 0 Q${f(cx)} ${f(cy)} ${f(x2)} ${f(y2)}" stroke="${color}" stroke-width="${f(w)}" fill="none" stroke-linecap="round"/>`;
  }
  function qpt(x2, y2, cx, cy, t) { const u = 1 - t; return [2 * u * t * cx + t * t * x2, 2 * u * t * cy + t * t * y2]; }
  function qang(x2, y2, cx, cy, t) { const dx = 2 * (1 - t) * cx + 2 * t * (x2 - cx), dy = 2 * (1 - t) * cy + 2 * t * (y2 - cy); return Math.atan2(dy, dx) * 180 / Math.PI; }
  // leafy branch along curve; leaves alternate
  function branch(o) {
    const r = rng(o.seed || 3);
    const { x2, y2, cx, cy } = o;
    let s = stem(x2, y2, cx, cy, o.w || 3, o.stem || '#5b6b3a');
    const n = o.n || 8;
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1) + (r() - 0.5) * 0.04;
      const [x, y] = qpt(x2, y2, cx, cy, t);
      const a = qang(x2, y2, cx, cy, t);
      const side = i % 2 ? 1 : -1;
      const L = (o.L || 40) * (0.6 + 0.5 * (1 - Math.abs(t - 0.45))) * (0.85 + r() * 0.3);
      const ang = a + 90 + side * (40 + r() * 25);
      const col = o.colors[Math.floor(r() * o.colors.length)];
      if (o.round) s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})">${leaf(L, L * 0.48, col[0], col[1], { veins: false })}</g>`;
      else s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})">${leaf(L, L * (o.wr || 0.28), col[0], col[1], { vein: o.vein })}</g>`;
    }
    if (o.tipLeaf) { const a = qang(x2, y2, cx, cy, 1); s += `<g transform="translate(${f(x2)} ${f(y2)}) rotate(${f(a + 90)})">${leaf((o.L || 40) * 0.8, (o.L || 40) * 0.22, o.colors[0][0], o.colors[0][1])}</g>`; }
    return s;
  }
  // hanging amaranthus-like bead strand
  function strand(len, sway, size, c1, c2, seed) {
    const r = rng(seed || 9);
    let s = '';
    const n = Math.floor(len / (size * 0.9));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const x = Math.sin(t * Math.PI * 1.2) * sway + (r() - 0.5) * size * 0.6;
      const y = t * len;
      const rr = size * (1 - t * 0.6) * (0.7 + r() * 0.5);
      s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rr * 0.8)}" ry="${f(rr)}" fill="${r() < 0.5 ? c1 : c2}" opacity="${f(0.8 + r() * 0.2)}"/>`;
    }
    return s;
  }
  // round pod / scabiosa / protea bud
  function pod(R, c1, c2, seed) {
    const r = rng(seed || 4);
    const id = uid('pd');
    let s = `<defs>${radGrad(id, [[0, c2], [1, c1]], -R * 0.3, -R * 0.35, R * 1.3)}</defs><circle r="${f(R)}" fill="url(#${id})"/>`;
    for (let i = 0; i < 70; i++) {
      const a = i * 2.39996, rr = R * Math.sqrt(i / 70) * 0.95;
      s += `<circle cx="${f(Math.cos(a) * rr)}" cy="${f(Math.sin(a) * rr)}" r="${f(R * (0.05 + r() * 0.04))}" fill="${r() < 0.5 ? shade(c1, 0.25) : tint(c2, 0.2)}" opacity="0.85"/>`;
    }
    // bracts
    for (let i = 0; i < 12; i++) {
      const a = (360 / 12) * i + r() * 10;
      s = `<g transform="rotate(${f(a)})"><path d="${petalPath(R * 1.45, R * 0.22, 0.05)}" fill="${shade(c1, 0.1)}" opacity="0.9"/></g>` + s;
    }
    return s;
  }

  /* ---------- butterfly ---------- */
  function butterfly(S, c1, c2, spots = '#f3eadc', open = 1) {
    const id = uid('bf'), id2 = uid('bf');
    const wing = (sx) => `<g transform="scale(${f(sx * open)} 1)">
      <path d="M0 -4 C${f(S * 0.35)} ${f(-S * 0.95)} ${f(S * 1.15)} ${f(-S * 1.0)} ${f(S * 1.0)} ${f(-S * 0.35)} C${f(S * 0.95)} ${f(-S * 0.05)} ${f(S * 0.45)} ${f(S * 0.02)} 0 0Z" fill="url(#${id})" stroke="${shade(c1, 0.5)}" stroke-width="${f(S * 0.025)}"/>
      <path d="M0 2 C${f(S * 0.5)} ${f(S * 0.08)} ${f(S * 0.85)} ${f(S * 0.35)} ${f(S * 0.62)} ${f(S * 0.72)} C${f(S * 0.45)} ${f(S * 0.95)} ${f(S * 0.12)} ${f(S * 0.6)} 0 4Z" fill="url(#${id2})" stroke="${shade(c1, 0.5)}" stroke-width="${f(S * 0.025)}"/>
      <path d="M${f(S * 0.05)} ${f(-S * 0.05)} Q${f(S * 0.5)} ${f(-S * 0.5)} ${f(S * 0.95)} ${f(-S * 0.45)} M${f(S * 0.05)} 0 Q${f(S * 0.55)} ${f(-S * 0.25)} ${f(S * 0.98)} ${f(-S * 0.2)} M${f(S * 0.05)} ${f(S * 0.05)} Q${f(S * 0.4)} ${f(S * 0.3)} ${f(S * 0.6)} ${f(S * 0.65)}" stroke="${shade(c1, 0.55)}" stroke-width="${f(S * 0.015)}" fill="none" opacity="0.6"/>
      ${[[0.85, -0.55], [0.72, -0.72], [0.93, -0.38], [0.5, 0.5], [0.58, 0.62]].map(p => `<circle cx="${f(S * p[0])}" cy="${f(S * p[1])}" r="${f(S * 0.035)}" fill="${spots}" opacity="0.9"/>`).join('')}
      <path d="M${f(S * 0.35)} ${f(-S * 0.88)} C${f(S * 0.8)} ${f(-S * 1.02)} ${f(S * 1.12)} ${f(-S * 0.82)} ${f(S * 1.0)} ${f(-S * 0.35)}" stroke="${shade(c1, 0.6)}" stroke-width="${f(S * 0.07)}" fill="none" opacity="0.8"/>
    </g>`;
    return `<defs>${linGrad(id, [[0, shade(c1, 0.3)], [0.55, c1], [1, c2]], 0, 0, S, -S * 0.8)}${linGrad(id2, [[0, shade(c1, 0.3)], [1, c2]], 0, 0, S * 0.6, S * 0.8)}</defs>
      ${wing(1)}${wing(-1)}
      <ellipse cx="0" cy="${f(S * 0.05)}" rx="${f(S * 0.05)}" ry="${f(S * 0.42)}" fill="${shade(c1, 0.6)}"/>
      <path d="M0 ${f(-S * 0.35)} Q${f(S * 0.1)} ${f(-S * 0.65)} ${f(S * 0.22)} ${f(-S * 0.72)} M0 ${f(-S * 0.35)} Q${f(-S * 0.1)} ${f(-S * 0.65)} ${f(-S * 0.22)} ${f(-S * 0.72)}" stroke="${shade(c1, 0.6)}" stroke-width="${f(S * 0.018)}" fill="none"/>`;
  }

  /* ---------- gold line art ---------- */
  function fanFlower(R, color, lw, seed, spread = 150) { // ginkgo / fan made of radiating lines
    const r = rng(seed || 2);
    const a0 = -90 - spread / 2;
    let s = '';
    const outline = [];
    const n = 26;
    for (let i = 0; i <= n; i++) {
      const a = (a0 + (spread * i) / n) * Math.PI / 180;
      const rr = R * (0.92 + 0.08 * Math.sin(i * 1.3) + (r() - 0.5) * 0.04);
      outline.push([Math.cos(a) * rr, Math.sin(a) * rr]);
      s += `<path d="M0 0 Q${f(Math.cos(a) * rr * 0.55 + (r() - .5) * R * 0.04)} ${f(Math.sin(a) * rr * 0.55)} ${f(Math.cos(a) * rr * 0.98)} ${f(Math.sin(a) * rr * 0.98)}" stroke="${color}" stroke-width="${f(lw * 0.6)}" fill="none" stroke-linecap="round" opacity="0.85"/>`;
    }
    let d = `M0 0 L${f(outline[0][0])} ${f(outline[0][1])}`;
    for (let i = 1; i < outline.length; i++) d += ` L${f(outline[i][0])} ${f(outline[i][1])}`;
    d += ' Z';
    s = `<path d="${d}" stroke="${color}" stroke-width="${f(lw)}" fill="none" stroke-linejoin="round"/>` + s;
    // scalloped top edge
    let sc = '';
    for (let i = 0; i < outline.length - 1; i += 2) {
      const p = outline[i], q = outline[Math.min(i + 2, outline.length - 1)];
      sc += `<path d="M${f(p[0])} ${f(p[1])} Q${f((p[0] + q[0]) / 2 * 1.08)} ${f((p[1] + q[1]) / 2 * 1.08)} ${f(q[0])} ${f(q[1])}" stroke="${color}" stroke-width="${f(lw * 1.1)}" fill="none"/>`;
    }
    return s + sc + `<path d="M0 0 L0 ${f(R * 0.45)}" stroke="${color}" stroke-width="${f(lw * 1.2)}" stroke-linecap="round"/>`;
  }
  function dotBranch(len, ang, color, dotR, seed) { // curved twig with glitter dots
    const r = rng(seed || 5);
    let s = '';
    const a = ang * Math.PI / 180;
    const x2 = Math.cos(a) * len, y2 = Math.sin(a) * len;
    const cx = x2 * 0.5 + Math.cos(a + 1.2) * len * 0.18, cy = y2 * 0.5 + Math.sin(a + 1.2) * len * 0.18;
    s += `<path d="M0 0 Q${f(cx)} ${f(cy)} ${f(x2)} ${f(y2)}" stroke="${color}" stroke-width="${f(dotR * 0.35)}" fill="none" stroke-linecap="round"/>`;
    const n = 7;
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 0.5);
      const [x, y] = qpt(x2, y2, cx, cy, t);
      const ta = qang(x2, y2, cx, cy, t) * Math.PI / 180 + (i % 2 ? 0.9 : -0.9);
      const l = len * 0.16 * (1 - t * 0.5);
      const ex = x + Math.cos(ta) * l, ey = y + Math.sin(ta) * l;
      s += `<path d="M${f(x)} ${f(y)} L${f(ex)} ${f(ey)}" stroke="${color}" stroke-width="${f(dotR * 0.25)}" stroke-linecap="round"/><circle cx="${f(ex)}" cy="${f(ey)}" r="${f(dotR * (0.7 + r() * 0.5))}" fill="${color}"/>`;
    }
    s += `<circle cx="${f(x2)}" cy="${f(y2)}" r="${f(dotR * 1.1)}" fill="${color}"/>`;
    return s;
  }
  function goldGrad(id, x1, y1, x2, y2) {
    return linGrad(id, [[0, '#8a6424'], [0.25, '#e9cd85'], [0.45, '#b8893a'], [0.65, '#f4e2a8'], [0.85, '#a57a30'], [1, '#d8b86c']], x1, y1, x2, y2);
  }

  /* ---------- frames ---------- */
  // arch-top cartouche path, centered at 0, width w, height h
  function cartouchePath(w, h, o = {}) {
    const W = w / 2, H = h / 2;
    const c = o.corner || W * 0.16; // concave corner radius
    const crest = o.crest == null ? H * 0.06 : o.crest;
    const waist = o.waist || 0; // inward pinch at middle of sides
    return `M${f(-W + c)} ${f(-H + crest)}
      Q${f(-W * 0.5)} ${f(-H + crest * 0.9)} ${f(-W * 0.22)} ${f(-H + crest * 0.25)}
      Q0 ${f(-H - crest * 0.6)} ${f(W * 0.22)} ${f(-H + crest * 0.25)}
      Q${f(W * 0.5)} ${f(-H + crest * 0.9)} ${f(W - c)} ${f(-H + crest)}
      A${f(c)} ${f(c)} 0 0 0 ${f(W)} ${f(-H + crest + c)}
      Q${f(W - waist)} 0 ${f(W)} ${f(H - crest - c)}
      A${f(c)} ${f(c)} 0 0 0 ${f(W - c)} ${f(H - crest)}
      Q${f(W * 0.5)} ${f(H - crest * 0.9)} ${f(W * 0.22)} ${f(H - crest * 0.25)}
      Q0 ${f(H + crest * 0.6)} ${f(-W * 0.22)} ${f(H - crest * 0.25)}
      Q${f(-W * 0.5)} ${f(H - crest * 0.9)} ${f(-W + c)} ${f(H - crest)}
      A${f(c)} ${f(c)} 0 0 0 ${f(-W)} ${f(H - crest - c)}
      Q${f(-W + waist)} 0 ${f(-W)} ${f(-H + crest + c)}
      A${f(c)} ${f(c)} 0 0 0 ${f(-W + c)} ${f(-H + crest)}Z`;
  }
  function archPath(w, h, o = {}) { // tall arch window: dome top, flat bottom with optional reverse arch
    const W = w / 2, H = h / 2;
    const dome = o.dome || W;
    const bot = o.bot || 0;
    return `M${f(-W)} ${f(-H + dome)} A${f(W)} ${f(dome)} 0 0 1 ${f(W)} ${f(-H + dome)} L${f(W)} ${f(H - bot)} Q${f(W)} ${f(H)} ${f(W - bot)} ${f(H)} L${f(-W + bot)} ${f(H)} Q${f(-W)} ${f(H)} ${f(-W)} ${f(H - bot)} Z`;
  }
  function scallopRectPath(w, h, s) { // rectangle with outward scallops all round
    const W = w / 2, H = h / 2;
    const nx = Math.max(2, Math.round(w / s)), ny = Math.max(2, Math.round(h / s));
    const sx = w / nx, sy = h / ny;
    let d = `M${f(-W)} ${f(-H)}`;
    for (let i = 0; i < nx; i++) d += ` A${f(sx / 2)} ${f(sx / 2)} 0 0 1 ${f(-W + sx * (i + 1))} ${f(-H)}`;
    for (let i = 0; i < ny; i++) d += ` A${f(sy / 2)} ${f(sy / 2)} 0 0 1 ${f(W)} ${f(-H + sy * (i + 1))}`;
    for (let i = 0; i < nx; i++) d += ` A${f(sx / 2)} ${f(sx / 2)} 0 0 1 ${f(W - sx * (i + 1))} ${f(H)}`;
    for (let i = 0; i < ny; i++) d += ` A${f(sy / 2)} ${f(sy / 2)} 0 0 1 ${f(-W)} ${f(H - sy * (i + 1))}`;
    return d + 'Z';
  }

  /* ---------- patterns ---------- */
  function netPattern(id, s, color, op = 0.5, sw = 1) {
    return `<pattern id="${id}" width="${f(s)}" height="${f(s * 0.866 * 2)}" patternUnits="userSpaceOnUse">
      <path d="M0 0 L${f(s / 2)} ${f(s * 0.866)} L0 ${f(s * 1.732)} M${f(s)} 0 L${f(s / 2)} ${f(s * 0.866)} L${f(s)} ${f(s * 1.732)} M${f(s / 2)} ${f(s * 0.866)} L${f(s / 2)} ${f(s * 0.866)}" stroke="${color}" stroke-opacity="${op}" stroke-width="${sw}" fill="none"/>
      <circle cx="${f(s / 2)}" cy="${f(s * 0.866)}" r="${f(sw * 1.4)}" fill="${color}" opacity="${op}"/><circle cx="0" cy="0" r="${f(sw * 1.4)}" fill="${color}" opacity="${op}"/><circle cx="${f(s)}" cy="0" r="${f(sw * 1.4)}" fill="${color}" opacity="${op}"/></pattern>`;
  }
  function grainRect(w, h, op = 0.18, freq = 0.85, id) {
    id = id || uid('gr');
    return `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="${op}"/></feComponentTransfer></filter><rect width="${w}" height="${h}" filter="url(#${id})"/>`;
  }

  window.Art = { uid, rng, mix, shade, tint, defs, petalPath, flower, P, leaf, heartLeaf, stem, branch, strand, pod, butterfly, fanFlower, dotBranch, goldGrad, cartouchePath, archPath, scallopRectPath, netPattern, grainRect, linGrad, radGrad, f, qpt, qang };
})();

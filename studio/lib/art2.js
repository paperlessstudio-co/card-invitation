/* Paperless Studio — artwork library, part 2. Everything is drawn from code around (0,0). */
(function () {
  const A = Art, { rng, mix, shade, tint, f, uid, leaf, linGrad, radGrad, petalPath, P } = A;
  const G = (x, y, rot, s, inner) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot || 0)}) scale(${typeof s === 'string' ? s : f(s || 1)})">${inner}</g>`;
  const path = (d, fill, o = '') => `<path d="${d}" fill="${fill}" ${o}/>`;
  const line = (d, c, w, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;

  /* ---- side-view flowers: base of stem at origin, growing up (-y) ---- */
  function calla(S, c, seed = 1, stem = '#7f9150') {
    const [pet, thr, spx] = c, a = uid('ca'), b = uid('cb'), k = uid('cc');
    return `<defs>${linGrad(a, [[0, stem], [.28, mix(pet, stem, .45)], [.55, pet], [1, tint(pet, .25)]], 0, 0, S * .15, -S)}
      ${linGrad(b, [[0, shade(thr, .3)], [.6, thr], [1, tint(pet, .1)]], 0, -S * .4, S * .1, -S)}${linGrad(k, [[0, shade(spx, .25)], [1, tint(spx, .25)]], 0, -S * .45, 0, -S * .9)}</defs>
      ${line(`M0 ${f(S * .55)} Q${f(-S * .04)} ${f(S * .2)} 0 0`, stem, S * .055)}
      ${path(`M${f(-S * .2)} ${f(-S * .52)} C${f(-S * .42)} ${f(-S * .85)} ${f(-S * .1)} ${f(-S * 1.02)} ${f(S * .3)} ${f(-S * 1.16)} C${f(S * .36)} ${f(-S * .98)} ${f(S * .5)} ${f(-S * .74)} ${f(S * .22)} ${f(-S * .5)} C${f(S * .1)} ${f(-S * .38)} ${f(-S * .1)} ${f(-S * .4)} ${f(-S * .2)} ${f(-S * .52)}Z`, `url(#${b})`, `stroke="${shade(pet, .35)}" stroke-width="${f(S * .008)}" stroke-opacity=".5"`)}
      ${path(`M${f(-S * .015)} ${f(-S * .42)} C${f(-S * .05)} ${f(-S * .7)} ${f(S * .02)} ${f(-S * .9)} ${f(S * .06)} ${f(-S * .9)} C${f(S * .12)} ${f(-S * .88)} ${f(S * .08)} ${f(-S * .6)} ${f(S * .05)} ${f(-S * .42)}Z`, `url(#${k})`)}
      ${path(`M0 0 C${f(-S * .1)} ${f(-S * .12)} ${f(-S * .16)} ${f(-S * .34)} ${f(-S * .24)} ${f(-S * .56)} C${f(-S * .27)} ${f(-S * .66)} ${f(-S * .22)} ${f(-S * .7)} ${f(-S * .15)} ${f(-S * .6)} C${f(-S * .02)} ${f(-S * .4)} ${f(S * .14)} ${f(-S * .42)} ${f(S * .25)} ${f(-S * .58)} C${f(S * .32)} ${f(-S * .68)} ${f(S * .37)} ${f(-S * .6)} ${f(S * .3)} ${f(-S * .48)} C${f(S * .18)} ${f(-S * .28)} ${f(S * .06)} ${f(-S * .12)} 0 0Z`, `url(#${a})`, `stroke="${shade(pet, .35)}" stroke-width="${f(S * .008)}" stroke-opacity=".55"`)}
      ${[-.07, 0, .07].map(v => line(`M${f(v * S * .3)} ${f(-S * .06)} Q${f(v * S)} ${f(-S * .25)} ${f(v * S * 1.6)} ${f(-S * .43)}`, shade(pet, .25), S * .006, 'opacity=".35"')).join('')}`;
  }
  function anthurium(S, c, seed = 1) { // spathe hangs around (0,0)
    const [c1, c2, spx] = c, g = uid('an');
    const hw = t => S * .5 * Math.pow(Math.max(0, 1 - t), .62) * (t < .2 ? .7 + t * 1.5 : 1);
    const cp = uid('hc'), hp = `M0 0 C${f(S * .28)} ${f(S * .13)} ${f(S * .62)} ${f(-S * .1)} ${f(S * .5)} ${f(-S * .46)} C${f(S * .4)} ${f(-S * .78)} ${f(S * .14)} ${f(-S * .9)} 0 ${f(-S * 1.04)} C${f(-S * .14)} ${f(-S * .9)} ${f(-S * .4)} ${f(-S * .78)} ${f(-S * .5)} ${f(-S * .46)} C${f(-S * .62)} ${f(-S * .1)} ${f(-S * .28)} ${f(S * .13)} 0 0Z`, hg = uid('hg');
    return `<defs>${linGrad(hg, [[0, c1], [.55, mix(c1, c2, .6)], [1, tint(c2, .12)]], -S * .5, 0, S * .5, -S)}<clipPath id="${cp}"><path d="${hp}"/></clipPath></defs>${path(hp, `url(#${hg})`, `stroke="${shade(c1, .35)}" stroke-width="${f(S * .01)}" stroke-opacity=".6"`)}
      <g clip-path="url(#${cp})">${line(`M0 0 L0 ${f(-S)}`, tint(c2, .3), S * .012, 'opacity=".7"')}${[.02, .14, .28, .42, .56, .7].map(t => [-1, 1].map(q => line(`M0 ${f(-S * t)} Q${f(q * hw(t) * .7)} ${f(-S * (t - .04))} ${f(q * hw(t) * 1.15)} ${f(-S * (t + .2))}`, tint(c2, .3), S * .008, 'opacity=".5"') + line(`M0 ${f(-S * t)} Q${f(q * hw(t) * .7)} ${f(-S * (t - .055))} ${f(q * hw(t) * 1.15)} ${f(-S * (t + .185))}`, shade(c1, .4), S * .008, 'opacity=".3"')).join('')).join('')}</g>
      <defs>${linGrad(g, [[0, shade(spx, .2)], [1, tint(spx, .35)]], 0, 0, S * .05, -S * .6)}</defs>
      ${path(`M${f(-S * .12)} ${f(-S * .2)} C${f(-S * .3)} ${f(-S * .3)} ${f(-S * .32)} ${f(-S * .55)} ${f(-S * .18)} ${f(-S * .7)} C${f(-S * .24)} ${f(-S * .5)} ${f(-S * .2)} ${f(-S * .35)} ${f(-S * .12)} ${f(-S * .2)}Z`, '#fff', 'opacity=".22"')}
      ${line(`M0 ${f(-S * .1)} Q${f(S * .06)} ${f(-S * .35)} ${f(S * .02)} ${f(-S * .58)}`, `url(#${g})`, S * .075)}
      ${Array.from({ length: 9 }, (_, i) => `<circle cx="${f(S * .03 + (i % 2 ? .012 : -.012) * S)}" cy="${f(-S * (.14 + i * .05))}" r="${f(S * .008)}" fill="${shade(spx, .35)}" opacity=".5"/>`).join('')}`;
  }
  function orchid(R, c, seed = 1) { // phalaenopsis, face-on
    const [pet, core, lip] = c, r = rng(seed), g = uid('or'), h = uid('os');
    const vein = (L, W) => [-.6, -.3, 0, .3, .6].map(v => line(`M0 ${f(-L * .12)} Q${f(v * W * .7)} ${f(-L * .5)} ${f(v * W * .9)} ${f(-L * .86)}`, core, R * .012, 'opacity=".32"')).join('');
    const pt = (rot, L, W, tip, id) => G(0, 0, rot + (r() - .5) * 5, 1, path(petalPath(L, W, tip), `url(#${id})`, `stroke="${shade(core, .2)}" stroke-opacity=".35" stroke-width="${f(R * .012)}"`) + vein(L, W));
    return `<defs>${linGrad(g, [[0, core], [.35, mix(pet, core, .25)], [1, tint(pet, .18)]], 0, 0, 0, -R)}${linGrad(h, [[0, core], [.4, mix(pet, core, .15)], [1, pet]], 0, 0, 0, -R)}</defs>
      ${pt(0, R * .95, R * .36, .7, h)}${pt(140, R * .92, R * .34, .6, h)}${pt(-140, R * .92, R * .34, .6, h)}
      ${pt(74, R * 1.05, R * .64, 1, g)}${pt(-74, R * 1.05, R * .64, 1, g)}
      ${path(`M0 ${f(R * .04)} C${f(R * .3)} ${f(-R * .1)} ${f(R * .36)} ${f(R * .2)} ${f(R * .14)} ${f(R * .28)} C${f(R * .22)} ${f(R * .42)} ${f(R * .1)} ${f(R * .56)} 0 ${f(R * .6)} C${f(-R * .1)} ${f(R * .56)} ${f(-R * .22)} ${f(R * .42)} ${f(-R * .14)} ${f(R * .28)} C${f(-R * .36)} ${f(R * .2)} ${f(-R * .3)} ${f(-R * .1)} 0 ${f(R * .04)}Z`, lip, `stroke="${shade(lip, .4)}" stroke-width="${f(R * .012)}" stroke-opacity=".6"`)}
      ${path(`M0 ${f(R * .08)} C${f(R * .1)} ${f(R * .2)} ${f(R * .06)} ${f(R * .4)} 0 ${f(R * .46)} C${f(-R * .06)} ${f(R * .4)} ${f(-R * .1)} ${f(R * .2)} 0 ${f(R * .08)}Z`, '#e9b54c', 'opacity=".85"')}
      <ellipse cy="${f(-R * .02)}" rx="${f(R * .1)}" ry="${f(R * .13)}" fill="${tint(pet, .5)}" stroke="${shade(core, .2)}" stroke-width="${f(R * .01)}"/>`;
  }
  function iris(S, c, seed = 1, stem = '#7d9257') { // S = flower height; base at origin
    const [std, fall, vein, beard] = c, r = rng(seed), a = uid('ia'), b = uid('ib');
    const pv = (L, W, n) => Array.from({ length: n }, (_, i) => { const v = (i / (n - 1) - .5) * 1.7; return line(`M0 ${f(-L * .1)} Q${f(v * W * .55)} ${f(-L * .5)} ${f(v * W * .85)} ${f(-L * (.9 - Math.abs(v) * .12))}`, vein, S * .004, 'opacity=".42"'); }).join('');
    const pet = (rot, L, W, id, n = 7) => G(0, 0, rot, 1, path(petalPath(L, W, 1, 4, r), `url(#${id})`, `stroke="${shade(vein, .1)}" stroke-opacity=".45" stroke-width="${f(S * .005)}"`) + pv(L, W, n));
    return `<defs>${linGrad(a, [[0, mix(std, beard, .5)], [.3, std], [1, tint(std, .3)]], 0, 0, 0, -S * .62)}${linGrad(b, [[0, beard], [.22, mix(fall, '#ffffff', .45)], [.55, fall], [1, shade(fall, .08)]], 0, 0, 0, -S * .66)}</defs>
      ${line(`M0 ${f(S * .5)} L0 0`, stem, S * .04)}${G(0, S * .1, -8, 1, leaf(S * .4, S * .07, shade(stem, .15), tint(stem, .2)))}
      ${G(0, -S * .32, 0, 1, pet(-32, S * .62, S * .2, a) + pet(34, S * .6, S * .2, a) + pet(2, S * .66, S * .21, a) + pet(-112, S * .6, S * .23, b, 9) + pet(114, S * .6, S * .23, b, 9) + pet(180, S * .62, S * .27, b, 11)
        + [-112, 114, 180].map(q => G(0, 0, q, 1, line(`M0 ${f(-S * .04)} L0 ${f(-S * .3)}`, beard, S * .035, `stroke-dasharray="${f(S * .006)} ${f(S * .016)}"`) + line(`M0 ${f(-S * .03)} L0 ${f(-S * .26)}`, tint(beard, .3), S * .016))).join('')
        + pet(-62, S * .3, S * .1, a, 3) + pet(62, S * .3, S * .1, a, 3))}`;
  }
  function tulip(S, c, seed = 1, stem = '#7f9c58') {
    const [p, e] = c, a = uid('tu'), b = uid('tv');
    const o = `stroke="${shade(p, .35)}" stroke-opacity=".5" stroke-width="${f(S * .012)}"`;
    return `<defs>${linGrad(a, [[0, mix(p, stem, .3)], [.35, p], [1, e]], 0, 0, 0, -S)}${linGrad(b, [[0, shade(p, .12)], [1, p]], 0, 0, 0, -S)}</defs>
      ${path(`M0 0 C${f(-S * .5)} ${f(-S * .1)} ${f(-S * .46)} ${f(-S * .7)} ${f(-S * .22)} ${f(-S * 1.02)} C${f(-S * .1)} ${f(-S * .8)} ${f(S * .1)} ${f(-S * .8)} ${f(S * .22)} ${f(-S * 1.02)} C${f(S * .46)} ${f(-S * .7)} ${f(S * .5)} ${f(-S * .1)} 0 0Z`, `url(#${b})`, o)}
      ${path(`M0 0 C${f(-S * .55)} ${f(-S * .08)} ${f(-S * .56)} ${f(-S * .6)} ${f(-S * .4)} ${f(-S * .96)} C${f(-S * .16)} ${f(-S * .72)} ${f(-S * .02)} ${f(-S * .4)} 0 0Z`, `url(#${a})`, o)}
      ${path(`M0 0 C${f(S * .55)} ${f(-S * .08)} ${f(S * .56)} ${f(-S * .6)} ${f(S * .4)} ${f(-S * .96)} C${f(S * .16)} ${f(-S * .72)} ${f(S * .02)} ${f(-S * .4)} 0 0Z`, `url(#${a})`, o)}
      ${path(`M0 0 C${f(-S * .3)} ${f(-S * .2)} ${f(-S * .26)} ${f(-S * .62)} 0 ${f(-S * .94)} C${f(S * .26)} ${f(-S * .62)} ${f(S * .3)} ${f(-S * .2)} 0 0Z`, `url(#${a})`, o)}
      ${[-.1, 0, .1].map(v => line(`M0 ${f(-S * .08)} Q${f(v * S)} ${f(-S * .45)} ${f(v * S * .5)} ${f(-S * .8)}`, shade(p, .2), S * .008, 'opacity=".4"')).join('')}`;
  }
  function bell(S, c, e) { // hanging bell
    const g = uid('bl');
    return `<defs>${linGrad(g, [[0, shade(c, .1)], [.4, c], [1, tint(c, .4)]], -S * .4, 0, S * .4, S)}</defs>
      ${path(`M0 0 C${f(S * .5)} 0 ${f(S * .42)} ${f(S * .55)} ${f(S * .5)} ${f(S * .86)} Q${f(S * .34)} ${f(S * .74)} ${f(S * .22)} ${f(S * .94)} Q0 ${f(S * .74)} ${f(-S * .22)} ${f(S * .94)} Q${f(-S * .34)} ${f(S * .74)} ${f(-S * .5)} ${f(S * .86)} C${f(-S * .42)} ${f(S * .55)} ${f(-S * .5)} 0 0 0Z`, `url(#${g})`, `stroke="${e}" stroke-width="${f(S * .035)}" stroke-opacity=".6"`)}`;
  }
  function lilyValley(S, c, e, stem = '#7f9c58', dir = 1) {
    let s = line(`M0 0 C${f(-S * .06 * dir)} ${f(-S * .6)} ${f(S * .1 * dir)} ${f(-S * 1.05)} ${f(S * .52 * dir)} ${f(-S * .9)}`, stem, S * .022);
    const B = t => { const u = 1 - t, p = [[0, 0], [-S * .06 * dir, -S * .6], [S * .1 * dir, -S * 1.05], [S * .52 * dir, -S * .9]]; return [0, 1].map(i => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]); };
    [.42, .53, .64, .75, .86, .97].forEach((t, i) => { const [x, y] = B(t), k = S * (.2 - i * .016), q = i % 2 ? 1 : -.5; s += line(`M${f(x)} ${f(y)} q${f(dir * q * S * .06)} 0 ${f(dir * q * S * .07)} ${f(S * .06)}`, stem, S * .012) + G(x + dir * q * S * .07, y + S * .055, dir * -6, 1, bell(k, c, e)); });
    return s;
  }
  function wisteria(L, c, seed = 1, w = .2) { // hangs down from origin
    const r = rng(seed); let s = line(`M0 0 Q${f(L * .04)} ${f(L * .5)} 0 ${f(L)}`, '#8a9a68', L * .008);
    const n = Math.round(L / 7);
    for (let i = 0; i < n; i++) {
      const t = i / n, y = L * (.03 + t * .97), W = L * w * (t < .15 ? .5 + t * 3.3 : 1 - Math.pow(t, 1.6) * .88) * .62;
      for (const d of [-1, 0, 1]) {
        const x = d * W * (.45 + r() * .55) + L * .02 * Math.sin(t * 3), q = L * .042 * (1.15 - t * .55) * (.8 + r() * .4), col = c[Math.floor(r() * c.length)];
        s += G(x, y + r() * 5, d * -35 + (r() - .5) * 40, 1, `<ellipse cx="${f(-q * .5)}" rx="${f(q * .72)}" ry="${f(q)}" fill="${col}"/><ellipse cx="${f(q * .5)}" rx="${f(q * .72)}" ry="${f(q)}" fill="${tint(col, .22)}"/><ellipse cy="${f(q * .45)}" rx="${f(q * .5)}" ry="${f(q * .55)}" fill="${shade(col, .14)}"/><circle cy="${f(-q * .2)}" r="${f(q * .2)}" fill="#fbeec2"/>`);
      }
    }
    return s;
  }
  function lavender(S, c, seed = 1, stem = '#7c8f5c') {
    const r = rng(seed); let s = line(`M0 0 Q${f(S * .05)} ${f(-S * .5)} 0 ${f(-S)}`, stem, S * .018);
    for (let i = 0; i < 11; i++) { const y = -S * (.42 + i * .055); for (const d of [-1, 1, 0]) s += G(d * S * .045 * (1.1 - i * .06), y, d * 32, 1, path(petalPath(S * .085, S * .032, .5), c[Math.floor(r() * c.length)])); }
    return s;
  }
  function flowerLine(R, n, c, w) { // single-line flower
    let s = '';
    for (let i = 0; i < n; i++) s += G(0, 0, 360 / n * i, 1, line(petalPath(R, R * (n > 6 ? .26 : .5), .8), c, w) + line(`M0 ${f(-R * .3)} L0 ${f(-R * .7)}`, c, w * .6));
    return s + `<circle r="${f(R * .16)}" fill="none" stroke="${c}" stroke-width="${f(w)}"/>`;
  }
  function sprigLine(S, c, w, seed = 1) {
    const r = rng(seed); let s = line(`M0 0 Q${f(S * .12)} ${f(-S * .5)} 0 ${f(-S)}`, c, w);
    for (let i = 0; i < 6; i++) { const t = .15 + i * .13, d = i % 2 ? 1 : -1; s += G(S * .12 * 2 * t * (1 - t), -S * t, d * (48 + r() * 12), 1, line(`M0 0 C${f(S * .07)} ${f(-S * .06)} ${f(S * .06)} ${f(-S * .2)} 0 ${f(-S * .26)} C${f(-S * .06)} ${f(-S * .2)} ${f(-S * .07)} ${f(-S * .06)} 0 0`, c, w)); }
    return s + G(0, -S, 0, 1, flowerLine(S * .16, 5, c, w));
  }

  /* ---- compositions ---- */
  // bouquet: leaves fan out behind, mid flowers on a ring, focal flowers in front. dir = main direction in degrees (0 = up)
  function bouquet(o) {
    const r = rng(o.seed || 1), R = o.R, sp = o.spread || 360, dir = o.dir || 0; let s = '';
    const nl = o.nLeaf == null ? 12 : o.nLeaf;
    for (let i = 0; i < nl; i++) { const a = dir + ((i + .5) / nl - .5) * sp + (r() - .5) * 14, q = o.leaves[i % o.leaves.length]; s += G(Math.sin(a * Math.PI / 180) * R * .18, -Math.cos(a * Math.PI / 180) * R * .18, a, .8 + r() * .4, q(i, r)); }
    const ring = (arr, n, d0, d1) => { for (let i = 0; i < n; i++) { const a = (dir + ((i + .5) / n - .5) * sp + (r() - .5) * 16) * Math.PI / 180, d = R * (d0 + r() * (d1 - d0)); s += G(Math.sin(a) * d, -Math.cos(a) * d, 0, .85 + r() * .3, arr[i % arr.length](i, r, a * 180 / Math.PI)); } };
    if (o.fill) ring(o.fill, o.nFill || 8, .62, .86);
    if (o.mid) ring(o.mid, o.nMid || 5, .4, .58);
    (o.focal || []).forEach(q => { s += G(q[0] * R, q[1] * R, 0, 1, q[2]); });
    return s;
  }
  // garland along points [{x,y,a}] ; items = list of fn(i,r,a)
  function garland(pts, seed, leaves, blooms, o = {}) {
    const r = rng(seed); let s = '', t = '';
    pts.forEach((p, i) => {
      const nl = o.nLeaf || 3, th = p.k || 1;
      for (let j = 0; j < nl; j++) s += G(p.x + (r() - .5) * (o.jit || 20) * th, p.y + (r() - .5) * (o.jit || 20) * th, p.a + (j % 2 ? 1 : -1) * (35 + r() * 60), (.7 + r() * .5) * th, leaves[Math.floor(r() * leaves.length)](i, r));
      const b = blooms[i % blooms.length];
      if (b) t += G(p.x + (r() - .5) * (o.jit || 20) * th, p.y + (r() - .5) * (o.jit || 20) * th, 0, (.85 + r() * .3) * th, b(i, r, p.a));
    });
    return s + t;
  }
  function ptsOn(d, spacing, from = 0, to = 1) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', d);
    const L = el.getTotalLength(), n = Math.max(1, Math.round(L * (to - from) / spacing)), out = [];
    for (let i = 0; i <= n; i++) { const l = L * (from + (to - from) * i / n), p = el.getPointAtLength(l), q = el.getPointAtLength(Math.min(L, l + 1)), q0 = el.getPointAtLength(Math.max(0, l - 1)); out.push({ x: p.x, y: p.y, a: Math.atan2(q.y - q0.y, q.x - q0.x) * 180 / Math.PI + 90, t: i / n }); }
    return out;
  }

  /* ---- fabric: strips shaded by a wave give smooth satin folds ---- */
  const wave = (t, k, ph) => { const v = .5 + .34 * Math.sin(t * k * 6.283 + ph) + .16 * Math.sin(t * k * 2.7 * 6.283 + ph * 2); return Math.max(0, Math.min(1, v)); };
  const ramp = (c, v) => v < .5 ? mix(c[0], c[1], v * 2) : mix(c[1], c[2], (v - .5) * 2);
  // curtain hanging from top edge, x0 = wall side, gathers at tie (0..1 of h), dir 1 = left curtain
  function curtain(w, h, c, o = {}) {
    const n = o.n || 70, tie = o.tie == null ? .62 : o.tie, g = o.gather == null ? .32 : o.gather, fold = o.folds || 6, ph = o.ph || .7;
    const width = y => { const t = y / h; if (!tie) return w * (1 - .03 * Math.sin(t * 3)); if (t < tie) { const q = t / tie; return w * (1 - (1 - g) * Math.pow(q, 2.2)); } const q = (t - tie) / (1 - tie); return w * (g + (o.flare || .28) * Math.pow(Math.sin(Math.min(1, q * 1.15) * Math.PI / 2), 1)); };
    let s = '';
    for (let i = 0; i < n; i++) {
      const e = t => { let d = []; for (let j = 0; j <= 26; j++) { const y = h * j / 26; const x = width(y) * t + Math.sin(y / h * 5 + t * 9) * w * .008; d.push(`${f(x)} ${f(y + (j === 26 ? Math.sin(t * fold * 6.28) * h * .006 : 0))}`); } return d; };
      const a = e(i / n), b = e((i + 1.35) / n).reverse(), v = wave(i / n, fold, ph) * (1 - .25 * i / n);
      s += `<path d="M${a.join('L')}L${b.join('L')}Z" fill="${ramp(c, v)}"/>`;
    }
    if (tie) { const W = w * g, y = h * tie; s += path(`M${f(-W * .1)} ${f(y - h * .012)} Q${f(W * .6)} ${f(y + h * .02)} ${f(W * 1.08)} ${f(y - h * .014)} L${f(W * 1.08)} ${f(y + h * .008)} Q${f(W * .6)} ${f(y + h * .042)} ${f(-W * .1)} ${f(y + h * .01)}Z`, o.rope || c[2], `stroke="${c[0]}" stroke-width="1"`); }
    return s;
  }
  function swag(w, drop, thick, c, o = {}) { // catenary swag from (0,0) to (w,0)
    const n = o.n || 46, fold = o.folds || 4; let s = '';
    const cv = t => { const y0 = thick * .28 * t, d = drop * (.25 + .95 * t); return [y0, d]; };
    for (let i = 0; i < n; i++) {
      const [a0, a1] = cv(i / n), [b0, b1] = cv((i + 1.4) / n), v = wave(i / n, fold, o.ph || 1.2);
      s += `<path d="M0 ${f(a0)} C${f(w * .22)} ${f(a0 + a1 * 1.3)} ${f(w * .78)} ${f(a0 + a1 * 1.3)} ${f(w)} ${f(a0)} L${f(w)} ${f(b0)} C${f(w * .78)} ${f(b0 + b1 * 1.3)} ${f(w * .22)} ${f(b0 + b1 * 1.3)} 0 ${f(b0)}Z" fill="${ramp(c, v)}"/>`;
    }
    if (o.fringe) { const [e0, e1] = cv(1); const pt = ptsOn(`M0 ${f(e0)} C${f(w * .22)} ${f(e0 + e1 * 1.3)} ${f(w * .78)} ${f(e0 + e1 * 1.3)} ${f(w)} ${f(e0)}`, o.fs || 14); s += pt.map(p => `<circle cx="${f(p.x)}" cy="${f(p.y + 4)}" r="${f((o.fs || 14) * .3)}" fill="${o.fringe}"/>`).join(''); }
    return s;
  }
  function tail(w, h, c, o = {}) { // cascade at the side of a swag
    const n = 26; let s = '';
    for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1.4) / n, L = q => h * (1 - .62 * q) + Math.sin(q * 25) * h * .012, v = wave(t, 3.4, .4); s += `<path d="M${f(w * .2 * t)} 0 Q${f(w * t * .8)} ${f(h * .3)} ${f(w * t)} ${f(L(t))} L${f(w * u)} ${f(L(u))} Q${f(w * u * .8)} ${f(h * .3)} ${f(w * .2 * u)} 0Z" fill="${ramp(c, v)}"/>`; }
    return s;
  }
  function velvet(w, h, c, seed = 3) { // soft crushed-velvet ground
    const id = uid('vv');
    return `<rect width="${w}" height="${h}" fill="${c[1]}"/><filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.0045 0.006" numOctaves="4" seed="${seed}"/><feColorMatrix type="matrix" values="0 0 0 0 ${parseInt(c[2].slice(1, 3), 16) / 255} 0 0 0 0 ${parseInt(c[2].slice(3, 5), 16) / 255} 0 0 0 0 ${parseInt(c[2].slice(5, 7), 16) / 255} 3.2 0 0 0 -1.25"/></filter><rect width="${w}" height="${h}" filter="url(#${id})" opacity=".55"/>`;
  }
  function paper(w, h, c, op = .1, freq = .02) { // handmade paper with light relief
    const id = uid('pp');
    return `<rect width="${w}" height="${h}" fill="${c}"/><filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq} ${freq * 2.2}" numOctaves="5" seed="8" result="n"/><feDiffuseLighting in="n" lighting-color="#ffffff" surfaceScale="2.4"><feDistantLight azimuth="230" elevation="58"/></feDiffuseLighting><feColorMatrix type="matrix" values=".33 .33 .33 0 0 .33 .33 .33 0 0 .33 .33 .33 0 0 0 0 0 1 0"/></filter><rect width="${w}" height="${h}" filter="url(#${id})" opacity="${op * 3}" style="mix-blend-mode:multiply"/>`;
  }
  function vign(w, h, c, op = .5, r = .75) { const g = uid('vg'); return `<defs><radialGradient id="${g}" cx="50%" cy="48%" r="${r * 100}%"><stop offset=".45" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}" stop-opacity="${op}"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#${g})"/>`; }

  /* ---- lace band that follows a path ---- */
  function lace(d, w, c, bg, o = {}) {
    const id = uid('nt'), sp = o.sp || w * .42, pts = ptsOn(d, sp), rs = ptsOn(d, o.ros || w * 1.15), off = (p, k) => { const a = (p.a - 180) * Math.PI / 180, s = o.inv ? -1 : 1; return [p.x + Math.cos(a) * k * s, p.y + Math.sin(a) * k * s]; };
    let s = `<defs>${A.netPattern(id, w * .1, c, .95, w * .011)}</defs>`;
    s += line(d, bg, w, 'opacity=".35" stroke-linecap="butt"') + line(d, `url(#${id})`, w, 'stroke-linecap="butt"');
    // scallop edge with eyelets
    s += pts.map(p => { const [x, y] = off(p, w * .5); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(sp * .55)}" fill="${c}"/>`; }).join('');
    s += pts.map(p => { const [x, y] = off(p, w * .56), [x2, y2] = off(p, w * .28); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(sp * .2)}" fill="${bg}"/>` + [-.32, 0, .32].map(q => { const [a, b] = off({ x: p.x + Math.cos((p.a - 90) * Math.PI / 180) * q * sp, y: p.y + Math.sin((p.a - 90) * Math.PI / 180) * q * sp, a: p.a }, w * (.83 - Math.abs(q) * .28) * (sp / (w * .42)) * .5 + w * .36); return `<circle cx="${f(a)}" cy="${f(b)}" r="${f(sp * .075)}" fill="${bg}"/>`; }).join('') + `<circle cx="${f(x2)}" cy="${f(y2)}" r="${f(sp * .08)}" fill="${c}"/>`; }).join('');
    s += line(rs.length ? d : d, c, w * .05, 'opacity="0"');
    s += rs.map((p, i) => G(p.x, p.y, p.a, 1, Array.from({ length: 8 }, (_, j) => G(0, 0, j * 45, 1, path(petalPath(w * .3, w * .09, .8), c))).join('') + `<circle r="${f(w * .07)}" fill="${bg}"/><circle r="${f(w * .035)}" fill="${c}"/>` + [-1, 1].map(q => line(`M${f(q * w * .34)} 0 C${f(q * w * .5)} ${f(-w * .26)} ${f(q * w * .62)} ${f(w * .22)} ${f(q * w * .5)} ${f(w * .02)}`, c, w * .035) + '').join(''))).join('');
    // inner edging
    const inn = pts.length ? ptsOn(d, w * .11) : [];
    s += inn.map(p => { const [x, y] = off(p, -w * .46); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(w * .042)}" fill="${c}"/>`; }).join('');
    return s;
  }
  function pearls(d, r, c = '#f7efe2', sp) { const g = uid('pl'); return `<defs><radialGradient id="${g}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, .28)}"/></radialGradient></defs>` + ptsOn(d, sp || r * 2.15).map(p => `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(r)}" fill="url(#${g})"/>`).join(''); }

  /* ---- ornament ---- */
  function volute(R, turns, dir = 1) { // spiral ending at origin start
    let d = ''; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * turns * 6.283, q = R * (1 - t * .86); const x = dir * (R - Math.cos(a) * q), y = -Math.sin(a) * q; d += (i ? 'L' : 'M') + f(x) + ' ' + f(y); } return d;
  }
  function acanthus(S, c, n = 5) { // stylised plume used on gilded frames; c=[dark,mid,light]
    let s = ''; const g = uid('ac'); s += `<defs>${linGrad(g, [[0, c[0]], [.45, c[1]], [.8, c[2]], [1, c[1]]], -S * .3, 0, S * .3, -S)}</defs>`;
    for (let i = n; i >= 0; i--) { for (const q of (i ? [-1, 1] : [1])) { const a = q * i * (82 / n), L = S * (1 - i * .1); s += G(0, 0, a, 1, path(`M0 0 C${f(S * .12)} ${f(-L * .3)} ${f(S * .16)} ${f(-L * .75)} ${f(q * S * .08)} ${f(-L)} C${f(-S * .1)} ${f(-L * .8)} ${f(-S * .13)} ${f(-L * .3)} 0 0Z`, `url(#${g})`, `stroke="${c[0]}" stroke-width="${f(S * .014)}"`) + line(`M0 ${f(-L * .1)} L${f(q * S * .03)} ${f(-L * .85)}`, c[2], S * .016, 'opacity=".8"')); } }
    [-1, 1].forEach(q => { s += G(q * S * .1, S * .06, 0, `${q} 1`, line(volute(S * .22, 1.35), c[0], S * .1) + line(volute(S * .22, 1.35), c[1], S * .075) + line(volute(S * .22, 1.35), c[2], S * .025)); });
    return s + `<circle r="${f(S * .1)}" fill="${c[2]}" stroke="${c[0]}" stroke-width="${f(S * .02)}"/>`;
  }
  function gilt(d, w, c = ['#7d5a24', '#c79c50', '#f6e3ae']) { // moulded gold frame along a path
    const L = (k, col, o = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f(w * k)}" ${o}/>`;
    return L(1.06, c[0]) + L(1, c[1]) + L(.84, mix(c[1], c[0], .4)) + L(.76, c[2]) + L(.6, mix(c[1], c[2], .55)) + L(.42, c[1]) + L(.34, mix(c[2], '#ffffff', .35)) + L(.22, mix(c[1], c[2], .4)) + pearls(d, w * .075, c[2], w * .2);
  }
  function bow(S, c, o = {}) { // satin bow; c=[dark,mid,light]
    const a = uid('bo'), b = uid('bp'), T = o.tail || 1.25;
    const st = `stroke="${shade(c[0], .15)}" stroke-width="${f(S * .01)}" stroke-opacity=".6"`;
    const loop = `M0 0 C${f(S * .25)} ${f(-S * .5)} ${f(S * .9)} ${f(-S * .62)} ${f(S * 1.02)} ${f(-S * .28)} C${f(S * 1.1)} ${f(S * .04)} ${f(S * .72)} ${f(S * .34)} 0 0Z`;
    const side = q => `<g transform="scale(${q} 1)">${path(`M0 0 C${f(S * .16)} ${f(S * .3)} ${f(S * .5)} ${f(S * .5)} ${f(S * .42)} ${f(S * .85)} C${f(S * .36)} ${f(S * 1.05)} ${f(S * .62)} ${f(S * 1.15)} ${f(S * .62)} ${f(S * T)} L${f(S * .46)} ${f(S * (T - .1))} L${f(S * .34)} ${f(S * (T + .02))} C${f(S * .36)} ${f(S * 1.1)} ${f(S * .16)} ${f(S * 1.02)} ${f(S * .22)} ${f(S * .8)} C${f(S * .28)} ${f(S * .55)} ${f(-S * .02)} ${f(S * .3)} 0 0Z`, `url(#${b})`, st)}
      ${path(loop, `url(#${a})`, st)}${path(`M${f(S * .3)} ${f(-S * .06)} C${f(S * .5)} ${f(-S * .34)} ${f(S * .86)} ${f(-S * .42)} ${f(S * .92)} ${f(-S * .22)} C${f(S * .94)} ${f(-S * .02)} ${f(S * .66)} ${f(S * .12)} ${f(S * .3)} ${f(-S * .06)}Z`, c[0], 'opacity=".55"')}
      ${[-.32, -.16, .02].map(v => line(`M${f(S * .06)} ${f(v * S * .1)} Q${f(S * .3)} ${f(v * S * .9)} ${f(S * .55)} ${f(v * S * 1.25)}`, c[0], S * .012, 'opacity=".5"') + line(`M${f(S * .08)} ${f(v * S * .1 + S * .02)} Q${f(S * .32)} ${f(v * S * .9 + S * .03)} ${f(S * .5)} ${f(v * S * 1.2 + S * .03)}`, c[2], S * .014, 'opacity=".6"')).join('')}</g>`;
    return `<defs>${linGrad(a, [[0, c[0]], [.3, c[1]], [.62, c[2]], [1, c[1]]], 0, 0, S * .9, -S * .35)}${linGrad(b, [[0, c[0]], [.35, c[2]], [.65, c[1]], [1, c[2]]], 0, 0, S * .5, S)}</defs>${side(1)}${side(-1)}
      ${path(`M${f(-S * .13)} ${f(-S * .15)} Q0 ${f(-S * .2)} ${f(S * .13)} ${f(-S * .15)} Q${f(S * .17)} 0 ${f(S * .12)} ${f(S * .15)} Q0 ${f(S * .2)} ${f(-S * .12)} ${f(S * .15)} Q${f(-S * .17)} 0 ${f(-S * .13)} ${f(-S * .15)}Z`, c[1], st)}${line(`M${f(-S * .04)} ${f(-S * .15)} Q${f(-S * .07)} 0 ${f(-S * .04)} ${f(S * .15)} M${f(S * .05)} ${f(-S * .15)} Q${f(S * .02)} 0 ${f(S * .05)} ${f(S * .15)}`, c[2], S * .02, 'opacity=".7"')}`;
  }
  function bowLine(S, c, w) {
    const side = q => `<g transform="scale(${q} 1)">${line(`M${f(S * .1)} ${f(-S * .08)} C${f(S * .3)} ${f(-S * .55)} ${f(S * .95)} ${f(-S * .6)} ${f(S * 1)} ${f(-S * .24)} C${f(S * 1.04)} ${f(S * .08)} ${f(S * .6)} ${f(S * .3)} ${f(S * .1)} ${f(S * .08)} M${f(S * .1)} 0 C${f(S * .4)} ${f(-S * .1)} ${f(S * .7)} ${f(-S * .36)} ${f(S * .98)} ${f(-S * .32)} M${f(S * .12)} ${f(-S * .03)} Q${f(S * .3)} ${f(-S * .2)} ${f(S * .5)} ${f(-S * .28)} M${f(S * .12)} ${f(S * .04)} Q${f(S * .35)} ${f(S * .06)} ${f(S * .5)} ${f(-S * .02)}
      M${f(S * .04)} ${f(S * .1)} C${f(S * .2)} ${f(S * .5)} ${f(S * .7)} ${f(S * .5)} ${f(S * .6)} ${f(S * 1)} C${f(S * .55)} ${f(S * 1.25)} ${f(S * .8)} ${f(S * 1.3)} ${f(S * .86)} ${f(S * 1.5)} L${f(S * .7)} ${f(S * 1.44)} L${f(S * .62)} ${f(S * 1.6)} C${f(S * .6)} ${f(S * 1.4)} ${f(S * .32)} ${f(S * 1.25)} ${f(S * .4)} ${f(S * .95)} C${f(S * .48)} ${f(S * .6)} ${f(S * .06)} ${f(S * .5)} ${f(-S * .04)} ${f(S * .12)}`, c, w)}</g>`;
    return side(1) + side(-1) + `<rect x="${f(-S * .11)}" y="${f(-S * .11)}" width="${f(S * .22)}" height="${f(S * .22)}" rx="${f(S * .06)}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  }
  function seal(R, c, txt, font = 'Cinzel') {
    let d = ''; const r = rng(5); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, q = R * (1 + .045 * Math.sin(a * 5) + .035 * Math.sin(a * 9 + 1)); d += (i ? 'L' : 'M') + f(Math.cos(a) * q) + ' ' + f(Math.sin(a) * q); }
    const g = uid('se'); return `<defs><radialGradient id="${g}" cx="36%" cy="30%" r="80%"><stop offset="0" stop-color="${tint(c, .3)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, .4)}"/></radialGradient></defs><g filter="url(#softshadow)">${path(d + 'Z', `url(#${g})`)}</g><circle r="${f(R * .74)}" fill="${shade(c, .14)}" stroke="${shade(c, .38)}" stroke-width="${f(R * .04)}"/><circle r="${f(R * .69)}" fill="none" stroke="${tint(c, .32)}" stroke-width="${f(R * .02)}"/>
      <text y="${f(R * .2)}" text-anchor="middle" font-family="${font}" font-size="${f(R * .56)}" fill="${tint(c, .42)}" stroke="${shade(c, .4)}" stroke-width="${f(R * .008)}">${txt}</text>`;
  }

  /* ---- creatures ---- */
  function bird(S, c, o = {}) { // small songbird in flight, facing right; c=[back,wing,belly,accent]
    const [bk, wg, be, ac] = c, a = uid('bi'), b = uid('bj');
    const feath = (n, L, a0, a1, col, col2) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), l = L * (.62 + .38 * Math.sin((.25 + t * .62) * Math.PI)); return G(-S * .02 * i, 0, a0 + (a1 - a0) * t, 1, path(petalPath(l, S * .075, .55), i % 2 ? col : col2, `stroke="${shade(col, .35)}" stroke-opacity=".45" stroke-width="${f(S * .006)}"`)); }).join('');
    return `<defs>${linGrad(a, [[0, shade(bk, .15)], [.5, bk], [1, ac]], -S * .5, 0, S * .5, 0)}${linGrad(b, [[0, be], [1, tint(be, .5)]], 0, S * .2, 0, -S * .1)}</defs>
      ${G(S * .02, -S * .06, 0, 1, feath(8, S * .72, 18, -62, shade(wg, .22), shade(wg, .1)))}
      ${G(-S * .42, S * .1, -112, 1, [-14, -5, 5, 14].map(q => G(0, 0, q, 1, path(petalPath(S * .5, S * .05, .3), wg, `stroke="${shade(wg, .35)}" stroke-width="${f(S * .006)}" stroke-opacity=".5"`))).join(''))}
      ${path(`M${f(-S * .5)} ${f(S * .12)} C${f(-S * .3)} ${f(-S * .1)} ${f(S * .1)} ${f(-S * .22)} ${f(S * .36)} ${f(-S * .2)} C${f(S * .54)} ${f(-S * .18)} ${f(S * .56)} ${f(0)} ${f(S * .42)} ${f(S * .06)} C${f(S * .2)} ${f(S * .2)} ${f(-S * .2)} ${f(S * .24)} ${f(-S * .5)} ${f(S * .12)}Z`, `url(#${a})`)}
      ${path(`M${f(-S * .3)} ${f(S * .15)} C${f(0)} ${f(S * .12)} ${f(S * .25)} ${f(-S * .04)} ${f(S * .5)} ${f(-S * .03)} C${f(S * .4)} ${f(S * .1)} ${f(S * .1)} ${f(S * .24)} ${f(-S * .3)} ${f(S * .15)}Z`, `url(#${b})`)}
      ${path(`M${f(S * .5)} ${f(-S * .11)} L${f(S * (o.beak || .72))} ${f(-S * .06)} L${f(S * .5)} ${f(-S * .04)}Z`, o.beakC || '#4b4036')}<circle cx="${f(S * .42)}" cy="${f(-S * .1)}" r="${f(S * .025)}" fill="#1e1a18"/><circle cx="${f(S * .428)}" cy="${f(-S * .108)}" r="${f(S * .008)}" fill="#fff"/>
      ${G(-S * .02, -S * .04, 0, 1, feath(9, S * .8, -6, -88, wg, tint(wg, .22)) + feath(6, S * .4, -4, -74, mix(wg, bk, .5), bk))}`;
  }
  function swan(S, c = ['#ffffff', '#e9d9d8', '#cbb4b4']) { // facing right, water line at y=0
    const a = uid('sw'), st = `stroke="${c[2]}" stroke-width="${f(S * .008)}"`;
    const fe = (x, y, rot, L, W) => G(x, y, rot, 1, path(petalPath(L, W, .5), `url(#${a})`, st) + line(`M0 ${f(-L * .1)} L0 ${f(-L * .8)}`, c[2], S * .004, 'opacity=".6"'));
    return `<defs>${linGrad(a, [[0, c[1]], [1, c[0]]], 0, 0, 0, -S * .5)}</defs>
      ${path(`M${f(-S * .62)} ${f(-S * .22)} C${f(-S * .5)} ${f(S * .06)} ${f(S * .3)} ${f(S * .08)} ${f(S * .44)} ${f(-S * .1)} C${f(S * .52)} ${f(-S * .24)} ${f(S * .38)} ${f(-S * .4)} ${f(S * .2)} ${f(-S * .38)} C${f(-S * .1)} ${f(-S * .36)} ${f(-S * .4)} ${f(-S * .2)} ${f(-S * .62)} ${f(-S * .22)}Z`, c[0], st)}
      ${path(`M${f(S * .2)} ${f(-S * .3)} C${f(S * .5)} ${f(-S * .42)} ${f(S * .2)} ${f(-S * .72)} ${f(S * .24)} ${f(-S * .96)} C${f(S * .28)} ${f(-S * 1.2)} ${f(S * .56)} ${f(-S * 1.18)} ${f(S * .6)} ${f(-S * 1)} C${f(S * .6)} ${f(-S * .92)} ${f(S * .5)} ${f(-S * .92)} ${f(S * .46)} ${f(-S * .99)} C${f(S * .38)} ${f(-S * 1.02)} ${f(S * .36)} ${f(-S * .88)} ${f(S * .42)} ${f(-S * .7)} C${f(S * .5)} ${f(-S * .5)} ${f(S * .6)} ${f(-S * .3)} ${f(S * .44)} ${f(-S * .1)} Z`, c[0], st)}
      ${path(`M${f(S * .55)} ${f(-S * 1.02)} L${f(S * .74)} ${f(-S * .88)} Q${f(S * .64)} ${f(-S * .86)} ${f(S * .54)} ${f(-S * .93)}Z`, '#d9785a')}${path(`M${f(S * .5)} ${f(-S * 1.03)} L${f(S * .6)} ${f(-S * 1.01)} L${f(S * .58)} ${f(-S * .94)}Z`, '#3a2f30')}<circle cx="${f(S * .485)}" cy="${f(-S * 1.045)}" r="${f(S * .014)}" fill="#3a2f30"/>
      ${fe(-S * .3, -S * .12, -74, S * .5, S * .09)}${fe(-S * .24, -S * .14, -62, S * .52, S * .1)}${fe(-S * .16, -S * .14, -50, S * .5, S * .1)}${fe(-S * .04, -S * .12, -60, S * .44, S * .1)}${fe(S * .06, -S * .12, -48, S * .42, S * .1)}${fe(S * .14, -S * .12, -66, S * .36, S * .1)}${fe(S * .2, -S * .1, -80, S * .32, S * .09)}`;
  }
  function teddy(S, c = ['#7c5434', '#a87850', '#cfa57a', '#f0d9b8']) { // sitting; origin = seat centre, S = height
    const g = uid('td'), h = uid('te'), k = S / 100;
    const E = (x, y, rx, ry, rot = 0, fill = `url(#${g})`) => `<ellipse cx="${f(x * k)}" cy="${f(y * k)}" rx="${f(rx * k)}" ry="${f(ry * k)}" transform="rotate(${rot} ${f(x * k)} ${f(y * k)})" fill="${fill}"/>`;
    let s = `<defs><radialGradient id="${g}" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="${c[2]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[0]}"/></radialGradient><radialGradient id="${h}" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="${tint(c[3], .3)}"/><stop offset="1" stop-color="${mix(c[3], c[2], .4)}"/></radialGradient>
      <filter id="fur${g}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".22 .16" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${f(S * .022)}" result="d"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .3 0 0 0 0 .17 0 0 0 0 .08 0 0 0 -2 1.05" result="t"/><feComposite in="t" in2="d" operator="in" result="tt"/><feMerge><feMergeNode in="d"/><feMergeNode in="tt"/></feMerge></filter></defs><g filter="url(#fur${g})">`;
    s += E(-19, -88, 8.5, 8.5) + E(19, -88, 8.5, 8.5) + E(-19, -87.5, 5, 5, 0, `url(#${h})`) + E(19, -87.5, 5, 5, 0, `url(#${h})`);
    s += E(0, -25, 22, 26) + E(0, -22, 14, 17, 0, `url(#${h})`);
    s += E(-24, -34, 8, 18, 28) + E(24, -34, 8, 18, -28);
    s += E(-19, -4, 14, 10, -14) + E(19, -4, 14, 10, 14) + E(-27, -4, 9.5, 11, -8) + E(27, -4, 9.5, 11, 8) + E(-28, -3.5, 5.5, 6.8, -8, `url(#${h})`) + E(28, -3.5, 5.5, 6.8, 8, `url(#${h})`);
    s += E(0, -67, 26, 23) + E(0, -60, 12, 9.5, 0, `url(#${h})`);
    s += '</g>';
    s += E(-10, -70, 2.4, 2.8, 0, '#2d1c12') + E(10, -70, 2.4, 2.8, 0, '#2d1c12') + E(-9.2, -71, .8, .9, 0, '#fff') + E(10.8, -71, .8, .9, 0, '#fff') + E(0, -63.5, 3.6, 2.6, 0, '#3a2417') + E(-1, -64.3, 1.1, .7, 0, '#8d6b57');
    s += line(`M0 ${f(-61 * k)} L0 ${f(-58 * k)} M${f(-5 * k)} ${f(-58 * k)} Q${f(-2.5 * k)} ${f(-55 * k)} 0 ${f(-58 * k)} Q${f(2.5 * k)} ${f(-55 * k)} ${f(5 * k)} ${f(-58 * k)}`, '#3a2417', S * .011) + E(-17, -62, 4.2, 2.8, 0, 'rgba(226,130,110,.35)') + E(17, -62, 4.2, 2.8, 0, 'rgba(226,130,110,.35)');
    return s;
  }
  function cloud(S, c = ['#cfe3ee', '#f7fbfd'], seed = 1) { // watercolour cloud
    const r = rng(seed), g = uid('cl'); let s = `<defs>${linGrad(g, [[0, c[1]], [.55, mix(c[1], c[0], .45)], [1, c[0]]], 0, -S * .45, 0, S * .2)}<filter id="w${g}" x="-15%" y="-25%" width="130%" height="150%"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="4" seed="${seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${f(S * .06)}" result="d"/><feGaussianBlur in="d" stdDeviation="${f(S * .004)}" result="e"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 2.6 0 0 0 -1.05" result="w"/><feComposite in="w" in2="e" operator="in" result="x"/><feMerge><feMergeNode in="e"/><feMergeNode in="x"/></feMerge></filter></defs><g filter="url(#w${g})">`;
    s += path([[-.5, .02, .17], [-.3, -.12, .22], [-.02, -.2, .27], [.26, -.1, .22], [.48, .03, .16], [.1, .04, .2], [-.2, .05, .18]].map(q => { const x = q[0] * S, y = q[1] * S, R = q[2] * S * (.95 + r() * .1); return `M${f(x - R)} ${f(y)} a${f(R)} ${f(R)} 0 1 0 ${f(2 * R)} 0 a${f(R)} ${f(R)} 0 1 0 ${f(-2 * R)} 0`; }).join(' '), `url(#${g})`, 'fill-rule="nonzero"');
    return s + '</g>';
  }
  const star5 = (R, k = .46) => 'M' + Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, q = i % 2 ? R * k : R; return `${f(Math.sin(a) * q)} ${f(-Math.cos(a) * q)}`; }).join('L') + 'Z';
  const spark = R => `M0 ${f(-R)} Q${f(R * .1)} ${f(-R * .1)} ${f(R * .7)} 0 Q${f(R * .1)} ${f(R * .1)} 0 ${f(R)} Q${f(-R * .1)} ${f(R * .1)} ${f(-R * .7)} 0 Q${f(-R * .1)} ${f(-R * .1)} 0 ${f(-R)}Z`;

  /* ---- one leaf of an ornate gate, hinge at x=0, opens to the right; w x h, base at y=0 ---- */
  function gate(w, h, c, lw) {
    const top = x => -h * (.7 + .3 * Math.pow(x / w, 1.6)); let s = ''; const g = uid('ga');
    s += `<defs>${linGrad(g, [[0, c[1]], [.5, c[2]], [1, c[0]]], 0, -h, w, 0)}</defs>`;
    const L = (d, k = 1) => line(d, c[0], lw * k * 1.35) + line(d, `url(#${g})`, lw * k) + line(d, '#fff', lw * k * .25, 'opacity=".7"');
    const nb = 7; for (let i = 0; i <= nb; i++) { const x = w * i / nb; s += L(`M${f(x)} 0 L${f(x)} ${f(top(x) + h * .06)}`, i % nb ? .7 : 1.9); if (i % nb) s += G(x, top(x) + h * .06, 0, 1, path(spark(h * .025), c[2], `stroke="${c[0]}" stroke-width="${f(lw * .3)}"`)); }
    let d = ''; for (let i = 0; i <= 24; i++) { const x = w * i / 24; d += (i ? 'L' : 'M') + f(x) + ' ' + f(top(x)); } s += L(d, 1.5);
    for (const y of [-h * .02, -h * .3, -h * .36]) s += L(`M0 ${f(y)} L${f(w)} ${f(y)}`, 1.1);
    const scr = (x, y, R, sx, sy) => G(x, y, 0, `${sx} ${sy}`, L(volute(R, 1.4), 1));
    for (const x of [w * .25, w * .75]) { for (const sx of [-1, 1]) for (const sy of [-1, 1]) s += scr(x, -h * .16, w * .11, sx, sy); s += G(x, -h * .16, 0, 1, `<circle r="${f(w * .035)}" fill="${c[2]}" stroke="${c[0]}" stroke-width="${f(lw * .4)}"/>`); }
    for (let i = 0; i < 7; i++) s += `<circle cx="${f(w * (i + .5) / 7)}" cy="${f(-h * .33)}" r="${f(w * .032)}" fill="none" stroke="${c[2]}" stroke-width="${f(lw * .9)}"/>`;
    for (const sx of [-1, 1]) { s += scr(w * .5, -h * .58, w * .17, sx, 1) + scr(w * .5, -h * .5, w * .13, sx, -1); }
    s += G(w * .5, -h * .54, 0, 1, Array.from({ length: 8 }, (_, i) => G(0, 0, i * 45, 1, path(petalPath(w * .08, w * .026, .6), c[2], `stroke="${c[0]}" stroke-width="${f(lw * .25)}"`))).join(''));
    // crest scrolls
    [[.18, .09], [.42, .11], [.7, .14]].forEach(([t, q]) => { const x = w * t; for (const sx of [-1, 1]) s += G(x, top(x) - lw, -Math.atan(.3 * 1.6 * h / w * Math.pow(t, .6)) * 57 * .8, `${sx} 1`, L(volute(w * q * .8, 1.3), .9)); });
    for (let i = 0; i < 3; i++) { const x = w * (.28 + i * .22), y = top(x) + h * .16; s += line(`M${f(x)} ${f(y)} l0 ${f(h * .05)}`, c[2], lw * .4) + G(x, y + h * .07, 0, 1, path(`M0 ${f(-h * .02)} L${f(h * .012)} 0 L0 ${f(h * .028)} L${f(-h * .012)} 0Z`, '#fff', `opacity=".85" stroke="${c[0]}" stroke-width="${f(lw * .25)}"`)); }
    return s;
  }
  window.A2 = { butterfly: A.butterfly, G, path, line, calla, anthurium, orchid, iris, tulip, bell, lilyValley, wisteria, lavender, flowerLine, sprigLine, bouquet, garland, ptsOn, curtain, swag, tail, velvet, paper, vign, lace, pearls, volute, acanthus, gilt, bow, bowLine, seal, bird, swan, teddy, cloud, star5, spark, gate };
})();

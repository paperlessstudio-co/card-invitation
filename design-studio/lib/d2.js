/* Designs 10–19. All artwork is original and drawn from code. */
(function () {
  const A = Art, X = A2, { G, path, line } = X, { mix, tint, shade, f, rng, leaf } = A, P = A.P, D = DESIGNS, serif = K.serif, lf = K.lf;
  const grd = (H, inner) => inner + A.grainRect(1000, H, .08);

  /* ============ 10. BLUE LACE GARDEN — wedding ============ */
  D[10] = { event: 'Majlis Perkahwinan', kicker: 'Majlis Perkahwinan', bg: '#c3d3d8', date: '2027-09-04', names: { a: 'Adib', b: 'Sofea', fa: 'Adib Rayyan', fb: 'Nur Sofea' },
    font: { name: "'Imperial Script'", caps: "'Cormorant SC'", body: serif, num: "'Cormorant SC'", kick: ["'Arizonia'", 46] }, k: { front: 158, video: 172, back: 70, vfull: 92, lh: .96, amp: .46, date: 66 }, txt: { ink: '#3c5563', accent: '#2f5165', soft: '#54788a', wm: '#3c5563', wmo: .5 }, dateStyle: 'line', txtIn: 'rise', music: { file: 'E03', T: 36 },
    panel: pan([510, [.215, .225], [.79, .755], [.58, .55]], [620, .1, .9, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', rx = b ? 366 : 300, ry = H * (b ? .44 : V ? .335 : .345), cy = H * (b ? .5 : .49), d = K.rect(500, cy, rx, ry, 12), w = b ? 40 : 84;
      let h = L(grd(H, K.fill(H, '#c6d5da') + K.stripes(H, '#b3c6cd', [[26, 30], [10, 22]], 5, 4, .9) + K.stripes(H, '#dbe6e8', [[4, 84]], 3, 8, .9)), { m: 'wipeD', d: 2 });
      h += L(K.lace(d, w, '#fff6ea', { sp: b ? 62 : 124 }), { m: 'bloom', t: .4, d: 2, f: 'softshadow' }) + L(K.card(d, '#fff6ec') + K.dots(K.off(d, -9), 13, 2.6, '#a9c0c8'), { m: 'bloom', t: .6, d: 1.8 });
      const g = ['#66773f', '#a9b377'], lv = [() => K.fern(190, '#7d8a4a'), () => K.twig(210, [['#77854a', '#b3bd82']], '#7d8a4c', 4, true), lf(150, 34, ...g), () => K.berry(170, '#93a05a', '#86924f', 4)],
        o = (sd, dr) => ({ R: 140, seed: sd, dir: dr, nLeaf: 15, leaves: lv, fill: [() => P.blossom(22, ['#fbe0c8', '#e9b45a'], 3), () => P.blossom(18, ['#f6c0c0', '#e9b45a'], 6), () => A.pod(13, '#c4cc8c', '#eef0cf', 4)], nFill: 12, mid: [() => K.carnation(48, ['#e8868d', '#fbd0cf'], 3), () => X.tulip(70, ['#f3cf6a', '#fbeab0'], 3), () => P.dahlia(50, ['#e3a3ab', '#fbe4e2'], 5), () => P.poppyx ? '' : K.poppy(44, ['#ec7f80', '#f9b9b0'], 7)], nMid: 7, focal: [[0, 0, P.peony(80, ['#f1d7bd', '#fffaf0'], 8)], [.72, -.35, K.hydrangea(50, ['#f0b5bb', '#f8d3d3', '#e79aa5'], 5)]] });
      const s = b ? .42 : .92; h += K.bq(L, b ? 910 : 846, H * (b ? .065 : V ? .165 : .125), s, 24, o(4, -20), { t: 1.7, d: 2.2 });
      h += K.bq(L, b ? 90 : 118, H * (b ? .94 : V ? .85 : .87), s * 1.02, -10, o(11, 10), { t: 1.9, d: 2.2 });
      // flower column climbing the left edge
      if (!b) { const up = G(0, 0, 0, 1, line(`M20 0 C-14 -150 30 -280 -6 -420`, '#7d8a4c', 5) + [[-14, -90, -50], [22, -150, 46], [-18, -220, -48], [20, -290, 42], [-6, -360, -30]].map(q => G(q[0], q[1], q[2], 1, leaf(120, 26, ...g))).join('') + G(20, -96, 8, 1, X.calla(130, ['#fdf5ea', '#f3dcc4', '#e9b45a'], 3)) + G(-6, -205, -12, 1, X.anthurium(112, ['#d9808b', '#f7bcbf', '#f3dc9a'], 2)) + G(26, -300, 0, 1, K.carnation(42, ['#e57c86', '#fbcbca'], 5)) + G(-16, -368, -8, 1, X.lavender(170, ['#c9a5c0', '#e3c6d8', '#b58ab0'], 3))); h += L(G(66, H * (V ? .82 : .82), 0, V ? 1.12 : .95, up), { m: 'growY', p: [66, H * .82], t: 2.1, d: 2, loop: 'sway', amp: 1.1, f: 'softshadow' });
        h += L(G(838, H * (V ? .25 : .23), 6, 1, line('M0 0 C26 90 -10 170 20 250', '#7d8a4c', 4) + [[8, 60, 130], [6, 110, 220], [2, 170, 140]].map(q => G(q[0], q[1], q[2], 1, leaf(84, 20, ...g))).join('') + G(20, 250, 175, 1, X.anthurium(92, ['#e58d95', '#fbcfcf', '#f3dc9a'], 4))), { m: 'dropY', p: [838, H * .23], t: 2.4, d: 2, loop: 'sway', amp: 1.6, f: 'softshadow' }); }
      const pk = ['#ee8a98', '#fbd4d6', '#d5566c']; h += K.fly(L, b ? 78 : 160, H * (b ? .06 : V ? .165 : .135), b ? 40 : 88, pk, -24, { t: 2.4, amp: 9, f: 'softshadow' }) + K.fly(L, b ? 922 : 836, H * (b ? .945 : V ? .8 : .83), b ? 40 : 82, pk, 24, { t: 2.8, amp: 9, sp: .9, f: 'softshadow' });
      return h;
    }, parts: [{ n: 16, speed: 24, sway: 46, spin: 20, html: K.petal(['#fbd0cf', '#ffffff', '#f3cf6a']), scale: [.6, 1.1], start: 2.4 }] };

  /* ============ 11. MAUVE CALLA LACE — wedding ============ */
  D[11] = { event: 'Majlis Perkahwinan', kicker: 'UTUSAN RAJA SEHARI', bg: '#c98fa6', date: '2027-09-18', names: { a: 'Luqman', b: 'Medina', fa: 'Luqman Hakim', fb: 'Medina Zahra' },
    font: { name: "'Italiana'", nameCss: 'text-transform:uppercase;letter-spacing:.03em', caps: "'Marcellus'", body: serif, num: "'Marcellus'", amp: "'Marcellus'" }, k: { front: 118, video: 126, back: 46, vfull: 60, lh: 1.1, amp: .34, date: 66 }, txt: { ink: '#4f5434', accent: '#454b2a', soft: '#6a7044', wm: '#4f5434', wmo: .48 }, dateStyle: 'bars', txtIn: 'soft', write: false, music: { file: 'W18', T: 35 },
    panel: pan([500, [.205, .225], [.8, .76], [.59, .555]], [600, .105, .895, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', rx = b ? 356 : 290, ry = H * (b ? .435 : V ? .325 : .34), cy = H * .5, d = K.rect(500, cy, rx, ry, 8), w = b ? 40 : 92;
      let h = L(K.fill(H, '#cb93aa') + K.shadowLeaves(H, ['#c5879f', '#d6a5b8', '#bd7f99', '#dcb0c1'], .75, 70, 5, 270) + K.leafGround(H, '#e6c0cf', .28, 26, 9, 260), { m: 'zoom', d: 3 });
      h += L(K.lace(d, w, '#fbeedb', { sp: b ? 60 : 128 }), { m: 'bloom', t: .4, d: 2, f: 'softshadow' }) + L(K.card(d, '#fdf0da') + K.dots(K.off(d, -8), 13, 2.8, '#c98fa6'), { m: 'bloom', t: .6, d: 1.8 });
      const g = ['#5f6d35', '#a9b06a'], cw = ['#fdfcf4', '#eceacb', '#e2c258'], hy = ['#8e9a52', '#aab571', '#c4cc92'], wr = ['#e4e2c8', '#ffffff'];
      const pear = `${path('M0 -46 C14 -46 16 -26 22 -8 C34 22 20 44 0 44 C-20 44 -34 22 -22 -8 C-16 -26 -14 -46 0 -46Z', '#b9bd6c', 'stroke="#7f8640" stroke-width="1.4"')}${path('M-12 -8 C-22 14 -14 34 -4 38 C-14 20 -12 4 -6 -14Z', '#e4e4ac', 'opacity=".7"')}${line('M0 -46 Q4 -58 12 -64', '#75602f', 4)}`;
      const col = G(0, 0, 0, 1, line('M0 40 C-20 -200 20 -520 6 -860', '#8a9350', 5)
        + [[-10, -40, -60], [12, -110, 64], [-12, -200, -58], [10, -330, 50], [-8, -450, -52], [12, -560, 52], [-6, -700, -40], [10, -790, 40]].map(q => G(q[0], q[1], q[2], 1, leaf(130, 32, ...g))).join('')
        + G(-16, -720, -14, 1.1, X.calla(170, cw, 2)) + G(22, -560, 12, 1.05, X.calla(170, cw, 3)) + G(-20, -470, -10, 1, X.calla(150, cw, 4))
        + G(-10, -330, 0, 1, K.hydrangea(66, hy, 3)) + G(34, -245, 0, 1, X.orchid(50, ['#ffffff', '#e8e4c4', '#d9bf55'], 4)) + G(-14, -120, 0, 1, K.hydrangea(80, hy, 6)) + G(36, 0, 0, 1, P.rose(62, wr, 4)) + G(-26, 20, 0, 1, X.orchid(44, ['#ffffff', '#e8e4c4', '#d9bf55'], 6)));
      const k = b ? .5 : V ? 1.16 : 1.02, y0 = H * (b ? .945 : V ? .87 : .885), x = b ? 60 : 82;
      [[x, 1], [1000 - x, -1]].forEach(([X0, e], i) => { h += L(G(X0, y0, 0, `${e * k} ${k}`, col), { m: 'growY', p: [X0, y0 + 40], t: 1.2 + i * .25, d: 2.6, loop: 'sway', amp: .7, f: 'softshadow' }); });
      // foot garland with pears, top sprig of seed heads
      const gy = H * (b ? .965 : V ? .905 : .925), dg = `M${b ? 120 : 170} ${gy - 20} Q500 ${gy + (b ? 24 : 60)} ${b ? 880 : 830} ${gy - 20}`; h += L(K.vine(dg, { sp: b ? 40 : 46, st: '#8a9350', w: 3, lf: () => leaf(b ? 38 : 64, b ? 11 : 18, ...g) }) + (b ? '' : G(292, gy + 2, -10, 1, pear) + G(708, gy + 2, 10, '-1 1', pear) + G(224, gy + 16, 0, 1, P.blossom(34, ['#ffffff', '#d9bf55'], 3)) + G(776, gy + 16, 0, 1, P.blossom(34, ['#ffffff', '#d9bf55'], 5))), { m: 'fade', t: 2.2, loop: 'sway', amp: .5, f: 'softshadow' });
      const ty = H * (b ? .03 : V ? .115 : .07), dt = `M${b ? 260 : 260} ${ty + 30} Q500 ${ty - (b ? 20 : 50)} 740 ${ty + 30}`; h += L(K.vine(dt, { sp: 44, st: '#8a9350', w: 3, lf: () => leaf(b ? 34 : 56, b ? 10 : 16, ...g), bl: i => A.pod(b ? 9 : 14, '#c4cc92', '#f1f2d8', i + 2), every: 1.6, jit: 26 }), { m: 'fade', t: 2, loop: 'sway', amp: .5, f: 'softshadow' });
      return h;
    }, parts: [{ n: 18, speed: 22, sway: 50, spin: 16, html: K.petal(['#fdf6e6', '#ffffff', '#e6c0cf']), scale: [.6, 1.1], start: 2.2 }] };

  /* ============ 12. ROSE SWIRL LACE — wedding ============ */
  D[12] = { event: 'Majlis Perkahwinan', kicker: 'RAIKAN CINTA', bg: '#c4627a', date: '2027-10-02', names: { a: 'Harith', b: 'Alesya', fa: 'Harith Danial', fb: 'Alesya Batrisyia' }, cover: 'mono', mono: K.mono('H', 'A', "'Monsieur La Doulaise'", "'Monsieur La Doulaise'", { ax: -.26, ay: .7, as: .74, bx: .26, by: .82, bs: .74, h: .98 }),
    font: { name: "'Cinzel'", nameCss: 'letter-spacing:.04em', caps: "'Cormorant SC'", body: serif, num: "'Cormorant SC'", amp: "'Cinzel'" }, k: { front: 74, video: 80, back: 32, vfull: 42, date: 62 }, txt: { ink: '#5d1626', accent: '#6d1023', soft: '#96334a', wm: '#6d1023', wmo: .46 }, dateStyle: 'line', txtIn: 'blur', write: false, music: { file: 'W20', T: 33 },
    panel: pan([460, [.235, .26], [.775, .74], [.595, .57]], [580, .115, .885, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', cy = H * .5, rx = b ? 352 : 312, ry = H * (b ? .43 : V ? .315 : .35), ol = K.se(500, cy, rx, ry, b ? 4.6 : 2.15);
      const RX = b ? 420 : 392, RY = H * (b ? .468 : V ? .385 : .425), out = K.poly(Array.from({ length: 360 }, (_, i) => { const a = i / 360 * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), e = 2 / 7, m = 1 + .02 * Math.cos(4 * a); return [500 + Math.sign(c) * Math.pow(Math.abs(c), e) * RX * m, cy + Math.sign(n) * Math.pow(Math.abs(n), e) * RY * m]; }));
      let h = L(K.crumple(H, '#c4627a', .34), { m: 'fade' });
      const cl = '#fbeef0', id = 'lc12';
      h += L(`<defs>${A.netPattern('np12', b ? 9 : 13, cl, .75, 1.3)}<mask id="${id}"><rect width="1000" height="${H}" fill="#fff"/><path d="${ol}" fill="#000"/></mask></defs><g mask="url(#${id})">${path(out, 'url(#np12)')}${line(K.off(out, -14), cl, 3)}${line(K.off(out, 0), cl, 2.4)}${line(K.off(out, b ? 12 : 22), cl, 3)}${X.ptsOn(K.off(out, b ? 6 : 11), b ? 14 : 22).map((z, i) => G(z.x, z.y, z.a - 90, 1, line(`M-${b ? 6 : 10} ${b ? 6 : 10} L0 -${b ? 6 : 10} L${b ? 6 : 10} ${b ? 6 : 10}`, cl, 1.8))).join('')}${line(K.scal(K.off(out, b ? 12 : 22), b ? 18 : 26, 1.1), cl, 2.4)}`
        + (b ? '' : [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => { const S = 150, sc = (x, y, r0, s, e = 1) => G(x, y, r0, `${s * e} ${s}`, line('M0 0 C20 -60 80 -70 92 -28 C98 0 66 10 60 -10 C58 -22 70 -28 76 -20', cl, 8) + [[18, -36, -50], [48, -58, -10], [84, -50, 40]].map(z => G(z[0], z[1], z[2], 1, path(A.petalPath(34, 10, .5), cl))).join('')); return G(500 + u * (RX - 62), cy + v * (RY - 66), 0, `${-u * .8} ${-v * .8}`, sc(8, 60, 0, 1.15) + sc(60, 10, 90, 1.15, -1) + sc(20, 170, 20, .8) + sc(170, 18, 70, .8, -1) + G(34, 34, -45, 1, X.star5 ? Array.from({ length: 6 }, (_, j) => G(0, 0, j * 60, 1, path(A.petalPath(26, 9, .8), cl))).join('') : '') + line('M10 240 Q18 150 60 110 M250 12 Q160 20 110 60', cl, 4)); }).join('')) + '</g>', { m: 'bloom', t: .3, d: 2.2, f: 'softshadow' });
      h += L(line(ol, cl, 10) + K.card(ol, '#fbf4f2'), { m: 'bloom', t: .7, d: 1.8 });
      const g = ['#4f6444', '#a3b38a'], wl = ['#ffffff', '#b9c987', '#b5733a'], lv = [lf(160, 34, ...g), () => K.twig(200, [['#7d9269', '#bccaa4']], '#7f8f63', 4, true), () => K.twig(170, [['#8a5a5f', '#c79a97']], '#86605c', 6), () => K.berry(180, '#e8efd2', '#8e9c6c', 5)], o = (sd, dr) => ({ R: 130, seed: sd, dir: dr, spread: 320, nLeaf: 16, leaves: lv, fill: [() => P.blossom(20, ['#ffffff', '#dfc563'], 3), () => P.rose(22, ['#d99aa5', '#f8dadd'], 6)], nFill: 11, mid: [() => P.anemone(40, ['#ffffff', '#c9a63e'], 4), () => K.lilies(62, wl, 5), () => P.rose(38, ['#e9d8cf', '#fffaf5'], 7)], nMid: 5, focal: [[-.1, .1, K.lilies(104, wl, 3)]] });
      const s = b ? .44 : .95, x = b ? 88 : 138, y = H * (b ? .07 : V ? .23 : .215), am = ['#7a3342', '#a8586a'];
      if (!b) h += L(G(x + 6, y + 30, 0, 1, K.amar(6, 270, 130, am, 9, 4)), { m: 'dropY', p: [x, y], t: 2, d: 2.4, loop: 'sway', amp: 1.2, f: 'softshadow' }) + L(G(880, H * (V ? .805 : .84), 0, 1, K.amar(6, 210, 150, am, 9, 8)), { m: 'dropY', p: [880, H * .84], t: 2.2, d: 2.4, loop: 'sway', amp: 1.2, f: 'softshadow' });
      h += K.bq(L, x, y, s, -14, o(4, -10), { t: 1.6, d: 2.2 }) + K.bq(L, 1000 - x, H * (b ? .935 : V ? .79 : .82), s, 14, o(8, 100), { t: 1.9, d: 2.2 });
      if (!b) h += L(G(900, H * (V ? .7 : .7), -6, 1, K.twig(270, [['#5b7050', '#aebd96']], '#7f8f63', 5, true) + [[-10, -90], [30, -150], [2, -210]].map((z, i) => G(z[0], z[1], 0, 1, P.blossom(30 - i * 4, ['#eaa9b8', '#f0d79a'], i + 3))).join('')), { m: 'growY', p: [900, H * .7], t: 2.3, d: 2, loop: 'sway', amp: 1.3, f: 'softshadow' });
      return h;
    }, parts: [{ n: 18, speed: 26, sway: 48, spin: 20, html: K.petal(['#ffffff', '#f8dadd']), scale: [.6, 1.1], start: 2.2 }] };

  /* ============ 13. BERRY MEADOW LACE — wedding ============ */
  D[13] = { event: 'Majlis Perkahwinan', kicker: 'SELAMAT PENGANTIN BARU', bg: '#6b2746', date: '2027-10-23', names: { a: 'Naqib', b: 'Humaira', fa: 'Naqib Irham', fb: 'Humaira Insyirah' },
    font: { name: "'Pinyon Script'", caps: "'Tenor Sans'", body: "'Lora'", num: "'Tenor Sans'", amp: "'Tenor Sans'" }, k: { front: 128, video: 138, back: 56, vfull: 72, lh: 1.22, amp: .3, date: 62, split: 25 }, and: 'dan', kicker: 'RAJA SEHARI', txt: { ink: '#4d2b22', accent: '#5a2f1f', soft: '#84414f', wm: '#5a2f1f', wmo: .46 }, dateStyle: 'dots', txtIn: 'rise', music: { file: 'W04', T: 36 },
    panel: pan([500, [.2, .215], [.8, .76], [.58, .55]], [600, .1, .9, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', rx = b ? 356 : 300, ry = H * (b ? .438 : V ? .325 : .345), cy = H * .5, d = K.rect(500, cy, rx, ry, 10), w = b ? 40 : 88;
      let h = L(X.velvet(1000, H, ['#4f1932', '#6b2746', '#7d3454']) + X.vign(1000, H, '#35091f', .4), { m: 'fade' });
      h += L(K.lace(d, w, '#fffdfb', { style: 'swirl', sp: b ? 40 : 76, lw: b ? 2.4 : 4.2 }), { m: 'bloom', t: .3, d: 2, f: 'softshadow' }) + L(K.card(d, '#f8f6f2', { op: .16, fr: .03 }), { m: 'bloom', t: .6, d: 1.8 });
      const g = ['#3f6a34', '#93b85c'], yel = ['#f5c21f', '#b4641c'], pk = ['#e2629a', '#f3cf55'], lv = [lf(140, 30, ...g), () => K.fern(170, '#5c8a45'), () => K.twig(170, [['#5a8a4c', '#a9cc7c']], '#6b8f4c', 4)], fl = [() => P.cosmos(46, ['#e2508c', '#f3c33c'], 3), () => P.daisy(42, yel, 4), () => P.blossom(34, ['#f3b12f', '#a8541a'], 5), () => K.poppy(38, ['#f0a52c', '#fbd66b'], 6), () => P.blossom(24, ['#8f79c9', '#f3cf55'], 7)];
      const o = (sd, dr, big) => ({ R: 140, seed: sd, dir: dr, nLeaf: 14, leaves: lv, fill: [() => P.blossom(20, ['#f59ac0', '#f3cf55'], 3), () => P.star(24, ['#7f93d6', '#f3cf55'], 5), () => P.daisy(20, yel, 7)], nFill: 11, mid: fl, nMid: 7, focal: [[0, 0, big]] });
      const s = b ? .44 : .92, T = H * (b ? .065 : V ? .165 : .125), B = H * (b ? .94 : V ? .85 : .88);
      h += K.bq(L, b ? 908 : 838, T, s, 0, o(5, 20, P.cosmos(112, ['#f7c320', '#b4641c'], 9)), { t: 1.6, d: 2.2 }) + K.bq(L, b ? 92 : 150, B, s, 0, o(9, 200, P.cosmos(108, ['#ea7fae', '#f0ab35'], 6)), { t: 1.8, d: 2.2 });
      if (!b) { // meadow stems up the left, hanging blooms on the right
        const st = line('M0 0 C-30 -140 20 -280 -10 -430', '#6b8f4c', 5) + [[-16, -80, -52], [4, -150, 48], [-2, -240, -50], [2, -320, 44]].map(q => G(q[0], q[1], q[2], 1, leaf(112, 24, ...g))).join('') + G(20, -60, 10, 1, K.spike(270, ['#e2508c', '#f59ac0'], 4)) + G(-20, -150, 0, 1, P.daisy(46, yel, 3)) + G(-14, -300, 0, 1, K.poppy(42, ['#f0a52c', '#fbd66b'], 5)) + G(-8, -425, -10, 1, X.tulip(66, ['#f3a52c', '#fbd98a'], 4));
        h += L(G(70, H * .8, 0, V ? 1.15 : 1, st), { m: 'growY', p: [70, H * .8], t: 1.9, d: 2.2, loop: 'sway', amp: 1.1, f: 'softshadow' });
        const hg = line('M0 0 C40 90 -20 220 16 380', '#6b8f4c', 5) + [[14, 60, 130], [6, 130, 230], [-4, 200, 120], [2, 280, 225]].map(q => G(q[0], q[1], q[2], 1, leaf(110, 26, ...g))).join('') + G(26, 90, 0, 1, P.cosmos(40, pk, 3)) + G(-14, 170, 0, 1, K.poppy(36, ['#f3c33c', '#fbe59a'], 4)) + G(-8, 290, 0, 1, P.blossom(50, ['#f3a21f', '#8f3f12'], 5)) + G(40, 350, 0, 1, P.blossom(44, ['#f7b733', '#8f3f12'], 7));
        h += L(G(902, H * (V ? .22 : .19), 0, V ? 1.15 : 1, hg), { m: 'dropY', p: [902, H * .19], t: 2.1, d: 2.2, loop: 'sway', amp: 1.2, f: 'softshadow' });
      }
      h += K.fly(L, b ? 84 : 176, H * (b ? .06 : V ? .19 : .165), b ? 38 : 84, ['#e2347f', '#f58fb8', '#2c1018'], -20, { t: 2.4, amp: 9, f: 'softshadow' }) + K.fly(L, b ? 916 : 800, H * (b ? .945 : V ? .8 : .835), b ? 36 : 70, ['#ee7f1c', '#f9c054', '#2c1a10'], 22, { t: 2.8, amp: 9, sp: .9, f: 'softshadow' });
      return h;
    }, parts: [{ n: 18, speed: 26, sway: 48, spin: 22, html: K.petal(['#f5c21f', '#f59ac0', '#ffffff']), scale: [.6, 1.1], start: 2.2 }] };

  /* ============ 14. OLIVE PEARL LILY — wedding ============ */
  D[14] = { event: 'Majlis Perkahwinan', kicker: 'DUA HATI, SATU CERITA', bg: '#7e8a5c', date: '2027-11-13', names: { a: 'Zafran', b: 'Liyana', fa: 'Zafran Hadi', fb: 'Liyana Safiyyah' },
    font: { name: "'Luxurious Script'", caps: "'Montserrat'", body: "'Cormorant Garamond'", num: "'Montserrat'", amp: "'Luxurious Script'" }, k: { front: 164, video: 178, back: 74, vfull: 98, lh: .9, amp: .5, date: 62, split: 27 }, txt: { ink: '#31485a', accent: '#1f4760', soft: '#5c6b3c', wm: '#31485a', wmo: .5 }, dateStyle: 'line', txtIn: 'side', music: { file: 'E12', T: 38 },
    panel: pan([430, [.27, .285], [.79, .75], [.6, .57]], [590, .11, .89, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', rx = b ? 366 : 324, ry = H * (b ? .438 : V ? .315 : .35), cy = H * .505, d = K.se(500, cy, rx, ry, b ? 4.6 : 2.25), w = b ? 34 : 60;
      let h = L(K.crumple(H, '#828e60', .36), { m: 'fade' });
      h += L(K.lace(d, w, '#fbf0dc', { style: 'eyelet', sp: b ? 48 : 78 }), { m: 'grow', p: [500, cy], t: .3, d: 2, f: 'softshadow' }) + L(path(d, '#fdf2de') + line(K.off(d, -8), '#e6d6b4', 2, 'stroke-dasharray="3 9" stroke-linecap="round"'), { m: 'bloom', t: .6, d: 1.8 });
      const pr = '#fbf4ea', R = b ? 7 : 12; h += L(K.string([[-20, H * .15], [b ? 230 : 470, -20, b ? 90 : 190, b ? 40 : 60]], R, pr), { m: 'drop', p: [200, 0], t: 1.2, d: 1.8, f: 'softshadow' }) + L(K.string([[1020, H * .84], [b ? 930 : 890, H * .88, -20, 10], [b ? 860 : 800, H * .955, 20, 50], [b ? 700 : 560, H * 1.02, -30]], R, pr), { m: 'rise', p: [900, H], t: 1.5, d: 1.8, f: 'softshadow' });
      const g = ['#4f6a3a', '#a9bf7c'], pl = ['#fbc6d3', '#dc6f93', '#8f3a3a'], lil = (S, sd) => P.lily(S, pl, sd, .86, sd * 31), lv = [lf(210, 34, ...g), lf(170, 28, '#5f7a48', '#b8cb90'), () => K.twig(190, [['#8a9a6c', '#c8d3a8']], '#8a9a68', 5)];
      const bunch = (sd, dr) => ({ R: 140, seed: sd, dir: dr, spread: 300, nLeaf: 12, leaves: lv, fill: [() => P.blossom(20, ['#fbe3e6', '#e8d27a'], 3), () => A.pod(13, '#dfe3b4', '#f6f6dc', 5)], nFill: 6, mid: [() => G(0, 0, 0, 1, X.tulip(76, ['#ee9ab2', '#fbdbe2'], 4))], nMid: 3, focal: [[.62, -.4, lil(100, 4)], [-.55, .42, lil(96, 7)], [0, 0, lil(122, 3)]] });
      const s = b ? .4 : .94, x = b ? 905 : 852; if (!b) h += L(G(890, H * (V ? .27 : .26), 0, 1, K.amar(6, 330, 80, ['#7c9a3c', '#a9c463'], 10, 5)), { m: 'dropY', p: [890, H * .26], t: 2, d: 2.4, loop: 'sway', amp: 1.2, f: 'softshadow' });
      h += K.bq(L, x, H * (b ? .07 : V ? .2 : .165), s, 0, bunch(4, 10), { t: 1.6, d: 2.2 }) + K.bq(L, b ? 95 : 160, H * (b ? .935 : V ? .82 : .85), s * 1.04, 180, { ...bunch(8, 20) }, { t: 1.8, d: 2.2 });
      if (!b) h += L(G(104, H * (V ? .72 : .74), -8, 1, line('M0 40 C-20 -80 20 -200 0 -320', '#8a9a68', 4) + [[-8, -40, -46], [6, -120, 42], [2, -200, -40]].map(q => G(q[0], q[1], q[2], 1, leaf(120, 20, ...g))).join('') + G(0, -300, 4, 1, X.tulip(92, ['#ee9ab2', '#fbdbe2'], 6)) + G(-34, -170, -22, 1, X.tulip(66, ['#fdf5e6', '#ffffff'], 3)) + G(38, -110, 24, 1, K.berry(110, '#e8c25a', '#8a9a68', 3))), { m: 'growY', p: [104, H * .76], t: 2.2, d: 2.2, loop: 'sway', amp: 1.2, f: 'softshadow' });
      const bf = ['#f08ba6', '#fcd6de', '#c0506e']; h += K.fly(L, b ? 90 : 208, H * (b ? .065 : V ? .24 : .21), b ? 40 : 84, bf, -26, { t: 2.4, amp: 9, f: 'softshadow' }) + K.fly(L, b ? 912 : 812, H * (b ? .93 : V ? .755 : .775), b ? 40 : 80, bf, 24, { t: 2.8, amp: 9, sp: .9, f: 'softshadow' });
      return h;
    }, parts: [{ n: 16, speed: 26, sway: 46, spin: 20, html: K.petal(['#fbd3dc', '#ffffff']), scale: [.6, 1.1], start: 2.4 }] };

  /* ============ 15. SWAN PROMENADE — wedding ============ */
  D[15] = { event: 'Walimatulurus', kicker: 'Walimatulurus', bg: '#f7ece8', date: '2027-11-27', names: { a: 'Safiyya', b: 'Airil', fa: 'Safiyya Husna', fb: 'Airil Zikri' },
    font: { name: "'Allura'", caps: "'Cormorant SC'", body: serif, num: "'Cormorant SC'", kick: ["'Allura'", 64], amp: "'Allura'" }, k: { front: 138, video: 150, back: 62, vfull: 66, lh: 1, amp: .5, date: 64, split: 23 }, txt: { ink: '#64748f', accent: '#5b7fae', soft: '#cf8699', wm: '#64748f', wmo: .5 }, dateStyle: 'line', txtIn: 'blur', music: { file: 'W25', T: 37 },
    panel: pan([490, [.2, .19], [.665, .625], [.51, .465]], [590, .1, .885, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', pk = ['#e3a3ac', '#f6cdd0', '#fdeaea'];
      let h = L(X.paper(1000, H, '#fbf3ee', .1, .02) + `<g opacity="${b ? .5 : .9}">${K.stripes(H, '#f5cfd2', [[12, 16]], 1, 3, .6)}</g>` + path(b ? K.rect(500, H * .5, 372, H * .445, 90) : `M170 ${H} V${H * .3} C170 ${H * .08} 830 ${H * .08} 830 ${H * .3} V${H}Z`, '#fffaf6', 'filter="url(#softshadow)"'), { m: 'fade' });
      const g = ['#6f8f5e', '#b9cf9f'], g2 = ['#8aa67a', '#cfdfba'];
      if (!b) { // lake seen through the arch
        const y = H * (V ? .72 : .735); h += L(`<defs><linearGradient id="lk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf6" stop-opacity="0"/><stop offset=".25" stop-color="#dbe6ee"/><stop offset="1" stop-color="#b9cbdd"/></linearGradient><filter id="lkb"><feGaussianBlur stdDeviation="16"/></filter></defs><g filter="url(#lkb)">` + Array.from({ length: 16 }, (_, i) => `<ellipse cx="${170 + i * 44}" cy="${y - 20 - 34 * Math.abs(Math.sin(i * 1.7))}" rx="${40 + 22 * Math.sin(i * 2.3)}" ry="${44 + 26 * Math.sin(i * 1.3)}" fill="${['#c9d9c2', '#d6dcec', '#dfe6d2', '#cfd3e8'][i % 4]}" opacity=".6"/>`).join('') + `</g><rect x="0" y="${y}" width="1000" height="${H - y}" fill="url(#lk)"/>` + Array.from({ length: 22 }, (_, i) => line(`M${150 + (i * 173) % 700} ${y + 60 + i * (H - y) / 26} q40 -8 90 0`, '#ffffff', 3, 'opacity=".55"')).join(''), { m: 'fade', t: .4, d: 2 });
        const cw = V ? 150 : 140, ch = H * (V ? .66 : .7); [90, 910].forEach((x, i) => h += L(G(x, H * .985, 0, 1, X.column(cw, ch, ['#eab4ba', '#fbe0e0', '#fff3f1'])), { m: 'rise', p: [x, H], t: .3 + i * .2, d: 1.8 }));
      }
      // hanging vine arch with ribbon
      const top = b ? H * .035 : H * (V ? .1 : .08), ar = b ? `M40 ${H * .16} C60 ${top} 300 ${top - 14} 500 ${top + 6} C700 ${top - 14} 940 ${top} 960 ${H * .16}` : `M20 ${H * .36} C40 ${H * .14} 260 ${top - 10} 500 ${top + 10} C740 ${top - 10} 960 ${H * .14} 980 ${H * .36}`, k = b ? .5 : 1;
      h += L(line(ar, pk[1], b ? 12 : 24) + line(ar, pk[2], b ? 5 : 10) + K.vine(ar, { sp: b ? 20 : 26, lf: i => leaf(56 * k, 21 * k, ...(i % 3 ? g : g2)), bl: i => P.blossom(17 * k, ['#fff3f1', '#f0c987'], i + 2), every: 3, jit: 30 * k }), { m: 'fade', t: .8, d: 2, f: 'softshadow' });
      const hangs = b ? [[60, .1, 120], [120, .075, 80], [880, .075, 80], [940, .1, 120]] : [[70, .235, 330], [130, .175, 260], [196, .14, 210], [268, .115, 150], [340, .1, 100], [660, .1, 100], [732, .115, 150], [804, .14, 210], [870, .175, 270], [930, .235, 350]];
      hangs.forEach(([x, y, len], i) => { const ln = len * (V ? 1.12 : 1), dv = `M0 0 Q${i % 2 ? 14 : -14} ${ln * .5} 0 ${ln}`; h += L(G(x, H * y, 0, 1, K.vine(dv, { sp: b ? 13 : 19, st: '#8aa67a', w: 2, lf: j => leaf((b ? 20 : 34), (b ? 9 : 15), ...(j % 3 ? g : g2)), up: 40, seed: i + 2 })), { m: 'dropY', p: [x, H * y], t: 1.1 + i * .12, d: 1.8, loop: 'sway', amp: 1.6, sp: .6, f: 'softshadow' }); });
      h += L(G(500, top + (b ? 2 : 6), 0, b ? .5 : 1.15, X.bow(96, pk, { tail: 1.2 })), { m: 'drop', p: [500, top], t: 1.6, loop: 'sway', amp: 1.3, f: 'softshadow' });
      if (!b) h += [[120, .3, -8], [880, .3, 8]].map(([x, y, r]) => L(G(x, H * y, r, .72, X.bow(80, pk, { tail: 1.7 })), { m: 'grow', p: [x, H * y], t: 2, loop: 'sway', amp: 2, f: 'softshadow' })).join('');
      // swan and pastel bank
      const or = (R, sd, c) => X.orchid(R, c || ['#e6cdf3', '#a978c9', '#f0b45a'], sd), lv = [lf(130, 34, ...g), lf(120, 24, ...g2), () => K.twig(150, [['#9ab38a', '#d3e2c2']], '#9aae84', 4, true)], o = (sd, dr) => ({ R: 130, seed: sd, dir: dr, nLeaf: 14, leaves: lv, fill: [() => P.blossom(22, ['#fff0f2', '#f0c987'], 3), () => P.star(24, ['#f8eec0', '#d9b25a'], 5), () => P.blossom(18, ['#cfdcf2', '#f0c987'], 6)], nFill: 11, mid: [() => or(50, 4), () => or(46, 6, ['#fbd3dc', '#e08aa2', '#f0c25a']), () => G(0, 30, 0, 1, X.anthurium(74, ['#e9a3ae', '#fbd9da', '#f3e2a4'], 3)), () => P.lily(52, ['#f8f0c4', '#dbe3a4', '#c98f5a'], 5)], nMid: 7, focal: [[0, 0, or(74, 3, ['#f9cfe0', '#d56f98', '#f3bd52'])]] });
      if (!b) { h += L(G(300, H * (V ? .885 : .9), 0, V ? 1.06 : .98, X.swan(380, ['#ffffff', '#efe6ea', '#cdbfcb']) + G(150, -170, 12, .5, X.bow(60, pk, { tail: 1.8 }))), { from: { x: -420, o: 0 }, t: 1.4, d: 4.2, loop: 'bob', amp: 4, f: 'softshadow' });
        h += K.bq(L, 850, H * (V ? .85 : .86), 1.08, 0, o(5, -20), { t: 1.8, d: 2.2 }) + K.bq(L, 640, H * .955, .8, 0, o(9, 0), { t: 2, d: 2 }) + K.bq(L, 90, H * .95, .86, 0, o(12, 10), { t: 2.2, d: 2 });
        h += L(G(70, H * (V ? .8 : .82), 0, 1.1, X.lilyValley(210, '#fbd3dc', '#e58aa0', '#8aa67a', 1)), { m: 'growY', p: [70, H * .82], t: 2.2, loop: 'sway', amp: 1.4, f: 'softshadow' });
        h += L([380, 470, 540].map((x, i) => G(x, H + 6, -8 + i * 8, 1, X.lilyValley(130 - i * 14, '#e6eefb', '#a9bfe0', '#8aa67a', i % 2 ? -1 : 1))).join('') + Array.from({ length: 16 }, (_, i) => G(320 + i * 22, H + 10, -30 + i * 4, 1, leaf(80, 13, ...g2))).join(''), { m: 'growY', p: [460, H], t: 2.4, loop: 'sway', amp: .9, f: 'softshadow' });
      } else { h += K.bq(L, 90, H * .935, .46, 0, o(5, 10), { t: 1.8 }) + K.bq(L, 910, H * .935, .46, 0, o(9, -10), { t: 2 }) + L(G(500, H * .985, 0, .34, X.swan(300, ['#ffffff', '#efe6ea', '#cdbfcb'])) + '', {}); }
      if (!b) h += K.fly(L, 740, H * .66, 30, ['#e9a3ae', '#fdeaea', '#fff'], 20) + K.fly(L, 236, H * .5, 24, ['#a9bfe0', '#eef3fb', '#fff'], -20, { sp: 1 });
      return h;
    }, parts: [{ n: 18, speed: 22, sway: 48, spin: 18, html: K.petal(['#f6cdd0', '#ffffff', '#e6cdf3']), scale: [.6, 1.1], start: 2.4 }] };

  /* ============ 16. BUNNY CAKE DAY — birthday girl ============ */
  const hb = { fur: ['#7d6048', '#a88a6c', '#cdb294', '#f4e8d8'] };
  D[16] = { badge: (z, c) => `<svg width="${z * 3}" height="${z * .7}" viewBox="-90 -21 180 42" style="display:block;margin:0 auto">${[[-52, 9, -14], [0, 15, 0], [52, 9, 14]].map(q => G(q[0], 0, q[2], 1, path(X.heart(q[1]), c))).join('')}</svg>`, event: 'Majlis Hari Jadi', kicker: 'Selamat Hari Jadi', bg: '#f7f3ea', date: '2027-09-25', names: { a: 'Aleesya', fa: 'Aleesya Maryam' }, content: K.bday(true),
    font: { name: "'Style Script'", caps: "'Patrick Hand'", body: "'Patrick Hand'", num: "'Patrick Hand'", it: "'Patrick Hand'", itStyle: 'normal', kick: ["'Caveat Brush'", 62] }, k: { bk: 1.12, front: 196, video: 206, back: 104, vfull: 122, lh: .95, date: 78 }, txt: { ink: '#6f7d58', accent: '#728256', soft: '#cf6f58', wm: '#a65a52', wmo: .5 }, dateStyle: 'line', txtIn: 'rise', music: { file: 'b1', T: 33 },
    panel: pan([500, [.215, .24], [.65, .632], [.475, .485]], [600, .1, .845, .47]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', rx = b ? 372 : 344, ry = H * (b ? .44 : V ? .315 : .36), cy = H * (b ? .485 : V ? .465 : .455), d = K.off(K.se(500, cy, rx, ry, b ? 4.4 : 2.3), t => 11 * Math.cos(t * Math.PI * 2 * 8)), w = b ? 34 : 54;
      let h = L(K.fill(H, '#faf6ed') + K.wallpaper(H, ['#eab9b4', '#a9b58e'], .75, 3, b ? 84 : 98) + A.grainRect(1000, H, .1), { m: 'fade' });
      const id = 'gg16'; h += L(`<clipPath id="${id}"><path d="${K.off(d, w)}"/></clipPath>` + path(K.off(d, w + 8), '#fffdfa') + path(K.off(d, w), '#fdeeee') + `<g clip-path="url(#${id})">${K.gingham(H, ['#f2aeb4', '#f2aeb4'], b ? 15 : 22)}</g>` + line(K.off(d, w), '#eda9b0', 2.4), { m: 'bloom', t: .3, d: 1.8, f: 'softshadow' }) + L(path(d, '#f9d3d5') + line(d, '#fffdfa', 9) + line(K.off(d, -12), '#eda9b0', 2, 'stroke-dasharray="8 8"') + A.grainRect(0, 0, .1), { m: 'bloom', t: .5, d: 1.8 });
      const k = b ? .44 : V ? 1.06 : .98, y = b ? H * .985 : cy + ry + (V ? 150 : 128), x = b ? 445 : 408;
      h += L(G(x, y, 0, k, X.bunny(400, { ...hb, dress: ['#cf8a92', '#f5c3c8', '#fdeaea'], print: '#fff6ee', hold: '', crown: true, crownC: ['#d9788f', '#fbd5dc'], tilt: -4, floral: true })), { m: 'rise', p: [x, y], t: 1.4, d: 1.6, loop: 'sway', amp: 1.1, f: 'softshadow' });
      h += L(G(b ? 566 : 640, y, 0, b ? .4 : V ? .92 : .86, X.cake(270, ['#f7c5ce', '#fff6e4', '#e2879a'], 3)), { m: 'rise', p: [640, y], t: 1.8, d: 1.6, f: 'softshadow' });
      const lv = [lf(90, 24, '#7f8f62', '#bccb9c'), () => K.twig(100, [['#93a274', '#cbd6ae']], '#8c9a70', 4, true)], o = sd => ({ R: 88, seed: sd, nLeaf: 10, leaves: lv, fill: [() => P.blossom(18, ['#ffffff', '#f3c75c'], 3)], nFill: 7, mid: [() => P.rose(32, ['#e59aa2', '#fce0e0'], 4), () => K.carnation(32, ['#e2909a', '#fcdcdc'], 6)], nMid: 5, focal: [[0, 0, P.peony(46, ['#e59aa2', '#fdeaea'], 6)]] });
      h += K.bq(L, b ? 88 : 146, b ? H * .94 : y - 10, b ? .5 : .95, 0, o(4), { t: 2 }) + K.bq(L, b ? 912 : 880, b ? H * .94 : y - 6, b ? .5 : .84, 0, o(8), { t: 2.2 });
      h += L(G(500, cy - ry - w * .8, 0, b ? .5 : .92, X.polkaBow(88, ['#cf8a92', '#f3b4bb', '#fdeaea'], '#fffaf4', { tail: 1.05 })), { m: 'drop', p: [500, cy - ry - w], t: 1.5, loop: 'sway', amp: 1.8, f: 'softshadow' });
      if (!b) h += K.fly(L, 856, cy - ry * .66, 32, ['#e59aa2', '#fdeaea', '#fff'], 22, { amp: 20 }) + K.fly(L, 140, cy - ry * .4, 26, ['#a9b58e', '#eef2df', '#fff'], -20, { amp: 20, sp: 1 });
      return h;
    }, parts: [{ n: 24, speed: 34, sway: 34, spin: 60, html: K.conf(['#f2aeb4', '#a9b58e', '#f6dc9a', '#ffffff', '#cf6f58']), scale: [.6, 1.1], start: 1.6 }] };

  /* ============ 17. LITTLE FAIRY SCALLOP — birthday girl ============ */
  D[17] = { badge: (z, c) => `<svg width="${z * 3}" height="${z * .7}" viewBox="-90 -21 180 42" style="display:block;margin:0 auto">${[[-52, 9, -14], [0, 15, 0], [52, 9, 14]].map(q => G(q[0], 0, q[2], 1, path(X.heart(q[1]), c))).join('')}</svg>`, event: 'Majlis Hari Jadi', kicker: 'Jom raikan si manja kami', bg: '#f3f0ea', date: '2027-10-09', names: { a: 'Marissa', fa: 'Marissa Sofea' }, content: K.bday(true, { lead: 'Jemput ke parti kecil si pari-pari!', closing: 'JUMPA NANTI!' }),
    font: { name: "'Chewy'", caps: "'Special Elite'", body: "'Courier Prime'", num: "'Special Elite'", it: "'Special Elite'", itStyle: 'normal', kick: ["'Special Elite'", 34, 'padding-left:24px'] }, k: { cz: 23, bk: 1, front: 122, video: 132, back: 62, vfull: 76, lh: 1.15, date: 66 }, txt: { ink: '#a2525c', accent: '#d5705c', soft: '#b0606a', wm: '#a2525c', wmo: .46 }, dateStyle: 'dots', txtIn: 'drop', music: { file: 'b1', T: 33 },
    panel: pan([500, [.26, .275], [.72, .705], [.5, .515]], [600, .115, .865, .48]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', rx = b ? 366 : 344, ry = H * (b ? .425 : V ? .315 : .35), cy = H * (b ? .495 : V ? .5 : .505), d = K.se(500, cy, rx, ry, b ? 4.4 : 2.1), w = b ? 30 : 62;
      let h = L(X.paper(1000, H, '#f8f5ef', .09, .03) + K.stripes(H, '#a9adb8', [[7, 6], [7, 62]], .8, 3, .85) + K.stripes(H, '#d5d6dc', [[3, 79]], .6, 5), { m: 'wipeD', d: 1.8 });
      h += L(path(K.scal(d, b ? 62 : 104, 1.02, w), '#e3bd93') + line(K.scal(d, b ? 62 : 104, 1.02, w - 9), '#f3dcbf', 2.4, 'stroke-dasharray="9 9"'), { m: 'grow', p: [500, cy], t: .3, d: 1.8, f: 'softshadow' }) + L(path(d, '#f6c6ca') + line(K.off(d, -13), '#fff1ef', 2.6, 'stroke-dasharray="14 10"'), { m: 'bloom', t: .7, d: 1.6 });
      h += L(X.bunting(H * (b ? .012 : V ? .05 : .03), b ? 26 : 48, 11, ['#f1d3cd', '#e9d5b4', '#e3a9a9', '#f5ebe0', '#d9c0a4'], { sp: b ? 74 : 96 }), { m: 'drop', p: [500, 0], t: 1, d: 1.5, loop: 'sway', amp: .6, f: 'softshadow' });
      h += L(G(b ? 92 : 156, H * (b ? .105 : V ? .275 : .24), -12, b ? .5 : .95, X.fairy(330, { dress: ['#cf8a92', '#f5c3c8', '#fdeaea'], wing: '#f3ead6' })), { from: { x: -200, y: -160, o: 0, r: -20 }, t: 1.6, d: 2.6, loop: 'fly', amp: 14, f: 'softshadow' });
      // crown, cake and gifts
      const crown = S => path(`M${-S} 0 L${-S * 1.1} ${-S * .85} L${-S * .5} ${-S * .35} L0 ${-S * 1.1} L${S * .5} ${-S * .35} L${S * 1.1} ${-S * .85} L${S} 0 Q0 ${S * .22} ${-S} 0Z`, '#f3d28a', `stroke="#c99a4c" stroke-width="2"`) + [[-1.1, -.88], [0, -1.14], [1.1, -.88]].map(q => `<circle cx="${q[0] * S}" cy="${q[1] * S}" r="${S * .12}" fill="#fff3f2" stroke="#e3a9a9" stroke-width="1.6"/>`).join('') + [-.55, 0, .55].map(x => G(x * S, -S * .12, 0, 1, path(X.heart(S * .13), '#d5705c'))).join('');
      if (!b) h += L(G(712, cy - ry * .78, 14, 1, crown(44)), { m: 'drop', p: [712, cy - ry * .78], t: 2.2, loop: 'bob', amp: 5, f: 'softshadow' });
      const y = b ? H * .985 : cy + ry + (V ? 150 : 128); h += L(G(b ? 500 : 520, y, 0, b ? .42 : 1, X.cake(250, ['#f6c6ca', '#fff6ea', '#d5705c'], 3)), { m: 'rise', p: [520, y], t: 1.7, d: 1.6, f: 'softshadow' });
      h += L(G(b ? 90 : 210, y, -3, b ? .48 : 1, X.gift(130, '#f1b9bd', ['#b0606a', '#fff1ef'])) + G(b ? 146 : 326, y + 6, 4, b ? .48 : 1, X.gift(92, '#e9cfa8', ['#a2525c', '#f6c6ca'])), { m: 'rise', p: [250, y], t: 2, d: 1.5, f: 'softshadow' }) + L(G(b ? 910 : 806, y, 3, b ? .48 : 1, X.gift(120, '#e3bd93', ['#a2525c', '#fff1ef'])) + G(b ? 850 : 690, y + 6, -4, b ? .48 : 1, X.gift(84, '#f8e3df', ['#d5705c', '#f1b9bd'])), { m: 'rise', p: [780, y], t: 2.2, d: 1.5, f: 'softshadow' });
      if (!b) h += L([[880, .2, 16], [842, .235, 10], [118, .76, 13], [900, .74, 11], [70, .5, 9], [932, .47, 9]].map(q => G(q[0], H * q[1], 0, 1, path(X.spark(q[2] * 1.5), '#e3bd93'))).join(''), { m: 'fade', t: 2.4, loop: 'twinkle' });
      return h;
    }, parts: [{ n: 26, speed: 12, sway: 26, dir: 'up', twinkle: 1.6, html: K.star('#f3d28a'), scale: [.4, .9] }] };

  /* ============ 18. ENVELOPE PARADE — birthday boy ============ */
  D[18] = { badge: (z, c) => `<svg width="${z * 3}" height="${z * .7}" viewBox="-90 -21 180 42" style="display:block;margin:0 auto">${[[-54, 10, -14], [0, 18, 0], [54, 10, 14]].map(q => G(q[0], 0, q[2], 1, path(X.star5(q[1], .5), '#e9b95c'))).join('')}</svg>`, event: 'Majlis Hari Jadi', kicker: 'Jemput datang ke', bg: '#dcd4f0', date: '2027-12-18', names: { a: 'Umar', fa: 'Umar Al-Fateh' }, content: K.bday(false, { lead: 'Ada kek, ada belon, ada kawan!' }), kicker: 'Majlis Hari Jadi',
    font: { name: "'Chewy'", caps: "'Patrick Hand'", body: "'Patrick Hand'", num: "'Chewy'", it: "'Patrick Hand'", itStyle: 'normal', kick: ["'Gaegu'", 58, 'font-weight:700'] }, k: { bk: 1.2, front: 196, video: 206, back: 84, vfull: 104, lh: 1.05, date: 80 }, txt: { ink: '#46618a', accent: '#e2963c', soft: '#2f5fa8', wm: '#46618a', wmo: .5 }, dateStyle: 'side', txtIn: 'drop', music: { file: 'b2', T: 36 },
    panel: pan([500, [.235, .225], [.625, .665], [.455, .475]], [630, .115, .85, .48]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', bn = ['#f8c9bf', '#aee0d2', '#e8e2f6', '#fbe7a8'];
      let h = L(K.fill(H, '#d9d0f0') + K.stripes(H, '#f1e9f8', [[40, 40]], 1.6, 3) + K.stripes(H, '#f6d9e4', [[5, 75]], 1, 4, .9) + A.grainRect(1000, H, .08), { m: 'wipeD', d: 1.6 });
      const ey = H * (V ? .715 : .7), eH = H - ey + 60, E1 = X.envelope(880, eH, '#8fbbd3', { flap: H * .14, inner: '#cfe3ee' });
      const word = (t, y0, dr, d) => X.bunting(0, 0, 0, bn, { d, sp: b ? 60 : 84, txt: t, ink: '#3f4a63', cord: '#efdc8c' });
      if (b) { const d = K.rect(500, H * .495, 392, H * .435, 26); h += L(path(K.off(d, 10), '#8fbbd3') + K.card(d, '#fdfdfb') + line(K.off(d, -14), '#aee0d2', 3, 'stroke-dasharray="12 10"'), { f: 'softshadow' }); h += L(word('HARI JADI', 0, 0, `M230 6 Q500 54 770 6`), { f: 'softshadow' }); }
      else {
        h += L(G(500, ey, 0, 1, E1.back), { m: 'rise', p: [500, H], t: .3, d: 1.4, f: 'softshadow' });
        const d = K.rect(500, H * (V ? .49 : .485), 316, H * (V ? .31 : .295), 18); h += L(K.card(d, '#fdfdfb') + line(K.off(d, -14), '#c8dcea', 2.6, 'stroke-dasharray="10 10"'), { from: { y: H * .5, o: 1 }, t: 1, d: 1.8, f: 'softshadow' });
        h += L(G(500, ey, 0, 1, E1.front), { m: 'rise', p: [500, H], t: .3, d: 1.4, f: 'softshadow' });
        h += L(word('SELAMAT', 0, 0, `M150 ${H * .02} Q500 ${H * .1} 850 ${H * .02}`), { m: 'drop', p: [500, 0], t: 1.2, loop: 'sway', amp: .8, f: 'softshadow' }) + L(word('HARI JADI', 0, 0, `M110 ${H * .085} Q500 ${H * .185} 890 ${H * .085}`), { m: 'drop', p: [500, 0], t: 1.5, loop: 'sway', amp: .8, sp: .6, f: 'softshadow' });
      }
      const y = b ? H * .985 : H * .965, k = b ? .42 : V ? 1.08 : .98, B = (x, yy, R, c, i) => L(G(x, yy, 0, 1, X.balloon(R, c, {})), { m: 'rise', p: [x, yy + R * 2], t: 1.8 + i * .2, loop: 'bob', amp: 9, sp: .8, f: 'softshadow' });
      if (!b) h += B(84, H * .66, 40, '#e98a83', 0) + B(930, H * .64, 38, '#8fc9a8', 2) + B(156, H * .59, 34, '#f3cf73', 3) + B(872, H * .565, 30, '#9fb8e6', 4);
      const an = [[b ? 70 : 170, L0 => X.giraffe(410)], [b ? 170 : 420, () => X.elephant(300)], [b ? 834 : 652, () => X.bunny(300, { hold: '', dress: ['#5b84ad', '#9cc0de', '#e2eef7'], sash: '#3f658c', top: '#9cc0de' })], [b ? 930 : 842, () => X.teddy(270)]];
      an.forEach(([x, fn], i) => { const el = fn(), ex = i === 2 ? G(0, -300 * .74, 6, 1, X.partyHat(62, '#f3cf73', '#e98a83')) : i === 3 ? G(0, -250, -4, 1, X.partyHat(60, '#8fc9a8', '#fff')) : ''; h += L(G(x, y, 0, k * (i === 3 ? .86 : 1), el + (i > 1 ? ex : '')), { m: 'rise', p: [x, y], t: 1.6 + i * .28, d: 1.4, loop: 'sway', amp: 1.3, sp: 1, f: 'softshadow' }); });
      if (!b) h += L(G(548, H * .985, 0, .74, X.cake(220, ['#aee0d2', '#fff6ea', '#e98a83'], 3)), { m: 'rise', p: [548, H], t: 2.8, d: 1.2, f: 'softshadow' });
      return h;
    }, parts: [{ n: 34, speed: 38, sway: 36, spin: 80, html: K.conf(['#f3cf73', '#e98a83', '#8fc9a8', '#9fb8e6', '#ffffff']), scale: [.6, 1.1], start: 1.4 }] };

  /* ============ 19. TEDDY STARRY SCALLOP — birthday boy ============ */
  D[19] = { badge: (z, c) => `<svg width="${z * 3}" height="${z * .7}" viewBox="-90 -21 180 42" style="display:block;margin:0 auto">${[[-54, 10, -14], [0, 18, 0], [54, 10, 14]].map(q => G(q[0], 0, q[2], 1, path(X.star5(q[1], .5), '#e9b95c'))).join('')}</svg>`, event: 'Majlis Hari Jadi', kicker: 'Hari jadi hero kecil kami', bg: '#8495b4', date: '2027-11-20', names: { a: 'Idris', fa: 'Idris Mikael' }, content: K.bday(false, { lead: 'Hero kecil kami makin besar!' }),
    font: { name: "'Caveat Brush'", caps: "'Quicksand'", body: "'Quicksand'", num: "'Quicksand'", it: "'Quicksand'", itStyle: 'normal', kick: ["'Patrick Hand'", 44] }, k: { bk: 1.06, front: 200, video: 212, back: 84, vfull: 104, lh: 1, date: 66 }, txt: { ink: '#4f6283', accent: '#5f84a8', soft: '#8a6a45', wm: '#4f6283', wmo: .5 }, dateStyle: 'dots', txtIn: 'soft', music: { file: 'b2', T: 36 },
    panel: pan([450, [.265, .3], [.7, .685], [.5, .515]], [600, .115, .855, .48]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', rx = b ? 366 : 340, ry = H * (b ? .425 : V ? .315 : .35), cy = H * (b ? .49 : V ? .49 : .485), d = K.se(500, cy, rx, ry, b ? 4.4 : 2.1), w = b ? 30 : 64, st = i => path(X.star5(i % 3 ? 11 : 17, .5), '#f3e3bd');
      let h = L(X.velvet(1000, H, ['#6f82a4', '#8596b6', '#9aaac6']) + K.grid(H, 150, 128, j => st(j), .85), { m: 'fade' });
      h += L(path(K.scal(d, b ? 62 : 108, 1.02, w), '#e0b88a') + line(K.scal(d, b ? 62 : 108, 1.02, w - 10), '#f4dfc0', 2.4, 'stroke-dasharray="9 9"'), { m: 'grow', p: [500, cy], t: .3, d: 1.8, f: 'liftshadow' }) + L(K.card(d, '#fdfbf6') + line(K.off(d, -14), '#b9c6d8', 2.8, 'stroke-dasharray="14 10"'), { m: 'bloom', t: .7, d: 1.6 });
      h += L(X.bunting(H * (b ? .012 : V ? .05 : .03), b ? 26 : 46, 11, ['#f3e3cb', '#d9b98f', '#eacfc0', '#c9a27a', '#fbf4e6'], { sp: b ? 74 : 96 }), { m: 'drop', p: [500, 0], t: 1, d: 1.5, loop: 'sway', amp: .6, f: 'softshadow' });
      const bs = [[-62, 46, 48], [62, 40, 48], [-34, -20, 50], [38, -30, 50], [0, 30, 54], [-84, -14, 40], [90, -16, 40], [4, -78, 44]], cl = ['#ecdcc0', '#f6ecd8', '#dcc19a', '#f1e1c6'], bx = b ? 916 : 812, by = H * (b ? .095 : V ? .245 : .235);
      h += L(G(bx, by, 0, b ? .42 : 1.05, bs.map(q => line(`M${q[0]} ${q[1] + q[2]} Q${q[0] * .4} 200 0 270`, '#8a6a45', 1.6)).join('') + bs.map((q, i) => G(q[0], q[1], 0, 1, X.balloon(q[2], cl[i % 4], { string: 0 }))).join('') + G(20, 6, 10, 1, path(X.star5(22, .5), '#f3d28a')) + G(0, 268, 0, .5, X.bow(46, ['#5f84a8', '#9dbbd6', '#e2edf6'], { tail: 1.2 }))), { m: 'rise', p: [bx, by + 280], t: 1.5, d: 1.8, loop: 'sway', amp: 2.4, f: 'softshadow' });
      const y = b ? H * .985 : cy + ry + (V ? 160 : 136), k = b ? .42 : V ? 1.05 : .98;
      h += L(G(b ? 92 : 190, y, 0, k, X.teddyStand(420)), { m: 'rise', p: [190, y], t: 1.6, d: 1.5, loop: 'sway', amp: 1.1, f: 'softshadow' });
      const nm = 'I'; h += L(G(b ? 200 : 402, y, -2, k, X.block(120, nm, ['#46618a', '#e2edf6'])), { m: 'rise', p: [402, y], t: 1.9, d: 1.3, f: 'softshadow' });
      const gf = [[0, 0, 128, '#c9a27a', ['#46618a', '#9dbbd6']], [132, 4, 112, '#a9825a', ['#7d8f5e', '#cfdab4']], [250, 0, 130, '#dcc19a', ['#5f84a8', '#e2edf6']], [66, -104, 92, '#e2c9a4', ['#a4604e', '#eacfc0']], [196, -96, 84, '#b88f64', ['#46618a', '#c9d8e8']]];
      h += L(G(b ? 818 : 566, y, 0, b ? .4 : V ? 1.04 : .96, gf.map(q => G(q[0], q[1], (q[0] % 7) - 3, 1, X.gift(q[2], q[3], q[4]))).join('')), { m: 'rise', p: [680, y], t: 2.2, d: 1.4, f: 'softshadow' });
      if (!b) h += L([[150, .24, 22], [90, .4, 15], [900, .52, 17], [118, .56, 12], [926, .66, 13]].map(q => G(q[0], H * q[1], q[2], 1, path(X.star5(q[2] * 1.5, .5), '#f3d28a', 'stroke="#d9b05f" stroke-width="2" stroke-linejoin="round"'))).join(''), { m: 'fade', t: 2.2, loop: 'twinkle' });
      return h;
    }, parts: [{ n: 28, speed: 12, sway: 26, dir: 'up', twinkle: 1.6, html: K.star('#f9e6b4'), scale: [.4, 1] }] };
})();

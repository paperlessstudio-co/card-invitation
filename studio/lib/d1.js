/* Designs 1–9. All artwork is original and drawn from code. */
(function () {
  const A = Art, X = A2, { G, path, line } = X, { mix, tint, shade, f, rng, leaf } = A, P = A.P, D = DESIGNS, serif = K.serif, lf = K.lf;
  const pf = "'Playfair Display'", play = { caps: pf, body: serif, num: pf };
  const dSab = { front: 1 };
  // panel helper: front/video box and back box
  const pan = (fx, bx) => (m, H) => { const q = m === 'back' ? bx : fx, v = m === 'video'; const y = z => Array.isArray(z) ? z[v ? 1 : 0] : z; return { x: 500 - q[0] / 2, w: q[0], top: H * y(q[1]), bot: H * y(q[2]), mid: H * y(q[3]) }; };
  window.pan = pan;

  /* ============ 1. GINGHAM CURLS — engagement ============ */
  D[1] = { event: 'Majlis Pertunangan', kicker: 'Majlis Pertunangan', bg: '#fdf7e6', date: '2027-07-03', names: { a: 'Suraya', b: 'Adli', fa: 'Suraya Nabila', fb: 'Adli Hakimi' }, content: K.eng(), cover: 'mono', mono: K.mono('S', 'A', "'Italiana'", "'Italiana'", { ax: -.16, ay: .62, as: .84, bx: .2, by: .96, bs: .84, extra: (z, c) => `<path d="M${-z * .5} ${z * .74} C${-z * .3} ${z * .98} ${-z * .1} ${z * .6} ${z * .16} ${z * .78}" fill="none" stroke="${c}" stroke-width="${z * .014}"/>` }),
    font: { ...play, name: pf, kick: ["'Rouge Script'", 58], amp: "'Rouge Script'" }, k: { front: 74, video: 80, back: 34, vfull: 46, date: 70 }, txt: { ink: '#6f6f26', accent: '#8b8a2a', soft: '#8b8a2a', wm: '#77761f', wmo: .5 }, dateStyle: 'line', txtIn: 'rise', write: false, music: { file: 'E06', T: 34 }, sep: null,
    panel: pan([560, [.17, .19], [.81, .77], [.6, .565]], [640, .085, .915, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', ol = '#a09c33', rx = b ? 418 : 392, ry = H * (b ? .452 : V ? .405 : .415), d = K.rect(500, H / 2, rx, ry, 46), wv = K.wavy(d, 14, 8, 1);
      let h = L(K.fill(H, '#fffbe9') + K.gingham(H, ['#f6cfe0', '#c3e0f2', '#dccdf0'], 50, '#c3cc58') + A.grainRect(1000, H, .08), { m: 'fade' });
      h += L(path(wv, '#ffffff'), { m: 'bloom', t: .3, d: 1.5, f: 'softshadow' });
      h += L(line(K.curls(d, b ? 118 : 128, b ? 15 : 19, 6), ol, b ? 7 : 9), { m: 'none', p: [500, H / 2] });
      // flower posies tucked into the scribble
      const s = b ? .5 : .86, lv = [lf(92, 22, '#7f8f3a', '#bccb6e'), () => K.twig(110, [['#93a04a', '#cbd68a']], '#8c9440', 4, true)], bl = ['#f7b9d2', '#fff0c0'], o = (sd, c1, c2) => ({ R: 88, seed: sd, nLeaf: 9, leaves: lv, fill: [() => P.blossom(20, [c2, '#f4c84a'], 3), () => P.daisy(22, ['#ffffff', '#f4c84a'], 4)], nFill: 8, mid: [() => P.cosmos(34, [c1, '#f4c84a'], 5), () => P.blossom(28, [c2, '#fff1b8'], 6)], nMid: 4, focal: [[0, 0, K.poppy(48, [shade(c1, .06), tint(c1, .2), '#8f9a3a'], 5)]] });
      const x = b ? 74 : 104, y = H * (b ? .945 : V ? .885 : .9);
      h += K.bq(L, x, y, s, -8, o(3, '#f29ac0', '#b9dcf4'), { t: 1.9 }) + K.bq(L, 1000 - x, y, s, 8, o(8, '#a9d0ef', '#e4cdf3'), { t: 2.2 });
      h += K.bq(L, 1000 - x * .92, H * (b ? .052 : V ? .11 : .1), s * .72, 150, o(5, '#d9b7ee', '#f8c5da'), { t: 2.4 });
      h += L(G(500, H * (b ? .046 : V ? .092 : .082), 0, b ? .5 : 1, X.bow(74, ['#c9789a', '#f4b7cf', '#fde2ec'], { tail: 1.15 })), { m: 'grow', p: [500, H * .085], t: 1.6, loop: 'sway', amp: 1.6, f: 'softshadow' });
      if (!b) h += K.fly(L, 178, H * .2, 26, ['#f29ac0', '#fde0ea', '#fff'], -24) + K.fly(L, 838, H * .6, 22, ['#8fc0e6', '#dff0fb', '#fff'], 20, { sp: .9 });
      return h;
    }, motion(TL) { TL.drawable('#L2'); TL.add('#L2', .7, 3.4, { draw: 0 }, { draw: 1 }, 'inout'); }, parts: [{ n: 16, speed: 24, sway: 44, spin: 16, html: K.heartPt(['#f6b6cf', '#b9dcf4', '#d8c6ef']), scale: [.5, 1], start: 2.4, opacity: .8 }] };

  /* ============ 2. OLIVE STRIPE MEADOW — engagement ============ */
  D[2] = { event: 'Majlis Pertunangan', kicker: 'Mengikat Janji', bg: '#f3dedd', date: '2027-08-14', names: { a: 'Mawar', b: 'Izzul', fa: 'Mawar Khadijah', fb: 'Izzul Haikal' }, content: K.eng(),
    font: { ...play, name: "'Lobster Two'", kick: ["'Style Script'", 60], amp: "'Style Script'" }, k: { front: 98, video: 108, back: 44, vfull: 58, amp: .62, date: 62 }, txt: { ink: '#6c6a21', accent: '#d2512e', soft: '#868423', wm: '#6c6a21', wmo: .5 }, dateStyle: 'side', txtIn: 'soft', music: { file: 'E02', T: 34 },
    panel: pan([500, [.2, .22], [.76, .74], [.55, .54]], [630, .1, .9, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', rx = b ? 412 : 372, ry = H * (b ? .455 : V ? .385 : .4), cy = H * (b ? .5 : .475), bl = '#6f9ac6', d = K.wavy(K.se(500, cy, rx, ry, b ? 5 : 2.9), b ? 14 : 9, b ? 13 : 26, 1.2);
      let h = L(K.fill(H, '#f5dfde') + K.stripes(H, '#9d9b2f', [[34, 40], [11, 26], [26, 34], [8, 30]], 7, 5) + K.stripes(H, '#e9a9a0', [[4, 71]], 4, 9, .8) + A.grainRect(1000, H, .1), { m: 'wipeD', d: 2.2 });
      h += L(path(K.off(d, b ? 9 : 14), bl) + path(d, '#fffdf8') + K.scatter(H, 0, 1, () => ''), { m: 'bloom', t: .7, d: 1.8, f: 'softshadow' });
      h += L(K.dots(K.off(d, b ? 30 : 42), b ? 62 : 84, b ? 5 : 7, '#dc9a2c') + K.dots(K.off(d, -(b ? 14 : 20)), b ? 40 : 46, 2.6, '#dc9a2c'), { m: 'fade', t: 1.6 });
      const fl = [() => P.cosmos(34, ['#e9573a', '#f7c93c'], 3), () => P.blossom(30, ['#f4836d', '#f7d94c'], 5), () => P.blossom(26, ['#f7a99a', '#f7d94c'], 4), () => P.star(32, ['#e8a02c', '#a8631f'], 7), () => P.daisy(26, ['#fffaf0', '#f2b83a'], 6)], g2 = ['#6d7426', '#aeb44c'];
      // meadow in two clumps that lean over the frame
      const clump = (x0, sd, k) => { const r = rng(sd); let s = ''; for (let i = 0; i < 13; i++) { const hh = (120 + r() * 290) * k, x = x0 + (i - 6) * 30 * k; s += K.plant(x, H, hh, (i - 6) * 6 * k + (r() - .5) * 26, '#7b7d2a', 4 * k, G(0, 0, 0, k * (1 + r() * .35), fl[i % fl.length]()), [[.3, 1, 100 * k, 17 * k, ...g2], [.5, -1, 86 * k, 15 * k, ...g2], [.7, 1, 60 * k, 11 * k, ...g2]]); } for (let i = 0; i < 10; i++) s += G(x0 + (i - 4.5) * 34 * k, H + 10, (r() - .5) * 60, 1, leaf(170 * k, 16 * k, ...g2)); return s; };
      const k = b ? .5 : V ? 1.05 : .98; h += L(clump(b ? 80 : 120, 4, k), { m: 'growY', p: [120, H], t: 1.3, d: 2.4, loop: 'sway', amp: .9, f: 'softshadow' }) + L(clump(b ? 920 : 880, 11, k * .92), { m: 'growY', p: [880, H], t: 1.6, d: 2.4, loop: 'sway', amp: .9, sp: .6, f: 'softshadow' });
      if (!b) h += L(clump(500, 21, .34), { m: 'growY', p: [500, H], t: 2, d: 2, loop: 'sway', amp: .8, f: 'softshadow' });
      const bf = ['#ee9b7d', '#fbe3bd', '#a4512e']; h += K.fly(L, b ? 916 : 858, H * (b ? .07 : .235), b ? 38 : 84, bf, 28, { t: 2.2, amp: 10, f: 'softshadow' }); h += K.fly(L, b ? 88 : 168, H * (b ? .06 : .13), b ? 24 : 40, ['#6f9ac6', '#d6e6f4', '#fff'], -22, { t: 2.8, sp: 1, f: 'softshadow' });
      if (!b) { const lady = G(0, 0, 0, 1, `<ellipse rx="13" ry="11" fill="#d8412e"/><path d="M-13 0 A13 11 0 0 1 -6 -9.6 L-6 9.6 A13 11 0 0 1 -13 0Z" fill="#33281f"/><path d="M-6 0H13" stroke="#33281f" stroke-width="1.6"/><g fill="#33281f"><circle cx="1" cy="-5" r="2.4"/><circle cx="6" cy="4.6" r="2.4"/><circle cx="0" cy="5" r="2"/></g>`); h += L(G(742, cy + ry * .84, -28, 1.2, lady), { from: { x: -120, y: 30, o: 0 }, t: 4, d: 5, e: 'inout' }); }
      return h;
    }, parts: [{ n: 16, speed: 26, sway: 46, spin: 22, html: K.petal(['#f4836d', '#f7c93c', '#ffffff']), scale: [.5, 1], start: 2.6 }] };

  /* ============ 3. SAGE MIRROR SKETCH — engagement ============ */
  D[3] = { event: 'Majlis Pertunangan', bg: '#f3f4ee', date: '2027-09-11', names: { a: 'Nailah', b: 'Farhan', fa: 'Nailah Husna', fb: 'Farhan Aiman' }, content: K.eng(),
    font: { name: "'Tangerine'", caps: "'Gilda Display'", body: serif, num: "'Gilda Display'" }, k: { front: 158, video: 172, back: 70, vfull: 96, lh: .94, amp: .5, date: 66 }, txt: { ink: '#4f5a44', accent: '#3f4d35', soft: '#74836a', wm: '#5f6e54', wmo: .5 }, dateStyle: 'bars', txtIn: 'blur', music: { file: 'W25', T: 35 },
    panel: pan([480, [.235, .25], [.79, .745], [.55, .535]], [600, .125, .875, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', c = ['#8d9b7c', '#bcc7ab', '#edf1e2'], rx = b ? 385 : 345, ry = H * (b ? .42 : V ? .345 : .385), cy = H * (b ? .5 : .495), d = K.se(500, cy, rx, ry, b ? 4.2 : 2.15);
      let h = L(X.paper(1000, H, '#f8f8f3', .08, .02) + K.stripes(H, '#dbe1cd', [[26, 26], [12, 20], [34, 26]], 6, 3, .75) + K.stripes(H, '#c8d1b8', [[3, 82]], 3, 7, .8), { m: 'fade' });
      const w = b ? 34 : 50, S = b ? 62 : 112;
      h += L(`<g filter="url(#gouache)">${K.scrolls(d, b ? 104 : 128, b ? 44 : 62, c, 0, w * .75)}</g>`, { m: 'fade', t: 1, d: 1.6 });
      h += L(K.card(d, '#fffefb') + `<g filter="url(#gouache)">${K.carved(d, w, c, [[0, S], [.25, S * .62], [.5, S * .9], [.75, S * .62], [.125, S * .5], [.375, S * .5], [.625, S * .5], [.875, S * .5]])}</g>`, { m: 'bloom', t: .4, d: 2, f: 'softshadow' });
      // white roses resting on the frame + ribbon tails
      const s = b ? .5 : .82, wr = ['#e6e2cf', '#fffefa'], lv = [lf(104, 24, '#62734f', '#a9b893'), () => K.twig(130, [['#8fa287', '#c8d3bf']], '#8a9a78', 4, true), () => K.fern(120, '#8ea07a')], o = (sd, dr) => ({ R: 112, seed: sd, dir: dr, nLeaf: 13, leaves: lv, fill: [() => P.blossom(20, ['#ffffff', '#e2c66c'], 3), () => K.carnation(24, ['#dfe6cf', '#fbfcf4'], 5)], nFill: 9, mid: [() => P.rose(36, wr, 4), () => P.anemone(36, ['#fffefa', '#5c6b48'], 6)], nMid: 5, focal: [[0, 0, P.peony(58, wr, 8)]] });
      const yb = cy + ry * (b ? .985 : .8); h += K.bq(L, b ? 100 : 500 - rx * .72, yb, s, -20, o(3, -40), { t: 1.7 }) + K.bq(L, b ? 900 : 500 + rx * .78, yb + (b ? 0 : 26), s * .8, 14, o(9, 40), { t: 2 }) + K.bq(L, b ? 885 : 500 + rx * .92, cy - ry * (b ? .97 : .7), s * .56, 30, o(6, 60), { t: 2.3 });
      h += L(G(500, cy + ry + (b ? 24 : 52), 0, b ? .48 : 1, X.bow(82, ['#98a888', '#c5d0b5', '#eff3e6'], { tail: 1.25 })), { m: 'grow', p: [500, cy + ry], t: 2.2, loop: 'sway', amp: 1.4, f: 'softshadow' });
      if (!b) h += K.fly(L, 236, cy - ry * .74, 32, ['#a9b89a', '#f4f6ec', '#fff'], -24) + K.fly(L, 806, H * .59, 22, ['#a9b89a', '#f4f6ec', '#fff'], 24, { sp: .9 });
      return h;
    }, parts: [{ n: 18, speed: 22, sway: 50, spin: 18, html: K.petal(['#ffffff', '#dfe6d2']), scale: [.6, 1.1], start: 2.2 }] };

  /* ============ 4. ROSY DOILY — engagement ============ */
  D[4] = { event: 'Majlis Pertunangan', kicker: 'Bertunang', bg: '#e6b1bd', date: '2027-10-16', names: { a: 'Elina', b: 'Raif', fa: 'Elina Safwah', fb: 'Raif Danish' }, content: K.eng(),
    font: { ...play, name: "'Pacifico'", kick: ["'Rouge Script'", 66], amp: "'Rouge Script'" }, k: { front: 88, video: 98, back: 38, vfull: 48, lh: 1.45, amp: .6, date: 62 }, txt: { ink: '#8d4a5b', accent: '#b8526c', soft: '#c0687e', wm: '#a4506a', wmo: .52 }, dateStyle: 'dots', txtIn: 'drop', write: true, music: { file: 'W01', T: 27.5 },
    panel: pan([460, [.24, .27], [.78, .74], [.565, .55]], [620, .105, .895, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', rs = '#cd8496', rx = b ? 398 : 340, ry = H * (b ? .44 : V ? .325 : .36), cy = H * .505, d = K.se(500, cy, rx, ry, b ? 5 : 2.1), r = rng(5), w = b ? 34 : 54;
      let h = L(K.fill(H, '#efc3cc') + K.stripes(H, '#d796a5', [[17, 17]], 1.2, 3) + K.stripes(H, '#f8dbe0', [[2, 66]], 1, 5, .9) + A.grainRect(1000, H, .1), { m: 'fade' });
      h += L(path(K.scal(d, b ? 34 : 46, 1.05, w + (b ? 10 : 16)), '#fff6e6') + line(K.scal(d, b ? 34 : 46, 1.05, w + (b ? 5 : 8)), rs, 2.6) + X.ptsOn(K.off(d, w + (b ? 14 : 24)), b ? 34 : 46).slice(0, -1).map(q => `<circle cx="${f(q.x)}" cy="${f(q.y)}" r="${b ? 3 : 4.4}" fill="${rs}"/>`).join('') + path(K.off(d, w), '#fffbee') + line(K.off(d, w - 4), rs, 2.6) + line(K.off(d, 4), rs, 2.6) + X.ptsOn(K.off(d, w * .5), b ? 34 : 46).slice(0, -1).map((q, i) => i % 2 ? G(q.x, q.y, 0, 1, Array.from({ length: 5 }, (_, j) => G(0, 0, j * 72, 1, `<circle cy="${-w * .17}" r="${w * .1}" fill="none" stroke="${rs}" stroke-width="2.2"/>`)).join('')) : G(q.x, q.y, q.a - 90, 1, path(X.heart(w * .17), rs))).join('') + `<g opacity=".5">${Array.from({ length: 80 }, () => `<circle cx="${f(500 + (r() - .5) * rx * 1.7)}" cy="${f(cy + (r() - .5) * ry * 1.8)}" r="${f(1 + r() * 1.6)}" fill="#e7c98f"/>`).join('')}</g>`, { m: 'grow', p: [500, cy], t: .4, d: 1.9, f: 'softshadow' });
      const rd = ['#c44a63', '#e88b9c', '#fbd0d8']; h += L(G(500, cy - ry - (b ? 38 : 62), 0, b ? .5 : 1, X.polkaBow(108, ['#c2647a', '#e79bab', '#fbdbe1'], '#fff7ec', { tail: 1.05 })), { m: 'drop', p: [500, cy - ry], t: 1.4, loop: 'sway', amp: 1.6, f: 'softshadow' });
      const s = b ? .5 : .84, lv = [lf(94, 24, '#6f8250', '#b3c388'), () => K.twig(110, [['#8a9c64', '#c5d3a0']], '#87985f', 5, true)], o = sd => ({ R: 96, seed: sd, nLeaf: 11, leaves: lv, fill: [() => P.blossom(20, ['#fff8ee', '#f0c455'], 4), () => P.rose(24, ['#d56e84', '#f7bfc9'], 6)], nFill: 8, mid: [() => K.carnation(38, ['#d9748a', '#fbd3da'], 3), () => P.rose(36, ['#c44f69', '#f0a2b0'], 7)], nMid: 5, focal: [[0, 0, P.peony(54, ['#d9748a', '#fde0e4'], 6)]] });
      const x = b ? 78 : 118, y = H * (b ? .945 : V ? .845 : .885); h += K.bq(L, x, y, s, -6, o(3), { t: 1.8 }) + K.bq(L, 1000 - x, y, s, 6, o(7), { t: 2 });
      const ch = [[b ? 70 : 96, H * (b ? .055 : V ? .15 : .1), -14], [b ? 930 : 904, H * (b ? .055 : V ? .15 : .1), 12]]; ch.forEach((q, i) => h += L(G(q[0], q[1], q[2], b ? .62 : 1.15, K.cherries(64, ['#9c1f3a', '#e0526c'])), { m: 'drop', p: [q[0], q[1] - 40], t: 2.1 + i * .3, loop: 'sway', amp: 3, f: 'softshadow' }));
      if (!b) h += K.fly(L, 868, H * .34, 25, ['#d9748a', '#fde0e4', '#fff'], 22) + K.fly(L, 128, H * .42, 21, ['#fff0dd', '#ffffff', '#e79bab'], -20, { sp: .9 });
      return h;
    }, parts: [{ n: 18, speed: 24, sway: 38, spin: 12, html: K.heartPt(['#fff3e2', '#d9748a', '#fbd3da']), scale: [.5, 1.1], start: 2 }] };

  /* ============ 5. BLUEBERRY WASH — engagement ============ */
  D[5] = { event: 'Majlis Pertunangan', bg: '#f6faff', date: '2027-11-06', names: { a: 'Irfan', b: 'Qaisara', fa: 'Irfan Naufal', fb: 'Qaisara Maryam' }, content: K.eng(),
    font: { ...play, caps: "'Tenor Sans'", name: "'Corinthia'", amp: "'Corinthia'", num: "'Tenor Sans'" }, and: 'dan', k: { front: 150, video: 162, back: 66, vfull: 88, lh: .98, amp: .5, date: 66 }, txt: { ink: '#264d80', accent: '#1d4f91', soft: '#4679b4', wm: '#1d4f91', wmo: .46 }, dateStyle: 'ruled', txtIn: 'side', music: { file: 'E05', T: 34 },
    panel: pan([450, [.215, .245], [.79, .75], [.55, .54]], [620, .105, .895, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', rx = b ? 410 : 372, ry = H * (b ? .45 : V ? .355 : .4), cy = H * .5, d = K.se(500, cy, rx, ry, b ? 4.6 : 2.15), bl = ['#2f6cab', '#7fb0dc'];
      const wash = `<filter id="wa" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".018 .03" numOctaves="4" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" result="d"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 2.4 0 0 0 -.95" result="w"/><feComposite in="w" in2="d" operator="in" result="x"/><feMerge><feMergeNode in="d"/><feMergeNode in="x"/></feMerge></filter>`;
      let h = L(wash + X.paper(1000, H, '#fdfeff', .06, .02) + `<g filter="url(#wa)">${K.stripes(H, '#8fb9de', [[20, 28]], 3, 4)}</g>`, { m: 'wipeD', d: 2 });
      h += L(path(d, '#ffffff') + `<g filter="url(#wa)">${line(d, '#3b78b5', b ? 9 : 14) + line(K.off(d, b ? -13 : -20), '#8fb9de', 2.4)}</g>`, { m: 'bloom', t: .6, d: 1.8, f: 'softshadow' });
      const be = R => `<circle r="${R}" fill="#3a5f9e"/><circle r="${R}" fill="#7fa3d6" opacity=".5" cx="${-R * .2}" cy="${-R * .2}" transform="scale(.8)"/>` + path(X.star5(R * .42, .5), '#223f73') + `<circle cx="${-R * .4}" cy="${-R * .45}" r="${R * .16}" fill="#fff" opacity=".7"/>`;
      const q = X.ptsOn(K.off(d, b ? 22 : 34), b ? 66 : 82).slice(0, -1); h += L(`<g filter="url(#paint)">${q.map((z, i) => { const w = K.nrm(z, (i % 2 ? 1 : -1) * 8); return G(w[0], w[1], i * 50, i % 3 ? .8 : 1.05, be(b ? 9 : 13)); }).join('')}</g>`, { m: 'fade', t: 1.4, d: 1.4 });
      const sp = (S, sd) => { const r = rng(sd); let s = line(`M0 0 Q${S * .16} ${-S * .5} 0 ${-S}`, '#5d7d8f', S * .016); for (let i = 0; i < 9; i++) { const t = .2 + i * .09, e = i % 2 ? 1 : -1; s += G(S * .32 * t * (1 - t), -S * t, e * 56, 1, leaf(S * .26, S * .085, '#3f6d8a', '#9cc0cf')); } return s + [[.1, -.42], [-.1, -.5], [.15, -.6], [-.02, -.68], [.1, -.8], [-.08, -.84], [.02, -.96]].map((c, i) => G(c[0] * S, c[1] * S, i * 40, 1, be(S * .056))).join(''); };
      const s = b ? .52 : .9, lv = [() => sp(170, 3), lf(110, 25, '#4b7f9a', '#a9ccd6'), () => K.twig(130, [['#6f9fb4', '#bcd8e0']], '#6c93a4', 4, true)], o = sd => ({ R: 104, seed: sd, nLeaf: 11, leaves: lv, fill: [() => P.blossom(22, ['#ffffff', '#f1cf66'], 3), () => P.star(26, ['#a9cdf0', '#f1cf66'], 5)], nFill: 9, mid: [() => K.hydrangea(38, ['#6d9fd6', '#93bbe6', '#5583c2'], 3), () => P.anemone(38, ['#e6f1fc', '#24477f'], 6)], nMid: 5, focal: [[0, 0, P.peony(58, ['#4c86c6', '#bcdaf3'], 5)]] });
      const x = b ? 82 : 128; h += K.bq(L, x, H * (b ? .94 : V ? .855 : .885), s, -10, o(4), { t: 1.8 }) + K.bq(L, 1000 - x * .95, H * (b ? .06 : V ? .15 : .12), s * .82, 160, o(9), { t: 2.1 }) + K.bq(L, 1000 - x, H * (b ? .945 : V ? .87 : .905), s * .62, 12, o(6), { t: 2.3 });
      h += L(G(b ? 90 : 500 - rx * .82, cy - ry * (b ? .97 : .78), -18, b ? .5 : .95, X.bow(80, ['#4c86c6', '#9cc4e8', '#e4f1fb'], { tail: 1.2 })), { m: 'grow', p: [240, cy - ry * .78], t: 2.4, loop: 'sway', amp: 1.8, f: 'softshadow' });
      if (!b) h += K.fly(L, 850, H * .63, 30, ['#4c86c6', '#d6e9f9', '#fff'], 24) + K.fly(L, 142, H * .3, 22, ['#8fb9de', '#ffffff', '#fff'], -18, { sp: 1 });
      return h;
    }, parts: [{ n: 16, speed: 24, sway: 46, spin: 18, html: K.petal(['#8fb9de', '#ffffff', '#4c86c6']), scale: [.5, 1], start: 2.4, opacity: .85 }] };

  /* ============ 6. MAROON PEARL — engagement ============ */
  D[6] = { event: 'Majlis Pertunangan', bg: '#5e0a0f', date: '2027-12-04', names: { a: 'Dayana', b: 'Khalis', fa: 'Dayana Sofia', fb: 'Khalis Imran' }, content: K.eng(), cover: 'mono', mono: K.mono('D', 'K', pf, pf, { ax: -.17, ay: .66, as: .8, bx: .2, by: .96, bs: .8, extra: (z, c) => `<path d="M${z * .02} ${z * .1} L${-z * .06} ${z * .98}" stroke="${c}" stroke-width="${z * .01}"/>` }),
    font: { ...play, name: "'Playfair Display'", caps: "'Cormorant SC'", num: pf, kick: ["'Arizonia'", 52], amp: "'Arizonia'" }, k: { front: 70, video: 76, back: 32, vfull: 44, date: 66 }, txt: { ink: '#6b1013', accent: '#7a0c10', soft: '#8f2a22', wm: '#7a0c10', wmo: .46 }, dateStyle: 'dots', txtIn: 'soft', write: false, music: { file: 'W28', T: 35 },
    panel: pan([500, [.215, .245], [.79, .75], [.6, .57]], [610, .12, .88, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', rx = b ? 392 : 356, ry = H * (b ? .43 : V ? .345 : .385), cy = H * .5, d = K.se(500, cy, rx, ry, b ? 4.4 : 2.1);
      let h = L(X.velvet(1000, H, ['#4d0509', '#7a0c10', '#94222a']) + `<g opacity=".16">${K.damask(H, '#f2d9a8', 1, 190)}</g>` + X.vign(1000, H, '#2c0205', .5), { m: 'zoom', d: 3 });
      h += L(K.card(d, '#f1efd2', { in: line(K.off(d, b ? -20 : -28), '#a8873c', 1.6) + line(K.off(d, b ? -26 : -35), '#a8873c', .8) }), { m: 'bloom', t: .4, d: 1.8, f: 'liftshadow' });
      h += L(X.pearls(K.off(d, b ? 8 : 12), b ? 10 : 15, '#f6efd9') + X.pearls(K.off(d, b ? 26 : 38), b ? 5 : 7, '#f6efd9', b ? 21 : 30), { m: 'fade', t: 1.1, d: 1.8, f: 'softshadow' });
      const s = b ? .5 : .88, cr = ['#fdfaf0', '#efe6c9', '#e2a63d'], lv = [lf(112, 24, '#4a5a34', '#93a369'), () => K.twig(130, [['#66784a', '#aab985']], '#7a8a58', 4), () => K.berry(130, '#c9a45c', '#8a8450', 3)], o = (sd, dr) => ({ R: 112, seed: sd, dir: dr, nLeaf: 12, leaves: lv, fill: [() => P.blossom(20, ['#fdf6e2', '#d9a83e'], 3), () => P.rose(25, ['#7a0f18', '#b63540'], 5)], nFill: 9, mid: [() => P.rose(38, ['#e6d9b2', '#fffaea'], 4), () => K.carnation(38, ['#7a0c14', '#b32c38'], 6)], nMid: 5, focal: [[0, 0, P.peony(62, ['#8a0f1a', '#c94552'], 8)], [.58, -.46, G(0, 40, 24, 1, X.calla(92, cr, 2))], [-.62, -.4, G(0, 40, -30, 1, X.calla(84, cr, 3))]] });
      h += K.bq(L, b ? 92 : 500 - rx * .74, b ? H * .06 : cy - ry * .78, s, -30, o(4, -30), { t: 1.6 }) + K.bq(L, b ? 905 : 500 + rx * .76, b ? H * .94 : cy + ry * .8, s, 20, o(9, 140), { t: 1.9 });
      // pearl swags
      h += L(K.string([[-20, H * .02], [b ? 420 : 460, H * -.01, b ? 60 : 130], [1020, H * .03, b ? 70 : 190]], b ? 6 : 9, '#f6efd9'), { m: 'drop', p: [500, 0], t: 1.6, d: 1.8, loop: 'sway', amp: .5, f: 'softshadow' }) + L(K.string([[-20, H * .93], [b ? 260 : 330, H * 1.01, b ? 40 : 70, -40]], b ? 6 : 9, '#f6efd9'), { m: 'fade', t: 2, f: 'softshadow' });
      h += L(G(b ? 905 : 500 + rx * .78, b ? H * .055 : cy - ry * .84, 20, b ? .46 : .9, X.bow(86, ['#a8873c', '#e6cd8c', '#fbf0cc'], { tail: 1.3 })), { m: 'grow', p: [780, cy - ry * .84], t: 2.2, loop: 'sway', amp: 1.6, f: 'softshadow' });
      if (!b) h += K.fly(L, 200, H * .66, 28, ['#d9b66a', '#fbf0cc', '#fff'], -20);
      return h;
    }, parts: [{ n: 30, speed: 14, sway: 26, dir: 'up', twinkle: 1.5, html: K.dust('#f4dc9c'), scale: [.5, 1.3] }] };

  /* ============ 7. RUBY HEARTS — engagement ============ */
  D[7] = { event: 'Majlis Pertunangan', kicker: 'Dua Hati, Satu Janji', bg: '#6d0408', date: '2027-12-11', names: { a: 'Iris', b: 'Haris', fa: 'Iris Humaira', fb: 'Muhammad Haris' }, content: K.eng(),
    font: { ...play, name: "'Yeseva One'", num: "'Yeseva One'", caps: "'Tenor Sans'", kick: ["'Rouge Script'", 60], amp: "'Rouge Script'" }, k: { front: 100, video: 110, back: 42, vfull: 56, amp: .66, date: 66 }, txt: { ink: '#6b1a1e', accent: '#8e0b12', soft: '#a32a32', wm: '#8e0b12', wmo: .46 }, dateStyle: 'side', txtIn: 'rise', music: { file: 'E04', T: 33 },
    panel: pan([560, [.19, .21], [.76, .725], [.55, .535]], [640, .085, .915, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', rx = b ? 412 : 380, ry = H * (b ? .452 : V ? .37 : .39), cy = H * (b ? .5 : .48), d = K.scal(K.rect(500, cy, rx, ry, 8), b ? 62 : 74, 1.35, -8), pk = '#f8e6e6';
      let h = L(X.velvet(1000, H, ['#4d0205', '#7d060c', '#9c1c24']) + K.grid(H, 124, 92, j => path(X.heart(j % 2 ? 9 : 13), '#c9474f'), .32) + X.vign(1000, H, '#300104', .45), { m: 'fade' });
      const e = K.rect(500, cy, rx, ry, 8);
      h += L(path(K.scal(e, b ? 62 : 74, 1.2, 2), pk) + X.ptsOn(e, b ? 62 : 74).slice(0, -1).map(q => { const [x, y] = K.nrm(q, -2); return `<circle cx="${f(x)}" cy="${f(y)}" r="${b ? 4 : 5.6}" fill="#8e0b12"/>`; }).join('') + line(K.off(e, b ? -18 : -24), '#b5434b', 2, 'stroke-dasharray="9 8"'), { m: 'bloom', t: .3, d: 1.7, f: 'softshadow' });
      const hs = X.ptsOn(K.off(e, b ? 30 : 46), b ? 62 : 74).slice(0, -1); [0, 1].forEach(j => h += L(hs.filter((_, i) => i % 2 === j).map(q => G(q.x, q.y, q.a, 1, path(X.heart(j ? (b ? 8 : 12) : (b ? 11 : 16)), pk))).join(''), { m: 'fade', t: 1.1 + j * .5, loop: 'twinkle', sp: .7 }));
      // love letter, roses, bow
      const env = S => { const w = S, hh = S * .66; return `<rect x="${-w / 2}" y="${-hh / 2}" width="${w}" height="${hh}" rx="5" fill="#fff6f0" stroke="#d9a5a5" stroke-width="1.6"/>` + path(`M${-w / 2} ${-hh / 2} L0 ${hh * .12} L${w / 2} ${-hh / 2}Z`, '#fbe3df', 'stroke="#d9a5a5" stroke-width="1.6"') + line(`M${-w / 2} ${hh / 2} L${-w * .1} 0 M${w / 2} ${hh / 2} L${w * .1} 0`, '#d9a5a5', 1.6) + G(0, hh * .06, 0, 1, path(X.heart(S * .11), '#a30d16')); };
      const s = b ? .5 : .92, lv = [lf(104, 26, '#3f5231', '#8aa062'), () => K.twig(120, [['#566b3e', '#a0b47c']], '#65784a', 4)], o = (sd, dr) => ({ R: 104, seed: sd, dir: dr, nLeaf: 11, leaves: lv, fill: [() => P.blossom(20, ['#fff3f0', '#e7b23c'], 3), () => P.rose(26, ['#c22a38', '#ee8490'], 5)], nFill: 8, mid: [() => P.rose(40, ['#a30d1c', '#d9404e'], 4), () => P.rose(36, ['#f0b9bd', '#fff0ee'], 7)], nMid: 5, focal: [[0, 0, P.rose(60, ['#8e0b18', '#cf2f3f'], 8)]] });
      const yb = H * (b ? .945 : V ? .87 : .9); h += K.bq(L, b ? 80 : 140, yb, s, -8, o(3, -10), { t: 1.7 }) + K.bq(L, b ? 920 : 860, yb, s, 8, o(8, 10), { t: 1.9 });
      if (!b) h += L(G(500, yb + 18, -6, 1, env(210)), { m: 'rise', p: [500, yb], t: 2.2, d: 1.6, loop: 'sway', amp: 1.4, f: 'softshadow' });
      h += L(G(500, cy - ry - (b ? 6 : 14), 0, b ? .5 : 1, X.bow(100, ['#8e0b12', '#c9303b', '#f08a90'], { tail: .95 })), { m: 'drop', p: [500, cy - ry], t: 1.5, loop: 'sway', amp: 1.4, f: 'softshadow' });
      if (!b) h += K.fly(L, 160, H * .16, 26, ['#e58a92', '#fde2e2', '#fff'], -24) + K.fly(L, 858, H * .57, 22, ['#c9303b', '#f6b6ba', '#fff'], 22, { sp: .9 });
      return h;
    }, parts: [{ n: 20, speed: 26, sway: 36, dir: 'up', spin: 10, html: K.heartPt(['#f8e6e6', '#e2656f', '#f3b1b5']), scale: [.5, 1.2], start: 2, opacity: .85 }] };

  /* ============ 8. SKY LACE ORCHID — wedding ============ */
  D[8] = { event: 'Majlis Perkahwinan', kicker: 'RAIKAN CINTA', bg: '#fbfdff', date: '2027-08-07', names: { a: 'Hazim', b: 'Wardina', fa: 'Hazim Rafiqi', fb: 'Wardina Insyirah' },
    font: { name: "'Pacifico'", nameCss: '', caps: "'Lora'", body: "'Lora'", num: "'Lora'", amp: "'Pacifico'" }, k: { front: 84, video: 94, back: 36, vfull: 46, lh: 1.42, amp: .62, date: 60, split: 24 }, txt: { ink: '#8c2137', accent: '#c21f3f', soft: '#b5304a', wm: '#a01e38', wmo: .46 }, dateStyle: 'line', txtIn: 'rise', music: { file: 'W03', T: 30 },
    panel: pan([500, [.18, .2], [.71, .69], [.505, .495]], [600, .07, .93, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', bl = '#cbe5f9', rx = b ? 372 : 352, ry = H * (b ? .46 : V ? .34 : .37), cy = H * (b ? .5 : .455), d = b ? K.rect(500, cy, rx, ry, 60) : K.se(500, cy, rx, ry, 2.15), w = b ? 32 : 54;
      let h = L(X.paper(1000, H, '#fdfeff', .05, .02) + `<g opacity=".7">${K.stripes(H, '#eaf4fd', [[34, 34]], 2, 4)}</g>`, { m: 'fade' });
      h += L(K.lace(d, w, '#b7d9f3', { style: 'eyelet', sp: b ? 46 : 72 }), { m: 'bloom', t: .3, d: 1.8, f: 'softshadow' });
      h += L(path(d, bl) + line(K.off(d, -14), '#ffffff', 2.4) + K.dots(K.off(d, -26), 19, 2.5, '#ffffff'), { m: 'bloom', t: .5, d: 1.8 });
      const g1 = ['#4c7038', '#96b567'], mg = ['#d2206a', '#7a0f3c', '#f3a0c0'], orr = (sd, k = 1) => X.orchid(46 * k, ['#e23f86', '#8c1446', '#b3124f'], sd), pk = (sd, k = 1) => X.orchid(42 * k, ['#fbd0cf', '#e0688a', '#c21f4f'], sd);
      const spray = (S, n, sd, fn) => { const r = rng(sd); let s = line(`M0 0 C${S * .1} ${-S * .4} ${-S * .05} ${-S * .7} ${S * .12} ${-S}`, '#5f8145', S * .016); for (let i = 0; i < n; i++) { const t = .12 + i / n * .86; s += G(S * .12 * t * t + (i % 2 ? 1 : -1) * S * .09 * (1.15 - t * .7) + S * .03 * Math.sin(t * 6), -S * t, (i % 2 ? 16 : -16) + r() * 10, 1.25 - t * .62, fn(i)); } return s; };
      const side = (e, k) => G(0, 0, 0, `${e * k} ${k}`, G(-6, 40, -14, 1, leaf(260, 40, ...g1)) + G(20, 40, 18, 1, leaf(230, 34, ...g1)) + spray(560, 9, 3, i => pk(i, 1)) + G(44, 30, 6, 1, spray(380, 9, 7, i => orr(i, 1))) + G(100, 40, 26, 1, K.spike(250, ['#f0b43c', '#f6d267'], 4)));
      const k = b ? .55 : V ? 1.12 : 1; h += L(G(b ? 44 : 66, H - 30, 0, 1, side(1, k)), { m: 'growY', p: [70, H], t: 1.2, d: 2.4, loop: 'sway', amp: .9, f: 'softshadow' }) + L(G(b ? 956 : 934, H - 30, 0, 1, side(-1, k)), { m: 'growY', p: [930, H], t: 1.4, d: 2.4, loop: 'sway', amp: .9, sp: .6, f: 'softshadow' });
      if (b) h += L(G(54, 40, 176, 1, side(-1, .34)), { f: 'softshadow' });
      const kinds = [() => K.carnation(50, ['#ea5f8c', '#fbbdd0'], 3), () => K.daffodil(50, ['#fbe58e', '#f0ae36'], 4), () => P.daisy(48, ['#ffffff', '#f3b73a'], 5), () => P.peony(52, ['#a8123f', '#e0467a'], 6), () => K.carnation(42, ['#c21f55', '#f084a6'], 8), () => K.spike(170, ['#e0688a', '#f6b7c6'], 5), () => orr(5)];
      const bd = K.bed(H, { n: b ? 15 : 16, sc: b ? .52 : 1.05, seed: 8, kinds, gr: g1, prof: u => (b ? 40 : 100) + (b ? 60 : 180) * u * u, groups: 3 }); h += L(K.grass(H, b ? .6 : 1, b ? 70 : 150, ...g1), { m: 'growY', p: [500, H], t: 1.3, loop: 'sway', amp: .4 }); bd.forEach((q, i) => h += L(q, { m: 'growY', p: [500, H], t: 1.6 + i * .3, d: 2, loop: 'sway', amp: .5 + i * .1, sp: .6, f: 'softshadow' }));
      if (!b) h += K.fly(L, 850, H * .15, 32, ['#e23f86', '#fbd0dc', '#fff'], 24) + K.fly(L, 150, H * .22, 24, ['#7fbbe8', '#e3f2fc', '#fff'], -20, { sp: .9 });
      return h;
    }, parts: [{ n: 16, speed: 26, sway: 44, spin: 20, html: K.petal(['#f3a0c0', '#ffffff', '#cbe5f9']), scale: [.6, 1.1], start: 2.4 }] };

  /* ============ 9. PLUM GILDED DRAPE — wedding ============ */
  D[9] = { event: 'Walimatulurus', bg: '#9a9f86', date: '2027-08-21', names: { a: 'Zikri', b: 'Aafiyah', fa: 'Zikri Adham', fb: 'Aafiyah Zara' },
    font: { name: "'WindSong'", nameCss: 'font-weight:500', caps: "'Cormorant SC'", body: serif, num: "'Cormorant SC'" }, k: { front: 90, video: 98, back: 40, vfull: 50, lh: 1.32, amp: .6, date: 62, split: 27 }, txt: { ink: '#f6ece8', accent: '#fff8f2', soft: '#e6c98a', wm: '#f6ece8', wmo: .4, qr: 'rgba(255,255,255,.06)' }, dateStyle: 'line', txtIn: 'blur', music: { file: 'W17', T: 35 },
    panel: pan([470, [.255, .275], [.7, .69], [.54, .53]], [630, .1, .9, .5]),
    art(M, H, p, L) {
      const b = M === 'back', V = M === 'video', gl = ['#7a5118', '#c8993f', '#fae6ac'], pl = '#4b1a30';
      let h = '';
      h += L(X.curtain(1040, H + 40, ['#777d64', '#b3b89e', '#e4e6d3'], { tie: 0, folds: 9, n: 130, ph: .5 }) + X.vign(1000, H, '#2f3322', .42), { m: 'zoom', d: 3, loop: 'breathe', amp: .8, sp: .5 });
      const rx = b ? 402 : 318, ry = H * (b ? .455 : V ? .295 : .335), cy = H * (b ? .5 : V ? .475 : .47), d = b ? K.wavy(K.rect(500, cy, rx, ry, 40), 18, 12) : K.se(500, cy, rx, ry, 2.05);
      const inn = `<defs><radialGradient id="pc" cx="45%" cy="38%" r="75%"><stop offset="0" stop-color="#6a2944"/><stop offset="1" stop-color="#371021"/></radialGradient></defs>` + path(d, 'url(#pc)') + `<g opacity=".1">${''}</g>`;
      if (b) h += L(inn + line(K.off(d, -16), gl[1], 2.4) + line(K.off(d, -23), gl[2], 1), { m: 'fade', f: 'liftshadow' });
      else { const w = 58; h += L(`<g>${K.scrolls(d, 118, 88, gl, 0, w * 1.05)}</g>`, { m: 'fade', t: 1, d: 1.6, f: 'softshadow' }); h += L(inn + K.carved(d, w, gl, [[0, 150], [.5, 120], [.25, 84], [.75, 84], [.125, 74], [.875, 74], [.375, 74], [.625, 74]]), { m: 'bloom', t: .4, d: 2.2, f: 'liftshadow' }); }
      const dk = ['#3c0a24', '#8a2f5b'], g1 = ['#2f4a2c', '#7f9c62'], kinds = [() => K.carnation(50, dk, 3), () => G(0, 50, 6, 1, X.calla(104, ['#6f8f56', '#31502e', '#e6c65a'], 2)), () => A.pod(22, '#b5567d', '#f0b5c9', 4), () => P.dahlia(50, ['#5a1236', '#a13f70'], 5), () => K.carnation(42, ['#5a1236', '#b5567d'], 6), () => A.pod(17, '#c46b8e', '#f6cad8', 7), () => G(0, 50, -10, 1, X.calla(96, ['#8aa568', '#3f5f38', '#e6c65a'], 4)), () => P.peony(46, ['#4a0f2c', '#93365f'], 9)];
      if (V || !b) h += L(K.shadowLeaves(180, [g1[0], g1[1], '#46653a'], 1, 0), {});
      h += L(K.grass(H, b ? .7 : 1.5, b ? 90 : 210, ...g1), { m: 'growY', p: [500, H], t: 1, loop: 'sway', amp: .4 });
      K.bed(H, { n: b ? 24 : 38, sc: b ? .56 : 1.08, seed: 6, kinds, gr: g1, stem: '#4d6a3c', prof: u => (b ? 40 : V ? 150 : 90) + (b ? 160 : V ? 420 : 340) * Math.pow(u, 2.2), groups: 4 }).forEach((q, i) => h += L(q, { m: 'growY', p: [500, H], t: 1.3 + i * .3, d: 2.2, loop: 'sway', amp: .5 + i * .08, sp: .5 + i * .06, f: 'softshadow' }));
      if (b) { const o = { R: 104, seed: 5, nLeaf: 11, leaves: [lf(110, 26, ...g1)], fill: [() => A.pod(16, '#b5567d', '#f0b5c9', 4)], nFill: 8, mid: [() => K.carnation(38, dk, 3)], nMid: 5, focal: [[0, 0, P.peony(56, ['#4a0f2c', '#93365f'], 9)]] }; h += K.bq(L, 70, 60, .56, 130, o) + K.bq(L, 930, 60, .56, 220, { ...o, seed: 8 }); }
      return h;
    }, parts: [{ n: 24, speed: 12, sway: 24, dir: 'up', twinkle: 1.5, html: K.dust('#f4dc9c'), scale: [.5, 1.2] }, { n: 10, speed: 28, sway: 46, spin: 18, html: K.petal(['#8a2f5b', '#c46b8e']), scale: [.6, 1], start: 3, seed: 4 }] };
})();

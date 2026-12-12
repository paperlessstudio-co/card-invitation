// Tasik Swan — procedural watercolour + ink illustration (1080 x 1920).
// Every motif is drawn from code: wash fills go through the #wc filter,
// ink lines through #ink, so the whole scene shares one hand-painted look.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const W = 1080, H = 1920;
  const INK = '#3d2c2c';
  const PAL = {
    ivory: '#f3ead9', ivoryShade: '#d9cbb0', rose: '#d59aa2', roseShade: '#b9737f',
    wine: '#7a2134', wineDeep: '#5a1426', blush: '#f2c6cf', blushDeep: '#e192a6',
    sage: '#9aae86', sageDeep: '#6f8763', leaf: '#86a07a', pine: '#8fa79f',
    gold: '#c49a54', white: '#fdfcf8', swanShade: '#c7d1de', beak: '#e58b3a',
  };

  // seeded RNG so every render is identical
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rr = (a, b) => a + (b - a) * rnd();
  const lerp = (a, b, t) => a + (b - a) * t;

  function el(tag, attrs = {}, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  const g = (parent, attrs) => el('g', attrs, parent);
  const path = (parent, d, attrs = {}) => el('path', { d, ...attrs }, parent);
  const wash = (parent, d, fill, op = 0.92, extra = {}) =>
    path(parent, d, { fill, 'fill-opacity': op, filter: 'url(#wc)', ...extra });
  // opaque paper base + wash: for anything that must hide what is behind it
  const washS = (parent, d, fill, op = 0.92, extra = {}) => {
    path(parent, d, { fill: '#f8f4ec', filter: 'url(#wcb)', ...extra });
    return wash(parent, d, fill, op, extra);
  };
  const ink = (parent, d, w = 2.2, op = 0.9, extra = {}) =>
    path(parent, d, { fill: 'none', stroke: INK, 'stroke-width': w, 'stroke-opacity': op,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', filter: 'url(#ink)', ...extra });
  const L = id => document.getElementById('L-' + id);
  const f = n => n.toFixed(1);

  // cubic bezier helpers
  const bez = (p0, p1, p2, p3, t) => {
    const u = 1 - t;
    return [u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0],
            u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]];
  };
  const C = (a, b, c, d) => `C${f(b[0])},${f(b[1])} ${f(c[0])},${f(c[1])} ${f(d[0])},${f(d[1])}`;
  const pts = (arr) => arr.map((p, i) => (i ? 'L' : 'M') + f(p[0]) + ',' + f(p[1])).join(' ');

  // ---------------------------------------------------------------- sky
  (function sky() {
    const s = L('sky');
    el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#skyG)' }, s);
    el('rect', { x: 0, y: 0, width: W, height: 1500, fill: '#a7bedc', filter: 'url(#wash)', opacity: 0.35 }, s);
    const c = L('clouds');
    el('rect', { x: -200, y: 120, width: W + 400, height: 1150, filter: 'url(#clouds)', opacity: 0.9 }, c);
    // a few painted cumulus puffs
    const puff = (cx, cy, sc) => {
      const gg = g(c, { transform: `translate(${cx},${cy}) scale(${sc})`, filter: 'url(#blur6)', opacity: .85 });
      [[-90,10,70,38],[-30,-18,80,52],[50,-6,74,44],[110,14,60,30],[0,22,150,30]].forEach(([x,y,rx,ry]) =>
        el('ellipse', { cx: x, cy: y, rx, ry, fill: '#fbfbf8' }, gg));
    };
    puff(300, 690, 1.1); puff(820, 520, 0.9); puff(640, 1010, 1.3); puff(180, 1120, 1.0); puff(930, 1180, 1.1);
  })();

  // ---------------------------------------------------------------- forest + mist
  function pine(parent, x, base, h, w, fill, op) {
    const tiers = Math.round(h / 26);
    const left = [], right = [];
    for (let i = 0; i <= tiers; i++) {
      const t = i / tiers, y = base - t * h, ww = w * (1 - t) * (0.75 + 0.25 * Math.cos(i * 1.7));
      left.push([x - ww - rr(0, 6), y + 4], [x - ww * 0.28, y - 16]);
      right.push([x + ww + rr(0, 6), y + 4], [x + ww * 0.28, y - 16]);
    }
    const p = [[x - 4, base + 30], ...left, [x, base - h - 14], ...right.reverse(), [x + 4, base + 30]];
    wash(parent, pts(p) + 'Z', fill, op);
  }
  (function forest() {
    const fo = L('forest');
    const rows = [
      { base: 1440, n: 26, h: [150, 260], w: [34, 52], fill: '#b9c8cc', op: .55 },
      { base: 1475, n: 20, h: [190, 330], w: [40, 62], fill: '#9db3ad', op: .62 },
      { base: 1500, n: 14, h: [240, 420], w: [46, 74], fill: '#86a097', op: .7 },
    ];
    rows.forEach((r, ri) => {
      const gg = g(fo);
      for (let i = 0; i < r.n; i++) {
        let x = rr(-40, W + 40);
        // keep the middle low so text and swans breathe
        const mid = Math.max(0, 1 - Math.abs(x - 540) / 300);
        const h = rr(r.h[0], r.h[1]) * (1 - 0.55 * mid);
        pine(gg, x, r.base + rr(-10, 10), h, rr(r.w[0], r.w[1]) * (1 - 0.3 * mid), r.fill, r.op);
      }
      el('rect', { x: 0, y: r.base - 220, width: W, height: 240, fill: 'url(#mistG)', opacity: .8 - ri * .15 }, fo);
    });
  })();

  // ---------------------------------------------------------------- lake
  (function lake() {
    const lk = L('lake');
    // lake drawn in front of the forest base, reflections included in forest layer
    const top = 1505;
    const shape = `M-20,${top} Q270,${top - 10} 540,${top} T1100,${top} L1100,1940 L-20,1940Z`;
    wash(lk, shape, 'url(#lakeG)', 0.95);
    // reflection of forest sits under the water tint (re-add on top softly)
    const ref = g(lk, { transform: 'translate(0,3010) scale(1,-1)', opacity: .22, filter: 'url(#blur6)' });
    const fo = L('forest');
    ref.appendChild(fo.children[0].cloneNode(true));
    ref.appendChild(fo.children[2].cloneNode(true));
    ref.appendChild(fo.children[4].cloneNode(true));
    // glints and ripple strokes
    for (let i = 0; i < 46; i++) {
      const y = rr(top + 20, 1910), x = rr(-40, W), len = rr(40, 190) * (0.6 + (y - top) / 600);
      path(lk, `M${f(x)},${f(y)} q${f(len / 2)},${f(rr(-3, 3))} ${f(len)},0`, {
        stroke: '#f7f9fb', 'stroke-width': rr(2, 5), 'stroke-opacity': rr(.35, .75), fill: 'none',
        'stroke-linecap': 'round', filter: 'url(#ink)' });
    }
    for (let i = 0; i < 18; i++) {
      const y = rr(top + 60, 1900), x = rr(0, W), len = rr(30, 110);
      ink(lk, `M${f(x)},${f(y)} q${f(len / 2)},${f(rr(-4, 4))} ${f(len)},0`, 1.3, .35);
    }
  })();

  // ---------------------------------------------------------------- glow behind text
  el('ellipse', { cx: 540, cy: 900, rx: 430, ry: 560, fill: 'url(#glowG)' }, L('glow'));

  // ---------------------------------------------------------------- chandelier
  (function chandelier() {
    const ch = g(L('chandelier'), { transform: 'translate(540,0) scale(.98)' });
    const gold = (d, w = 4) => path(ch, d, { fill: 'none', stroke: 'url(#goldG)', 'stroke-width': w, 'stroke-linecap': 'round', filter: 'url(#ink)' });
    const bead = (x, y, r = 3.4) => {
      el('circle', { cx: f(x), cy: f(y), r, fill: '#eef3f8', stroke: '#4a4a55', 'stroke-width': 1.3 }, ch);
    };
    // chain
    for (let y = 0; y < 92; y += 13) el('ellipse', { cx: 0, cy: y + 6, rx: 3.5, ry: 6.5, fill: 'none', stroke: 'url(#goldG)', 'stroke-width': 2.4 }, ch);
    // crown
    gold('M-34,128 Q0,96 34,128', 4);
    gold('M-40,132 L40,132', 6);
    for (let i = -3; i <= 3; i++) gold(`M${i * 11},128 l0,-16`, 2.5);
    el('circle', { cx: 0, cy: 98, r: 8, fill: 'url(#goldG)' }, ch);
    // crystal swags: crown -> middle ring
    const swag = (x0, y0, x1, y1, sag, step = 11) => {
      const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
      for (let i = 0; i <= n; i++) {
        const t = i / n; bead(lerp(x0, x1, t), lerp(y0, y1, t) + Math.sin(Math.PI * t) * sag);
      }
    };
    for (let i = 0; i < 7; i++) {
      const a = -36 + i * 12, b = -108 + i * 36;
      swag(a, 138, b, 250, 14, 17);
    }
    // middle ring
    el('ellipse', { cx: 0, cy: 256, rx: 120, ry: 16, fill: 'none', stroke: 'url(#goldG)', 'stroke-width': 7, filter: 'url(#ink)' }, ch);
    for (let i = 0; i < 6; i++) swag(-120 + i * 40, 262, -80 + i * 40, 262, 24, 10);
    // lower swags to big ring
    for (let i = 0; i < 7; i++) {
      const a = -114 + i * 38, b = -156 + i * 52;
      swag(a, 268, b, 380, 12, 17);
    }
    el('ellipse', { cx: 0, cy: 388, rx: 165, ry: 20, fill: 'none', stroke: 'url(#goldG)', 'stroke-width': 8, filter: 'url(#ink)' }, ch);
    for (let i = 0; i < 8; i++) swag(-165 + i * 41, 396, -124 + i * 41, 396, 34, 9);
    // pendant drops
    for (let i = 0; i < 9; i++) {
      const x = -150 + i * 37.5, y = 404 + Math.sin(Math.PI * i / 8) * 18;
      bead(x, y + 8, 3);
      path(ch, `M${x},${y + 14} q-8,16 0,26 q8,-10 0,-26Z`, { fill: '#eef3f8', stroke: '#4a4a55', 'stroke-width': 1.4 });
    }
    // centre cascade + finial
    for (let y = 400; y < 470; y += 9) bead(0, y, 3.2);
    path(ch, 'M0,472 q-14,22 0,40 q14,-18 0,-40Z', { fill: '#f1f5fa', stroke: '#4a4a55', 'stroke-width': 1.6 });
    el('circle', { cx: 0, cy: 474, r: 7, fill: 'url(#goldG)' }, ch);
    // sparkle glints
    [[-70, 300], [90, 212], [-130, 410], [120, 420], [30, 340]].forEach(([x, y]) => {
      path(ch, `M${x},${y - 12} L${x + 3},${y - 3} L${x + 12},${y} L${x + 3},${y + 3} L${x},${y + 12} L${x - 3},${y + 3} L${x - 12},${y} L${x - 3},${y - 3}Z`, { fill: '#ffffff', opacity: .9 });
    });
  })();

  // ---------------------------------------------------------------- swans
  function swan(parent, tx, ty, mirror, sc) {
    const s = g(parent, { transform: `translate(${tx},${ty}) scale(${mirror ? -sc : sc},${sc})` });
    // local coords: waterline y=16, breast toward +x, wing raised in a soft arch
    const wingTop = [[[118, -72], [60, -150], [-40, -214], [-122, -188]], [[-122, -188], [-172, -172], [-204, -122], [-216, -70]]];
    const body = 'M-216,-70 C-202,-20 -170,10 -120,16 L110,16 C150,14 168,-20 150,-56 C142,-68 130,-74 118,-72 ' +
                 `${C(...wingTop[0])} ${C(...wingTop[1])}Z`;
    // neck centreline (one lobe of the heart), tapered outline
    const n1 = [[130, -52], [122, -156], [24, -206], [34, -306]];
    const n2 = [[34, -306], [42, -394], [124, -436], [166, -402]];
    const centre = [];
    for (let i = 0; i <= 26; i++) centre.push(bez(...n1, i / 26));
    for (let i = 1; i <= 22; i++) centre.push(bez(...n2, i / 22));
    const Ls = [], Rs = [];
    centre.forEach((p, i) => {
      const q = centre[Math.min(i + 1, centre.length - 1)], o = centre[Math.max(i - 1, 0)];
      let dx = q[0] - o[0], dy = q[1] - o[1]; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
      const t = i / (centre.length - 1), w = lerp(26, 12, Math.pow(t, 0.75));
      Ls.push([p[0] - dy * w, p[1] + dx * w]); Rs.push([p[0] + dy * w, p[1] - dx * w]);
    });
    const neck = pts([...Ls, ...Rs.slice().reverse()]) + 'Z';
    el('ellipse', { cx: -30, cy: 24, rx: 200, ry: 16, fill: '#7f9cbc', opacity: .35, filter: 'url(#blur6)' }, s);
    washS(s, body, PAL.white, 1);
    // under-wing and belly shadow
    wash(s, 'M-200,-30 C-150,6 -40,14 110,14 C140,8 152,-8 152,-30 C80,-6 -70,-6 -200,-30Z', PAL.swanShade, .6);
    wash(s, 'M118,-60 C60,-52 -60,-64 -200,-66 C-120,-100 20,-96 118,-60Z', PAL.swanShade, .32);
    // feathers: rows of scallops following the wing arch, offset inward
    const wingPts = [];
    for (let i = 0; i <= 30; i++) wingPts.push(bez(...wingTop[0], i / 30));
    for (let i = 1; i <= 24; i++) wingPts.push(bez(...wingTop[1], i / 24));
    for (let r = 0; r < 4; r++) {
      const off = 16 + r * 24, from = 12 + r * 5, step = 5 - (r > 1 ? 1 : 0);
      const row = [];
      for (let i = from; i < wingPts.length - 2; i += step) {
        const p = wingPts[i], q = wingPts[Math.min(i + 1, wingPts.length - 1)];
        let dx = q[0] - p[0], dy = q[1] - p[1]; const m = Math.hypot(dx, dy) || 1;
        // inward normal (toward the body centre, below the arch)
        row.push([p[0] + dy / m * off, p[1] - dx / m * off]);
      }
      let d = `M${f(row[0][0])},${f(row[0][1])} `;
      for (let i = 1; i < row.length; i++) {
        const a = row[i - 1], b = row[i];
        d += `Q${f((a[0] + b[0]) / 2 - 6)},${f((a[1] + b[1]) / 2 + 16)} ${f(b[0])},${f(b[1])} `;
      }
      ink(s, d, 1.5, .62 - r * .08);
    }
    // long tail plumes
    ink(s, 'M-216,-70 q-8,-26 -2,-46 M-206,-84 q-2,-30 10,-50 M-190,-100 q6,-26 22,-40', 1.6, .75);
    washS(s, neck, PAL.white, 1);
    wash(s, pts(Rs.slice(4, 30)) + ' ' + pts(centre.slice(4, 30).reverse()).replace('M', 'L') + 'Z', PAL.swanShade, .5);
    ink(s, body, 2.6, .92);
    ink(s, pts(Ls.slice(5)), 2.4, .92);
    ink(s, pts(Rs.slice(5, Rs.length - 2)), 2.4, .92);
    // head in its own frame, aligned with the end of the neck
    const e0 = centre[centre.length - 3], e1 = centre[centre.length - 1];
    const ang = Math.atan2(e1[1] - e0[1], e1[0] - e0[0]) * 180 / Math.PI;
    const h = g(s, { transform: `translate(${f(e1[0])},${f(e1[1])}) rotate(${f(ang + 18)}) scale(1.3)` });
    const head = 'M-16,-12 C-4,-17 14,-16 22,-8 C26,-2 24,6 18,10 C8,13 -6,12 -16,10Z';
    washS(h, head, PAL.white, 1);
    const beak = 'M17,-7 C30,-6 44,-2 54,4 C56,6 55,8 52,8 C42,8 30,8 18,7Z';
    washS(h, beak, PAL.beak, 1);
    path(h, 'M12,-9 C18,-12 22,-8 21,-3 L20,7 C16,8 10,6 8,2 C6,-2 8,-7 12,-9Z', { fill: '#2b2220' });
    path(h, 'M18,4 C28,5 42,6 52,7', { fill: 'none', stroke: '#9b4e22', 'stroke-width': 1.2, opacity: .7 });
    el('circle', { cx: 4, cy: -4, r: 2.6, fill: '#1e1716' }, h);
    ink(h, head + ' ' + beak, 1.8, .88);
    // ripples
    ink(s, 'M-250,30 q40,10 90,2 M150,28 q40,8 90,-2 M-110,44 q60,10 140,0', 1.6, .45);
    return s;
  }
  (function swans() {
    swan(L('swanL'), 344, 1712, false, 0.9);
    swan(L('swanR'), 736, 1712, true, 0.9);
  })();

  // ---------------------------------------------------------------- florals
  function leaf(parent, x, y, len, wid, ang, col = PAL.leaf, op = .9) {
    const gg = g(parent, { transform: `translate(${f(x)},${f(y)}) rotate(${f(ang)})` });
    const d = `M0,0 C${f(len * .3)},${f(-wid)} ${f(len * .75)},${f(-wid * .8)} ${f(len)},0 C${f(len * .75)},${f(wid * .8)} ${f(len * .3)},${f(wid)} 0,0Z`;
    washS(gg, d, col, op);
    ink(gg, `M2,0 Q${f(len * .5)},${f(-wid * .15)} ${f(len * .92)},0`, 1.2, .55);
    ink(gg, d, 1.5, .75);
  }
  function blade(parent, x, y, len, ang, bend, col = PAL.sage) {
    const gg = g(parent, { transform: `translate(${f(x)},${f(y)}) rotate(${f(ang)})` });
    const d = `M-7,0 Q${f(bend)},${f(-len * .55)} ${f(bend * 1.6)},${f(-len)} Q${f(bend + 6)},${f(-len * .5)} 7,0Z`;
    wash(gg, d, col, .85);
    ink(gg, d, 1.3, .6);
  }
  function stem(parent, x0, y0, x1, y1, bend, w = 5) {
    const d = `M${f(x0)},${f(y0)} Q${f((x0 + x1) / 2 + bend)},${f((y0 + y1) / 2)} ${f(x1)},${f(y1)}`;
    path(parent, d, { fill: 'none', stroke: PAL.sageDeep, 'stroke-width': w, 'stroke-linecap': 'round', filter: 'url(#wc)' });
    ink(parent, d, 1.2, .55);
  }
  // star-gazer lily: six recurved petals with spots and stamens
  function starLily(parent, x, y, r, ang, col = PAL.blush, deep = PAL.blushDeep) {
    const gg = g(parent, { transform: `translate(${f(x)},${f(y)}) rotate(${f(ang)})` });
    for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) {
      const a = i * 120 + k * 60 + rr(-8, 8), rl = r * (k ? .92 : 1) * rr(.92, 1.05);
      const p = g(gg, { transform: `rotate(${f(a)})` });
      const d = `M0,0 C${f(rl * .25)},${f(-rl * .32)} ${f(rl * .7)},${f(-rl * .3)} ${f(rl)},${f(-rl * .04)} C${f(rl * .82)},${f(rl * .12)} ${f(rl * .4)},${f(rl * .26)} 0,0Z`;
      washS(p, d, col, .95);
      wash(p, `M0,0 C${f(rl * .3)},${f(-rl * .07)} ${f(rl * .6)},${f(-rl * .06)} ${f(rl * .85)},${f(-rl * .02)} C${f(rl * .6)},${f(rl * .05)} ${f(rl * .3)},${f(rl * .06)} 0,0Z`, deep, .7);
      for (let j = 0; j < 6; j++) el('circle', { cx: f(rr(.18, .55) * rl), cy: f(rr(-.1, .1) * rl), r: f(rr(1.6, 3.2)), fill: PAL.wine, opacity: .75 }, p);
      ink(p, d, 1.5, .8);
      ink(p, `M${f(rl * .12)},0 Q${f(rl * .5)},${f(-rl * .05)} ${f(rl * .9)},${f(-rl * .03)}`, 1, .45);
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 60 + 25, l = r * .55;
      const ex = Math.cos(a * Math.PI / 180) * l, ey = Math.sin(a * Math.PI / 180) * l;
      path(gg, `M0,0 Q${f(ex * .5)},${f(ey * .5 - 6)} ${f(ex)},${f(ey)}`, { fill: 'none', stroke: '#9bb07d', 'stroke-width': 1.6 });
      el('ellipse', { cx: f(ex), cy: f(ey), rx: 6, ry: 2.6, fill: '#a5522e', transform: `rotate(${a + 90} ${f(ex)} ${f(ey)})` }, gg);
    }
  }
  // calla lily trumpet
  function calla(parent, x, y, s, ang) {
    const gg = g(parent, { transform: `translate(${f(x)},${f(y)}) rotate(${f(ang)}) scale(${s})` });
    const d = 'M0,0 C-10,-30 -34,-70 -40,-112 C-28,-120 -10,-112 6,-126 C22,-136 44,-128 46,-112 C34,-96 24,-60 10,-4Z';
    washS(gg, d, '#fbf9f2', 1);
    wash(gg, 'M0,0 C-6,-30 -22,-70 -30,-108 C-18,-80 -8,-40 6,-2Z', '#d8dcc6', .6);
    path(gg, 'M4,-30 C2,-60 6,-90 14,-108', { fill: 'none', stroke: '#e6c35a', 'stroke-width': 7, 'stroke-linecap': 'round', filter: 'url(#wc)' });
    ink(gg, d, 1.7, .85);
    ink(gg, 'M-40,-112 C-24,-100 -6,-104 6,-126', 1.2, .6);
    path(gg, 'M0,0 L0,24', { stroke: '#a7b98c', 'stroke-width': 9, 'stroke-linecap': 'round', filter: 'url(#wc)' });
  }
  // garden rose / ranunculus: cupped outer petals, then a tight spiral of inner petals
  function peony(parent, x, y, r, col = PAL.wine, light = '#a9425a') {
    const gg = g(parent, { transform: `translate(${f(x)},${f(y)}) rotate(${f(rr(0, 360))})` });
    const petal = (a, len, wid, c, op) => {
      const p = g(gg, { transform: `rotate(${f(a)})` });
      const d = `M0,0 C${f(len * .25)},${f(-wid)} ${f(len * 1.02)},${f(-wid * 1.05)} ${f(len)},0 C${f(len * 1.02)},${f(wid * 1.05)} ${f(len * .25)},${f(wid)} 0,0Z`;
      washS(p, d, c, op);
      ink(p, `M${f(len * .55)},${f(-wid * .95)} C${f(len * 1.05)},${f(-wid * .8)} ${f(len * 1.05)},${f(wid * .8)} ${f(len * .55)},${f(wid * .95)}`, 1.4, .7);
    };
    for (let i = 0; i < 7; i++) petal(i * 51.4 + rr(-8, 8), r * rr(.95, 1.05), r * .5, col, .95);
    for (let i = 0; i < 6; i++) petal(i * 60 + 25 + rr(-8, 8), r * .74, r * .4, light, .92);
    for (let i = 0; i < 5; i++) petal(i * 72 + 50, r * .5, r * .3, col, .95);
    // spiral heart
    for (let i = 0; i < 6; i++) {
      const rad = r * (.38 - i * .055), a0 = i * 1.9;
      const p0 = [Math.cos(a0) * rad, Math.sin(a0) * rad], p1 = [Math.cos(a0 + 2.6) * rad, Math.sin(a0 + 2.6) * rad];
      const d = `M${f(p0[0])},${f(p0[1])} A${f(rad)},${f(rad)} 0 0 1 ${f(p1[0])},${f(p1[1])}`;
      path(gg, d, { fill: 'none', stroke: i % 2 ? PAL.wineDeep : light, 'stroke-width': r * .09, filter: 'url(#wc)', opacity: .85 });
      ink(gg, d, 1.2, .65);
    }
    el('circle', { cx: 0, cy: 0, r: r * .07, fill: PAL.wineDeep }, gg);
  }
  // spray of small buds / blossoms (orchid-like)
  function spray(parent, x, y, len, ang, col = PAL.blush) {
    const gg = g(parent, { transform: `translate(${f(x)},${f(y)}) rotate(${f(ang)})` });
    path(gg, `M0,0 Q${f(len * .2)},${f(-len * .55)} ${f(len * .05)},${f(-len)}`, { fill: 'none', stroke: '#8da07a', 'stroke-width': 3, 'stroke-linecap': 'round', filter: 'url(#ink)' });
    for (let i = 0; i < 6; i++) {
      const t = .35 + i * .12, p = bez([0, 0], [len * .2, -len * .55 * .66], [len * .15, -len * .8], [len * .05, -len], t);
      const s = lerp(16, 7, i / 5);
      const b = g(gg, { transform: `translate(${f(p[0])},${f(p[1])})` });
      for (let k = 0; k < 5; k++) {
        const a = k * 72 + rr(-10, 10);
        wash(b, `M0,0 C${f(s * .3)},${f(-s * .5)} ${f(s)},${f(-s * .4)} ${f(s)},0 C${f(s)},${f(s * .4)} ${f(s * .3)},${f(s * .5)} 0,0Z`, col, .92, { transform: `rotate(${f(a)})` });
      }
      el('circle', { cx: 0, cy: 0, r: s * .22, fill: PAL.wine, opacity: .8 }, b);
    }
  }
  function babyBreath(parent, x, y, n = 14, spread = 60) {
    for (let i = 0; i < n; i++) {
      const px = x + rr(-spread, spread), py = y + rr(-spread, spread * .6);
      path(parent, `M${f(x)},${f(y + spread)} Q${f((x + px) / 2)},${f(py + 30)} ${f(px)},${f(py)}`, { fill: 'none', stroke: '#9bae86', 'stroke-width': 1.3, opacity: .8 });
      el('circle', { cx: f(px), cy: f(py), r: f(rr(3, 5.5)), fill: '#fffdf8', stroke: '#b8b2a6', 'stroke-width': .8 }, parent);
    }
  }
  function lilyPad(parent, x, y, rx, ry, ang = 0) {
    const gg = g(parent, { transform: `translate(${f(x)},${f(y)}) rotate(${f(ang)})` });
    const d = `M0,0 L${f(rx * .96)},${f(-ry * .25)} A${rx},${ry} 0 1 1 ${f(rx * .96)},${f(ry * .25)}Z`;
    wash(gg, d, '#93ad83', .92);
    for (let i = 0; i < 7; i++) {
      const a = .4 + i * .8;
      ink(gg, `M0,0 L${f(Math.cos(a) * rx * .85)},${f(Math.sin(a) * ry * .85)}`, 1, .35);
    }
    ink(gg, d, 1.5, .7);
  }
  function waterLily(parent, x, y, r) {
    const gg = g(parent, { transform: `translate(${f(x)},${f(y)})` });
    const petal = (a, l, w, col, op) => {
      const p = g(gg, { transform: `rotate(${f(a)}) scale(1,.55)` });
      const d = `M0,0 C${f(w)},${f(-l * .3)} ${f(w * .7)},${f(-l * .85)} 0,${f(-l)} C${f(-w * .7)},${f(-l * .85)} ${f(-w)},${f(-l * .3)} 0,0Z`;
      washS(p, d, col, op);
      ink(p, d, 1.4, .7);
    };
    for (let i = 0; i < 8; i++) petal(i * 45 + 90, r, r * .32, '#f6d9df', .95);
    for (let i = 0; i < 6; i++) petal(i * 60 + 120, r * .8, r * .28, PAL.blush, .95);
    // upright front petals for volume
    const up = (dx, rot, col) => {
      const d = `M${dx},0 C${dx + 12},-${r * .4} ${dx + 6},-${r * .75} ${dx},-${r * .9} C${dx - 6},-${r * .75} ${dx - 12},-${r * .4} ${dx},0Z`;
      washS(gg, d, col, .95, { transform: `rotate(${rot} ${dx} 0)` });
      ink(gg, d, 1.4, .75, { transform: `rotate(${rot} ${dx} 0)` });
    };
    up(-r * .32, -24, '#f4cdd6'); up(r * .32, 24, '#f4cdd6'); up(-r * .12, -8, PAL.blushDeep); up(r * .12, 8, PAL.blushDeep); up(0, 0, '#f6d9df');
    el('ellipse', { cx: 0, cy: -r * .18, rx: r * .16, ry: r * .08, fill: '#ecc760' }, gg);
  }

  // left floral cluster
  (function floraL() {
    const fl = L('floraL');
    for (let i = 0; i < 12; i++) blade(fl, rr(-10, 170), 1960, rr(240, 480), rr(-26, 8), rr(-60, 20));
    stem(fl, 90, 1960, 150, 1520, -40, 6); calla(fl, 150, 1520, 1.25, 12);
    stem(fl, 40, 1960, 58, 1605, 20, 6); calla(fl, 58, 1605, 1.05, -14);
   
    spray(fl, 262, 1950, 300, 10);
    leaf(fl, 40, 1760, 170, 46, -60); leaf(fl, 140, 1800, 190, 50, -25); leaf(fl, 10, 1640, 150, 40, -80);
    leaf(fl, 200, 1880, 170, 44, -10, PAL.sageDeep);
    starLily(fl, 80, 1440, 108, 14);
    peony(fl, 60, 1830, 82);
    peony(fl, 228, 1878, 64, '#8f2f44', '#b65a6f');
    starLily(fl, 340, 1846, 74, -30);
    babyBreath(fl, 18, 1530, 16, 55);
    peony(fl, -4, 1350, 70, '#8f2f44', '#b65a6f');
    leaf(fl, 50, 1360, 120, 30, -30); leaf(fl, 20, 1300, 110, 28, -110);
  })();

  // right floral cluster (different arrangement, not a mirror)
  (function floraR() {
    const fl = L('floraR');
    for (let i = 0; i < 12; i++) blade(fl, rr(910, 1090), 1960, rr(240, 480), rr(-8, 26), rr(-20, 60));
    stem(fl, 1000, 1960, 950, 1560, 40, 6); calla(fl, 950, 1560, 1.2, -14);
    stem(fl, 1060, 1960, 1040, 1650, -20, 6); calla(fl, 1040, 1650, 1.0, 10);
    spray(fl, 830, 1950, 290, -8);
    leaf(fl, 1050, 1770, 170, 46, -125); leaf(fl, 950, 1820, 190, 50, -150); leaf(fl, 1080, 1620, 150, 40, -100);
    leaf(fl, 880, 1890, 160, 42, -170, PAL.sageDeep);
    starLily(fl, 1000, 1400, 116, -20);
    peony(fl, 1020, 1840, 86);
    peony(fl, 860, 1885, 62, '#8f2f44', '#b65a6f');
    starLily(fl, 738, 1860, 70, 30);
    babyBreath(fl, 1060, 1500, 16, 55);
    peony(fl, 1086, 1290, 68, '#8f2f44', '#b65a6f');
    leaf(fl, 1030, 1300, 120, 30, -150); leaf(fl, 1060, 1250, 110, 28, -70);
  })();

  // lily pads + water lilies in front of the swans
  (function pads() {
    const pd = L('pads');
    lilyPad(pd, 300, 1792, 70, 22, 6); lilyPad(pd, 650, 1830, 84, 25, -4); lilyPad(pd, 470, 1872, 64, 19, 10);
    lilyPad(pd, 820, 1790, 58, 17, -8); lilyPad(pd, 180, 1890, 74, 21, 0);
    const fc = L('floraC');
    waterLily(fc, 312, 1784, 46); waterLily(fc, 640, 1820, 54); waterLily(fc, 812, 1782, 38);
  })();

  // ---------------------------------------------------------------- drapes
  // A drape is a fan of fold curves that gather at a tie-back, then flare to a ruffled hem.
  function drape(parent, o) {
    const { topL, topR, tie, tieW, botL, botR, hem, folds, fill, shade, hemWave } = o;
    const curves = [];
    const ts = [0];
    for (let i = 1; i < folds - 1; i++) ts.push((i + rr(-.32, .32)) / (folds - 1));
    ts.push(1);
    for (let i = 0; i < folds; i++) {
      const t = ts[i];
      const top = [lerp(topL, topR, t), -30];
      const tp = [tie[0] - tieW / 2 + tieW * t, tie[1]];
      const bt = [lerp(botL, botR, t), hem + Math.sin(t * Math.PI * hemWave) * 26];
      const a = [top, [top[0] + (t * 20), tie[1] * .35], [tp[0] + t * (topR - tie[0]) * .28, tie[1] * .78], tp];
      const b = [tp, [tp[0] + t * 34, tie[1] + (hem - tie[1]) * .3], [bt[0], tie[1] + (hem - tie[1]) * .72], bt];
      const sample = [];
      for (let k = 0; k <= 40; k++) sample.push(bez(...a, k / 40));
      for (let k = 1; k <= 30; k++) sample.push(bez(...b, k / 30));
      curves.push({ a, b, sample });
    }
    const outer = curves[curves.length - 1];
    // base silhouette
    const sil = `M-40,-30 L${f(topR)},-30 ${C(...outer.a)} ${C(...outer.b)} ` +
      ruffle(outer.b[3], [botL - 60, hem + 10], 9, 22) + ` L-40,${hem + 20}Z`;
    washS(parent, sil, fill, .97);
    // pleat shading: every other strip a darker wash
    for (let i = 0; i < folds - 1; i += 2) {
      const s1 = curves[i].sample, s2 = curves[i + 1].sample;
      const d = pts([...s1.map(([x, y]) => [x + 6, y]), ...s2.slice().reverse().map(([x, y]) => [x - 4, y])]) + 'Z';
      wash(parent, d, shade, .2);
    }
    // ink folds: the edge is drawn whole, inner folds as broken partial strokes like a quick pen sketch
    curves.forEach((c, i) => {
      if (i === 0) return;
      if (i === curves.length - 1) {
        ink(parent, `M${f(c.a[0][0])},${f(c.a[0][1])} ${C(...c.a)} ${C(...c.b)}`, 3.2, .95);
        return;
      }
      const sm = c.sample, n = sm.length;
      const a0 = Math.floor(rr(0, 14)), a1 = Math.floor(rr(30, 40));
      ink(parent, pts(sm.slice(a0, a1)), rr(1.6, 2.4), .8);
      const b0 = Math.floor(rr(43, 50)), b1 = n - Math.floor(rr(0, 8));
      ink(parent, pts(sm.slice(b0, b1)), rr(1.6, 2.4), .8);
      // secondary hairline crease
      if (rnd() < .6) {
        const k0 = Math.floor(rr(4, 20)), k1 = k0 + Math.floor(rr(8, 16));
        ink(parent, pts(sm.slice(k0, k1).map(([x, y]) => [x + 9, y + 4])), 1.1, .5);
      }
    });
    ink(parent, `M${f(outer.b[3][0])},${f(outer.b[3][1])} ` + ruffle(outer.b[3], [botL - 60, hem + 10], 9, 22), 2.6, .9);
  }
  function ruffle(from, to, n, amp) {
    let d = '';
    for (let i = 1; i <= n; i++) {
      const t0 = (i - 1) / n, t1 = i / n;
      const x0 = lerp(from[0], to[0], t0), y0 = lerp(from[1], to[1], t0);
      const x1 = lerp(from[0], to[0], t1), y1 = lerp(from[1], to[1], t1);
      d += `Q${f((x0 + x1) / 2)},${f((y0 + y1) / 2 + (i % 2 ? amp : -amp * .4))} ${f(x1)},${f(y1)} `;
    }
    return d;
  }
  function bow(parent, x, y, s = 1) {
    const b = g(parent, { transform: `translate(${x},${y}) scale(${s})` });
    const loops = 'M0,0 C-30,-56 -96,-50 -84,-4 C-76,24 -30,14 0,0Z M0,0 C30,-56 96,-50 84,-4 C76,24 30,14 0,0Z';
    const tails = 'M-4,4 C-18,44 -30,92 -58,140 L-40,148 C-20,110 -6,60 4,6Z M4,4 C16,46 24,88 46,132 L62,122 C38,90 18,48 6,4Z';
    wash(b, tails, PAL.wine, .95); wash(b, loops, PAL.wine, .95);
    wash(b, 'M-6,-2 C-26,-36 -70,-36 -66,-8 C-50,-24 -26,-16 -6,-2Z M6,-2 C26,-36 70,-36 66,-8 C50,-24 26,-16 6,-2Z', '#a33a50', .8);
    el('ellipse', { cx: 0, cy: 0, rx: 14, ry: 12, fill: PAL.wineDeep, filter: 'url(#wc)' }, b);
    ink(b, loops, 2.2, .9); ink(b, tails, 2, .85);
    ink(b, 'M-20,-6 q-26,-22 -50,-12 M20,-6 q26,-22 50,-12', 1.3, .6);
  }
  function drapePair(side) {
    const mirror = side === 'R';
    const back = g(L('drapeBack' + side), mirror ? { transform: `translate(${W},0) scale(-1,1)` } : {});
    const front = g(L('drapeFront' + side), mirror ? { transform: `translate(${W},0) scale(-1,1)` } : {});
    seed = mirror ? 99 : 7;
    drape(back, { topL: -40, topR: 418, tie: [172, 1090], tieW: 96, botL: -40, botR: 336, hem: 1570, folds: 9,
      fill: PAL.rose, shade: PAL.roseShade, hemWave: 3 });
    drape(front, { topL: -40, topR: 352, tie: [104, 1000], tieW: 76, botL: -40, botR: 256, hem: 1450, folds: 10,
      fill: PAL.ivory, shade: PAL.ivoryShade, hemWave: 2 });
    bow(front, 118, 996, .9);
  }
  drapePair('L'); drapePair('R');

  // ---------------------------------------------------------------- paper
  el('rect', { x: 0, y: 0, width: W, height: H, filter: 'url(#paper)' }, L('paper'));

  // ---------------------------------------------------------------- layer switch
  // ?layers=sky,clouds  shows only these (others hidden). ?text=card|p1..p4 shows a text page.
  const q = new URLSearchParams(location.search);
  const only = q.get('layers');
  if (only) {
    const keep = new Set(only.split(','));
    document.querySelectorAll('[id^="L-"]').forEach(n => { if (!keep.has(n.id.slice(2))) n.style.display = 'none'; });
  }
  if (q.get('rawpaper') !== null) { /* full-strength texture, multiplied later in compositing */ }
  else if (q.get('nopaper') !== null) L('paper').style.display = 'none';
  else L('paper').setAttribute('style', 'mix-blend-mode:multiply;opacity:.32');
  const t = q.get('text');
  if (t) document.getElementById('T-' + t).classList.add('on');
  document.fonts.ready.then(() => { document.body.dataset.ready = '1'; });
})();

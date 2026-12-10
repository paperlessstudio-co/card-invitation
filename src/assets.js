/* Coquette Princess – Pink Champagne
 * Shared art library: every asset is an original SVG drawn in code.
 * Each function returns a complete SVG document string; use toURL() for <img src>.
 */
(function (root) {
  const PAL = {
    blush: '#FCE9EE', pastel: '#F5C9D5', rose: '#EAB9C7',
    champ: '#E8D5C5', gold: '#D6B58C', ivory: '#FFF9F6',
  };

  const SATIN = {
    pink:  { hi: '#FFF4F7', base: '#F6CAD6', mid: '#EDB2C3', deep: '#DC97AC', shadow: '#B9798F', line: '#C9879C' },
    champ: { hi: '#FFF9F0', base: '#EEDCC6', mid: '#E0C3A1', deep: '#CBA67F', shadow: '#A8845F', line: '#B9946C' },
    organza: { hi: '#FFFFFF', base: '#FDF2F5', mid: '#F6DDE4', deep: '#EBC5D0', shadow: '#CFA0AE', line: '#D9AEBB' },
    rose:  { hi: '#FBE3EA', base: '#EAB9C7', mid: '#DFA2B4', deep: '#CC8399', shadow: '#A8667C', line: '#B7738A' },
  };

  // ---------- helpers ----------
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const f = (n) => Math.round(n * 100) / 100;
  function svg(w, h, body, defs = '', extra = '') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" ${extra}><defs>${defs}</defs>${body}</svg>`;
  }
  function toURL(s) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); }
  function lin(id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, extra = '') {
    return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}>` +
      stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join('') +
      `</linearGradient>`;
  }
  function rad(id, stops, cx = .5, cy = .5, r = .5, fx, fy, extra = '') {
    return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${fx != null ? ` fx="${fx}" fy="${fy}"` : ''} ${extra}>` +
      stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join('') +
      `</radialGradient>`;
  }
  const blurF = (id, sd) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${sd}"/></filter>`;
  const shadowF = (id, dy, sd, color, op) =>
    `<filter id="${id}" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="${dy}" stdDeviation="${sd}" flood-color="${color}" flood-opacity="${op}"/></filter>`;
  const GOLD_STOPS = [[0, '#B88F5E'], [.25, '#E4C99F'], [.5, '#F6E6C8'], [.72, '#D3AF80'], [1, '#B08657']];

  // ---------- SATIN BOW ----------
  // viewBox 600 x 520, knot centred at (300, 212). Parts share the viewBox so they can be animated separately.
  const BOW_W = 600, BOW_H = 520, BOW_KNOT = [300, 212];
  function bowDefs(p) {
    return lin('gLoop', [[0, p.hi], [.3, p.base], [.68, p.mid], [1, p.deep]]) +
      lin('gLoopBack', [[0, p.mid], [.55, p.deep], [1, p.shadow]]) +
      lin('gTail', [[0, p.mid], [.12, p.hi], [.3, p.base], [.45, p.deep], [.52, p.shadow], [.6, p.mid], [.78, p.hi], [1, p.base]], 0, 0, .35, 1) +
      lin('gTailR', [[0, p.mid], [.15, p.base], [.32, p.hi], [.46, p.mid], [.55, p.shadow], [.63, p.deep], [.82, p.base], [1, p.hi]], 1, 0, .65, 1) +
      lin('gKnot', [[0, p.deep], [.25, p.mid], [.45, p.hi], [.7, p.base], [1, p.deep]], 0, 0, 1, 0) +
      lin('gOpen', [[0, p.shadow], [.6, p.deep], [1, p.mid]], 0, 0, 1, 1) +
      blurF('b2', 2) + blurF('b4', 4) + blurF('b7', 7) +
      shadowF('sh', 10, 9, p.shadow, .32);
  }
  function bowLoopL(p) {
    return `<path d="M296,196 C252,146 164,84 100,96 C50,106 34,168 58,214 C80,256 152,266 232,246 C262,238 282,230 296,222 Z" fill="url(#gLoop)" stroke="${p.line}" stroke-opacity=".4" stroke-width="1.2"/>
      <path d="M296,201 C252,170 176,122 116,128 C104,172 134,210 200,230 C242,230 274,222 296,215 Z" fill="${p.hi}" opacity=".28" filter="url(#b2)"/>
      <path d="M104,126 C76,138 70,192 92,220 C114,244 166,244 200,232 C156,218 118,188 104,126 Z" fill="url(#gOpen)" opacity=".9"/>
      <path d="M104,126 C118,188 156,218 200,232" fill="none" stroke="${p.hi}" stroke-width="3" opacity=".7" filter="url(#b2)"/>
      <path d="M296,203 C272,190 240,184 214,190 C240,204 268,214 296,220 Z" fill="${p.deep}" opacity=".85"/>
      <path d="M112,104 C170,96 240,140 290,192" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".7" filter="url(#b4)"/>
      <path d="M60,180 C58,150 70,122 92,108" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55" filter="url(#b2)"/>
      <path d="M288,208 C246,196 196,186 150,168" fill="none" stroke="${p.deep}" stroke-width="2" opacity=".4" filter="url(#b2)"/>
      <path d="M210,246 C246,240 276,230 292,222" fill="none" stroke="${p.shadow}" stroke-width="3" opacity=".35" filter="url(#b2)"/>`;
  }
  function bowBackL(p) {
    return `<path d="M298,194 C284,146 240,72 186,58 C140,46 124,96 146,136 C172,180 250,198 298,206 Z" fill="url(#gLoopBack)" stroke="${p.line}" stroke-opacity=".35"/>
      <path d="M150,70 C130,90 132,124 150,140 C168,160 200,172 226,178 C196,156 166,120 150,70 Z" fill="${p.shadow}" opacity=".45" filter="url(#b2)"/>
      <path d="M190,68 C232,80 268,130 292,186" fill="none" stroke="${p.hi}" stroke-width="6" stroke-linecap="round" opacity=".6" filter="url(#b2)"/>`;
  }
  function bowTails(p) {
    return `<path d="M284,224 C262,300 212,372 170,430 C150,458 150,476 156,488 L188,470 L206,502 C222,470 232,446 246,410 C270,350 296,300 310,234 Z" fill="url(#gTail)" stroke="${p.line}" stroke-opacity=".4"/>
      <path d="M296,240 C280,316 244,380 206,436" fill="none" stroke="#fff" stroke-width="5" opacity=".5" filter="url(#b2)"/>
      <path d="M316,224 C344,306 392,366 424,420 C440,450 440,470 432,490 L404,474 L388,508 C380,470 368,446 352,414 C326,356 306,310 292,234 Z" fill="url(#gTailR)" stroke="${p.line}" stroke-opacity=".4"/>
      <path d="M306,240 C326,318 362,378 400,432" fill="none" stroke="#fff" stroke-width="5" opacity=".45" filter="url(#b2)"/>`;
  }
  function bowKnot(p) {
    return `<path d="M279,182 C290,175 310,175 321,182 C328,203 328,225 321,244 C310,251 290,251 279,244 C272,225 272,203 279,182 Z" fill="url(#gKnot)" stroke="${p.line}" stroke-opacity=".5" stroke-width="1.2"/>
      <path d="M288,186 C295,205 295,226 289,244" fill="none" stroke="${p.deep}" stroke-width="2" opacity=".55" filter="url(#b2)"/>
      <path d="M312,186 C305,205 305,226 311,244" fill="none" stroke="${p.deep}" stroke-width="2" opacity=".55" filter="url(#b2)"/>
      <path d="M298,186 C300,205 300,226 298,242" fill="none" stroke="#fff" stroke-width="4" opacity=".55" filter="url(#b2)"/>`;
  }
  const MIRROR = (s) => `<g transform="translate(${BOW_W},0) scale(-1,1)">${s}</g>`;
  function bowPart(part, pal = 'pink', opts = {}) {
    const p = SATIN[pal];
    const parts = {
      back: bowBackL(p) + MIRROR(bowBackL(p)),
      tails: bowTails(p),
      left: bowLoopL(p),
      right: MIRROR(bowLoopL(p)),
      knot: bowKnot(p),
    };
    const body = part === 'full'
      ? parts.back + parts.tails + parts.left + parts.right + parts.knot
      : parts[part];
    const op = opts.opacity != null ? ` opacity="${opts.opacity}"` : '';
    return svg(BOW_W, BOW_H, `<g filter="url(#sh)"${op}>${body}</g>`, bowDefs(p));
  }

  // ---------- FLOWERS ----------
  function flowerDefs() {
    return lin('pk', [[0, '#DE93A9'], [.45, '#F1BCCB'], [1, '#FDEAF0']], 0, 1, 0, 0) +
      lin('pkIn', [[0, '#CF7F98'], [.6, '#EBAFC0'], [1, '#F9D9E2']], 0, 1, 0, 0) +
      lin('cr', [[0, '#DCC0A2'], [.5, '#F1E1CF'], [1, '#FFF8F0']], 0, 1, 0, 0) +
      lin('crIn', [[0, '#CDAA85'], [.6, '#EAD3BA'], [1, '#FBEFE3']], 0, 1, 0, 0) +
      lin('ra', [[0, '#E6A0B4'], [1, '#FBE2E9']], 0, 1, 0, 0) +
      lin('ch', [[0, '#D8BC98'], [1, '#F8EBDC']], 0, 1, 0, 0) +
      lin('lf', [[0, '#9DA98A'], [1, '#D3DAC2']], 0, 0, 1, 1) +
      rad('pearlG', [[0, '#FFFFFF'], [.35, '#FCF7F3'], [.75, '#EDE2DA'], [1, '#C9B8AE']], .5, .5, .5, .35, .3) +
      blurF('fb2', 2) + blurF('fb5', 5) +
      shadowF('fsh', 8, 8, '#B47F8E', .3) + shadowF('fsh2', 4, 4, '#B47F8E', .25);
  }
  function petal(L, W) {
    return `M0 0 C${f(-W * .75)} ${f(-L * .22)} ${f(-W * .7)} ${f(-L * .86)} ${f(-W * .32)} ${f(-L)} ` +
      `Q${f(-W * .16)} ${f(-L * 1.07)} 0 ${f(-L * .96)} Q${f(W * .16)} ${f(-L * 1.07)} ${f(W * .32)} ${f(-L)} ` +
      `C${f(W * .7)} ${f(-L * .86)} ${f(W * .75)} ${f(-L * .22)} 0 0Z`;
  }
  function ring(n, L, W, grad, stroke, rand, rot0 = 0, jitter = 10, opacity = 1) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const a = rot0 + (360 / n) * i + (rand() - .5) * jitter;
      const l = L * (0.9 + rand() * .2), w = W * (0.88 + rand() * .24);
      s += `<path d="${petal(l, w)}" transform="rotate(${f(a)})" fill="url(#${grad})" stroke="${stroke}" stroke-width=".9" stroke-opacity=".38" opacity="${opacity}"/>`;
    }
    return s;
  }
  function peony(r, seed = 1) {
    const R = rng(seed);
    return `<g transform="scale(1,.86)">` +
      ring(11, r, r * .66, 'pk', '#C97A92', R, 0, 14) +
      ring(10, r * .82, r * .58, 'pk', '#C97A92', R, 17, 14) +
      ring(9, r * .62, r * .5, 'pkIn', '#C06F88', R, 8, 16) +
      ring(8, r * .44, r * .42, 'pk', '#C06F88', R, 25, 18) +
      ring(7, r * .28, r * .34, 'pkIn', '#B9667F', R, 3, 20) +
      `<circle r="${f(r * .14)}" fill="#E7A9BA"/>` +
      ring(5, r * .16, r * .2, 'pk', '#B9667F', R, 40, 30) +
      `<ellipse rx="${f(r * .5)}" ry="${f(r * .35)}" cy="${f(-r * .25)}" fill="#fff" opacity=".18" filter="url(#fb5)"/>` +
      `</g>`;
  }
  function rose(r, seed = 2, tone = 'cr') {
    const R = rng(seed);
    const inG = tone === 'cr' ? 'crIn' : 'pkIn';
    const st = tone === 'cr' ? '#B8936D' : '#C06F88';
    let spiral = '';
    for (let i = 0; i < 4; i++) {
      const rr = r * (.36 - i * .075);
      const a = i * 70 + R() * 30;
      spiral += `<path d="M${f(-rr)} 0 A${f(rr)} ${f(rr * .8)} 0 1 1 ${f(rr * .6)} ${f(rr * .5)}" transform="rotate(${f(a)})" fill="url(#${inG})" stroke="${st}" stroke-width="1.1" stroke-opacity=".55"/>`;
    }
    return `<g transform="scale(1,.88)">` +
      ring(8, r, r * .9, tone, st, R, 0, 12) +
      ring(7, r * .74, r * .78, tone, st, R, 22, 14) +
      ring(6, r * .52, r * .66, inG, st, R, 10, 16) +
      `<circle r="${f(r * .34)}" fill="url(#${inG})" stroke="${st}" stroke-opacity=".4"/>` + spiral +
      `<ellipse rx="${f(r * .45)}" ry="${f(r * .3)}" cy="${f(-r * .3)}" fill="#fff" opacity=".22" filter="url(#fb5)"/>` +
      `</g>`;
  }
  function ranunculus(r, seed = 3, grad = 'ra') {
    const R = rng(seed);
    let s = '';
    const rings = 7;
    for (let k = rings; k >= 1; k--) {
      const rr = r * k / rings;
      const n = 6 + k * 2;
      for (let i = 0; i < n; i++) {
        const a = (360 / n) * i + R() * 20;
        s += `<path d="${petal(rr, rr * .9 * (6 / n) * 1.9)}" transform="rotate(${f(a)})" fill="url(#${grad})" stroke="#C47790" stroke-width=".7" stroke-opacity=".35"/>`;
      }
    }
    return `<g transform="scale(1,.9)">${s}<circle r="${f(r * .12)}" fill="#A8AE88"/><circle r="${f(r * .06)}" cx="-2" cy="-2" fill="#D8DCC4"/></g>`;
  }
  function babysBreath(len, seed = 4, rot = 0) {
    const R = rng(seed);
    let s = `<g transform="rotate(${rot})">`;
    const tips = [];
    for (let i = 0; i < 6; i++) {
      const ex = (R() - .5) * len * .9, ey = -len * (.55 + R() * .45);
      s += `<path d="M0 0 Q${f(ex * .3)} ${f(ey * .6)} ${f(ex)} ${f(ey)}" stroke="#B9C0A6" stroke-width="1.3" fill="none"/>`;
      tips.push([ex, ey]);
    }
    for (const [x, y] of tips) {
      for (let j = 0; j < 7; j++) {
        const dx = x + (R() - .5) * 26, dy = y + (R() - .5) * 22;
        s += `<circle cx="${f(dx)}" cy="${f(dy)}" r="${f(2.6 + R() * 2.4)}" fill="#FFFDFB" stroke="#E3D5CF" stroke-width=".6"/>`;
      }
    }
    return s + `</g>`;
  }
  function leaf(len, rot) {
    const w = len * .32;
    return `<g transform="rotate(${rot})"><path d="M0 0 C${f(w)} ${f(-len * .3)} ${f(w * .8)} ${f(-len * .8)} 0 ${f(-len)} C${f(-w * .8)} ${f(-len * .8)} ${f(-w)} ${f(-len * .3)} 0 0Z" fill="url(#lf)" opacity=".92"/>` +
      `<path d="M0 0 L0 ${f(-len * .92)}" stroke="#8E9A7C" stroke-width="1" opacity=".5"/></g>`;
  }
  function pearl(cx, cy, r) {
    return `<g transform="translate(${f(cx)},${f(cy)})"><circle r="${f(r)}" fill="url(#pearlG)" stroke="#CDBCB2" stroke-width=".6"/>` +
      `<circle cx="${f(-r * .35)}" cy="${f(-r * .38)}" r="${f(r * .22)}" fill="#fff" opacity=".9"/></g>`;
  }

  // A floral cluster made of items placed in a w x h box.
  function cluster(w, h, items) {
    let back = '', body = '';
    for (const it of items) {
      const t = `translate(${it.x},${it.y}) rotate(${it.rot || 0})`;
      let g = '';
      if (it.t === 'peony') g = peony(it.r, it.seed);
      else if (it.t === 'rose') g = rose(it.r, it.seed, it.tone || 'cr');
      else if (it.t === 'ran') g = ranunculus(it.r, it.seed, it.grad);
      else if (it.t === 'bb') { back += `<g transform="${t}">${babysBreath(it.r, it.seed)}</g>`; continue; }
      else if (it.t === 'leaf') { back += `<g transform="translate(${it.x},${it.y})">${leaf(it.r, it.rot)}</g>`; continue; }
      else if (it.t === 'pearl') { body += pearl(it.x, it.y, it.r); continue; }
      else if (it.t === 'bud') g = `<ellipse rx="${it.r * .6}" ry="${it.r}" fill="url(#pk)" stroke="#C97A92" stroke-opacity=".4"/>`;
      body += `<g transform="${t}" filter="url(#fsh2)">${g}</g>`;
    }
    return svg(w, h, `<g filter="url(#fsh)">${back}${body}</g>`, flowerDefs());
  }

  const CLUSTER_BIG = [
    { t: 'leaf', x: 210, y: 300, r: 150, rot: -70 }, { t: 'leaf', x: 250, y: 290, r: 130, rot: 20 },
    { t: 'leaf', x: 330, y: 330, r: 120, rot: 70 }, { t: 'leaf', x: 150, y: 360, r: 110, rot: -110 },
    { t: 'bb', x: 300, y: 300, r: 200, seed: 11 }, { t: 'bb', x: 170, y: 320, r: 180, seed: 12 },
    { t: 'bb', x: 380, y: 360, r: 150, seed: 13 },
    { t: 'ran', x: 105, y: 330, r: 58, seed: 21 },
    { t: 'rose', x: 390, y: 330, r: 82, seed: 31 },
    { t: 'peony', x: 235, y: 370, r: 128, seed: 41 },
    { t: 'ran', x: 400, y: 440, r: 52, seed: 22 },
    { t: 'rose', x: 110, y: 450, r: 72, seed: 32, tone: 'pk' },
    { t: 'bud', x: 470, y: 270, r: 22, rot: 30 },
    { t: 'pearl', x: 330, y: 470, r: 11 }, { t: 'pearl', x: 352, y: 478, r: 9 }, { t: 'pearl', x: 300, y: 474, r: 8 },
  ];
  const CLUSTER_SMALL = [
    { t: 'leaf', x: 170, y: 170, r: 110, rot: -60 }, { t: 'leaf', x: 200, y: 180, r: 100, rot: 50 },
    { t: 'bb', x: 160, y: 170, r: 150, seed: 14 }, { t: 'bb', x: 230, y: 190, r: 120, seed: 15 },
    { t: 'rose', x: 110, y: 210, r: 64, seed: 33 },
    { t: 'peony', x: 200, y: 220, r: 86, seed: 42 },
    { t: 'ran', x: 285, y: 235, r: 44, seed: 23 },
    { t: 'pearl', x: 250, y: 290, r: 9 }, { t: 'pearl', x: 268, y: 294, r: 7 },
  ];

  function singlePetal(seed = 5, tone = 'pk') {
    return svg(80, 80, `<g transform="translate(40,70) rotate(${(seed * 37) % 60 - 30})" filter="url(#fsh2)"><path d="${petal(58, 46)}" fill="url(#${tone})" stroke="#C97A92" stroke-opacity=".35"/></g>`, flowerDefs());
  }

  // ---------- PEARL CHAIN ----------
  // Pearls along a quadratic swag from (x0,y0) to (x1,y1) with sag.
  function pearlChain(w, h, x0, y0, x1, y1, sag, r = 9, gap = 1.04) {
    const cx = (x0 + x1) / 2, cy = Math.max(y0, y1) + sag;
    const pts = [];
    const N = 400;
    let last = null, acc = 0;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1;
      const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1;
      if (last) acc += Math.hypot(x - last[0], y - last[1]);
      if (!last || acc >= r * 2 * gap) { pts.push([x, y]); acc = 0; }
      last = [x, y];
    }
    let s = `<path d="M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}" stroke="#D6B58C" stroke-width="1" fill="none" opacity=".6"/>`;
    for (const [x, y] of pts) s += pearl(x, y, r);
    return svg(w, h, `<g filter="url(#fsh2)">${s}</g>`, flowerDefs());
  }

  // ---------- LACE ----------
  function laceDefs(color = '#FFFFFF') {
    return `<pattern id="lace" width="140" height="140" patternUnits="userSpaceOnUse">
      <g stroke="${color}" fill="none" stroke-linecap="round">
        <path d="M0,0 L140,140 M-70,70 L70,210 M70,-70 L210,70 M140,0 L0,140 M70,-70 L-70,70 M210,70 L70,210" stroke-width=".7" opacity=".35"/>
        <path d="M0,10 L140,10 M0,30 L140,30 M0,50 L140,50 M0,90 L140,90 M0,110 L140,110 M0,130 L140,130" stroke-width=".35" opacity=".2"/>
        <path d="M70,4 C96,28 114,46 136,70 C114,94 96,112 70,136 C44,112 26,94 4,70 C26,46 44,28 70,4Z" stroke-width="2.4" opacity=".9"/>
        <path d="M70,18 C90,38 102,50 122,70 C102,90 90,102 70,122 C50,102 38,90 18,70 C38,50 50,38 70,18Z" stroke-width="1" opacity=".6" stroke-dasharray="2 4"/>
      </g>
      <g fill="${color}">
        ${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="70" cy="56" rx="7" ry="13" transform="rotate(${a} 70 70)" opacity=".85"/>`).join('')}
        <circle cx="70" cy="70" r="6"/>
        <circle cx="70" cy="70" r="11" fill="none" stroke="${color}" stroke-width="1.4"/>
        ${[[0, 0], [140, 0], [0, 140], [140, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" opacity=".85"/><circle cx="${x}" cy="${y}" r="15" fill="none" stroke="${color}" stroke-width="1.2" opacity=".8"/>`).join('')}
        ${[[70, 4], [136, 70], [70, 136], [4, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2"/>`).join('')}
        ${[[37, 37], [103, 37], [37, 103], [103, 103]].map(([x, y]) => `<path d="M${x} ${y - 8} C${x + 6} ${y - 3} ${x + 6} ${y + 3} ${x} ${y + 8} C${x - 6} ${y + 3} ${x - 6} ${y - 3} ${x} ${y - 8}Z" opacity=".7"/>`).join('')}
      </g>
    </pattern>`;
  }
  // Vertical lace panel with scalloped edges on both sides.
  function lacePanel(w, h, color = '#FFFFFF', opacity = .8) {
    const sc = 22;
    let edges = '';
    for (let y = 0; y < h + sc * 2; y += sc * 2) {
      edges += `<path d="M14 ${y} A${sc} ${sc} 0 0 0 14 ${y + sc * 2}" stroke="${color}" stroke-width="2.2" fill="none"/>` +
        `<circle cx="8" cy="${y + sc}" r="4" fill="${color}"/>` +
        `<path d="M${w - 14} ${y} A${sc} ${sc} 0 0 1 ${w - 14} ${y + sc * 2}" stroke="${color}" stroke-width="2.2" fill="none"/>` +
        `<circle cx="${w - 8}" cy="${y + sc}" r="4" fill="${color}"/>`;
    }
    return svg(w, h, `<g opacity="${opacity}"><rect x="30" y="0" width="${w - 60}" height="${h}" fill="url(#lace)"/>` +
      `<rect x="30" y="0" width="${w - 60}" height="${h}" fill="${color}" opacity=".12"/>` +
      `<path d="M30 0 V${h} M${w - 30} 0 V${h}" stroke="${color}" stroke-width="2"/>${edges}</g>`, laceDefs(color));
  }
  // Horizontal lace strip (for curtain transitions and borders)
  function laceSheet(w, h, color = '#FFFFFF', opacity = .9) {
    return svg(w, h, `<g opacity="${opacity}"><rect width="${w}" height="${h}" fill="${color}" opacity=".35"/><rect width="${w}" height="${h}" fill="url(#lace)"/></g>`, laceDefs(color));
  }

  // ---------- SCALLOPED CARD ----------
  function scallopPath(x, y, w, h, r) {
    const nx = Math.max(2, Math.round(w / (2 * r))), ny = Math.max(2, Math.round(h / (2 * r)));
    const sx = w / nx, sy = h / ny;
    let d = `M${f(x)} ${f(y)}`;
    for (let i = 1; i <= nx; i++) d += ` A${f(sx / 2)} ${f(sx / 2 * .8)} 0 0 1 ${f(x + i * sx)} ${f(y)}`;
    for (let i = 1; i <= ny; i++) d += ` A${f(sy / 2 * .8)} ${f(sy / 2)} 0 0 1 ${f(x + w)} ${f(y + i * sy)}`;
    for (let i = 1; i <= nx; i++) d += ` A${f(sx / 2)} ${f(sx / 2 * .8)} 0 0 1 ${f(x + w - i * sx)} ${f(y + h)}`;
    for (let i = 1; i <= ny; i++) d += ` A${f(sy / 2 * .8)} ${f(sy / 2)} 0 0 1 ${f(x)} ${f(y + h - i * sy)}`;
    return d + 'Z';
  }
  function paperDefs(seed = 3) {
    return `<filter id="paper" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="${seed}" result="n"/>
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 .55  0 0 0 0 .42  0 0 0 0 .40  0 0 0 .55 0"/>
        <feComposite in2="SourceGraphic" operator="in"/>
      </filter>`;
  }
  // Ivory invitation card: scalloped edge, lace band, double gold rule, corner flourishes.
  function card(w, h, opts = {}) {
    const pad = 26, sc = opts.scallop || 18;
    const fill = opts.fill || PAL.ivory;
    const lace = opts.lace !== false;
    const outer = scallopPath(pad, pad, w - pad * 2, h - pad * 2, sc);
    const bandIn = 58;
    const corner = (x, y, sx, sy) => `<g transform="translate(${x},${y}) scale(${sx},${sy})" fill="none" stroke="url(#gold)" stroke-width="1.6" stroke-linecap="round">
        <path d="M0 40 C0 16 16 0 40 0"/><path d="M8 54 C6 26 26 6 54 8" opacity=".7"/>
        <path d="M40 0 C52 0 60 8 58 18 C56 26 46 26 46 18 C46 12 52 10 54 14"/>
        <path d="M0 40 C0 52 8 60 18 58 C26 56 26 46 18 46 C12 46 10 52 14 54"/>
        <circle cx="22" cy="22" r="3" fill="url(#gold)" stroke="none"/></g>`;
    let body = `<path d="${outer}" fill="${fill}"/>`;
    body += `<path d="${outer}" fill="${fill}" filter="url(#paper)" opacity=".5"/>`;
    if (lace) {
      body += `<clipPath id="band"><path d="${outer}"/></clipPath>` +
        `<g clip-path="url(#band)"><path d="M0 0H${w}V${h}H0Z M${bandIn + pad} ${bandIn + pad}V${h - bandIn - pad}H${w - bandIn - pad}V${bandIn + pad}Z" fill-rule="evenodd" fill="url(#laceC)" opacity=".32"/></g>`;
    }
    body += `<path d="${scallopPath(pad + 10, pad + 10, w - pad * 2 - 20, h - pad * 2 - 20, sc)}" fill="none" stroke="url(#gold)" stroke-width="1.2" opacity=".55"/>`;
    const ix = pad + bandIn + 8, iy = pad + bandIn + 8, iw = w - 2 * ix, ih = h - 2 * iy;
    body += `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="6" fill="${fill}" opacity="${lace ? .92 : 0}"/>`;
    body += `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="6" fill="none" stroke="url(#gold)" stroke-width="2"/>`;
    body += `<rect x="${ix + 9}" y="${iy + 9}" width="${iw - 18}" height="${ih - 18}" rx="4" fill="none" stroke="url(#gold)" stroke-width=".8" opacity=".8"/>`;
    body += corner(ix + 16, iy + 16, 1, 1) + corner(ix + iw - 16, iy + 16, -1, 1) + corner(ix + 16, iy + ih - 16, 1, -1) + corner(ix + iw - 16, iy + ih - 16, -1, -1);
    const defs = lin('gold', GOLD_STOPS, 0, 0, 1, 1) + paperDefs() +
      laceDefs('#E9C3CF').replace('id="lace"', 'id="laceC"') +
      shadowF('csh', 14, 16, '#B98494', .28);
    return svg(w, h, `<g filter="url(#csh)">${body}</g>`, defs);
  }

  // ---------- SATIN RIBBON BAND ----------
  function ribbonBand(w, h, pal = 'pink', vertical = false) {
    const p = SATIN[pal];
    const g = vertical
      ? lin('rb', [[0, p.deep], [.12, p.mid], [.35, p.hi], [.55, p.base], [.85, p.mid], [1, p.deep]], 0, 0, 1, 0)
      : lin('rb', [[0, p.deep], [.12, p.mid], [.35, p.hi], [.55, p.base], [.85, p.mid], [1, p.deep]], 0, 0, 0, 1);
    const sheen = vertical
      ? lin('sheen', [[0, '#fff', 0], [.3, '#fff', .0], [.45, '#fff', .45], [.55, '#fff', 0], [.8, '#fff', .25], [.9, '#fff', 0]], 0, 0, 0, 1)
      : lin('sheen', [[0, '#fff', 0], [.3, '#fff', .0], [.45, '#fff', .45], [.55, '#fff', 0], [.8, '#fff', .25], [.9, '#fff', 0]], 0, 0, 1, 0);
    const edge = vertical
      ? `<path d="M3 0V${h} M${w - 3} 0V${h}" stroke="${p.line}" stroke-width="1.2" opacity=".5"/><path d="M7 0V${h} M${w - 7} 0V${h}" stroke="#fff" stroke-width="1" opacity=".5" stroke-dasharray="1 0"/>`
      : `<path d="M0 3H${w} M0 ${h - 3}H${w}" stroke="${p.line}" stroke-width="1.2" opacity=".5"/><path d="M0 7H${w} M0 ${h - 7}H${w}" stroke="#fff" stroke-width="1" opacity=".5"/>`;
    const ends = vertical ? '' : `<rect width="${w}" height="${h}" fill="url(#ends)"/>`;
    const endG = lin('ends', [[0, p.shadow, .55], [.025, p.shadow, 0], [.975, p.shadow, 0], [1, p.shadow, .55]], 0, 0, 1, 0);
    return svg(w, h, `<rect width="${w}" height="${h}" fill="url(#rb)"/><rect width="${w}" height="${h}" fill="url(#sheen)"/>${edge}${ends}`, g + sheen + endG);
  }

  // A flowing ribbon tail (S-curve) for cascades
  function ribbonCascade(w, h, pal = 'pink', seed = 1) {
    const p = SATIN[pal];
    const R = rng(seed);
    const bw = 34;
    const pts = [];
    for (let i = 0; i <= 6; i++) pts.push([w / 2 + Math.sin(i * 1.15 + seed) * (w * .32) * (0.7 + R() * .3), (h - 40) * i / 6 + 10]);
    let left = `M${pts[0][0] - bw / 2} ${pts[0][1]}`, right = '';
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const my = (y0 + y1) / 2;
      left += ` C${f(x0 - bw / 2)} ${f(my)} ${f(x1 - bw / 2)} ${f(my)} ${f(x1 - bw / 2)} ${f(y1)}`;
    }
    const end = pts[pts.length - 1];
    left += ` L${f(end[0])} ${f(end[1] - 18)} L${f(end[0] + bw / 2)} ${f(end[1])}`;
    for (let i = pts.length - 1; i > 0; i--) {
      const [x1, y1] = pts[i], [x0, y0] = pts[i - 1];
      const my = (y0 + y1) / 2;
      right += ` C${f(x1 + bw / 2)} ${f(my)} ${f(x0 + bw / 2)} ${f(my)} ${f(x0 + bw / 2)} ${f(y0)}`;
    }
    const d = left + right + 'Z';
    const g = lin('rc', [[0, p.base], [.2, p.hi], [.4, p.mid], [.5, p.deep], [.62, p.base], [.8, p.hi], [1, p.mid]], 0, 0, .2, 1);
    return svg(w, h, `<g filter="url(#rsh)"><path d="${d}" fill="url(#rc)" stroke="${p.line}" stroke-opacity=".4"/></g>`, g + shadowF('rsh', 6, 6, p.shadow, .3));
  }

  // ---------- WAX SEAL ----------
  function waxSeal(size = 300, pal = 'pink', seed = 7) {
    const R = rng(seed);
    const c = size / 2, r = size * .4;
    let d = '';
    const N = 28;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const rr = r * (1 + (R() - .5) * .09) + (i % 3 === 0 ? r * .05 : 0);
      const x = c + Math.cos(a) * rr, y = c + Math.sin(a) * rr;
      d += (i ? ' L' : 'M') + f(x) + ' ' + f(y);
    }
    const col = pal === 'pink'
      ? [[0, '#F7CFDA'], [.55, '#E3A3B6'], [1, '#C07A90']]
      : [[0, '#F6E5CE'], [.55, '#DDBE97'], [1, '#B48E63']];
    let pearls = '';
    const pr = r * .76;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      pearls += pearl(c + Math.cos(a) * pr, c + Math.sin(a) * pr, size * .022);
    }
    return svg(size, size,
      `<g filter="url(#wsh)"><path d="${d}Z" fill="url(#wx)" filter="url(#soft)"/>` +
      `<circle cx="${c}" cy="${c}" r="${r * .82}" fill="url(#wxIn)"/>` +
      `<circle cx="${c}" cy="${c}" r="${r * .82}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>` +
      `<circle cx="${c}" cy="${c}" r="${r * .66}" fill="none" stroke="${col[2][1]}" stroke-opacity=".5" stroke-width="2"/>` +
      pearls +
      `<ellipse cx="${c - r * .3}" cy="${c - r * .45}" rx="${r * .35}" ry="${r * .14}" fill="#fff" opacity=".35" transform="rotate(-25 ${c} ${c})" filter="url(#b3)"/></g>`,
      rad('wx', col, .45, .4, .6) + rad('wxIn', [[0, col[0][1]], [.7, col[1][1]], [1, col[2][1]]], .55, .6, .6) +
      flowerDefs().replace(/<filter[\s\S]*$/, '') + blurF('b3', 3) + blurF('soft', .6) + shadowF('wsh', 6, 7, '#9D6175', .35));
  }

  // ---------- MONOGRAM EMBLEM (frame only; letters are HTML text on top) ----------
  function monogramFrame(size = 520) {
    const c = size / 2, rx = size * .36, ry = size * .44;
    let pearls = '';
    const N = 46;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      pearls += pearl(c + Math.cos(a) * (rx + 22), c + Math.sin(a) * (ry + 22), 7.5);
    }
    // scalloped oval
    let d = '';
    const S = 40;
    for (let i = 0; i <= S; i++) {
      const a0 = (i / S) * Math.PI * 2;
      const x = c + Math.cos(a0) * (rx + 8), y = c + Math.sin(a0) * (ry + 8);
      if (i === 0) d = `M${f(x)} ${f(y)}`;
      else d += ` A12 12 0 0 1 ${f(x)} ${f(y)}`;
    }
    const sprig = (sx) => `<g transform="translate(${c},${c + ry - 4}) scale(${sx},1)" fill="none" stroke="url(#gold)" stroke-width="1.6" stroke-linecap="round">
        <path d="M6 0 C40 -6 70 -26 88 -54"/>
        ${[[30, -6, 30], [52, -16, 40], [70, -32, 50], [82, -46, 64]].map(([x, y, r]) => `<path d="M${x} ${y} c-4 -10 -2 -18 6 -22 c4 8 2 16 -6 22Z" fill="url(#gold)" stroke="none" transform="rotate(${r - 40} ${x} ${y})"/>`).join('')}
      </g>`;
    return svg(size, size,
      `<g filter="url(#msh)"><ellipse cx="${c}" cy="${c}" rx="${rx + 8}" ry="${ry + 8}" fill="#FFF9F6"/>` +
      `<path d="${d}Z" fill="#FFF9F6" stroke="url(#gold)" stroke-width="1.6"/>` +
      `<ellipse cx="${c}" cy="${c}" rx="${rx - 6}" ry="${ry - 6}" fill="none" stroke="url(#gold)" stroke-width="2.2"/>` +
      `<ellipse cx="${c}" cy="${c}" rx="${rx - 14}" ry="${ry - 14}" fill="none" stroke="url(#gold)" stroke-width=".8" stroke-dasharray="2 5"/>` +
      sprig(1) + sprig(-1) + pearls + `</g>`,
      lin('gold', GOLD_STOPS, 0, 0, 1, 1) + flowerDefs().replace(/<filter[\s\S]*$/, '') + shadowF('msh', 8, 10, '#B98494', .25));
  }

  // ---------- ENVELOPE ----------
  function envelope(part, w = 860, h = 600) {
    const p = SATIN.pink;
    const defs = lin('env', [[0, '#F9D7E0'], [1, '#EFBFCC']], 0, 0, 0, 1) +
      lin('envS', [[0, '#F3C6D2'], [1, '#E7AFBF']], 0, 0, 1, 0) +
      lin('envF', [[0, '#F7CDD8'], [1, '#EDB7C6']], 0, 0, 0, 1) +
      `<pattern id="liner" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#FFF4F6"/>` +
      `<g transform="translate(30,30) scale(.07)" opacity=".75"><path d="M0 0 C-40 -50 -170 -150 -230 -90 C-280 -40 -200 40 0 10 C200 40 280 -40 230 -90 C170 -150 40 -50 0 0Z M0 0 C-30 60 -80 120 -120 160 M0 0 C30 60 80 120 120 160" fill="#EAB9C7" stroke="#EAB9C7" stroke-width="30"/></g>` +
      `<circle cx="0" cy="0" r="2.5" fill="#D6B58C"/><circle cx="60" cy="0" r="2.5" fill="#D6B58C"/><circle cx="0" cy="60" r="2.5" fill="#D6B58C"/><circle cx="60" cy="60" r="2.5" fill="#D6B58C"/></pattern>` +
      paperDefs(5) + shadowF('esh', 14, 16, '#A9687E', .3) + shadowF('esh2', 4, 5, '#A9687E', .25);
    let body = '';
    if (part === 'back') {
      body = `<g filter="url(#esh)"><rect width="${w}" height="${h}" rx="10" fill="url(#env)"/><rect x="14" y="14" width="${w - 28}" height="${h - 28}" rx="6" fill="url(#liner)"/></g>`;
    } else if (part === 'front') {
      body = `<g filter="url(#esh2)"><path d="M0 0 L${w * .5} ${h * .56} L0 ${h}Z" fill="url(#envS)"/>` +
        `<path d="M${w} 0 L${w * .5} ${h * .56} L${w} ${h}Z" fill="url(#envS)"/>` +
        `<path d="M0 ${h} L${w * .5} ${h * .46} L${w} ${h}Z" fill="url(#envF)"/>` +
        `<path d="M0 ${h} L${w * .5} ${h * .46} L${w} ${h}Z" fill="#fff" filter="url(#paper)" opacity=".35"/>` +
        `<path d="M0 ${h} L${w * .5} ${h * .46} L${w} ${h}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/></g>`;
    } else if (part === 'flapClosed') {
      body = `<g filter="url(#esh2)"><path d="M0 0 H${w} L${w * .5} ${h * .62}Z" fill="url(#env)"/>` +
        `<path d="M0 0 H${w} L${w * .5} ${h * .62}Z" fill="#fff" filter="url(#paper)" opacity=".3"/>` +
        `<path d="M0 0 L${w * .5} ${h * .62} L${w} 0" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/></g>`;
    } else if (part === 'flapOpen') {
      body = `<g><path d="M0 ${h * .62} H${w} L${w * .5} 0Z" fill="url(#env)"/><path d="M16 ${h * .62 - 4} H${w - 16} L${w * .5} 22Z" fill="url(#liner)"/></g>`;
    }
    return svg(w, h, body, defs);
  }

  // ---------- BACKGROUND ----------
  function background(w = 1080, h = 1920, mode = 'blush') {
    const base = mode === 'blush'
      ? rad('bg', [[0, '#FFF6F8'], [.55, '#FCE9EE'], [1, '#F3CFD9']], .5, .35, .85)
      : rad('bg', [[0, '#FBEFE6'], [.6, '#F4E0D3'], [1, '#E7C8BC']], .5, .4, .85);
    const defs = base +
      lin('satinSheen', [[0, '#fff', 0], [.38, '#fff', 0], [.46, '#fff', .35], [.52, '#fff', .05], [.6, '#fff', .22], [.7, '#fff', 0], [1, '#fff', 0]], 0, 0, 1, 1) +
      `<filter id="fabric" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75 .03" numOctaves="2" seed="9"/>` +
      `<feColorMatrix type="matrix" values="0 0 0 0 .7  0 0 0 0 .45  0 0 0 0 .5  0 0 0 .22 0"/></filter>` +
      `<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="2"/>` +
      `<feColorMatrix type="matrix" values="0 0 0 0 .6  0 0 0 0 .4  0 0 0 0 .45  0 0 0 .12 0"/></filter>` +
      rad('vig', [[.6, '#C98A9E', 0], [1, '#C98A9E', .22]], .5, .5, .75);
    return svg(w, h,
      `<rect width="${w}" height="${h}" fill="url(#bg)"/>` +
      `<rect width="${w}" height="${h}" filter="url(#fabric)"/>` +
      `<rect width="${w}" height="${h}" filter="url(#grain)"/>` +
      `<rect width="${w}" height="${h}" fill="url(#satinSheen)"/>` +
      `<rect width="${w}" height="${h}" fill="url(#vig)"/>`, defs);
  }

  // Draped satin fabric: soft folds of light and shadow (used behind the "photographed" stationery)
  function satin(w = 1080, h = 1920, mode = 'blush') {
    const c = mode === 'blush'
      ? { a: '#FBE3EA', b: '#F6D3DD', hi: '#FFFFFF', lo: '#C98599' }
      : { a: '#F8EADF', b: '#EED8C8', hi: '#FFFFFF', lo: '#B48A72' };
    const folds = [
      [-420, 'hi', 240, .42], [-160, 'lo', 150, .16], [80, 'hi', 280, .5], [330, 'lo', 170, .18],
      [560, 'hi', 230, .42], [800, 'lo', 160, .16], [1040, 'hi', 260, .45], [1300, 'lo', 170, .16], [1520, 'hi', 220, .38],
    ];
    let body = `<rect width="${w}" height="${h}" fill="url(#sbg)"/>`;
    folds.forEach(([x, k, sw, op], i) => {
      const wob = (i % 2 ? 1 : -1) * 140;
      const d = `M${x} -200 C${x - 160 + wob} ${h * .28} ${x + 260 - wob} ${h * .6} ${x - 380} ${h + 220}`;
      body += `<path d="${d}" stroke="${c[k]}" stroke-width="${sw}" fill="none" opacity="${op}" filter="url(#fold)"/>`;
      if (k === 'hi') body += `<path d="${d}" stroke="#fff" stroke-width="${sw * .18}" fill="none" opacity="${op * .55}" filter="url(#fold2)" transform="translate(${sw * .22},0)"/>`;
    });
    body += `<rect width="${w}" height="${h}" filter="url(#weave)"/><rect width="${w}" height="${h}" fill="url(#svig)"/>`;
    const defs = lin('sbg', [[0, c.a], [.5, c.b], [1, c.a]], 0, 0, 1, 1) +
      blurF('fold', 60) + blurF('fold2', 18) +
      `<filter id="weave" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1 .05" numOctaves="2" seed="4"/>` +
      `<feColorMatrix type="matrix" values="0 0 0 0 .75  0 0 0 0 .5  0 0 0 0 .55  0 0 0 .14 0"/></filter>` +
      rad('svig', [[.55, c.lo, 0], [1, c.lo, .28]], .5, .5, .78);
    return svg(w, h, body, defs);
  }

  // Postage stamp with tiny bow
  function stamp(w = 220, h = 270) {
    let perf = '';
    for (let x = 0; x <= w; x += 18) perf += `<circle cx="${x}" cy="0" r="6"/><circle cx="${x}" cy="${h}" r="6"/>`;
    for (let y = 0; y <= h; y += 18) perf += `<circle cx="0" cy="${y}" r="6"/><circle cx="${w}" cy="${y}" r="6"/>`;
    return svg(w, h,
      `<g filter="url(#ssh)"><mask id="m"><rect width="${w}" height="${h}" fill="#fff"/><g fill="#000">${perf}</g></mask>` +
      `<rect width="${w}" height="${h}" fill="#FFF9F6" mask="url(#m)"/>` +
      `<rect x="20" y="20" width="${w - 40}" height="${h - 40}" fill="#F5C9D5"/>` +
      `<rect x="28" y="28" width="${w - 56}" height="${h - 56}" fill="none" stroke="#D6B58C" stroke-width="1.5"/>` +
      `<g transform="translate(${w / 2 - 75},${h / 2 - 80}) scale(.25)">${bowBackL(SATIN.organza)}${MIRROR(bowBackL(SATIN.organza))}${bowTails(SATIN.organza)}${bowLoopL(SATIN.organza)}${MIRROR(bowLoopL(SATIN.organza))}${bowKnot(SATIN.organza)}</g></g>`,
      bowDefs(SATIN.organza) + shadowF('ssh', 4, 5, '#A9687E', .25));
  }

  root.ART = {
    PAL, SATIN, toURL, bowPart, BOW_W, BOW_H, BOW_KNOT,
    cluster, CLUSTER_BIG, CLUSTER_SMALL, singlePetal, pearlChain,
    lacePanel, laceSheet, card, ribbonBand, ribbonCascade, waxSeal, monogramFrame,
    envelope, background, satin, stamp,
  };
})(typeof window !== 'undefined' ? window : globalThis);

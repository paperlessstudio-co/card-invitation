// Ornaments: damask tile, gilded baroque frames, songket border, line-art chandelier/pillars, butterflies.
(function (G) {
  const f = (n) => (Math.round(n * 100) / 100).toString();

  // ---- tapered stroke along a curling spine -> filled outline ----
  function curl(x, y, a, len, k0, k1, steps = 40) { // curvature from k0 to k1 (rad per unit length)
    const pts = [[x, y, a]];
    const ds = len / steps;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      a += (k0 + (k1 - k0) * t * t) * ds;
      x += Math.cos(a) * ds; y += Math.sin(a) * ds;
      pts.push([x, y, a]);
    }
    return pts;
  }
  function taper(pts, wfn) {
    const L = [], R = [];
    pts.forEach(([x, y, a], i) => {
      const t = i / (pts.length - 1);
      const w = wfn(t);
      L.push([x + Math.cos(a - Math.PI / 2) * w, y + Math.sin(a - Math.PI / 2) * w]);
      R.push([x + Math.cos(a + Math.PI / 2) * w, y + Math.sin(a + Math.PI / 2) * w]);
    });
    const all = L.concat(R.reverse());
    return 'M' + all.map((p) => f(p[0]) + ',' + f(p[1])).join(' L') + 'Z';
  }
  // acanthus-like lobed leaf
  function acanthus(x, y, a, len, curlK, W, lobes = 4) {
    const pts = curl(x, y, a, len, curlK * 0.2, curlK, 50);
    return taper(pts, (t) => W * Math.sin(Math.PI * Math.min(1, t * 1.05)) * (0.75 + 0.25 * Math.abs(Math.sin(t * Math.PI * lobes))) * (1 - t * 0.35) + 0.6);
  }
  function scroll(x, y, a, len, k, w0) { // C-scroll with knob
    const pts = curl(x, y, a, len, k * 0.3, k * 1.6, 60);
    const end = pts[pts.length - 1];
    return { d: taper(pts, (t) => w0 * (1 - t * 0.8) + 0.5), knob: [end[0], end[1], w0 * 0.55] };
  }

  const GOLD_STOPS = [[0, '#5e3f0c'], [0.2, '#a87a26'], [0.38, '#e8c464'], [0.5, '#b8862e'], [0.66, '#f3d98a'], [0.84, '#9a6c1e'], [1, '#56390a']];
  function goldGrad(id, x1 = 0, y1 = 0, x2 = 1, y2 = 1) {
    return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${GOLD_STOPS.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  }
  function goldFilter(id, depth = 1) {
    return `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="${2.2 * depth}" result="b"/>
      <feDiffuseLighting in="b" surfaceScale="${4 * depth}" diffuseConstant="1.05" lighting-color="#ffffff" result="dl"><feDistantLight azimuth="235" elevation="48"/></feDiffuseLighting>
      <feComposite in="SourceGraphic" in2="dl" operator="arithmetic" k1="1.08" k2="0" k3="0" k4="0" result="sh"/>
      <feSpecularLighting in="b" surfaceScale="${5 * depth}" specularConstant="1.1" specularExponent="24" lighting-color="#fff4c8" result="sp"><feDistantLight azimuth="235" elevation="50"/></feSpecularLighting>
      <feComposite in="sp" in2="SourceAlpha" operator="in" result="sp2"/>
      <feComposite in="sh" in2="sp2" operator="arithmetic" k1="0" k2="1" k3="0.6" k4="0" result="lit"/>
      <feComposite in="lit" in2="SourceAlpha" operator="in" result="lit2"/>
      <feDropShadow in="lit2" dx="2" dy="5" stdDeviation="5" flood-color="#1a0d00" flood-opacity="0.5"/>
    </filter>`;
  }

  // ---- baroque crest (top ornament), centred at 0,0 pointing up, mirrored ----
  function crest(S = 1, opts = {}) {
    let body = '';
    const sc = [
      scroll(6 * S, 14 * S, -0.2, 170 * S, -0.02 / S, 15 * S),
      scroll(30 * S, 22 * S, 0.35, 120 * S, 0.034 / S, 11 * S),
      scroll(14 * S, -30 * S, -1.2, 110 * S, 0.03 / S, 9 * S),
    ];
    for (const c of sc) body += `<path d="${c.d}"/><circle cx="${f(c.knob[0])}" cy="${f(c.knob[1])}" r="${f(c.knob[2])}"/>`;
    const leaves = [
      acanthus(2 * S, 0, -1.5, 150 * S, 0.016 / S, 22 * S, 3),
      acanthus(10 * S, -8 * S, -1.05, 135 * S, 0.026 / S, 21 * S, 3),
      acanthus(20 * S, 0, -0.55, 120 * S, 0.034 / S, 18 * S, 3),
      acanthus(46 * S, 26 * S, 0.05, 95 * S, 0.045 / S, 14 * S, 2),
      acanthus(90 * S, 30 * S, 0.1, 70 * S, -0.03 / S, 10 * S, 2),
    ];
    for (const l of leaves) body += `<path d="${l}"/>`;
    let shell = '';
    for (let i = -4; i <= 4; i++) { const a = -Math.PI / 2 + i * 0.22; shell += `<path d="${taper(curl(0, 0, a, 70 * S, 0, 0, 10), (t) => 7 * S * (0.4 + t * 0.8))}"/>`; }
    return `<g>${body}</g><g transform="scale(-1,1)">${body}</g><g transform="translate(0,${f(-30 * S)})">${shell}</g><ellipse cx="0" cy="${f(6 * S)}" rx="${f(26 * S)}" ry="${f(18 * S)}"/>`;
  }

  function sideScroll(S = 1) {
    const a = scroll(0, -6 * S, -0.9, 90 * S, 0.04 / S, 8 * S);
    const b = scroll(0, 6 * S, 0.9, 90 * S, -0.04 / S, 8 * S);
    const l = acanthus(0, 0, 0, 55 * S, 0.0, 9 * S, 2);
    return `<path d="${a.d}"/><circle cx="${f(a.knob[0])}" cy="${f(a.knob[1])}" r="${f(a.knob[2])}"/><path d="${b.d}"/><circle cx="${f(b.knob[0])}" cy="${f(b.knob[1])}" r="${f(b.knob[2])}"/><path d="${l}"/>`;
  }

  // full oval baroque frame centred at 0,0
  function ovalFrame({ rx = 330, ry = 470, id = 'of', inner = null, scalloped = true }) {
    const gid = id + 'g', fid = id + 'f';
    let defs = goldGrad(gid, 0, 0, 1, 1) + goldFilter(fid, 1.1);
    let s = '';
    // inner panel (fill)
    if (inner) s += `<g>${inner}</g>`;
    let rings = '';
    rings += `<ellipse rx="${rx}" ry="${ry}" fill="none" stroke="url(#${gid})" stroke-width="24"/>`;
    rings += `<ellipse rx="${rx - 22}" ry="${ry - 22}" fill="none" stroke="url(#${gid})" stroke-width="5"/>`;
    rings += `<ellipse rx="${rx + 19}" ry="${ry + 19}" fill="none" stroke="url(#${gid})" stroke-width="6"/>`;
    // beads
    const nB = 120;
    for (let i = 0; i < nB; i++) { const t = (i / nB) * Math.PI * 2; rings += `<circle cx="${f(Math.cos(t) * rx)}" cy="${f(Math.sin(t) * ry)}" r="5.2"/>`; }
    if (scalloped) {
      const nS = 44;
      for (let i = 0; i < nS; i++) { const t = (i / nS) * Math.PI * 2; const x = Math.cos(t) * (rx + 34), y = Math.sin(t) * (ry + 34); rings += `<circle cx="${f(x)}" cy="${f(y)}" r="9"/>`; }
    }
    const top = `<g transform="translate(0,${-ry - 20})">${crest(1.25)}</g>`;
    const bot = `<g transform="translate(0,${ry + 20}) scale(1,-1)">${crest(1.0)}</g>`;
    const sides = [0.33, 0.67].map((p) => {
      const t = -Math.PI / 2 + p * Math.PI; // right side
      const x = Math.cos(t) * (rx + 18), y = Math.sin(t) * (ry + 18);
      const ang = Math.atan2(Math.sin(t) * rx, Math.cos(t) * ry) * 180 / Math.PI;
      return `<g transform="translate(${f(x)},${f(y)}) rotate(${f(ang)})">${sideScroll(0.9)}</g><g transform="translate(${f(-x)},${f(y)}) rotate(${f(180 - ang)})">${sideScroll(0.9)}</g>`;
    }).join('');
    s += `<g fill="url(#${gid})" filter="url(#${fid})">${rings}${top}${bot}${sides}</g>`;
    return { defs, body: s };
  }

  // ---- damask tile (tone on tone) ----
  function damaskMotif(c1, c2) {
    let half = '';
    const L = [
      acanthus(0, 40, -1.1, 120, -0.02, 16, 3),
      acanthus(0, 10, -0.6, 110, 0.03, 14, 3),
      acanthus(0, -40, -1.3, 90, 0.04, 12, 2),
      acanthus(0, 80, 0.4, 90, -0.035, 12, 2),
      acanthus(30, -110, -0.4, 60, 0.05, 8, 2),
    ];
    for (const l of L) half += `<path d="${l}" fill="${c1}"/>`;
    const S = [scroll(60, -40, -1.6, 110, 0.035, 6), scroll(70, 60, 1.2, 100, -0.04, 6), scroll(10, -100, -0.9, 80, -0.05, 5)];
    for (const c of S) half += `<path d="${c.d}" fill="${c1}"/><circle cx="${f(c.knob[0])}" cy="${f(c.knob[1])}" r="${f(c.knob[2])}" fill="${c1}"/>`;
    half += `<path d="M0,-150 C40,-120 96,-60 92,10 C88,80 40,120 0,165" fill="none" stroke="${c1}" stroke-width="5"/>`;
    const spine = `<path d="M0,-170 C14,-146 16,-124 0,-104 C-16,-124 -14,-146 0,-170Z" fill="${c1}"/><path d="M0,-90 C22,-60 22,-20 0,0 C-22,-20 -22,-60 0,-90Z" fill="${c1}"/><path d="M0,10 C26,40 26,90 0,120 C-26,90 -26,40 0,10Z" fill="${c2}"/><path d="M0,30 C14,50 14,80 0,100 C-14,80 -14,50 0,30Z" fill="${c1}"/><path d="M0,130 C12,150 12,170 0,185 C-12,170 -12,150 0,130Z" fill="${c1}"/>`;
    return `<g>${half}</g><g transform="scale(-1,1)">${half}</g>${spine}`;
  }
  function damaskPattern(id, c1, c2, scale = 1, op = 0.2) {
    const W = 300, H = 400;
    const m = damaskMotif(c1, c2);
    return `<pattern id="${id}" width="${W}" height="${H}" patternUnits="userSpaceOnUse" patternTransform="scale(${scale})"><g opacity="${op}">
      <g transform="translate(${W / 2},${H / 2})">${m}</g>
      <g transform="translate(0,0) scale(0.55)">${m}</g><g transform="translate(${W},0) scale(0.55)">${m}</g>
      <g transform="translate(0,${H}) scale(0.55)">${m}</g><g transform="translate(${W},${H}) scale(0.55)">${m}</g></g></pattern>`;
  }

  // ---- songket "pucuk rebung" triangle border ----
  function songketBorder(width, { h = 70, w = 84, gap = 40, color = '#e9d7a3', flip = false, dot = 4.2 }) {
    let s = '';
    const n = Math.ceil(width / (w + gap)) + 1;
    const off = (width - (n - 1) * (w + gap)) / 2;
    for (let i = 0; i < n; i++) {
      const cx = off + i * (w + gap);
      // diamond lattice inside a downward triangle
      const rows = 7;
      for (let r = 0; r < rows; r++) {
        const y = 6 + r * (h / rows);
        const rowW = w * (1 - r / rows);
        const cnt = Math.max(1, rows - r);
        for (let k = 0; k < cnt; k++) {
          const x = cx - rowW / 2 + (rowW / cnt) * (k + 0.5);
          s += `<path d="M${f(x)},${f(y - dot)} L${f(x + dot)},${f(y)} L${f(x)},${f(y + dot)} L${f(x - dot)},${f(y)}Z"/>`;
        }
      }
      s += `<path d="M${f(cx - w / 2 - 6)},0 L${f(cx)},${f(h + 8)} L${f(cx + w / 2 + 6)},0" fill="none" stroke-width="2.2" stroke="${color}"/>`;
      // small gold drop between triangles
      s += `<circle cx="${f(cx + (w + gap) / 2)}" cy="10" r="4"/>`;
    }
    s += `<rect x="0" y="-6" width="${width}" height="4"/>`;
    return `<g fill="${color}"${flip ? ` transform="scale(1,-1)"` : ''}>${s}</g>`;
  }

  // ---- line-art chandelier ----
  function chandelier(S = 1, stroke = '#9fae6a', sw = 2) {
    let s = '';
    s += `<path d="M0,-180 L0,-90" />`;
    for (let i = 0; i < 6; i++) s += `<ellipse cx="0" cy="${-170 + i * 15}" rx="4" ry="7"/>`;
    s += `<path d="M-14,-90 Q0,-104 14,-90 Q18,-60 0,-40 Q-18,-60 -14,-90Z"/>`;
    s += `<ellipse cx="0" cy="-30" rx="28" ry="8"/>`;
    // arms
    for (const side of [1, -1]) {
      for (const [len, h] of [[110, 10], [70, -10]]) {
        s += `<path d="M0,-28 C${side * 30},${h + 20} ${side * len * 0.8},${h + 30} ${side * len},${h - 20}" />`;
        s += `<path d="M${side * len - 12},${h - 20} L${side * len + 12},${h - 20} L${side * len + 8},${h - 26} L${side * len - 8},${h - 26}Z"/>`;
        s += `<rect x="${side * len - 5}" y="${h - 62}" width="10" height="36" />`;
        s += `<path class="flame" d="M${side * len},${h - 84} C${side * len + 6},${h - 74} ${side * len + 5},${h - 66} ${side * len},${h - 64} C${side * len - 5},${h - 66} ${side * len - 6},${h - 74} ${side * len},${h - 84}Z"/>`;
        // crystal drops
        s += `<path d="M${side * len},${h - 14} L${side * len},${h + 10}"/><path d="M${side * len},${h + 10} l5,8 l-5,10 l-5,-10Z"/>`;
      }
    }
    s += `<path d="M0,-40 L0,40"/>`;
    for (let i = 0; i < 4; i++) s += `<circle cx="0" cy="${-10 + i * 14}" r="5"/>`;
    s += `<path d="M-50,30 Q0,70 50,30"/><path d="M-80,20 Q0,95 80,20"/>`;
    for (let i = -4; i <= 4; i++) s += `<path d="M${i * 16},${48 + (16 - Math.abs(i) * 3)} l0,16"/><path d="M${i * 16},${64 + (16 - Math.abs(i) * 3)} l4,7 l-4,9 l-4,-9Z"/>`;
    s += `<path d="M0,40 L0,70"/><path d="M0,70 l7,12 l-7,16 l-7,-16Z"/>`;
    return `<g transform="scale(${S})" fill="none" stroke="${stroke}" stroke-width="${sw / S}" stroke-linejoin="round">${s}</g>`;
  }

  // ---- line-art pillar ----
  function pillar(h = 900, w = 90, stroke = '#9fae6a', sw = 2) {
    let s = '';
    const x0 = -w / 2, x1 = w / 2;
    // base
    s += `<rect x="${x0 - 18}" y="${h - 30}" width="${w + 36}" height="30"/><rect x="${x0 - 10}" y="${h - 55}" width="${w + 20}" height="25"/>`;
    s += `<path d="M${x0 - 4},${h - 55} Q${x0 - 4},${h - 75} ${x0 + 6},${h - 80} L${x1 - 6},${h - 80} Q${x1 + 4},${h - 75} ${x1 + 4},${h - 55}"/>`;
    // shaft with fluting
    s += `<rect x="${x0 + 6}" y="160" width="${w - 12}" height="${h - 240}"/>`;
    for (let i = 1; i < 5; i++) s += `<path d="M${x0 + 6 + i * (w - 12) / 5},175 L${x0 + 6 + i * (w - 12) / 5},${h - 95}"/>`;
    // ornate panel
    s += `<path d="M${x0 + 14},260 C${x0 + 14},230 ${x1 - 14},230 ${x1 - 14},260 L${x1 - 14},420 C${x1 - 14},450 ${x0 + 14},450 ${x0 + 14},420Z"/>`;
    s += `<path d="M0,250 C30,280 30,330 0,340 C-30,330 -30,280 0,250Z M0,340 C25,360 25,400 0,430 C-25,400 -25,360 0,340Z"/>`;
    // capital with volutes
    s += `<rect x="${x0 - 8}" y="140" width="${w + 16}" height="20"/><rect x="${x0 - 22}" y="100" width="${w + 44}" height="16"/>`;
    for (const side of [1, -1]) s += `<path d="M${side * (w / 2 - 4)},140 C${side * (w / 2 + 14)},140 ${side * (w / 2 + 22)},126 ${side * (w / 2 + 14)},118 C${side * (w / 2 + 6)},112 ${side * (w / 2)},122 ${side * (w / 2 + 8)},128"/>`;
    s += `<path d="M${x0 + 6},116 Q0,140 ${x1 - 6},116"/>`;
    s += `<path d="M${x0 - 30},100 L${x0 - 30},84 L${x1 + 30},84 L${x1 + 30},100"/>`;
    return `<g fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round">${s}</g>`;
  }

  // ---- line-art butterfly ----
  function butterfly(S = 1, stroke = '#c9a14a', fill = 'none', sw = 1.8) {
    const wing = `<path d="M0,0 C20,-40 70,-55 78,-28 C84,-6 50,6 0,4Z"/><path d="M0,4 C40,8 62,26 50,48 C38,64 12,40 0,10Z"/><path d="M6,-2 C26,-24 54,-34 66,-24" fill="none"/><path d="M6,8 C26,18 40,30 42,42" fill="none"/>`;
    return `<g transform="scale(${S})" stroke="${stroke}" stroke-width="${sw / S}" fill="${fill}" stroke-linejoin="round"><g class="wl">${wing}</g><g class="wr" transform="scale(-1,1)">${wing}</g><ellipse rx="4" ry="22" cy="8" fill="${stroke}"/><path d="M0,-12 C-6,-30 -14,-36 -20,-40 M0,-12 C6,-30 14,-36 20,-40" fill="none"/></g>`;
  }

  // ---- small gold divider flourish ----
  function flourish(w = 260, color = '#c9a14a', sw = 2) {
    const h = w / 2;
    const side = `<path d="M14,0 C${h * 0.3},-14 ${h * 0.55},-14 ${h * 0.7},0 C${h * 0.8},10 ${h * 0.92},6 ${h},0" fill="none"/><path d="M${h * 0.35},-9 C${h * 0.4},-20 ${h * 0.5},-20 ${h * 0.52},-12" fill="none"/><circle cx="${h}" cy="0" r="${sw * 1.4}" fill="${color}"/>`;
    return `<g stroke="${color}" stroke-width="${sw}" stroke-linecap="round"><g>${side}</g><g transform="scale(-1,1)">${side}</g><path d="M0,-9 L8,0 L0,9 L-8,0Z" fill="${color}"/></g>`;
  }

  G.Orn = { ovalFrame, crest, sideScroll, damaskPattern, damaskMotif, songketBorder, chandelier, pillar, butterfly, flourish, goldGrad, goldFilter, acanthus, scroll, curl, taper };
})(typeof window !== 'undefined' ? window : globalThis);

// Asset compositions rendered to transparent PNGs by build-assets.js
const ENV = { x: 24, y: 30, w: 492, h: 900 };
const TIP = { x: 270, y: ENV.y + 585 };
const INFO = window.INFO;

function latticeCengkih(x0, y0, x1, y1, step, s, fill) {
  let o = '';
  for (let y = y0, r = 0; y < y1; y += step, r++) for (let x = x0 + (r % 2) * step / 2; x < x1; x += step) o += cengkih(x, y, s, fill);
  return o;
}

const ASSETS = {
  // ---------- tunnel ----------
  bg: () => svg(`<defs>${LIGHTDEF}<radialGradient id="gl" cx=".5" cy=".55" r=".55"><stop offset="0" stop-color="#FFF9EC"/><stop offset="1" stop-color="#F1E9DA"/></radialGradient></defs>
      <filter id="bgt" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feImage href="${TEX}paper.png" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" result="t"/><feBlend in="SourceGraphic" in2="t" mode="multiply"/></filter>
      <rect width="${W}" height="${H}" fill="url(#gl)" filter="url(#bgt)"/>`),
  L4: () => archLayerSVG({ w: 360, h: 720, fill: '#E7DCC8', foil: true, depth: 1, motif: `<defs>${goldDefs('g2')}</defs>` + cengkih(W / 2, H + 40 - 720 - 17, 7, 'url(#g2)') }),
  L3: () => archLayerSVG({ w: 392, h: 752, fill: PAL.cocoa, depth: 2, gild: true }),
  L2: () => archLayerSVG({ w: 424, h: 786, fill: PAL.sage, depth: 3, gild: true, perf: { off: 9, color: '#4A3228', size: 2.6, gap: 9 } }),
  L1: () => archLayerSVG({ w: 476, h: 846, fill: '#F2EBDD', depth: 4, gild: true, perf: { off: 13, color: '#6C765A', size: 3.1, gap: 11, second: true } }),
  floraMid: () => svg(ORGDEFS + gyps(41, 95, 985, 230, -1.3, { scale: 1.05 }) + gyps(47, 80, 990, 160, -1.0, { scale: .9 }) +
      gyps(43, 445, 985, 240, -1.86, { scale: 1.05 }) + gyps(49, 462, 995, 170, -2.15, { scale: .9 })),
  floraFront: () => {
    let s = ORGDEFS;
    s += calla(46, 990, 62, 12, 200) + calla(500, 995, 66, -14, 200) + calla(22, 1000, 50, 28, 200);
    s += leafSprig(5, 20, 990, 170, -1.05, { scale: 1.1 }) + leafSprig(6, 520, 995, 175, -2.1, { scale: 1.1 });
    s += gyps(51, 40, 990, 150, -.75, { scale: .95 }) + gyps(53, 500, 990, 150, -2.4, { scale: .95 });
    s += melatiBud(70, 905, 6, -30) + melatiBud(470, 900, 6, 35) + melatiBud(48, 880, 5.5, -55);
    s += melati(36, 935, 20, 10) + melati(88, 952, 17, 40) + melati(500, 930, 21, -15) + melati(452, 955, 16, 20);
    s += pearlStrand(60, 968, 270, 905, 480, 968, 3.6);
    return svg(s);
  },
  frame: () => {
    const g = `<defs>${goldDefs('gf')}</defs>`;
    let s = g + `<rect x="13" y="13" width="514" height="934" fill="none" stroke="url(#gf)" stroke-width="1.1"/><rect x="18.5" y="18.5" width="503" height="923" fill="none" stroke="url(#gf)" stroke-width=".5"/>`;
    for (const [x, y] of [[13, 13], [527, 13], [13, 947], [527, 947]]) s += cengkih(x, y, 6, 'url(#gf)');
    s += `<line x1="196" y1="44" x2="252" y2="44" stroke="url(#gf)" stroke-width=".8"/><line x1="288" y1="44" x2="344" y2="44" stroke="url(#gf)" stroke-width=".8"/>` + cengkih(270, 44, 8, 'url(#gf)') + cengkih(232, 44, 3, 'url(#gf)') + cengkih(308, 44, 3, 'url(#gf)');
    return svg(s);
  },
  // ---------- envelope ----------
  envBack: () => {
    const { x, y, w, h } = ENV;
    const lin = `<defs>${goldDefs('g3')}</defs>` + `<g opacity=".55">${latticeCengkih(x + 10, y + 10, x + w, y + h, 32, 5, 'url(#g3)')}</g>`;
    return svg(`<defs>${LIGHTDEF}</defs>` + paperShape(`M${x} ${y} h${w} v${h} h${-w}Z`, '#EFE7D8', { shadow: [0, 10, 16, .38] }) +
      paperShape(`M${x + 8} ${y + 8} h${w - 16} v${h - 16} h${-(w - 16)}Z`, PAL.olive, { shadow: [0, 0, 0, 0], inner: lin }));
  },
  flapOpen: () => {
    const { x, y, w } = ENV;
    const d = `M${x} ${y} L${x + w} ${y} L${x + w} ${y - 330} C${x + w} ${y - 470} 300 ${y - 500} 270 ${y - 585} C240 ${y - 500} ${x} ${y - 470} ${x} ${y - 330} Z`;
    const d2 = `M${x + 8} ${y} L${x + w - 8} ${y} L${x + w - 8} ${y - 326} C${x + w - 8} ${y - 462} 296 ${y - 492} 270 ${y - 570} C244 ${y - 492} ${x + 8} ${y - 462} ${x + 8} ${y - 326} Z`;
    const lin = `<defs>${goldDefs('g4')}</defs><g opacity=".55">${latticeCengkih(x + 10, y - 600, x + w, y, 32, 5, 'url(#g4)')}</g>`;
    const inner = `<defs>${LIGHTDEF}</defs>` + paperShape(d, '#EFE7D8', { shadow: [0, 4, 8, .25], ty: -620 }) + paperShape(d2, PAL.olive, { shadow: [0, 0, 0, 0], inner: lin, ty: -620 });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -620 540 660" width="540" height="660">${inner}</svg>`;
  },
  pocket: () => {
    const { x, y, w, h } = ENV;
    const d = `M${x} ${y + 300} C${x + 100} ${y + 380} 230 ${y + 500} 270 ${y + 560} C310 ${y + 500} ${x + w - 100} ${y + 380} ${x + w} ${y + 300} L${x + w} ${y + h} L${x} ${y + h} Z`;
    const perf = `<path d="M${x + 14} ${y + 318} C${x + 108} ${y + 393} 232 ${y + 508} 270 ${y + 542} C308 ${y + 508} ${x + w - 108} ${y + 393} ${x + w - 14} ${y + 318}" fill="none" stroke="#6C765A" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="0 10"/>`;
    return svg(`<defs>${LIGHTDEF}</defs>` + paperShape(d, '#F0E9DB', { shadow: [0, -3, 10, .3], inner: perf, edge: `M${x} ${y + 300} C${x + 100} ${y + 380} 230 ${y + 500} 270 ${y + 560} C310 ${y + 500} ${x + w - 100} ${y + 380} ${x + w} ${y + 300}` }));
  },
  flapClosed: () => {
    const { x, y, w } = ENV;
    const d = `M${x} ${y} L${x + w} ${y} L${x + w} ${y + 330} C${x + w} ${y + 470} 300 ${y + 500} 270 ${y + 585} C240 ${y + 500} ${x} ${y + 470} ${x} ${y + 330} Z`;
    const deb = `<g filter="url(#deb)">${latticeCengkih(x + 18, y + 22, x + w, y + 600, 44, 6.5, '#E9E0CF')}</g>`;
    const perf = `<path d="M${x + 14} ${y + 330} C${x + 14} ${y + 455} 292 ${y + 488} 270 ${y + 560} M${x + w - 14} ${y + 330} C${x + w - 14} ${y + 455} 248 ${y + 488} 270 ${y + 560}" fill="none" stroke="#6C765A" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="0 10"/>`;
    const foil = `<path d="${archOpen(270, y + 300, 150, 205)}" fill="none" stroke="url(#g5)" stroke-width="1.2"/>` + cengkih(270, y + 82, 5, 'url(#g5)');
    const txt = `<text x="270" y="${y + 214}" font-family="Cormorant Garamond" font-style="italic" font-weight="400" font-size="27" fill="#4A3328" text-anchor="middle" filter="url(#lp)">${INFO.short[0]} &amp; ${INFO.short[1]}</text>
      <text x="270" y="${y + 250}" font-family="Jost" font-size="8.5" letter-spacing="4.5" fill="#6B5547" text-anchor="middle" filter="url(#lp)">${INFO.title}</text>`;
    const defsx = `<defs>${LIGHTDEF}${goldDefs('g5')}
      <filter id="deb" x="0" y="0" width="100%" height="100%"><feOffset in="SourceAlpha" dy="1.1" result="o"/><feGaussianBlur in="o" stdDeviation=".7" result="ob"/><feComposite in="SourceAlpha" in2="ob" operator="out" result="in"/><feFlood flood-color="#5a4630" flood-opacity=".45"/><feComposite in2="in" operator="in" result="sh"/><feOffset in="SourceAlpha" dy="-.8" result="o2"/><feComposite in="SourceAlpha" in2="o2" operator="out" result="hi0"/><feFlood flood-color="#fff" flood-opacity=".8"/><feComposite in2="hi0" operator="in" result="hi"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="sh"/><feMergeNode in="hi"/></feMerge></filter>
      <filter id="lp"><feOffset in="SourceAlpha" dy=".7" result="o"/><feFlood flood-color="#fff" flood-opacity=".7"/><feComposite in2="o" operator="in" result="w"/><feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
    return svg(defsx + paperShape(d, '#F4EEE2', { shadow: [0, 7, 11, .36], inner: deb + perf, edge: `M${x} ${y + 330} C${x} ${y + 470} 240 ${y + 500} 270 ${y + 585} C300 ${y + 500} ${x + w} ${y + 470} ${x + w} ${y + 330}` }) + foil + txt);
  },
  corsage: () => {
    const { x: cx, y: cy } = TIP;
    let s = ORGDEFS;
    s += calla(cx - 20, cy + 40, 64, -58, 150) + calla(cx + 22, cy + 40, 60, 62, 140);
    s += ribbonTail(cx - 6, cy + 4, 250, 1.95, 22, .3) + ribbonTail(cx + 6, cy + 4, 230, 1.25, 22, -.25);
    s += pearlStrand(cx - 150, cy + 150, cx, cy + 250, cx + 150, cy + 150, 3.4);
    s += leafSprig(11, cx + 10, cy + 10, 170, -2.55, { scale: 1.1 }) + leafSprig(12, cx - 10, cy + 10, 160, -.55, { scale: 1.05 });
    s += leafSprig(13, cx, cy, 150, 2.35, { scale: .95 }) + leafSprig(14, cx, cy, 140, .75, { scale: .95 });
    s += gyps(61, cx, cy, 200, -2.8, { scale: 1 }) + gyps(63, cx, cy, 190, -.3, { scale: 1 }) + gyps(65, cx, cy, 150, 2.0, { scale: .9 }) + gyps(67, cx, cy, 150, 1.1, { scale: .9 });
    s += melatiBud(cx - 95, cy - 18, 6.5, -70) + melatiBud(cx + 96, cy - 22, 6.5, 70) + melatiBud(cx - 70, cy + 62, 6, -130);
    s += melati(cx - 78, cy + 22, 22, 15) + melati(cx + 80, cy + 20, 23, -10) + melati(cx - 44, cy + 74, 17, 40) + melati(cx + 52, cy + 72, 18, 5) + melati(cx + 12, cy + 95, 15, 25);
    s += pearl(cx - 120, cy + 120, 5) + pearl(cx + 128, cy + 105, 4.5) + pearl(cx - 30, cy + 140, 3.8) + pearl(cx + 150, cy + 160, 3.2) + pearl(cx - 150, cy + 60, 3.5);
    return svg(s);
  },
  seal: () => sealSVG({ mono: INFO.initials, seed: 4 }),
  flatUnder: () => {
    const VX = -240, VY = -920, VW = 1020, VH = 1820;
    let s = `<defs>${LIGHTDEF}${goldDefs('gt')}</defs>` + ORGDEFS;
    s += ribbonStrip(-300, 560, 840, -600, 34);
    s += `<g transform="translate(40 520) rotate(-13) scale(.64) translate(-270 -480)"><image href="a/envBack.png" width="540" height="960"/><image href="a/pocket.png" width="540" height="960"/><image href="a/flapClosed.png" width="540" height="960"/></g>`;
    // Bismillah tag card
    const tc = `M-95 -125 h190 v250 h-190Z`;
    s += `<g transform="translate(590 -470) rotate(9)">` + paperShape(tc, '#F5EFE4', { shadow: [2, 8, 10, .35], tx: -300, ty: -300, tw: 600, th: 600 }) +
      `<rect x="-85" y="-115" width="170" height="230" fill="none" stroke="url(#gt)" stroke-width=".8"/>` + cengkih(0, -70, 6, 'url(#gt)') +
      `<text x="0" y="-12" text-anchor="middle" font-family="Amiri" font-size="19" fill="url(#gt)" direction="rtl">بِسْمِ اللَّهِ الرَّحْمٰنِ الرَّحِيْمِ</text>` +
      `<text x="0" y="40" text-anchor="middle" font-family="Cormorant Garamond" font-style="italic" font-size="22" fill="#4A3328">${INFO.short[0]} &amp; ${INFO.short[1]}</text>` +
      `<text x="0" y="66" text-anchor="middle" font-family="Jost" font-size="7.5" letter-spacing="3" fill="#6B5547">${INFO.dateNum}</text></g>`;
    s += calla(10, -330, 110, -128, 300) + calla(40, -270, 96, -112, 300);
    s += leafSprig(21, 770, 140, 280, 3.4, { scale: 1.5, leaves: 13 }) + leafSprig(22, -230, -40, 240, -.3, { scale: 1.4 });
    s += gyps(71, 760, 330, 230, 3.5, { scale: 1.2 }) + gyps(73, -230, -120, 220, -.5, { scale: 1.2 });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VX} ${VY} ${VW} ${VH}" width="${VW}" height="${VH}">${s}</svg>`;
  },
  flatOver: () => {
    const VX = -240, VY = -920, VW = 1020, VH = 1820;
    let s = ORGDEFS;
    s += pearlStrand(330, 470, 520, 300, 740, 380, 5.2) + pearlStrand(380, 500, 560, 360, 760, 440, 4.2);
    s += melati(560, 330, 30, 10) + melati(610, 380, 24, -20) + melati(520, 420, 22, 30) + melatiBud(640, 320, 8, 60) + melatiBud(590, 440, 7, 140);
    s += melati(-130, 160, 26, 0) + melati(-90, 210, 20, 25) + melatiBud(-160, 200, 7, -100);
    s += melati(160, -610, 24, 15) + melati(215, -590, 18, -15) + melatiBud(120, -590, 7, -60);
    s += pearl(-40, 620, 6) + pearl(-20, 640, 4.5) + pearl(700, -200, 5.5) + pearl(-150, -500, 5);
    s += `<g transform="translate(-120 460) rotate(14)"><image href="a/seal.png" x="-62" y="-62" width="124" height="124"/></g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VX} ${VY} ${VW} ${VH}" width="${VW}" height="${VH}">${s}</svg>`;
  },
};
const ASSET_SIZE = { seal: [300, 300] };

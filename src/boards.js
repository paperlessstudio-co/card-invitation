// Draft presentation boards: Direction A, Direction B, Storyboard
const L = require('./lib.js'); const K = require('./cards.js'); const { render, page } = require('./render.js');
const { C } = L; const { txt } = K;
const OUT = process.argv[2] || 'draft';
const W = 1600, H = 2000;

function header(n, name, tag, dark) {
  const ink = dark ? C.ivory : C.brown;
  return `${txt(90, 110, 'THE CHAMPAGNE ROYALE  ·  DIRECTION ' + n, { f: 'Montserrat', z: 15, w: 400, ls: 6, a: 'start', c: C.gold })}
  ${txt(84, 205, name, { f: 'Pinyon', z: 96, a: 'start', c: ink })}
  ${txt(90, 255, tag, { f: 'Cormorant', z: 26, i: 1, a: 'start', c: ink })}`;
}
function palette(x, y, dark, order) {
  const sw = order.map(([hex, n], i) => `<g transform="translate(${x + i * 112},${y})">
     <circle cx="40" cy="40" r="38" fill="${hex}" stroke="${dark ? '#8a7663' : '#CDBEA8'}" stroke-width="1" filter="url(#paper)"/>
     ${txt(40, 104, n, { f: 'Montserrat', z: 10.5, w: 400, ls: 1, c: dark ? C.champagne : C.brown })}
     ${txt(40, 122, hex, { f: 'Montserrat', z: 10, w: 300, ls: 1, c: C.gold })}</g>`).join('');
  return `${txt(x, y - 22, 'PALETTE', { f: 'Montserrat', z: 12, w: 500, ls: 5, a: 'start', c: C.gold })}${sw}`;
}
const PAL = [['#F8F5EF', 'Ivory'], ['#FFFDF8', 'Cream'], ['#E9DDC8', 'Champagne'], ['#D8C9B5', 'Beige'], ['#C6AA7C', 'Gold foil'], ['#514237', 'Brown']];
function typo(x, y, dark, serif) {
  const ink = dark ? C.ivory : C.brown;
  return `${txt(x, y, 'TYPOGRAPHY', { f: 'Montserrat', z: 12, w: 500, ls: 5, a: 'start', c: C.gold })}
  ${txt(x, y + 62, 'Siti Kamarina', { f: 'Pinyon', z: 52, a: 'start', c: ink })}
  ${txt(x + 370, y + 58, 'Pinyon Script — names, monogram', { f: 'Montserrat', z: 11, w: 300, a: 'start', c: ink })}
  ${serif === 'Bodoni' ? txt(x, y + 118, 'MAJLIS PERKAHWINAN', { f: 'Bodoni', z: 21, w: 500, ls: 4, a: 'start', c: ink }) : txt(x, y + 118, 'Walimatul Urus', { f: 'Cormorant', z: 34, w: 500, a: 'start', c: ink })}
  ${txt(x + 370, y + 114, (serif === 'Bodoni' ? 'Bodoni Moda' : 'Cormorant Garamond') + ' — headings, parents', { f: 'Montserrat', z: 11, w: 300, a: 'start', c: ink })}
  ${txt(x, y + 162, 'SABTU · 5 DISEMBER 2026', { f: 'Montserrat', z: 15, w: 300, ls: 5, a: 'start', c: ink })}
  ${txt(x + 370, y + 160, 'Montserrat Light — details', { f: 'Montserrat', z: 11, w: 300, a: 'start', c: ink })}`;
}
function notes(x, y, rows, dark) {
  const ink = dark ? C.champagne : C.brown;
  return rows.map(([h, b], i) => `${txt(x, y + i * 120, h, { f: 'Montserrat', z: 12, w: 500, ls: 5, a: 'start', c: C.gold })}
   <foreignObject x="${x}" y="${y + i * 120 + 10}" width="640" height="80"><div xmlns="http://www.w3.org/1999/xhtml" style="font:300 15.5px/1.5 Montserrat;color:${ink}">${b}</div></foreignObject>`).join('');
}

// ---------- Board A ----------
function boardA() {
  return `${L.backdrop(W, H)}
  ${header('A', 'Le Grand Arc', 'Bridal, airy and architectural. Ivory on ivory, lit like a Versailles salon at golden hour.')}
  <g transform="translate(70,330) scale(.98)">${K.A_main(40, 40, 560, 860)}</g>
  ${palette(800, 360, false, PAL)}
  ${typo(800, 570, false, 'Cormorant')}
  <g transform="translate(1290,300)"></g>
  ${txt(800, 820, 'MONOGRAM', { f: 'Montserrat', z: 12, w: 500, ls: 5, a: 'start', c: C.gold })}
  <g transform="translate(800,835)"><rect width="300" height="230" fill="${C.cream}" filter="url(#paper)" rx="2"/><rect width="300" height="230" fill="none" stroke="${C.beige}"/>
    <g filter="url(#emboss)">${L.monogramScript(150, 92, .9)}</g></g>
  <g transform="translate(1135,835)"><rect width="300" height="230" fill="${C.champagne}" filter="url(#paper)"/>${L.waxSeal(150, 115, 70)}</g>
  ${txt(1462, 1060, 'script S·F, embossed + foil  |  wax seal', { f: 'Montserrat', z: 10, w: 300, a: 'end', c: C.brown })}
  <!-- suite flatlay -->
  ${txt(90, 1335, 'THE SUITE', { f: 'Montserrat', z: 12, w: 500, ls: 5, a: 'start', c: C.gold })}
  <g transform="translate(760,1120) scale(.62)">${K.envelope(40, 80, 560, 380)}${L.ribbon(-40, 300, 700, 250, 30)}${L.waxSeal(320, 300, 56)}</g>
  <g transform="translate(1180,1110) scale(.68) rotate(6)">${K.A_rsvp(0, 0)}</g>
  <g transform="translate(90,1370) scale(.78) rotate(-3)">${K.A_details(0, 0)}</g>
  <g transform="translate(440,1420) scale(.8) rotate(2)">${K.A_thanks(0, 0)}</g>
  ${notes(800, 1470, [
    ['FRAME', 'Tall cathedral arch with scalloped die-cut edge, double foil rule (1.6pt + 0.6pt), centre crest and engraved baroque corners. Arch frame is blind-embossed, so it catches light rather than reading as a line.'],
    ['FLORALS', 'Large ivory cascade upper-right: garden roses, English roses, cream peonies and white orchids trailing down the right edge. Sparing baby&#8217;s breath, muted olive foliage, a small rose cluster bottom-left.'],
    ['SHAPES', 'Arch invitation · scalloped oval RSVP · scalloped-rectangle details card · champagne thank-you card · deckle envelope, wax seal and silk ribbon.'],
    ['MOTION SIGNATURE', 'Light sweep: a slow champagne highlight passes across the foil. Cards rise gently with real shadows and soft parallax between florals and paper.'],
  ])}`;
}
// ---------- Board B ----------
function boardB() {
  return `${L.backdropDark(W, H)}
  ${header('B', 'Maison Cartouche', 'Evening couture. Ivory lace stationery on deep cocoa silk, engraved like an heirloom.', true)}
  <g transform="translate(70,330) scale(.98)">${K.B_main(50, 50, 560, 820)}</g>
  ${palette(800, 360, true, PAL)}
  ${typo(800, 570, true, 'Bodoni')}
  ${txt(800, 820, 'MONOGRAM', { f: 'Montserrat', z: 12, w: 500, ls: 5, a: 'start', c: C.gold })}
  <g transform="translate(800,835)"><rect width="300" height="230" fill="${C.cream}" filter="url(#paper)"/>
    <g filter="url(#emboss)">${L.monogramMedallion(150, 118, .82)}</g></g>
  <g transform="translate(1135,835)"><rect width="300" height="230" fill="#E4D6BE" filter="url(#paper)"/>${L.waxSeal(150, 115, 70)}</g>
  ${txt(1435, 1095, 'serif S + script F in a beaded oval  |  wax seal', { f: 'Montserrat', z: 10, w: 300, a: 'end', c: C.champagne })}
  ${txt(90, 1335, 'THE SUITE', { f: 'Montserrat', z: 12, w: 500, ls: 5, a: 'start', c: C.gold })}
  <g transform="translate(90,1370) scale(.7) rotate(-2)">${K.B_parents(0, 0)}</g>
  <g transform="translate(440,1400) scale(.62) rotate(3)">${K.A_rsvp(0, 0)}</g>
  <g transform="translate(430,1720) scale(.7) rotate(-4)">${K.A_thanks(0, 0)}</g>
  <g transform="translate(800,1130) scale(.55)">${K.envelope(60, 70, 560, 380)}${L.ribbon(-80, 250, 740, 330, 30, C.ivory)}${L.waxSeal(340, 300, 56)}</g>
  <g transform="translate(1210,1150) scale(.5) rotate(5)">${K.A_details(0, 0)}</g>
  ${notes(800, 1520, [
    ['FRAME', 'Rectangular card with a scalloped lace die-cut edge, a pierced-lace band and engraved baroque corners on a double foil rule. A tall ogee arch for the parents&#8217; card.'],
    ['FLORALS', 'Same ivory and champagne florals, lit with more contrast against cocoa: deeper petal shadows and a warm rim light. The orchid cascade reads as a jewelled spray.'],
    ['MOTION SIGNATURE', 'Vellum unveil: each card first appears through a frosted translucent overlay that slowly clears. A nod to the reference&#8217;s dissolve, but slower and more refined.'],
  ], true)}`;
}
// ---------- Storyboard ----------
function frame(i, x, y, tc, title, body, scene) {
  const fw = 300, fh = 533;
  return `<g transform="translate(${x},${y})">
   <svg x="0" y="0" width="${fw}" height="${fh}" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">${scene}</svg>
   <rect width="${fw}" height="${fh}" fill="none" stroke="${C.gold}" stroke-width="1"/>
   ${txt(0, fh + 34, `0${i}`, { f: 'Bodoni', z: 26, a: 'start', c: C.gold })}${txt(44, fh + 32, title, { f: 'Cormorant', z: 24, w: 600, a: 'start' })}
   ${txt(fw, -12, tc, { f: 'Montserrat', z: 11, w: 400, a: 'end', ls: 1, c: C.gold })}
   <foreignObject x="0" y="${fh + 44}" width="${fw + 30}" height="170"><div xmlns="http://www.w3.org/1999/xhtml" style="font:300 13.5px/1.5 Montserrat;color:${C.brown}">${body}</div></foreignObject></g>`;
}
function board3() {
  const bg = L.backdrop(1080, 1920);
  const s1 = `${bg}<path d="${L.archPath(240, 420, 600, 1000)}" fill="none" stroke="${C.beige}" stroke-width="3" filter="url(#emboss)"/>
     <path d="${L.archPath(270, 450, 540, 940)}" fill="none" stroke="url(#gold)" stroke-width="2" filter="url(#foil)"/>${L.crest(540, 452, 1.6)}
     <g filter="url(#emboss)">${L.monogramScript(540, 860, 1.9)}</g>
     <rect x="0" y="0" width="1080" height="1920" fill="url(#sweep)" opacity=".8"/>`;
  const s2 = `${bg}<g transform="translate(-900,-60) scale(2.3)">${L.cascadeTR(780, 40, .9, 3)}</g>`;
  const s3 = `${bg}<g transform="translate(130,380) scale(1.45)">${K.A_main(0, 0, 560, 860)}</g>`;
  const s4 = `${bg}<g transform="translate(-60,140) scale(1.25)">${K.envelope(80, 40, 600, 400)}${L.waxSeal(380, 260, 60)}</g>
     <g transform="translate(560,820) rotate(6)">${K.A_rsvp(0, 0)}</g><g transform="translate(60,860) rotate(-4)">${K.A_details(0, 0)}</g>${L.ribbon(-40, 1580, 1100, 1450, 40)}`;
  const s5 = `${bg}<g transform="translate(-412,-560) scale(3.4)">${K.A_main(0, 0, 560, 860)}</g>`;
  const s6 = `${bg}<g transform="translate(60,120) scale(.75)">${K.envelope(0, 0, 560, 380)}${L.waxSeal(280, 210, 50)}</g>
     <g transform="translate(420,360) scale(.95) rotate(3)">${K.A_main(0, 0, 560, 860, false)}</g>
     <g transform="translate(30,700) scale(.72) rotate(-5)">${K.A_details(0, 0)}</g>
     <g transform="translate(90,1340) scale(.8) rotate(-2)">${K.A_rsvp(0, 0)}</g>
     <g transform="translate(560,1400) scale(1) rotate(4)">${K.A_thanks(0, 0)}</g>
     ${L.cascadeTR(1120, 260, .9, 5)}${L.clusterBL(40, 1880, .9, 44)}${L.ribbon(-40, 1250, 1100, 1180, 34)}`;
  const F = [
    ['0:00–0:05', 'Luxury introduction', 'Ivory silk. A blind-embossed arch rises out of the paper, gold filigree draws itself along the rule, and the S·F monogram appears embossed in foil. <i>Slow push-in, 100→106%.</i>', s1],
    ['0:05–0:10', 'Floral reveal', 'A slow cinematic glide across the rose and peony cascade, with shallow focus racking from bud to orchid. Petals sit on a separate parallax layer. <i>Dissolve in, 2s.</i>', s2],
    ['0:10–0:19', 'Main invitation', 'The camera pulls back so the florals frame the arch card, and the names write in. A champagne light-sweep crosses the foil. The parents&#8217; card follows on a 1.5s cross-dissolve.', s3],
    ['0:19–0:27', 'Stationery collection', 'Cards settle one by one with natural shadows: envelope and wax seal, then the RSVP, then details. The ribbon slides in last. <i>Gentle parallax drift.</i>', s4],
    ['0:27–0:35', 'Detail showcase', 'Macro passes over the embossed frame, gold-foil grain, petal edges, cotton-paper tooth and monogram. Then the details card holds for 3s so it can be read.', s5],
    ['0:35–0:41', 'Final hero shot', 'An overhead editorial flat-lay of the whole suite. A slow 4% pull-out and a last foil glint, then fade to ivory with the monogram and date.', s6],
  ];
  let g = `${L.backdrop(W, 2300)}<defs><linearGradient id="sweep" x1="0" y1="0" x2="1" y2=".4"><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#FFF6E2" stop-opacity=".55"/><stop offset=".65" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
   ${txt(90, 110, 'THE CHAMPAGNE ROYALE  ·  VIDEO STORYBOARD', { f: 'Montserrat', z: 15, w: 400, ls: 6, a: 'start', c: C.gold })}
   ${txt(84, 200, 'Storyboard & Motion', { f: 'Pinyon', z: 88, a: 'start' })}
   ${txt(90, 250, '1080 × 1920 portrait · 30 fps · 41.6 s, cut to the reference song (TikTok outro removed). Frames shown in Direction A styling.', { f: 'Cormorant', z: 24, i: 1, a: 'start' })}`;
  F.forEach((f, i) => { const col = i % 3, row = Math.floor(i / 3); g += frame(i + 1, 140 + col * 470, 330 + row * 800, ...f); });
  g += `${txt(90, 1960, 'TRANSITIONS & MOTION RULES', { f: 'Montserrat', z: 12, w: 500, ls: 5, a: 'start', c: C.gold })}
   <foreignObject x="90" y="1975" width="1420" height="300"><div xmlns="http://www.w3.org/1999/xhtml" style="font:300 15.5px/1.65 Montserrat;color:${C.brown};columns:2;column-gap:60px">
   <b style="font-weight:500">Pace.</b> Every move is slow and eased (ease-in-out sine). No hard cuts: 1.2–2s cross-dissolves, timed to the phrases of the song.<br/>
   <b style="font-weight:500">Depth.</b> Three-layer parallax: silk background, then paper cards, then florals. Moves are 2–4% so it feels like a dolly shot, not a slideshow.<br/>
   <b style="font-weight:500">Light.</b> One soft champagne light-sweep per hero moment, reflecting off the foil only, never across the whole screen. Shadows are soft and directional, lit from the top-left.<br/>
   <b style="font-weight:500">Restraint.</b> No spinning, no sparkle overlays, no bouncing. Text fades and rises 8px, and the script names reveal left to right like ink.<br/>
   <b style="font-weight:500">Direction A</b> uses the light-sweep and card-rise transitions. <b style="font-weight:500">Direction B</b> uses the vellum unveil, with a darker cocoa grade and warm rim light.<br/>
   <b style="font-weight:500">Audio.</b> The reference track from 0:00 to 0:41.6 with a 2s fade-out. Scene changes land on the music's phrase points.
   </div></foreignObject>`;
  return g;
}

(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  await render([
    { out: OUT + '/01_direction_A_le_grand_arc.png', w: W, h: H, svg: boardA() },
    { out: OUT + '/02_direction_B_maison_cartouche.png', w: W, h: H, svg: boardB() },
    { out: OUT + '/03_storyboard_and_motion.png', w: W, h: 2300, svg: board3() },
  ]);
  console.log('done');
})();

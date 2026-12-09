// Card compositions for both directions. Each returns an SVG <g> drawn at (x,y) in its own w×h box.
const L = require('./lib.js');
const { C } = L;
const T = { // shared copy
  bride: 'Siti Kamarina', groom: 'Muhammad Fariz',
  brideParents: 'Hj Adli & Siti Kamariah', groomParents: 'Abu Halim & Masyitah Baiyah',
  day: 'Sabtu', date: '5 Disember 2026', dateNum: '05 · 12 · 2026', venue: 'xxxx',
};
const fontFace = (dir) => `
@font-face{font-family:Pinyon;src:url(${dir}/PinyonScript-Regular.ttf)}
@font-face{font-family:Monsieur;src:url(${dir}/MonsieurLaDoulaise-Regular.ttf)}
@font-face{font-family:Cormorant;src:url(${dir}/CormorantGaramond[wght].ttf);font-weight:300 700}
@font-face{font-family:Cormorant;src:url(${dir}/CormorantGaramond-Italic[wght].ttf);font-style:italic;font-weight:300 700}
@font-face{font-family:Bodoni;src:url(${dir}/BodoniModa[opsz,wght].ttf);font-weight:400 900}
@font-face{font-family:Montserrat;src:url(${dir}/Montserrat[wght].ttf);font-weight:100 900}
@font-face{font-family:Amiri;src:url(${dir}/Amiri-Regular.ttf)}`;

const txt = (x, y, s, opt = {}) => `<text x="${x}" y="${y}" text-anchor="${opt.a || 'middle'}" font-family="${opt.f || 'Cormorant'}" font-size="${opt.z || 20}" font-weight="${opt.w || 400}" ${opt.i ? 'font-style="italic"' : ''} letter-spacing="${opt.ls || 0}" fill="${opt.c || C.brown}" ${opt.extra || ''}>${s}</text>`;
const rule = (cx, y, w, col = 'url(#goldH)') => `<g filter="url(#foil)"><line x1="${cx - w / 2}" y1="${y}" x2="${cx - 6}" y2="${y}" stroke="${col}" stroke-width="1"/><line x1="${cx + 6}" y1="${y}" x2="${cx + w / 2}" y2="${y}" stroke="${col}" stroke-width="1"/><path d="M${cx},${y - 4} l4,4 l-4,4 l-4,-4z" fill="${col}"/></g>`;

// ================= DIRECTION A — "Le Grand Arc" =================
function A_main(x, y, w = 600, h = 900, flowers = true) {
  const cx = w / 2, ins = 26;
  const arch = L.archPath(0, 0, w, h), inner1 = L.archPath(ins, ins, w - ins * 2, h - ins * 2), inner2 = L.archPath(ins + 8, ins + 8, w - (ins + 8) * 2, h - (ins + 8) * 2);
  const scal = L.scallopArch(0, 0, w, h, 64, 7);
  return `<g transform="translate(${x},${y})">
   <path d="${scal}" fill="${C.ivory}" filter="url(#cardShadow)"/>
   <path d="${scal}" fill="${C.cream}" filter="url(#paper)"/>
   <path d="${arch}" fill="none" stroke="${C.beige}" stroke-width="1" filter="url(#emboss)"/>
   <path d="${inner1}" fill="none" stroke="url(#gold)" stroke-width="1.6" filter="url(#foil)"/>
   <path d="${inner2}" fill="none" stroke="url(#gold)" stroke-width=".6" filter="url(#foil)"/>
   ${L.crest(cx, ins + 2, 1)}
   ${L.corner(ins + 4, h - ins - 4, .9, -90)}${L.corner(w - ins - 4, h - ins - 4, .9, 180)}
   ${txt(cx, 236, 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', { f: 'Amiri', z: 24, c: C.gold })}
   ${txt(cx, 274, 'WALIMATUL URUS', { f: 'Montserrat', z: 13, w: 300, ls: 6, c: C.brown })}
   <g filter="url(#emboss)">${L.monogramScript(cx, 368, .78)}</g>
   ${txt(cx, 510, T.bride, { f: 'Pinyon', z: 62, c: C.brown })}
   ${txt(cx, 560, '&amp;', { f: 'Cormorant', z: 30, i: 1, c: C.gold })}
   ${txt(cx, 620, T.groom, { f: 'Pinyon', z: 62, c: C.brown })}
   ${rule(cx, 662, 220)}
   ${txt(cx, 702, T.day.toUpperCase() + '  ·  ' + T.date.toUpperCase(), { f: 'Montserrat', z: 13, w: 300, ls: 4 })}
   ${txt(cx, 734, T.venue, { f: 'Cormorant', z: 20, i: 1 })}
   ${flowers ? L.cascadeTR(w + 40, -60, .78, 3) + L.clusterBL(-10, h + 10, .8, 21) : ''}
  </g>`;
}
function A_rsvp(x, y, w = 360, h = 480) { // oval
  const cx = w / 2, cy = h / 2;
  return `<g transform="translate(${x},${y})">
   <path d="${L.scallopOval(cx, cy, w / 2 - 8, h / 2 - 8, 56, 6)}" fill="${C.cream}" filter="url(#cardShadow)"/>
   <path d="${L.scallopOval(cx, cy, w / 2 - 8, h / 2 - 8, 56, 6)}" fill="${C.cream}" filter="url(#paper)"/>
   <ellipse cx="${cx}" cy="${cy}" rx="${w / 2 - 26}" ry="${h / 2 - 26}" fill="none" stroke="url(#gold)" stroke-width="1.2" filter="url(#foil)"/>
   <ellipse cx="${cx}" cy="${cy}" rx="${w / 2 - 33}" ry="${h / 2 - 33}" fill="none" stroke="url(#gold)" stroke-width=".5"/>
   ${L.crest(cx, 52, .55)}
   ${txt(cx, 130, 'Sudi Kiranya', { f: 'Pinyon', z: 40 })}
   ${txt(cx, 162, 'RSVP', { f: 'Montserrat', z: 12, w: 300, ls: 8, c: C.gold })}
   ${txt(cx, 210, 'Mohon maklumkan kehadiran', { f: 'Cormorant', z: 17, i: 1 })}
   ${txt(cx, 232, 'sebelum 20 November 2026', { f: 'Cormorant', z: 17, i: 1 })}
   ${[275, 315, 355].map(yy => `<line x1="${cx - 110}" x2="${cx + 110}" y1="${yy}" y2="${yy}" stroke="${C.beige}"/>`).join('')}
   ${txt(cx - 110, 270, 'NAMA', { f: 'Montserrat', z: 9, w: 300, ls: 3, a: 'start' })}
   ${txt(cx - 110, 310, 'BILANGAN', { f: 'Montserrat', z: 9, w: 300, ls: 3, a: 'start' })}
   ${txt(cx - 110, 350, 'HADIR  ◦  TIDAK HADIR', { f: 'Montserrat', z: 9, w: 300, ls: 3, a: 'start' })}
   <g filter="url(#emboss)">${L.monogramScript(cx, 395, .28)}</g>
  </g>`;
}
function A_details(x, y, w = 420, h = 600) { // rectangle with cut corners + scallop
  const cx = w / 2;
  return `<g transform="translate(${x},${y})">
   <path d="${L.scallopRect(0, 0, w, h, 15)}" fill="${C.ivory}" filter="url(#cardShadow)"/>
   <path d="${L.scallopRect(0, 0, w, h, 15)}" fill="${C.cream}" filter="url(#paper)"/>
   <rect x="22" y="22" width="${w - 44}" height="${h - 44}" fill="none" stroke="url(#gold)" stroke-width="1.3" filter="url(#foil)"/>
   <rect x="29" y="29" width="${w - 58}" height="${h - 58}" fill="none" stroke="url(#gold)" stroke-width=".5"/>
   ${L.corner(29, 29, .55, 0)}${L.corner(w - 29, 29, .55, 90)}${L.corner(w - 29, h - 29, .55, 180)}${L.corner(29, h - 29, .55, 270)}
   ${txt(cx, 98, 'Butiran Majlis', { f: 'Pinyon', z: 44 })}
   ${rule(cx, 122, 150)}
   ${txt(cx, 168, 'TARIKH', { f: 'Montserrat', z: 10, w: 400, ls: 6, c: C.gold })}
   ${txt(cx, 196, 'Sabtu, 5 Disember 2026', { f: 'Cormorant', z: 22, w: 500 })}
   ${txt(cx, 248, 'MASA', { f: 'Montserrat', z: 10, w: 400, ls: 6, c: C.gold })}
   ${txt(cx, 276, '11.00 pagi – 4.00 petang', { f: 'Cormorant', z: 22, w: 500 })}
   ${txt(cx, 328, 'LOKASI', { f: 'Montserrat', z: 10, w: 400, ls: 6, c: C.gold })}
   ${txt(cx, 356, T.venue, { f: 'Cormorant', z: 22, w: 500 })}
   ${txt(cx, 408, 'KOD PAKAIAN', { f: 'Montserrat', z: 10, w: 400, ls: 6, c: C.gold })}
   ${txt(cx, 436, 'Ivory · Champagne · Beige', { f: 'Cormorant', z: 20, i: 1 })}
   ${txt(cx, 488, 'HUBUNGI', { f: 'Montserrat', z: 10, w: 400, ls: 6, c: C.gold })}
   ${txt(cx, 514, 'Wakil keluarga — 01x-xxx xxxx', { f: 'Cormorant', z: 18 })}
  </g>`;
}
function A_thanks(x, y, w = 380, h = 270) {
  return `<g transform="translate(${x},${y})">
   ${L.paperRect(0, 0, w, h, C.champagne, 'filter="url(#cardShadow)"')}${L.paperRect(0, 0, w, h, C.champagne)}
   <rect x="14" y="14" width="${w - 28}" height="${h - 28}" fill="none" stroke="${C.cream}" stroke-width="1" filter="url(#emboss)"/>
   ${txt(w / 2, h / 2 + 4, 'Terima Kasih', { f: 'Pinyon', z: 58, c: C.brown, extra: 'filter="url(#emboss)"' })}
   ${txt(w / 2, h / 2 + 46, 'ATAS DOA &amp; KEHADIRAN', { f: 'Montserrat', z: 10, w: 300, ls: 5 })}
   ${L.crest(w / 2, 44, .45, C.cream)}
  </g>`;
}
function envelope(x, y, w = 560, h = 380, open = false, liner = true) {
  const flap = open ? `M0,0 L${w / 2},${-h * .55} L${w},0Z` : `M0,0 C${w * .2},${h * .05} ${w * .38},${h * .5} ${w / 2},${h * .56} C${w * .62},${h * .5} ${w * .8},${h * .05} ${w},0Z`;
  return `<g transform="translate(${x},${y})" filter="url(#cardShadow)">
   ${L.paperRect(0, 0, w, h, '#EFE5D3')}
   <path d="M0,${h} L${w * .5},${h * .48} L${w},${h}Z" fill="#E9DDC8" filter="url(#paper)" opacity=".9"/>
   <path d="M0,0 L${w * .5},${h * .52} L0,${h}Z" fill="#F1E8D8" filter="url(#paper)" opacity=".7"/>
   <path d="M${w},0 L${w * .5},${h * .52} L${w},${h}Z" fill="#ECE1CF" filter="url(#paper)" opacity=".7"/>
   <path d="${flap}" fill="#F3EBDD" filter="url(#paper)" stroke="#D8C9B5" stroke-width=".8"/>
   ${liner ? `<path d="${flap}" transform="translate(${w * .06},4) scale(.88,.86)" fill="none" stroke="url(#gold)" stroke-width=".8" stroke-dasharray="2 3"/>` : ''}
  </g>`;
}

// ================= DIRECTION B — "Maison Cartouche" =================
function B_main(x, y, w = 600, h = 860, flowers = true) {
  const cx = w / 2;
  return `<g transform="translate(${x},${y})">
   <path d="${L.scallopRect(0, 0, w, h, 18)}" fill="${C.ivory}" filter="url(#cardShadow)"/>
   <path d="${L.scallopRect(0, 0, w, h, 18)}" fill="${C.cream}" filter="url(#paper)"/>
   ${L.laceBorderRect(10, 10, w - 20, h - 20, 22, C.gold)}
   <rect x="32" y="32" width="${w - 64}" height="${h - 64}" fill="${C.cream}" filter="url(#paper)"/>
   <rect x="32" y="32" width="${w - 64}" height="${h - 64}" fill="none" stroke="url(#gold)" stroke-width="1.5" filter="url(#foil)"/>
   <rect x="40" y="40" width="${w - 80}" height="${h - 80}" fill="none" stroke="url(#gold)" stroke-width=".6"/>
   ${L.corner(40, 40, .9, 0)}${L.corner(w - 40, 40, .9, 90)}${L.corner(w - 40, h - 40, .9, 180)}${L.corner(40, h - 40, .9, 270)}
   <g filter="url(#emboss)">${L.monogramMedallion(cx, 230, .95)}</g>
   ${txt(cx, 390, 'MAJLIS PERKAHWINAN', { f: 'Bodoni', z: 15, w: 500, ls: 7, c: C.brown })}
   ${txt(cx, 470, T.bride, { f: 'Pinyon', z: 60 })}
   ${txt(cx, 516, 'dan', { f: 'Cormorant', z: 24, i: 1, c: C.gold })}
   ${txt(cx, 572, T.groom, { f: 'Pinyon', z: 60 })}
   ${rule(cx, 612, 260)}
   ${txt(cx, 655, T.dateNum, { f: 'Bodoni', z: 24, w: 400, ls: 6 })}
   ${txt(cx, 684, 'SABTU', { f: 'Montserrat', z: 11, w: 300, ls: 8, c: C.gold })}
   ${txt(cx, 716, T.venue, { f: 'Cormorant', z: 20, i: 1 })}
   ${flowers ? L.cascadeTR(w + 50, -70, .8, 7) + L.clusterBL(-40, h + 40, .7, 31) : ''}
  </g>`;
}
function B_parents(x, y, w = 440, h = 620) { // tall arch-topped cartouche card (rect w/ ogee top)
  const cx = w / 2;
  const ogee = `M0,${h} L0,110 C0,60 ${w * .25},70 ${w * .35},40 C${w * .42},16 ${w * .46},0 ${cx},0 C${w * .54},0 ${w * .58},16 ${w * .65},40 C${w * .75},70 ${w},60 ${w},110 L${w},${h}Z`;
  return `<g transform="translate(${x},${y})">
   <path d="${ogee}" fill="${C.cream}" filter="url(#cardShadow)"/><path d="${ogee}" fill="${C.cream}" filter="url(#paper)"/>
   <path d="${ogee}" transform="translate(16,16) scale(${(w - 32) / w},${(h - 32) / h})" fill="none" stroke="url(#gold)" stroke-width="1.3" filter="url(#foil)"/>
   ${txt(cx, 100, 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', { f: 'Amiri', z: 20, c: C.gold })}
   ${txt(cx, 138, 'Assalamualaikum W.B.T.', { f: 'Cormorant', z: 17, i: 1 })}
   ${txt(cx, 170, 'Dengan penuh kesyukuran, kami', { f: 'Cormorant', z: 17 })}
   ${txt(cx, 210, 'HJ ADLI', { f: 'Bodoni', z: 20, ls: 3 })}${txt(cx, 234, '&amp;', { f: 'Cormorant', z: 18, i: 1, c: C.gold })}${txt(cx, 258, 'SITI KAMARIAH', { f: 'Bodoni', z: 20, ls: 3 })}
   ${txt(cx, 298, 'dengan segala hormatnya menjemput', { f: 'Cormorant', z: 16 })}
   ${txt(cx, 318, "Dato' · Datin · Tuan · Puan · Encik · Cik", { f: 'Cormorant', z: 16, i: 1 })}
   ${txt(cx, 338, 'ke majlis perkahwinan puteri kesayangan kami', { f: 'Cormorant', z: 16 })}
   ${txt(cx, 392, T.bride, { f: 'Pinyon', z: 42 })}
   ${txt(cx, 424, 'dengan pasangannya', { f: 'Cormorant', z: 15, i: 1, c: C.gold })}
   ${txt(cx, 466, T.groom, { f: 'Pinyon', z: 42 })}
   ${txt(cx, 500, 'putera kepada', { f: 'Cormorant', z: 15, i: 1, c: C.gold })}
   ${txt(cx, 528, 'ABU HALIM &amp; MASYITAH BAIYAH', { f: 'Bodoni', z: 15, ls: 2 })}
  </g>`;
}

module.exports = { T, fontFace, txt, rule, A_main, A_rsvp, A_details, A_thanks, envelope, B_main, B_parents };

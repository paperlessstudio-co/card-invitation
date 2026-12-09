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
function A_main(x, y, w = 600, h = 900, flowers = true, mode = 'all') {
  const cx = w / 2, ins = 26;
  const names = `${txt(cx, 508, T.bride, { f: 'Pinyon', z: 66, c: C.brown })}
   ${txt(cx, 560, '&amp;', { f: 'Cormorant', z: 36, i: 1, c: C.gold })}
   ${txt(cx, 624, T.groom, { f: 'Pinyon', z: 64, c: C.brown })}`;
  if (mode === 'names') return `<g transform="translate(${x},${y})">${names}</g>`;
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
   ${txt(cx, 232, 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', { f: 'Amiri', z: 31, c: C.gold })}
   ${txt(cx, 276, 'WALIMATUL URUS', { f: 'Montserrat', z: 17, w: 400, ls: 6, c: C.brown })}
   <g filter="url(#emboss)">${L.monogramScript(cx, 362, .72)}</g>
   ${mode === 'base' ? '' : names}
   ${rule(cx, 666, 220)}
   ${txt(cx, 710, T.day.toUpperCase() + '  ·  ' + T.date.toUpperCase(), { f: 'Montserrat', z: 18, w: 400, ls: 3 })}
   ${txt(cx, 752, T.venue, { f: 'Cormorant', z: 28, i: 1, w: 500 })}
   ${flowers ? L.cascadeTR(w + 40, -60, .78, 3) + L.clusterBL(-10, h + 10, .8, 21) : ''}
  </g>`;
}
function A_rsvp(x, y, w = 380, h = 500) { // oval
  const cx = w / 2, cy = h / 2;
  return `<g transform="translate(${x},${y})">
   <path d="${L.scallopOval(cx, cy, w / 2 - 8, h / 2 - 8, 56, 6)}" fill="${C.cream}" filter="url(#cardShadow)"/>
   <path d="${L.scallopOval(cx, cy, w / 2 - 8, h / 2 - 8, 56, 6)}" fill="${C.cream}" filter="url(#paper)"/>
   <ellipse cx="${cx}" cy="${cy}" rx="${w / 2 - 26}" ry="${h / 2 - 26}" fill="none" stroke="url(#gold)" stroke-width="1.2" filter="url(#foil)"/>
   <ellipse cx="${cx}" cy="${cy}" rx="${w / 2 - 33}" ry="${h / 2 - 33}" fill="none" stroke="url(#gold)" stroke-width=".5"/>
   ${L.crest(cx, 52, .55)}
   ${txt(cx, 138, 'Sudi Kiranya', { f: 'Pinyon', z: 46 })}
   ${txt(cx, 172, 'RSVP', { f: 'Montserrat', z: 14, w: 400, ls: 8, c: C.gold })}
   ${txt(cx, 218, 'Mohon maklumkan kehadiran', { f: 'Cormorant', z: 21, i: 1 })}
   ${txt(cx, 244, 'sebelum 20 November 2026', { f: 'Cormorant', z: 21, i: 1 })}
   ${[292, 334, 376].map(yy => `<line x1="${cx - 120}" x2="${cx + 120}" y1="${yy}" y2="${yy}" stroke="${C.beige}"/>`).join('')}
   ${txt(cx - 120, 286, 'NAMA', { f: 'Montserrat', z: 11, w: 400, ls: 3, a: 'start' })}
   ${txt(cx - 120, 328, 'BILANGAN', { f: 'Montserrat', z: 11, w: 400, ls: 3, a: 'start' })}
   ${txt(cx - 120, 370, 'HADIR  ◦  TIDAK HADIR', { f: 'Montserrat', z: 11, w: 400, ls: 3, a: 'start' })}
   <g filter="url(#emboss)">${L.monogramScript(cx, 412, .28)}</g>
  </g>`;
}

const QR = require('../assets/qr.json');
function A_details(x, y, w = 460, h = 740) { // scalloped rectangle, engraved corners, QR
  const cx = w / 2, row = (yy, k, v, z = 27) => txt(cx, yy, k, { f: 'Montserrat', z: 13, w: 500, ls: 5, c: C.gold }) + txt(cx, yy + 32, v, { f: 'Cormorant', z: z, w: 600 });
  return `<g transform="translate(${x},${y})">
   <path d="${L.scallopRect(0, 0, w, h, 15)}" fill="${C.ivory}" filter="url(#cardShadow)"/>
   <path d="${L.scallopRect(0, 0, w, h, 15)}" fill="${C.cream}" filter="url(#paper)"/>
   <rect x="22" y="22" width="${w - 44}" height="${h - 44}" fill="none" stroke="url(#gold)" stroke-width="1.3" filter="url(#foil)"/>
   <rect x="29" y="29" width="${w - 58}" height="${h - 58}" fill="none" stroke="url(#gold)" stroke-width=".5"/>
   ${L.corner(29, 29, .55, 0)}${L.corner(w - 29, 29, .55, 90)}${L.corner(w - 29, h - 29, .55, 180)}${L.corner(29, h - 29, .55, 270)}
   ${txt(cx, 102, 'Butiran Majlis', { f: 'Pinyon', z: 54 })}
   ${rule(cx, 130, 150)}
   ${row(178, 'TARIKH', 'Sabtu, 5 Disember 2026')}
   ${row(262, 'MASA', '11.00 pagi – 4.00 petang')}
   ${txt(cx, 322, 'Ketibaan pengantin · 12.30 tengah hari', { f: 'Cormorant', z: 20, i: 1 })}
   ${row(370, 'LOKASI', T.venue)}
   <g transform="translate(${cx - 40},430)"><rect x="-6" y="-6" width="92" height="92" fill="${C.cream}" stroke="${C.beige}"/><g transform="scale(${80 / QR.n})"><path d="${QR.d}" fill="${C.brown}"/></g></g>
   ${txt(cx, 544, 'IMBAS LOKASI', { f: 'Montserrat', z: 11, w: 500, ls: 4, c: C.gold })}
   ${row(588, 'KOD PAKAIAN', 'Ivory · Champagne · Beige', 24)}
   ${row(656, 'HUBUNGI', 'Wakil keluarga · 01x-xxx xxxx', 23)}
  </g>`;
}

function A_doa(x, y, w = 480, h = 760) { // tall scalloped oval with doa
  const cx = w / 2, cy = h / 2;
  const lines = ['Ya Allah, berkatilah', 'majlis perkahwinan ini,', 'limpahkanlah barakah dan rahmat', 'kepada kedua mempelai ini.', 'Kurniakanlah mereka zuriat', 'yang soleh dan solehah.', 'Kekalkanlah jodoh mereka', 'di dunia dan di akhirat, dan', 'sempurnakanlah agama mereka', 'dengan berkat ikatan ini.'];
  return `<g transform="translate(${x},${y})">
   <path d="${L.scallopOval(cx, cy, w / 2 - 8, h / 2 - 8, 64, 6)}" fill="${C.cream}" filter="url(#cardShadow)"/>
   <path d="${L.scallopOval(cx, cy, w / 2 - 8, h / 2 - 8, 64, 6)}" fill="${C.cream}" filter="url(#paper)"/>
   <ellipse cx="${cx}" cy="${cy}" rx="${w / 2 - 28}" ry="${h / 2 - 28}" fill="none" stroke="url(#gold)" stroke-width="1.3" filter="url(#foil)"/>
   <ellipse cx="${cx}" cy="${cy}" rx="${w / 2 - 35}" ry="${h / 2 - 35}" fill="none" stroke="url(#gold)" stroke-width=".5"/>
   ${L.crest(cx, 62, .6)}
   ${txt(cx, 150, 'Doa Pengantin', { f: 'Pinyon', z: 50 })}
   ${rule(cx, 174, 130)}
   ${lines.map((l, i) => txt(cx, 218 + i * 31, l, { f: 'Cormorant', z: 23, i: 1, w: 500 })).join('')}
   ${txt(cx, 546, 'Amin, Ya Rabbal &#8216;Alamin.', { f: 'Cormorant', z: 23, w: 700 })}
   <g filter="url(#emboss)">${L.monogramMedallion(cx, 622, .4)}</g>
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
function B_parents(x, y, w = 480, h = 700) { // tall cartouche card with ogee top
  const cx = w / 2;
  const ogee = `M0,${h} L0,110 C0,60 ${w * .25},70 ${w * .35},40 C${w * .42},16 ${w * .46},0 ${cx},0 C${w * .54},0 ${w * .58},16 ${w * .65},40 C${w * .75},70 ${w},60 ${w},110 L${w},${h}Z`;
  return `<g transform="translate(${x},${y})">
   <path d="${ogee}" fill="${C.cream}" filter="url(#cardShadow)"/><path d="${ogee}" fill="${C.cream}" filter="url(#paper)"/>
   <path d="${ogee}" transform="translate(16,16) scale(${(w - 32) / w},${(h - 32) / h})" fill="none" stroke="url(#gold)" stroke-width="1.3" filter="url(#foil)"/>
   ${txt(cx, 102, 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', { f: 'Amiri', z: 26, c: C.gold })}
   ${txt(cx, 142, 'Assalamualaikum W.B.T.', { f: 'Cormorant', z: 22, i: 1, w: 500 })}
   ${txt(cx, 178, 'Dengan penuh kesyukuran, kami', { f: 'Cormorant', z: 22, w: 500 })}
   ${txt(cx, 224, 'HJ ADLI', { f: 'Bodoni', z: 25, ls: 3 })}${txt(cx, 252, '&amp;', { f: 'Cormorant', z: 22, i: 1, c: C.gold })}${txt(cx, 282, 'SITI KAMARIAH', { f: 'Bodoni', z: 25, ls: 3 })}
   ${txt(cx, 328, 'dengan segala hormatnya menjemput', { f: 'Cormorant', z: 21, w: 500 })}
   ${txt(cx, 355, "Dato' · Datin · Tuan · Puan · Encik · Cik", { f: 'Cormorant', z: 20, i: 1, w: 500 })}
   ${txt(cx, 382, 'ke majlis perkahwinan', { f: 'Cormorant', z: 21, w: 500 })}
   ${txt(cx, 408, 'puteri kesayangan kami', { f: 'Cormorant', z: 21, w: 500 })}
   ${txt(cx, 466, T.bride, { f: 'Pinyon', z: 52 })}
   ${txt(cx, 503, 'dengan pasangannya', { f: 'Cormorant', z: 20, i: 1, c: C.gold, w: 500 })}
   ${txt(cx, 554, T.groom, { f: 'Pinyon', z: 52 })}
   ${txt(cx, 594, 'putera kepada', { f: 'Cormorant', z: 20, i: 1, c: C.gold, w: 500 })}
   ${txt(cx, 630, 'ABU HALIM &amp; MASYITAH BAIYAH', { f: 'Bodoni', z: 19, ls: 1.5 })}
  </g>`;
}

module.exports = { A_doa, T, fontFace, txt, rule, A_main, A_rsvp, A_details, A_thanks, envelope, B_main, B_parents };

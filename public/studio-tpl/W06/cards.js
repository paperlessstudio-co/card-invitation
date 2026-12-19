// W06 Wedding Champagne Royale: the stationery cards exactly as built for the catalogue design (branch
// claude/champagne-royale-stationery-dxjwa4, src/cards.js + src/layers.js), with the order's text in place of the
// sample couple's. Needs lib.js (loaded after window.MONO is set) and window.W06 (the text, already escaped).
/* global C, archPath, scallopArch, scallopRect, scallopOval, crest, corner, paperRect, cascadeTR, clusterBL,
   monogramScript, monogramMedallion, waxSeal, ribbon, qrcode */
(() => {
  const T = window.W06;
  // Text sizes: the sample's size, made smaller only when the order's text is longer than the room on the card.
  const ctx = document.createElement('canvas').getContext('2d');
  const FAM = { Pinyon: "'W06 Pinyon'", Cormorant: "'W06 Cormorant'", Montserrat: "'W06 Montserrat'", Bodoni: "'W06 Bodoni'", Amiri: "'W06 Amiri'" };
  const plain = (s) => String(s).replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#8216;/g, '‘');
  function fit(s, opt, max) {
    let z = opt.z || 20;
    const measure = () => {
      ctx.font = `${opt.i ? 'italic ' : ''}${opt.w || 400} ${z}px ${FAM[opt.f || 'Cormorant']}`;
      ctx.letterSpacing = `${opt.ls || 0}px`;
      return ctx.measureText(plain(s)).width;
    };
    while (measure() > max && z > (opt.min || 10)) z -= .5;
    return { ...opt, z };
  }
  const txt = (x, y, s, opt = {}) => `<text x="${x}" y="${y}" text-anchor="${opt.a || 'middle'}" font-family="${opt.f || 'Cormorant'}" font-size="${opt.z || 20}" font-weight="${opt.w || 400}" ${opt.i ? 'font-style="italic"' : ''} letter-spacing="${opt.ls || 0}" fill="${opt.c || C.brown}" ${opt.extra || ''}>${s}</text>`;
  const ftxt = (x, y, s, opt, max) => txt(x, y, s, fit(s, opt, max));
  const rule = (cx, y, w, col = 'url(#goldH)') => `<g filter="url(#foil)"><line x1="${cx - w / 2}" y1="${y}" x2="${cx - 6}" y2="${y}" stroke="${col}" stroke-width="1"/><line x1="${cx + 6}" y1="${y}" x2="${cx + w / 2}" y2="${y}" stroke="${col}" stroke-width="1"/><path d="M${cx},${y - 4} l4,4 l-4,4 l-4,-4z" fill="${col}"/></g>`;
  const BISMILLAH = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ';

  function A_main(x, y, w = 600, h = 900, flowers = true, mode = 'all') {
    const cx = w / 2, ins = 26;
    const names = `${ftxt(cx, 508, T.first, { f: 'Pinyon', z: 66, c: C.brown, min: 30 }, w - 110)}
     ${txt(cx, 560, '&amp;', { f: 'Cormorant', z: 36, i: 1, c: C.gold })}
     ${ftxt(cx, 624, T.second, { f: 'Pinyon', z: 64, c: C.brown, min: 30 }, w - 110)}`;
    if (mode === 'names') return `<g transform="translate(${x},${y})">${names}</g>`;
    const arch = archPath(0, 0, w, h), inner1 = archPath(ins, ins, w - ins * 2, h - ins * 2), inner2 = archPath(ins + 8, ins + 8, w - (ins + 8) * 2, h - (ins + 8) * 2);
    const scal = scallopArch(0, 0, w, h, 64, 7);
    return `<g transform="translate(${x},${y})">
     <path d="${scal}" fill="${C.ivory}" filter="url(#cardShadow)"/>
     <path d="${scal}" fill="${C.cream}" filter="url(#paper)"/>
     <path d="${arch}" fill="none" stroke="${C.beige}" stroke-width="1" filter="url(#emboss)"/>
     <path d="${inner1}" fill="none" stroke="url(#gold)" stroke-width="1.6" filter="url(#foil)"/>
     <path d="${inner2}" fill="none" stroke="url(#gold)" stroke-width=".6" filter="url(#foil)"/>
     ${crest(cx, ins + 2, 1)}
     ${corner(ins + 4, h - ins - 4, .9, -90)}${corner(w - ins - 4, h - ins - 4, .9, 180)}
     ${txt(cx, 232, BISMILLAH, { f: 'Amiri', z: 31, c: C.gold })}
     ${ftxt(cx, 276, T.heading, { f: 'Montserrat', z: 17, w: 400, ls: 6, c: C.brown }, w - 120)}
     <g filter="url(#emboss)">${monogramScript(cx, 362, .72)}</g>
     ${mode === 'base' ? '' : names}
     ${rule(cx, 666, 220)}
     ${ftxt(cx, 710, `${T.day.toUpperCase()}  ·  ${T.date.toUpperCase()}`, { f: 'Montserrat', z: 18, w: 400, ls: 3 }, w - 120)}
     ${ftxt(cx, 752, T.venue, { f: 'Cormorant', z: 28, i: 1, w: 500 }, w - 140)}
     ${flowers ? cascadeTR(w + 40, -60, .78, 3) + clusterBL(-10, h + 10, .8, 21) : ''}
    </g>`;
  }

  function A_rsvp(x, y, w = 380, h = 500) { // oval
    const cx = w / 2, cy = h / 2;
    const ask = T.rsvpBy
      ? txt(cx, 218, 'Mohon maklumkan kehadiran', { f: 'Cormorant', z: 21, i: 1 }) + ftxt(cx, 244, `sebelum ${T.rsvpBy}`, { f: 'Cormorant', z: 21, i: 1 }, w - 90)
      : txt(cx, 231, 'Mohon maklumkan kehadiran', { f: 'Cormorant', z: 21, i: 1 });
    return `<g transform="translate(${x},${y})">
     <path d="${scallopOval(cx, cy, w / 2 - 8, h / 2 - 8, 56, 6)}" fill="${C.cream}" filter="url(#cardShadow)"/>
     <path d="${scallopOval(cx, cy, w / 2 - 8, h / 2 - 8, 56, 6)}" fill="${C.cream}" filter="url(#paper)"/>
     <ellipse cx="${cx}" cy="${cy}" rx="${w / 2 - 26}" ry="${h / 2 - 26}" fill="none" stroke="url(#gold)" stroke-width="1.2" filter="url(#foil)"/>
     <ellipse cx="${cx}" cy="${cy}" rx="${w / 2 - 33}" ry="${h / 2 - 33}" fill="none" stroke="url(#gold)" stroke-width=".5"/>
     ${crest(cx, 52, .55)}
     ${txt(cx, 138, 'Sudi Kiranya', { f: 'Pinyon', z: 46 })}
     ${txt(cx, 172, 'RSVP', { f: 'Montserrat', z: 14, w: 400, ls: 8, c: C.gold })}
     ${ask}
     ${[292, 334, 376].map((yy) => `<line x1="${cx - 120}" x2="${cx + 120}" y1="${yy}" y2="${yy}" stroke="${C.beige}"/>`).join('')}
     ${txt(cx - 120, 286, 'NAMA', { f: 'Montserrat', z: 11, w: 400, ls: 3, a: 'start' })}
     ${txt(cx - 120, 328, 'BILANGAN', { f: 'Montserrat', z: 11, w: 400, ls: 3, a: 'start' })}
     ${txt(cx - 120, 370, 'HADIR  ◦  TIDAK HADIR', { f: 'Montserrat', z: 11, w: 400, ls: 3, a: 'start' })}
     <g filter="url(#emboss)">${monogramScript(cx, 412, .28)}</g>
    </g>`;
  }

  /** QR code of the map link as one SVG path in an n×n grid, like the sample's assets/qr.json. */
  function qrPath(url) {
    const q = qrcode(0, 'M'); q.addData(url); q.make();
    const n = q.getModuleCount(); let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c},${r}h1v1h-1z`;
    return { n, d };
  }

  function A_details(x, y, w = 460, h = 740) { // scalloped rectangle, engraved corners, QR
    const cx = w / 2;
    const row = (yy, k, v, z = 27) => txt(cx, yy, k, { f: 'Montserrat', z: 13, w: 500, ls: 5, c: C.gold }) + ftxt(cx, yy + 32, v, { f: 'Cormorant', z, w: 600 }, w - 90);
    // The sample's rows and their heights (sample positions: 178, 262, 322, 370, QR 430, 588, 656). Rows the order
    // doesn't have are left out and the rest stay centred between the first and last row positions.
    const blocks = [];
    blocks.push({ h: 84, draw: (yy) => row(yy, 'TARIKH', T.longDate) });
    if (T.time) blocks.push({ h: T.time2 ? 108 : 84, draw: (yy) => row(yy, 'MASA', T.time) + (T.time2 ? ftxt(cx, yy + 60, T.time2, { f: 'Cormorant', z: 20, i: 1 }, w - 90) : '') });
    blocks.push({ h: T.map ? 60 : 84, draw: (yy) => row(yy, 'LOKASI', T.venue) });
    if (T.map) {
      const Q = qrPath(T.mapRaw);
      blocks.push({ h: 158, draw: (yy) => `<g transform="translate(${cx - 40},${yy})"><rect x="-6" y="-6" width="92" height="92" fill="${C.cream}" stroke="${C.beige}"/><g transform="scale(${80 / Q.n})"><path d="${Q.d}" fill="${C.brown}"/></g></g>`
        + txt(cx, yy + 114, 'IMBAS LOKASI', { f: 'Montserrat', z: 11, w: 500, ls: 4, c: C.gold }) });
    }
    if (T.dress) blocks.push({ h: 68, draw: (yy) => row(yy, 'KOD PAKAIAN', T.dress, 24) });
    if (T.contacts.length) blocks.push({ h: 0, draw: (yy) => txt(cx, yy, 'HUBUNGI', { f: 'Montserrat', z: 13, w: 500, ls: 5, c: C.gold })
      + T.contacts.map((c, i) => ftxt(cx, yy + 32 + i * 28, c, { f: 'Cormorant', z: T.contacts.length > 1 ? 21 : 23, w: 600 }, w - 90)).join('') });
    const span = blocks.slice(0, -1).reduce((s, b) => s + b.h, 0);
    const room = 656 - 178 + (T.contacts.length > 1 ? -28 : 0);
    // Everything given and two contacts: the rows close up a little so the last line stays inside the frame.
    const k = span > room ? room / span : 1;
    let yy = 178 + Math.max(0, (room - span) / 2);
    const rows = blocks.map((b) => { const out = b.draw(yy); yy += b.h * k; return out; }).join('');
    return `<g transform="translate(${x},${y})">
     <path d="${scallopRect(0, 0, w, h, 15)}" fill="${C.ivory}" filter="url(#cardShadow)"/>
     <path d="${scallopRect(0, 0, w, h, 15)}" fill="${C.cream}" filter="url(#paper)"/>
     <rect x="22" y="22" width="${w - 44}" height="${h - 44}" fill="none" stroke="url(#gold)" stroke-width="1.3" filter="url(#foil)"/>
     <rect x="29" y="29" width="${w - 58}" height="${h - 58}" fill="none" stroke="url(#gold)" stroke-width=".5"/>
     ${corner(29, 29, .55, 0)}${corner(w - 29, 29, .55, 90)}${corner(w - 29, h - 29, .55, 180)}${corner(29, h - 29, .55, 270)}
     ${txt(cx, 102, 'Butiran Majlis', { f: 'Pinyon', z: 54 })}
     ${rule(cx, 130, 150)}
     ${rows}
    </g>`;
  }

  function A_doa(x, y, w = 480, h = 760) { // tall scalloped oval with doa
    const cx = w / 2, cy = h / 2;
    const lines = ['Ya Allah, berkatilah', 'majlis perkahwinan ini,', 'limpahkanlah barakah dan rahmat', 'kepada kedua mempelai ini.', 'Kurniakanlah mereka zuriat', 'yang soleh dan solehah.', 'Kekalkanlah jodoh mereka', 'di dunia dan di akhirat, dan', 'sempurnakanlah agama mereka', 'dengan berkat ikatan ini.'];
    return `<g transform="translate(${x},${y})">
     <path d="${scallopOval(cx, cy, w / 2 - 8, h / 2 - 8, 64, 6)}" fill="${C.cream}" filter="url(#cardShadow)"/>
     <path d="${scallopOval(cx, cy, w / 2 - 8, h / 2 - 8, 64, 6)}" fill="${C.cream}" filter="url(#paper)"/>
     <ellipse cx="${cx}" cy="${cy}" rx="${w / 2 - 28}" ry="${h / 2 - 28}" fill="none" stroke="url(#gold)" stroke-width="1.3" filter="url(#foil)"/>
     <ellipse cx="${cx}" cy="${cy}" rx="${w / 2 - 35}" ry="${h / 2 - 35}" fill="none" stroke="url(#gold)" stroke-width=".5"/>
     ${crest(cx, 62, .6)}
     ${txt(cx, 150, 'Doa Pengantin', { f: 'Pinyon', z: 50 })}
     ${rule(cx, 174, 130)}
     ${lines.map((l, i) => txt(cx, 218 + i * 31, l, { f: 'Cormorant', z: 23, i: 1, w: 500 })).join('')}
     ${txt(cx, 546, 'Amin, Ya Rabbal &#8216;Alamin.', { f: 'Cormorant', z: 23, w: 700 })}
     <g filter="url(#emboss)">${monogramMedallion(cx, 622, .4)}</g>
    </g>`;
  }

  function A_thanks(x, y, w = 380, h = 270) {
    return `<g transform="translate(${x},${y})">
     ${paperRect(0, 0, w, h, C.champagne)}${paperRect(0, 0, w, h, C.champagne)}${'' /* the sample also passed filter="url(#cardShadow)" here; as HTML the first filter won, so it never showed */}
     <rect x="14" y="14" width="${w - 28}" height="${h - 28}" fill="none" stroke="${C.cream}" stroke-width="1" filter="url(#emboss)"/>
     ${txt(w / 2, h / 2 + 4, 'Terima Kasih', { f: 'Pinyon', z: 58, c: C.brown, extra: 'filter="url(#emboss)"' })}
     ${txt(w / 2, h / 2 + 46, 'ATAS DOA &amp; KEHADIRAN', { f: 'Montserrat', z: 10, w: 300, ls: 5 })}
     ${crest(w / 2, 44, .45, C.cream)}
    </g>`;
  }
  function envelope(x, y, w = 560, h = 380, open = false, liner = true) {
    const flap = open ? `M0,0 L${w / 2},${-h * .55} L${w},0Z` : `M0,0 C${w * .2},${h * .05} ${w * .38},${h * .5} ${w / 2},${h * .56} C${w * .62},${h * .5} ${w * .8},${h * .05} ${w},0Z`;
    return `<g transform="translate(${x},${y})" filter="url(#cardShadow)">
     ${paperRect(0, 0, w, h, '#EFE5D3')}
     <path d="M0,${h} L${w * .5},${h * .48} L${w},${h}Z" fill="#E9DDC8" filter="url(#paper)" opacity=".9"/>
     <path d="M0,0 L${w * .5},${h * .52} L0,${h}Z" fill="#F1E8D8" filter="url(#paper)" opacity=".7"/>
     <path d="M${w},0 L${w * .5},${h * .52} L${w},${h}Z" fill="#ECE1CF" filter="url(#paper)" opacity=".7"/>
     <path d="${flap}" fill="#F3EBDD" filter="url(#paper)" stroke="#D8C9B5" stroke-width=".8"/>
     ${liner ? `<path d="${flap}" transform="translate(${w * .06},4) scale(.88,.86)" fill="none" stroke="url(#gold)" stroke-width=".8" stroke-dasharray="2 3"/>` : ''}
    </g>`;
  }

  function B_parents(x, y, w = 480, h = 700) { // tall cartouche card with ogee top
    const cx = w / 2;
    const ogee = `M0,${h} L0,110 C0,60 ${w * .25},70 ${w * .35},40 C${w * .42},16 ${w * .46},0 ${cx},0 C${w * .54},0 ${w * .58},16 ${w * .65},40 C${w * .75},70 ${w},60 ${w},110 L${w},${h}Z`;
    const H = (s, yy) => ftxt(cx, yy, s, { f: 'Bodoni', z: 25, ls: 3, min: 14 }, w - 80);
    const hosts = T.hosts[1]
      ? H(T.hosts[0], 224) + txt(cx, 252, '&amp;', { f: 'Cormorant', z: 22, i: 1, c: C.gold }) + H(T.hosts[1], 282)
      : H(T.hosts[0], 252);
    const other = T.parents2 ? txt(cx, 594, `${T.otherChild} kepada`, { f: 'Cormorant', z: 20, i: 1, c: C.gold, w: 500 })
      + ftxt(cx, 630, T.parents2, { f: 'Bodoni', z: 19, ls: 1.5, min: 11 }, w - 60) : '';
    const dy = T.parents2 ? 0 : 30; // without the other family, the couple sits a little lower, as centred
    return `<g transform="translate(${x},${y})">
     <path d="${ogee}" fill="${C.cream}" filter="url(#cardShadow)"/><path d="${ogee}" fill="${C.cream}" filter="url(#paper)"/>
     <path d="${ogee}" transform="translate(16,16) scale(${(w - 32) / w},${(h - 32) / h})" fill="none" stroke="url(#gold)" stroke-width="1.3" filter="url(#foil)"/>
     ${txt(cx, 102, BISMILLAH, { f: 'Amiri', z: 26, c: C.gold })}
     ${txt(cx, 142, 'Assalamualaikum W.B.T.', { f: 'Cormorant', z: 22, i: 1, w: 500 })}
     ${txt(cx, 178, 'Dengan penuh kesyukuran, kami', { f: 'Cormorant', z: 22, w: 500 })}
     ${hosts}
     ${txt(cx, 328, 'dengan segala hormatnya menjemput', { f: 'Cormorant', z: 21, w: 500 })}
     ${txt(cx, 355, "Dato' · Datin · Tuan · Puan · Encik · Cik", { f: 'Cormorant', z: 20, i: 1, w: 500 })}
     ${ftxt(cx, 382, `ke ${T.event}`, { f: 'Cormorant', z: 21, w: 500 }, w - 80)}
     ${ftxt(cx, 408, `${T.child} kesayangan kami`, { f: 'Cormorant', z: 21, w: 500 }, w - 80)}
     <g transform="translate(0,${dy})">
     ${ftxt(cx, 466, T.first, { f: 'Pinyon', z: 52, min: 26 }, w - 70)}
     ${txt(cx, 503, 'dengan pasangannya', { f: 'Cormorant', z: 20, i: 1, c: C.gold, w: 500 })}
     ${ftxt(cx, 554, T.second, { f: 'Pinyon', z: 52, min: 26 }, w - 70)}
     ${other}
     </g>
    </g>`;
  }

  // The animated layers (src/layers.js): [name, w, h, svg], each drawn with a 70 px margin for shadows, baked at 2×.
  const M = 70;
  window.W06_LAYERS = () => [
    ['main_base', 560, 860, A_main(M, M, 560, 860, false, 'base')],
    ['main_names', 560, 860, A_main(M, M, 560, 860, false, 'names')],
    ['parents', 480, 700, B_parents(M, M)],
    ['details', 460, 740, A_details(M, M)],
    ['doa', 480, 760, A_doa(M, M)],
    ['rsvp', 380, 500, A_rsvp(M, M)],
    ['thanks', 380, 270, A_thanks(M, M)],
    ['envelope', 560, 380, envelope(M, M, 560, 380)],
    ['seal', 140, 140, waxSeal(M + 70, M + 70, 62)],
    ['ribbon', 1300, 200, ribbon(M, M + 80, M + 1300, M + 60, 40)],
    ['intro_arch', 600, 1000, `<path d="${archPath(M, M, 600, 1000)}" fill="none" stroke="#fff" stroke-width="6" opacity=".9" transform="translate(-2,-2)"/><path d="${archPath(M, M, 600, 1000)}" fill="none" stroke="#B8A486" stroke-width="5" opacity=".55" transform="translate(2,3)"/>
       <path d="${archPath(M + 30, M + 30, 540, 940)}" fill="none" stroke="url(#gold)" stroke-width="2.4" filter="url(#foil)"/><path d="${archPath(M + 40, M + 40, 520, 920)}" fill="none" stroke="url(#gold)" stroke-width="1" filter="url(#foil)"/>
       ${crest(M + 300, M + 32, 1.5)}${corner(M + 40, M + 960, 1.1, -90)}${corner(M + 560, M + 960, 1.1, 180)}`],
    ['intro_mono', 400, 330, `<g filter="url(#emboss)">${monogramMedallion(M + 200, M + 175, 1.45)}</g>`],
    ['intro_date', 600, 120, ftxt(M + 300, M + 50, `${T.day.toUpperCase()}  ·  ${T.dateNum}`, { f: 'Montserrat', z: 27, w: 400, ls: 6 }, 600) + rule(M + 300, M + 95, 260)],
    ['end_names', 900, 300, ftxt(M + 450, M + 110, T.short[0], { f: 'Pinyon', z: 110, min: 50 }, 880) + txt(M + 450, M + 170, '&amp;', { f: 'Cormorant', z: 40, i: 1, c: C.gold }) + ftxt(M + 450, M + 270, T.short[1], { f: 'Pinyon', z: 110, min: 50 }, 880)],
  ];
})();

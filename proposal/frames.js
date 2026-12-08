// Frame compositions. Placeholders in [brackets] stand in for event details not yet supplied.
const PH = '#9C8C74'; // placeholder ink

function cengkih(x, y, s, fill) { // four-petal "bunga cengkih" motif, common in Malay ornament
  let p = '';
  for (let i = 0; i < 4; i++) {
    const a = i * 90;
    p += `<path d="M0 0 C${s * .35} ${-s * .35} ${s * .25} ${-s * .9} 0 ${-s} C${-s * .25} ${-s * .9} ${-s * .35} ${-s * .35} 0 0Z" transform="rotate(${a})"/>`;
  }
  return `<g transform="translate(${x} ${y}) rotate(45)" fill="${fill}">${p}<circle r="${s * .14}"/></g>`;
}

// ---------- SERAMBI: arch tunnel ----------
function tunnel(id, opts = {}) {
  const by = H + 2;
  const inner = opts.inner || '';
  const glow = opts.glow ?? 1;
  let s = `<rect width="${W}" height="${H}" fill="${PAL.ivory}"/>`;
  s += `<ellipse cx="${W / 2}" cy="${H * .48}" rx="260" ry="420" fill="url(#${id}-glow)" opacity="${glow}"/>`;
  s += opts.back || '';
  // back to front
  s += archLayer({ id, w: 352, h: 700, fill: PAL.linen, foil: true });
  s += cengkih(W / 2, by - 700 - 16, 7, `url(#${id}-gold)`);
  s += opts.mid || '';
  s += archLayer({ id, w: 384, h: 736, fill: PAL.cocoa });
  s += archLayer({ id, w: 414, h: 768, fill: PAL.sage, perf: { off: -12, color: PAL.cocoa, size: 2.6, gap: 9 } });
  s += opts.front || '';
  s += archLayer({ id, w: 468, h: 828, fill: PAL.ivory, perf: { off: -14, color: PAL.sageDeep, size: 3.2, gap: 11, diamonds: true } });
  s += inner ? '' : '';
  s += grain(id, .5);
  s += `<rect width="${W}" height="${H}" fill="url(#${id}-vignette)"/>`;
  return s;
}

function sprigsBase(id, seed = 1) {
  return sprig(seed, 120, 975, 200, -1.25, { id, shadow: true, scale: 1.05 }) +
         sprig(seed + 7, 110, 990, 150, -1.0, { id, shadow: true, scale: .9 }) +
         sprig(seed + 3, 430, 980, 210, -1.92, { id, shadow: true, scale: 1.05 }) +
         sprig(seed + 9, 445, 990, 140, -2.2, { id, shadow: true, scale: .9 });
}

// F1 — closed envelope with arch flap & seal
function fEnvelope(id = 'f1') {
  let s = `<rect width="${W}" height="${H}" fill="${PAL.linen}"/>`;
  // envelope body side folds (subtle)
  s += `<path d="M0 960 L270 600 L540 960Z" fill="#EDE4D4" filter="url(#${id}-shadowS)"/>`;
  s += `<path d="M0 0 L0 960 L230 640Z" fill="#E9DFCD" opacity=".9"/><path d="M540 0 L540 960 L310 640Z" fill="#E4D9C5" opacity=".9"/>`;
  s += sprig(5, 60, 940, 330, -1.05, { id, shadow: true, scale: 1.15 });
  s += sprig(8, 500, 960, 300, -2.05, { id, shadow: true, scale: 1.1 });
  // flap = inverted pointed arch
  const flap = `M-10 -10 L550 -10 L550 330 C550 470 300 520 270 620 C240 520 -10 470 -10 330 Z`;
  s += `<path d="${flap}" fill="${PAL.ivory}" filter="url(#${id}-shadow)"/>`;
  let lat = '';
  for (let yy = 30; yy < 600; yy += 46) for (let xx = ((yy / 46) % 2) * 23; xx < 560; xx += 46) lat += cengkih(xx, yy, 6.5, '#E4D9C4');
  s += `<clipPath id="${id}-fc"><path d="${flap}"/></clipPath><g clip-path="url(#${id}-fc)" filter="url(#${id}-deboss)">${lat}</g>`;
  s += `<path d="${archOpenPath(270, 300, 150, 200)}" fill="none" stroke="url(#${id}-gold)" stroke-width="1.1" opacity=".9"/>`;
  s += t(270, 255, 'A &amp; B', { size: 26, italic: true, weight: 300, fill: PAL.cocoa, opacity: .85 });
  s += t(270, 290, 'UNDANGAN', { font: 'Jost', size: 9, ls: 5, fill: PAL.cocoa, opacity: .7 });
  s += `<path d="M18 330 C18 455 290 505 270 590" fill="none" stroke="${PAL.sageDeep}" stroke-width="3" stroke-linecap="round" stroke-dasharray="0 10" opacity=".8"/>`;
  s += `<path d="M522 330 C522 455 250 505 270 590" fill="none" stroke="${PAL.sageDeep}" stroke-width="3" stroke-linecap="round" stroke-dasharray="0 10" opacity=".8"/>`;
  s += `<path d="M-10 330 C-10 470 240 520 270 620 C300 520 550 470 550 330" fill="none" stroke="url(#${id}-gold)" stroke-width="1.4"/>`;
  s += sprig(21, 200, 690, 190, -2.6, { id, shadow: true, scale: 1 });
  s += sprig(23, 340, 700, 200, -.45, { id, shadow: true, scale: 1 });
  s += seal({ id, cx: 270, cy: 612, r: 64, mono: 'A&B', seed: 4 });
  s += t(270, 850, '[ Ketik untuk buka ]', { font: "'Cormorant Garamond'", italic: true, size: 15, fill: PH });
  s += grain(id, .55) + `<rect width="${W}" height="${H}" fill="url(#${id}-vignette)"/>`;
  return svgWrap(s, id);
}

// F2 — pull back: flap opens, card rises
function fOpen(id = 'f2') {
  let s = `<rect width="${W}" height="${H}" fill="#DDD2BF"/>`;
  s += `<ellipse cx="270" cy="540" rx="320" ry="360" fill="url(#${id}-glow)" opacity=".7"/>`;
  const ex = 70, ey = 420, ew = 400, eh = 460;
  // envelope back + lining (olive with cengkih pattern)
  s += `<rect x="${ex}" y="${ey}" width="${ew}" height="${eh}" fill="${PAL.olive}" filter="url(#${id}-shadow)"/>`;
  let pat = '';
  for (let yy = ey + 20; yy < ey + eh; yy += 34) for (let xx = ex + 20 + ((yy / 34) % 2) * 17; xx < ex + ew; xx += 34) pat += cengkih(xx, yy, 5, '#7C8261');
  s += `<g opacity=".8">${pat}</g>`;
  // open flap (pointing up) with lining
  const fl = `M${ex} ${ey} C${ex} ${ey - 120} ${ex + 175} ${ey - 150} 270 ${ey - 240} C${ex + 225} ${ey - 150} ${ex + ew} ${ey - 120} ${ex + ew} ${ey} Z`;
  s += `<path d="${fl}" fill="${PAL.olive}" filter="url(#${id}-shadowS)"/>`;
  let pat2 = '';
  for (let yy = ey - 220; yy < ey; yy += 34) for (let xx = ex + 10 + ((yy / 34) % 2) * 17; xx < ex + ew; xx += 34) pat2 += cengkih(xx, yy, 5, '#7C8261');
  s += `<clipPath id="${id}-flc"><path d="${fl}"/></clipPath><g clip-path="url(#${id}-flc)" opacity=".8">${pat2}</g>`;
  s += `<path d="${fl}" fill="none" stroke="url(#${id}-gold)" stroke-width="1.2"/>`;
  // card rising (miniature tunnel)
  const cw = 300, ch = cw * H / W, cx = 270 - cw / 2, cy = 250;
  s += `<g filter="url(#${id}-shadow)"><svg x="${cx}" y="${cy}" width="${cw}" height="${ch}" viewBox="0 0 ${W} ${H}">${tunnel(id, { mid: t(270, 478, '&amp;', { italic: true, size: 70, fill: `url(#${id}-gold)` }) })}</svg></g>`;
  // pocket front
  s += `<path d="M${ex} ${ey + 150} L270 ${ey + 300} L${ex + ew} ${ey + 150} L${ex + ew} ${ey + eh} L${ex} ${ey + eh} Z" fill="${PAL.ivory}" filter="url(#${id}-shadow)"/>`;
  s += `<path d="M${ex + 14} ${ey + 165} L270 ${ey + 288} L${ex + ew - 14} ${ey + 165}" fill="none" stroke="${PAL.sageDeep}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0 10" opacity=".75"/>`;
  s += sprig(31, ex + 20, ey + eh + 20, 230, -1.1, { id, shadow: true });
  s += sprig(33, ex + ew - 10, ey + eh + 30, 210, -2.0, { id, shadow: true });
  // the broken seal halves
  s += `<g transform="translate(-8 -4) rotate(-8 270 ${ey - 230})">${seal({ id, cx: 262, cy: ey - 232, r: 40, mono: 'A&B', seed: 4, wreath: false })}</g>`;
  // light flecks
  const R = rng(9);
  for (let i = 0; i < 26; i++) s += `<circle cx="${130 + R() * 280}" cy="${150 + R() * 300}" r="${.6 + R() * 1.6}" fill="#FFF6DA" opacity="${.4 + R() * .5}"/>`;
  s += grain(id, .5) + `<rect width="${W}" height="${H}" fill="url(#${id}-vignette)"/>`;
  return svgWrap(s, id);
}

// F3 — through the arches: Bismillah
function fBismillah(id = 'f3') {
  const mid = t(270, 430, BISMILLAH, { font: 'Amiri', size: 34, fill: `url(#${id}-gold)`, dir: 'rtl' }) +
    `<g opacity=".9">${rule(190, 350, 478, id)}</g>` + diamond(270, 478, 3, PAL.gold3) +
    t(270, 520, '[ Ayat / doa pembuka — jika ada ]', { italic: true, size: 15, fill: PH });
  return svgWrap(tunnel(id, { mid, front: sprigsBase(id, 40) }), id);
}

// F4 — the couple
function fCouple(id = 'f4') {
  const mid =
    t(270, 300, '[ JENIS MAJLIS ]', { font: 'Jost', size: 10.5, ls: 5, fill: PH }) +
    t(270, 395, 'Nama Pengantin', { size: 46, weight: 300, italic: true, fill: PAL.cocoaDeep }) +
    t(270, 478, '&amp;', { italic: true, weight: 300, size: 54, fill: `url(#${id}-gold)` }) +
    t(270, 545, 'Nama Pengantin', { size: 46, weight: 300, italic: true, fill: PAL.cocoaDeep }) +
    rule(200, 340, 600, id) + diamond(270, 600, 3, PAL.gold3);
  return svgWrap(tunnel(id, { mid, front: sprigsBase(id, 60) }), id);
}

// F5 — details
function fDetails(id = 'f5') {
  const c = PAL.cocoaDeep;
  const mid =
    t(270, 255, 'dengan penuh kesyukuran', { italic: true, size: 16, fill: PH }) +
    t(270, 330, '[ HARI ]', { font: 'Jost', size: 13, ls: 7, fill: c }) +
    `<line x1="205" y1="365" x2="205" y2="425" stroke="url(#${id}-gold)"/><line x1="335" y1="365" x2="335" y2="425" stroke="url(#${id}-gold)"/>` +
    t(160, 402, '[BULAN]', { font: 'Jost', size: 11, ls: 3, fill: c }) +
    t(270, 418, '00', { size: 74, weight: 300, fill: c }) +
    t(380, 402, '[TAHUN]', { font: 'Jost', size: 11, ls: 3, fill: c }) +
    rule(195, 345, 470, id) +
    t(270, 505, '[ Masa ]', { italic: true, size: 20, fill: c }) +
    rule(195, 345, 540, id) +
    t(270, 590, '[ Nama Tempat ]', { size: 25, fill: c }) +
    t(270, 620, '[ ALAMAT ]', { font: 'Jost', size: 10, ls: 3, fill: PH });
  return svgWrap(tunnel(id, { mid, front: sprigsBase(id, 80) }), id);
}

// F6 — closing
function fClosing(id = 'f6') {
  const mid =
    seal({ id, cx: 270, cy: 410, r: 58, mono: 'A&B', seed: 4 }) +
    t(270, 540, '[ Ucapan penutup ]', { italic: true, size: 22, fill: PAL.cocoaDeep }) +
    rule(210, 330, 575, id) +
    t(270, 610, '[ DOA / HASHTAG — jika ada ]', { font: 'Jost', size: 9.5, ls: 3, fill: PH });
  const back = '';
  return svgWrap(tunnel(id, { mid, back, front: sprigsBase(id, 100) }), id);
}

// ---------- ALT A: EBRU (marbled ink) ----------
function fEbru(id = 'ea') {
  const cols = ['#5A3A2C', '#EDE3CF', '#F2EBDC', '#7B8257', '#E5D6B5', '#F4EEE2', '#7A4E3A', '#EFE6D5', '#D8C08C', '#F2EBDC', '#5E6546', '#EADFC8', '#E9DEC8', '#9A6A4F', '#F0E8D8', '#F5EFE3'];
  let bands = '';
  for (let i = -40; i < 120; i++) bands += `<rect x="-600" y="${i * 13}" width="1800" height="14" fill="${cols[(i + 480) % cols.length]}"/>`;
  let veins = '';
  for (let i = -40; i < 120; i += 3) veins += `<line x1="-600" x2="1200" y1="${i * 13}" y2="${i * 13}" stroke="#EAD69F" stroke-width=".9" opacity=".85"/>`;
  let s = `<filter id="${id}-marb" x="-20%" y="-20%" width="140%" height="140%">
     <feTurbulence type="fractalNoise" baseFrequency=".0022 .0035" numOctaves="2" seed="21" result="n"/>
     <feDisplacementMap in="SourceGraphic" in2="n" scale="520" xChannelSelector="R" yChannelSelector="G" result="d1"/>
     <feTurbulence type="fractalNoise" baseFrequency=".008" numOctaves="2" seed="5" result="n2"/>
     <feDisplacementMap in="d1" in2="n2" scale="90" xChannelSelector="G" yChannelSelector="R" result="d2"/>
     <feGaussianBlur in="d2" stdDeviation=".5"/></filter>`;
  s += `<g filter="url(#${id}-marb)"><g transform="rotate(-32 270 480)">${bands}${veins}</g></g>`;
  // card
  s += `<rect x="95" y="215" width="350" height="530" fill="${PAL.ivory}" filter="url(#${id}-shadow)"/>`;
  s += `<rect x="109" y="229" width="322" height="502" fill="none" stroke="url(#${id}-gold)" stroke-width="1"/>`;
  s += t(270, 300, BISMILLAH, { font: 'Amiri', size: 20, fill: `url(#${id}-gold)`, dir: 'rtl' });
  s += t(270, 405, 'Nama', { font: "'Bodoni Moda'", size: 46, italic: true, fill: '#3E2A21' });
  s += t(270, 462, '&amp;', { italic: true, size: 40, fill: `url(#${id}-gold)` });
  s += t(270, 515, 'Nama', { font: "'Bodoni Moda'", size: 46, italic: true, fill: '#3E2A21' });
  s += rule(200, 340, 565, id);
  s += t(270, 600, '[ HARI · TARIKH ]', { font: 'Jost', size: 10, ls: 4, fill: PH });
  s += t(270, 625, '[ LOKASI ]', { font: 'Jost', size: 10, ls: 4, fill: PH });
  s += seal({ id, cx: 270, cy: 215, r: 42, mono: 'A&B', seed: 2, wreath: false });
  s += grain(id, .45);
  return svgWrap(s, id);
}

// ---------- ALT B: MUTIARA (pearl relief) ----------
function fMutiara(id = 'mb') {
  let s = `<linearGradient id="${id}-pearl" x1="0" y1="0" x2="1" y2="1">
     <stop offset="0" stop-color="#F6F3EC"/><stop offset=".3" stop-color="#EEF0EA"/><stop offset=".55" stop-color="#F7EFEC"/>
     <stop offset=".8" stop-color="#EDF1EE"/><stop offset="1" stop-color="#F4F1EA"/></linearGradient>
     <linearGradient id="${id}-pleatA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E9E6DE"/></linearGradient>`;
  s += `<rect width="${W}" height="${H}" fill="url(#${id}-pearl)"/>`;
  // pleated fans (kipas) in relief
  const fan = (cx, cy, r, a0, a1, n) => {
    let g = '';
    for (let i = 0; i < n; i++) {
      const aa = a0 + (a1 - a0) * i / n, ab = a0 + (a1 - a0) * (i + 1) / n;
      const p = `M${cx} ${cy} L${cx + Math.cos(aa) * r} ${cy + Math.sin(aa) * r} A${r} ${r} 0 0 1 ${cx + Math.cos(ab) * r} ${cy + Math.sin(ab) * r} Z`;
      g += `<path d="${p}" fill="${i % 2 ? '#FAF8F3' : '#F0EDE6'}" stroke="#E6E2D9" stroke-width=".4"/>`;
    }
    return `<g filter="url(#${id}-shadow)">${g}</g>`;
  };
  s += fan(40, 40, 300, 0, Math.PI / 2, 22) + fan(520, 70, 260, Math.PI / 2, Math.PI, 20) +
       fan(30, 930, 280, -Math.PI / 2, 0, 20) + fan(520, 920, 320, Math.PI, Math.PI * 1.5, 24);
  s += sprig(3, 70, 380, 200, -.7, { id, scale: 1, stem: '#9AA38A', shadow: true });
  s += sprig(6, 470, 640, 190, 2.4, { id, scale: 1, stem: '#9AA38A', shadow: true });
  s += seal({ id, cx: 270, cy: 430, r: 66, tone: 'sage', mono: 'A&B', seed: 9 });
  s += t(270, 590, 'Nama &amp; Nama', { font: "'Cormorant Garamond'", size: 34, weight: 300, italic: true, fill: '#5E6650' });
  s += t(270, 625, '[ HARI · TARIKH · LOKASI ]', { font: 'Jost', size: 9.5, ls: 4, fill: '#8F9880' });
  s += grain(id, .25);
  return svgWrap(s, id);
}

// ---------- STATIC (4:5) ----------
const SW = 540, SH = 675;
function fStatic(id = 'st') {
  let s = `<rect width="${SW}" height="${SH}" fill="#F5F0E6"/>`;
  s += `<rect width="${SW}" height="${SH}" filter="url(#${id}-grain)" opacity=".45" style="mix-blend-mode:multiply"/>`;
  // blind-debossed double arch
  const cx = 270, by = 612, w = 318, h = 532;
  s += `<path d="${archOpenPath(cx, by, w, h)}" fill="none" stroke="#FFFFFF" stroke-width="1.6" transform="translate(0 1.2)" opacity=".9"/>`;
  s += `<path d="${archOpenPath(cx, by, w, h)}" fill="none" stroke="#C9BB9C" stroke-width="1.1"/>`;
  s += `<path d="${archOpenPath(cx, by, w - 16, h - 12)}" fill="none" stroke="#D8CCB2" stroke-width=".6" opacity=".9"/>`;
  s += `<line x1="${cx - w / 2 - 30}" y1="${by}" x2="${cx + w / 2 + 30}" y2="${by}" stroke="#C9BB9C" stroke-width=".8"/>`;
  s += cengkih(cx, by - h - 14, 5.5, `url(#${id}-gold)`);
  s += t(cx, 178, BISMILLAH, { font: 'Amiri', size: 21, fill: `url(#${id}-gold)`, dir: 'rtl' });
  // initials
  s += t(226, 362, 'A', { size: 124, weight: 300, fill: '#3E2A21' });
  s += t(cx, 404, '&amp;', { italic: true, weight: 300, size: 50, fill: `url(#${id}-gold)` });
  s += t(314, 470, 'B', { size: 124, weight: 300, fill: '#3E2A21' });
  s += `<line x1="252" y1="514" x2="288" y2="514" stroke="url(#${id}-goldH)" stroke-width="1"/>`;
  s += t(cx, 542, '[ HARI ] · [ TARIKH ]', { font: 'Jost', size: 10.5, ls: 4.2, fill: '#5A3D30' });
  s += t(cx, 567, '[ Nama Lokasi ]', { italic: true, size: 15.5, fill: '#5A3D30' });
  s += sprig(17, 488, 700, 190, -2.05, { id, scale: .85, shadow: true });
  s += sprig(19, 470, 705, 120, -1.75, { id, scale: .75, shadow: true });
  return svgWrap(s, id, SW, SH);
}

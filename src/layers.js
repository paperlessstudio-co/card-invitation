// Render every animated element as its own transparent PNG layer (2x) into build/layers
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const L = require('./lib.js'); const K = require('./cards.js'); const { C } = L;
const FONTS = 'file://' + path.resolve(__dirname, '../assets/fonts');
const OUT = path.resolve(__dirname, '../build/layers'); fs.mkdirSync(OUT, { recursive: true });
const M = 70; // margin for shadows
const J = [
  ['main_base', 560, 860, K.A_main(M, M, 560, 860, false, 'base')],
  ['main_names', 560, 860, K.A_main(M, M, 560, 860, false, 'names')],
  ['parents', 440, 620, K.B_parents(M, M)],
  ['details', 440, 680, K.A_details(M, M)],
  ['doa', 460, 640, K.A_doa(M, M)],
  ['rsvp', 360, 480, K.A_rsvp(M, M)],
  ['thanks', 380, 270, K.A_thanks(M, M)],
  ['envelope', 560, 380, K.envelope(M, M, 560, 380)],
  ['seal', 140, 140, L.waxSeal(M + 70, M + 70, 62)],
  ['ribbon', 1300, 200, L.ribbon(M, M + 80, M + 1300, M + 60, 40)],
  ['intro_arch', 600, 1000, `<path d="${L.archPath(M, M, 600, 1000)}" fill="none" stroke="#fff" stroke-width="6" opacity=".9" transform="translate(-2,-2)"/><path d="${L.archPath(M, M, 600, 1000)}" fill="none" stroke="#B8A486" stroke-width="5" opacity=".55" transform="translate(2,3)"/>
     <path d="${L.archPath(M + 30, M + 30, 540, 940)}" fill="none" stroke="url(#gold)" stroke-width="2.4" filter="url(#foil)"/><path d="${L.archPath(M + 40, M + 40, 520, 920)}" fill="none" stroke="url(#gold)" stroke-width="1" filter="url(#foil)"/>
     ${L.crest(M + 300, M + 32, 1.5)}${L.corner(M + 40, M + 960, 1.1, -90)}${L.corner(M + 560, M + 960, 1.1, 180)}`],
  ['intro_mono', 400, 330, `<g filter="url(#emboss)">${L.monogramMedallion(M + 200, M + 175, 1.45)}</g>`],
  ['intro_date', 600, 120, K.txt(M + 300, M + 50, 'SABTU  ·  05 . 12 . 2026', { f: 'Montserrat', z: 22, w: 300, ls: 9 }) + K.rule(M + 300, M + 95, 260)],
  ['end_names', 900, 300, K.txt(M + 450, M + 110, 'Kamarina', { f: 'Pinyon', z: 110 }) + K.txt(M + 450, M + 170, '&amp;', { f: 'Cormorant', z: 40, i: 1, c: C.gold }) + K.txt(M + 450, M + 270, 'Fariz', { f: 'Pinyon', z: 110 })],
];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ deviceScaleFactor: 2 });
  for (const [name, w, h, svg] of J) {
    const W = w + M * 2, H = h + M * 2, p = await ctx.newPage(); await p.setViewportSize({ width: W, height: H });
    const html = `<!DOCTYPE html><html><head><style>${K.fontFace(FONTS)} html,body{margin:0;background:transparent}</style></head><body>
      <svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>${L.defs()}</defs>${svg}</svg></body></html>`;
    const f = path.join(OUT, name + '.html'); fs.writeFileSync(f, html);
    await p.goto('file://' + f); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(100);
    await p.screenshot({ path: path.join(OUT, name + '.png'), omitBackground: true }); await p.close(); fs.unlinkSync(f);
    console.log(name, W, H);
  }
  await b.close();
})();

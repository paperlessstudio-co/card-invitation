// Render an SVG body (string) to PNG with Playwright. usage: render(svgInner, w, h, out, bg)
const { chromium } = require('playwright');
const path = require('path');
const L = require('./lib.js'); const K = require('./cards.js');
const FONTS = 'file://' + path.resolve(__dirname, '../assets/fonts');
function page(inner, w, h, bg = '#EFE6D8', extraHtml = '') {
  return `<!DOCTYPE html><html><head><style>${K.fontFace(FONTS)} html,body{margin:0;background:${bg}} svg{display:block}</style></head><body>
  <svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${L.defs()}</defs>${inner}</svg>${extraHtml}</body></html>`;
}
async function render(jobs, scale = 1) {
  const b = await chromium.launch(); const ctx = await b.newContext({ deviceScaleFactor: scale });
  for (const j of jobs) {
    const p = await ctx.newPage(); await p.setViewportSize({ width: j.w, height: j.h });
    const fs = require('fs'); const tmp = path.resolve(__dirname, '../.build'); fs.mkdirSync(tmp, { recursive: true });
    const f = path.join(tmp, path.basename(j.out) + '.html'); fs.writeFileSync(f, j.html || page(j.svg, j.w, j.h, j.bg));
    await p.goto('file://' + f); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    await p.screenshot({ path: j.out, clip: { x: 0, y: 0, width: j.w, height: j.h } }); await p.close();
  }
  await b.close();
}
module.exports = { page, render };
if (require.main === module) {
  const S = process.argv[2] || '/tmp';
  const bg = L.backdrop(1400, 1100);
  render([{ out: S + '/testA.png', w: 1400, h: 1100, svg: bg + K.A_main(120, 140, 560, 840) + K.B_main(780, 150, 520, 760) }]).then(() => console.log('ok'));
}

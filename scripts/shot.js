// usage: node scripts/shot.js <html> <out.png> [width] [height] [scale]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [, , html, out, w = 1080, h = 1920, s = 1] = process.argv;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +s });
  p.on('console', m => console.log('console:', m.text()));
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.goto('file://' + path.resolve(html));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(800);
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
})();

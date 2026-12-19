// usage: node shot.js <html> <out.png> <w> <h> [scale] [transparent]
const { chromium } = require('playwright');
(async () => {
  const [html, out, w, h, scale = '1', transparent = '0'] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +scale });
  await p.goto('file://' + require('path').resolve(html));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForFunction(() => window.READY !== false, null, { timeout: 120000 });
  await p.waitForTimeout(300);
  await p.screenshot({ path: out, omitBackground: transparent === '1' });
  await b.close();
})();

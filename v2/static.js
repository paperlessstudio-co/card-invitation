const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 540, height: 675 }, deviceScaleFactor: +(process.argv[3] || 4) });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + path.join(__dirname, 'static.html')); await p.evaluate(() => window.ready); await p.waitForTimeout(800);
  await (await p.$('#c')).screenshot({ path: process.argv[2] }); await b.close(); })();

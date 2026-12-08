const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1.5 });
  await p.goto('file://' + path.join(__dirname, 'board.html')); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
  await (await p.$('#b1')).screenshot({ path: 'out/R2-01-video-storyboard.jpg', quality: 90, type: 'jpeg' });
  await (await p.$('#b2')).screenshot({ path: 'out/R2-02-static.jpg', quality: 90, type: 'jpeg' }); await b.close(); })();

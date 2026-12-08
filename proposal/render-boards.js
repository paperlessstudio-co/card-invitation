const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 2 });
  await p.goto('file://' + path.join(__dirname, 'board.html'));
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
  for (const [id, name] of [['b1','01-creative-directions'],['b2','02-video-storyboard'],['b3','03-static-and-identity']])
    await (await p.$('#' + id)).screenshot({ path: path.join(__dirname, name + '.png') });
  await b.close();
})();

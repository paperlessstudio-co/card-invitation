const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const list = process.argv.slice(2);
  for (const f of list) {
    const isStatic = f === 'fStatic';
    const scale = isStatic ? 4 : 2;
    const p = await b.newPage({ viewport: { width: 540, height: isStatic ? 675 : 960 }, deviceScaleFactor: scale });
    await p.goto('file://' + path.join(__dirname, 'frame.html') + '?f=' + f);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(600);
    await p.screenshot({ path: path.join(__dirname, 'out', f + '.png') });
    await p.close();
  }
  await b.close();
})();

const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const [out, scale, ...ts] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: +scale });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + path.join(__dirname, 'scene.html'));
  await p.evaluate(() => whenReady());
  for (const t of ts) {
    await p.evaluate(t => seek(t), +t); await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(out, `t${String(t).padStart(5, '0')}.png`) });
  }
  await b.close();
})();

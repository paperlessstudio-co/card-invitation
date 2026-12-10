// usage: node scripts/stills.js <outdir> t1 t2 ...   -> renders video frames at given seconds
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [, , out, ...ts] = process.argv;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('pageerror:', e.message));
  p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
  await p.goto('file://' + path.resolve('src/video.html'));
  await p.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
  for (const t of ts) {
    await p.evaluate(t => render(t), +t);
    await p.screenshot({ path: `${out}/f_${String(t).padStart(5, '0')}.png` });
  }
  await b.close();
})();

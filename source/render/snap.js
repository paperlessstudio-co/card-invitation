// Preview helper: screenshot a page at given times.  node snap.js <page.html> <outPrefix> t1 t2 ...  (scale via SCALE env)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [pg, prefix, ...times] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--force-color-profile=srgb'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: +(process.env.SCALE || 1) });
  page.on('pageerror', e => console.error('[pageerror]', e.message));
  page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text()); });
  await page.goto('file://' + path.resolve(pg));
  await page.evaluate(() => window.ready);
  for (const t of times.length ? times : ['0']) {
    await page.evaluate((t) => window.renderAt && window.renderAt(t), +t);
    await page.screenshot({ path: `${prefix}_${t}.png` });
  }
  await browser.close();
})();

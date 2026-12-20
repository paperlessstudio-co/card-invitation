const { chromium } = require('playwright');
(async () => {
  const [,, inp, out, w, h, scale] = process.argv;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(scale||1) });
  await p.goto('file://' + inp);
  await p.evaluate(() => document.fonts.ready); await p.waitForFunction(() => !document.querySelector('.fit') || document.body.dataset.ready);
  await p.waitForTimeout(300);
  await p.screenshot({ path: out });
  await b.close();
})();

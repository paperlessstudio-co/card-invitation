// Usage: node render.js <out.png> [query]   e.g. node render.js out/card.png "text=card"
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [out, query = ''] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.resolve(__dirname, 'scene.html') + (query ? '?' + query : ''));
  await page.waitForSelector('body[data-ready="1"]');
  await page.waitForTimeout(300);
  await page.locator('#stage').screenshot({ path: out, omitBackground: true });
  await browser.close();
})();

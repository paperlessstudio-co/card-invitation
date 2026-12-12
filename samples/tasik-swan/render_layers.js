// Renders the static card plus every animation layer as transparent PNGs into build/
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const out = path.resolve(__dirname, 'build');
fs.mkdirSync(out, { recursive: true });
const LAYERS = ['sky', 'clouds', 'forest', 'lake', 'glow', 'drapeBackL', 'drapeBackR', 'chandelier',
  'drapeFrontL', 'drapeFrontR', 'swanL', 'swanR', 'pads', 'floraL', 'floraR', 'floraC'];
const jobs = [
  ['card.png', 'text=card'],
  ['paper.png', 'layers=paper&rawpaper'],
  ...LAYERS.map(l => [`layer-${l}.png`, `layers=${l}&nopaper`]),
  ...['card', 'p1', 'p2', 'p3', 'p4'].map(p => [`text-${p}.png`, `layers=none&nopaper&text=${p}`]),
];
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  for (const [file, q] of jobs) {
    await page.goto('file://' + path.resolve(__dirname, 'scene.html') + '?' + q);
    await page.waitForSelector('body[data-ready="1"]');
    await page.waitForTimeout(150);
    await page.locator('#stage').screenshot({ path: path.join(out, file), omitBackground: true });
    console.log('rendered', file);
  }
  await browser.close();
})();

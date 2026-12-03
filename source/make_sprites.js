// Step 2 — render every [data-sprite] element of design/sprites.html to a transparent PNG.
// Output: build/sprites/<name>.png + build/sprites/sprites.json  ({name: {x,y,w,h,scale}} in world px)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'build', 'sprites');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const meta = {};
  for (const [scale, filter] of [[2, (n) => !n.startsWith('bf_')], [6, (n) => n.startsWith('bf_')]]) {
    const page = await browser.newPage({ viewport: { width: 1400, height: 1920 }, deviceScaleFactor: scale });
    await page.goto('file://' + path.join(__dirname, 'design', 'sprites.html'));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const info = await page.evaluate(() => {
      const r = {};
      document.querySelectorAll('[data-sprite]').forEach((e) => {
        const b = e.getBoundingClientRect();
        r[e.dataset.sprite] = { x: b.left, y: b.top, w: b.width, h: b.height };
      });
      document.querySelectorAll('[data-anchor]').forEach((e) => {
        const b = e.getBoundingClientRect();
        r[e.dataset.anchor] = { x: b.left, y: b.top, w: b.width, h: b.height, anchor: true };
      });
      return r;
    });
    const fontsOk = await page.evaluate(() => ['Great Vibes', 'Cormorant Garamond', 'Amiri'].map((f) => document.fonts.check(`40px "${f}"`)));
    console.log('fonts loaded', fontsOk);
    for (const [name, b] of Object.entries(info)) {
      if (!filter(name)) continue;
      if (b.anchor) { meta[name] = b; continue; }
      await page.evaluate((n) => {
        document.querySelectorAll('[data-sprite]').forEach((e) => (e.style.visibility = e.dataset.sprite === n ? 'visible' : 'hidden'));
      }, name);
      const x = Math.floor(b.x), y = Math.floor(b.y);
      const clip = { x, y, width: Math.ceil(b.x + b.w) - x, height: Math.ceil(b.y + b.h) - y };
      await page.screenshot({ path: path.join(OUT, name + '.png'), clip, omitBackground: true });
      meta[name] = { x: clip.x, y: clip.y, w: clip.width, h: clip.height, scale };
    }
    await page.close();
  }
  fs.writeFileSync(path.join(OUT, 'sprites.json'), JSON.stringify(meta, null, 1));
  await browser.close();
  console.log(Object.keys(meta).length, 'sprites');
})();

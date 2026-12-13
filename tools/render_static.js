// Usage: node tools/render_static.js orders/<ORDER> [scale]
// Renders templates/<code>/static.html with the order's data to orders/<ORDER>/output/
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const orderDir = path.resolve(process.argv[2]);
  const order = JSON.parse(fs.readFileSync(path.join(orderDir, 'order.json'), 'utf8'));
  const code = order.design.split(' ')[0];
  const tpl = path.resolve(__dirname, '..', 'templates', code, 'static.html');
  const outDir = path.join(orderDir, 'output'); fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: Number(process.argv[3] || 1) });
  await p.addInitScript(o => { window.ORDER = o; }, order);
  await p.goto('file://' + tpl);
  await p.evaluate(() => window.READY);
  await p.waitForTimeout(200);
  const base = path.join(outDir, `${order.order}-static`);
  await p.screenshot({ path: base + '.png' });
  await p.screenshot({ path: base + '.jpg', type: 'jpeg', quality: 95 });
  await b.close();
  console.log('wrote', base + '.png/.jpg');
})();

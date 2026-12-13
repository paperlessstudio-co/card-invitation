// Usage: node tools/render_static.js orders/<ORDER> --mode draft|final
//   draft -> output/draft/DRAFT_<ORDER>_Card Invitation.png (watermarked)
//   final -> output/final/<ORDER>_Card Invitation_FINAL.png (clean)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const D = require('./delivery');
(async () => {
  const orderDir = path.resolve(process.argv[2]);
  const order = JSON.parse(fs.readFileSync(path.join(orderDir, 'order.json'), 'utf8'));
  const code = order.design.split(' ')[0];
  const tpl = path.resolve(__dirname, '..', 'templates', code, 'static.html');
  const mode = D.parseMode(process.argv.slice(3));
  const outDir = D.outDir(orderDir, mode); fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await p.addInitScript(o => { window.ORDER = o; }, order);
  await p.goto('file://' + tpl);
  await p.evaluate(() => window.READY);
  if (mode === 'draft') await D.addWatermark(p, { fontPx: 19, bottomPx: 30 });
  await p.waitForTimeout(200);
  const out = path.join(outDir, D.outName(order, 'card', mode, 'png'));
  await p.screenshot({ path: out });
  await b.close();
  console.log('wrote', out);
})();

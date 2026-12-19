const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch();
 for (const name of process.argv.slice(2)) {
  const url = 'file://' + path.resolve(__dirname, 'asset.html') + '?name=' + name;
  const p0 = await b.newPage(); await p0.goto(url); const [w, h] = (await p0.title()).split('x').map(Number); await p0.close();
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); await p.goto(url); await p.waitForTimeout(200);
  await p.screenshot({ path: path.resolve(__dirname, '../assets', name + '.png'), omitBackground: true }); await p.close(); console.log('ok', name); }
 await b.close(); })();

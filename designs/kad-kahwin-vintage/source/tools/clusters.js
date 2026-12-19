const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const list = process.argv.slice(2); // name:seed:outname
  const b = await chromium.launch();
  for (const spec of list) {
    const [name, seed, out] = spec.split(':');
    const p0 = await b.newPage({ viewport: { width: 100, height: 100 } });
    await p0.goto('file://' + path.resolve(__dirname, 'cluster.html') + `?name=${name}&seed=${seed}`);
    const [w, h] = (await p0.title()).split('x').map(Number);
    await p0.close();
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await p.goto('file://' + path.resolve(__dirname, 'cluster.html') + `?name=${name}&seed=${seed}`);
    await p.waitForTimeout(200);
    await p.screenshot({ path: path.resolve(__dirname, '../assets', out + '.png'), omitBackground: true });
    await p.close();
    console.log('ok', out, w, h);
  }
  await b.close();
})();

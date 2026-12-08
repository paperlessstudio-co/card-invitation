const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  fs.mkdirSync(path.join(__dirname, 'a'), { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1100, height: 1900 }, deviceScaleFactor: 2 });
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8">${fs.readFileSync(path.join(__dirname, 'fonts.html'))}
    <style>html,body{margin:0;background:transparent}svg{display:block}</style>
    <script src="info.js"></script><script src="el.js"></script><script src="assets-def.js"></script></head><body><div id="r"></div></body></html>`;
  fs.writeFileSync(path.join(__dirname, '_build.html'), html);
  await p.goto('file://' + path.join(__dirname, '_build.html'));
  await p.evaluate(async () => { await document.fonts.load("italic 400 40px 'Cormorant Garamond'"); await document.fonts.load("italic 500 40px 'Cormorant Garamond'"); await document.fonts.load("400 20px Jost"); await document.fonts.ready; });
  const names = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => Object.keys(ASSETS));
  for (const n of names) {
    await p.evaluate(n => { document.getElementById('r').innerHTML = ASSETS[n](); }, n);
    await p.evaluate(() => new Promise(r => { const imgs = [...document.querySelectorAll('image')]; let k = imgs.length; if (!k) return r(); imgs.forEach(i => { const im = new Image(); im.onload = im.onerror = () => (--k || r()); im.src = i.getAttribute('href'); }); }));
    await p.waitForTimeout(250);
    await (await p.$('#r svg')).screenshot({ path: path.join(__dirname, 'a', n + '.png'), omitBackground: true });
    console.log('built', n);
  }
  await b.close();
})();

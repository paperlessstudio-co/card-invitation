// node frames.js <d> t1 t2 ... -> test/vD_t.jpg
const { chromium } = require('playwright'); const path = require('path');
(async () => { const [d, ...ts] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await p.goto('http://127.0.0.1:8765/designs/video.html' + '?d=' + d);
  await p.waitForFunction(() => window.READY === true, null, { timeout: 120000 });
  for (const t of ts) { await p.evaluate((t) => seek(t), +t); await p.screenshot({ path: path.resolve(__dirname, `../test/v${d}_${t}.jpg`), type: 'jpeg', quality: 70 }); }
  await b.close(); })();

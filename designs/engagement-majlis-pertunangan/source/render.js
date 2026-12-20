// node render.js video.html outdir fps duration [t1,t2,... for test stills]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [,, inp, out, fps, dur, only, vw = 1080, vh = 1528] = process.argv;
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +vw, height: +vh }, deviceScaleFactor: 1 });
  await p.goto('file://' + require('path').resolve(inp));
  await p.waitForFunction(() => document.body.dataset.ready);
  await p.waitForTimeout(300);
  const times = only ? only.split(',').map(Number)
                     : Array.from({ length: Math.round(+dur * +fps) }, (_, i) => i / +fps);
  for (let i = 0; i < times.length; i++) {
    await p.evaluate(t => window.render(t), times[i]);
    const name = only ? `t${times[i]}.png` : `${String(i).padStart(5, '0')}.jpg`;
    await p.screenshot({ path: `${out}/${name}`, ...(only ? {} : { type: 'jpeg', quality: 94 }) });
    if (!only && i % 150 === 0) console.log('frame', i, '/', times.length);
  }
  await b.close();
})();

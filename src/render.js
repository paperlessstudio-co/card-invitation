// Usage:
//   node render.js frames <outdir> t1 t2 ...      -> PNG stills at given times
//   node render.js video <out.mp4> [fps] [start] [end] [watermark]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
(async () => {
  const [mode, out, ...rest] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1620 } });
  p.on('console', m => { if (m.type() === 'error') console.error('PAGE', m.text()); });
  p.on('pageerror', e => console.error('PAGEERR', e.message));
  await p.goto('file://' + path.join(__dirname, 'index.html'));
  await p.waitForFunction(() => window.READY === true, null, { timeout: 120000 });
  const grab = async t => {
    await p.evaluate(t => window.renderFrame(t), t);
    return p.screenshot({ clip: { x: 0, y: 0, width: 1080, height: 1620 }, type: 'png' });
  };
  if (mode === 'static') {
    await p.setViewportSize({ width: 2160, height: 3240 });
    await p.evaluate(() => { window.setDPR(2); window.renderStatic(); });
    require('fs').writeFileSync(out, await p.screenshot({ clip: { x: 0, y: 0, width: 2160, height: 3240 }, type: 'png' }));
    console.log('static', out);
  } else if (mode === 'frames') {
    const fs = require('fs'); fs.mkdirSync(out, { recursive: true });
    for (const t of rest.map(Number)) { fs.writeFileSync(path.join(out, `t${t.toFixed(2)}.png`), await grab(t)); console.log('frame', t); }
  } else {
    const fps = +(rest[0] || 30), start = +(rest[1] || 0), end = +(rest[2] || 60), wm = rest[3] || '';
    if (wm) await p.evaluate(w => { window.WATERMARK = w; }, wm);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.round((end - start) * fps);
    for (let i = 0; i < n; i++) {
      const b64 = await p.evaluate(t => { window.renderFrame(t); return document.getElementById('c').toDataURL('image/jpeg', 0.96).split(',')[1]; }, start + i / fps);
      const buf = Buffer.from(b64, 'base64');
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 150 === 0) console.log(`frame ${i}/${n}`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await b.close();
})();

// Usage:
//   node tools/render_video.js orders/<ORDER> --mode draft     -> output/draft/DRAFT_<ORDER>_Video.mp4 (watermarked)
//   node tools/render_video.js orders/<ORDER> --mode final     -> output/final/<ORDER>_Video_FINAL.mp4 (clean)
//   node tools/render_video.js orders/<ORDER> --stills 1,6.2,9  -> PNG stills at those seconds (for checking)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const D = require('./delivery');
(async () => {
  const orderDir = path.resolve(process.argv[2]);
  const args = process.argv.slice(3);
  const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const order = JSON.parse(fs.readFileSync(path.join(orderDir, 'order.json'), 'utf8'));
  const code = order.design.split(' ')[0];
  const tplDir = path.resolve(__dirname, '..', 'templates', code);
  const manifest = JSON.parse(fs.readFileSync(path.join(tplDir, 'plates', 'manifest.json'), 'utf8'));
  const mode = D.parseMode(args);
  const outDir = D.outDir(orderDir, mode); fs.mkdirSync(outDir, { recursive: true });
  const fps = Number(opt('--fps') || 30), dsf = Number(opt('--scale') || 1.5);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: dsf });
  await p.addInitScript(([o, m]) => { window.ORDER = o; window.MANIFEST = m; }, [order, manifest]);
  p.on('pageerror', e => console.error('PAGE ERROR', e.message));
  await p.goto('file://' + path.join(tplDir, 'video.html'));
  await p.evaluate(() => window.READY);
  await p.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
  const dur = await p.evaluate(() => window.DURATION);
  if (mode === 'draft') await D.addWatermark(p, { fontPx: 12.5, bottomPx: 20 });
  const shot = async t => { await p.evaluate(t => window.render(t), t); return p.screenshot({ type: 'jpeg', quality: 94 }); };
  if (opt('--stills')) {
    const dir = path.join(orderDir, 'output', 'stills'); fs.mkdirSync(dir, { recursive: true });
    for (const s of opt('--stills').split(',')) {
      await p.evaluate(t => window.render(t), Number(s));
      await p.screenshot({ path: path.join(dir, `t${Number(s).toFixed(2)}.jpg`), type: 'jpeg', quality: 90 });
    }
    await b.close(); console.log('stills in', dir); return;
  }
  const audio = order.video && order.video.audio ? path.join(orderDir, order.video.audio) : null;
  const out = path.join(outDir, D.outName(order, 'video', mode, 'mp4'));
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    ...(audio ? ['-i', audio] : []),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart',
    ...(audio ? ['-c:a', 'aac', '-b:a', '192k', '-shortest'] : []), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(dur * fps);
  for (let i = 0; i < n; i++) {
    const buf = await shot(i / fps);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log(`frame ${i}/${n}`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await b.close();
  console.log('wrote', out);
})();

// node record.js <d> <out.mp4> [fps] [start] [end]  -> frames piped to ffmpeg
const { chromium } = require('playwright'); const path = require('path'); const { spawn } = require('child_process');
(async () => {
  const [d, out, fpsS = '30', s0, s1] = process.argv.slice(2); const fps = +fpsS;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await p.goto('http://127.0.0.1:8765/designs/video.html' + '?d=' + d);
  await p.waitForFunction(() => window.READY === true, null, { timeout: 120000 });
  const dur = await p.evaluate(() => V.DUR);
  const a = s0 ? +s0 : 0, e = s1 ? +s1 : dur; const n = Math.round((e - a) * fps);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    await p.evaluate((t) => seek(t), a + i / fps);
    const buf = await p.screenshot({ type: 'jpeg', quality: 93 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log(`d${d} frame ${i}/${n} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); console.log('done', out);
})();

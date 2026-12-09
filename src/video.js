// Render the timeline to MP4 (or stills). usage:
//   node src/video.js stills out_dir 2 8 14 ...     -> PNG stills at given seconds
//   node src/video.js video out.mp4 [fps] [start] [end]
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
function serve() {
  return new Promise(res => {
    const srv = http.createServer((q, r) => {
      const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}
(async () => {
  const [mode, out, ...rest] = process.argv.slice(2);
  const srv = await serve(); const port = srv.address().port;
  const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/src/stage.html`); await page.evaluate(() => window.ready);
  const stageEl = await page.$('#stage');
  if (mode === 'stills') {
    fs.mkdirSync(out, { recursive: true });
    for (const s of rest) { await page.evaluate(t => renderAt(t), +s); await page.waitForTimeout(30);
      await stageEl.screenshot({ path: path.join(out, `t${String(s).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 }); console.log('still', s); }
  } else {
    const fps = +(rest[0] || 30), t0 = +(rest[1] || 0), dur = await page.evaluate(() => window.DUR), t1 = +(rest[2] || dur);
    const n = Math.round((t1 - t0) * fps);
    const audio = path.join(ROOT, 'assets/audio/soundtrack.m4a');
    const args = ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-'];
    if (fs.existsSync(audio) && t0 === 0) args.push('-i', audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-shortest');
    args.push('-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', out);
    const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
    const t = Date.now();
    for (let i = 0; i < n; i++) {
      await page.evaluate(tt => renderAt(tt), t0 + i / fps);
      const buf = await stageEl.screenshot({ type: 'jpeg', quality: 94 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 60 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - t) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await b.close(); srv.close();
})();

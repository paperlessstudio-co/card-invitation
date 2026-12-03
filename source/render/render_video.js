// Deterministic frame-by-frame render of video/index.html → MP4 (1080x1920, 30 fps, H.264 + AAC).
// usage: node render_video.js <out.mp4> [audio.wav] [--from s] [--to s] [--fps n]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const args = process.argv.slice(2);
const out = args[0];
const audio = args[1] && !args[1].startsWith('--') ? args[1] : null;
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? +args[i + 1] : d; };
const FPS = opt('--fps', 30);

(async () => {
  const browser = await chromium.launch({ args: ['--force-color-profile=srgb', '--disable-lcd-text'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text()); });
  page.on('pageerror', e => console.error('[pageerror]', e.message));
  await page.goto('file://' + path.resolve(__dirname, '../video/index.html'));
  await page.evaluate(() => window.ready);
  const dur = await page.evaluate(() => window.DURATION);
  const from = opt('--from', 0), to = opt('--to', dur);
  const n0 = Math.round(from * FPS), n1 = Math.round(to * FPS);

  const ff = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-'];
  if (audio) ff.push('-ss', String(from), '-i', audio);
  ff.push('-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', String(FPS),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart');
  if (audio) ff.push('-c:a', 'aac', '-b:a', '256k', '-shortest');
  ff.push(out);
  const enc = spawn('ffmpeg', ff, { stdio: ['pipe', 'inherit', 'inherit'] });

  const t0 = Date.now();
  for (let i = n0; i < n1; i++) {
    const t = i / FPS;
    await page.evaluate((t) => window.renderAt(t), t);
    const buf = await page.screenshot({ type: 'png' });
    if (!enc.stdin.write(buf)) await new Promise(r => enc.stdin.once('drain', r));
    if (i % 60 === 0) console.log(`frame ${i}/${n1}  t=${t.toFixed(2)}s  ${((Date.now() - t0) / 1000).toFixed(0)}s elapsed`);
  }
  enc.stdin.end();
  await new Promise(r => enc.on('close', r));
  await browser.close();
  console.log('done', out);
})();

// Renders the composition frame-by-frame.
//   node render/render.js --stills 3,10,20 --outdir output/stills
//   node render/render.js --from 0 --to 30 --fps 30 --out output/video-only.mp4 [--scale 0.5]
// Also writes output/sfx.json (sound-effect cue list) and output/duration.txt.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? a.concat([[v.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]]) : a), []));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };

(async () => {
  const scale = +(args.scale || 1);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: scale });
  await ctx.route('http://comp.local/**', route => {
    const p = path.join(ROOT, decodeURIComponent(new URL(route.request().url()).pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p)) return route.fulfill({ status: 404, body: 'not found' });
    route.fulfill({ status: 200, contentType: MIME[path.extname(p)] || 'application/octet-stream', body: fs.readFileSync(p) });
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.error('PAGE ERROR', e.message));
  await page.goto('http://comp.local/composition/index.html');
  await page.evaluate(() => window.ready);
  const duration = await page.evaluate(() => window.DURATION);
  fs.mkdirSync(path.join(ROOT, 'output'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'output', 'sfx.json'), JSON.stringify(await page.evaluate(() => window.SFX), null, 1));
  fs.writeFileSync(path.join(ROOT, 'output', 'duration.txt'), String(duration));
  console.log('duration', duration.toFixed(2));
  const stage = page.locator('#stage');

  if (args.stills) {
    const dir = path.join(ROOT, args.outdir || 'output/stills'); fs.mkdirSync(dir, { recursive: true });
    for (const s of String(args.stills).split(',')) {
      await page.evaluate(t => window.seek(t), +s);
      await stage.screenshot({ path: path.join(dir, `t${(+s).toFixed(2).padStart(6, '0')}.png`) });
    }
    console.log('stills done'); await browser.close(); return;
  }

  const fps = +(args.fps || 30), from = +(args.from || 0), to = Math.min(+(args.to || duration), duration);
  const out = path.join(ROOT, args.out || 'output/video-only.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-',
    '-vf', `scale=${Math.round(1080 * scale / 2) * 2}:${Math.round(1920 * scale / 2) * 2}:flags=lanczos,format=yuv420p`,
    '-c:v', 'libx264', '-preset', 'fast', '-crf', args.crf || '17', '-r', String(fps), '-threads', args.threads || '0', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round((to - from) * fps); const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    await page.evaluate(t => window.seek(t), from + i / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 93, clip: { x: 0, y: 0, width: 1080, height: 1920 } });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.log('wrote', out); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });

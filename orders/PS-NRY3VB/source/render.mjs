// node render.mjs stills 1,2.5   PNG stills into $OUT (half size)
// node render.mjs card draft|final front|back out.png    1080x1920 x2
// node render.mjs draft|final out.mp4                    1080x1920, 30 fps
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process';
import { join, dirname } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = dirname(fileURLToPath(import.meta.url)), A = process.argv.slice(2), mode = A[0];
const browser = await chromium.launch();
async function open(scale) {
  const p = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: scale });
  p.on('pageerror', (e) => { throw e; });
  await p.goto(pathToFileURL(join(HERE, 'invite.html')).href);
  await p.evaluate(() => window.READY.then(() => true));
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode()))); return p;
}
const mark = (p) => p.evaluate(() => { const d = document.createElement('div'); d.textContent = 'PREVIEW • paperlessstudio.co';
  Object.assign(d.style, { position: 'fixed', left: '50%', bottom: '20px', transform: 'translateX(-50%)', zIndex: 9999, fontFamily: '"Cormorant Garamond", serif', fontWeight: 600, fontSize: '15px', letterSpacing: '.14em', color: 'rgba(255,248,236,.9)', background: 'rgba(30,45,34,.42)', padding: '5px 14px', borderRadius: '25px', whiteSpace: 'nowrap' }); document.body.append(d); });
if (mode === 'stills') { const p = await open(.5); for (const t of A[1].split(',')) { await p.evaluate((t) => render(t), +t); await p.screenshot({ path: join(process.env.OUT || '.', `t${t.padStart(5, '0')}.png`) }); } }
else if (mode === 'card') { const p = await open(3); await p.evaluate((s) => card(s), A[2]); if (A[1] === 'draft') await mark(p); await p.screenshot({ path: A[3] }); }
else {
  const N = 4, fps = 30, probe = await open(1.5), frames = Math.round(await probe.evaluate(() => DURATION) * fps), pages = [probe, ...await Promise.all(Array.from({ length: N - 1 }, () => open(1.5)))];
  if (mode === 'draft') for (const p of pages) await mark(p);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-i', join(HERE, 'work/music.m4a'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', '-c:a', 'copy', A[1]], { stdio: ['pipe', 'ignore', 'inherit'] });
  const done = new Promise((r, j) => ff.on('close', (c) => c ? j(new Error('ffmpeg')) : r()));
  for (let i = 0; i < frames; i += N) {
    const b = await Promise.all(pages.map(async (p, k) => { if (i + k >= frames) return null; await p.evaluate((t) => render(t), (i + k) / fps); return p.screenshot({ type: 'jpeg', quality: 93 }); }));
    for (const x of b) if (x && !ff.stdin.write(x)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done;
}
await browser.close();

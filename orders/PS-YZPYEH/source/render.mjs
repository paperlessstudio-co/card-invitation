// node render.mjs stills 1,2.5,...   -> PNG stills (in $OUT)
// node render.mjs draft  out.mp4     -> with the "PREVIEW • paperlessstudio.co" mark
// node render.mjs final  out.mp4     -> no mark
// Music: work/music.m4a (made from the E02 catalogue preview's audio, see README.md).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HERE = dirname(fileURLToPath(import.meta.url));
const [mode, arg] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: mode === 'stills' ? 0.5 : 1.5 });
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(pathToFileURL(join(HERE, 'video.html')).href);
await page.evaluate(() => window.READY);
await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
if (errors.length) throw new Error(errors[0]);
if (mode === 'stills') {
  for (const t of arg.split(',')) { await page.evaluate((t) => window.render(t), +t); await page.screenshot({ path: join(process.env.OUT || '.', `t${t.padStart(5, '0')}.png`) }); }
} else {
  if (mode === 'draft') await page.evaluate(() => {
    const d = document.createElement('div'); d.textContent = 'PREVIEW • paperlessstudio.co';
    Object.assign(d.style, { position: 'fixed', left: '50%', bottom: '20px', transform: 'translateX(-50%)', zIndex: 2147483647, fontFamily: "'Jost', sans-serif", fontSize: '12.5px', letterSpacing: '.18em', color: 'rgba(255,248,236,.82)', background: 'rgba(10,30,30,.30)', padding: '4.4px 13.75px', borderRadius: '25px', whiteSpace: 'nowrap', opacity: 0.78 });
    document.body.appendChild(d);
  });
  const duration = await page.evaluate(() => window.DURATION), fps = 30, frames = Math.round(duration * fps);
  const audio = join(HERE, 'work', 'music.m4a');
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-i', audio,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', '-c:a', 'copy', '-shortest', arg], { stdio: ['pipe', 'ignore', 'inherit'] });
  const closed = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg failed')))));
  for (let i = 0; i < frames; i++) {
    await page.evaluate((t) => window.render(t), i / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 300 === 0) console.log(`frame ${i}/${frames}`);
  }
  ff.stdin.end(); await closed;
}
await browser.close();

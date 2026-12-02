// Renders one genuine animated MP4 preview per design (720×900, 30 fps, 7 s, H.264) + poster frame.
// Each frame is produced by seeking paused CSS animations, so motion is smooth and deterministic.
// Usage: node src/render-videos.mjs [CODE,CODE...] [--workers N]
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { chromium } from './lib/pw.mjs';
import { STUDIO_ROOT } from './lib/page.mjs';
import { allDesigns, buildInvitationParts } from './designs/index.mjs';
import { ensureSurface } from './lib/surfaces.mjs';
import { palette, surfaceTint } from './lib/scene.mjs';
import { videoHTML, VW, VH, DUR } from './lib/video-scenes.mjs';

const FPS = 30;
const REPO = path.resolve(STUDIO_ROOT, '..');
const OUT = path.join(STUDIO_ROOT, 'out');
const args = process.argv.slice(2);
const only = args[0] && !args[0].startsWith('--') ? args[0].split(',') : null;
const nWorkers = Number(args[args.indexOf('--workers') + 1]) || 3;
const designs = allDesigns.filter((d) => !only || only.includes(d.code));
const MD = path.join(OUT, 'cards-md');
fs.mkdirSync(MD, { recursive: true });
fs.mkdirSync(path.join(OUT, 'video-html'), { recursive: true });

execFileSync('python3', ['-c', `
import sys,os
from PIL import Image
src,dst=sys.argv[1],sys.argv[2]
for code in sys.argv[3:]:
    o=f'{dst}/{code}.png'
    if not os.path.exists(o): Image.open(f'{src}/{code}-0.png').resize((1000,1400),Image.LANCZOS).save(o)
`, path.join(OUT, 'cards'), MD, ...designs.map((d) => d.code)]);

const browser = await chromium.launch();
const sp = await browser.newPage();
const surf = {};
for (const d of designs) surf[d.code] = await ensureSurface(sp, d.mockup.surface, surfaceTint(d, palette(d)) || '#cccccc');
await sp.close();

async function renderOne(pg, d) {
  const dir = path.join(REPO, 'public/assets', d.collection, d.code);
  const html = videoHTML(d, { card: path.join(MD, `${d.code}.png`), surface: surf[d.code], parts: buildInvitationParts(d) });
  const file = path.join(OUT, 'video-html', `${d.code}.html`);
  fs.writeFileSync(file, html);
  await pg.goto('file://' + file);
  await pg.evaluate(() => document.fonts.ready);
  await pg.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-threads', '1',
    '-movflags', '+faststart', '-an', path.join(dir, 'preview.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
  const N = DUR * FPS;
  for (let f = 0; f < N; f++) {
    const ms = (f / FPS) * 1000;
    await pg.evaluate((t) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; } }, ms);
    const buf = await pg.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f === Math.round(5.6 * FPS)) fs.writeFileSync(path.join(OUT, 'video-html', `${d.code}-poster.jpg`), buf);
  }
  ff.stdin.end();
  await done;
  execFileSync('python3', ['-c', `from PIL import Image;import sys;Image.open(sys.argv[1]).save(sys.argv[2],quality=84,method=6)`, path.join(OUT, 'video-html', `${d.code}-poster.jpg`), path.join(dir, 'poster.webp')]);
}

const queue = [...designs];
const t0 = Date.now();
await Promise.all(Array.from({ length: nWorkers }, async () => {
  const pg = await browser.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  while (queue.length) {
    const d = queue.shift();
    const t = Date.now();
    await renderOne(pg, d);
    console.log(`${d.code} (${d.video.style}) ${((Date.now() - t) / 1000).toFixed(1)}s`);
  }
  await pg.close();
}));
await browser.close();
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);

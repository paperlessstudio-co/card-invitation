// Usage: node render.mjs <design#> <front|back|video|wm|preview> [--fps 30] [--scale 0.25]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const [, , num, what = 'front', ...rest] = process.argv;
const arg = (k, d) => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : d; };
const OUT = path.resolve(__dirname, arg('out', '../output'));
const designFile = path.join(__dirname, 'designs', `d${num}.html`);
const url = (mode, extra = '') => 'file://' + designFile + `?mode=${mode}${extra}`;
fs.mkdirSync(OUT, { recursive: true });
const dir = path.join(OUT, `Design${num}`);
fs.mkdirSync(dir, { recursive: true });

const browser = await chromium.launch({ args: ['--font-render-hinting=none', '--disable-lcd-text'] });

async function open(mode, w, h, scale = 1, extra = '') {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.error('PAGE ERROR', e.message));
  page.on('console', m => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
  await page.goto(url(mode, extra));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await page.waitForTimeout(300);
  return { ctx, page };
}

if (what === 'front' || what === 'back') {
  const scale = parseFloat(arg('scale', '1'));
  const { ctx, page } = await open(what, 2480, 3508, scale);
  const name = scale === 1 ? `Design${num}_${what === 'front' ? 'Front' : 'Back'}.png` : `preview_${what}.png`;
  await page.screenshot({ path: path.join(scale === 1 ? dir : OUT, scale === 1 ? name : `d${num}_${name}`), type: 'png' });
  await ctx.close();
} else if (what === 'wm') {
  // transparent watermark layers for front/back (2480x3508) and video (1080x1920)
  for (const [mode, w, h] of [['wm-front', 2480, 3508], ['wm-back', 2480, 3508], ['wm-video', 1080, 1920]]) {
    const { ctx, page } = await open(mode, w, h, 1);
    await page.screenshot({ path: path.join(dir, `_${mode}.png`), omitBackground: true });
    await ctx.close();
  }
} else if (what === 'still') {
  // single video frame(s) for checking: --t 1,5,10
  const ts = arg('t', '3').split(',').map(Number);
  const { ctx, page } = await open('video', 1080, 1920, 1);
  for (const t of ts) {
    await page.evaluate(t => window.seek(t), t);
    await page.screenshot({ path: path.join(OUT, `d${num}_v_${t}.jpg`), type: 'jpeg', quality: 85 });
  }
  await ctx.close();
} else if (what === 'video') {
  const fps = parseInt(arg('fps', '30'));
  const { ctx, page } = await open('video', 1080, 1920, 1);
  const meta = await page.evaluate(() => ({ dur: window.TL.duration, music: window.MUSIC || null }));
  const N = Math.round(meta.dur * fps);
  const music = path.resolve(__dirname, '..', 'studio', 'music', `${meta.music.file}`);
  const outFile = path.join(dir, `Design${num}_Video.mp4`);
  const fadeOut = meta.dur - 2.5;
  const ff = spawn('ffmpeg', ['-y', '-v', 'error',
    '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-ss', String(meta.music.start || 0), '-i', music,
    '-map', '0:v', '-map', '1:a', '-t', String(meta.dur),
    '-af', `afade=t=in:st=0:d=1.2,afade=t=out:st=${fadeOut}:d=2.5`,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(fps),
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', outFile], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    await page.evaluate(t => window.seek(t), i / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log(`d${num} frame ${i}/${N} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await ctx.close();
  console.log('video done', outFile, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
await browser.close();

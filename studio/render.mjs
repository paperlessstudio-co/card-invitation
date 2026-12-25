// node render.mjs <n> front|back|still|video [--t 1,5] [--scale .4] [--out dir] [--music dir] [--from i --to j (video part)]
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { bake } from './bake.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url)), [, , n, what, ...rest] = process.argv, arg = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : rest[i + 1]; };
const OUT = path.resolve(arg('out', path.join(here, '../output'))), vid = what === 'video' || what === 'still' || what === 'info'; fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--font-render-hinting=none', '--disable-lcd-text'] });
const p = await b.newPage({ viewport: vid ? { width: 1080, height: 1920 } : { width: 2480, height: 3508 }, deviceScaleFactor: vid ? 1 : +arg('scale', 1) });
p.on('pageerror', e => { console.error(`d${n} ${what} ERROR`, e.message); process.exit(1); }); p.on('console', m => m.type() === 'error' && console.error(`d${n} ${what}`, m.text()));
const url = 'file://' + path.join(here, 'design.html') + `?n=${n}&mode=${vid ? 'video' : what}`; await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 45000 }); await p.waitForTimeout(200);
if (what === 'front' || what === 'back') await p.screenshot({ path: path.join(OUT, `Design${n}_${what === 'front' ? 'Front' : 'Back'}_Watermark.png`), timeout: 240000 });
if (what === 'video' || rest.includes('--bake')) await bake(b, p, url);
if (what === 'still') for (const t of arg('t', '6').split(',').map(Number)) { await p.evaluate(t => seek(t), t); await p.screenshot({ path: path.join(OUT, `d${n}_${String(t).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 85, timeout: 120000 }); }
if (what === 'info') console.log(JSON.stringify(await p.evaluate(() => MUSIC)));
if (what === 'video') { // writes a silent H.264 part; build.sh joins parts and adds the music
  const fps = 30, m = await p.evaluate(() => MUSIC), N = Math.round(m.T * fps), a = Math.round(+arg('from', 0) * N), z = Math.round(+arg('to', 1) * N), file = path.join(OUT, `d${n}_part_${arg('from', 0)}.mp4`), t0 = Date.now();
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', fps, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '15', '-pix_fmt', 'yuv420p', file].map(String), { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = a; i < z; i++) { await p.evaluate(t => seek(t), i / fps); const s = await p.screenshot({ type: 'jpeg', quality: 94, timeout: 120000 }); if (!ff.stdin.write(s)) await new Promise(r => ff.stdin.once('drain', r)); if (i === a + 60) console.log(`d${n} ${((Date.now() - t0) / 61).toFixed(0)} ms/frame`); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log(`d${n} part ${a}-${z} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
await b.close();

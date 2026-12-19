import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process';
import QRCode from 'qrcode';
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = process.env.OUT || path.join(ROOT, 'out');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
const port = srv.address().port;
const [, , design, what, ...rest] = process.argv; // design d1|d2 ; what front|back|video|frames
const url = 'https://www.google.com/maps/search/?api=1&query=Dewan+Seri+Kenanga+Seksyen+7+Shah+Alam';
const qr = QRCode.create(url, { errorCorrectionLevel: 'M' }).modules;
const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const page = await browser.newPage();
page.on('console', (m) => console.log('[page]', m.text())); page.on('pageerror', (e) => console.log('[err]', e.message));
await page.goto(`http://localhost:${port}/web/index.html`);
await page.evaluate((q) => { window.QR = q; }, { size: qr.size, data: Array.from(qr.data) });
await page.evaluate(() => window.ready);
const dec = (s) => Buffer.from(s.split(',')[1], 'base64');
const t0 = Date.now();
const name = design === 'd1' ? 'Design1' : 'Design2';
if (what === 'front' || what === 'back') {
  const W = +(rest[0] || 2480), H = Math.round(W * 3508 / 2480);
  const d = await page.evaluate(([a, b, w, h]) => window.renderStatic(a, b, w, h), [design, what, W, H]);
  const f = path.join(OUT, `${name}_${what[0].toUpperCase() + what.slice(1)}${rest[0] ? '_preview' : ''}.png`);
  fs.writeFileSync(f, dec(d)); console.log('wrote', f, (Date.now() - t0) / 1000 + 's');
} else if (what === 'frames') {
  const len = await page.evaluate(([a]) => window.videoInit(a, 1080, 1920), [design]);
  console.log('prep', (Date.now() - t0) / 1000);
  for (const t of rest.map(Number)) { const d = await page.evaluate((t) => window.videoFrame(t), t); fs.writeFileSync(path.join(OUT, `${design}_f${t}.jpg`), dec(d)); }
} else if (what === 'video') {
  const fps = 30;
  const len = await page.evaluate(([a]) => window.videoInit(a, 1080, 1920), [design]);
  console.log('prep', (Date.now() - t0) / 1000, 'len', len);
  const f = path.join(OUT, `${name}_Video.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '96k', f], { stdio: ['pipe', 'inherit', 'inherit'] });
  const N = Math.round(len * fps);
  for (let i = 0; i < N; i++) {
    const d = await page.evaluate((t) => window.videoFrame(t), i / fps);
    if (!ff.stdin.write(dec(d))) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log('frame', i, '/', N, (Date.now() - t0) / 1000 + 's');
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  console.log('wrote', f, (Date.now() - t0) / 1000 + 's');
}
await browser.close(); srv.close();

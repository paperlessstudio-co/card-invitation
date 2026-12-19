// Renders one Studio Manager render job: the order's card (PNG) and/or video (MP4) from the design's production
// template in public/studio-tpl/<CODE>/, then uploads them back to the website. No AI: the card text was filled
// from the order form by rules and checked/edited by the studio (src/order/cardfill.ts, cloudflare/production.ts).
//
//   node production/render.mjs "<job link from the Studio Manager>"
//
// Needs Node 20+, Playwright's Chromium and ffmpeg. Runs on GitHub Actions (production/github-workflow.yml) or any
// computer. The job link is signed and expires after 3 hours; it is the only input. Nothing about the order is
// written to the repository or printed to the log (only the job id and progress).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, statSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MAX_BYTES = 24 * 1024 * 1024; // the website stores files up to 25 MB

const link = process.argv[2] || process.env.JOB;
if (!link || !/^https?:\/\/[^/]+\/api\/render\/[A-Za-z0-9_-]{16}\/\d+\/[A-Za-z0-9_-]+$/.test(link)) {
  console.error('Usage: node production/render.mjs "<job link>"');
  process.exit(2);
}

const run = (cmd, args) => new Promise((resolve, reject) => {
  const p = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let err = ''; p.stderr.on('data', (d) => { err += d; });
  p.on('close', (c) => (c === 0 ? resolve() : reject(new Error(`${cmd} failed: ${err.slice(-400)}`))));
});

async function call(url, init = {}) {
  const r = await fetch(url, init);
  if (!r.ok) throw new Error(`${init.method || 'GET'} ${new URL(url).pathname.split('/').slice(0, 4).join('/')}… answered ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r;
}

/** The draft mark: a small pill at the bottom centre, as on the earlier order drafts. Not on finals. */
async function addWatermark(page, text, { fontPx, bottomPx }) {
  if (!text) return;
  await page.evaluate(([text, fontPx, bottomPx]) => {
    const d = document.createElement('div');
    d.id = 'ps-watermark'; d.textContent = text;
    Object.assign(d.style, {
      position: 'fixed', left: '50%', bottom: bottomPx + 'px', transform: 'translateX(-50%)', zIndex: 2147483647,
      fontFamily: "'Jost', sans-serif", fontWeight: 400, fontSize: fontPx + 'px', letterSpacing: '.18em',
      color: 'rgba(255,248,236,.82)', background: 'rgba(40,10,16,.30)', padding: `${fontPx * 0.35}px ${fontPx * 1.1}px`,
      borderRadius: fontPx * 2 + 'px', whiteSpace: 'nowrap', pointerEvents: 'none', opacity: 0.78,
    });
    document.body.appendChild(d);
  }, [text, fontPx, bottomPx]);
}

// Templates are served to the page from disk at http://template.local/ (not file://), so they can read their own
// fonts and pictures (bake.js draws the pictures that carry names, e.g. W05's wax seal).
const TPL_ROOT = join(ROOT, 'public', 'studio-tpl');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
async function openTemplate(browser, job, file, size) {
  const page = await browser.newPage({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: size.scale });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.route('http://template.local/**', (route) => {
    const f = join(TPL_ROOT, decodeURIComponent(new URL(route.request().url()).pathname));
    if (!f.startsWith(TPL_ROOT) || !existsSync(f)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ body: readFileSync(f), contentType: TYPES[extname(f)] || 'application/octet-stream' });
  });
  await page.addInitScript((o) => { window.ORDER = o; }, { card: job.card });
  await page.goto(`http://template.local/${job.design}/${file}`);
  return { page, errors };
}
const SIZE = { card: { w: 1080, h: 1920, scale: 1 }, video: { w: 720, h: 1280, scale: 1.5 } }; // W04, before sizes were sent

async function renderCard(browser, job, tplDir, out) {
  const size = job.size?.card ?? SIZE.card;
  const { page, errors } = await openTemplate(browser, job, 'static.html', size);
  await page.evaluate(() => window.READY);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  if (errors.length) throw new Error(`Card template error: ${errors[0]}`);
  const k = size.w / 1080; // the mark is the same share of the picture on every design
  await addWatermark(page, job.watermark, { fontPx: 19 * k, bottomPx: 30 * k });
  await page.waitForTimeout(200);
  await page.screenshot({ path: out });
  await page.close();
}

async function renderVideo(browser, job, tplDir, work, out) {
  const size = job.size?.video ?? SIZE.video;
  const { page, errors } = await openTemplate(browser, job, 'video.html', size);
  await page.evaluate(() => window.READY);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  if (errors.length) throw new Error(`Video template error: ${errors[0]}`);
  // PS_RENDER_SECONDS: render only the first seconds (quick checks in scripts/e2e-orders.mjs).
  const duration = Math.min(await page.evaluate(() => window.DURATION), Number(process.env.PS_RENDER_SECONDS) || Infinity);
  const kv = size.w / 720;
  await addWatermark(page, job.watermark, { fontPx: 12.5 * kv, bottomPx: 20 * kv });

  // Music: the customer's song uploaded by the studio, else the design's own music from its catalogue preview.
  const audio = join(work, 'music.m4a');
  let src = null;
  if (job.music) {
    const r = await fetch(job.music);
    if (r.ok) { src = join(work, 'upload.bin'); writeFileSync(src, Buffer.from(await r.arrayBuffer())); }
  }
  if (!src) {
    const preview = join(ROOT, 'public', 'portfolio', job.design, 'preview.mp4');
    if (existsSync(preview)) src = preview;
  }
  if (src) {
    // Loop if the song is shorter than the video, cut to length, fade out over the last 2 seconds.
    await run('ffmpeg', ['-y', '-v', 'error', '-stream_loop', '-1', '-i', src, '-vn', '-t', String(duration),
      '-af', `afade=t=in:d=0.3,afade=t=out:st=${Math.max(0, duration - 2)}:d=2`, '-c:a', 'aac', '-b:a', '160k', audio]);
  }

  const fps = 30, frames = Math.round(duration * fps);
  const encode = async (crf) => {
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      ...(src ? ['-i', audio] : []),
      '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart',
      ...(src ? ['-c:a', 'copy', '-shortest'] : []), out], { stdio: ['pipe', 'ignore', 'inherit'] });
    const closed = new Promise((resolve, reject) => ff.on('close', (c) => (c === 0 ? resolve() : reject(new Error('ffmpeg could not encode the video')))));
    for (let i = 0; i < frames; i++) {
      await page.evaluate((t) => window.render(t), i / fps);
      const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % 300 === 0) console.log(`  video frame ${i}/${frames}`);
    }
    ff.stdin.end();
    await closed;
  };
  await encode(20);
  // Keep the file under the website's 25 MB limit.
  for (const crf of [23, 26, 29]) {
    if (statSync(out).size <= MAX_BYTES) break;
    console.log(`  video is ${(statSync(out).size / 1048576).toFixed(1)} MB, encoding smaller (crf ${crf})`);
    await encode(crf);
  }
  await page.close();
}

const job = await (await call(link, { headers: { accept: 'application/json' } })).json();
console.log(`Render job ${job.id}: ${job.mode}, ${job.products.join(' + ')}, design ${job.design}`);
const tplDir = join(ROOT, 'public', 'studio-tpl', job.design);
const work = mkdtempSync(join(tmpdir(), 'ps-render-'));
let browser;
try {
  if (!existsSync(join(tplDir, 'static.html'))) throw new Error(`No production template for ${job.design}.`);
  browser = await chromium.launch();
  for (const product of job.products) {
    const out = join(work, product === 'card' ? 'card.png' : 'video.mp4');
    const t0 = Date.now();
    if (product === 'card') await renderCard(browser, job, tplDir, out);
    else await renderVideo(browser, job, tplDir, work, out);
    const bytes = readFileSync(out);
    if (bytes.length > 25 * 1024 * 1024) throw new Error(`The ${product} is larger than 25 MB.`);
    await call(`${job.upload}?product=${product}`, { method: 'PUT', body: bytes, headers: { 'content-type': 'application/octet-stream' } });
    console.log(`  ${product} done in ${((Date.now() - t0) / 1000).toFixed(0)} s (${(bytes.length / 1048576).toFixed(1)} MB), uploaded`);
  }
  await call(job.done, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ok: true }) });
  console.log('Finished.');
} catch (e) {
  console.error('Render failed:', e.message);
  await fetch(job.done, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ok: false, error: String(e.message).slice(0, 400) }) }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser?.close();
  rmSync(work, { recursive: true, force: true });
}

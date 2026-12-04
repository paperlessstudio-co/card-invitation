// End-to-end browser test of the built site. Run `npm run build` first.
// Starts `vite preview`, then checks every page on desktop and mobile with Chromium.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(import.meta.dirname, '..');
const PORT = 4321, BASE = `http://localhost:${PORT}`;
const designs = JSON.parse(fs.readFileSync(path.join(root, 'src/data/designs.json'), 'utf8'));
const routes = ['/', '/collections', '/about', '/how-to-order', '/custom-design', '/contact', '/terms',
  ...[...new Set(designs.map((d) => d.collection))].map((c) => `/collections/${c}`),
  ...designs.map((d) => `/designs/${d.code.toLowerCase()}-${d.slug}`)];

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const browser = await chromium.launch();
const fails = [];
const fail = (m) => { fails.push(m); console.log('  ✗', m); };

async function checkPage(page, route, label) {
  const errs = [], bad = [];
  page.removeAllListeners();
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
  await page.goto(BASE + route, { waitUntil: 'networkidle' });
  const H = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < H; y += 700) { await page.mouse.wheel(0, 700); await page.waitForTimeout(25); }
  await page.waitForLoadState('networkidle');
  const r = await page.evaluate(() => ({
    hscroll: document.documentElement.scrollWidth > window.innerWidth + 1,
    broken: [...document.images].filter((i) => i.complete && i.currentSrc && i.naturalWidth === 0).map((i) => i.currentSrc),
    h1: document.querySelectorAll('h1').length,
    title: document.title,
  }));
  if (errs.length) fail(`${label} ${route}: console errors: ${errs.slice(0, 2).join(' | ')}`);
  if (bad.length) fail(`${label} ${route}: failed requests: ${bad.slice(0, 3).join(', ')}`);
  if (r.hscroll) fail(`${label} ${route}: horizontal scroll`);
  if (r.broken.length) fail(`${label} ${route}: broken images ${r.broken.slice(0, 2).join(', ')}`);
  if (r.h1 !== 1) fail(`${label} ${route}: expected 1 <h1>, found ${r.h1}`);
}

for (const [label, vp] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844, isMobile: true, hasTouch: true }]]) {
  console.log(`\n${label}: ${routes.length} pages`);
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch });
  const page = await ctx.newPage();
  for (const r of routes) await checkPage(page, r, label);
  await ctx.close();
}

console.log('\ninteractions');
const ictx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ictx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
await ictx.route(/threads\.(com|net)/, (r) => r.fulfill({ status: 200, body: 'threads' })); // don't hit the real site in tests
const page = await ictx.newPage();
// Search
await page.goto(BASE + '/collections', { waitUntil: 'networkidle' });
await page.fill('input[type=search]', 'E04');
await page.waitForTimeout(300);
const n1 = await page.locator('main a[href*="/designs/"]').count();
if (n1 !== 1) fail(`search E04 returned ${n1} cards`); else console.log('  ✓ search by code');
await page.fill('input[type=search]', 'aqiqah');
await page.waitForTimeout(300);
if ((await page.locator('main a[href*="/designs/a01"]').count()) !== 1) fail('search by name/occasion failed'); else console.log('  ✓ search by occasion');
// Filters
await page.goto(BASE + '/collections', { waitUntil: 'networkidle' });
const all = await page.locator('main a[href*="/designs/"]').count();
await page.click('button:has-text("Filters")');
await page.click('fieldset button:has-text("Islamic")');
await page.waitForTimeout(300);
const isl = await page.locator('main a[href*="/designs/"]').count();
if (!(isl > 0 && isl < all)) fail(`style filter: ${isl} of ${all}`); else console.log(`  ✓ style filter (${isl}/${all})`);
await page.click('fieldset button:has-text("Wedding")');
await page.waitForTimeout(300);
const islW = await page.locator('main a[href*="/designs/"]').count();
if (!(islW > 0 && islW <= isl)) fail('occasion filter'); else console.log(`  ✓ occasion + style filter (${islW})`);
if (!page.url().includes('style=Islamic')) fail('filters not reflected in URL'); else console.log('  ✓ filter state in URL');
// Sort
await page.goto(BASE + '/collections?sort=name', { waitUntil: 'networkidle' });
const names = await page.locator('main h3').allTextContents();
const sorted = [...names].sort((a, b) => a.localeCompare(b));
if (JSON.stringify(names.slice(0, 10)) !== JSON.stringify(sorted.slice(0, 10))) fail('name sort'); else console.log('  ✓ sort by name');
// Detail: colourway, WhatsApp link, video
for (const d of designs) {
  await page.goto(`${BASE}/designs/${d.code.toLowerCase()}-${d.slug}`, { waitUntil: 'networkidle' });
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.click('a:has-text("Place an Order")')]);
  if (!popup.url().startsWith('https://www.threads.com/@')) fail(`${d.code}: Place an Order did not open Threads (${popup.url()})`);
  await popup.close();
  const copiedNow = await page.evaluate(() => navigator.clipboard.readText());
  if (!copiedNow.includes(`Design code: ${d.code}`)) fail(`${d.code}: order message was not copied on tap`);
  const dlg = page.locator('[role=dialog]');
  await dlg.waitFor();
  const msg = await dlg.locator('textarea').inputValue();
  const threads = await dlg.locator('a:has-text("Message on")').getAttribute('href');
  if (!msg.includes(`Design code: ${d.code}`) || !msg.includes(`Design name: ${d.name}`)) fail(`${d.code}: order message missing design info`);
  if (!msg.includes('Colour theme:') || !msg.includes('Song (video):')) fail(`${d.code}: order message missing colour theme / song lines`);
  if (!(await page.locator('text=Colour theme & song can be changed').count())) fail(`${d.code}: colour & song note missing`);
  if (!threads?.startsWith('https://www.threads.com/')) fail(`${d.code}: order panel has no Threads link`);
  await page.keyboard.press('Escape');
  await dlg.waitFor({ state: 'detached' });
  // video slide
  await page.click('button[aria-label="Video preview"]');
  await page.click(`button[aria-label="Play ${d.name} video preview"]`);
  const v = page.locator('video');
  await v.waitFor();
  await page.waitForFunction(() => { const x = document.querySelector('main video'); return x && x.currentTime > 0.5; }, null, { timeout: 10000 }).catch(() => fail(`${d.code}: video did not play`));
  const src = await v.getAttribute('src');
  if (!src.includes(`/${d.code}/preview.mp4`)) fail(`${d.code}: wrong video ${src}`);
}
console.log(`  ✓ Place an Order opens Threads + copies the order, panel + video checked for ${designs.length} designs`);
await page.goto(`${BASE}/designs/w01-blush-rose-garden`, { waitUntil: 'networkidle' });
await page.click('button[role=radio]:has-text("Video + Image + RSVP")');
await Promise.all([page.waitForEvent('popup').then((p) => p.close()), page.click('a:has-text("Place an Order")')]);
const msg2 = await page.locator('[role=dialog] textarea').inputValue();
if (!msg2.includes('Preferred package: Video + Image + RSVP (RM30)') || !msg2.includes('Design code: W01')) fail('package not in order message'); else console.log('  ✓ package + price in order message');
await page.click('[role=dialog] button:has-text("Copy")');
const clip = await page.evaluate(() => navigator.clipboard.readText());
if (!clip.includes('W01')) fail('copy message'); else console.log('  ✓ copy message to clipboard');
await page.keyboard.press('Escape');
if (await page.locator('a[href*="wa.me"]').count()) fail('WhatsApp link still on page'); else console.log('  ✓ no WhatsApp links');
// 404
const resp = await page.goto(BASE + '/designs/not-a-design', { waitUntil: 'networkidle' });
if (!(await page.locator('text=This page has wandered off').count())) fail('404 page'); else console.log('  ✓ not-found page');
void resp;

await browser.close();
server.kill();
console.log(fails.length ? `\n✗ ${fails.length} failure(s)` : '\n✓ all checks passed');
process.exit(fails.length ? 1 : 0);

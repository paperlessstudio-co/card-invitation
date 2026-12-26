// End-to-end test of the Studio Manager (catalogue, prices, promotions) against the real Worker run locally
// (wrangler dev with an empty local database, which is filled from the built-in catalogue on first use).
// Run after `npm run build`:  npm run test:studio
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(import.meta.dirname, '..');
const PORT = 8797, BASE = `http://127.0.0.1:${PORT}`, PASSWORD = 'e2e-studio-password-1';
const state = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-studio-'));
const SHOTS = process.env.SHOTS || '';

let failures = 0, browser;
const ok = (cond, msg) => { if (cond) console.log('  ✓', msg); else { failures++; console.log('  ✗', msg); } };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (await fetch(BASE + '/').then(() => true, () => false)) { console.error(`Port ${PORT} is already in use.`); process.exit(1); }
const server = spawn('npx', ['wrangler', 'dev', '--port', String(PORT), '--ip', '127.0.0.1', '--persist-to', state, '--var', `ADMIN_PASSWORD:${PASSWORD}`, '--log-level', 'warn', '--test-scheduled'],
  { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
let log = '';
server.stdout.on('data', (d) => (log += d)); server.stderr.on('data', (d) => (log += d));
const stop = () => { try { process.kill(-server.pid, 'SIGTERM'); } catch { /* gone */ } fs.rmSync(state, { recursive: true, force: true }); };

// A tiny API client with the admin cookie (the same calls the Studio Manager makes).
let cookie = '';
const api = async (p, body, method = body === undefined ? 'GET' : 'POST') => {
  const r = await fetch(BASE + p, { method, headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, data };
};
const publicCat = async () => (await fetch(BASE + '/api/catalogue')).json();
// The website keeps its copy of the catalogue for up to 10 seconds per server copy; wait until a change shows.
async function until(test, label, ms = 15000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await test()) return true; await sleep(500); }
  console.log('    (timed out waiting for: ' + label + ')');
  return false;
}

try {
  for (let i = 0; i < 120; i++) { try { if ((await fetch(BASE + '/')).ok) break; } catch { /* not yet */ } await sleep(500); }

  /* ---------- security ---------- */
  console.log('Security');
  for (const [m, p] of [['GET', '/api/admin/catalogue'], ['GET', '/api/admin/overview'], ['GET', '/api/admin/finance'], ['GET', '/api/admin/customers'], ['POST', '/api/admin/designs'], ['POST', '/api/admin/pricing'], ['POST', '/api/admin/promotions'], ['POST', '/api/admin/media?kind=image'], ['GET', '/api/admin/catalogue/preview']]) {
    const r = await fetch(BASE + p, { method: m, headers: { 'content-type': 'application/json' }, body: m === 'POST' ? '{}' : undefined });
    ok(r.status === 401, `${m} ${p} needs the admin login (${r.status})`);
  }
  const evil = await fetch(BASE + '/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example' }, body: JSON.stringify({ password: PASSWORD }) });
  ok(evil.status === 403, 'sign-in from another website is refused');
  ok((await fetch(BASE + '/media/..%2F..%2Fsecret.webp')).status === 404, 'media paths cannot escape their folder');
  const login = await fetch(BASE + '/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: PASSWORD }) });
  cookie = (login.headers.get('set-cookie') || '').split(';')[0];
  ok(login.ok && cookie.startsWith('ps_admin='), 'API sign-in works');

  /* ---------- the existing catalogue moved safely ---------- */
  console.log('Catalogue migration');
  const cat0 = await api('/api/admin/catalogue');
  const seed = JSON.parse(fs.readFileSync(path.join(root, 'src/data/designs.json'), 'utf8'));
  const seedList = Array.isArray(seed) ? seed : seed.designs;
  ok(cat0.data.designs.length === seedList.filter((d) => d.kind === 'portfolio').length || cat0.data.designs.length === seedList.length, `all ${cat0.data.designs.length} existing designs are in the database`);
  ok(cat0.data.designs.every((d) => d.status === 'published'), 'every existing design is published');
  ok(cat0.data.categories.map((c) => c.slug).join() === 'wedding,engagement,birthday,baby-family', 'the 4 categories, in order');
  const std = Object.fromEntries(cat0.data.pricing.packages.map((p) => [p.id, p.price]));
  ok(std.image === 8 && std.video === 12 && std['video-image'] === 15, 'standard prices kept: RM8 / RM12 / RM15');
  ok(cat0.data.pricing.addons.find((a) => a.id === 'rsvp').price === 15 && cat0.data.pricing.addons.find((a) => a.id === 'pdf').price === 2, 'add-ons kept: RSVP +RM15, PDF +RM2');
  const w02 = cat0.data.designs.find((d) => d.code === 'W02');
  ok(w02.price?.image === 10 && w02.price?.video === 15 && w02.price?.['video-image'] === 20, 'W02 keeps its own prices RM10 / RM15 / RM20');
  const combo0 = cat0.data.promotions.find((p) => p.id === 'combo-special');
  ok(combo0 && combo0.enabled && combo0.value === 10 && combo0.state === 'active', 'Combo Special RM10 is ON, as on the live site');

  /* ---------- browser: sign in ---------- */
  browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  page.on('dialog', (d) => d.accept());
  const toast = (t) => page.getByRole('status').filter({ hasText: t }).first().waitFor({ timeout: 10000 });
  const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); };

  console.log('Sign in & overview');
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle' });
  await page.fill('#pw', PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByTestId('overview-stats').waitFor();
  ok(true, 'Studio Manager opens on the overview');
  await shot(page, 'overview-desktop');

  /* ---------- category ---------- */
  console.log('Categories');
  await page.goto(BASE + '/admin?view=catalogue', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /^Categories/ }).click();
  await page.getByRole('button', { name: '+ Aqiqah' }).click();
  const dlg = page.getByRole('dialog');
  ok((await dlg.getByLabel('Code letters').inputValue()) === 'AQ', 'Aqiqah suggested with code AQ');
  await dlg.getByLabel('Short description').fill('Aqiqah & doa selamat');
  await dlg.getByLabel('Status').selectOption('published');
  await page.getByTestId('save-category').click();
  await toast('Category added');
  ok(await page.getByTestId('category-list').getByText('Aqiqah', { exact: true }).waitFor({ timeout: 8000 }).then(() => true, () => false), 'Aqiqah category added');
  const dup = await api('/api/admin/categories', { category: { name: 'aqiqah', code: 'AX' } });
  ok(dup.status === 422, 'a second “Aqiqah” category is refused');

  /* ---------- add a design with pictures and video ---------- */
  console.log('Add design');
  await page.getByRole('button', { name: /^Designs/ }).click();
  await page.getByTestId('add-design').click();
  await dlg.getByLabel('Category', { exact: true }).selectOption('aqiqah');
  ok((await dlg.getByLabel('Design code').inputValue()) === 'AQ01', 'code AQ01 suggested for the new category');
  await dlg.getByLabel('Design code').fill('W01');
  ok(await dlg.getByText('W01 is already used by another design.').isVisible(), 'a used code is flagged');
  await dlg.getByLabel('Design code').fill('AQ01');
  // Type key by key like a person (fill() pastes in one go and missed the bug where focus left the field after
  // each letter, so only the first character stayed).
  await dlg.getByLabel('Design name').click();
  await dlg.getByLabel('Design name').pressSequentially('Aqiqah Test Bloom', { delay: 20 });
  ok(await dlg.getByLabel('Design name').inputValue() === 'Aqiqah Test Bloom', 'typing in the design editor keeps every letter');
  ok(await dlg.getByLabel('Design name').evaluate((el) => el === document.activeElement), 'the field keeps focus while typing');
  await dlg.getByLabel('Event type').fill('Majlis Aqiqah');
  await dlg.getByLabel('Short description (on cards)').fill('Soft sage florals for a little one');
  await dlg.getByLabel('Theme').fill('Sage floral');
  await page.getByTestId('cover-input').setInputFiles(path.join(root, 'public/portfolio/W01/invitation.webp'));
  await dlg.getByRole('img', { name: 'Cover' }).waitFor({ timeout: 20000 });
  ok(true, 'cover picture uploaded (resized in the browser)');
  await page.getByTestId('pages-input').setInputFiles([path.join(root, 'public/portfolio/W01/invitation-sm.webp')]);
  await dlg.getByRole('img', { name: 'Page 2' }).waitFor({ timeout: 20000 });
  ok(true, 'extra page uploaded');
  await page.getByTestId('video-input').setInputFiles(path.join(root, 'public/portfolio/E01/preview.mp4'));
  await dlg.getByRole('button', { name: 'Replace video' }).waitFor({ timeout: 30000 });
  ok(true, 'preview video uploaded');
  const coverSrc = await dlg.getByRole('img', { name: 'Cover' }).getAttribute('src');
  const coverRes = await fetch(BASE + coverSrc);
  ok(coverRes.ok && /image\/(webp|jpeg)/.test(coverRes.headers.get('content-type')), `uploaded picture is served (${coverRes.headers.get('content-type')})`);
  await dlg.getByText('Custom prices for this design').click();
  await dlg.getByRole('textbox', { name: 'Digital Invitation Bundle' }).fill('18');
  await dlg.getByRole('button', { name: 'Save as draft' }).click();
  await toast('Saved as a draft');
  ok(!(await publicCat()).designs.some((d) => d.code === 'AQ01'), 'a draft is not on the website');
  ok((await fetch(BASE + '/designs/aq01-test-bloom')).status === 404, 'draft design page is 404 for customers');

  // Preview on website (signed in) shows the draft.
  const prev = await ctx.newPage();
  await prev.goto(BASE + '/designs/aq01-test-bloom?preview=1', { waitUntil: 'networkidle' });
  ok(await prev.getByRole('heading', { name: 'Aqiqah Test Bloom' }).first().isVisible({ timeout: 8000 }).catch(() => false) || await prev.getByText('Aqiqah Test Bloom').first().isVisible(), 'preview shows the draft before publishing');
  await prev.close();

  console.log('Publish');
  await page.getByTestId('save-publish').click();
  await toast('published on the website');
  ok(await until(async () => (await publicCat()).designs.some((d) => d.code === 'AQ01'), 'AQ01 public'), 'published design is in the website catalogue');
  const pub = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const cust = await pub.newPage();
  cust.on('pageerror', (e) => errors.push('customer: ' + e.message));
  const res = await cust.goto(BASE + '/designs/aq01-test-bloom', { waitUntil: 'networkidle' });
  ok(res.status() === 200, 'new design page works on the website (200)');
  ok(await cust.getByText('Aqiqah Test Bloom').first().isVisible(), 'customer sees the new design');
  const body = await cust.locator('main').innerText();
  ok(/RM18/.test(body) && /RM10/.test(body), 'its own Combo price RM18 is shown crossed out next to the promo RM10');
  await cust.goto(BASE + '/collections/aqiqah', { waitUntil: 'networkidle' });
  ok(await cust.getByText('Aqiqah Test Bloom').first().isVisible(), 'new category page lists the design');
  const sitemap = await (await fetch(BASE + '/sitemap.xml')).text();
  ok(sitemap.includes('/designs/aq01-test-bloom') && sitemap.includes('/collections/aqiqah'), 'sitemap includes the new design and category');

  // Colour options (owner, 2026-12-13): added in the editor with their own pictures; customers can pick them.
  console.log('Colour options');
  await dlg.getByTestId('add-colour-option').click();
  const opt = dlg.getByTestId('colour-options').locator('li[data-option="0"]');
  await page.getByTestId('save-design').click();
  ok(await page.getByRole('alert').filter({ hasText: 'Colour option 1 needs a name.' }).first().waitFor({ timeout: 8000 }).then(() => true, () => false), 'a colour option without a name is refused');
  await opt.getByLabel('Colour name customers see').fill('Blush Pink Test');
  await opt.getByRole('button', { name: '+ Add colour', exact: true }).click();
  await page.getByTestId('option-cover-input-0').setInputFiles(path.join(root, 'public/portfolio/W01/themes/sage-and-ivory/invitation.webp'));
  await opt.getByRole('img', { name: 'Blush Pink Test cover' }).waitFor({ timeout: 20000 });
  await page.getByTestId('option-pages-input-0').setInputFiles([path.join(root, 'public/portfolio/W01/invitation-sm.webp')]);
  await opt.getByRole('img', { name: 'Blush Pink Test page 2' }).waitFor({ timeout: 20000 });
  ok(true, 'colour option pictures uploaded (main picture + a page)');
  await page.getByTestId('save-design').click();
  await toast('Changes saved');
  const theme = async () => (await publicCat()).designs.find((d) => d.code === 'AQ01')?.colourThemes?.find((t) => t.name === 'Blush Pink Test');
  ok(await until(async () => !!(await theme())?.image, 'theme public'), 'the colour option is on the website');
  const th = await theme();
  ok(/^media\//.test(th.image) && th.pages?.length === 1 && th.swatches.length === 1, `with its picture, 1 page and swatch (${JSON.stringify(th)})`);
  await cust.goto(BASE + '/designs/aq01-test-bloom', { waitUntil: 'networkidle' });
  await cust.locator('label', { has: cust.locator('input[value="Blush Pink Test"]') }).first().click();
  ok(await cust.locator('img[alt*="Blush Pink Test"]').first().waitFor({ timeout: 8000 }).then(() => true, () => false), 'customer picks the colour and the big preview switches to its picture');
  const order = await api('/api/orders/draft', { order: { type: 'catalogue', you: { name: 'Test Buyer', phone: '0123456780', threads: '@test.buyer' }, design: { code: 'AQ01', colour: 'Blush Pink Test' }, pkg: 'image', addons: [],
    ev: { type: 'Aqiqah', main: 'Baby Aisyah', date: inDays(40), time: '11 am', venue: 'Rumah, Shah Alam', need: inDays(20) } } });
  ok(order.status === 200, `the new colour can be ordered (${order.status} ${JSON.stringify(order.data.fields ?? '')})`);
  // Remove it again.
  await opt.getByRole('button', { name: 'Remove', exact: true }).click();
  await page.getByTestId('save-design').click();
  await toast('Changes saved');
  ok(await until(async () => !(await theme()), 'theme removed'), 'removed colour option leaves the website');
  // Existing designs keep their colour options when saved from the new editor.
  const w01 = async () => (await api('/api/admin/catalogue')).data.designs.find((d) => d.code === 'W01').colourThemes.map(({ name, palette, swatches, image, thumb, pages }) => ({ name, palette, swatches, image, thumb, pages: (pages ?? []).map((x) => x.image) }));
  const before = JSON.stringify(await w01());
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await page.locator('li[data-code="W01"]').getByRole('button', { name: 'Edit' }).click();
  await dlg.getByTestId('colour-options').locator('li[data-option="1"]').waitFor({ timeout: 8000 }).catch(() => {});
  ok(await dlg.getByTestId('colour-options').locator('li[data-option]').count() === 2 && await dlg.getByLabel('Colour name customers see').first().inputValue() === 'Sage & Ivory', 'W01 shows its 2 colour options in the editor');
  await page.getByTestId('save-design').click();
  await toast('Changes saved');
  ok(JSON.stringify(await w01()) === before, 'saving W01 keeps its colour options exactly as they were');
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await page.locator('li[data-code="AQ01"]').getByRole('button', { name: 'Edit' }).click();

  // Ordering it: the server prices it from the live catalogue.
  const draft = await api('/api/orders/draft', { order: { type: 'catalogue', you: { name: 'Test Buyer', phone: '0123456780', threads: '@test.buyer' }, design: { code: 'AQ01' }, pkg: 'video-image', addons: [],
    ev: { type: 'Aqiqah', main: 'Baby Aisyah', date: inDays(40), time: '11 am', venue: 'Rumah, Shah Alam', need: inDays(20) } } });
  ok(draft.status === 200 && draft.data.total === 10 && draft.data.original === 18 && draft.data.discount === 8, `order form total RM10 (normal RM18, saving RM8): got ${JSON.stringify([draft.data.total, draft.data.original, draft.data.discount])}`);

  console.log('Unpublish');
  await page.getByRole('dialog').getByRole('button', { name: 'Unpublish' }).click();
  await toast('unpublished');
  ok(await until(async () => !(await publicCat()).designs.some((d) => d.code === 'AQ01'), 'AQ01 hidden'), 'unpublished design leaves the website');
  ok((await fetch(BASE + '/designs/aq01-test-bloom')).status === 404, 'its page is 404 again');
  const blocked = await api('/api/orders/draft', { order: { type: 'catalogue', you: { name: 'Test Buyer', phone: '0123456780', threads: '@test.buyer' }, design: { code: 'AQ01' }, pkg: 'video-image', addons: [],
    ev: { type: 'Aqiqah', main: 'Baby Aisyah', date: inDays(40), time: '11 am', venue: 'Rumah, Jalan 3, Shah Alam', need: inDays(20) } } });
  ok(blocked.status === 422 && Object.keys(blocked.data.fields ?? {}).every((k) => k.startsWith("design")), `an unpublished design cannot be ordered (${JSON.stringify(blocked.data.fields ?? blocked.data.error)})`);
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();

  /* ---------- prices ---------- */
  console.log('Prices');
  const p1 = await api('/api/admin/pricing', { packages: { image: 9, video: 12, 'video-image': 15 }, addons: { rsvp: 15, pdf: 2 }, custom: {}, customFrom: 25 });
  ok(p1.status === 409 && p1.data.confirm && p1.data.changes.some((c) => /RM8 → RM9/.test(c)), 'changing a standard price asks for a yes first');
  ok((await api('/api/admin/catalogue')).data.pricing.packages.find((p) => p.id === 'image').price === 8, 'nothing changed before the yes');
  const p2 = await api('/api/admin/pricing', { packages: { image: 9, video: 12, 'video-image': 15 }, addons: { rsvp: 15, pdf: 2 }, custom: {}, customFrom: 25, confirmPrices: true });
  ok(p2.status === 200 && (await api('/api/admin/catalogue')).data.pricing.packages.find((p) => p.id === 'image').price === 9, 'after the yes, Static Image is RM9');
  ok(await until(async () => (await publicCat()).pricing.packages.find((p) => p.id === 'image').price === 9, 'price on site'), 'the website uses the new price');
  await api('/api/admin/pricing', { packages: { image: 8, video: 12, 'video-image': 15 }, addons: { rsvp: 15, pdf: 2 }, custom: {}, customFrom: 25, confirmPrices: true });

  /* ---------- an order placed during the promotion ---------- */
  console.log('Combo Special RM10 ON/OFF');
  const up = await fetch(BASE + '/api/uploads?kind=receipt', { method: 'POST', body: PNG, headers: { 'x-file-name': 'r.png' } }).then((r) => r.json());
  const d1 = await api('/api/orders/draft', { order: { type: 'catalogue', you: { name: 'Promo Buyer', phone: '0123456781', threads: '@promo.buyer' }, design: { code: 'W01' }, pkg: 'video-image', addons: ['rsvp'],
    ev: { type: 'Kahwin / Wedding', bride: 'Ana', groom: 'Ali', date: inDays(50), time: '12 pm', venue: 'Dewan Seri Melati, Shah Alam', need: inDays(30) } } });
  if (d1.status !== 200) console.log('    draft answer:', d1.status, JSON.stringify(d1.data));
  ok(d1.data.total === 25 && d1.data.original === 30 && d1.data.discount === 5, `W01 Combo + RSVP during the promo: RM25 (normal RM30): got ${JSON.stringify([d1.data.total, d1.data.original, d1.data.discount])}`);
  const s1 = await api('/api/orders/submit', { ref: d1.data.ref, token: d1.data.token, receipt: up.id, terms: true });
  ok(s1.status === 200, 'promo order submitted');

  await page.goto(BASE + '/admin?view=promotions', { waitUntil: 'networkidle' });
  await shot(page, 'promotions-desktop');
  const sw = page.getByTestId('combo-toggle').getByRole('switch');
  ok((await sw.getAttribute('aria-checked')) === 'true', 'Combo Special switch shows ON');
  await sw.click();
  await toast('Normal prices are back');
  ok(await until(async () => (await sw.getAttribute('aria-checked')) === 'false', 'switch OFF'), 'one tap switches it OFF');
  ok(await until(async () => (await publicCat()).promotions.length === 0, 'promo off on site'), 'the website has no promotion running');
  await cust.goto(BASE + '/collections/wedding', { waitUntil: 'networkidle' });
  ok(await cust.getByTestId('card-promo').count() === 0 && await cust.getByTestId('promo-banner').count() === 0, 'cards and banner show normal prices again');
  ok((await api('/api/admin/catalogue')).data.pricing.packages.find((p) => p.id === 'video-image').price === 15, 'the original Combo price RM15 was never changed');
  const d2 = await api('/api/orders/draft', { order: { type: 'catalogue', you: { name: 'Late Buyer', phone: '0123456782', threads: '@late.buyer' }, design: { code: 'W01' }, pkg: 'video-image', addons: [],
    ev: { type: 'Kahwin / Wedding', bride: 'Ana', groom: 'Ali', date: inDays(50), time: '12 pm', venue: 'Dewan Seri Melati, Shah Alam', need: inDays(30) } } });
  ok(d2.data.total === 15 && d2.data.discount === 0, 'with the promotion OFF the order form charges RM15');
  const kept = await api(`/api/admin/orders/${d1.data.ref}`);
  ok(kept.data.order.total === 25 && kept.data.order.original_total === 30 && kept.data.order.promotions[0]?.name === 'Bundle Special', 'the order placed during the promo keeps RM25 and its promotion');

  await sw.click();
  await toast('promo price now');
  ok(await until(async () => (await publicCat()).promotions.some((p) => p.id === 'combo-special'), 'promo back'), 'switched ON again');
  await cust.goto(BASE + '/collections/wedding', { waitUntil: 'networkidle' });
  ok(await cust.getByTestId('card-promo').first().isVisible() && /RM10/.test(await cust.getByTestId('card-promo').first().innerText()), 'cards show the Combo RM10 promo again');
  const page2 = await cust.goto(BASE + '/designs/w01-blush-rose-garden', { waitUntil: 'networkidle' });
  ok(page2.status() === 200 && /RM15/.test(await cust.locator('main').innerText()), 'design page shows the normal RM15 crossed out');

  /* ---------- custom promotion: dates, expiry, no stacking ---------- */
  console.log('Custom promotions');
  const endSoon = new Date(Date.now() + 6000).toISOString();
  const fp = await api('/api/admin/promotions', { promotion: { name: 'Flash Static', badge: 'Flash', type: 'percent', value: 50, scope: 'designs', designs: ['W01'], packages: ['image'], endAt: endSoon }, enabled: true });
  ok(fp.status === 200, 'percentage promotion created');
  const sched = await api('/api/admin/promotions', { promotion: { name: 'Raya Later', type: 'amount', value: 3, scope: 'all', startAt: new Date(Date.now() + 7 * 86400_000).toISOString() }, enabled: true });
  const states = (await api('/api/admin/catalogue')).data.promotions;
  ok(states.find((p) => p.id === sched.data.id)?.state === 'scheduled', 'a future promotion is Scheduled, not live');
  ok(await until(async () => (await publicCat()).promotions.some((p) => p.id === fp.data.id), 'flash live'), 'the flash promotion is live');
  const d3 = await api('/api/orders/draft', { order: { type: 'catalogue', you: { name: 'Flash Buyer', phone: '0123456783', threads: '@flash.buyer' }, design: { code: 'W01' }, pkg: 'image', addons: [],
    ev: { type: 'Kahwin / Wedding', bride: 'Ana', groom: 'Ali', date: inDays(50), time: '12 pm', venue: 'Dewan Seri Melati, Shah Alam', need: inDays(30) } } });
  ok(d3.data.total === 4, `50% off Static Image RM8 = RM4 (got RM${d3.data.total})`);
  const d4 = await api('/api/orders/draft', { order: { type: 'catalogue', you: { name: 'Flash Buyer', phone: '0123456783', threads: '@flash.buyer' }, design: { code: 'W01' }, pkg: 'video-image', addons: [],
    ev: { type: 'Kahwin / Wedding', bride: 'Ana', groom: 'Ali', date: inDays(50), time: '12 pm', venue: 'Dewan Seri Melati, Shah Alam', need: inDays(30) } } });
  ok(d4.data.total === 10, 'the flash promotion does not touch the Combo (still RM10, no stacking)');
  await sleep(6500);
  const d5 = await api('/api/orders/draft', { order: { type: 'catalogue', you: { name: 'Flash Buyer', phone: '0123456783', threads: '@flash.buyer' }, design: { code: 'W01' }, pkg: 'image', addons: [],
    ev: { type: 'Kahwin / Wedding', bride: 'Ana', groom: 'Ali', date: inDays(50), time: '12 pm', venue: 'Dewan Seri Melati, Shah Alam', need: inDays(30) } } });
  ok(d5.data.total === 8, 'after its end time the order form is back to RM8 straight away');
  await fetch(BASE + '/__scheduled?cron=23+*+*+*+*');
  await sleep(1000);
  const after = (await api('/api/admin/catalogue')).data.promotions.find((p) => p.id === fp.data.id);
  ok(after && !after.enabled, 'the hourly check switched the ended promotion OFF');
  const acts = (await api('/api/admin/activity?area=promotions')).data.activity;
  ok(acts.some((a) => /Flash Static.*ended automatically/.test(a.message)), 'activity log records the automatic end');
  const onAgain = await api(`/api/admin/promotions/${fp.data.id}/state`, { action: 'on' });
  ok(onAgain.status === 422, 'an ended promotion cannot be switched back on without new dates');
  ok((await api(`/api/admin/promotions/${sched.data.id}/state`, { action: 'archive' })).status === 200, 'promotion archived');

  /* ---------- the studio’s log ---------- */
  const all = (await api('/api/admin/activity')).data.activity.map((a) => a.message).join('\n');
  ok(/Design AQ01 .*created/.test(all) && /Standard prices changed/.test(all) && /Bundle Special.*OFF/.test(all), 'design, price and promotion changes are in the activity log');

  /* ---------- daily helpers ---------- */
  console.log('Sub-categories');
  const subsAt = async (slug) => (await api('/api/admin/catalogue')).data.categories.find((c) => c.slug === slug).subs ?? [];
  const designAt = async (code) => (await api('/api/admin/catalogue')).data.designs.find((d) => d.code === code);
  ok(cat0.data.categories.find((c) => c.slug === 'wedding').subs.map((x) => x.slug).join() === 'floral,fairy-tale,traditional,elegant', 'Wedding starts with Floral, Fairy Tale, Traditional, Elegant');
  ok(['W01:floral', 'W02:fairy-tale', 'W03:fairy-tale', 'W04:traditional', 'W05:floral', 'W06:elegant', 'E06:satin-and-ribbon', 'B02:boys', 'A03:baby-shower'].every((x) => { const [c, sb] = x.split(':'); return cat0.data.designs.find((d) => d.code === c)?.sub === sb; }), 'existing designs placed in their sub-categories');
  const fairy = await fetch(BASE + '/collections/wedding/fairy-tale');
  const fairyHtml = await fairy.text();
  ok(fairy.status === 200 && /<title>Fairy Tale Wedding Invitations/.test(fairyHtml), 'Wedding → Fairy Tale has its own page');
  ok((await fetch(BASE + '/collections/wedding/no-such-group')).status === 404, 'an unknown sub-category is 404');
  ok((await (await fetch(BASE + '/sitemap.xml')).text()).includes('/collections/wedding/fairy-tale'), 'sub-category pages are in the sitemap');

  await page.goto(BASE + '/admin?view=catalogue', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /^Categories/ }).click();
  ok(await page.getByTestId('category-list').getByText(/Sub-categories: Floral · Fairy Tale/).isVisible(), 'the category list shows the sub-categories');
  await page.getByTestId('subs-wedding').click();
  const sdlg = page.getByRole('dialog');
  ok(await sdlg.getByTestId('sub-list').locator('li').count() === 4, 'Wedding sub-category editor lists 4');
  await page.getByTestId('add-sub').click();
  await sdlg.getByTestId('sub-list').locator('li').last().getByLabel('Name').fill('Royal Garden');
  await sdlg.getByTestId('sub-list').locator('li').last().getByLabel(/Short description/).fill('Palace gardens and gold gates.');
  await page.getByTestId('save-subs').click();
  await toast('Sub-categories saved');
  let ws = await subsAt('wedding');
  ok(ws.length === 5 && ws[4].slug === 'royal-garden' && ws[4].intro === 'Palace gardens and gold gates.', 'new sub-category “Royal Garden” added');
  await sdlg.getByTestId('sub-designs').locator('[data-code="W06"]').getByRole('combobox').selectOption('royal-garden');
  await toast('W06 moved to Royal Garden');
  ok((await designAt('W06')).sub === 'royal-garden', 'W06 moved into Royal Garden');
  ok(await until(async () => (await publicCat()).designs.find((d) => d.code === 'W06')?.sub === 'royal-garden', 'website shows W06 in Royal Garden'), 'the website sees the move');
  ok((await fetch(BASE + '/collections/wedding/royal-garden')).status === 200, '/collections/wedding/royal-garden is live');
  await sdlg.getByRole('button', { name: 'Close' }).first().click().catch(() => page.keyboard.press('Escape'));

  // The design editor has a Sub-category choice, limited to the design's category.
  await page.getByRole('button', { name: /^Designs/ }).click();
  await page.getByTestId('design-list').locator('[data-code="W01"]').getByRole('button', { name: 'Edit' }).click();
  const edlg = page.getByRole('dialog');
  const subSel = edlg.getByLabel('Sub-category', { exact: true });
  ok((await subSel.inputValue()) === 'floral', 'W01 editor shows Sub-category: Floral');
  ok(!(await subSel.locator('option').allTextContents()).some((t) => /Satin/.test(t)), 'only Wedding sub-categories are offered');
  await subSel.selectOption('elegant');
  await page.getByTestId('save-design').click();
  await toast('Changes saved');
  ok((await designAt('W01')).sub === 'elegant', 'W01 saved into Elegant');
  ok((await api('/api/admin/designs/W01/sub', { sub: 'floral' })).status === 200 && (await designAt('W01')).sub === 'floral', 'and back to Floral');
  await page.keyboard.press('Escape');

  // Rename, re-order, hide, delete (API, as the editor sends it).
  ws = await subsAt('wedding');
  const keep = ws.map(({ slug, name, intro, status }) => ({ slug, name, intro, status }));
  ok((await api('/api/admin/categories/wedding/subs', { subs: [...keep, { name: 'floral' }] })).status === 422, 'two sub-categories with the same name are refused');
  ok((await api('/api/admin/categories/wedding/subs', { subs: [...keep, { name: ' ' }] })).status === 422, 'a sub-category needs a name');
  ok((await api('/api/admin/designs/W02/sub', { sub: 'girls' })).status === 422, 'a design can’t go into another category’s sub-category');
  const renamed = [keep[4], ...keep.slice(0, 4)].map((x) => (x.slug === 'royal-garden' ? { ...x, name: 'Royal Gardens', status: 'hidden' } : x));
  ok((await api('/api/admin/categories/wedding/subs', { subs: renamed })).status === 200, 'renamed, moved first and hidden');
  ws = await subsAt('wedding');
  ok(ws[0].slug === 'royal-garden' && ws[0].name === 'Royal Gardens' && ws[0].status === 'hidden', 'renaming keeps the address; order and hidden saved');
  ok(await until(async () => (await fetch(BASE + '/collections/wedding/royal-garden')).status === 404, 'hidden sub page 404'), 'a hidden sub-category has no page');
  ok((await designAt('W06')).sub === 'royal-garden', 'its designs keep their place while hidden');
  ok((await api('/api/admin/categories/wedding/subs', { subs: ws.filter((x) => x.slug !== 'royal-garden') })).status === 200, 'Royal Gardens deleted');
  ok((await designAt('W06')).sub === undefined, 'its design W06 now has no sub-category (More designs)');
  ok((await api('/api/admin/designs/W06/sub', { sub: 'elegant' })).status === 200, 'W06 back in Elegant');
  ok((await api('/api/admin/categories/engagement/subs', { subs: [] })).status === 200 && (await subsAt('engagement')).length === 0, 'a category can have no sub-categories');
  ok(!(await designAt('E06')).sub, 'and its designs then have none');
  ok((await api('/api/admin/categories/engagement/subs', { subs: [{ name: 'Floral Arch', intro: '' }, { name: 'Satin & Ribbon' }] })).status === 200, 'sub-categories added back');
  const es = await subsAt('engagement');
  ok(es.map((x) => x.slug).join() === 'floral-arch,satin-and-ribbon', 'addresses made from the names (Satin & Ribbon → satin-and-ribbon)');
  for (const c of ['E01', 'E02', 'E05']) await api(`/api/admin/designs/${c}/sub`, { sub: es[0].slug });
  for (const c of ['E03', 'E04', 'E06']) await api(`/api/admin/designs/${c}/sub`, { sub: es[1].slug });

  // The website: Wedding page grouped by sub-category, each with its own page.
  ok(await until(async () => (await publicCat()).designs.find((d) => d.code === 'W06')?.sub === 'elegant', 'website caught up'), 'website caught up with the changes');
  const site = await ctx.newPage();
  site.on('pageerror', (e) => errors.push('site: ' + e.message));
  await site.goto(BASE + '/collections/wedding', { waitUntil: 'networkidle' });
  await site.getByTestId('sub-nav').waitFor();
  const navText = await site.getByTestId('sub-nav').innerText();
  ok(/All Wedding/i.test(navText) && /Floral/i.test(navText) && /Fairy Tale/i.test(navText) && /Elegant/i.test(navText), 'Wedding page has All · Floral · Fairy Tale · … buttons');
  const groups = await site.getByTestId('sub-groups').locator('section[data-sub]').evaluateAll((els) => els.map((e) => e.getAttribute('data-sub')));
  ok(groups.slice(0, 4).join() === 'floral,fairy-tale,traditional,elegant', `designs grouped under sub-category headings (${groups.join()})`);
  ok(await site.locator('section[data-sub="fairy-tale"]').getByRole('link', { name: /W02: view details/ }).count() === 1, 'W02 shows under Fairy Tale');
  await site.getByTestId('sub-nav').getByRole('link', { name: /Fairy Tale/ }).click();
  await site.waitForURL(/\/collections\/wedding\/fairy-tale$/);
  await site.getByRole('heading', { level: 1, name: 'Fairy Tale' }).waitFor();
  const onSub = await site.getByRole('link', { name: /: view details/ }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  ok(onSub.length === 7 && ['W02', 'W03', 'W23', 'W27', 'W32', 'W40', 'W45'].every((c) => onSub.some((x) => x.includes(c))), 'Fairy Tale page shows only W02, W03, W23, W27, W32, W40 and W45');
  await shot(site, 'site-fairy-tale');
  await site.close();

  console.log('Today, unpaid orders, auto-cancel, clean-up, backups, best sellers, notifications');
  // Changes the test database directly, to make orders look older than they are.
  const sql = (q) => new Promise((res) => {
    const p = spawn('npx', ['wrangler', 'd1', 'execute', 'paperless-orders', '--local', '--persist-to', state, '--command', q], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
    let o = ''; p.stdout.on('data', (d) => (o += d)); p.stderr.on('data', (d) => (o += d)); p.on('close', (code) => { if (code) console.log('    sql failed:', o.slice(-400)); res(code === 0); });
  });
  const ago = (days) => new Date(Date.now() - days * 86400_000).toISOString();
  const night = () => { const d = new Date(); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 19, 23); };
  const runNight = async () => { await fetch(`${BASE}/cdn-cgi/local/scheduled?cron=23+*+*+*+*&time=${night()}`); await sleep(1500); };
  const promoRef = d1.data.ref;

  let ov = (await api('/api/admin/overview')).data;
  ok(ov.today.receipts.some((t) => t.ref === promoRef), 'Today lists the receipt to verify');
  ok(ov.autoCancel === false, 'auto-cancel is OFF by default');

  const noThreads = await api('/api/orders/draft', { order: { type: 'catalogue', you: { name: 'No Threads', phone: '0123456785' }, design: { code: 'W01' }, pkg: 'image', addons: [],
    ev: { type: 'Kahwin / Wedding', bride: 'Ana', groom: 'Ali', date: inDays(50), time: '12 pm', venue: 'Dewan Seri Melati, Shah Alam', need: inDays(30) } } });
  ok(noThreads.status === 422 && !!noThreads.data.fields?.['you.threads'], 'the server refuses an order without a Threads username');
  const d6 = await api('/api/orders/draft', { order: { type: 'catalogue', you: { name: 'Unpaid Buyer', phone: '0123456784', threads: '@unpaid.buyer' }, design: { code: 'W01' }, pkg: 'image', addons: [],
    ev: { type: 'Kahwin / Wedding', bride: 'Ana', groom: 'Ali', date: inDays(50), time: '12 pm', venue: 'Dewan Seri Melati, Shah Alam', need: inDays(30) } } });
  ok((await api('/api/orders/submit', { ref: d6.data.ref, token: d6.data.token, terms: true })).data.payment === 'Awaiting Payment', 'order without receipt is Awaiting Payment');
  ov = (await api('/api/admin/overview')).data;
  ok(!ov.unpaid.some((u) => u.ref === d6.data.ref), 'a new unpaid order is not in the follow-up list before 24 hours');
  ok(await sql(`UPDATE orders SET submitted_at = '${ago(4)}' WHERE ref = '${d6.data.ref}'`), 'test: order made 4 days old');
  ov = (await api('/api/admin/overview')).data;
  const un = ov.unpaid.find((u) => u.ref === d6.data.ref);
  ok(un && un.hours >= 95 && un.amount > 0, 'unpaid order listed after 24 hours, with its amount');
  // Draft reply: 3 days (owner, 2026-12-23), then the studio is told to take the draft as approved.
  const d6Progress = (await api(`/api/admin/orders/${d6.data.ref}`)).data.order.progress;
  const noReply = async (days) => {
    await sql(`UPDATE orders SET progress = 'Awaiting Customer Approval', draft_sent_at = '${ago(days)}', draft_round_at = '${ago(days)}' WHERE ref = '${d6.data.ref}'`);
    return JSON.stringify((await api('/api/admin/overview')).data.notifications).includes('No reply from Unpaid Buyer 3 days after the draft');
  };
  ok(!(await noReply(2)), 'draft sent 2 days ago: the customer still has time, no notification');
  ok(await noReply(4), 'draft sent 4 days ago with no reply: take it as approved');
  await sql(`UPDATE orders SET progress = '${d6Progress}', draft_sent_at = NULL, draft_round_at = NULL WHERE ref = '${d6.data.ref}'`);
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle' });
  ok(await page.getByTestId('unpaid').getByText('Unpaid Buyer').isVisible() && await page.getByTestId('today').getByText('Promo Buyer').isVisible(), 'Overview shows the unpaid order and the receipt to verify');
  await shot(page, 'overview-today');
  await runNight();
  ok((await api(`/api/admin/orders/${d6.data.ref}`)).data.order.progress === 'Awaiting Payment', 'auto-cancel OFF: the unpaid order is kept');
  ok((await api('/api/admin/settings/auto-cancel', { on: true })).data.autoCancel === true, 'auto-cancel switched ON');
  await runNight();
  ok((await api(`/api/admin/orders/${d6.data.ref}`)).data.order.progress === 'Cancelled', 'auto-cancel ON: unpaid order cancelled after 3 days');
  ok((await api(`/api/admin/orders/${promoRef}`)).data.order.progress !== 'Cancelled', 'an order with a receipt is never auto-cancelled');
  ok(!(await api('/api/admin/overview')).data.unpaid.some((u) => u.ref === d6.data.ref), 'cancelled order leaves the follow-up list');
  ok(/cancelled automatically/.test((await api('/api/admin/activity')).data.activity.map((a) => a.message).join('\n')), 'auto-cancel is in the activity log');
  await api('/api/admin/settings/auto-cancel', { on: false });

  ok((await api(`/api/admin/orders/${promoRef}/payment`, { status: 'confirmed', note: '' })).status === 200, 'payment confirmed');
  ok((await api(`/api/admin/orders/${promoRef}/delivery`, { links: {}, status: 'Delivered' })).data.order.progress === 'Delivered', 'order delivered');
  ok((await api(`/api/admin/orders/${promoRef}`)).data.files.length === 1, 'receipt still kept after delivery');
  await runNight();
  ok((await api(`/api/admin/orders/${promoRef}`)).data.files.length === 1, 'files are not deleted before 90 days');
  ok(await sql(`UPDATE events SET at = '${ago(100)}' WHERE ref = '${promoRef}' AND kind = 'progress' AND value = 'Delivered'`), 'test: delivered 100 days ago');
  await runNight();
  const aged = (await api(`/api/admin/orders/${promoRef}`)).data;
  ok(aged.files.length === 0, 'files deleted 90 days after delivery');
  ok(aged.payments.length === 1 && aged.order.progress === 'Delivered', 'order and payment records are kept');
  ok(aged.events.some((e) => /deleted 90 days/.test(e.message)), 'the clean-up is noted in the order history');

  const fin = (await api('/api/admin/finance')).data;
  ok(fin.sales.some((x) => x.design.startsWith('W01') && x.amount === 25 && x.addons.length === 1), 'best sellers include the paid W01 order (RM25, with its add-on)');
  ok(fin.sales.every((x) => x.amount > 0), 'best sellers count only paid orders');

  ok((await api('/api/admin/backups')).data.backups.length === 0, 'no backups at first');
  const bk = (await api('/api/admin/backups', {})).data.backups;
  ok(bk.length === 2 && bk.some((b) => b.name.endsWith('-orders.csv')) && bk.some((b) => b.name.endsWith('-money.csv')), 'Back up now saves orders + money');
  const ordersCsv = (await api('/api/admin/backups/' + bk.find((b) => b.name.endsWith('-orders.csv')).name)).data;
  ok(typeof ordersCsv === 'string' && ordersCsv.includes(promoRef) && ordersCsv.includes(d6.data.ref), 'orders backup has the orders');
  const moneyCsv = (await api('/api/admin/backups/' + bk.find((b) => b.name.endsWith('-money.csv')).name)).data;
  ok(typeof moneyCsv === 'string' && moneyCsv.includes('date,type,order') && moneyCsv.includes(promoRef), 'money backup has the payments');
  ok((await api('/api/admin/backups/..%2Fsecret.csv')).status === 404 && (await fetch(BASE + '/api/admin/backups/' + bk[0].name)).status === 401, 'backups: bad names refused, login needed');

  const swFile = await fetch(BASE + '/admin-sw.js');
  ok(swFile.ok && /showNotification/.test(await swFile.text()), 'notification script is served');
  const k1 = (await api('/api/admin/push')).data, k2 = (await api('/api/admin/push')).data;
  ok(/^[A-Za-z0-9_-]{87}$/.test(k1.publicKey) && k1.publicKey === k2.publicKey && k1.devices === 0, 'notification key made once and kept');
  ok((await fetch(BASE + '/api/admin/push')).status === 401, 'notification settings need the login');
  const rnd = (n) => Buffer.from(crypto.getRandomValues(new Uint8Array(n))).toString('base64url');
  const keys = { p256dh: 'B' + rnd(64).slice(1), auth: rnd(16) };
  ok((await api('/api/admin/push/subscribe', { endpoint: 'https://evil.example/push', keys })).status === 422, 'only real push services are accepted');
  const sub = await api('/api/admin/push/subscribe', { endpoint: 'https://fcm.googleapis.com/fcm/send/e2e-test', keys, label: 'test' });
  ok(sub.status === 200 && sub.data.devices === 1, 'a phone can turn notifications on');
  ok((await api('/api/admin/push/unsubscribe', { endpoint: 'https://fcm.googleapis.com/fcm/send/e2e-test' })).data.devices === 0, 'and off again');

  /* ---------- phone ---------- */
  console.log('Phone layout (390 px)');
  const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
  phone.on('pageerror', (e) => errors.push('phone: ' + e.message));
  phone.on('dialog', (d) => d.accept());
  await phone.goto(BASE + '/admin', { waitUntil: 'networkidle' });
  await phone.fill('#pw', PASSWORD);
  await phone.getByRole('button', { name: 'Sign in' }).click();
  await phone.getByTestId('overview-stats').waitFor();
  ok(await phone.getByTestId('push-card').isVisible(), 'Overview offers to turn on notifications');
  ok(await phone.getByRole('heading', { name: /^Today/ }).isVisible() && await phone.getByRole('heading', { name: /^Waiting for payment/ }).isVisible(), 'Overview shows Today and Waiting for payment');
  for (const v of ['overview', 'orders', 'catalogue', 'promotions', 'pricing', 'payments', 'requests', 'customers', 'calendar', 'finance', 'activity', 'messages']) {
    await phone.goto(BASE + '/admin?view=' + v, { waitUntil: 'networkidle' });
    await phone.locator('main h1').first().waitFor();
    // The page hides sideways overflow, so also check that no card runs past the right edge (it would be cut off).
    const wide = await phone.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('main .sm-card')].map((e) => e.getBoundingClientRect().right)) - window.innerWidth);
    ok(wide <= 1, `${v}: fits the phone screen${wide > 1 ? ` (${Math.round(wide)}px too wide)` : ''}`);
    await shot(phone, 'phone-' + v);
  }
  await phone.goto(BASE + `/admin?view=orders&order=${d1.data.ref}`, { waitUntil: 'networkidle' });
  await phone.getByTestId('detail-ref').waitFor();
  ok(await phone.evaluate(() => document.documentElement.scrollWidth - window.innerWidth) <= 1, 'order page fits the phone screen');
  await shot(phone, 'phone-order');
  await phone.goto(BASE + '/admin?view=catalogue', { waitUntil: 'networkidle' });
  await phone.getByTestId('design-list').locator('[data-code="W01"]').getByRole('button', { name: 'Edit' }).click();
  await phone.getByRole('dialog').waitFor();
  ok(await phone.evaluate(() => document.documentElement.scrollWidth - window.innerWidth) <= 1, 'design editor fits the phone screen');
  await shot(phone, 'phone-editor');

  ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await browser.close();
} catch (e) {
  failures++;
  console.error(e);
  console.error('\n--- server log ---\n' + log.slice(-3000));
} finally {
  stop();
}
console.log(failures ? `\n${failures} check(s) failed` : '\nAll Studio Manager checks passed');
process.exit(failures ? 1 : 0);

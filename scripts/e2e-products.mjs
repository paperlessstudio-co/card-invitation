// End-to-end test of Products & Divisions and the Design Library (expansion Phase 2) against the real Worker run
// locally (wrangler dev with an empty local database, filled from the built-in starting data on first use).
// Run after `npm run build`:  npm run test:products
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(import.meta.dirname, '..');
const PORT = 8803, BASE = `http://127.0.0.1:${PORT}`, PASSWORD = 'e2e-products-password-1';
const state = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-products-'));
const SHOTS = process.env.SHOTS || '';

let failures = 0, browser;
const ok = (cond, msg) => { if (cond) console.log('  ✓', msg); else { failures++; console.log('  ✗', msg); } };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (await fetch(BASE + '/').then(() => true, () => false)) { console.error(`Port ${PORT} is already in use.`); process.exit(1); }
const server = spawn('npx', ['wrangler', 'dev', '--port', String(PORT), '--ip', '127.0.0.1', '--persist-to', state, '--var', `ADMIN_PASSWORD:${PASSWORD}`, '--log-level', 'warn'],
  { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
let log = '';
server.stdout.on('data', (d) => (log += d)); server.stderr.on('data', (d) => (log += d));
const stop = () => { try { process.kill(-server.pid, 'SIGTERM'); } catch { /* gone */ } fs.rmSync(state, { recursive: true, force: true }); };

let cookie = '';
const api = async (p, body, method = body === undefined ? 'GET' : 'POST') => {
  const r = await fetch(BASE + p, { method, headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, data, text, headers: r.headers };
};
// The website keeps its copy of the catalogue for up to 10 seconds per server copy; wait until a change shows.
async function until(test, label, ms = 15000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await test()) return true; await sleep(500); }
  console.log('    (timed out waiting for: ' + label + ')');
  return false;
}
const publicCat = async () => (await fetch(BASE + '/api/catalogue')).json();
const products = async () => (await api('/api/admin/products')).data;
const product = async (slug) => (await products()).products.find((p) => p.slug === slug);
const uploadPic = async () => {
  const r = await fetch(BASE + '/api/admin/media?kind=image', { method: 'POST', headers: { cookie, 'content-type': 'image/png', 'x-file-name': 'a.png' }, body: PNG });
  return (await r.json()).src;
};

try {
  for (let i = 0; i < 120; i++) { try { if ((await fetch(BASE + '/')).ok) break; } catch { /* not yet */ } await sleep(500); }

  console.log('Security');
  for (const [m, p] of [['GET', '/api/admin/products'], ['POST', '/api/admin/products'], ['POST', '/api/admin/products/rsvp-card/status'], ['POST', '/api/admin/library'],
    ['POST', '/api/admin/divisions/stationery'], ['POST', '/api/admin/expansion'], ['GET', '/api/admin/backup/full'], ['GET', '/api/admin/bundles'], ['POST', '/api/admin/bundles'],
    ['POST', '/api/admin/bundles/engagement-essentials/status']]) {
    const r = await fetch(BASE + p, { method: m, headers: { 'content-type': 'application/json' }, body: m === 'POST' ? '{}' : undefined });
    ok(r.status === 401, `${m} ${p} needs the admin login (${r.status})`);
  }
  const login = await fetch(BASE + '/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: PASSWORD }) });
  cookie = (login.headers.get('set-cookie') || '').split(';')[0];
  ok(login.ok && cookie.startsWith('ps_admin='), 'signed in');
  const evil = await fetch(BASE + '/api/admin/expansion', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example', cookie }, body: '{"live":true}' });
  ok(evil.status === 403, 'a change sent from another website is refused');

  console.log('Starting data');
  const d0 = await products();
  ok(d0.divisions.map((d) => d.name).join(' | ') === 'Digital Invitations | Digital Stationery | Wedding & Event Essentials | Editable Digital Templates | Video & Animation', 'the 5 divisions, in order');
  ok(d0.products.length === 28, `28 products (${d0.products.length})`);
  const fresh = d0.products.filter((p) => p.kind === 'product');
  ok(fresh.length === 21 && fresh.every((p) => p.status === 'coming_soon'), 'all 21 new products start as Coming Soon');
  const inv = d0.products.filter((p) => p.kind === 'invitation');
  ok(inv.filter((p) => p.status === 'available').length === 6 && inv.find((p) => p.slug === 'other-invitation').status === 'custom', 'invitation products: 6 Available, Other Event Invitations = Custom Order');
  ok(inv.filter((p) => p.status === 'available').every((p) => p.problems.length === 0 && p.invitationDesigns > 0), 'every invitation product has published designs in its category');
  const want = { 'save-the-date': 10, 'rsvp-card': 15, 'thank-you-card': 10, 'wedding-menu': 15, 'programme-card': 15, 'direction-card': 10, 'welcome-screen': 25, 'seating-chart': 25, 'qr-guestbook': 20,
    'table-numbers': 15, 'wedding-signage': 20, 'wedding-templates': 25, 'birthday-templates': 15, 'baby-shower-templates': 15, 'poster-templates': 20, 'social-templates': 25,
    'countdown-video': 20, 'photo-slideshow': 35, 'animated-poster': 25, 'highlight-video': 50, 'event-animation': 30 };
  ok(Object.entries(want).every(([s, v]) => d0.products.find((p) => p.slug === s)?.price === v), 'suggested prices from the brief');
  const qr = d0.products.find((p) => p.slug === 'qr-guestbook');
  ok(qr.name === 'QR Guestbook Design' && /QR code design only/.test(qr.description), 'QR Guestbook is sold as the QR design only (said plainly)');
  ok(d0.products.filter((p) => p.division === 'templates').every((p) => p.fulfilment === 'canva' && p._private.afterPurchase), 'templates are Canva products with after-purchase instructions');
  ok(d0.products.find((p) => p.slug === 'wedding-invitation').recommends.join() === 'save-the-date,rsvp-card,welcome-screen,wedding-menu,qr-guestbook', 'wedding invitation suggests the brief’s products');
  const cat = (await api('/api/admin/catalogue')).data;
  const std = Object.fromEntries(cat.pricing.packages.map((p) => [p.id, p.price]));
  ok(std.image === 8 && std.video === 12 && std['video-image'] === 15 && cat.pricing.addons.find((a) => a.id === 'rsvp').price === 15, 'invitation prices and the RSVP add-on are unchanged');
  const pub0 = await publicCat();
  ok(!('expansion' in pub0), 'the website gets nothing new while the expansion is off');
  ok(!(await (await fetch(BASE + '/')).text()).includes('"expansion"'), 'the home page has nothing new either');

  console.log('Status rules');
  // Design-first ordering (owner, 2026-12-19): products the studio makes need no sample design to be sold.
  let r = await api('/api/admin/products/rsvp-card/status', { status: 'available' });
  ok(r.status === 200 && (await product('rsvp-card')).problems.length === 0, 'a made product WITHOUT sample designs can be made Available (price + details are enough)');
  await api('/api/admin/products/rsvp-card/status', { status: 'coming_soon' });
  r = await api('/api/admin/products/wedding-templates/status', { status: 'available' });
  ok(r.status === 422 && /Publish at least one design \(with its Canva link\)/.test(r.data.error), 'a Canva template still needs its published design');
  r = await api('/api/admin/products/rsvp-card/status', { status: 'bogus' });
  ok(r.status === 400, 'unknown status refused');

  console.log('Design Library');
  r = await api('/api/admin/library', { design: { product: 'rsvp-card', code: 'STD01', name: 'Wrong letters' } });
  ok(r.status === 422 && r.data.fields?.code, 'a code with another product’s letters is refused');
  r = await api('/api/admin/library', { design: { product: 'wedding-invitation', code: 'W99', name: 'Invitation' } });
  ok(r.status === 422 && r.data.fields?.product, 'invitation designs can’t be added here');
  r = await api('/api/admin/library', { design: { product: 'rsvp-card', code: 'RSVP01', name: 'Sage Garden RSVP' }, status: 'published' });
  ok(r.status === 422 && /cover picture/.test(r.data.error), 'publishing without a picture is refused');
  r = await api('/api/admin/library', { design: { product: 'rsvp-card', code: 'RSVP01', name: 'Sage Garden RSVP' } });
  ok(r.status === 200 && r.data.status === 'draft', 'saved as a draft');
  r = await api('/api/admin/library', { design: { product: 'rsvp-card', code: 'RSVP01', name: 'Again' } });
  ok(r.status === 409 || r.status === 422, 'a used code is refused');
  const pic = await uploadPic();
  r = await api('/api/admin/library/RSVP01', { design: { product: 'rsvp-card', code: 'RSVP01', name: 'Sage Garden RSVP', summary: 'Soft sage', cover: { image: pic, thumb: pic }, labels: ['new'] }, status: 'published' });
  ok(r.status === 200 && r.data.status === 'published', 'published with a picture');
  ok((await product('rsvp-card')).status === 'coming_soon', 'publishing a design does NOT make its product Available');
  r = await api('/api/admin/products/rsvp-card/status', { status: 'available' });
  ok(r.status === 200 && (await product('rsvp-card')).status === 'available', 'the studio makes it Available once it is ready');
  r = await api('/api/admin/categories', { category: { name: 'Thank You Things', code: 'TY', status: 'hidden' } });
  ok(r.status === 422 && /product/.test(r.data.fields?.code ?? ''), 'an invitation category can’t take a product’s code letters');

  console.log('Preview and the switch');
  let prev = (await api('/api/admin/catalogue/preview')).data;
  ok(prev.expansion && prev.expansion.products.find((p) => p.slug === 'rsvp-card')?.status === 'available' && prev.expansion.designs.some((d) => d.code === 'RSVP01'), 'the admin preview shows the product and its design');
  r = await api('/api/admin/expansion', { live: true });
  ok(r.status === 200, 'switched on');
  ok(await until(async () => !!(await publicCat()).expansion, 'expansion on the website'), 'the website gets the products once switched on');
  let pub = await publicCat();
  ok(pub.expansion.products.length === 28 && pub.expansion.divisions.length === 5, 'all products and divisions shown (none hidden yet)');
  ok(pub.expansion.designs.map((d) => d.code).join() === 'RSVP01', 'only published designs of products that can be bought');
  ok(pub.designs.length === cat.designs.length, 'the invitation designs are all still there');

  console.log('Unpublishing the last sample (samples are optional)');
  r = await api('/api/admin/library/RSVP01/status', { status: 'unpublished' });
  ok(r.status === 200 && !r.data.warning, 'no warning: a made product doesn’t need samples');
  ok(await until(async () => { const c = await publicCat(); return c.expansion.products.find((p) => p.slug === 'rsvp-card').status === 'available' && !c.expansion.designs.some((d) => d.code === 'RSVP01'); }, 'rsvp still available'), 'the website still sells it, without the sample');
  const rs = await product('rsvp-card');
  ok(rs.status === 'available' && rs.shown === 'available', 'the admin sees it Available');
  r = await api('/api/admin/library/RSVP01/status', { status: 'published' });

  console.log('Canva templates stay private');
  const pic2 = await uploadPic();
  r = await api('/api/admin/library', { design: { product: 'wedding-templates', code: 'TWED01', name: 'Blush Canva', cover: { image: pic2, thumb: pic2 } }, status: 'published' });
  ok(r.status === 422 && /Canva/.test(r.data.error), 'a Canva design can’t be published without its link');
  r = await api('/api/admin/library', { design: { product: 'wedding-templates', code: 'TWED01', name: 'Blush Canva', cover: { image: pic2, thumb: pic2 }, canvaLink: 'http://evil.example/x' } });
  ok(r.status === 422 && r.data.fields?.canvaLink, 'only a Canva link is accepted');
  const LINK = 'https://www.canva.com/design/DAFtest123/abcSECRETtoken/view?mode=preview';
  r = await api('/api/admin/library', { design: { product: 'wedding-templates', code: 'TWED01', name: 'Blush Canva', cover: { image: pic2, thumb: pic2 }, canvaLink: LINK }, status: 'published' });
  ok(r.status === 200, 'published with its Canva link');
  r = await api('/api/admin/products/wedding-templates/status', { status: 'available' });
  ok(r.status === 200, 'Canva product made Available');
  ok(await until(async () => (await publicCat()).expansion.designs.some((d) => d.code === 'TWED01'), 'TWED01 public'), 'its design is on the website');
  const pubText = await (await fetch(BASE + '/api/catalogue')).text();
  const pageText = await (await fetch(BASE + '/')).text();
  ok(!pubText.includes('SECRETtoken') && !pageText.includes('SECRETtoken') && !pubText.includes('afterPurchase') && !pubText.includes('_private'), 'the Canva link and after-purchase notes are never on the website');
  ok((await api('/api/admin/products')).text.includes('SECRETtoken'), 'the studio still sees the link');
  r = await api('/api/admin/library/TWED01/status', { status: 'unpublished' });
  ok(r.status === 200 && /Coming Soon/.test(r.data.warning ?? ''), 'unpublishing a Canva template’s last design: the studio is told it now shows as Coming Soon');
  ok(await until(async () => (await publicCat()).expansion.products.find((p) => p.slug === 'wedding-templates').status === 'coming_soon', 'canva soon'), 'the website shows it as Coming Soon');
  const wt = await product('wedding-templates');
  ok(wt.status === 'available' && wt.shown === 'coming_soon', 'the admin sees “Available, shown as Coming Soon”');
  r = await api('/api/admin/library/TWED01/status', { status: 'published' });
  ok(await until(async () => (await publicCat()).expansion.products.find((p) => p.slug === 'wedding-templates').status === 'available', 'canva back'), 'and Available again once it is published');

  console.log('Prices, promotions, options');
  r = await api('/api/admin/products/rsvp-card', { product: { ...rs, price: 18, promo: null } });
  ok(r.status === 409 && r.data.confirm && /RM15 → RM18/.test(r.data.changes.join()), 'changing the price of an Available product asks first');
  r = await api('/api/admin/products/rsvp-card', { product: { ...rs, price: 18, promo: null }, confirmPrices: true });
  ok(r.status === 200 && (await product('rsvp-card')).price === 18, 'confirmed price change saved');
  r = await api('/api/admin/products/rsvp-card', { product: { ...rs, price: 18, promo: { type: 'price', value: 20 } }, confirmPrices: true });
  ok(r.status === 422 && /lower/.test(r.data.error), 'a promotional price above the normal price is refused');
  r = await api('/api/admin/products/rsvp-card', { product: { ...rs, price: 18, promo: { type: 'percent', value: 10, endAt: new Date(Date.now() + 86400000).toISOString() } }, confirmPrices: true });
  ok(r.status === 200 && (await product('rsvp-card')).promo?.value === 10, 'a 10% promotion with an end date is saved');
  r = await api('/api/admin/products/rsvp-card', { product: { ...rs, price: '', promo: null }, confirmPrices: true });
  ok(r.status === 422 && /Set a price/.test(r.data.error), 'an Available product can’t lose its price');
  const stillReady = await product('rsvp-card');
  ok(stillReady.price === 18 && stillReady.status === 'available', 'nothing changed after the refused edit');

  r = await api('/api/admin/products', { product: { division: 'video', code: 'TVX', name: 'Test Reel', short: 'x', price: 40, variations: [{ label: '30 seconds', price: 40 }, { label: '60 seconds', price: 60 }], fields: ['photos'] } });
  ok(r.status === 200 && r.data.slug === 'test-reel', 'a new product can be added');
  const tr = await product('test-reel');
  ok(tr.status === 'coming_soon' && tr.variations.map((v) => `${v.id}:${v.price}`).join() === '30-seconds:40,60-seconds:60', 'it starts Coming Soon, with its options');
  r = await api('/api/admin/products', { product: { division: 'video', code: 'TVX', name: 'Other Reel', price: 1 } });
  ok(r.status === 422 && r.data.fields?.code, 'two products can’t share code letters');
  r = await api('/api/admin/products', { product: { division: 'video', code: 'W', name: 'Bad Code', price: 1 } });
  ok(r.status === 422 && r.data.fields?.code, 'product code letters must be 2–5 letters');
  r = await api('/api/admin/products/test-reel/delete', {});
  ok(r.status === 200 && !(await product('test-reel')), 'a product with no designs can be deleted');
  r = await api('/api/admin/products/rsvp-card/delete', {});
  ok(r.status === 409, 'a product with designs can’t be deleted');
  r = await api('/api/admin/products/wedding-invitation/delete', {});
  ok(r.status === 409, 'invitation products can’t be deleted');

  console.log('Hidden products and divisions');
  await api('/api/admin/products/save-the-date/status', { status: 'hidden' });
  ok(await until(async () => !(await publicCat()).expansion.products.some((p) => p.slug === 'save-the-date'), 'hidden'), 'a Hidden product is not on the website');
  ok(!!(await product('save-the-date')), 'it stays in the admin');
  await api('/api/admin/divisions/video', { division: { name: 'Video & Animation', short: '', intro: '', status: 'hidden' } });
  ok(await until(async () => { const e = (await publicCat()).expansion; return !e.divisions.some((d) => d.slug === 'video') && !e.products.some((p) => p.division === 'video'); }, 'video hidden'), 'a hidden division hides its products');
  await api('/api/admin/divisions/video', { division: { name: 'Video & Animation', short: '', intro: '', status: 'published' } });

  console.log('Deleting designs');
  r = await api('/api/admin/library/RSVP01/delete', {});
  ok(r.status === 409, 'a published design can’t be deleted');
  await api('/api/admin/library', { design: { product: 'thank-you-card', code: 'TY01', name: 'Draft only' } });
  r = await api('/api/admin/library/TY01/delete', {});
  ok(r.status === 200, 'a draft design can be deleted');

  console.log('Full backup');
  r = await api('/api/admin/backup/full');
  ok(r.status === 200 && /attachment; filename="paperless-full-backup-\d{4}-\d{2}-\d{2}\.json"/.test(r.headers.get('content-disposition')), 'downloads as a dated file');
  const b = r.data;
  ok(b.kind === 'paperless-full-backup' && b.schema === '9', 'backup of schema 9');
  ok(['orders', 'designs', 'categories', 'settings', 'products', 'library_designs', 'divisions', 'bundles', 'payments', 'events', 'activity'].every((t) => Array.isArray(b.tables[t])), 'has every business table');
  ok(!('sessions' in b.tables) && !('rate_limits' in b.tables), 'sign-in sessions are left out');
  ok(b.tables.products.length === 28 && b.counts.designs === cat.designs.length, 'row counts match');
  ok((await api('/api/admin/activity')).text.includes('Full backup downloaded'), 'the download is in the activity log');

  /* ---------- the admin pages ---------- */
  browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  page.on('dialog', (d) => d.accept());
  const toast = (t) => page.getByRole('status').filter({ hasText: t }).first().waitFor({ timeout: 10000 });
  const alert = (t) => page.getByRole('alert').filter({ hasText: t }).first().waitFor({ timeout: 10000 });
  const shot = async (p, name) => {
    if (!SHOTS) return;
    // Scroll through first: cards fade in as they come on screen.
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
    await p.waitForTimeout(1200);
    await p.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true });
  };

  console.log('Products page');
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle' });
  await page.fill('#pw', PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByTestId('overview-stats').waitFor();
  await page.goto(BASE + '/admin?view=products', { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Digital Stationery' }).waitFor();
  ok(await page.getByRole('heading', { name: 'Video & Animation' }).isVisible(), 'divisions listed');
  await shot(page, 'products-desktop');
  const ty = page.locator('[data-product="thank-you-card"]');
  ok(await ty.locator('.sm-pill', { hasText: 'Coming Soon' }).isVisible() && !(await ty.getByTestId('problems').count()), 'Thank You Card shows Coming Soon, and needs nothing more (no samples needed)');
  const bt = page.locator('[data-product="birthday-templates"]');
  ok(/Publish at least one design/.test(await bt.getByTestId('problems').innerText()), 'a Canva template says it still needs its design');
  await bt.getByTestId('status').selectOption('available');
  await alert('isn’t ready yet');
  ok(true, 'making an unready product Available is refused with a reason');

  await page.locator('[data-product="welcome-screen"]').getByRole('button', { name: 'Edit' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Price', { exact: true }).fill('28');
  ok(/RM28/.test(await dlg.getByTestId('price-preview').innerText()), 'the price preview updates');
  await dlg.getByRole('switch', { name: /Promotion/ }).click();
  await dlg.getByLabel('RM', { exact: true }).fill('22');
  ok(/RM22/.test(await dlg.getByTestId('price-preview').innerText()) && /RM28/.test(await dlg.getByTestId('price-preview').innerText()), 'promotional price shown with the normal one');
  await page.getByTestId('save-product').click();
  await toast('Changes saved');
  const ws = await product('welcome-screen');
  ok(ws.price === 28 && ws.promo?.type === 'price' && ws.promo?.value === 22, 'saved from the page');
  await dlg.getByRole('button', { name: 'Close' }).click();

  console.log('Design Library page');
  await page.goto(BASE + '/admin?view=library', { waitUntil: 'networkidle' });
  await page.getByTestId('add-library-design').click();
  await dlg.getByLabel('Product', { exact: true }).selectOption('thank-you-card');
  ok((await dlg.getByLabel('Design code').inputValue()) === 'TY01', 'next free code suggested (a deleted draft’s code is free again: it was never on the website)');
  await dlg.getByLabel('Design name').fill('Blush Thank You');
  await page.getByTestId('cover-input').setInputFiles(path.join(root, 'public/portfolio/W01/invitation.webp'));
  await toast('Picture uploaded');
  await page.getByTestId('save-publish').click();
  await toast('Saved and published');
  ok(await page.getByTestId('library-list').locator('[data-code="TY01"]').locator('.sm-pill', { hasText: 'Published' }).waitFor({ timeout: 10000 }).then(() => true, () => false), 'TY01 published from the page');
  await shot(page, 'library-desktop');

  await page.goto(BASE + '/admin?view=products', { waitUntil: 'networkidle' });
  await page.locator('[data-product="thank-you-card"]').getByTestId('status').selectOption('available');
  await toast('Thank You Card is now Available');
  ok((await product('thank-you-card')).status === 'available', 'and the product made Available by the studio');

  console.log('Backups card');
  await page.goto(BASE + '/admin?view=finance', { waitUntil: 'networkidle' });
  ok(await page.getByTestId('full-backup').isVisible(), 'Download full backup is in Finance → Backups');


  /* ---------- Phase 3: the customer pages ---------- */
  console.log('Customer pages: the switch');
  const pic3 = await uploadPic();
  r = await api('/api/admin/library', { design: { product: 'rsvp-card', code: 'RSVP02', name: 'Blush Ribbon RSVP', cover: { image: pic3, thumb: pic3 }, price: { base: 20 } }, status: 'published' });
  ok(r.status === 200, 'a second RSVP design with its own price (RM20)');
  const rsNow = await product('rsvp-card');
  r = await api('/api/admin/products/rsvp-card', { product: { ...rsNow, recommends: ['thank-you-card', 'wedding-menu'] }, confirmPrices: true });
  ok(r.status === 200, 'RSVP card suggests the Thank You Card and the (Coming Soon) Wedding Menu');
  await api('/api/admin/products/highlight-video/status', { status: 'custom' });

  await page.goto(BASE + '/admin?view=products', { waitUntil: 'networkidle' });
  const sw = page.getByTestId('expansion-card').getByRole('switch');
  ok((await sw.getAttribute('aria-checked')) === 'true', 'the switch shows ON');
  await sw.click();
  await toast('hidden from the website');
  ok(await until(async () => !(await publicCat()).expansion, 'off'), 'switched OFF from the page');
  ok((await fetch(BASE + '/products')).status === 404 && (await fetch(BASE + '/products/stationery/rsvp-card')).status === 404, 'while OFF the product pages are 404');
  ok(!(await (await fetch(BASE + '/sitemap.xml')).text()).includes('/products'), 'and not in the sitemap');
  const pv = await ctx.newPage();
  await pv.goto(BASE + '/products?preview=1', { waitUntil: 'networkidle' });
  ok(await pv.getByRole('heading', { name: 'Digital Stationery' }).isVisible(), 'Preview on website shows the products to the signed-in studio while OFF');
  await pv.close();
  await sw.click();
  await toast('are on the website');
  ok(await until(async () => !!(await publicCat()).expansion, 'on'), 'switched ON again from the page');

  console.log('Customer pages: what customers see');
  const cust = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  await cust.route(/threads\.(com|net)/, (rt) => rt.fulfill({ status: 200, body: 'threads' }));
  const cp = await cust.newPage();
  cp.on('pageerror', (e) => errors.push('customer: ' + e.message));
  let res = await cp.goto(BASE + '/products', { waitUntil: 'networkidle' });
  ok(res.status() === 200 && (await cp.title()).startsWith('Products'), '/products is a live page with its own title');
  ok((await cp.locator('[data-division]').count()) === 5, 'all 5 divisions listed');
  ok(await cp.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Products' }).isVisible(), 'Products is in the menu');
  await shot(cp, 'shop-desktop');
  await cp.goto(BASE + '/', { waitUntil: 'networkidle' });
  // Homepage redesign (2026-12-20): no product tiles on the home page; Products is in the footer and the menu lists each division.
  ok(await cp.locator('footer a[href="/products"]').isVisible(), 'the home page footer links to Products');
  await cp.getByRole('button', { name: 'Open menu' }).click();
  ok(await cp.locator('#site-menu a[href="/products/stationery"]').waitFor({ timeout: 5000 }).then(() => true, () => false), 'the menu links to each division');
  await cp.getByRole('button', { name: 'Close menu' }).click();

  res = await cp.goto(BASE + '/products/stationery', { waitUntil: 'networkidle' });
  ok(res.status() === 200 && await cp.getByRole('heading', { name: 'Digital Stationery', level: 1 }).isVisible(), 'division page');
  ok(!(await cp.locator('[data-product="save-the-date"]').count()), 'a Hidden product is not shown');
  const menuCard = cp.locator('[data-product="wedding-menu"]');
  ok(await menuCard.locator('[data-placeholder]').isVisible() && /Coming soon/i.test(await menuCard.innerText()), 'a Coming Soon product shows the branded placeholder, no fake preview');
  ok(!/RM15/.test(await menuCard.innerText()), 'and no price on its card');
  const tyCard = cp.locator('[data-product="thank-you-card"]');
  ok(await tyCard.locator('img[src*="media/"]').count() === 1 && await tyCard.locator('[data-watermark]').count() === 1, 'an Available product shows its real design picture, watermarked');
  ok(/RM16\.20/.test(await cp.locator('[data-product="rsvp-card"]').innerText()) && !/from/i.test(await cp.locator('[data-product="rsvp-card"]').innerText()), 'RSVP card: RM16.20 (10% promotion on RM18; a sample’s own price doesn’t make it “from”)');

  res = await cp.goto(BASE + '/products/stationery/wedding-menu', { waitUntil: 'networkidle' });
  ok(res.status() === 200 && await cp.getByTestId('coming-soon').isVisible(), 'Coming Soon product page says so');
  ok(!(await cp.getByTestId('product-actions').getByRole('link', { name: /Order|Request/ }).count()), 'and has no order button');

  await cp.goto(BASE + '/products/stationery/rsvp-card', { waitUntil: 'networkidle' });
  ok((await cp.getByTestId('design-picker').locator('button').count()) === 2 && /for inspiration only/i.test(await cp.locator('body').innerText()), 'both samples shown, for inspiration only');
  ok(await cp.getByTestId('made-note').isVisible() && /custom-designed to complement your selected invitation theme/.test(await cp.getByTestId('inspiration-note').innerText()), 'the owner’s note: custom-designed to match the invitation');
  ok(/RM16\.20/.test(await cp.getByTestId('product-price').innerText()) && /RM18/.test(await cp.getByTestId('product-price').innerText()), 'price with the promotion and the normal price');
  await cp.getByTestId('design-picker').locator('[data-code="RSVP02"]').click();
  await cp.waitForURL(/design=rsvp02/);
  const priced = await cp.waitForFunction(() => /RM20/.test(document.querySelector('[data-testid="product-price"]')?.textContent ?? ''), null, { timeout: 3000 }).then(() => true, () => false);
  ok(!priced && /RM16\.20/.test(await cp.getByTestId('product-price').innerText()), 'a sample’s own price is never used: still the product’s RM16.20');
  if (SHOTS) await cp.screenshot({ path: path.join(SHOTS, 'rsvp02.png') });
  const [pop] = await Promise.all([cp.waitForEvent('popup'), cp.getByTestId('product-actions').getByRole('link', { name: /^Order .* via Threads/ }).click()]);
  await pop.close();
  const msg = await cp.locator('[data-order-dialog] textarea').inputValue();
  ok(/Product: Digital RSVP Card/.test(msg) && /Sample I like: .*\(RSVP02\)/.test(msg) && /Price: RM16\.2 \(Promo\)|Price: RM16\.20 \(Promo\)/.test(msg) && /Invitation design to match:/.test(msg), `Order via Threads copies a message with the product, the sample liked and the price (${msg.replace(/\n/g, ' / ')})`);
  await cp.keyboard.press('Escape');
  const sug = cp.getByTestId('suggestions');
  ok(await sug.locator('[data-product="thank-you-card"]').isVisible() && !(await sug.locator('[data-product="wedding-menu"]').count()), 'suggestions show only Available products');
  await shot(cp, 'product-desktop');

  await cp.goto(BASE + '/products/templates/wedding-templates', { waitUntil: 'networkidle' });
  ok(await cp.getByTestId('canva-tag').isVisible(), 'a Canva product with a configured template says “Editable in Canva”');
  ok(!(await cp.content()).includes('SECRETtoken'), 'its Canva link is not on the page');
  await cp.goto(BASE + '/products/video/highlight-video', { waitUntil: 'networkidle' });
  const [pop2] = await Promise.all([cp.waitForEvent('popup'), cp.getByTestId('product-actions').getByRole('link', { name: /Request a custom order/ }).click()]);
  await pop2.close();
  ok(/request a custom order/.test(await cp.locator('[data-order-dialog] textarea').inputValue()), 'a Custom Order product asks for a quotation');
  await cp.keyboard.press('Escape');

  ok((await fetch(BASE + '/products/stationery/save-the-date')).status === 404, 'a Hidden product’s page is 404');
  ok((await fetch(BASE + '/products/stationery/nope')).status === 404 && (await fetch(BASE + '/products/nope')).status === 404, 'unknown products and divisions are 404');
  ok((await fetch(BASE + '/products/invitations/wedding-invitation')).status === 404, 'invitation products have no page of their own (they open their category)');
  await cp.goto(BASE + '/products/invitations', { waitUntil: 'networkidle' });
  ok((await cp.locator('[data-product="wedding-invitation"]').getAttribute('href')) === '/collections/wedding', 'the Wedding Invitation card opens the Wedding collection');
  const sm = await (await fetch(BASE + '/sitemap.xml')).text();
  ok(sm.includes('/products/stationery/rsvp-card') && !sm.includes('save-the-date'), 'the sitemap lists product pages (not hidden ones)');

  /* ---------- Phase 4: All-in-One packages ---------- */
  console.log('Packages: starting data');
  const bundles = async () => (await api('/api/admin/bundles')).data;
  const bundle = async (slug) => (await bundles()).bundles.find((x) => x.slug === slug);
  let bd = await bundles();
  ok(bd.bundles.map((x) => `${x.code}:${x.name}:${x.price}`).join(' | ') === 'A:Engagement Essentials:49 | B:Wedding Essentials:69 | C:Complete Wedding Kit:99 | D:Premium Wedding Experience:149 | E:Birthday Celebration Kit:49', 'packages A–E with the brief’s prices (A and E kept at RM49)');
  ok(bd.bundles.every((x) => x.status === 'hidden'), 'they all start Hidden (the studio publishes them)');
  const itemsOf = (x) => x.items.map((i) => i.product + (i.pkg ? `(${i.pkg})` : '')).join(',');
  ok(itemsOf(bd.bundles[0]) === 'engagement-invitation(video-image),save-the-date,thank-you-card,rsvp-card,direction-card', 'A = Digital Invitation Bundle engagement invitation, Save the Date, Thank You, RSVP Card, Direction Card');
  ok(itemsOf(bd.bundles[4]) === 'birthday-invitation(video-image),animated-poster,thank-you-card,save-the-date', 'E = Digital Invitation Bundle birthday invitation, Animated Poster, Thank You, Save the Date');
  ok(itemsOf(bd.bundles[1]) === 'wedding-invitation(video-image),save-the-date,rsvp-card,thank-you-card,welcome-screen', 'B = Digital Invitation Bundle wedding invitation, Save the Date, RSVP Card, Thank You, Welcome Screen');
  ok(itemsOf(bd.bundles[2]) === itemsOf(bd.bundles[1]) + ',wedding-menu,programme-card,qr-guestbook' && itemsOf(bd.bundles[3]) === itemsOf(bd.bundles[2]) + ',seating-chart,direction-card,countdown-video', 'C = B + Menu, Programme, QR Guestbook; D = C + Seating Chart, Direction Card, Countdown Video');
  ok(/Not ready yet: Save the Date is Hidden/.test(bd.bundles[0].problems.join(' ')) && !/Direction Card/.test(bd.bundles[0].problems.join(' ')), `A lists only what really blocks it: the Hidden Save the Date, not the Coming Soon Direction Card (D1) (${bd.bundles[0].problems.join(' ')})`);
  ok(bd.bundles.every((x) => x.recommends.every((s) => !x.items.some((i) => i.product === s))), 'no package suggests what it already includes');
  ok(!((await publicCat()).expansion.bundles ?? []).length && (await fetch(BASE + '/packages')).status === 404, 'Hidden packages are not on the website (/packages is 404)');
  const catNow = (await api('/api/admin/catalogue')).data;
  ok(catNow.pricing.packages.find((x) => x.id === 'video-image').price === 15, 'invitation prices are unchanged');

  console.log('Packages: status rules');
  r = await api('/api/admin/bundles/engagement-essentials/status', { status: 'available' });
  ok(r.status === 422 && /Save the Date is Hidden/.test(r.data.error), 'a package with a Hidden product can’t be made Available');
  r = await api('/api/admin/bundles/engagement-essentials/status', { status: 'coming_soon' });
  ok(r.status === 200, 'it can be shown as Coming Soon');
  ok(await until(async () => (await publicCat()).expansion.bundles?.some((x) => x.slug === 'engagement-essentials' && x.status === 'coming_soon'), 'A public'), 'the website shows it as Coming Soon');
  ok((await fetch(BASE + '/packages/engagement-essentials')).status === 200 && (await fetch(BASE + '/packages/wedding-essentials')).status === 404, 'its page is live; Hidden ones stay 404');

  console.log('Packages: checks on what the studio sends');
  const duo = { name: 'Test Trio', code: 'T', short: 'Three things', price: 30, items: [{ product: 'wedding-invitation', pkg: 'video-image' }, { product: 'thank-you-card' }, { product: 'rsvp-card' }], recommends: ['wedding-templates', 'wedding-menu', 'rsvp-card'] };
  r = await api('/api/admin/bundles', { bundle: { ...duo, name: 'Wedding Essentials' } });
  ok(r.status === 422 && r.data.fields?.name, 'two packages can’t share a name');
  r = await api('/api/admin/bundles', { bundle: { ...duo, code: 'A' } });
  ok(r.status === 422 && r.data.fields?.code, 'two packages can’t share a letter');
  r = await api('/api/admin/bundles', { bundle: { ...duo, items: [...duo.items, { product: 'nope' }] } });
  ok(r.status === 422, 'an unknown product is refused');
  r = await api('/api/admin/bundles', { bundle: { ...duo, items: [...duo.items, { product: 'thank-you-card' }] } });
  ok(r.status === 422 && /twice/.test(r.data.error), 'the same product twice is refused');
  r = await api('/api/admin/bundles', { bundle: { ...duo, items: [{ product: 'wedding-invitation', pkg: 'bogus' }, { product: 'thank-you-card' }] } });
  ok(r.status === 422, 'an unknown invitation part is refused');
  r = await api('/api/admin/bundles', { bundle: { ...duo, items: [{ product: 'photo-slideshow', variation: 'nope' }, { product: 'thank-you-card' }] } });
  ok(r.status === 422, 'an option the product doesn’t have is refused');
  r = await api('/api/admin/bundles', { bundle: { ...duo, promo: { type: 'price', value: 40 } } });
  ok(r.status === 422 && /lower/.test(r.data.error), 'a promotional price above the package price is refused');
  r = await api('/api/admin/bundles', { bundle: duo, status: 'available' });
  ok(r.status === 200 && r.data.slug === 'test-trio', 'a new package can be added');
  let tt = await bundle('test-trio');
  ok(tt.status === 'hidden', 'it starts Hidden, even when sent as Available');
  ok(tt.recommends.join() === 'wedding-templates,wedding-menu', 'a product inside the package is dropped from its suggestions');

  console.log('Packages: worth and saving');
  const invLine = tt.worth.lines[0].price;
  ok(typeof invLine === 'number' && invLine > 0, `the invitation is worth its cheapest design (${invLine})`);
  ok(tt.worth.lines[1].price === 10 && tt.worth.lines[2].price === 16.2, 'Thank You RM10, RSVP RM16.20 (cheapest design, promotion included)');
  const value = Math.round((invLine + 10 + 16.2) * 100) / 100;
  ok(tt.worth.value === value && tt.worth.saving === Math.round((value - 30) * 100) / 100, `worth RM${value}, saves RM${tt.worth.saving}`);
  r = await api('/api/admin/bundles/test-trio/status', { status: 'available' });
  ok(r.status === 200, 'every product inside is Available, so it can be made Available');
  ok(await until(async () => (await publicCat()).expansion.bundles?.some((x) => x.slug === 'test-trio' && x.status === 'available'), 'trio public'), 'and it is on the website as Available');
  r = await api('/api/admin/bundles/test-trio', { bundle: { ...duo, price: 60 } });
  ok(r.status === 409 && r.data.confirm && /RM30.*→ RM60/.test(r.data.changes.join()), 'changing the price of an Available package asks first');
  r = await api('/api/admin/bundles/test-trio', { bundle: { ...duo, price: 60 }, confirmPrices: true });
  tt = await bundle('test-trio');
  ok(r.status === 200 && tt.price === 60 && tt.worth.saving === null && tt.worth.value === value, 'a package that costs more than its items shows no saving');
  r = await api('/api/admin/bundles/test-trio', { bundle: { ...duo, items: [...duo.items, { product: 'birthday-templates' }] }, confirmPrices: true });
  ok(r.status === 422 && /Coming Soon first/.test(r.data.error), 'an Available package can’t take a product that can’t be sold (a Canva template without its design)');
  const soon = new Date(Date.now() + 3 * 86400000).toISOString(), past = new Date(Date.now() - 86400000).toISOString();
  r = await api('/api/admin/bundles/test-trio', { bundle: { ...duo, promo: { type: 'price', value: 25, startAt: soon } }, confirmPrices: true });
  tt = await bundle('test-trio');
  ok(r.status === 200 && tt.worth.price.price === 30, 'a promotion that starts later doesn’t lower the price yet');
  r = await api('/api/admin/bundles/test-trio', { bundle: { ...duo, promo: { type: 'price', value: 25, endAt: past } }, confirmPrices: true });
  ok((await bundle('test-trio')).worth.price.price === 30, 'an ended promotion doesn’t either');
  r = await api('/api/admin/bundles/test-trio', { bundle: { ...duo, promo: { type: 'amount', value: 5, endAt: soon, label: 'Launch' } }, confirmPrices: true });
  tt = await bundle('test-trio');
  ok(tt.worth.price.price === 25 && tt.worth.price.regular === 30 && tt.worth.saving === Math.round((value - 25) * 100) / 100, 'a running promotion (RM5 off) lowers the price and the saving follows');
  ok((await api('/api/admin/activity')).text.includes('Package T · Test Trio'), 'package changes are in the activity log');

  console.log('Packages: a product inside can be Coming Soon on its own (D1), not Hidden');
  await api('/api/admin/products/thank-you-card/status', { status: 'coming_soon' });
  tt = await bundle('test-trio');
  ok(tt.shown === 'available' && !tt.problems.length, 'Thank You Card Coming Soon on its own: the package is still Available (sold inside it)');
  await api('/api/admin/products/thank-you-card/status', { status: 'hidden' });
  tt = await bundle('test-trio');
  ok(tt.status === 'available' && tt.shown === 'coming_soon' && /Thank You Card is Hidden/.test(tt.problems.join()), 'Hidden: the admin sees “Available, shown as Coming Soon” and why');
  ok(await until(async () => (await publicCat()).expansion.bundles?.find((x) => x.slug === 'test-trio')?.status === 'coming_soon', 'trio soon'), 'the website shows it as Coming Soon (can’t be bought)');
  await api('/api/admin/products/thank-you-card/status', { status: 'available' });
  ok(await until(async () => (await publicCat()).expansion.bundles?.find((x) => x.slug === 'test-trio')?.status === 'available', 'trio back'), 'and Available again once the product is');

  console.log('Packages: order and delete');
  r = await api('/api/admin/bundles/test-trio/delete', {});
  ok(r.status === 409, 'an Available package can’t be deleted');
  await api('/api/admin/bundles', { bundle: { name: 'Throwaway', price: 5, items: [{ product: 'rsvp-card' }] } });
  r = await api('/api/admin/bundles/throwaway/delete', {});
  ok(r.status === 200 && !(await bundle('throwaway')), 'a Hidden package can be deleted');
  const order = (await bundles()).bundles.map((x) => x.slug);
  r = await api('/api/admin/bundles/order', { slugs: ['test-trio', ...order.filter((s) => s !== 'test-trio')] });
  ok(r.status === 200 && (await bundles()).bundles[0].slug === 'test-trio', 'packages can be reordered');
  ok((await (await fetch(BASE + '/sitemap.xml')).text()).includes('/packages/test-trio'), 'the sitemap lists package pages');

  console.log('Packages: what customers see');
  res = await cp.goto(BASE + '/packages', { waitUntil: 'networkidle' });
  ok(res.status() === 200 && (await cp.title()).startsWith('All-in-One Packages'), '/packages is a live page with its own title');
  ok((await cp.locator('[data-bundle]').count()) === 2, 'only the packages that aren’t Hidden');
  const aCard = cp.locator('[data-bundle="engagement-essentials"]');
  const tCardEarly = () => cp.locator('[data-bundle="test-trio"]');
  ok(await aCard.locator('[data-showcase="engagement-essentials"] img').isVisible() && !(await aCard.locator('[data-placeholder]').count()) && /Coming soon/i.test(await aCard.innerText()) && !/RM49/.test(await aCard.innerText()), 'a Coming Soon package: its showcase picture, no price');
  ok(!(await tCardEarly().locator('[data-showcase]').count()), 'a package without a showcase keeps its own picture or the branded placeholder');
  const tCard = cp.locator('[data-bundle="test-trio"]');
  ok(/RM25/.test(await tCard.innerText()) && /save rm\d/i.test(await tCard.getByTestId('bundle-saving').innerText()), 'an Available package: its price and the exact saving');
  await shot(cp, 'packages-desktop');
  await cp.goto(BASE + '/packages/test-trio', { waitUntil: 'networkidle' });
  ok((await cp.getByTestId('bundle-items').locator('li').count()) === 3, 'its page lists what’s inside');
  ok(/Wedding Invitation \(Digital Invitation Bundle\)/.test(await cp.getByTestId('bundle-items').innerText()), 'with the invitation part');
  ok(new RegExp(`Worth RM${String(value).replace('.', '\\.')}`).test(await cp.getByTestId('bundle-worth').innerText()), 'and what it’s worth bought separately');
  ok(/until/.test(await cp.getByTestId('bundle-price').innerText()), 'the promotion’s end date is shown');
  const [pop3] = await Promise.all([cp.waitForEvent('popup'), cp.getByTestId('bundle-actions').getByRole('link', { name: /^Order .* via Threads/ }).click()]);
  await pop3.close();
  const bmsg = await cp.locator('[data-order-dialog] textarea').inputValue();
  ok(/Package: Package T · Test Trio/.test(bmsg) && /Price: RM25 \(Promo\)/.test(bmsg) && /Includes: Wedding Invitation \(Digital Invitation Bundle\), Digital Thank You Card, Digital RSVP Card/.test(bmsg), 'Order via Threads copies the package, price and what it includes');
  await cp.keyboard.press('Escape');
  const ex = cp.getByTestId('suggestions');
  ok(await ex.locator('[data-product="wedding-templates"]').isVisible() && !(await ex.locator('[data-product="wedding-menu"]').count()) && !(await ex.locator('[data-product="rsvp-card"]').count()), 'extras: only Available products that aren’t inside (skippable, no pop-up)');
  await shot(cp, 'package-desktop');
  await cp.goto(BASE + '/packages/engagement-essentials', { waitUntil: 'networkidle' });
  ok(await cp.getByTestId('coming-soon').isVisible() && !(await cp.getByTestId('bundle-actions').getByRole('link', { name: /Order/ }).count()), 'a Coming Soon package has no order button');
  ok(!(await cp.getByTestId('bundle-worth').count()), 'and no saving claim');

  console.log('Packages: showcase pictures (A–E, each on its own page)');
  const SHOW = { 'engagement-essentials': 5, 'wedding-essentials': 5, 'complete-wedding-kit': 8, 'premium-wedding-experience': 11, 'birthday-celebration-kit': 4 };
  const wasHidden = [];
  for (const slug of Object.keys(SHOW)) if ((await bundle(slug)).status === 'hidden') { wasHidden.push(slug); await api(`/api/admin/bundles/${slug}/status`, { status: 'coming_soon' }); }
  await until(async () => (await publicCat()).expansion.bundles?.filter((x) => x.slug in SHOW).length === 5, 'all five listed');
  for (const [slug, n] of Object.entries(SHOW)) {
    await cp.goto(BASE + '/packages/' + slug, { waitUntil: 'networkidle' });
    const img = cp.locator(`[data-showcase="${slug}"] img`);
    const info = await img.evaluate((el) => ({ src: el.currentSrc || el.src, w: el.naturalWidth, h: el.naturalHeight, box: el.getBoundingClientRect(), alt: el.alt })).catch(() => null);
    ok(!!info && info.src.includes(`/brand/packages/${slug}`) && info.w > 500, `${slug}: its own showcase picture loads`);
    ok(!!info && Math.abs(info.box.width / info.box.height - info.w / info.h) < 0.01, `${slug}: shown at its own proportions (not stretched or cropped)`);
    ok((await cp.getByTestId('bundle-items').locator('li').count()) === n && new RegExp(`All ${n} items`).test(await cp.getByTestId('showcase-note').innerText()), `${slug}: what’s inside lists all ${n} items`);
    ok(!!info && new RegExp(`the ${n} items inside`).test(info.alt), `${slug}: the picture’s alt text names the ${n} items`);
    const minis = await cp.locator('[data-mini-card]').evaluateAll((els) => els.map((e) => e.getAttribute('data-mini-card')));
    ok(slug === 'premium-wedding-experience' ? minis.join() === 'seating-chart,direction-card,countdown-video' : !minis.length,
      `${slug}: ${slug === 'premium-wedding-experience' ? 'the 3 items not drawn in the picture are shown as matching mini cards' : 'every item is in the picture (no mini cards)'}`);
    const wm = await cp.locator(`[data-showcase="${slug}"] [data-watermark]`).boundingBox();
    ok(!!wm && !!info && wm.x > info.box.x + info.box.width / 2 && wm.y > info.box.y + info.box.height * 0.85, `${slug}: the watermark sits in the bottom corner, off the sample names`);
  }
  await cp.setViewportSize({ width: 390, height: 844 });
  await cp.goto(BASE + '/packages/premium-wedding-experience', { waitUntil: 'networkidle' });
  const mbox = await cp.locator('[data-showcase] img').boundingBox();
  ok(!!mbox && mbox.width > 330 && mbox.width <= 390 && (await cp.evaluate(() => document.documentElement.scrollWidth)) <= 390, 'phone: the showcase fills the width with no sideways scrolling');
  await shot(cp, 'package-showcase-phone');
  await cp.setViewportSize({ width: 1280, height: 900 });
  for (const slug of wasHidden) await api(`/api/admin/bundles/${slug}/status`, { status: 'hidden' });
  await cp.goto(BASE + '/products', { waitUntil: 'networkidle' });
  ok(await cp.getByTestId('packages-section').isVisible(), '/products shows the packages');
  await cp.goto(BASE + '/', { waitUntil: 'networkidle' });
  ok(await cp.locator('footer a[href="/packages"]').isVisible(), 'the home page footer links to the packages');

  console.log('Packages page (Studio Manager)');
  await page.goto(BASE + '/admin?view=packages', { waitUntil: 'networkidle' });
  await page.locator('[data-bundle="test-trio"]').waitFor();
  ok((await page.locator('[data-bundle]').count()) === 6, 'all packages listed');
  ok(/saves RM/.test(await page.locator('[data-bundle="test-trio"]').getByTestId('worth').innerText()), 'with worth and saving');
  await page.locator('[data-bundle="wedding-essentials"]').getByTestId('status').selectOption('available');
  await alert('can’t be sold yet');
  ok(true, 'making an unready package Available is refused with a reason');
  await shot(page, 'packages-admin-desktop');
  await page.locator('[data-bundle="engagement-essentials"]').getByRole('button', { name: 'Edit' }).click();
  ok((await dlg.getByTestId('bundle-items').locator('li').count()) === 5, 'the editor shows what’s inside');
  await dlg.getByLabel('Package price').fill('55');
  ok(/RM55/.test(await dlg.getByTestId('bundle-check').innerText()), 'the price check updates as you type');
  await dlg.getByRole('button', { name: 'Remove Digital Direction Card' }).click();
  await dlg.getByTestId('add-item').selectOption('welcome-screen');
  ok((await dlg.getByTestId('bundle-items').locator('[data-item="welcome-screen"]').count()) === 1, 'products can be added and removed');
  await page.getByTestId('save-bundle').click();
  await toast('Changes saved');
  const aNow = await bundle('engagement-essentials');
  ok(aNow.price === 55 && aNow.items.some((i) => i.product === 'welcome-screen') && !aNow.items.some((i) => i.product === 'direction-card'), 'saved from the page');
  await dlg.getByRole('button', { name: 'Close' }).click();

  console.log('Customer pages on a phone');
  const cph = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const ph = await cph.newPage();
  ph.on('pageerror', (e) => errors.push('customer phone: ' + e.message));
  for (const u of ['/products', '/products/stationery', '/products/stationery/rsvp-card', '/packages', '/packages/test-trio', '/']) {
    await ph.goto(BASE + u, { waitUntil: 'networkidle' });
    const over = await ph.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(over <= 1, `${u}: no sideways scrolling on a phone (${over}px)`);
    await shot(ph, 'shop-phone' + u.replace(/\//g, '-'));
  }
  await ph.goto(BASE + '/', { waitUntil: 'networkidle' });
  await ph.getByRole('button', { name: 'Open menu' }).click();
  ok(await ph.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Digital Stationery' }).waitFor({ timeout: 5000 }).then(() => true, () => false), 'the phone menu lists the divisions');
  ok(await ph.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'All-in-One Packages' }).isVisible(), 'and the packages');
  for (const w of [768, 1024]) {
    const t = await browser.newContext({ viewport: { width: w, height: 900 } });
    const tp = await t.newPage();
    await tp.goto(BASE + '/', { waitUntil: 'networkidle' });
    const over = await tp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const wrap = await tp.evaluate(() => { const ul = document.querySelector('nav[aria-label="Main"] ul'); return ul ? ul.getBoundingClientRect().height : 0; });
    ok(over <= 1 && wrap < 40, `${w}px: the menu with Products fits on one line (${over}px, ${Math.round(wrap)}px tall)`);
    await t.close();
  }

  console.log('Phone');
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await phone.addCookies([{ name: cookie.split('=')[0], value: cookie.split('=').slice(1).join('='), url: BASE }]);
  const pp = await phone.newPage();
  pp.on('pageerror', (e) => errors.push('phone: ' + e.message));
  for (const v of ['products', 'packages', 'library']) {
    await pp.goto(BASE + `/admin?view=${v}`, { waitUntil: 'networkidle' });
    await pp.getByRole('heading', { level: 1 }).waitFor();
    const over = await pp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(over <= 1, `${v}: no sideways scrolling on a phone (${over}px)`);
    await shot(pp, `${v}-phone`);
  }
  ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
} catch (e) {
  failures++;
  console.error(e);
  console.error(log.slice(-3000));
} finally {
  await browser?.close();
  stop();
}
console.log(failures ? `\n${failures} check(s) failed` : '\nAll products checks passed');
process.exit(failures ? 1 : 0);

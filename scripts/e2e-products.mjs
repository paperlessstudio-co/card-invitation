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
    ['POST', '/api/admin/divisions/stationery'], ['POST', '/api/admin/expansion'], ['GET', '/api/admin/backup/full']]) {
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
  let r = await api('/api/admin/products/rsvp-card/status', { status: 'available' });
  ok(r.status === 422 && /Publish at least one design/.test(r.data.error), 'a product without designs can’t be made Available');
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

  console.log('Unpublishing the last design');
  r = await api('/api/admin/library/RSVP01/status', { status: 'unpublished' });
  ok(r.status === 200 && /Coming Soon/.test(r.data.warning ?? ''), 'the studio is told the product now shows as Coming Soon');
  ok(await until(async () => (await publicCat()).expansion.products.find((p) => p.slug === 'rsvp-card').status === 'coming_soon', 'rsvp coming soon'), 'the website shows it as Coming Soon (can’t be bought)');
  const rs = await product('rsvp-card');
  ok(rs.status === 'available' && rs.shown === 'coming_soon', 'the admin sees “Available, shown as Coming Soon”');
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
  ok(b.kind === 'paperless-full-backup' && b.schema === '7', 'backup of schema 7');
  ok(['orders', 'designs', 'categories', 'settings', 'products', 'library_designs', 'divisions', 'payments', 'events', 'activity'].every((t) => Array.isArray(b.tables[t])), 'has every business table');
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
  const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); };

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
  ok(await ty.locator('.sm-pill', { hasText: 'Coming Soon' }).isVisible(), 'Thank You Card shows Coming Soon');
  ok(/Publish at least one design/.test(await ty.getByTestId('problems').innerText()), 'and what it still needs');
  await ty.getByTestId('status').selectOption('available');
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
  ok(await page.getByTestId('library-list').locator('[data-code="TY01"]').locator('.sm-pill', { hasText: 'Published' }).isVisible(), 'TY01 published from the page');
  await shot(page, 'library-desktop');

  await page.goto(BASE + '/admin?view=products', { waitUntil: 'networkidle' });
  await page.locator('[data-product="thank-you-card"]').getByTestId('status').selectOption('available');
  await toast('Thank You Card is now Available');
  ok((await product('thank-you-card')).status === 'available', 'and the product made Available by the studio');

  console.log('Backups card');
  await page.goto(BASE + '/admin?view=finance', { waitUntil: 'networkidle' });
  ok(await page.getByTestId('full-backup').isVisible(), 'Download full backup is in Finance → Backups');

  console.log('Phone');
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await phone.addCookies([{ name: cookie.split('=')[0], value: cookie.split('=').slice(1).join('='), url: BASE }]);
  const pp = await phone.newPage();
  pp.on('pageerror', (e) => errors.push('phone: ' + e.message));
  for (const v of ['products', 'library']) {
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

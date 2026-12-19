// End-to-end test of online ordering for the new products (expansion Phase 5/6): cart pricing on the server,
// Coming Soon / Hidden can't be bought, All-in-One package orders, extras, products-only orders, per-product
// stages, Canva template links only after payment, best sellers, and the order form on a phone.
// Runs the real Worker locally (wrangler dev, empty local database). Run after `npm run build`:  npm run test:cart
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(import.meta.dirname, '..');
const PORT = 8804, BASE = `http://127.0.0.1:${PORT}`, PASSWORD = 'e2e-cart-password-1';
const state = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-cart-'));
const SHOTS = process.env.SHOTS || '';
let failures = 0;
const ok = (cond, msg) => { if (cond) console.log('  ✓', msg); else { failures++; console.log('  ✗', msg); } };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const inDays = (n) => new Date(Date.now() + 8 * 3600_000 + n * 86400_000).toISOString().slice(0, 10);

if (await fetch(BASE + '/').then(() => true, () => false)) { console.error(`Port ${PORT} is already in use.`); process.exit(1); }
const server = spawn('npx', ['wrangler', 'dev', '--port', String(PORT), '--ip', '127.0.0.1', '--persist-to', state, '--var', `ADMIN_PASSWORD:${PASSWORD}`, '--log-level', 'warn'],
  { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
let log = '';
server.stdout.on('data', (d) => (log += d)); server.stderr.on('data', (d) => (log += d));
const stop = () => { try { process.kill(-server.pid, 'SIGTERM'); } catch { /* gone */ } fs.rmSync(state, { recursive: true, force: true }); };

let cookie = '';
const api = async (p, body, opts = {}) => {
  const r = await fetch(BASE + p, { method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...(opts.anon || !cookie ? {} : { cookie }) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, data, text };
};
const pub = (p, body) => api(p, body, { anon: true });
async function until(test, label, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await test()) return true; await sleep(500); }
  console.log('    (timed out waiting for: ' + label + ')');
  return false;
}
const publicCat = async () => (await fetch(BASE + '/api/catalogue')).json();
const uploadPic = async () => (await (await fetch(BASE + '/api/admin/media?kind=image', { method: 'POST', headers: { cookie, 'content-type': 'image/png', 'x-file-name': 'a.png' }, body: PNG })).json()).src;
const LINK = 'https://www.canva.com/design/DAFcart123/cartSECRETtoken/view?mode=preview';
const YOU = { name: 'Aina Cart', phone: '0123334444', email: '', threads: '@ainacart' };
const EV0 = { type: '', bride: '', groom: '', main: '', bp: '', gp: '', date: '', time: '', venue: '', wording: '', colours: '', music: '', need: '' };
const DETAILS = { names: 'Aina & Hakim', date: inDays(60), message: 'See you there!', rsvp: 'Reply by 1 May to Aina 012-3334444', venue: 'Dewan Seri, Shah Alam', directions: 'Next to the big mosque, parking at the back' };
const order = (o) => ({ type: 'catalogue', you: YOU, design: { code: '', colour: '' }, pkg: '', addons: [], custom: {}, ev: { ...EV0, need: inDays(20) }, refs: [], invite: false, bundle: '', picks: [], items: [], details: DETAILS, ...o });
const draft = (o) => pub('/api/orders/draft', { order: order(o) });
const submit = async (d, receipt = true) => {
  const up = receipt ? await (await fetch(BASE + '/api/uploads?kind=receipt', { method: 'POST', body: PNG, headers: { 'x-file-name': 'r.png' } })).json() : null;
  return pub('/api/orders/submit', { ref: d.ref, token: d.token, receipt: up?.id, terms: true });
};
const track = async (ref) => (await pub('/api/track', { ref, phone: YOU.phone })).data;

let browser;
try {
  for (let i = 0; i < 120; i++) { try { if ((await fetch(BASE + '/')).ok) break; } catch { /* not yet */ } await sleep(500); }
  const login = await fetch(BASE + '/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: PASSWORD }) });
  cookie = (login.headers.get('set-cookie') || '').split(';')[0];
  ok(login.ok, 'signed in');

  console.log('Switch off: nothing new can be ordered');
  let r = await draft({ items: [{ product: 'save-the-date', design: 'STD01', option: '' }] });
  ok(r.status === 422 && r.data.fields?.['items.0'], 'while the products aren’t on the website, a product order is refused');
  r = await draft({ invite: true, design: { code: 'W01', colour: '' }, pkg: 'video-image', ev: { ...EV0, type: 'Kahwin / Wedding', bride: 'Siti Lama', groom: 'Adam Lama', date: inDays(40), time: '11:00 am', venue: 'Dewan Lama, Shah Alam', need: inDays(20) }, details: {} });
  ok(r.status === 200 && r.data.total === 10, `an invitation-only order works exactly as before (Combo promo RM10: ${r.data.total})`);

  console.log('Setting up products (Design Library, Available, package A)');
  const designs = { 'save-the-date': 'STD01', 'thank-you-card': 'TY01', 'rsvp-card': 'RSVP01', 'direction-card': 'DIR01', 'wedding-templates': 'TWED01', 'countdown-video': 'CDV01' };
  for (const [product, code] of Object.entries(designs)) {
    const pic = await uploadPic();
    r = await api('/api/admin/library', { design: { product, code, name: `${code} Sage`, cover: { image: pic, thumb: pic }, ...(product === 'wedding-templates' ? { canvaLink: LINK } : {}) }, status: 'published' });
    if (r.status !== 200) console.log('    library', code, r.status, r.data.error);
    if (product !== 'countdown-video') { r = await api(`/api/admin/products/${product}/status`, { status: 'available' }); if (r.status !== 200) console.log('    status', product, r.status, r.data.error); }
  }
  r = await api('/api/admin/bundles/engagement-essentials/status', { status: 'available' });
  ok(r.status === 200, `package A made Available (${r.status} ${r.data.error ?? ''})`);
  r = await api('/api/admin/expansion', { live: true });
  ok(r.status === 200, 'switched on');
  ok(await until(async () => (await publicCat()).expansion?.bundles?.some((b) => b.slug === 'engagement-essentials' && b.status === 'available'), 'package A on the website'), 'package A is on the website and Available');
  const cat = await publicCat();
  ok(!JSON.stringify(cat).includes('cartSECRETtoken'), 'the Canva link is not in the public catalogue');

  console.log('Products only: prices come from the server');
  r = await draft({ items: [{ product: 'save-the-date', design: 'STD01', option: '' }, { product: 'thank-you-card', design: 'TY01', option: '' }], total: 1, lines: [{ label: 'cheap', amount: 1 }] });
  ok(r.status === 200 && r.data.total === 20, `Save the Date RM10 + Thank You RM10 = RM20, whatever the browser sends (${r.data.total})`);
  ok(r.data.lines.map((l) => l.label).join(' | ') === 'Save the Date · STD01 | Digital Thank You Card · TY01', `one line per product (${r.data.lines.map((l) => l.label).join(' | ')})`);
  const p1 = r.data;
  r = await draft({ items: [{ product: 'countdown-video', design: 'CDV01', option: '' }] });
  ok(r.status === 422 && /can’t be ordered/.test(r.data.fields?.['items.0'] ?? ''), 'a Coming Soon product can’t be bought (even with a published design)');
  r = await draft({ items: [{ product: 'save-the-date', design: 'TY01', option: '' }] });
  ok(r.status === 422 && r.data.fields?.['items.0'], 'a design of another product is refused');
  r = await draft({ items: [{ product: 'save-the-date', design: 'STD01', option: '' }, { product: 'save-the-date', design: 'STD01', option: '' }] });
  ok(r.status === 422 && /twice/.test(r.data.fields?.['items.1'] ?? ''), 'the same product and design twice is refused');
  r = await draft({ items: [] });
  ok(r.status === 422 && r.data.fields?.items, 'an order with nothing in it is refused');
  r = await draft({ items: [{ product: 'save-the-date', design: 'STD01', option: '' }], details: { ...DETAILS, names: '' } });
  ok(r.status === 422 && r.data.fields?.['details.names'], 'the product’s own questions are required');
  r = await draft({ items: [{ product: 'save-the-date', design: 'STD01', option: '' }], details: { ...DETAILS, date: inDays(-3) } });
  ok(r.status === 422 && r.data.fields?.['details.date'], 'an event date in the past is refused');
  r = await draft({ items: [{ product: 'save-the-date', design: 'STD01', option: '' }], ev: { ...EV0 } });
  ok(r.status === 422 && r.data.fields?.['ev.need'], 'a made-to-order product needs a “needed by” date');
  r = await draft({ items: [{ product: 'wedding-templates', design: 'TWED01', option: '' }], ev: { ...EV0 }, details: {} });
  ok(r.status === 200 && r.data.total === 25, `a Canva template needs no details or date (RM${r.data.total})`);
  const canvaDraft = r.data;

  console.log('Hidden products');
  await api('/api/admin/products/direction-card/status', { status: 'hidden' });
  ok(await until(async () => !(await publicCat()).expansion.products.some((p) => p.slug === 'direction-card'), 'hidden'), 'a Hidden product is not on the website');
  r = await draft({ items: [{ product: 'direction-card', design: 'DIR01', option: '' }] });
  ok(r.status === 422 && r.data.fields?.['items.0'], 'and can’t be ordered');
  r = await draft({ bundle: 'engagement-essentials', invite: true, design: { code: 'E01', colour: '' }, picks: [] });
  ok(r.status === 422 && r.data.fields?.bundle, 'a package with a Hidden product inside can’t be ordered');
  await api('/api/admin/products/direction-card/status', { status: 'available' });
  ok(await until(async () => (await publicCat()).expansion.bundles.some((b) => b.slug === 'engagement-essentials' && b.status === 'available'), 'A back'), 'package A is back once the product is Available again');

  console.log('All-in-One package order');
  const EVA = { ...EV0, type: 'Tunang / Engagement', bride: 'Aina Binti Ali', groom: 'Hakim Bin Abu', date: inDays(60), time: '3:00 pm', venue: 'Rumah Aina, Shah Alam, Selangor', need: inDays(30) };
  const picks = [{ design: '', option: '' }, { design: 'STD01', option: '' }, { design: 'TY01', option: '' }, { design: 'RSVP01', option: '' }, { design: 'DIR01', option: '' }];
  r = await draft({ bundle: 'engagement-essentials', invite: true, design: { code: 'W01', colour: '' }, picks, ev: EVA });
  ok(r.status === 422 && r.data.fields?.['design.code'], 'the invitation must be one of the package’s designs (an engagement design)');
  r = await draft({ bundle: 'engagement-essentials', invite: true, design: { code: 'E01', colour: '' }, picks: picks.map((p, i) => (i === 3 ? { design: '', option: '' } : p)), ev: EVA });
  ok(r.status === 422 && r.data.fields?.['picks.3'], 'every product in the package needs its design');
  r = await draft({ bundle: 'engagement-essentials', invite: true, design: { code: 'E01', colour: '' }, picks, ev: EVA, addons: ['rsvp'],
    items: [{ product: 'wedding-templates', design: 'TWED01', option: '' }] });
  ok(r.status === 200 && r.data.total === 49 + 15 + 25, `package RM49 + RSVP add-on RM15 + Canva template RM25 = RM89 (${r.data.total})`);
  ok(/Engagement Essentials/.test(r.data.lines[0]?.label ?? '') && r.data.lines[0].amount === 49, `first line is the package at RM49 (${r.data.lines[0]?.label})`);
  const bundleRef = r.data.ref;
  r = await submit(r.data);
  ok(r.status === 200, 'package order submitted with a receipt');
  let d = (await api(`/api/admin/orders/${bundleRef}`)).data;
  ok(d.items.length === 5 && d.items.filter((i) => i.in_bundle).length === 4, `the order has its 5 products, 4 in the package (${d.items.length})`);
  ok(d.items.every((i) => i.stage === 'To do'), 'every product starts at “To do”');
  ok(d.order.cart?.bundle?.name === 'Engagement Essentials' && d.order.design_code === 'E01' && d.order.total === 89, 'the admin sees the package, the invitation design and the total');
  ok(d.order.payment_status === 'Pending Verification', 'a receipt never confirms the payment by itself');

  console.log('Canva templates: link only after payment');
  let t = await track(bundleRef);
  let canva = t.items?.find((i) => i.canva);
  ok(t.items?.length === 5 && canva && !canva.canvaLink && !JSON.stringify(t).includes('cartSECRETtoken'), 'Track Order lists the products; no Canva link before the payment is approved');
  ok(!JSON.stringify(t).includes('afterPurchase') && !canva.steps, 'no after-purchase steps either');
  await api(`/api/admin/orders/${bundleRef}/payment`, { status: 'confirmed' });
  t = await track(bundleRef);
  canva = t.items.find((i) => i.canva);
  ok(canva.canvaLink === LINK && canva.steps.length > 20, 'after the studio approves the payment: the Canva link and the steps');
  ok((await pub('/api/track', { ref: bundleRef, phone: '0199999999' })).status !== 200, 'Track Order still needs the right phone number');

  console.log('Per-product production stages');
  const sd = d.items.find((i) => i.product === 'save-the-date');
  ok((await pub(`/api/admin/orders/${bundleRef}/items/${sd.id}`, { stage: 'Delivered' })).status === 401, 'changing a product’s stage needs the admin login');
  r = await api(`/api/admin/orders/${bundleRef}/items/${sd.id}`, { stage: 'Bogus' });
  ok(r.status === 422, 'unknown stage refused');
  r = await api(`/api/admin/orders/${bundleRef}/items/${sd.id}`, { stage: 'Delivered', link: 'http://drive.example/x' });
  ok(r.status === 422, 'links must start with https://');
  r = await api(`/api/admin/orders/${bundleRef}/items/${sd.id}`, { stage: 'In progress', link: 'https://drive.google.com/file/d/std', note: 'waiting for photo' });
  ok(r.status === 200 && r.data.items.find((i) => i.id === sd.id).stage === 'In progress', 'stage saved');
  t = await track(bundleRef);
  ok(t.items.find((i) => i.name === 'Save the Date').link === null && !JSON.stringify(t).includes('waiting for photo'), 'the link waits until Delivered; the studio’s note is never shown');
  r = await api(`/api/admin/orders/${bundleRef}/items/${sd.id}`, { stage: 'Delivered' });
  t = await track(bundleRef);
  ok(t.items.find((i) => i.name === 'Save the Date').link === 'https://drive.google.com/file/d/std' && t.items.find((i) => i.name === 'Save the Date').stage === 'Delivered', 'Delivered: the customer gets its link');
  ok(r.data.events.some((e) => e.kind === 'item' && /Save the Date · STD01: In progress → Delivered/.test(e.message)), 'the change is in the order’s history');
  ok(r.status === 200 && r.data.order.payment_status === 'Payment Confirmed', 'item stages don’t touch the payment');

  console.log('Products-only order with a Canva template');
  r = await submit(canvaDraft, false);
  ok(r.status === 200, 'submitted without a receipt (Awaiting Payment)');
  t = await track(canvaDraft.ref);
  ok(t.items.length === 1 && !t.items[0].canvaLink, 'no link while unpaid');
  await fetch(BASE + '/api/uploads?kind=receipt', { method: 'POST', body: PNG, headers: { 'x-file-name': 'r.png' } });
  r = await api(`/api/admin/orders/${canvaDraft.ref}/payment`, { status: 'confirmed' });
  t = await track(canvaDraft.ref);
  ok(t.items[0].canvaLink === LINK, 'paid: the link is there');
  await api(`/api/admin/orders/${canvaDraft.ref}/progress`, { progress: 'Cancelled' });
  t = await track(canvaDraft.ref);
  ok(!t.items?.[0]?.canvaLink, 'a cancelled order loses the link');
  await submit(p1);
  d = (await api(`/api/admin/orders/${p1.ref}`)).data;
  ok(d.order?.package === 'Products only' && d.order.design_code === 'STD01' && d.items.length === 2, 'a products-only order shows as “Products only” with its 2 products');
  const list = (await api('/api/admin/orders')).data;
  ok(JSON.stringify(list).includes(p1.ref), 'and is in the orders list');

  console.log('Best sellers');
  const fin = (await api('/api/admin/finance')).data;
  const sale = fin.sales.find((s) => s.bundle === 'Engagement Essentials');
  ok(sale && sale.products.includes('Editable Wedding Invitation Templates') && sale.category === 'Engagement', `a paid package order counts its package, products and invitation category (${JSON.stringify(sale && { c: sale.category, d: sale.divisions })})`);
  ok(sale?.divisions.length >= 3, 'and every division it bought from');

  console.log('Order form (phone)');
  browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); };
  const cont = async () => { await page.getByRole('button', { name: /^(Continue|Review order)$/ }).click(); await page.waitForTimeout(300); };
  const fill = async (id, v) => { const el = page.locator('#' + id); if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(v); else await el.fill(v); };
  const step = () => page.locator('[data-step]').getAttribute('data-step');

  await page.goto(BASE + '/packages/engagement-essentials', { waitUntil: 'networkidle' });
  await page.getByTestId('order-online').click();
  await page.waitForURL(/\/order$/);
  await page.locator('[data-step="you"]').waitFor();
  ok(/Engagement Essentials/.test(await page.getByTestId('ordering-bundle').innerText()), 'the package page’s Order online opens the form with the package');
  ok((await page.getByTestId('order-total').innerText()).includes('RM49'), 'total RM49 from the start');
  for (const [k, v] of [['name', 'Nur Phone'], ['phone', '0145556666'], ['threads', '@nurphone']]) await fill(`o-you-${k}`, v);
  await cont();
  ok(await step() === 'design' && await page.getByTestId('design-bundle').isVisible(), 'design step shows the package');
  const choices = page.getByTestId('bundle-designs').locator('button');
  ok((await choices.count()) > 0, `only the package’s invitation designs (${await choices.count()})`);
  await choices.first().click();
  await cont();
  ok(await step() === 'package' && await page.getByTestId('cart-bundle').isVisible(), 'package step: a design for every product');
  await shot('cart-bundle-phone');
  await cont();
  ok(await step() === 'extras', 'extras step (optional)');
  ok(await page.getByTestId('cart-suggestions').isVisible() || await page.locator('details summary').isVisible(), 'suggestions or the product list are offered');
  await page.locator('details summary').click();
  await page.getByRole('button', { name: 'Add Editable Wedding Invitation Templates' }).click();
  ok((await page.getByTestId('order-total').innerText()).includes('RM74'), `adding a Canva template: RM49 + RM25 = RM74 (${await page.getByTestId('order-total').innerText()})`);
  await shot('cart-extras-phone');
  await cont();
  ok(await step() === 'details', 'details step');
  for (const [k, v] of [['type', 'Tunang / Engagement'], ['bride', 'Nur Binti Ali'], ['groom', 'Danial Bin Abu'], ['date', inDays(50)], ['time', '3:00 pm'], ['venue', 'Rumah Nur, Shah Alam, Selangor'], ['need', inDays(25)]]) await fill(`o-ev-${k}`, v);
  ok(await page.getByTestId('product-questions').isVisible(), 'the products’ own questions are asked');
  const asked = await page.getByTestId('product-questions').locator('[data-field]').evaluateAll((els) => els.map((e) => e.getAttribute('data-field')));
  ok(!asked.includes('o-details-names') && !asked.includes('o-details-date'), `names and date aren’t asked twice when there is an invitation (${asked.join(', ')})`);
  for (const id of asked) await fill(id, DETAILS[id.replace('o-details-', '')] ?? 'Some details here');
  await cont();
  await page.locator('[data-step="review"]').waitFor({ timeout: 15000 });
  ok((await page.getByTestId('order-total').innerText()).includes('RM74'), 'the server agrees: RM74');
  ok(/Engagement Essentials/.test(await page.locator('[data-step="review"]').innerText()), 'review lists the package');
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(width <= 390, `nothing wider than the phone (${width}px)`);
  await shot('cart-review-phone');
  await page.locator('input[type="checkbox"]').last().check();
  await cont();
  await page.getByRole('button', { name: 'Submit without receipt' }).click();
  await page.waitForURL(/\/order\/success/, { timeout: 15000 });
  ok(true, 'order submitted from a phone');

  console.log('Products only from a product page');
  await page.goto(BASE + '/products/stationery/thank-you-card', { waitUntil: 'networkidle' });
  await page.getByTestId('order-online').click();
  await page.locator('[data-step="you"]').waitFor();
  ok((await page.getByTestId('order-total').innerText()).includes('RM10'), 'Order online starts the form with that product (RM10)');
  for (const [k, v] of [['name', 'Zara Only'], ['phone', '0167778888'], ['threads', '@zaraonly']]) await fill(`o-you-${k}`, v);
  await cont();
  await cont();
  ok(await step() === 'extras' && (await page.getByTestId('cart-items').locator('[data-item]').count()) === 1, 'no invitation package step; the product is in the cart');
  await cont();
  ok(await step() === 'details' && !(await page.locator('#o-ev-type').count()), 'details: only the product’s questions, no invitation fields');
  await fill('o-details-names', 'Zara & Imran'); await fill('o-details-message', 'Thank you for coming!'); await fill('o-ev-need', inDays(10));
  await cont();
  await page.locator('[data-step="review"]').waitFor({ timeout: 15000 });
  ok((await page.getByTestId('order-total').innerText()).includes('RM10'), 'review total RM10');
  ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
} catch (e) {
  failures++;
  console.error(e);
  console.log(log.slice(-3000));
} finally {
  await browser?.close();
  stop();
}
console.log(failures ? `\n${failures} check(s) failed` : '\nAll cart checks passed');
process.exit(failures ? 1 : 0);

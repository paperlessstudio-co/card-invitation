// End-to-end test of online ordering for the new products (expansion Phase 5/6, design-first ordering 2026-12-19):
// products and packages sold WITHOUT sample designs, cart pricing on the server, Coming Soon / Hidden can't be bought
// on their own, a Coming Soon product inside an Available package (D1), stationery matching a design without an
// invitation (D2), Canva-only orders (D3), never charged twice, per-product stages, Canva template links only after
// payment, best sellers, and the design-first order form on a phone.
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

  console.log('Setting up products: no sample designs needed (owner, 2026-12-19)');
  // Only the Canva template needs its design. Save the Date gets one SAMPLE (inspiration only) with an own price of
  // RM99 that must never be charged; the other products have no sample at all.
  let pic = await uploadPic();
  r = await api('/api/admin/library', { design: { product: 'wedding-templates', code: 'TWED01', name: 'TWED01 Sage', cover: { image: pic, thumb: pic }, canvaLink: LINK }, status: 'published' });
  ok(r.status === 200, `Canva template design published (${r.status} ${r.data.error ?? ''})`);
  pic = await uploadPic();
  r = await api('/api/admin/library', { design: { product: 'save-the-date', code: 'STD01', name: 'STD01 Sample', cover: { image: pic, thumb: pic }, price: { base: 99 } }, status: 'published' });
  ok(r.status === 200, `a Save the Date sample published (${r.status} ${r.data.error ?? ''})`);
  for (const product of ['save-the-date', 'thank-you-card', 'rsvp-card', 'wedding-templates']) {
    r = await api(`/api/admin/products/${product}/status`, { status: 'available' });
    if (r.status !== 200) console.log('    status', product, r.status, r.data.error);
  }
  let adm = (await api('/api/admin/products')).data;
  const ty = adm.products.find((p) => p.slug === 'thank-you-card');
  ok(ty.status === 'available' && ty.shown === 'available' && ty.problems.length === 0 && ty.published === 0, 'Thank You Card is Available with NO sample design');
  r = await api('/api/admin/products/birthday-templates/status', { status: 'available' });
  ok(r.status === 422 && /Canva link/.test(r.data.error), 'a Canva template still needs its published design');
  ok(adm.products.find((p) => p.slug === 'direction-card').problems.length === 0, 'Direction Card is ready (price + details) while still Coming Soon');
  r = await api('/api/admin/bundles/engagement-essentials/status', { status: 'available' });
  ok(r.status === 200, `package A made Available while Direction Card is still Coming Soon and nothing has samples (D1) (${r.status} ${r.data.error ?? ''})`);
  await api('/api/admin/products/welcome-screen/status', { status: 'hidden' });
  r = await api('/api/admin/bundles/complete-wedding-kit/status', { status: 'available' });
  ok(r.status === 422 && /Welcome Screen is Hidden/.test(r.data.error), `a package with a Hidden product still can’t be sold (${r.data.error})`);
  await api('/api/admin/products/welcome-screen/status', { status: 'coming_soon' });
  r = await api('/api/admin/expansion', { live: true });
  ok(r.status === 200, 'switched on');
  ok(await until(async () => (await publicCat()).expansion?.bundles?.some((b) => b.slug === 'engagement-essentials' && b.status === 'available'), 'package A on the website'), 'package A is on the website and Available');
  const cat = await publicCat();
  ok(!JSON.stringify(cat).includes('cartSECRETtoken'), 'the Canva link is not in the public catalogue');
  ok(cat.expansion.products.find((p) => p.slug === 'direction-card')?.status === 'coming_soon', 'Direction Card shows as Coming Soon on its own');
  ok(cat.expansion.designs.some((d) => d.code === 'STD01'), 'the sample is on the website (as inspiration)');

  console.log('Stationery matching a design, no invitation (D2): prices come from the server');
  const W01 = { code: 'W01', colour: '' };
  // W04 has a card production template: an order without an invitation must never get one.
  r = await draft({ design: { code: 'W04', colour: '' }, items: [{ product: 'save-the-date', design: 'STD01', option: '' }, { product: 'thank-you-card', design: '', option: '' }], total: 1, lines: [{ label: 'cheap', amount: 1 }] });
  ok(r.status === 200 && r.data.total === 20, `Save the Date RM10 + Thank You RM10 = RM20: the sample’s own RM99 is never charged, whatever the browser sends (${r.data.total})`);
  ok(r.data.lines?.map((l) => l.label).join(' | ') === 'Save the Date | Digital Thank You Card', `one line per product, no template codes (${r.data.lines?.map((l) => l.label).join(' | ')})`);
  const p1 = r.data;
  r = await draft({ items: [{ product: 'thank-you-card', design: '', option: '' }] });
  ok(r.status === 422 && r.data.fields?.['design.code'], 'stationery needs the invitation design it should match');
  r = await draft({ design: W01, items: [{ product: 'countdown-video', design: '', option: '' }] });
  ok(r.status === 422 && /can’t be ordered/.test(r.data.fields?.['items.0'] ?? ''), 'a Coming Soon product can’t be bought on its own');
  r = await draft({ design: W01, items: [{ product: 'direction-card', design: '', option: '' }] });
  ok(r.status === 422 && r.data.fields?.['items.0'], 'Direction Card (Coming Soon on its own) can’t be bought alone');
  r = await draft({ design: W01, items: [{ product: 'save-the-date', design: '', option: '' }, { product: 'save-the-date', design: 'STD01', option: '' }] });
  ok(r.status === 422 && /twice/.test(r.data.fields?.['items.1'] ?? ''), 'the same product twice is refused');
  r = await draft({ design: W01, items: [] });
  ok(r.status === 422 && r.data.fields?.items, 'an order with nothing in it is refused');
  r = await draft({ design: W01, items: [{ product: 'save-the-date', design: '', option: '' }], details: { ...DETAILS, names: '' } });
  ok(r.status === 422 && r.data.fields?.['details.names'], 'the product’s own questions are required');
  r = await draft({ design: W01, items: [{ product: 'save-the-date', design: '', option: '' }], details: { ...DETAILS, date: inDays(-3) } });
  ok(r.status === 422 && r.data.fields?.['details.date'], 'an event date in the past is refused');
  r = await draft({ design: W01, items: [{ product: 'save-the-date', design: '', option: '' }], ev: { ...EV0 } });
  ok(r.status === 422 && r.data.fields?.['ev.need'], 'a made-to-order product needs a “needed by” date');
  r = await draft({ items: [{ product: 'wedding-templates', design: 'TWED01', option: '' }], ev: { ...EV0 }, details: {} });
  ok(r.status === 200 && r.data.total === 25, `Canva templates only (D3): no design to match, no details or date (RM${r.data.total})`);
  const canvaDraft = r.data;

  console.log('Hidden products');
  await api('/api/admin/products/direction-card/status', { status: 'hidden' });
  ok(await until(async () => !(await publicCat()).expansion.products.some((p) => p.slug === 'direction-card'), 'hidden'), 'a Hidden product is not on the website');
  r = await draft({ design: W01, items: [{ product: 'direction-card', design: '', option: '' }] });
  ok(r.status === 422 && r.data.fields?.['items.0'], 'and can’t be ordered');
  r = await draft({ bundle: 'engagement-essentials', invite: true, design: { code: 'E01', colour: '' }, picks: [] });
  ok(r.status === 422 && r.data.fields?.bundle, 'a package with a Hidden product inside can’t be ordered');
  await api('/api/admin/products/direction-card/status', { status: 'coming_soon' });
  ok(await until(async () => (await publicCat()).expansion.bundles.some((b) => b.slug === 'engagement-essentials' && b.status === 'available'), 'A back'), 'package A is back once the product is Coming Soon (not Hidden) again');

  console.log('All-in-One package order: no templates to pick');
  const EVA = { ...EV0, type: 'Tunang / Engagement', bride: 'Aina Binti Ali', groom: 'Hakim Bin Abu', date: inDays(60), time: '3:00 pm', venue: 'Rumah Aina, Shah Alam, Selangor', need: inDays(30) };
  r = await draft({ bundle: 'engagement-essentials', invite: true, design: W01, picks: [], ev: EVA });
  ok(r.status === 422 && r.data.fields?.['design.code'], 'the invitation must be one of the package’s designs (an engagement design)');
  r = await draft({ bundle: 'engagement-essentials', invite: true, design: { code: 'E01', colour: '' }, picks: [], ev: EVA, items: [{ product: 'save-the-date', design: '', option: '' }] });
  ok(r.status === 422 && /already in your package/.test(r.data.fields?.['items.0'] ?? ''), 'a product already in the package can’t be added again (never charged twice)');
  r = await draft({ bundle: 'engagement-essentials', invite: true, design: { code: 'E01', colour: '' }, picks: [], ev: EVA, addons: ['rsvp'],
    items: [{ product: 'wedding-templates', design: 'TWED01', option: '' }] });
  ok(r.status === 200 && r.data.total === 49 + 15 + 25, `no picks: package RM49 + RSVP add-on RM15 + Canva template RM25 = RM89 (${r.data.total})`);
  ok(/Engagement Essentials/.test(r.data.lines?.[0]?.label ?? '') && r.data.lines[0].amount === 49, `first line is the package at RM49 (${r.data.lines?.[0]?.label})`);
  const bundleRef = r.data.ref;
  r = await submit(r.data);
  ok(r.status === 200, 'package order submitted with a receipt');
  let d = (await api(`/api/admin/orders/${bundleRef}`)).data;
  ok(d.items.length === 5 && d.items.filter((i) => i.in_bundle).length === 4, `the order has its 5 products, 4 in the package (${d.items.length})`);
  ok(d.items.filter((i) => i.in_bundle).every((i) => !i.design_code), 'products in the package have no template of their own');
  ok(d.items.some((i) => i.product === 'direction-card' && i.in_bundle), 'Direction Card (Coming Soon on its own) is sold inside the package');
  ok(d.items.every((i) => i.stage === 'To do'), 'every product starts at “To do”');
  ok(d.order.cart?.bundle?.name === 'Engagement Essentials' && d.order.design_code === 'E01' && d.order.total === 89, 'the admin sees the package, the invitation design and the total');
  ok(d.order.cart?.style?.code === 'E01' && d.order.cart.style.invitation === true, 'the order keeps the design the products match');
  ok(d.order.payment_status === 'Pending Verification', 'a receipt never confirms the payment by itself');

  console.log('Canva templates: link only after payment');
  let t = await track(bundleRef);
  let canva = t.items?.find((i) => i.canva);
  ok(t.items?.length === 5 && canva && !canva.canvaLink && !JSON.stringify(t).includes('cartSECRETtoken'), 'Track Order lists the products; no Canva link before the payment is approved');
  ok(t.items.filter((i) => !i.canva).every((i) => /^Custom-designed to match E01/.test(i.design)), `Track Order: each product “Custom-designed to match E01” (${t.items[0]?.design})`);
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
  ok(r.data.events.some((e) => e.kind === 'item' && /Save the Date: In progress → Delivered/.test(e.message)), 'the change is in the order’s history');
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
  ok(d.order?.package === 'Products only' && d.order.design_code === 'W04' && /^Save the Date \(\+1 more\)$/.test(d.order.design_name) && d.items.length === 2,
    `stationery without an invitation: “Products only”, matching W04, with its 2 products (${d.order?.design_code} ${d.order?.design_name})`);
  ok(d.order.cart?.style?.code === 'W04' && d.order.cart.style.invitation === false, 'the admin sees W04 as the style reference (no invitation)');
  t = await track(p1.ref);
  ok(t.items.every((i) => /Custom-designed to match W04/.test(i.design)), 'Track Order: matching W04');
  const prod = (await api(`/api/admin/orders/${p1.ref}/production`)).data;
  ok(!prod?.template, 'no invitation card production for an order without an invitation');
  const list = (await api('/api/admin/orders')).data;
  ok(JSON.stringify(list).includes(p1.ref), 'and is in the orders list');

  console.log('Best sellers');
  const fin = (await api('/api/admin/finance')).data;
  const sale = fin.sales.find((s) => s.bundle === 'Engagement Essentials');
  ok(sale && sale.products.includes('Editable Wedding Invitation Templates') && sale.category === 'Engagement', `a paid package order counts its package, products and invitation category (${JSON.stringify(sale && { c: sale.category, d: sale.divisions })})`);
  ok(sale?.divisions.length >= 3, 'and every division it bought from');
  ok(sale?.productDesigns.every((x) => !/^null|undefined/.test(x)), `product designs list only real designs (${sale?.productDesigns.join(', ')})`);

  console.log('Order form (phone): from a package page');
  browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOTS ? 2 : 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); };
  const cont = async () => { await page.getByRole('button', { name: /^(Continue|Review order)$/ }).click(); await page.waitForTimeout(300); };
  const fill = async (id, v) => { const el = page.locator('#' + id); if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(v); else await el.fill(v); };
  const step = () => page.locator('[data-step]').getAttribute('data-step');
  const total = () => page.getByTestId('order-total').innerText();
  const you = async (name, phone, threads) => { for (const [k, v] of [['name', name], ['phone', phone], ['threads', threads]]) await fill(`o-you-${k}`, v); };

  await page.goto(BASE + '/packages/engagement-essentials', { waitUntil: 'networkidle' });
  ok(await page.getByTestId('inspiration-note').isVisible(), 'the package page explains that everything is custom-designed to match');
  await page.getByTestId('order-online').click();
  await page.waitForURL(/\/order$/);
  await page.locator('[data-step="you"]').waitFor();
  ok(/Engagement Essentials/.test(await page.getByTestId('ordering-bundle').innerText()), 'the package page’s Order online opens the form with the package');
  ok((await total()).includes('RM49'), 'total RM49 from the start');
  await you('Nur Phone', '0145556666', '@nurphone');
  await cont();
  ok(await step() === 'design' && await page.getByTestId('design-bundle').isVisible(), 'design step shows the package');
  const choices = page.getByTestId('bundle-designs').locator('button');
  ok((await choices.count()) > 0, `only the package’s invitation designs (${await choices.count()})`);
  await choices.first().click();
  await cont();
  ok(await step() === 'package' && await page.getByTestId('cart-bundle').isVisible(), 'step 3: the package, with what’s inside');
  ok((await page.getByTestId('cart-designs').count()) === 0, 'no template to choose for any product in the package');
  ok((await page.getByTestId('matches').count()) === 4 && /Custom-designed to match E0/.test(await page.getByTestId('matches').first().innerText()), 'each product says it is custom-designed to match the chosen design');
  ok(await page.getByTestId('inspiration-note').isVisible(), 'the inspiration note is shown');
  await shot('cart-bundle-phone');
  await cont();
  ok(await step() === 'extras', 'add-more step (optional)');
  ok(!(await page.locator('[data-add="save-the-date"]').count()), 'products already in the package aren’t offered again');
  if (!(await page.locator('[data-add="wedding-templates"]').isVisible())) await page.locator('details summary').click();
  await page.getByRole('button', { name: 'Add Editable Wedding Invitation Templates' }).click();
  ok((await total()).includes('RM74'), `adding a Canva template: RM49 + RM25 = RM74 (${await total()})`);
  await shot('cart-extras-phone');
  await cont();
  ok(await step() === 'details', 'details step');
  for (const [k, v] of [['type', 'Tunang / Engagement'], ['bride', 'Nur Binti Ali'], ['groom', 'Danial Bin Abu'], ['date', inDays(50)], ['time', '3:00 pm'], ['venue', 'Rumah Nur, Shah Alam, Selangor'], ['need', inDays(25)]]) await fill(`o-ev-${k}`, v);
  ok(await page.getByTestId('product-questions').isVisible(), 'the products’ own questions are asked');
  const asked = await page.getByTestId('product-questions').locator('[data-field]').evaluateAll((els) => els.map((e) => e.getAttribute('data-field')));
  ok(!asked.includes('o-details-names') && !asked.includes('o-details-date'), `names and date aren’t asked twice when there is an invitation (${asked.join(', ')})`);
  ok(asked.includes('o-details-notes') && /Notes for your stationery/.test(await page.locator('[data-field="o-details-notes"]').innerText()), 'an optional “Notes for your stationery” box');
  for (const id of asked) await fill(id, DETAILS[id.replace('o-details-', '')] ?? 'Some details here');
  await cont();
  await page.locator('[data-step="review"]').waitFor({ timeout: 15000 });
  ok((await total()).includes('RM74'), 'the server agrees: RM74');
  ok(/Engagement Essentials/.test(await page.locator('[data-step="review"]').innerText()), 'review lists the package');
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(width <= 390, `nothing wider than the phone (${width}px)`);
  await shot('cart-review-phone');
  await page.locator('input[type="checkbox"]').last().check();
  await cont();
  await page.getByRole('button', { name: 'Submit without receipt' }).click();
  await page.waitForURL(/\/order\/success/, { timeout: 15000 });
  ok(true, 'order submitted from a phone');

  console.log('Design first: E01 → package or build your own');
  await page.goto(BASE + '/order?code=E01', { waitUntil: 'networkidle' });
  await page.locator('[data-step="you"]').waitFor();
  await you('Lina First', '0171112222', '@linafirst');
  await cont();
  ok(await step() === 'design' && /Choose your invitation design/.test(await page.locator('h1').innerText()), 'step 2: choose your invitation design (E01 chosen)');
  await cont();
  ok(await step() === 'package' && await page.getByTestId('how-to-order').isVisible(), 'step 3: “How would you like to order?”');
  await shot('how-to-order-phone');
  await cont();
  ok(await step() === 'package' && /choose an All-in-One Package or Build Your Own/.test(await page.getByTestId('how-to-order').innerText()), 'Continue without a choice asks for one');
  await page.getByText('All-in-One Package', { exact: true }).click();
  ok(await page.getByTestId('bundle-choices').isVisible() && (await page.getByTestId('bundle-choices').locator('input[name="bundle"]').count()) === 1, 'only the packages for an engagement design (A)');
  ok((await total()).includes('RM49'), `the only package is chosen: RM49 (${await total()})`);
  await page.getByText('Build Your Own Collection', { exact: true }).click();
  ok(!(await page.getByTestId('bundle-choices').count()) && (await total()).includes('RM10'), `Build Your Own: the Combo (promo RM10) (${await total()})`);
  await cont();
  ok(await step() === 'extras' && /Build your collection/.test(await page.locator('h1').innerText()), 'step 4: build your collection');
  ok(await page.getByTestId('inspiration-note').isVisible(), 'with the inspiration note');
  await page.getByRole('button', { name: 'Add Digital Thank You Card' }).click();
  await page.getByRole('button', { name: 'Add Digital RSVP Card' }).click();
  ok((await total()).includes('RM35'), `Combo RM10 + Thank You RM10 + RSVP Card RM15 = RM35 (${await total()})`);
  ok((await page.getByTestId('cart-designs').count()) === 0 && /match E01/.test(await page.getByTestId('cart-items').innerText()), 'no templates to choose: each item matches E01');
  ok((await page.locator('[data-add="save-the-date"]').innerText()).includes('RM10') && await page.locator('[data-add="save-the-date"] [data-testid="samples-link"]').isVisible(), 'Save the Date: its own price (not the sample’s RM99) and a link to its samples');
  await shot('build-phone');
  await cont();
  for (const [k, v] of [['type', 'Tunang / Engagement'], ['bride', 'Lina Binti Ali'], ['groom', 'Amir Bin Abu'], ['date', inDays(50)], ['time', '3:00 pm'], ['venue', 'Rumah Lina, Shah Alam, Selangor'], ['need', inDays(25)]]) await fill(`o-ev-${k}`, v);
  for (const id of await page.getByTestId('product-questions').locator('[data-field]').evaluateAll((els) => els.map((e) => e.getAttribute('data-field')))) await fill(id, DETAILS[id.replace('o-details-', '')] ?? 'Some details here');
  await cont();
  await page.locator('[data-step="review"]').waitFor({ timeout: 15000 });
  const review = await page.locator('[data-step="review"]').innerText();
  ok((await total()).includes('RM35') && /Digital RSVP Card · matches E01/.test(review), 'review: RM35, items matching E01');

  console.log('Stationery only, from a product page (D2)');
  await page.goto(BASE + '/products/stationery/thank-you-card', { waitUntil: 'networkidle' });
  ok(await page.getByTestId('made-note').isVisible() && !(await page.getByTestId('design-picker').count()), 'product page without samples: no template, the made-to-match note');
  await page.getByTestId('order-online').click();
  await page.locator('[data-step="you"]').waitFor();
  ok((await total()).includes('RM10'), 'Order online starts the form with that product (RM10)');
  await you('Zara Only', '0167778888', '@zaraonly');
  await cont();
  ok(await step() === 'design' && /should match/.test(await page.locator('[data-step="design"]').innerText()), 'design step: which invitation design should it match?');
  await cont();
  ok(await step() === 'design', 'a design is needed');
  await page.locator('[data-step="design"] ul button').first().click();
  await cont();
  ok(await step() === 'package', 'step 3');
  if (await page.getByTestId('how-to-order').count()) ok(await page.locator('input[name="way"]').nth(1).isChecked(), 'Build Your Own is chosen');
  ok(await page.getByText('No invitation, stationery only').isVisible() && await page.locator('input[name="pkg"]').last().isChecked(), '“No invitation, stationery only” is chosen');
  await cont();
  ok(await step() === 'extras' && (await page.getByTestId('cart-items').locator('[data-item]').count()) === 1, 'the product is in the cart');
  await cont();
  ok(await step() === 'details' && !(await page.locator('#o-ev-type').count()), 'details: only the product’s questions, no invitation fields');
  await fill('o-details-names', 'Zara & Imran'); await fill('o-details-message', 'Thank you for coming!'); await fill('o-ev-need', inDays(10));
  await cont();
  await page.locator('[data-step="review"]').waitFor({ timeout: 15000 });
  ok((await total()).includes('RM10') && /Matching design/.test(await page.locator('[data-step="review"]').innerText()), 'review total RM10, with the matching design');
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

// End-to-end test of the order system: starts the real Worker locally (wrangler dev, with an empty local
// database and file storage), then goes through a catalogue order, a custom request, Track Order and the admin
// dashboard in a real browser. Run after `npm run build`:  npm run test:orders
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(import.meta.dirname, '..');
const PORT = 8799, BASE = `http://127.0.0.1:${PORT}`, PASSWORD = 'e2e-test-password-1';
const state = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-orders-'));

let failures = 0, browser;
const ok = (cond, msg) => { if (cond) console.log('  ✓', msg); else { failures++; console.log('  ✗', msg); } };

// 1×1 PNG and a tiny PDF, real bytes so the server's file-type check accepts them.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');

if (await fetch(BASE + '/order').then(() => true, () => false)) { console.error(`Port ${PORT} is already in use. Stop the other server first.`); process.exit(1); }
const server = spawn('npx', ['wrangler', 'dev', '--port', String(PORT), '--ip', '127.0.0.1', '--persist-to', state, '--var', `ADMIN_PASSWORD:${PASSWORD}`, '--log-level', 'warn'],
  { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
let log = '';
server.stdout.on('data', (d) => (log += d)); server.stderr.on('data', (d) => (log += d));
// Stops wrangler and everything it started (it runs in its own process group).
const stop = () => { try { process.kill(-server.pid, 'SIGTERM'); } catch { /* gone */ } fs.rmSync(state, { recursive: true, force: true }); };

async function waitForServer() {
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(BASE + '/order'); if (r.ok) return; } catch { /* not yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('wrangler dev did not start:\n' + log);
}

const seen = (loc) => loc.waitFor({ timeout: 8000 }).then(() => true, () => false);
const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

try {
  await waitForServer();
  browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  page.on('dialog', (d) => d.accept());
  const cont = () => page.getByRole('button', { name: /^(Continue|Review order)$/ }).click();
  const noSideScroll = async (label) => ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${label}: no sideways scroll at 390px`);

  /* ---------- catalogue order from a design link ---------- */
  // PROMO (owner, 2026-12-12): every Combo RM10 (site.ts pricing.promo). Set PROMO_COMBO to null when it ends.
  const PROMO_COMBO = 10, comboTotal = `RM${(PROMO_COMBO ?? 20) + 15 + 2}`;
  console.log('Catalogue order (E05 · Combo + RSVP + PDF)');
  await page.goto(BASE + '/order?code=E05&package=video-image&addons=rsvp,pdf', { waitUntil: 'networkidle' });
  ok(await page.getByText('You’re ordering').isVisible(), 'design from the link is shown on step 1');
  ok(new URL(page.url()).search === '', 'link details are removed from the address bar');
  await cont();
  ok(await page.locator('#o-you-name[aria-invalid="true"]').count() === 1, 'empty name is flagged');
  await page.fill('#o-you-name', 'Aina Test');
  await page.fill('#o-you-phone', '012-345 6789');
  await noSideScroll('step 1');
  await cont();
  ok(await page.locator('#o-you-threads[aria-invalid="true"]').count() === 1, 'Threads username is required');
  await page.fill('#o-you-threads', 'aina test!');
  await cont();
  ok(await page.locator('#o-you-threads[aria-invalid="true"]').count() === 1, 'a Threads username with spaces is refused');
  await page.fill('#o-you-threads', 'https://www.threads.com/@Aina.Test_?igshid=x');
  await cont();
  ok(await page.getByText('E05 ·').first().isVisible(), 'step 2 shows the selected design');
  await cont();
  ok(await page.locator('input[name="addon-pdf"]').isChecked(), 'PDF add-on carried from the link');
  ok((await page.getByTestId('order-total').textContent()) === comboTotal, `running total ${comboTotal} (catalogue prices)`);
  await cont();
  await page.selectOption('#o-ev-type', 'Kahwin / Wedding');
  ok(await page.locator('#o-ev-bride').isVisible() && await page.locator('#o-ev-main').count() === 0, 'wedding asks for bride and groom');
  await page.fill('#o-ev-bride', 'Aina');
  await page.fill('#o-ev-groom', 'Hakim');
  await page.fill('#o-ev-date', '2020-01-01');
  await page.fill('#o-ev-time', '11:00 am – 4:00 pm');
  await page.fill('#o-ev-venue', 'Dewan Seri, Jalan 1, Shah Alam');
  await page.fill('#o-ev-need', inDays(1));
  await cont();
  ok(await page.locator('#o-ev-date[aria-invalid="true"]').count() === 1, 'a past event date is refused');
  await page.fill('#o-ev-date', inDays(60));
  ok(/day, /.test(await page.locator('#o-ev-date-help').textContent()), 'weekday shown under the date');
  ok(await page.getByText('sooner than our usual').isVisible(), 'warning for a very soon need-by date');
  await page.fill('#o-ev-need', inDays(30));
  await cont();
  await page.getByTestId('review-total').waitFor();
  ok((await page.getByTestId('review-total').textContent()) === comboTotal, `review total from the server is ${comboTotal}`);
  ok((await page.getByTestId('pay-amount').textContent()) === comboTotal, `payment box asks for ${comboTotal}`);
  ok(await page.locator('img[src="/payment/duitnow-qr.jpg"]').first().isVisible(), 'studio QR shown');
  await page.getByRole('button', { name: 'Enlarge QR' }).click();
  ok(await page.getByRole('dialog', { name: 'Payment QR code' }).isVisible(), 'QR enlarges');
  await page.keyboard.press('Escape');
  await noSideScroll('review');
  await cont();
  ok(await page.getByText('Please agree to the Terms').isVisible(), 'terms must be ticked');
  await page.locator('#o-terms').check();
  await cont();
  ok(await page.getByRole('button', { name: 'Submit without receipt' }).isVisible(), 'without a receipt the button offers Submit without receipt');
  await page.locator('input[type=file]').setInputFiles({ name: 'receipt.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  ok(await page.getByText(/JPG, PNG or PDF/).count() > 0, 'wrong file type explained');
  await page.locator('input[type=file]').setInputFiles({ name: 'receipt.png', mimeType: 'image/png', buffer: PNG });
  await page.getByText('✓ Uploaded').waitFor();
  ok(true, 'receipt uploaded with progress');
  await page.getByRole('button', { name: 'Submit order' }).click();
  await page.waitForURL('**/order/success');
  const ref = (await page.getByTestId('success-ref').textContent()).trim();
  ok(/^PS-[2-9A-HJKMNP-Z]{6}$/.test(ref), `success page shows order number ${ref}`);
  ok(await page.getByText('Pending Verification').isVisible(), 'success page says payment is pending verification');

  /* ---------- tracking ---------- */
  console.log('Track Order');
  await page.goto(BASE + '/order/track', { waitUntil: 'networkidle' });
  await page.fill('#t-ref', ref); await page.fill('#t-phone', '0199999999');
  await page.getByRole('button', { name: 'Track order' }).click();
  ok(await seen(page.getByText('We couldn’t find an order')), 'wrong phone number finds nothing');
  await page.fill('#t-phone', '+60 12 345 6789');
  await page.getByRole('button', { name: 'Track order' }).click();
  ok((await page.getByTestId('track-stage').textContent()) === 'Payment Verification', 'stage: Payment Verification');
  ok((await page.getByTestId('track-payment').textContent()) === 'Pending Verification', 'payment: Pending Verification');
  const pub = await (await fetch(BASE + '/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref, phone: '0123456789' }) })).json();
  const leaked = ['name', 'phone', 'email', 'venue', 'event', 'notes', 'files'].filter((k) => k in pub);
  ok(leaked.length === 0 && !JSON.stringify(pub).includes('Dewan Seri'), 'tracking shows no private details');

  /* ---------- order without a receipt: sent on Threads or uploaded later on Track Order ---------- */
  console.log('Submit without receipt');
  await page.goto(BASE + '/order?code=W01&package=image', { waitUntil: 'networkidle' });
  await page.fill('#o-you-name', 'Nurul Later'); await page.fill('#o-you-phone', '0172223333'); await page.fill('#o-you-threads', '@nurul.later');
  await cont(); await cont(); await cont();
  await page.selectOption('#o-ev-type', 'Aqiqah');
  await page.fill('#o-ev-main', 'Baby Aisyah'); await page.fill('#o-ev-date', inDays(45)); await page.fill('#o-ev-time', '10 am');
  await page.fill('#o-ev-venue', 'Rumah, Kajang'); await page.fill('#o-ev-need', inDays(25));
  await cont();
  await page.getByTestId('review-total').waitFor();
  const laterTotal = (await page.getByTestId('review-total').textContent()).trim();
  await page.locator('#o-terms').check();
  await cont();
  await page.getByRole('button', { name: 'Submit without receipt' }).click();
  await page.waitForURL('**/order/success');
  const lref = (await page.getByTestId('success-ref').textContent()).trim();
  ok(await page.getByText('Please send your payment receipt to us on Threads').isVisible(), `order ${lref} submitted without a receipt: asked to send it on Threads`);
  await page.getByRole('link', { name: 'Track your order' }).click();
  await page.waitForURL('**/order/track**');
  await page.getByRole('button', { name: 'Track order' }).click();
  await page.getByTestId('track-stage').waitFor();
  ok((await page.getByTestId('track-stage').textContent()) === 'Awaiting Payment', 'Track Order shows Awaiting Payment');
  ok((await page.getByTestId('pay-amount').textContent()) === laterTotal, `Track Order shows the QR and amount ${laterTotal}`);
  await page.locator('input[type=file]').setInputFiles({ name: 'later.png', mimeType: 'image/png', buffer: PNG });
  await page.getByText('✓ Uploaded').waitFor();
  await page.getByRole('button', { name: 'Submit receipt' }).click();
  await page.getByText('Receipt received.').waitFor();
  ok((await page.getByTestId('track-payment').textContent()) === 'Pending Verification', 'receipt uploaded later: Pending Verification');

  /* ---------- privacy and access ---------- */
  console.log('Access');
  ok((await fetch(BASE + '/api/admin/orders')).status === 401, 'order list needs the admin login');
  const crossSite = await fetch(BASE + '/api/track', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example' }, body: '{}' });
  ok(crossSite.status === 403, 'requests from other websites are refused');

  /* ---------- admin: verify the payment ---------- */
  console.log('Admin');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + '/admin?view=orders', { waitUntil: 'networkidle' });
  await page.fill('#pw', 'wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  ok(await seen(page.getByText('That password isn’t right.')), 'wrong password refused');
  await page.fill('#pw', PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByTestId('order-list').waitFor();
  ok(await page.getByTestId('order-list').getByText(ref).isVisible(), 'new order in the list');
  ok(await page.getByTestId('order-list').locator('li', { hasText: ref }).getByText('New', { exact: true }).isVisible(), 'marked New');
  await page.getByTestId('order-list').getByText(ref).click();
  await page.getByTestId('detail-ref').waitFor();
  ok(await page.getByText('Dewan Seri').isVisible(), 'admin sees the full details');
  ok(await page.locator('a[href="https://www.threads.com/@aina.test_"]').first().isVisible(), 'pasted Threads link saved as @aina.test_ and linked for the admin');
  const img = page.locator('img[src^="/api/admin/files/"]').first();
  await img.waitFor();
  ok(await img.evaluate((el) => el.complete && el.naturalWidth > 0), 'receipt picture loads for the admin');
  const fileUrl = await img.getAttribute('src');
  ok((await fetch(BASE + fileUrl)).status === 401, 'the same receipt link is private without the login');
  await page.getByRole('button', { name: 'Confirm payment' }).click();
  await page.getByText('Payment confirmed.', { exact: true }).waitFor();
  ok(true, 'payment confirmed by the admin');

  // Receipt (PDF): numbered when the payment is confirmed, for the admin and on Track Order for the customer.
  const year = new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 4);
  await page.getByTestId('receipt-card').waitFor();
  ok((await page.getByTestId('receipt-card').textContent()).includes(`RC-${year}-0001`), `receipt number RC-${year}-0001 given on confirmation`);
  // Fetched from inside the signed-in page (the admin cookie is only sent there).
  const adminGet = (path) => page.evaluate(async (u) => { const r = await fetch(u); const b = new Uint8Array(await r.arrayBuffer()); let t = ''; for (const x of b) t += String.fromCharCode(x); return { status: r.status, type: r.headers.get('content-type'), text: t }; }, path);
  const adminPdf = await adminGet(`/api/admin/orders/${ref}/receipt`);
  ok(adminPdf.status === 200 && adminPdf.type === 'application/pdf' && adminPdf.text.startsWith('%PDF-'), 'admin opens the receipt PDF');
  ok(adminPdf.text.includes(`RC-${year}-0001`) && adminPdf.text.includes('Aina Test') && adminPdf.text.includes('/DCTDecode'), 'receipt PDF has the number, the customer and the logo');
  ok((await fetch(BASE + `/api/admin/orders/${ref}/receipt`)).status === 401, 'admin receipt link is private without the login');
  const docLink = async (body) => fetch(BASE + '/api/track/document', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const linkRes = await docLink({ ref, phone: '0123456789', kind: 'receipt' });
  const { url: rcUrl } = await linkRes.json();
  ok(linkRes.status === 200 && /^\/api\/track\/document\/PS-\w{6}\/receipt\/\d+\/[\w-]+$/.test(rcUrl), 'Track Order gives a short receipt link');
  const custPdf = await fetch(BASE + rcUrl);
  ok(custPdf.status === 200 && custPdf.headers.get('content-type') === 'application/pdf' && Buffer.from(await custPdf.arrayBuffer()).includes(Buffer.from(`RC-${year}-0001`)), 'customer opens the same receipt (same number)');
  ok((await docLink({ ref, phone: '0199999999', kind: 'receipt' })).status === 404, 'wrong phone number: no receipt link');
  ok((await fetch(BASE + rcUrl.replace(/\/[\w-]+$/, '/' + 'x'.repeat(43)))).status === 410, 'a changed link is refused');
  ok((await fetch(BASE + rcUrl.replace(/\/receipt\//, '/quotation/'))).status === 410, 'a receipt link can’t be turned into another document');
  {
    const tp = await ctx.newPage();
    await tp.goto(BASE + `/order/track?ref=${ref}`, { waitUntil: 'networkidle' });
    await tp.fill('#t-phone', '012-345 6789');
    await tp.getByRole('button', { name: 'Track order' }).click();
    await tp.getByTestId('download-receipt').waitFor();
    ok(await tp.getByText(`RC-${year}-0001`, { exact: false }).isVisible(), 'Track Order shows “Your receipt is ready” with its number');
    const [resp] = await Promise.all([tp.waitForResponse((r) => r.url().includes('/receipt/')), tp.getByTestId('download-receipt').click()]);
    ok(resp.status() === 200 && resp.headers()['content-type'] === 'application/pdf', 'Download receipt button opens the PDF');
    await tp.close();
  }
  await page.getByLabel('Status', { exact: true }).selectOption('In Design');
  await page.getByRole('button', { name: 'Update progress' }).click();
  await page.getByText('Progress updated to In Design.', { exact: true }).waitFor();
  await page.getByLabel('Private notes').fill('Client wants gold font');
  await page.getByRole('button', { name: 'Save notes' }).click();
  await page.getByText('Notes saved.', { exact: true }).waitFor();
  ok(await page.getByText('Payment Confirmed').first().isVisible(), 'history shows the payment confirmation');

  // Guest wording, filled in from the order (in Malay), for the couple to send to their guests.
  const evDay = inDays(60), [ey, em, ed] = evDay.split('-').map(Number);
  const tarikh = `${['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'][new Date(Date.UTC(ey, em - 1, ed)).getUTCDay()]}, ${ed} ${['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'][em - 1]} ${ey}`;
  await page.getByLabel('Template', { exact: true }).selectOption({ label: 'Guest wording (with RSVP)' });
  const msg = () => page.getByTestId('message-text').inputValue();
  let w = await msg();
  ok(w.includes('UNDANGAN MAJLIS WALIMATUL URUS') && w.includes(`Tarikh: ${tarikh}`) && w.includes('Dewan Seri, Jalan 1, Shah Alam') && w.includes('11:00 am – 4:00 pm'), `guest wording filled: ${tarikh}, time and venue`);
  ok(/walimatul urus puteri kami:\n\nAina\nbersama pasangannya\nHakim/.test(w), 'bride’s side: puteri kami, Aina with Hakim');
  ok(w.includes('[Parents’ names]') && w.includes('[RSVP deadline]'), 'what the order doesn’t have is left in [brackets] to fill in');
  await page.getByRole('button', { name: /Groom’s family/ }).click();
  w = await msg();
  ok(/putera kami:\n\nHakim\nbersama pasangannya\nAina/.test(w), 'groom’s side: putera kami, Hakim with Aina');
  await page.getByTestId('message-text').fill(w.replace('[RSVP deadline]', '1 Mac'));
  ok((await msg()).includes('sebelum 1 Mac'), 'the wording can be edited before copying');
  if (process.env.SHOTS) {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.getByTestId('message-text').scrollIntoViewIfNeeded();
    await page.locator('section', { has: page.getByTestId('message-text') }).screenshot({ path: process.env.SHOTS + '/guest-wording.png' });
    await page.setViewportSize({ width: 1280, height: 900 });
  }
  await page.getByLabel('Template', { exact: true }).selectOption({ label: 'Guest wording (without RSVP)' });
  w = await msg();
  ok(w.includes('JEMPUTAN MAJLIS PERKAHWINAN') && !w.includes('RSVP') && !w.includes('Bersama-sama keluarga') && !w.includes('—'), 'without RSVP: no RSVP, no empty family line');
  const csv = await page.evaluate(async () => (await fetch('/api/admin/export.csv')).text());
  ok(csv.includes(ref) && csv.includes('Client wants gold font'), 'CSV export has the order');

  /* ---------- my checklist (draft → finalize → deliver after the payment is confirmed) ---------- */
  console.log('My Checklist');
  await page.goto(BASE + '/admin?view=checklist', { waitUntil: 'networkidle' });
  const open = page.getByTestId('checklist-open');
  const task = (kind) => open.locator(`li[data-ref="${ref}"][data-task="${kind}"]`);
  const tick = async (kind, toast) => { await task(kind).getByRole('checkbox').click(); await page.getByText(toast, { exact: true }).waitFor(); };
  ok(await seen(task('draft')), 'confirming the payment put "Draft" for the order on today’s checklist');
  ok((await task('draft').innerText()).includes('Step 1 of 3') && (await task('draft').innerText()).includes('Aina'), 'Draft shows the order number, step and customer');
  await tick('draft', 'Draft done ✓ Finalize is next.');
  ok(await seen(task('finalize')), 'ticking Draft adds Finalize');
  ok(await page.getByTestId('checklist-done').locator(`li[data-ref="${ref}"][data-task="draft"]`).isVisible(), 'Draft is under Done today');
  await page.getByTestId('checklist-done').locator(`li[data-ref="${ref}"][data-task="draft"]`).getByRole('checkbox').click();
  await page.getByText('Unticked.', { exact: true }).waitFor();
  ok(await seen(task('draft')) && (await task('finalize').count()) === 0, 'unticking Draft takes Finalize back off');
  await tick('draft', 'Draft done ✓ Finalize is next.');
  await tick('finalize', 'Finalized ✓ Deliver is next.');
  ok(await seen(task('deliver')) && (await task('deliver').innerText()).includes('Deliver Google Drive link to customer'), 'ticking Finalize adds "Deliver Google Drive link to customer"');
  await tick('deliver', 'Done ✓');
  ok((await open.locator(`li[data-ref="${ref}"]`).count()) === 0, 'all three steps done: nothing left open for the order');
  // Own tasks: add, carried over to the next days until ticked, delete.
  await page.getByTestId('task-input').fill('Order new font licence');
  await page.getByTestId('task-add').click();
  await page.getByText('Added to today ✓', { exact: true }).waitFor();
  ok(await open.locator('li[data-task="own"]', { hasText: 'Order new font licence' }).isVisible(), 'own task added to today');
  const sql = (command) => new Promise((res) => { const c = spawn('npx', ['wrangler', 'd1', 'execute', 'paperless-orders', '--local', '--persist-to', state, '--command', command], { cwd: root, stdio: 'ignore' }); c.on('exit', res); });
  const myt2 = new Date(Date.now() + 8 * 3600_000 - 2 * 86400_000).toISOString().slice(0, 10); // 2 days ago, Malaysia time
  await sql(`UPDATE tasks SET due = '${myt2}' WHERE title = 'Order new font licence'`);
  await page.getByTestId('refresh').first().click();
  await seen(open.getByText(/Carried over from .* · 2 days/));
  ok(await open.locator('li[data-task="own"]', { hasText: 'Order new font licence' }).getByText(/Carried over from .* · 2 days/).isVisible(), 'not ticked 2 days ago: still on today’s list, marked "Carried over · 2 days"');
  const badge = await page.evaluate(async () => (await (await fetch('/api/admin/overview')).json()).counts.checklist);
  ok(badge === 1, `dashboard counts 1 open task (${badge})`);
  await open.locator('li[data-task="own"]', { hasText: 'Order new font licence' }).getByRole('button', { name: 'Delete' }).click();
  await page.getByText('Deleted.', { exact: true }).waitFor();
  ok(await seen(page.getByText('All done for today ✿').first()), 'own task deleted: all done for today');
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle' });
  ok(await page.getByTestId('checklist').first().isVisible(), 'the checklist is on the dashboard');
  // Day 7 after delivery (the "save files by" day): "Delete files from Google Drive" comes on the checklist by itself.
  const mytDay = (n) => new Date(Date.now() + 8 * 3600_000 + n * 86400_000).toISOString().slice(0, 10);
  const post = (url, body) => page.evaluate(async ([u, b]) => (await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).json(), [url, body]);
  await post(`/api/admin/orders/${ref}/delivery`, { status: 'Delivered', deliveredOn: mytDay(-6), links: { drive: 'https://drive.google.com/drive/folders/e2e' } });
  await page.goto(BASE + '/admin?view=checklist', { waitUntil: 'networkidle' });
  ok((await task('files').count()) === 0, 'delivered 6 days ago: no "delete files" task yet');
  await post(`/api/admin/orders/${ref}/delivery`, { status: 'Delivered', deliveredOn: mytDay(-7), links: { drive: 'https://drive.google.com/drive/folders/e2e' } });
  await page.getByTestId('refresh').first().click();
  ok(await seen(task('files')) && (await task('files').innerText()).includes('Delete files from Google Drive'), 'day 7 after delivery: "Delete files from Google Drive" is on today’s checklist');
  ok(await task('files').getByRole('link', { name: 'Open Drive folder ↗' }).isVisible(), 'it has the order’s Drive folder link');
  const ov = await page.evaluate(async () => (await fetch('/api/admin/overview')).json());
  ok(ov.notifications.some((n) => n.kind === 'files' && n.ref === ref), 'it is in Notifications too');
  ok(ov.today.filesToRemove.some((n) => n.ref === ref), 'and in Today’s "Files to remove from Google Drive"');
  await tick('files', 'Files deleted ✓ Order marked “Files removed”.');
  let od = await page.evaluate(async (r) => (await fetch(`/api/admin/orders/${r}`)).json(), ref);
  ok(od.order.delivery.status === 'Files removed', 'ticking it marks the order’s delivery "Files removed"');
  const ov2 = await page.evaluate(async () => (await fetch('/api/admin/overview')).json());
  ok(!ov2.notifications.some((n) => n.kind === 'files' && n.ref === ref) && !ov2.today.filesToRemove.some((n) => n.ref === ref), 'files removed: gone from Notifications and Today');
  await page.getByTestId('checklist-done').locator(`li[data-ref="${ref}"][data-task="files"]`).getByRole('checkbox').click();
  await page.getByText('Unticked.', { exact: true }).waitFor();
  od = await page.evaluate(async (r) => (await fetch(`/api/admin/orders/${r}`)).json(), ref);
  ok(od.order.delivery.status === 'Delivered' && await seen(task('files')), 'unticking puts it back to "Delivered" and on the list');
  await post(`/api/admin/orders/${ref}/delivery`, { status: 'Delivered', deliveredOn: mytDay(-7), downloadBy: mytDay(2), links: { drive: 'https://drive.google.com/drive/folders/e2e' } });
  await page.getByTestId('refresh').first().click();
  await page.waitForTimeout(800);
  ok((await task('files').count()) === 0, 'a later "save files by" day moves the task to that day');
  await post(`/api/admin/orders/${ref}/delivery`, { status: 'Files removed', deliveredOn: mytDay(-7), links: { drive: 'https://drive.google.com/drive/folders/e2e' } });
  const cl = await page.evaluate(async () => (await fetch('/api/admin/checklist')).json());
  ok(cl.done.some((t) => t.ref === ref && t.kind === 'files') && !cl.later.some((t) => t.kind === 'files'), '"Files removed" in the order ticks the task');
  // Draft messages: reply within 24 hours, no reply = approved (owner, 2026-12-14). A saved copy of the old wording follows the new one.
  const tplText = async () => (await page.evaluate(async () => (await fetch('/api/admin/templates')).json())).templates.find((t) => t.id === 'draft-ready').text;
  ok((await tplText()).includes('reply within 24 hours') && (await tplText()).includes('take the draft as approved'), 'draft message asks for a reply within 24 hours, else approved');
  const OLD_DRAFT = 'Hi {firstName}! Your draft for order {ref} is ready. Please check every detail (names, date, time, venue) and let us know if it’s approved or what you’d like changed. You have {revisionsLeft} minor revision(s) included.';
  await post('/api/admin/templates', { templates: [{ id: 'draft-ready', text: OLD_DRAFT }] });
  ok((await tplText()).includes('reply within 24 hours'), 'an unchanged saved copy of the old draft message shows the new wording');
  await post('/api/admin/templates', { templates: [{ id: 'draft-ready', text: 'My own draft wording {ref}' }] });
  ok((await tplText()) === 'My own draft wording {ref}', 'the studio’s own edited wording is kept');
  await post('/api/admin/templates', { templates: [] });

  /* ---------- custom request ---------- */
  console.log('Custom request');
  const cpage = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage();
  cpage.on('pageerror', (e) => errors.push(e.message));
  cpage.on('dialog', (d) => d.accept());
  const ccont = () => cpage.getByRole('button', { name: /^(Continue|Review order)$/ }).click();
  // The admin has the order list open while the request comes in.
  await page.goto(BASE + '/admin?view=orders', { waitUntil: 'networkidle' });
  await cpage.goto(BASE + '/order?type=custom', { waitUntil: 'networkidle' });
  await cpage.fill('#o-you-name', 'Siti Custom'); await cpage.fill('#o-you-phone', '0111234567'); await cpage.fill('#o-you-threads', 'siti_custom');
  await ccont();
  ok(await cpage.getByText('RSVP is not included in the starting price.').isVisible(), 'custom: RSVP note shown');
  await ccont();
  ok(await cpage.locator('#o-custom-desc[aria-invalid="true"]').count() === 1, 'custom: description required');
  await cpage.fill('#o-custom-desc', 'Pastel garden arch with our names in gold');
  await cpage.locator('input[type=file]').setInputFiles([{ name: 'ref1.png', mimeType: 'image/png', buffer: PNG }]);
  await cpage.getByText('✓ Uploaded').waitFor();
  await ccont();
  ok((await cpage.getByTestId('order-total').textContent()) === 'RM45', 'custom combo starts from RM45');
  await ccont();
  await cpage.selectOption('#o-ev-type', 'Birthday');
  ok(await cpage.locator('#o-ev-main').isVisible(), 'birthday asks for one name');
  await cpage.fill('#o-ev-main', 'Adam'); await cpage.fill('#o-ev-date', inDays(40)); await cpage.fill('#o-ev-time', '3 pm');
  await cpage.fill('#o-ev-venue', 'Rumah, Jalan 2, Bangi'); await cpage.fill('#o-ev-need', inDays(20));
  await ccont();
  await cpage.getByTestId('review-total').waitFor();
  ok((await cpage.getByTestId('review-total').textContent()) === 'Quotation Pending', 'review says Quotation Pending');
  ok(await cpage.getByTestId('pay-amount').count() === 0, 'no payment asked before the quotation');
  await cpage.locator('#o-terms').check();
  await cpage.getByRole('button', { name: 'Submit request' }).click();
  await cpage.waitForURL('**/order/success');
  const cref = (await cpage.getByTestId('success-ref').textContent()).trim();
  ok(await cpage.getByText('quotation', { exact: false }).first().isVisible(), `custom request ${cref} received`);
  ok(await page.getByTestId('order-list').getByText(cref).count() === 0, 'new request not in the open list yet');
  await page.locator('[data-testid=refresh]:visible').click();
  await page.getByTestId('order-list').getByText(cref).waitFor({ timeout: 5000 });
  ok(true, 'Refresh button shows the new request without reloading the page');

  // Admin sends a quotation.
  await page.goto(BASE + '/admin?view=orders', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /^Custom requests/ }).click();
  await page.getByTestId('order-list').getByText(cref).click();
  await page.getByTestId('detail-ref').waitFor();
  ok(await page.locator('img[alt="ref1.png"]').isVisible(), 'reference picture visible to the admin');
  await page.getByLabel('Quotation amount (RM)').fill('55'); await page.getByLabel('What’s included (shown to the customer)').fill('Combo with illustrated arch');
  await page.getByRole('button', { name: 'Set quotation' }).click();
  await page.getByText(/Quotation RM55 saved/).waitFor();
  ok(await page.getByRole('button', { name: 'Copy quotation message' }).isVisible(), 'quotation message ready to copy');
  ok(await page.getByRole('button', { name: 'Confirm payment' }).count() === 0, 'no payment to confirm before a receipt');
  const qPdf = await adminGet(`/api/admin/orders/${cref}/quotation`);
  ok(qPdf.status === 200 && qPdf.text.includes('QUOTATION'), 'admin opens the quotation PDF');
  ok((await adminGet(`/api/admin/orders/${cref}/receipt`)).status === 409, 'no receipt before the payment is confirmed');

  // Customer approves and pays on Track Order.
  await cpage.goto(BASE + `/order/track?ref=${cref}`, { waitUntil: 'networkidle' });
  ok((await cpage.inputValue('#t-ref')) === cref, 'Track Order prefilled from the link');
  await cpage.fill('#t-phone', '011-123 4567');
  await cpage.getByRole('button', { name: 'Track order' }).click();
  ok((await cpage.getByTestId('track-stage').textContent()) === 'Quotation Ready', 'customer sees Quotation Ready');
  ok(await cpage.getByTestId('download-quotation').isVisible() && await cpage.getByTestId('download-receipt').count() === 0, 'customer can download the quotation (no receipt yet)');
  {
    const r = await fetch(BASE + '/api/track/document', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: cref, phone: '0111234567', kind: 'quotation' }) });
    const q = await fetch(BASE + (await r.json()).url);
    const qb = Buffer.from(await q.arrayBuffer());
    ok(q.status === 200 && qb.includes(Buffer.from('RM55.00')) && qb.includes(Buffer.from('Combo with illustrated arch')), 'quotation PDF has the amount and what’s included');
    const rr = await fetch(BASE + '/api/track/document', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: cref, phone: '0111234567', kind: 'receipt' }) });
    ok(rr.status === 409, 'customer gets no receipt before the payment is confirmed');
  }
  await cpage.getByRole('button', { name: 'Approve quotation · RM55' }).click();
  await cpage.getByTestId('pay-amount').waitFor();
  ok((await cpage.getByTestId('pay-amount').textContent()) === 'RM55', 'payment box asks for the quoted RM55');
  await cpage.locator('input[type=file]').setInputFiles({ name: 'bank.pdf', mimeType: 'application/pdf', buffer: PDF });
  await cpage.getByText('✓ Uploaded').waitFor();
  await cpage.getByRole('button', { name: 'Submit receipt' }).click();
  await cpage.getByText('Receipt received.').waitFor();
  ok((await cpage.getByTestId('track-payment').textContent()) === 'Pending Verification', 'custom payment now Pending Verification');
  await noSideScroll('track');

  ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await browser.close();
} catch (e) {
  failures++;
  console.error(e);
  console.error('\n--- server log ---\n' + log.slice(-3000));
  // Show what was on screen when it stopped.
  for (const c of browser?.contexts() ?? []) for (const p of c.pages()) console.error('\n--- page', p.url(), '---\n', (await p.locator('main, body').first().innerText().catch(() => '')).slice(0, 1500));
} finally {
  stop();
}
console.log(failures ? `\n${failures} check(s) failed` : '\nAll order-system checks passed');
process.exit(failures ? 1 : 0);

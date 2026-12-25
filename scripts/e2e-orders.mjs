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
  const errors = (globalThis.pageErrors = []);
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

  /* ---------- order without a receipt: uploaded later on Track Order ---------- */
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
  ok(await page.getByText('Please upload your payment receipt on Track Order').isVisible(), `order ${lref} submitted without a receipt: asked to upload it on Track Order`);
  ok(/We don’t send drafts by chat/.test(await page.getByTestId('success-track').innerText()), 'the order page says drafts are on Track Order, not in chat');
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
  await page.getByRole('button', { name: 'Approve payment' }).click();
  await page.getByText('Payment approved.', { exact: true }).waitFor();
  ok(true, 'payment confirmed by the admin');
  // First draft: 2 working days (Mon–Fri) after the payment, shown to the customer on Track Order.
  const wd = new Date(new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10) + 'T00:00:00Z');
  for (let n = 2; n > 0;) { wd.setUTCDate(wd.getUTCDate() + 1); if (![0, 6].includes(wd.getUTCDay())) n--; }
  const dueDay = wd.toISOString().slice(0, 10);
  const dueOrder = await page.evaluate(async (u) => (await fetch(u)).json(), `/api/admin/orders/${ref}`);
  const dueView = await (await fetch(BASE + '/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref, phone: dueOrder.order.phone }) })).json();
  ok(dueOrder.order.draft_due === dueDay && dueView.draftBy?.day === dueDay && !dueView.draftBy.late, `draft expected by ${dueDay}, also on Track Order`);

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
  // Draft messages: reply within 3 days, no reply = approved (owner, 2026-12-23). A saved copy of the old wording follows the new one.
  const tplText = async () => (await page.evaluate(async () => (await fetch('/api/admin/templates')).json())).templates.find((t) => t.id === 'draft-ready').text;
  ok((await tplText()).includes('reply within 3 days') && !(await tplText()).includes('24 hours') && (await tplText()).includes('take the draft as approved'), 'draft message asks for a reply within 3 days, else approved');
  const OLD_DRAFT = 'Hi {firstName}! Your draft for order {ref} is ready. Please check every detail (names, date, time, venue) and let us know if it’s approved or what you’d like changed. You have {revisionsLeft} minor revision(s) included.';
  await post('/api/admin/templates', { templates: [{ id: 'draft-ready', text: OLD_DRAFT }] });
  ok((await tplText()).includes('reply within 3 days'), 'an unchanged saved copy of the old draft message shows the new wording');
  // Drafts and updates are on Track Order only (owner, 2026-12-23): the wording saved before that follows the new one.
  await post('/api/admin/templates', { templates: [{ id: 'received', text: 'Hi {firstName}! Thank you for your order {ref} ({design} · {package}). We’ve received your receipt and will verify the payment shortly. Track your order anytime: {track}' }] });
  const tpls = (await page.evaluate(async () => (await fetch('/api/admin/templates')).json())).templates;
  ok(/not in chat/.test(tpls.find((t) => t.id === 'received').text) && /on Track Order by \{draftDue\}/.test(tpls.find((t) => t.id === 'payment-confirmed').text), 'messages send customers to Track Order for drafts and updates');
  await post('/api/admin/templates', { templates: [{ id: 'draft-ready', text: 'My own draft wording {ref}' }] });
  ok((await tplText()) === 'My own draft wording {ref}', 'the studio’s own edited wording is kept');
  await post('/api/admin/templates', { templates: [{ id: 'draft-ready', text: 'Sila balas dalam 24 jam / within 24 hours {ref}' }] });
  ok((await tplText()) === 'Sila balas dalam 3 hari / within 3 days {ref}', 'a 24-hour limit in the studio’s own wording becomes 3 days');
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
  ok(await page.getByRole('button', { name: 'Approve payment' }).count() === 0, 'no payment to approve before a receipt');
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

  /* ---------- 2026-12-17: Express add-on, draft on Track Order, delivery links, reviews, unfinished orders, stats ---------- */
  console.log('Express · draft approval · delivery · review');
  await sql('DELETE FROM rate_limits');
  const xctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const xp = await xctx.newPage();
  xp.on('pageerror', (e) => errors.push(e.message));
  xp.on('dialog', (d) => d.accept());
  const xcont = () => xp.getByRole('button', { name: /^(Continue|Review order)$/ }).click();
  await xp.goto(BASE + '/order?code=W01&package=image&addons=express', { waitUntil: 'networkidle' });
  await xp.fill('#o-you-name', 'Farah Express'); await xp.fill('#o-you-phone', '0135556666'); await xp.fill('#o-you-threads', 'farah.x');
  await xcont(); await xcont();
  ok(await xp.locator('input[name="addon-express"]').isChecked(), 'Express add-on carried from the link');
  ok((await xp.getByTestId('order-total').textContent()) === 'RM13', 'Static RM8 + Express RM5 = RM13');
  await xcont();
  await xp.selectOption('#o-ev-type', 'Aqiqah');
  await xp.fill('#o-ev-main', 'Baby Hana'); await xp.fill('#o-ev-date', inDays(10)); await xp.fill('#o-ev-time', '10 am');
  await xp.fill('#o-ev-venue', 'Rumah, Bangi'); await xp.fill('#o-ev-need', inDays(5));
  await xcont();
  await xp.getByTestId('review-total').waitFor();
  await xp.locator('#o-terms').check();
  await xcont();
  await xp.locator('input[type=file]').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: PNG });
  await xp.getByText('✓ Uploaded').waitFor();
  await xp.getByRole('button', { name: 'Submit order' }).click();
  await xp.waitForURL('**/order/success');
  const xref = (await xp.getByTestId('success-ref').textContent()).trim();
  ok(/^PS-/.test(xref), `express order ${xref} submitted`);

  await page.goto(BASE + '/admin?view=orders', { waitUntil: 'networkidle' });
  ok(await page.getByTestId('order-list').locator('li', { hasText: xref }).getByText('⚡ Express').isVisible(), 'order list marks it ⚡ Express');
  await page.getByTestId('order-list').getByText(xref).click();
  await page.getByTestId('detail-ref').waitFor();
  await page.getByRole('button', { name: 'Approve payment' }).click();
  await page.getByText('Payment approved.', { exact: true }).waitFor();
  let xd = await page.evaluate(async (r) => (await fetch(`/api/admin/orders/${r}`)).json(), xref);
  const in24 = new Date(Date.now() + 8 * 3600_000 + 86400_000).toISOString().slice(0, 10);
  ok(xd.order.express === true && xd.order.draft_due === in24, `express: draft due within 24 hours (${xd.order.draft_due})`);
  const xcl = await page.evaluate(async () => (await fetch('/api/admin/checklist')).json());
  ok(xcl.open.some((t) => t.ref === xref && t.kind === 'draft' && /Express/.test(t.note || '')), 'its Draft task says ⚡ Express');

  // The studio uploads the draft (Files → Drafts) and marks it sent: the customer sees it on Track Order.
  const adminPost = (u, b) => page.evaluate(async ([u, b]) => { const r = await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, body: await r.json().catch(() => null) }; }, [u, b]);
  const uploadDraft = () => page.evaluate(async ([u, bytes]) => (await fetch(u, { method: 'POST', body: new Uint8Array(bytes), headers: { 'x-file-name': 'draft.png' } })).status, [`/api/admin/orders/${xref}/files?kind=draft`, [...PNG]]);
  const DLINK = 'https://drive.google.com/file/d/draft-e2e/view';
  const trackApi = async () => (await fetch(BASE + '/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: xref, phone: '0135556666' }) })).json();
  ok((await adminPost(`/api/admin/orders/${xref}/revision`, { action: 'draft-sent' })).status === 422 && !(await trackApi()).draft, 'a draft with no link and no file is refused');
  ok((await adminPost(`/api/admin/orders/${xref}/revision`, { action: 'draft-sent', link: 'javascript:alert(1)' })).status === 422, 'a draft link must be https');
  ok((await uploadDraft()) === 200, 'draft picture uploaded');
  await adminPost(`/api/admin/orders/${xref}/revision`, { action: 'draft-sent' });
  const track = async () => {
    await xp.goto(BASE + `/order/track?ref=${xref}`, { waitUntil: 'networkidle' });
    await xp.fill('#t-phone', '013-555 6666');
    await xp.getByRole('button', { name: 'Track order' }).click();
    await xp.getByTestId('track-stage').waitFor();
  };
  await track();
  ok(await seen(xp.getByTestId('draft-section')), 'Track Order shows “Please check your draft”');
  const dv = await (await fetch(BASE + '/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: xref, phone: '0135556666' }) })).json();
  ok(!dv.draftBy, 'the expected date goes once the draft is up');
  ok(Date.parse(dv.draft.replyBy) - Date.parse(dv.draft.sentAt) === 3 * 86400_000 && await xp.getByText('If we don’t hear from you within 3 days').isVisible(), 'the customer has 3 days to reply');
  const dimg = xp.getByTestId('draft-section').locator('img').first();
  ok(await dimg.evaluate((el) => el.complete ? el.naturalWidth > 0 : new Promise((r) => { el.onload = () => r(el.naturalWidth > 0); el.onerror = () => r(false); })), 'the draft picture loads');
  ok(await xp.locator('.draft-mark').first().isVisible(), 'with a DRAFT mark over it');
  if (process.env.SHOTS) await xp.getByTestId('draft-section').screenshot({ path: process.env.SHOTS + '/track-draft.png' });
  const dsrc = await dimg.getAttribute('src');
  ok((await fetch(BASE + dsrc.replace(/\/[\w-]+$/, '/' + 'x'.repeat(43)))).status === 410, 'a changed draft link is refused');
  await xp.getByRole('button', { name: 'Request changes' }).click();
  await xp.getByRole('button', { name: 'Send changes' }).click();
  ok(await seen(xp.getByText('Please tell us what you’d like to change.')), 'changes need a note');
  await xp.fill('#dr-text', 'Please change the time to 11 am');
  await xp.getByRole('button', { name: 'Send changes' }).click();
  ok(await seen(xp.getByText('We’ve received your changes')), 'customer sends changes from Track Order');
  ok((await xp.getByTestId('draft-section').count()) === 0, 'the draft waits for the update');
  xd = await page.evaluate(async (r) => (await fetch(`/api/admin/orders/${r}`)).json(), xref);
  ok(xd.order.progress === 'Revision' && xd.order.revisions.at(-1).text === 'Please change the time to 11 am' && xd.order.revisions.at(-1).by === 'customer', 'the order shows Revision with the customer’s note');
  // The updated draft is only a link, sent from the order page.
  await page.goto(BASE + `/admin?order=${xref}`, { waitUntil: 'networkidle' });
  await page.getByLabel('Draft link').fill(DLINK);
  await page.getByRole('button', { name: 'Send updated draft' }).click();
  await page.getByText('Draft is on the customer’s Track Order.').waitFor();
  if (process.env.SHOTS) await page.getByRole('button', { name: 'Send updated draft' }).locator('xpath=../..').screenshot({ path: process.env.SHOTS + '/admin-draft-link.png' });
  await adminPost(`/api/admin/orders/${xref}/delivery`, { status: 'Not started', links: {} });
  ok((await trackApi()).draft?.link === DLINK, 'saving Delivery keeps the draft link');
  await track();
  ok(await xp.getByTestId('draft-link').getAttribute('href') === DLINK && await xp.getByTestId('draft-link').isVisible(), 'the customer gets the draft link on Track Order');
  if (process.env.SHOTS) await xp.getByTestId('draft-section').screenshot({ path: process.env.SHOTS + '/track-draft-link.png' });
  ok(await seen(xp.getByTestId('draft-section')) && await xp.getByText('1 of 2 left').isVisible(), 'updated draft: 1 of 2 revisions left');
  await xp.getByRole('button', { name: 'Approve draft' }).click();
  ok(await seen(xp.getByText('Thank you for approving your draft!')), 'customer approves the draft');
  ok(await xp.getByTestId('approved-note').isVisible(), 'Track Order then says the final files are being prepared');
  xd = await page.evaluate(async (r) => (await fetch(`/api/admin/orders/${r}`)).json(), xref);
  ok(xd.order.approval_status === 'Approved' && xd.order.progress === 'Completed', 'order marked Approved / Completed');
  const again = await fetch(BASE + '/api/track/draft', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: xref, phone: '0135556666', action: 'changes', text: 'one more' }) });
  ok(again.status === 409, 'no more answers once approved');
  ok(!(await trackApi()).draft, 'the draft link goes once approved');
  await adminPost(`/api/admin/orders/${xref}/revision`, { action: 'draft-sent' });
  ok((await trackApi()).draft?.link === DLINK, 'a draft sent after approval shows again');
  await adminPost(`/api/admin/orders/${xref}/revision`, { action: 'approved' });

  // Delivered: final links on Track Order, then the review form.
  ok((await fetch(BASE + '/api/track/review', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: xref, phone: '0135556666', rating: 5, text: 'Too early to review', name: 'Farah', consent: true }) })).status === 409, 'no review before delivery');
  await adminPost(`/api/admin/orders/${xref}/delivery`, { status: 'Delivered', deliveredOn: mytDay(0), links: { drive: 'https://drive.google.com/drive/folders/final-e2e' } });
  await track();
  ok(await seen(xp.getByTestId('delivery-section')), 'Track Order shows “Your invitation is ready”');
  ok(await xp.getByTestId('delivery-section').locator('a[href="https://drive.google.com/drive/folders/final-e2e"]').isVisible(), 'with the Google Drive link');
  ok(await xp.getByTestId('delivery-section').getByText('Please download and save your files by').isVisible(), 'and the save-by date');
  const rf = xp.getByTestId('review-form');
  if (process.env.SHOTS) await xp.screenshot({ path: process.env.SHOTS + '/track-delivered.png', fullPage: true });
  ok(await rf.isVisible() && (await xp.inputValue('#rv-name')) === 'Farah', 'review form, name prefilled with the first name');
  await rf.getByRole('radio', { name: '5 stars' }).click();
  await xp.fill('#rv-text', 'So pretty and done in a day, thank you!');
  await rf.getByRole('button', { name: 'Send review' }).click();
  ok(await seen(xp.getByText('Please tick the box to let us show your review.')), 'consent is required');
  await rf.getByRole('checkbox').check();
  await rf.getByRole('button', { name: 'Send review' }).click();
  ok(await seen(xp.getByTestId('review-thanks')) && await xp.getByText('We read every review before it goes on our website.').isVisible(), 'review received, waits for the studio');
  const ov3 = await page.evaluate(async () => (await fetch('/api/admin/overview')).json());
  ok(ov3.counts.reviews === 1, 'dashboard counts 1 review to check');
  await xp.goto(BASE + '/', { waitUntil: 'networkidle' });
  ok((await xp.getByTestId('home-reviews').count()) === 0, 'not on the website before the studio publishes it');
  await page.goto(BASE + '/admin?view=reviews', { waitUntil: 'networkidle' });
  const pend = page.getByTestId('reviews-pending');
  await pend.getByText('So pretty and done in a day').waitFor();
  await pend.getByRole('button', { name: 'Publish' }).click();
  await page.getByTestId('reviews-done').getByText('So pretty and done in a day').waitFor();
  ok(true, 'studio publishes it in Reviews');
  await xp.goto(BASE + '/', { waitUntil: 'networkidle' });
  ok(await seen(xp.getByTestId('home-reviews').getByText('So pretty and done in a day')), 'the review is on the home page');
  ok(await xp.getByTestId('home-reviews').getByText('— Farah').isVisible(), 'with the name the customer chose');
  if (process.env.SHOTS) { await xp.getByTestId('home-reviews').scrollIntoViewIfNeeded(); await xp.waitForTimeout(900); await xp.getByTestId('home-reviews').screenshot({ path: process.env.SHOTS + '/home-reviews.png' }); }
  const added = await adminPost('/api/admin/reviews', { name: 'Aina & Hakim', rating: 5, text: 'Beautiful invitation, everyone loved it.' });
  ok(added.status === 200, 'studio can add a review by hand');
  const allRv = (await page.evaluate(async () => (await fetch('/api/admin/reviews')).json())).reviews;
  const hand = allRv.find((r) => r.name === 'Aina & Hakim');
  ok(hand?.status === 'published' && hand.source === 'studio', 'added review is published');
  await adminPost(`/api/admin/reviews/${hand.id}`, { action: 'hide' });
  await xp.goto(BASE + '/', { waitUntil: 'networkidle' });
  await xp.getByTestId('home-reviews').waitFor();
  ok((await xp.getByTestId('home-reviews').getByText('Beautiful invitation').count()) === 0, 'a hidden review leaves the website');
  await xctx.close();

  /* ---------- unfinished orders (filled in, not submitted) ---------- */
  console.log('Unfinished orders');
  const uctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const up = await uctx.newPage();
  const ucont = () => up.getByRole('button', { name: /^(Continue|Review order)$/ }).click();
  await up.goto(BASE + '/order?code=W01&package=video', { waitUntil: 'networkidle' });
  await up.fill('#o-you-name', 'Lina Unfinished'); await up.fill('#o-you-phone', '0147778888'); await up.fill('#o-you-threads', 'lina.u');
  await ucont(); await ucont(); await ucont();
  await up.selectOption('#o-ev-type', 'Birthday');
  await up.fill('#o-ev-main', 'Lina'); await up.fill('#o-ev-date', inDays(30)); await up.fill('#o-ev-time', '3 pm');
  await up.fill('#o-ev-venue', 'Rumah, Kajang'); await up.fill('#o-ev-need', inDays(20));
  await ucont();
  await up.getByTestId('review-total').waitFor();
  await uctx.close();
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle' });
  const unf = page.getByTestId('unfinished');
  ok(await seen(unf.getByText('Lina Unfinished')), 'dashboard lists the order that was filled in but not submitted');
  const lina = unf.locator('li', { hasText: 'Lina Unfinished' });
  ok((await lina.innerText()).includes('W01') && (await lina.innerText()).includes('Threads @lina.u'), 'with the design, total and Threads username');
  await lina.getByRole('button', { name: 'I sent it' }).click();
  ok(await seen(lina.getByText('Messaged', { exact: true })), '“I sent it” marks it Messaged');
  await lina.getByRole('button', { name: 'Dismiss' }).click();
  await page.getByText('Removed from the list.', { exact: true }).waitFor();
  ok((await unf.getByText('Lina Unfinished').count()) === 0, 'Dismiss takes it off the list');

  /* ---------- website stats ---------- */
  console.log('Website stats');
  const beat = (events, ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1') => fetch(BASE + '/api/stats', { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': ua }, body: JSON.stringify({ events }) });
  ok((await beat([{ kind: 'visit' }, { kind: 'page', key: 'home' }, { kind: 'design', key: 'W01' }, { kind: 'funnel', key: 'order' }])).status === 204, 'a visit is counted');
  await beat([{ kind: 'design', key: 'W01' }]);
  ok((await beat([{ kind: 'visit' }], 'Googlebot/2.1')).status === 204, 'search robots are ignored');
  ok((await beat([{ kind: 'nope', key: '<script>' }])).status === 400, 'unknown events are refused');
  ok((await fetch(BASE + '/api/admin/stats')).status === 401, 'stats need the admin login');
  const st = await page.evaluate(async () => (await fetch('/api/admin/stats?days=7')).json());
  ok(st.totals.visits === 1 && st.totals.order === 1, `visits 1 (robot not counted), order form opened 1 (${st.totals.visits}, ${st.totals.order})`);
  const w01 = st.designs.find((d) => d.code === 'W01');
  ok(w01?.views === 2 && w01.orders >= 2 && w01.paid >= 1, `W01: 2 views, ${w01?.orders} orders, ${w01?.paid} paid`);
  ok(st.totals.submit >= 4 && st.totals.paid >= 2, `orders submitted ${st.totals.submit}, paid ${st.totals.paid}`);
  await page.goto(BASE + '/admin?view=stats', { waitUntil: 'networkidle' });
  ok(await seen(page.getByTestId('stats-totals')) && await page.getByTestId('stats-designs').getByText('W01').first().isVisible(), 'Website Stats page shows the numbers and designs');
  if (process.env.SHOTS) { await page.setViewportSize({ width: 390, height: 900 }); await page.waitForTimeout(500); await page.screenshot({ path: process.env.SHOTS + '/stats.png', fullPage: true }); await page.goto(BASE + '/admin?view=reviews', { waitUntil: 'networkidle' }); await page.screenshot({ path: process.env.SHOTS + '/reviews-admin.png', fullPage: true }); await page.setViewportSize({ width: 1280, height: 900 }); }

  /* ---------- studio workflow: standard and custom tracks (owner, 2026-12-19) ---------- */
  let customRef = '';
  console.log('Workflow stages');
  {
    const api = (u, b) => page.evaluate(async ([u, b]) => { const r = await fetch(u, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, body: await r.json().catch(() => null) }; }, [u, b]);
    const file = (r, kind) => page.evaluate(async ([u, bytes]) => (await fetch(u, { method: 'POST', body: new Uint8Array(bytes), headers: { 'x-file-name': 'file.png' } })).status, [`/api/admin/orders/${r}/files?kind=${kind}`, [...PNG]]);
    const stageOf = async (r) => (await api(`/api/admin/orders/${r}`)).body.order.stage;
    // A standard catalogue order, placed with a receipt (as the order form does).
    const ev = { type: 'Kahwin / Wedding', bride: 'Siti Workflow', groom: 'Adam Workflow', main: '', bp: '', gp: '', date: inDays(40), time: '11:00 am', venue: 'Dewan Workflow, Shah Alam', wording: '', colours: '', music: '', need: inDays(20) };
    const draft = await (await fetch(BASE + '/api/orders/draft', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ order: { type: 'catalogue', you: { name: 'Wan Flow', phone: '0127778888', email: '', threads: '@wanflow' }, design: { code: 'W01', colour: '' }, pkg: 'video-image', addons: [], custom: {}, ev, refs: [] } }) })).json();
    const up = await (await fetch(BASE + '/api/uploads?kind=receipt', { method: 'POST', body: PNG, headers: { 'x-file-name': 'r.png' } })).json();
    await fetch(BASE + '/api/orders/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: draft.ref, token: draft.token, receipt: up.id, terms: true }) });
    const w = draft.ref;
    ok(await stageOf(w) === 'Payment Pending Verification', `${w}: receipt uploaded → Payment Pending Verification (never approved by itself)`);
    const steps = [
      ['payment', { status: 'confirmed' }, 'Payment Approved'],
      ['file:draft', null, 'Draft Ready'],
      ['revision', { action: 'draft-sent' }, 'Draft Sent to Customer'],
      ['revision', { action: 'request', text: 'Bigger names please' }, 'Revision Requested'],
      ['revision', { action: 'draft-sent' }, 'Revised Draft Sent'],
      ['revision', { action: 'approved' }, 'Customer Approved Draft'],
      ['file:final', null, 'Final Files Generated'],
      ['delivery', { links: { drive: 'https://drive.google.com/drive/folders/test' }, status: 'Ready to deliver' }, 'Google Drive Link Added'],
      ['delivery', { links: { drive: 'https://drive.google.com/drive/folders/test' }, status: 'Delivered' }, 'Delivered / Completed'],
    ];
    let all = true;
    for (const [action, body, want] of steps) {
      if (action.startsWith('file:')) await file(w, action.slice(5)); else await api(`/api/admin/orders/${w}/${action}`, body);
      const got = await stageOf(w);
      if (got !== want) { all = false; console.log(`    after ${action}: expected ${want}, got ${got}`); }
    }
    ok(all, 'standard order moves through every stage by itself (payment → draft → revision → approval → final → Drive link → delivered)');
    const wd = (await api(`/api/admin/orders/${w}`)).body;
    const times = wd.events.filter((e) => e.kind === 'stage');
    ok(times.length >= 10 && times.every((e) => e.at), `each stage change is in the history with its time (${times.length})`);
    ok(!wd.events.some((e) => e.value === 'Generating Draft'), 'no AI generation is claimed');

    // Hand-set stage holds until the next real change, and refuses stages of the other track.
    const xs = await stageOf(xref);
    ok((await api(`/api/admin/orders/${xref}/stage`, { stage: 'In Manual Production' })).status === 400, 'a custom-only stage is refused on a standard order');
    ok((await api(`/api/admin/orders/${xref}/stage`, { stage: 'Generating Draft' })).status === 400, '“Generating Draft” can’t be set by hand');
    await api(`/api/admin/orders/${xref}/stage`, { stage: 'Draft Ready', note: 'checking' });
    const xd2 = (await api(`/api/admin/orders/${xref}`)).body.order;
    ok(xd2.stage === 'Draft Ready' && xd2.stage_manual === true, `stage set by hand (${xs} → Draft Ready)`);
    await api(`/api/admin/orders/${xref}/stage`, { stage: '' });
    ok(await stageOf(xref) === xs, 'Automatic brings the worked-out stage back');

    // Custom order recorded by the studio (arranged by DM): separate track, CUSTOM label, never on the AI Studio board.
    ok((await api('/api/admin/orders', { you: { name: 'X', phone: '12' }, pkg: 'video' })).status === 422, 'recording a custom order needs a name and a Malaysian phone');
    const cr = await api('/api/admin/orders', { you: { name: 'Nurul Custom', phone: '011-2223 3344', threads: 'nurulc' }, pkg: 'video-image', price: '60', custom: { desc: 'Floral arch with our photo' }, ev: { type: 'Aqiqah', main: 'Baby Aisyah' }, needBy: inDays(30) });
    const c = cr.body?.order;
    customRef = c?.ref;
    ok(cr.status === 200 && c.type === 'custom' && c.source === 'studio' && c.quote_amount === 60 && c.payment_status === 'Awaiting Payment', `custom order ${c?.ref} recorded with agreed price RM60, waiting for payment`);
    ok(c.stage === 'Order Submitted', 'custom order starts at Order Submitted');
    await api(`/api/admin/orders/${c.ref}/payment`, { status: 'confirmed' });
    ok(await stageOf(c.ref) === 'Payment Approved', 'custom: Payment Approved after the studio approves it');
    await api(`/api/admin/orders/${c.ref}/stage`, { stage: 'Awaiting Customer Information' });
    ok(await stageOf(c.ref) === 'Awaiting Customer Information', 'custom: Awaiting Customer Information set by hand');
    await api(`/api/admin/orders/${c.ref}/progress`, { progress: 'In Design' });
    ok(await stageOf(c.ref) === 'In Manual Production', 'custom: In Manual Production');
    await file(c.ref, 'draft');
    ok(await stageOf(c.ref) === 'Draft Ready', 'custom: my own draft uploaded → Draft Ready');
    await api(`/api/admin/orders/${c.ref}/revision`, { action: 'approved' });
    await file(c.ref, 'final');
    ok(await stageOf(c.ref) === 'Final Files Ready', 'custom: final files uploaded → Final Files Ready (custom wording)');
    {
      const tp = await ctx.newPage();
      await tp.goto(BASE + `/order/track?ref=${c.ref}`, { waitUntil: 'networkidle' });
      await tp.fill('#t-phone', '011-2223 3344');
      await tp.getByRole('button', { name: 'Track order' }).click();
      ok(await seen(tp.getByTestId('track-stage')), 'the customer can follow the recorded custom order on Track Order');
      await tp.close();
    }

    // The pages.
    await page.goto(BASE + `/admin?view=orders&order=${c.ref}`, { waitUntil: 'networkidle' });
    await page.getByTestId('workflow').waitFor();
    ok(await page.getByText('CUSTOM ORDER · manual production').isVisible(), 'custom order page has the CUSTOM label');
    ok(await page.getByTestId('workflow').locator('[aria-current=step]').textContent().then((t) => t.includes('Final Files Ready')), 'Workflow card shows the custom track and the current stage');
    await page.goto(BASE + `/admin?view=orders&order=${w}`, { waitUntil: 'networkidle' });
    await page.getByTestId('workflow').waitFor();
    ok(await page.getByTestId('workflow').locator('li[data-stage="Generating Draft"]').count() === 1 && await page.getByText('Standard catalogue order').isVisible(), 'standard order page shows the standard track');
    await page.goto(BASE + '/admin?view=studio', { waitUntil: 'networkidle' });
    await page.getByTestId('studio-board').waitFor();
    const board = await page.getByTestId('studio-board').innerText();
    ok(!board.includes(c.ref) && (await page.getByTestId('engine-status').innerText()).includes('no AI'), 'AI Studio: standard orders only, and says plainly how drafts are made (no AI) and that the renderer isn’t connected');
    await page.goto(BASE + '/admin?view=requests', { waitUntil: 'networkidle' });
    await page.getByTestId('custom-production').waitFor();
    ok((await page.getByTestId('custom-production').innerText()).includes(c.ref), 'Custom Orders → In production lists it under its stage');
    await page.goto(BASE + '/admin?view=delivery', { waitUntil: 'networkidle' });
    const row = page.getByTestId('delivery-board').locator(`li[data-ref="${c.ref}"]`);
    await row.waitFor();
    await row.getByLabel('Google Drive link').fill('https://drive.google.com/drive/folders/custom1');
    await row.getByRole('button', { name: 'Save link' }).click();
    await page.getByText('Google Drive link saved.', { exact: true }).waitFor();
    ok(await stageOf(c.ref) === 'Google Drive Link Added', 'Delivery Management: Drive link saved → Google Drive Link Added');
    await page.getByTestId('delivery-board').locator(`li[data-ref="${c.ref}"]`).getByRole('button', { name: 'Mark delivered' }).click();
    await page.getByText(`${c.ref} marked Delivered.`, { exact: true }).waitFor();
    ok(await stageOf(c.ref) === 'Delivered / Completed', 'Mark delivered → Delivered / Completed');
    const nav = await page.locator('aside nav').textContent();
    ok(['Dashboard Overview', 'Order Management', 'AI Studio', 'Custom Orders', 'Payment Management', 'Delivery Management', 'Design Management', 'Settings'].every((x) => nav.includes(x)), 'menu has the eight sections');
    if (process.env.SHOTS) for (const v of ['studio', 'delivery', 'requests']) { await page.goto(BASE + '/admin?view=' + v, { waitUntil: 'networkidle' }); await page.screenshot({ path: `${process.env.SHOTS}/${v}.png`, fullPage: true }); }
  }

  /* ---------- production from the W04 template: fill → check → draft → approve & send → final (no AI) ---------- */
  console.log('Production from templates');
  {
    const api = (u, b) => page.evaluate(async ([u, b]) => { const r = await fetch(u, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, body: await r.json().catch(() => null) }; }, [u, b]);
    const ev = { type: 'Kahwin / Wedding', bride: 'NUR ALIA BINTI AHMAD', groom: 'Muhammad Amir Hakim bin Zainal', main: '', bp: 'Ahmad bin Hassan & Rohana binti Musa', gp: '', date: inDays(45), time: '11.30 am - 4.30 pm', venue: 'Dewan Serbaguna Taman Melati, Jalan Melati 3, 53100 Kuala Lumpur', wording: 'Ali 0123456789, Aminah 0198765432', colours: '', music: '', need: inDays(25) };
    const draft = await (await fetch(BASE + '/api/orders/draft', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ order: { type: 'catalogue', you: { name: 'Alia Template', phone: '0124445555', email: '', threads: '@aliat' }, design: { code: 'W04', colour: '' }, pkg: 'video-image', addons: [], custom: {}, ev, refs: [] } }) })).json();
    const up = await (await fetch(BASE + '/api/uploads?kind=receipt', { method: 'POST', body: PNG, headers: { 'x-file-name': 'r.png' } })).json();
    await fetch(BASE + '/api/orders/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: draft.ref, token: draft.token, receipt: up.id, terms: true }) });
    const r = draft.ref;
    let p = (await api(`/api/admin/orders/${r}/production`)).body;
    ok(p.template?.code === 'W04' && p.rev === 1 && p.template.products.join() === 'card,video', `${r}: W04 template found, card filled from the order form (revision 1)`);
    ok(p.card.first.name === 'Nur Alia' && p.card.first.bin === 'binti Ahmad' && p.card.second.name === 'Muhammad Amir Hakim' && p.card.monogram.join('') === 'AA', 'names, bin/binti and monogram filled by rules');
    ok(/^(Ahad|Isnin|Selasa|Rabu|Khamis|Jumaat|Sabtu)$/.test(p.card.day) && p.card.times[0][1] === '11.30 Pagi – 4.30 Petang' && p.card.contacts.length === 2, `Malay day (${p.card.day}), time and contacts filled`);
    ok(!p.checks.some((f) => f.level === 'missing'), 'nothing missing for this order');
    ok((await api(`/api/admin/orders/${r}/production`, { action: 'render', mode: 'draft' })).status === 409, 'no draft before the payment is approved');
    await api(`/api/admin/orders/${r}/payment`, { status: 'confirmed' });
    p = (await api(`/api/admin/orders/${r}/production`, { action: 'save', card: { ...p.card, hosts: ['', ''] }, note: 'test' })).body;
    ok(p.rev === 2 && p.checks.some((f) => f.field === 'hosts' && f.level === 'missing'), 'an edit is saved as revision 2; an empty field is flagged');
    const blocked = await api(`/api/admin/orders/${r}/production`, { action: 'render', mode: 'draft' });
    ok(blocked.status === 400 && /hosts/i.test(blocked.body.error), 'a draft is refused while something is missing');
    p = (await api(`/api/admin/orders/${r}/production`, { action: 'save', card: { ...p.card, hosts: ['Ahmad bin Hassan', 'Rohana binti Musa'] } })).body;
    const again = (await api(`/api/admin/orders/${r}/production`, { action: 'save', card: p.card })).body;
    ok(p.rev === 3 && again.rev === 3 && again.revisions.length === 3, 'revision 3 saved; saving the same text again adds nothing; earlier revisions kept');
    p = (await api(`/api/admin/orders/${r}/production`, { action: 'render', mode: 'draft' })).body;
    const job = p.jobs[0];
    ok(job.status === 'queued' && job.rev === 3 && job.link, 'Generate draft → job queued from revision 3 (renderer not connected: it waits)');
    ok((await api(`/api/admin/orders/${r}/production`, { action: 'render', mode: 'draft' })).status === 409, 'a second tap can’t start a second render');
    ok((await api(`/api/admin/orders/${r}`)).body.order.stage === 'Generating Draft', 'stage: Generating Draft');
    const bad = job.link.replace(/\/([A-Za-z0-9_-]+)$/, '/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
    ok((await fetch(bad)).status === 410, 'a changed job link is refused');
    ok((await fetch(BASE + '/studio-tpl/W04/static')).status === 404 && (await fetch(BASE + '/api/admin/studio-tpl/W04/static')).status === 401
      && (await page.evaluate(async () => (await fetch('/api/admin/studio-tpl/W04/static')).status)) === 200, 'production templates are only served to the signed-in studio');

    // The renderer: the same script GitHub Actions runs (video shortened to 3 seconds for the test).
    const render = (link) => new Promise((resolve) => { const pr = spawn('node', ['production/render.mjs', link], { cwd: root, env: { ...process.env, PS_RENDER_SECONDS: '3' }, stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; pr.stdout.on('data', (d) => { out += d; }); pr.stderr.on('data', (d) => { out += d; }); pr.on('close', (code) => resolve({ code, out })); });
    let rr = await render(job.link);
    ok(rr.code === 0, `renderer made the draft${rr.code ? ': ' + rr.out.slice(-300) : ''}`);
    p = (await api(`/api/admin/orders/${r}/production`)).body;
    const done = p.jobs[0];
    const d1 = (await api(`/api/admin/orders/${r}`)).body;
    const gen = d1.files.filter((f) => f.kind === 'gen_draft');
    ok(done.status === 'done' && gen.map((f) => f.name).sort().join('|') === `DRAFT_${r}_Card Invitation.png|DRAFT_${r}_Video.mp4`, `draft files named DRAFT_${r}_Card Invitation / DRAFT_${r}_Video`);
    ok(d1.order.stage === 'Draft Ready' && !d1.files.some((f) => f.kind === 'draft'), 'stage Draft Ready; nothing is shown to the customer yet');
    ok((await fetch(job.link)).status === 409, 'a finished job link can’t be used again');
    const png = await page.evaluate(async (id) => { const b = new Uint8Array(await (await fetch('/api/admin/files/' + id)).arrayBuffer()); const v = new DataView(b.buffer); return [v.getUint32(16), v.getUint32(20)]; }, gen.find((f) => f.mime === 'image/png').id);
    ok(png[0] === 1080 && png[1] === 1920, `card is ${png.join('×')}`);
    const trackBefore = await (await fetch(BASE + '/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: r, phone: '0124445555' }) })).json();
    ok(!trackBefore.extras?.draft && !JSON.stringify(trackBefore).includes('DRAFT_'), 'Track Order shows no draft before you approve it');

    // UI: the production card on the order page.
    await page.goto(BASE + `/admin?view=orders&order=${r}`, { waitUntil: 'networkidle' });
    await page.getByTestId('production').waitFor();
    const frame = page.frameLocator('[data-testid=production] iframe').first();
    ok(await seen(frame.getByText('Nur Alia')) , 'live preview shows the real template with the card text');
    ok(await page.getByTestId('approve-send-draft').isVisible(), 'Approve & send draft is offered for the finished draft');
    await page.getByTestId('approve-send-draft').click();
    await page.getByText('Draft approved and shown on Track Order.', { exact: true }).waitFor();
    const d2 = (await api(`/api/admin/orders/${r}`)).body;
    ok(d2.order.stage === 'Draft Sent to Customer' && d2.order.progress === 'Awaiting Customer Approval' && d2.files.filter((f) => f.kind === 'draft').length === 2, 'Approve & send draft → draft on Track Order, recorded as sent (the Threads message is still yours to send)');
    const reply = await fetch(BASE + '/api/track/draft', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: r, phone: '0124445555', action: 'approve' }) });
    ok(reply.ok && (await api(`/api/admin/orders/${r}`)).body.order.stage === 'Customer Approved Draft', 'customer approves on Track Order → Customer Approved Draft');

    // Final: same revision, no watermark, named <ref>_..._FINAL.
    p = (await api(`/api/admin/orders/${r}/production`, { action: 'save', card: { ...p.card, venue_short: 'Changed after approval' } })).body;
    p = (await api(`/api/admin/orders/${r}/production`, { action: 'render', mode: 'final' })).body;
    ok(p.jobs[0].mode === 'final' && p.jobs[0].rev === 3, 'the final uses the revision the customer approved (3), not a later edit');
    rr = await render(p.jobs[0].link);
    ok(rr.code === 0, `renderer made the final${rr.code ? ': ' + rr.out.slice(-300) : ''}`);
    p = (await api(`/api/admin/orders/${r}/production`)).body;
    const fin = (await api(`/api/admin/orders/${r}`)).body.files.filter((f) => f.kind === 'gen_final');
    ok(fin.map((f) => f.name).sort().join('|') === `${r}_Card Invitation_FINAL.png|${r}_Video_FINAL.mp4`, `final files named ${r}_Card Invitation_FINAL / ${r}_Video_FINAL`);
    const diff = await page.evaluate(async ([a, b]) => {
      const img = async (id) => { const bm = await createImageBitmap(await (await fetch('/api/admin/files/' + id)).blob()); const c = new OffscreenCanvas(bm.width, bm.height); const x = c.getContext('2d'); x.drawImage(bm, 0, 0); return x.getImageData(0, 0, bm.width, bm.height).data; };
      const [x, y] = [await img(a), await img(b)]; let top = 0, bottom = 0;
      for (let i = 0; i < x.length; i += 4) { if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 30) { if (i / 4 / 1080 < 1800) top++; else bottom++; } }
      return { top, bottom };
    }, [gen.find((f) => f.mime === 'image/png').id, fin.find((f) => f.mime === 'image/png').id]);
    ok(diff.top === 0 && diff.bottom > 100, `draft and final cards are identical except the DRAFT mark at the bottom (${diff.bottom} px differ there, ${diff.top} elsewhere)`);
    ok((await api(`/api/admin/orders/${r}`)).body.order.stage === 'Final Files Generated', 'stage: Final Files Generated');
    await api(`/api/admin/orders/${r}/production`, { action: 'publish', job: p.jobs[0].id });
    ok((await api(`/api/admin/orders/${r}`)).body.files.filter((f) => f.kind === 'final').length === 2, 'Approve final → the order’s final files');
    ok((await api(`/api/admin/orders/${r}/production`, { action: 'publish', job: p.jobs[0].id })).status === 409, 'approving twice is refused');
    ok((await api(`/api/admin/orders/${customRef}/production`)).body.template === null, 'custom orders never get a template (made by hand)');
    if (process.env.SHOTS) { await page.goto(BASE + `/admin?view=orders&order=${r}`, { waitUntil: 'networkidle' }); await page.getByTestId('production').waitFor(); await page.waitForTimeout(1200); await page.getByTestId('production').screenshot({ path: process.env.SHOTS + '/production.png' }); }
  }

  ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await browser.close();
} catch (e) {
  failures++;
  console.error(e);
  console.error('\n--- server log ---\n' + log.slice(-3000));
  if (globalThis.pageErrors?.length) console.error('\n--- page errors ---\n' + globalThis.pageErrors.join('\n'));
  // Show what was on screen when it stopped.
  for (const c of browser?.contexts() ?? []) for (const p of c.pages()) console.error('\n--- page', p.url(), '---\n', (await p.locator('main, body').first().innerText().catch(() => '')).slice(0, 1500));
} finally {
  stop();
}
console.log(failures ? `\n${failures} check(s) failed` : '\nAll order-system checks passed');
process.exit(failures ? 1 : 0);

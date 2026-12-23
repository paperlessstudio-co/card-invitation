// Captures every screen used in the tutorial video from the live website.
//
// SAFETY: every request to /api/* is answered inside the browser with a mock
// response (see MOCKS below). No order, upload, draft or payment ever reaches
// the real server. Any unexpected /api call is aborted and counted.
//
// Usage: node capture/capture.js   (from the tutorial-video folder)
// Output: assets/screens/*.png + assets/screens/meta.json

const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'https://card-invitation.paperlessstudioco.workers.dev';
const OUT = path.join(__dirname, '..', 'assets', 'screens');
const RECEIPT = path.join(__dirname, '..', 'assets', 'sample-receipt.png');
const DPR = 3;
const VIEW = { width: 390, height: 720 }; // page area inside the phone (below status bar, above browser bar)
const REF = 'PS-7K2M4Q'; // realistic-looking but fictional order number

// Fictional sample customer
const SAMPLE = {
  name: 'Nur Aisyah Rahman',
  phone: '012-345 6789',
  threads: '@aisyah.sample',
  bride: 'Nur Aisyah binti Rahman',
  groom: 'Muhammad Danial bin Hakim',
  date: '2027-03-20',
  time: '11:00 am – 4:00 pm',
  venue: 'Dewan Seri Melati, Jalan Mawar 3, 40000 Shah Alam, Selangor',
  need: '2027-02-20',
};

// Track Order, one mock per stage of the story (labels from the site's own stage list, src/order/shared.ts).
const at = (day, time) => new Date(`${day}T${time}:00+08:00`).toISOString();
const ORDERED = at('2026-12-23', '10:26'), PAID = at('2026-12-23', '15:10'), DESIGN = at('2026-12-24', '09:30');
// Paid Wed 23 Dec → draft expected within 2 working days (Fri 25 Dec), and it arrives a little earlier.
const EXPECTED = '2026-12-25';
const SENT1 = at('2026-12-24', '16:30'), CHANGE = at('2026-12-24', '20:15'), SENT2 = at('2026-12-26', '10:40'), OKAY = at('2026-12-26', '21:05'), DONE = at('2026-12-28', '12:00');
const DAYS3 = iso => new Date(Date.parse(iso) + 3 * 86400_000).toISOString();
const STEPS = ['Order Received', 'Payment Verification', 'Payment Confirmed', 'In Design', 'Draft Sent', 'Awaiting Approval', 'Completed', 'Delivered'];
const STEPS_REV = ['Order Received', 'Payment Verification', 'Payment Confirmed', 'In Design', 'Draft Sent', 'Awaiting Approval', 'Revision', 'Completed', 'Delivered'];
const base = {
  ref: REF, type: 'catalogue', submittedAt: ORDERED, firstName: 'Nur',
  design: { code: 'W01', name: 'Wedding Blush Rose Garden', colour: 'Blush & Ivory' },
  package: 'Digital Invitation Bundle', addons: [], total: 15, estimate: null, quote: null, canApprove: false, canUpload: false, amountDue: 15,
  documents: { receipt: false, receiptNo: null, quotation: false }, draft: null, draftBy: null, delivery: null, review: { canWrite: false, mine: null }, items: [], approved: false,
};
const w1 = { 'Order Received': ORDERED, 'Payment Verification': ORDERED };
const w2 = { ...w1, 'Payment Confirmed': PAID, 'In Design': DESIGN, 'Draft Sent': SENT1, 'Awaiting Approval': SENT1 };
const pic = n => ({ name: `draft-${n}.jpg`, mime: 'image/jpeg', at: n === 1 ? SENT1 : SENT2, url: `/api/track/file/draft-${n}` });
const paid = { ...base, payment: 'Payment Confirmed' };
const VIEWS = {
  verify: { ...base, payment: 'Pending Verification', stage: 'Payment Verification', steps: STEPS, when: w1 },
  paid: { ...paid, stage: 'In Design', steps: STEPS, when: { ...w1, 'Payment Confirmed': PAID, 'In Design': DESIGN }, draftBy: { day: EXPECTED, late: false } },
  draft1: { ...paid, stage: 'Awaiting Approval', steps: STEPS, when: w2, draft: { files: [pic(1)], sentAt: SENT1, replyBy: DAYS3(SENT1), revisionsUsed: 0, revisionsIncluded: 2 } },
  revision: { ...paid, stage: 'Revision', steps: STEPS_REV, when: { ...w2, Revision: CHANGE } },
  draft2: { ...paid, stage: 'Awaiting Approval', steps: STEPS, when: { ...w2, 'Draft Sent': SENT2, 'Awaiting Approval': SENT2 }, draft: { files: [pic(2)], sentAt: SENT2, replyBy: DAYS3(SENT2), revisionsUsed: 1, revisionsIncluded: 2 } },
  approved: { ...paid, stage: 'Completed', steps: STEPS, when: { ...w2, Completed: OKAY }, approved: true },
  delivered: { ...paid, stage: 'Delivered', steps: STEPS, when: { ...w2, Completed: OKAY, Delivered: DONE }, approved: true,
    delivery: { removed: false, deliveredOn: '2026-12-28', downloadBy: '2027-01-04', past: false, links: [{ label: 'Google Drive folder (all files)', url: 'https://drive.google.com/' }] }, review: { canWrite: true, mine: null } },
};
const CHANGE_TEXT = 'Please change the time to 11:30 am. Thank you!';

const meta = { dpr: DPR, view: VIEW, sample: { ...SAMPLE, change: CHANGE_TEXT }, screens: {} };
let blocked = 0;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--lang=en-GB'], env: { ...process.env, LANG: 'en_GB.UTF-8', LANGUAGE: 'en_GB' } }); // day-first dates, as in Malaysia
  const ctx = await browser.newContext({
    ...devices['iPhone 13'], viewport: VIEW, screen: { width: 390, height: 844 }, deviceScaleFactor: DPR,
    timezoneId: 'Asia/Kuala_Lumpur', locale: 'en-GB',
  });
  await ctx.route('**/api/**', route => {
    const p0 = new URL(route.request().url()).pathname, page = route.request().frame().page();
    const json = o => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
    if (p0 === '/api/orders/draft') return json({ ref: REF, token: 'mock', total: 15, lines: [{ label: 'W01 · Digital Invitation Bundle', amount: 15 }], estimate: false });
    if (p0 === '/api/uploads') return json({ id: 'mock-upload' });
    if (p0 === '/api/orders/submit') return json({ ref: REF, type: 'catalogue', payment: 'Pending Verification' });
    if (p0.startsWith('/api/track/file/')) return route.fulfill({ status: 200, contentType: 'image/jpeg', body: fs.readFileSync(path.join(OUT, '..', p0.split('/').pop() + '.jpg')) });
    if (p0 === '/api/track') return json(VIEWS[page.view]);
    if (p0 === '/api/track/draft') return json(VIEWS[page.reply]);
    if (p0 !== '/api/stats') { blocked++; console.warn('blocked', p0); }
    return route.abort();
  });

  // Each flow runs in its own tab, at the same time.
  const flow = async fn => { const p = await ctx.newPage(); await fn(p, tools(p)); await p.close(); };
  const tools = p => {
  const settle = (ms = 700) => p.waitForTimeout(ms);
  const scrollTo = async y => { await p.evaluate(y => window.scrollTo(0, y), y); await settle(500); };
  const warm = async () => { // trigger lazy images + reveal-on-scroll, then return to top
    const H = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < Math.min(H, 7000); y += 350) { await p.evaluate(y => window.scrollTo(0, y), y); await p.waitForTimeout(90); }
    await scrollTo(0); await settle(800);
  };
  // page-coordinate box (CSS px) of a locator
  const box = async loc => {
    const el = loc.first();
    await el.waitFor({ state: 'attached', timeout: 8000 });
    return el.evaluate(e => { const r = e.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height }; });
  };
  // Full page (bottom bar hidden) + bottom bar strip + compact sticky header strip
  const shoot = async (name, { maxH, boxes = {}, bar = false } = {}) => {
    const rec = { boxes: {} };
    // Always shoot from the top: the sticky header changes height when scrolled
    await p.evaluate(() => document.activeElement && document.activeElement.blur());
    await scrollTo(0); await settle(700);
    for (const [k, loc] of Object.entries(boxes)) { try { rec.boxes[k] = await box(loc); } catch { console.warn('  box missing', name, k); } }
    rec.pageH = await p.evaluate(() => document.documentElement.scrollHeight);
    if (bar) {
      const barLoc = p.locator('.fixed.bottom-0.z-30').first();
      const bb = await barLoc.boundingBox();
      rec.bar = { h: bb.height };
      await barLoc.screenshot({ path: path.join(OUT, `${name}__bar.png`) });
    }
    // The DRAFT mark is cut off on phones on the live site: show it whole, as in the website fix (2026-12-23).
    // Remove this once that fix is live.
    await p.evaluate(() => document.querySelectorAll('.draft-mark').forEach(e => { e.innerHTML = 'Draft<br>paperlessstudio.co';
      Object.assign(e.style, { fontSize: '20.1px', lineHeight: '1.35', letterSpacing: '.14em', textAlign: 'center' }); }));
    // hide the fixed bottom bar and un-stick the header (it is drawn as a separate overlay in the video)
    await p.evaluate(() => { document.querySelectorAll('.fixed.bottom-0.z-30').forEach(e => { e.style.display = 'none'; });
      const h = document.querySelector('header'); if (h) h.style.position = 'relative'; });
    const h = Math.min(rec.pageH, maxH || rec.pageH);
    await p.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true, clip: { x: 0, y: 0, width: VIEW.width, height: h } });
    await p.evaluate(() => { document.querySelectorAll('.fixed.bottom-0.z-30').forEach(e => { e.style.display = ''; });
      const h = document.querySelector('header'); if (h) h.style.position = ''; });
    rec.h = h;
    meta.screens[name] = rec;
    console.log('captured', name, h);
  };
  const compactHeader = async name => {
    await scrollTo(700); await settle(700);
    await p.screenshot({ path: path.join(OUT, `${name}.png`), clip: { x: 0, y: 0, width: VIEW.width, height: 64 } });
    await scrollTo(0);
  };
  const btn = re => p.locator('main button').filter({ hasText: re });

  return { settle, scrollTo, warm, shoot, compactHeader, btn };
  };

  const statics = [
    // ---------- HOME ----------
    async (p, { warm, compactHeader, shoot }) => {
      await p.goto(BASE + '/', { waitUntil: 'load' }); await warm(); await compactHeader('header_compact');
      const row = s => p.locator(`#collections a[href="/collections/${s}"]`);
      await shoot('home', { maxH: 2700, boxes: { explore: p.getByRole('link', { name: 'Explore Collection', exact: true }), collections: p.locator('#collections'),
        wedding: row('wedding'), engagement: row('engagement'), birthday: row('birthday'), baby: row('baby-family') } });
    },
    // ---------- WEDDING COLLECTION ----------
    async (p, { warm, shoot }) => {
      await p.goto(BASE + '/collections/wedding', { waitUntil: 'load' }); await warm();
      await shoot('wedding', { maxH: 3400, boxes: { w01: p.locator('a[href="/designs/w01-blush-rose-garden"]').first(), chips: p.getByText('ALL WEDDING', { exact: false }) } });
    },
    // ---------- TRACK ORDER, one tab per stage ----------
    ...Object.keys(VIEWS).map(v => async (p, { shoot, settle }) => {
      const find = async () => {
        await p.goto(BASE + '/order/track', { waitUntil: 'load' }); await settle(900);
        await p.locator('#t-ref').fill(REF); await p.locator('#t-phone').fill(SAMPLE.phone); await settle();
      };
      p.view = v; await find();
      const go = p.getByRole('button', { name: /track order/i });
      if (v === 'verify') await shoot('track_filled', { boxes: { ref: p.locator('#t-ref'), phone: p.locator('#t-phone'), go } });
      await go.click(); await p.getByTestId('track-ref').waitFor(); await settle(1500);
      const tb = () => ({ ref: p.getByTestId('track-ref'), stage: p.getByTestId('track-stage'), steps: p.locator('main ol'), now: p.locator('main li[aria-current=step]'),
        ...(v === 'paid' ? { by: p.getByTestId('draft-by'), remind: p.getByTestId('track-reminder') } : {}),
        ...(v.startsWith('draft') ? { sec: p.getByTestId('draft-section'), pic: p.getByTestId('draft-section').locator('figure').first(), reply: p.getByText('Please reply by'), approve: p.getByRole('button', { name: 'Approve draft' }), changes: p.getByRole('button', { name: 'Request changes' }) } : {}),
        ...(v === 'delivered' ? { del: p.getByTestId('delivery-section'), drive: p.getByRole('link', { name: /google drive folder/i }), save: p.getByText('Please download and save') } : {}) });
      if (v === 'revision' || v === 'approved') return; // shown below as the answer to a tap, with the thank-you note
      await shoot('track_' + v, { boxes: tb() });
      if (v === 'draft1') {
        await p.getByRole('button', { name: 'Request changes' }).click(); await settle();
        const cb = () => ({ text: p.locator('#dr-text'), send: p.getByRole('button', { name: 'Send changes' }) });
        await shoot('track_changes', { boxes: cb() });
        await p.fill('#dr-text', CHANGE_TEXT); await settle(); await shoot('track_changes_filled', { boxes: cb() });
        p.reply = 'revision'; await p.getByRole('button', { name: 'Send changes' }).click(); await settle(1500);
        await shoot('track_revision', { boxes: { stage: p.getByTestId('track-stage'), note: p.locator('main [role=status]') } });
      }
      if (v === 'draft2') {
        p.on('dialog', d => { meta.confirmText = d.message(); d.accept(); });
        p.reply = 'approved'; await p.getByRole('button', { name: 'Approve draft' }).click(); await settle(1500);
        await shoot('track_approved', { boxes: { stage: p.getByTestId('track-stage'), note: p.locator('main [role=status]') } });
      }
    }),
  ];

  const order = async (p, { settle, scrollTo, warm, shoot, btn }) => {
  // ---------- DESIGN DETAIL W01 ----------
  await p.goto(BASE + '/designs/w01-blush-rose-garden', { waitUntil: 'load' });
  await warm();
  const designBoxes = () => ({
    title: p.getByRole('heading', { name: /blush rose garden/i }),
    colours: p.getByText('Choose your colour theme', { exact: false }),
    colourBlush: p.locator('label').filter({ hasText: 'Blush & Ivory' }),
    package: p.getByText('Package', { exact: true }),
    pkgImage: p.getByRole('radio', { name: /digital e-card/i }),
    pkgCombo: p.getByRole('radio', { name: /digital invitation bundle/i }),
    summary: p.getByText('Selected:', { exact: false }),
    order: p.getByRole('link', { name: /order this design/i }),
  });
  await shoot('design', { maxH: 3600, boxes: designBoxes() });
  await p.getByRole('radio', { name: /digital invitation bundle/i }).click(); await settle();
  await shoot('design_combo', { maxH: 3600, boxes: designBoxes() });

  // ---------- ORDER FORM ----------
  await p.getByRole('link', { name: /order this design/i }).click();
  await p.waitForURL('**/order**'); await p.locator('#o-you-name').waitFor(); await settle(1000);
  const s1Boxes = () => ({
    name: p.locator('#o-you-name'), phone: p.locator('#o-you-phone'),
    email: p.locator('#o-you-email'), threads: p.locator('#o-you-threads'),
    ordering: p.getByText("You’re ordering", { exact: false }),
  });
  meta.inputStyle = await p.locator('#o-you-name').evaluate(e => { const s = getComputedStyle(e); return { fontSize: s.fontSize, paddingLeft: s.paddingLeft, color: s.color, fontFamily: s.fontFamily, fontWeight: s.fontWeight }; });
  await shoot('s1', { boxes: s1Boxes(), bar: true });
  await p.fill('#o-you-name', SAMPLE.name); await p.fill('#o-you-phone', SAMPLE.phone); await p.fill('#o-you-threads', SAMPLE.threads);
  await p.locator('#o-you-threads').blur(); await settle();
  await shoot('s1_filled', { boxes: s1Boxes() });

  await btn(/^continue$/i).click(); await settle(900); await scrollTo(0);
  await shoot('s2', { boxes: { catalogue: p.getByText('Existing catalogue design'), colours: p.getByText('Colour theme', { exact: true }) }, bar: true });
  await btn(/^continue$/i).click(); await settle(900); await scrollTo(0);
  const s3Boxes = () => ({ allin: p.locator('main label').filter({ hasText: 'All-in-One Package' }), build: p.locator('main label').filter({ hasText: 'Build Your Own Collection' }),
    bundle: p.locator('main label').filter({ hasText: 'Digital Invitation Bundle' }) });
  await shoot('s3', { boxes: s3Boxes(), bar: true });
  await p.getByText('Build Your Own Collection').click(); await settle();
  await shoot('s3_build', { boxes: s3Boxes(), bar: true });
  await btn(/^continue$/i).click(); await settle(900); await scrollTo(0);
  await shoot('s3b', { maxH: 2400, bar: true });
  await btn(/^continue$/i).click(); await settle(900); await scrollTo(0);

  const s4Boxes = () => ({
    type: p.locator('#o-ev-type'), bride: p.locator('#o-ev-bride'), groom: p.locator('#o-ev-groom'),
    date: p.locator('#o-ev-date'), time: p.locator('#o-ev-time'), venue: p.locator('#o-ev-venue'),
    wording: p.locator('#o-ev-wording'), need: p.locator('#o-ev-need'),
  });
  await shoot('s4', { boxes: { type: p.locator('#o-ev-type') }, bar: true });
  await p.selectOption('#o-ev-type', { label: 'Kahwin / Wedding' }); await p.locator('#o-ev-type').blur(); await settle();
  await shoot('s4_wedding', { boxes: s4Boxes() });
  await p.fill('#o-ev-bride', SAMPLE.bride); await p.fill('#o-ev-groom', SAMPLE.groom);
  await p.fill('#o-ev-date', SAMPLE.date); await p.fill('#o-ev-time', SAMPLE.time);
  await p.fill('#o-ev-venue', SAMPLE.venue); await p.fill('#o-ev-need', SAMPLE.need);
  await p.locator('#o-ev-need').blur(); await settle();
  await shoot('s4_filled', { boxes: s4Boxes() });

  await btn(/review order/i).click(); await settle(1500); await scrollTo(0);
  const s5Boxes = () => ({
    event: p.getByText('Kahwin / Wedding'), terms: p.locator('#o-terms'),
    qr: p.getByRole('button', { name: /enlarge the payment qr/i }), scan: p.getByText('Scan to pay', { exact: true }),
    amount: p.getByText('Amount to pay', { exact: true }),
  });
  await shoot('s5', { boxes: s5Boxes(), bar: true });
  await p.check('#o-terms'); await settle();
  await shoot('s5_terms', { boxes: s5Boxes(), bar: true });

  await btn(/^continue$/i).click(); await settle(1200); await scrollTo(0);
  const s6Boxes = () => ({ drop: p.getByText('Tap to choose your receipt'), intro: p.getByText(/Upload the receipt/) });
  await shoot('s6', { boxes: s6Boxes(), bar: true });
  await p.locator('main input[type=file]').setInputFiles(RECEIPT); await settle(1500);
  await shoot('s6_uploaded', { boxes: { ...s6Boxes(), file: p.getByText('sample-receipt.png') }, bar: true });

  await btn(/submit order/i).click(); await p.waitForURL('**/order/success'); await settle(1200);
  await shoot('success', { boxes: { ref: p.getByTestId('success-ref'), track: p.getByRole('link', { name: /track your order/i }) } });

  };
  // --only order / --only drafts: just the order form / just the Track Order draft stages (keeps the other screens)
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : '';
  if (only) { const old = JSON.parse(fs.readFileSync(path.join(OUT, 'meta.json'))); meta.screens = old.screens; meta.confirmText = old.confirmText; }
  await Promise.all((only === 'order' ? [order] : only === 'drafts' ? statics.slice(2).filter((_, i) => Object.keys(VIEWS)[i].startsWith('draft')) : [...statics, order]).map(flow));

  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 2));
  fs.writeFileSync(path.join(OUT, 'meta.js'), 'window.META = ' + JSON.stringify(meta) + ';\n');
  console.log('unexpected /api calls blocked:', blocked);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });

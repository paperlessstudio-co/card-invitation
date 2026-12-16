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

// Suggested customer-facing stages (labels from the site's own stage list)
const STEPS = ['Order Received', 'Payment Verification', 'Payment Confirmed', 'In Design', 'Draft Sent', 'Awaiting Approval', 'Completed', 'Delivered'];
const TRACK_VIEW = {
  ref: REF, stage: 'Payment Verification', type: 'catalogue',
  steps: STEPS,
  when: { 'Order Received': '2026-12-16T02:26:00Z', 'Payment Verification': '2026-12-16T02:26:00Z' },
  design: { code: 'W01', name: 'Wedding Blush Rose Garden', colour: 'Blush & Ivory' },
  package: 'Combo Package (Video + Static Image)', addons: [], total: 10,
  payment: 'Pending Verification', submittedAt: '2026-12-16T02:26:00Z',
};

const MOCKS = [
  ['/api/orders/draft', { ref: REF, token: 'mock', total: 10, lines: [{ label: 'W01 · Combo Package (Video + Static Image) (Promo)', amount: 10 }], estimate: false }],
  ['/api/uploads', { id: 'mock-upload' }],
  ['/api/orders/submit', { ref: REF, type: 'catalogue', payment: 'Pending Verification' }],
  ['/api/track', null], // answered from currentTrack below
];
let currentTrack = TRACK_VIEW;
const TRACK_DRAFT = { ...TRACK_VIEW, stage: 'Awaiting Approval', payment: 'Payment Confirmed',
  when: { 'Order Received': '2026-12-16T02:26:00Z', 'Payment Verification': '2026-12-16T02:26:00Z', 'Payment Confirmed': '2026-12-16T06:10:00Z',
    'In Design': '2026-12-17T01:30:00Z', 'Draft Sent': '2026-12-18T03:05:00Z', 'Awaiting Approval': '2026-12-18T03:05:00Z' } };

const meta = { dpr: DPR, view: VIEW, sample: SAMPLE, screens: {} };
let blocked = 0;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--lang=en-GB'], env: { ...process.env, LANG: 'en_GB.UTF-8', LANGUAGE: 'en_GB' } }); // day-first dates, as in Malaysia
  const ctx = await browser.newContext({
    ...devices['iPhone 13'], viewport: VIEW, screen: { width: 390, height: 844 }, deviceScaleFactor: DPR,
    timezoneId: 'Asia/Kuala_Lumpur', locale: 'en-GB',
  });
  await ctx.route('**/api/**', route => {
    const url = route.request().url();
    const hit = MOCKS.find(([k]) => url.includes(k));
    if (hit) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(hit[1] ?? currentTrack) });
    blocked++;
    return route.abort();
  });
  const p = await ctx.newPage();

  const settle = (ms = 700) => p.waitForTimeout(ms);
  const scrollTo = async y => { await p.evaluate(y => window.scrollTo(0, y), y); await settle(500); };
  const warm = async () => { // trigger lazy images + reveal-on-scroll, then return to top
    const H = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < H; y += 300) { await p.evaluate(y => window.scrollTo(0, y), y); await p.waitForTimeout(120); }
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
    // hide the fixed bottom bar and un-stick the header (it is drawn as a separate overlay in the video)
    await p.evaluate(() => { document.querySelectorAll('.fixed.bottom-0.z-30').forEach(e => { e.dataset.vis = e.style.visibility; e.style.visibility = 'hidden'; });
      const h = document.querySelector('header'); if (h) h.style.position = 'relative'; });
    const h = Math.min(rec.pageH, maxH || rec.pageH);
    await p.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true, clip: { x: 0, y: 0, width: VIEW.width, height: h } });
    await p.evaluate(() => { document.querySelectorAll('.fixed.bottom-0.z-30').forEach(e => { e.style.visibility = e.dataset.vis || ''; });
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

  // ---------- HOME ----------
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await warm();
  await compactHeader('header_compact');
  await shoot('home', {
    maxH: 5200,
    boxes: {
      explore: p.getByRole('link', { name: /explore collections/i }),
      collections: p.getByText('The collections', { exact: false }),
      wedding: p.locator('a[href="/collections/wedding"]').filter({ hasText: /browse/i }),
      engagement: p.locator('a[href="/collections/engagement"]').filter({ hasText: /browse/i }),
      birthday: p.locator('a[href="/collections/birthday"]').filter({ hasText: /browse/i }),
      baby: p.locator('a[href="/collections/baby-family"]').filter({ hasText: /browse/i }),
    },
  });

  // ---------- WEDDING COLLECTION ----------
  await p.goto(BASE + '/collections/wedding', { waitUntil: 'networkidle' });
  await warm();
  await shoot('wedding', {
    maxH: 4200,
    boxes: {
      w01: p.locator('a[href="/designs/w01-blush-rose-garden"]').first(),
      chips: p.getByText('ALL WEDDING', { exact: false }),
    },
  });

  // ---------- DESIGN DETAIL W01 ----------
  await p.goto(BASE + '/designs/w01-blush-rose-garden', { waitUntil: 'networkidle' });
  await warm();
  const designBoxes = () => ({
    title: p.getByRole('heading', { name: /blush rose garden/i }),
    colours: p.getByText('Choose your colour theme', { exact: false }),
    colourBlush: p.locator('label').filter({ hasText: 'Blush & Ivory' }),
    package: p.getByText('Package', { exact: true }),
    pkgImage: p.getByRole('radio', { name: /static image/i }),
    pkgCombo: p.getByRole('radio', { name: /combo/i }),
    summary: p.getByText('Selected:', { exact: false }),
    order: p.getByRole('link', { name: /order this design/i }),
  });
  await shoot('design', { maxH: 3600, boxes: designBoxes() });
  await p.getByRole('radio', { name: /combo/i }).click(); await settle();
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
  await shoot('s3', { boxes: { combo: p.locator('main label').filter({ hasText: /Combo Package/ }), rsvp: p.getByText('Add RSVP', { exact: true }), addons: p.getByText('Add-ons', { exact: true }) }, bar: true });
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

  // ---------- TRACK ----------
  await p.goto(BASE + '/order/track', { waitUntil: 'networkidle' }); await settle(800);
  const tBoxes = () => ({ ref: p.locator('main input').first(), phone: p.locator('main input[type=tel]'), go: p.getByRole('button', { name: /track order/i }) });
  await p.locator('main input').first().fill(''); await p.locator('main input[type=tel]').fill('');
  await shoot('track', { boxes: tBoxes() });
  await p.locator('main input').first().fill(REF); await p.locator('main input[type=tel]').fill(SAMPLE.phone); await settle();
  await shoot('track_filled', { boxes: tBoxes() });
  await p.getByRole('button', { name: /track order/i }).click(); await settle(1500);
  await shoot('track_result', { boxes: { ref: p.getByTestId('track-ref'), stage: p.getByTestId('track-stage'), payment: p.getByTestId('track-payment'), steps: p.locator('main ol') } });

  // later state: draft sent, waiting for the customer's approval
  currentTrack = TRACK_DRAFT;
  await p.goto(BASE + '/order/track', { waitUntil: 'networkidle' }); await settle(800);
  await p.locator('main input').first().fill(REF); await p.locator('main input[type=tel]').fill(SAMPLE.phone);
  await p.getByRole('button', { name: /track order/i }).click(); await settle(1500);
  await shoot('track_draft', { boxes: { ref: p.getByTestId('track-ref'), stage: p.getByTestId('track-stage'), payment: p.getByTestId('track-payment'), steps: p.locator('main ol') } });

  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 2));
  fs.writeFileSync(path.join(OUT, 'meta.js'), 'window.META = ' + JSON.stringify(meta) + ';\n');
  console.log('unexpected /api calls blocked:', blocked);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });

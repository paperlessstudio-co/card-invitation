// End-to-end browser test of the built site. Run `npm run build` first.
// Starts `vite preview`, then checks every page on desktop and mobile with Chromium.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(import.meta.dirname, '..');
// PROMO (owner, 2026-12-12): Combo Package RM10 for every design (site.ts pricing.promo). Set to null when it ends.
const PROMO_COMBO = 10;
const combo = (normal) => PROMO_COMBO ?? normal; // Combo price of a design whose normal Combo price is `normal`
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
  if (await page.locator('a[href*="wa.me"], a[href*="whatsapp" i], a[href*="api.whatsapp"]').count()) fail(`${label} ${route}: WhatsApp link found`);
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
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.click('main a:has-text("Enquire via Threads")')]);
  if (!popup.url().startsWith('https://www.threads.com/@')) fail(`${d.code}: Enquire via Threads did not open Threads (${popup.url()})`);
  await popup.close();
  const copiedNow = await page.evaluate(() => navigator.clipboard.readText());
  if (!copiedNow.includes(`Design Code: ${d.code}`)) fail(`${d.code}: enquiry message was not copied on tap`);
  const dlg = page.locator('[role=dialog]');
  await dlg.waitFor();
  const msg = await dlg.locator('textarea').inputValue();
  const threads = await dlg.locator('a:has-text("Message on")').getAttribute('href');
  if (!msg.includes(`Design Code: ${d.code}`) || !msg.includes(`Design: ${d.name}`)) fail(`${d.code}: enquiry message missing design info`);
  if (!msg.includes('Package: ') || !msg.includes('Price: RM')) fail(`${d.code}: enquiry message missing package / price lines`);
  if (!(await page.locator('text=Choose a colour theme · song can be changed').count())) fail(`${d.code}: colour & song note missing`);
  if (!msg.includes(`Colour Theme: ${d.colourways[0].name} (as shown)`)) fail(`${d.code}: enquiry message missing colour theme line`);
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
console.log(`  ✓ Enquire via Threads opens Threads + copies the enquiry, panel + video checked for ${designs.length} designs`);
await page.goto(`${BASE}/designs/w01-blush-rose-garden`, { waitUntil: 'networkidle' });
await page.click('button[role=radio]:has-text("Digital Invitation Bundle")');
const rsvpBox = page.locator('main label', { hasText: 'Add RSVP' }).locator('input[type=checkbox]');
await rsvpBox.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
await rsvpBox.check();
await Promise.all([page.waitForEvent('popup').then((p) => p.close()), page.click('main a:has-text("Enquire via Threads")')]);
const msg2 = await page.locator('[role=dialog] textarea').inputValue();
if (!msg2.includes('Package: Digital Invitation Bundle + RSVP add-on (+RM15)') || !msg2.includes(`Price: RM${combo(15) + 15}`) || !msg2.includes('Design Code: W01')) fail(`package + RSVP add-on not in enquiry message: ${msg2}`); else console.log(`  ✓ package + RSVP add-on + total in enquiry message (W01 Combo + RSVP = RM${combo(15) + 15})`);
await page.click('[role=dialog] button:has-text("Copy")');
const clip = await page.evaluate(() => navigator.clipboard.readText());
if (!clip.includes('W01')) fail('copy message'); else console.log('  ✓ copy message to clipboard');
await page.keyboard.press('Escape');
if (await page.locator('a[href*="wa.me"]').count()) fail('WhatsApp link still on page'); else console.log('  ✓ no WhatsApp links');

// ---------- Pricing (owner's rules) ----------
console.log('\npricing');
const STD = { image: 8, video: 12, 'video-image': 15 };
const NEWP = { image: 10, video: 15, 'video-image': 20 };
// W04, W05: standard prices (owner, 2026-12-12)
const OWN = { W02: NEWP, W03: NEWP, E05: NEWP, W06: NEWP, E06: NEWP, W32: { video: 23.9 } };
const LABELS = { image: 'Digital E-Card', video: 'Animated Video Invitation', 'video-image': 'Digital Invitation Bundle' };
// W32 Kampung Storybook: Animated Video Invitation only, RM23.90 (owner, 2026-12-25)
const VIDEO_ONLY = new Set(['W32']);
const expected = (code) => OWN[code] ?? STD;
const rm = (n) => `RM${Number.isInteger(n) ? n : n.toFixed(2)}`;
for (const d of designs) {
  const want = expected(d.code);
  const own = d.price ?? {};
  for (const k of Object.keys(own)) if (!OWN[d.code]) fail(`${d.code}: has its own price "${k}" but should use standard prices`);
  if (OWN[d.code] && JSON.stringify(own) !== JSON.stringify(OWN[d.code])) fail(`${d.code}: own prices ${JSON.stringify(own)} != ${JSON.stringify(OWN[d.code])}`);
}
// cards ("from" price) and modal prices for every design
await page.goto(BASE + '/collections', { waitUntil: 'networkidle' });
for (const d of designs) {
  const card = page.locator(`main a[href$="/designs/${d.code.toLowerCase()}-${d.slug}"]`).first();
  const cardText = await card.innerText();
  const from = Math.min(...Object.values(expected(d.code)));
  if (!cardText.includes(VIDEO_ONLY.has(d.code) ? rm(from) : `from ${rm(from)}`)) fail(`${d.code}: card should say "from ${rm(from)}" (${cardText})`);
  await card.click();
  const dlg = page.locator('[role=dialog][aria-labelledby="dm-title"]');
  await dlg.waitFor();
  for (const [id, label] of Object.entries(LABELS)) {
    if (expected(d.code)[id] == null) { if (await dlg.locator(`input[name="pkg-${d.code}"][value="${id}"]`).count()) fail(`${d.code}: ${label} should not be offered`); continue; }
    const row = dlg.locator('label', { hasText: label }).first();
    const t = (await row.innerText()).replace(/\s+/g, ' ');
    if (!t.includes(rm(expected(d.code)[id]))) fail(`${d.code}: modal ${label} shows "${t}", expected RM${expected(d.code)[id]}`);
  }
  if (PROMO_COMBO && !VIDEO_ONLY.has(d.code)) {
    const t = (await dlg.locator('label', { hasText: LABELS['video-image'] }).first().innerText()).replace(/\s+/g, ' ');
    const normal = expected(d.code)['video-image'];
    if (!/promo/i.test(t) || !t.includes(`RM${normal}`) || !t.includes(`RM${PROMO_COMBO}`)) fail(`${d.code}: Combo should show Promo RM${PROMO_COMBO} with RM${normal} crossed out (${t})`);
    if (!(await dlg.locator('label', { hasText: LABELS['video-image'] }).first().locator('s', { hasText: `RM${normal}` }).count())) fail(`${d.code}: normal Combo price not crossed out`);
  }
  if (await dlg.locator('label', { hasText: 'Video + Image + RSVP' }).count()) fail(`${d.code}: old RSVP package still shown`);
  const rsvpRow = (await dlg.locator('label', { hasText: 'Add RSVP' }).innerText()).replace(/\s+/g, ' ');
  if (!rsvpRow.includes('+RM15')) fail(`${d.code}: RSVP add-on should be +RM15 (${rsvpRow})`);
  const pdfRow = (await dlg.locator('label', { hasText: 'Add PDF of Animated Video Invitation' }).innerText()).replace(/\s+/g, ' ');
  if (!pdfRow.includes('+RM2')) fail(`${d.code}: PDF add-on should be +RM2 (${pdfRow})`);
  await page.keyboard.press('Escape');
  await dlg.waitFor({ state: 'detached' });
}
console.log(`  ✓ card + modal prices for ${designs.length} designs (W02/W03/E05/W06/E06: RM10/15/20, others incl. W04/W05 RM8/12/15, RSVP +RM15, PDF +RM2)${PROMO_COMBO ? `; Promo: every Combo RM${PROMO_COMBO}, normal price crossed out` : ''}`);

// ---------- Colour themes: as shown + 1–2 options per design, nothing else ----------
// The 2026-12-24 (E12, W17–W31, A04–A07) and 2026-12-26 (E13–E28, W33–W46, B03–B06) batches also come in its original colours only.
const BATCH = designs.filter((d) => ['2026-12-24', '2026-12-26'].includes(d.added)).map((d) => d.code);
const ORIGINAL_ONLY = new Set(['W06', 'E06', 'W32', ...BATCH]);
console.log('\ncolour themes');
await page.goto(BASE + '/collections', { waitUntil: 'networkidle' });
for (const d of designs) {
  const n = (d.colourThemes ?? []).length;
  // Owner: birthday designs (and W06, owner 2026-12-10; E06 until the owner picks themes) come in their original colours only; every other design has 1–2 colour themes.
  const birthday = d.collection === 'birthday' || ORIGINAL_ONLY.has(d.code);
  if (birthday ? n !== 0 : n < 1 || n > 2) fail(`${d.code}: ${n} alternative colour themes (expected ${birthday ? 0 : '1–2'})`);
  await page.locator(`main a[href$="/designs/${d.code.toLowerCase()}-${d.slug}"]`).first().click();
  const dlg = page.locator('[role=dialog][aria-labelledby="dm-title"]');
  await dlg.waitFor();
  if (birthday) {
    const single = await dlg.locator('[data-colour-single]').innerText().catch(() => '');
    if (!single.includes(d.colourways[0].name) || (await dlg.locator('fieldset', { hasText: 'Choose your colour theme' }).count())) fail(`${d.code}: original-colours design should show its colours as shown only`);
    if (!(await dlg.locator('textarea').inputValue()).includes(`Colour Theme: ${d.colourways[0].name} (as shown)`)) fail(`${d.code}: as-shown colour not in message`);
    await page.keyboard.press('Escape');
    await dlg.waitFor({ state: 'detached' });
    continue;
  }
  const fs = dlg.locator('fieldset', { hasText: 'Choose your colour theme' });
  const names = await fs.locator('label').allInnerTexts();
  if (names.length !== n + 1 || !names[0].includes(d.colourways[0].name) || !/as shown/i.test(names[0])) fail(`${d.code}: colour options ${JSON.stringify(names)}`);
  const alt = d.colourThemes[0].name;
  const img = dlg.locator('[role=tabpanel] img').first();
  if (!(await img.getAttribute('src')).endsWith(`/${d.colourways[0].image}`)) fail(`${d.code}: modal does not start on the original artwork`);
  // each option shows a small preview picture, and choosing one switches the big preview to it
  const thumbs = await fs.locator('label img').evaluateAll((els) => els.map((e) => e.getAttribute('src')));
  if (thumbs.length !== n + 1) fail(`${d.code}: ${thumbs.length} colour preview thumbnails`);
  await fs.locator('label', { hasText: alt }).click();
  const want = `/${d.colourThemes[0].image}`;
  await page.waitForFunction((w) => document.querySelector('[role=dialog] [role=tabpanel] img')?.getAttribute('src')?.endsWith(w), want, { timeout: 5000 }).catch(() => {});
  const shown = await img.evaluate((e) => new Promise((r) => (e.complete ? r([e.getAttribute('src'), e.naturalWidth]) : e.addEventListener('load', () => r([e.getAttribute('src'), e.naturalWidth]), { once: true }))));
  if (!shown[0].endsWith(want) || !(shown[1] > 0)) fail(`${d.code}: colour preview not shown (${shown})`);
  if (!(await dlg.locator('[data-colour-preview]').textContent()).includes(alt)) fail(`${d.code}: colour preview tag missing`);
  if ((d.pages ?? []).length) {
    const pg = await dlg.locator('[aria-label="Pages of this design"] img').evaluateAll((els) => els.map((e) => e.getAttribute('src')));
    if (pg.length !== d.pages.length + 1 || !pg.slice(1).every((x) => x.includes('/themes/'))) fail(`${d.code}: pages not in the colour theme (${pg})`);
  }
  await page.waitForFunction((a) => document.querySelector('[role=dialog] textarea')?.value.includes(`Colour Theme: ${a}`), alt, { timeout: 5000 }).catch(() => {});
  const m = await dlg.locator('textarea').inputValue();
  if (!m.includes(`Colour Theme: ${alt}\n`)) fail(`${d.code}: chosen colour theme not in message`);
  const sel = await dlg.getByText('Selected:').locator('..').innerText();
  if (!sel.includes(alt)) fail(`${d.code}: selected summary missing colour theme`);
  // price is the same for every colour theme
  if (!sel.includes(rm(expected(d.code).image ?? expected(d.code).video))) fail(`${d.code}: colour theme changed the price (${sel})`);
  await page.keyboard.press('Escape');
  await dlg.waitFor({ state: 'detached' });
}
console.log(`  ✓ birthday designs, W06 and E06: colours as shown only; other designs: as shown + 1–2 colour themes with colour previews; preview switches; choice goes into the message; price unchanged`);
for (const route of ['/', '/how-to-order', '/designs/w01-blush-rose-garden', '/terms']) {
  await page.goto(BASE + route, { waitUntil: 'networkidle' });
  if (/recolou?r it to the theme you want|any colou?r you (want|like)/i.test(await page.locator('body').innerText())) fail(`${route}: offers free colour requests`);
}
await page.goto(BASE + '/designs/e04-satin-bow-romance', { waitUntil: 'networkidle' });
await page.locator('main fieldset label', { hasText: 'Olive, Red Wine & Champagne' }).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
await page.locator('main fieldset label', { hasText: 'Olive, Red Wine & Champagne' }).click();
await page.waitForFunction(() => document.querySelector('main button[aria-label="View larger image"] img')?.getAttribute('src')?.includes('/themes/olive-red-wine-and-champagne/'), null, { timeout: 5000 })
  .then(() => console.log('  ✓ design page gallery shows the colour preview')).catch(() => fail('design page gallery did not switch to the colour preview'));
await Promise.all([page.waitForEvent('popup').then((p) => p.close()), page.click('main a:has-text("Enquire via Threads")')]);
if (!(await page.evaluate(() => navigator.clipboard.readText())).includes('Colour Theme: Olive, Red Wine & Champagne')) fail('design page colour theme not in message'); else console.log('  ✓ design page colour theme → enquiry message');
await page.keyboard.press('Escape');
if (!(await page.getByText('the music can be changed to a song of your choice, on every design', { exact: false }).count())) fail('song note missing'); else console.log('  ✓ song can be changed on every design; no free colour requests');

// ---------- Design Details Modal ----------
console.log('\ndesign details modal');
await page.goto(BASE + '/collections?q=garden&style=Floral', { waitUntil: 'networkidle' });
await page.locator('main a[href*="/designs/e05"]').first().scrollIntoViewIfNeeded(); // E05 may be further down the list
const y0 = await page.evaluate(() => window.scrollY);
await page.locator('main a[href*="/designs/e05"]').first().click();
const modal = page.locator('[role=dialog][aria-labelledby="dm-title"]');
await modal.waitFor();
if (!page.url().includes('design=e05') || !page.url().includes('q=garden') || !page.url().includes('style=Floral')) fail(`modal URL lost filters: ${page.url()}`); else console.log('  ✓ opens without leaving the catalogue (?design=e05, filters kept in URL)');
if (await page.evaluate(() => getComputedStyle(document.body).overflow) !== 'hidden') fail('background scroll not locked'); else console.log('  ✓ background scroll locked');
const title = await modal.locator('#dm-title').innerText();
if (title !== 'Engagement Sage Garden Door') fail(`modal title ${title}`);
for (const t of ['Design style', 'Colour palette', 'Available formats', 'Choose your package', 'Customisation', 'Revisions', 'Similar designs', 'DESIGN CODE']) if (!(await modal.getByText(t, { exact: false }).count())) fail(`modal missing "${t}"`);
if (!(await modal.locator('.tag-label', { hasText: 'New' }).count())) fail('E05 NEW label missing in modal');
console.log('  ✓ name, code, occasion, description, style, palette, formats, packages, customisation, revisions, similar');
// static preview
const img = modal.locator('[role=tabpanel] img').first();
await page.waitForFunction(() => { const i = document.querySelector('[role=dialog] [role=tabpanel] img'); return i && i.complete && i.naturalWidth > 0; });
if (!(await img.getAttribute('src')).endsWith('/portfolio/E05/invitation.webp')) fail('static preview is not E05 artwork'); else console.log('  ✓ static preview = E05 invitation.webp');
// video preview: no autoplay, correct file, plays
await modal.locator('[role=tab]', { hasText: 'Video Preview' }).click();
const vid = modal.locator('video');
await vid.waitFor();
if (!(await vid.getAttribute('src')).endsWith('/portfolio/E05/preview.mp4')) fail('video preview is not E05 preview.mp4');
if (await vid.getAttribute('autoplay') !== null || !(await vid.evaluate((v) => v.paused))) fail('video autoplays');
if (await vid.getAttribute('controls') === null || await vid.getAttribute('playsinline') === null) fail('video needs controls + playsinline');
await vid.evaluate((v) => { v.muted = true; return v.play(); });
await page.waitForFunction(() => document.querySelector('[role=dialog] video')?.currentTime > 0.3, null, { timeout: 10000 }).then(() => console.log('  ✓ video preview = E05 preview.mp4, controls, no autoplay, plays'), () => fail('modal video did not play'));
await modal.locator('[role=tab]', { hasText: 'E-Card Preview' }).click();
// package selection + RSVP add-on + message
await modal.locator('label', { hasText: 'Digital Invitation Bundle' }).first().click();
let sel = (await modal.getByText('Selected:').locator('..').innerText()).replace(/\s+/g, ' ');
if (!sel.includes('Digital Invitation Bundle') || !sel.includes(`RM${combo(20)}`)) fail(`selected summary: ${sel}`);
await modal.locator('label', { hasText: 'Add RSVP' }).click();
sel = (await modal.getByText('Selected:').locator('..').innerText()).replace(/\s+/g, ' ');
if (!sel.includes('+ RSVP add-on') || !sel.includes(`RM${combo(20) + 15}`)) fail(`selected summary with RSVP: ${sel}`); else console.log(`  ✓ package selection highlighted, E05 Combo RM${combo(20)}, + RSVP = RM${combo(20) + 15}`);
await modal.locator('fieldset label', { hasText: 'Autumn Gold & Cream' }).click();
await page.waitForFunction(() => document.querySelector('[role=dialog] textarea')?.value.includes('Colour Theme: Autumn Gold & Cream'), null, { timeout: 5000 }).catch(() => {});
const wantMsg = `Hi Paperless Studio! I'm interested in this design.\n\nDesign: Engagement Sage Garden Door\nDesign Code: E05\nPackage: Digital Invitation Bundle + RSVP add-on (+RM15)\nColour Theme: Autumn Gold & Cream\nPrice: RM${combo(20) + 15}\n\nI'd like to enquire about the customisation process. Thank you!`;
const msgE05 = await modal.locator('textarea').inputValue();
if (msgE05 !== wantMsg) fail(`enquiry template mismatch:\n${msgE05}`); else console.log('  ✓ enquiry message uses the studio template with design, code, package, price');
await modal.getByRole('button', { name: /Copy message/ }).click();
if ((await page.evaluate(() => navigator.clipboard.readText())) !== wantMsg) fail('copy enquiry message'); else console.log('  ✓ copy enquiry message');
const orderCta = modal.locator('a', { hasText: 'Order This Design' });
const ctaText = await orderCta.innerText(), ctaHref = await orderCta.getAttribute('href');
if (!ctaText.includes(`RM${combo(20) + 15}`)) fail(`Order CTA should show RM${combo(20) + 15}: ${ctaText}`);
if (ctaHref !== '/order?code=E05&package=video-image&addons=rsvp&colour=Autumn+Gold+%26+Cream') fail(`Order CTA link: ${ctaHref}`);
else console.log(`  ✓ Order This Design · RM${combo(20) + 15} links to the order form with design, package, add-ons and colour`);
// PDF of the video add-on (+RM2): only with a video package, dropped when switching to Static Image
await modal.locator('label', { hasText: 'Add PDF of Animated Video Invitation' }).click();
sel = (await modal.getByText('Selected:').locator('..').innerText()).replace(/\s+/g, ' ');
if (!sel.includes('+ RSVP add-on + PDF of Animated Video Invitation add-on') || !sel.includes(`RM${combo(20) + 17}`)) fail(`selected summary with PDF: ${sel}`);
const msgPdf = await modal.locator('textarea').inputValue();
if (!msgPdf.includes('Package: Digital Invitation Bundle + RSVP add-on (+RM15) + PDF of Animated Video Invitation add-on (+RM2)') || !msgPdf.includes(`Price: RM${combo(20) + 17}`)) fail(`PDF add-on not in enquiry message:\n${msgPdf}`);
await modal.locator('label', { hasText: 'Digital E-Card' }).click();
const pdfBox = modal.locator('label', { hasText: 'Add PDF of Animated Video Invitation' }).locator('input');
sel = (await modal.getByText('Selected:').locator('..').innerText()).replace(/\s+/g, ' ');
if (!(await pdfBox.isDisabled()) || (await pdfBox.isChecked()) || sel.includes('PDF') || !sel.includes('RM25')) fail(`PDF add-on should be off for Static Image: ${sel}`);
else console.log(`  ✓ PDF of video add-on +RM2 with Combo (E05 Combo + RSVP + PDF = RM${combo(20) + 17}), in the message, off for Static Image (RM10 + RSVP = RM25)`);
// back to Combo + RSVP (PDF unticked) for the checks below
await modal.locator('label', { hasText: 'Digital Invitation Bundle' }).first().click();
if ((await modal.locator('textarea').inputValue()) !== wantMsg) fail('switching back to Combo should give the Combo + RSVP message again');
// copy code
await modal.getByRole('button', { name: 'Copy design code E05' }).click();
if ((await page.evaluate(() => navigator.clipboard.readText())) !== 'E05') fail('copy design code'); else console.log('  ✓ copy design code');
// share (no share sheet in headless Chromium → copies the design link)
await page.evaluate(() => { delete Navigator.prototype.share; });
await modal.getByRole('button', { name: /^Share / }).click();
await page.waitForTimeout(200);
const shared = await page.evaluate(() => navigator.clipboard.readText());
if (shared !== `${BASE}/designs/e05-sage-garden-door`) fail(`share link ${shared}`); else console.log('  ✓ share copies the design link (share sheet used where supported)');
// Threads CTA: opens profile, copies message, panel opens above the modal
const [tp] = await Promise.all([page.waitForEvent('popup'), modal.locator('a', { hasText: 'Enquire via Threads' }).click()]);
if (tp.url() !== 'https://www.threads.com/@paperlessstudio.co') fail(`Threads CTA went to ${tp.url()}`);
await tp.close();
if ((await page.evaluate(() => navigator.clipboard.readText())) !== wantMsg) fail('Threads CTA did not copy the enquiry');
const op = page.locator('[data-order-dialog]');
await op.waitFor();
if ((await op.innerText()).match(/has been sent|message sent/i)) fail('panel claims the message was sent');
await page.keyboard.press('Escape');
await op.waitFor({ state: 'detached' });
if (!(await modal.isVisible())) fail('Escape on the Threads panel also closed the modal'); else console.log('  ✓ Enquire via Threads → threads.com/@paperlessstudio.co, message copied, panel above modal');
// custom CTA in modal goes to the custom request form
const customHref = await modal.locator('a', { hasText: 'Request Custom Design' }).getAttribute('href');
if (customHref !== '/order?type=custom&from=E05') fail(`custom CTA link: ${customHref}`); else console.log('  ✓ Request Custom Design → custom request form (from E05)');
// keyboard: focus stays inside
for (let i = 0; i < 40; i++) await page.keyboard.press('Tab');
if (!(await page.evaluate(() => document.querySelector('[role=dialog]').contains(document.activeElement)))) fail('focus escaped the modal'); else console.log('  ✓ focus trapped inside modal');
// similar designs
const sim = modal.locator('section[aria-labelledby^="similar-"] a');
const simHrefs = await sim.evaluateAll((as) => as.map((a) => a.getAttribute('href')));
const validPaths = designs.map((d) => `/designs/${d.code.toLowerCase()}-${d.slug}`);
if (simHrefs.length < 1 || simHrefs.some((h) => h.includes('/designs/e05')) || simHrefs.some((h) => !validPaths.some((v) => h.endsWith(v)))) fail(`similar designs: ${simHrefs}`);
await sim.first().click();
await page.waitForFunction((t) => document.querySelector('#dm-title')?.textContent !== t, title).catch(() => {});
const newTitle = await modal.locator('#dm-title').innerText();
if (!(await page.evaluate(() => document.querySelector('[role=dialog]').contains(document.activeElement) || document.activeElement === document.body))) fail('focus left the modal after switching design');
if (newTitle === title) fail('similar design click did not switch the modal'); else console.log(`  ✓ similar designs (${simHrefs.length}, never E05, real pages) switch the modal → ${newTitle}`);
// close keeps filters + scroll restored
await page.keyboard.press('Escape');
await modal.waitFor({ state: 'detached' });
if (page.url().includes('design=') || !page.url().includes('q=garden') || await page.inputValue('input[type=search]') !== 'garden') fail(`filters lost after close: ${page.url()}`); else console.log('  ✓ Escape closes; search + filters preserved');
if (await page.evaluate(() => getComputedStyle(document.body).overflow) === 'hidden') fail('scroll not restored'); else console.log('  ✓ scrolling restored');
if (Math.abs((await page.evaluate(() => window.scrollY)) - y0) > 12) fail(`catalogue scroll position changed (${y0} → ${await page.evaluate(() => window.scrollY)})`); else console.log('  ✓ catalogue scroll position kept after closing');
// close button, outside click, Back, deep link
await page.locator('main a[href*="/designs/e05"]').first().click(); await modal.waitFor();
await modal.getByRole('button', { name: 'Close design details' }).click(); await modal.waitFor({ state: 'detached' });
await page.locator('main a[href*="/designs/e05"]').first().click(); await modal.waitFor();
await page.mouse.click(10, 450); await modal.waitFor({ state: 'detached' });
await page.locator('main a[href*="/designs/e05"]').first().click(); await modal.waitFor();
await page.goBack(); await modal.waitFor({ state: 'detached' });
console.log('  ✓ close button, outside click (desktop) and Back close the modal');
await page.goto(BASE + '/collections?design=w02', { waitUntil: 'networkidle' });
await modal.waitFor();
if ((await modal.locator('#dm-title').innerText()) !== 'Wedding Fairytale Castle') fail('deep link'); else console.log('  ✓ deep link ?design=w02 opens the modal');
await page.keyboard.press('Escape');
// labels: NEW only on E05, E06, W04, W05 and W06, no BESTSELLER
await page.goto(BASE + '/collections', { waitUntil: 'networkidle' });
const newCards = await page.locator('main a[href*="/designs/"]:has(.tag-label)').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
const wantNew = ['/designs/e05', '/designs/e06', '/designs/w04', '/designs/w05', '/designs/w06', '/designs/w32', ...BATCH.map((c) => `/designs/${c.toLowerCase()}-`)];
if (newCards.length !== wantNew.length || !wantNew.every((w) => newCards.some((h) => h.includes(w)))) fail(`NEW label on ${newCards}`);
if (await page.getByText('Bestseller', { exact: false }).count()) fail('unexpected BESTSELLER label'); else console.log('  ✓ NEW label only on E05, E06, W04, W05, W06 and the two December batches, no BESTSELLER');
// price filter stays hidden (all designs under the smallest threshold)
await page.click('button:has-text("Filters")');
if (await page.locator('legend', { hasText: 'Price' }).count()) fail('useless price filter shown'); else console.log('  ✓ price filter hidden as before');
// custom design pricing
for (const route of ['/custom-design', '/how-to-order', '/collections/wedding']) {
  await page.goto(BASE + route, { waitUntil: 'networkidle' });
  const body = await page.locator('main').innerText();
  if (!/Starting from\s*RM25/i.test(body)) fail(`${route}: "Starting from RM25" missing`);
  if (!body.includes('RSVP is not included in the starting price.')) fail(`${route}: RSVP notice missing`);
}
await page.goto(BASE + '/custom-design', { waitUntil: 'networkidle' });
const reqHref = await page.locator('main a', { hasText: 'Request Custom Design' }).first().getAttribute('href');
if (reqHref !== '/order?type=custom') fail(`custom page request link: ${reqHref}`);
if (!/Digital E-Card\s*from RM25[\s\S]*Animated Video Invitation\s*from RM35[\s\S]*Digital Invitation Bundle\s*from RM45/i.test(await page.locator('main').innerText())) fail('custom starting prices per package missing');
const [cp] = await Promise.all([page.waitForEvent('popup'), page.locator('main a', { hasText: 'Ask on Threads' }).first().click()]);
if (cp.url() !== 'https://www.threads.com/@paperlessstudio.co') fail('custom CTA destination'); await cp.close();
const cmsg = await page.evaluate(() => navigator.clipboard.readText());
if (cmsg !== "Hi Paperless Studio! I'd like to enquire about a custom invitation design.\n\nOccasion: \nPreferred theme/colour: \nReference: \nAdditional details: \n\nPlease share more information about the custom design process. Thank you!") fail(`custom template: ${cmsg}`);
else console.log('  ✓ Custom Design: from RM25/35/45, RSVP notice, request form + Threads custom template');
// a design offered in one package only (W32): that package is chosen from the start, so its add-ons can be ticked
for (const code of VIDEO_ONLY) {
  const d = designs.find((x) => x.code === code);
  await page.goto(`${BASE}/designs/${code.toLowerCase()}-${d.slug}`, { waitUntil: 'networkidle' });
  const radios = page.locator('main [role=radiogroup][aria-label=Package] [role=radio]');
  if (await radios.count() !== 1 || await radios.first().getAttribute('aria-checked') !== 'true') fail(`${code}: its only package should be selected`);
  if (await page.locator('main label', { hasText: 'Add PDF of Animated Video Invitation' }).locator('input').isDisabled()) fail(`${code}: PDF add-on should be available`);
  if ((await page.locator('main').innerText()).includes('front & back images')) fail(`${code}: should not promise front & back images`);
  console.log(`  ✓ ${code}: video package selected, PDF add-on available, RM23.90`);
}
// design page uses the same per-design prices
await page.goto(BASE + '/designs/w03-enchanted-hydrangea', { waitUntil: 'networkidle' });
const plist = (await page.locator('main ul.border-t').last().innerText()).replace(/\s+/g, ' ');
if (!plist.includes('RM10') || !plist.includes('RM15') || !plist.includes('RM20') || plist.includes('RM8') || !plist.includes('+RM15') || !plist.includes('PDF of Animated Video Invitation add-on') || !plist.includes('+RM2')) fail(`W03 page price list: ${plist}`); else console.log('  ✓ W03 design page price list RM10/15/20 + RSVP +RM15 + PDF +RM2');
await page.goto(BASE + '/how-to-order', { waitUntil: 'networkidle' });
const std = (await page.locator('main ul.border-t').first().innerText()).replace(/\s+/g, ' ');
if (!std.includes('RM8') || !std.includes('RM12') || !std.includes('RM15')) fail(`standard price list: ${std}`); else console.log('  ✓ standard price list unchanged RM8/12/15');

// ---------- mobile modal ----------
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const mp = await mctx.newPage();
const merrs = []; mp.on('pageerror', (e) => merrs.push(String(e))); mp.on('console', (m) => m.type() === 'error' && merrs.push(m.text()));
await mp.goto(BASE + '/collections', { waitUntil: 'networkidle' });
await mp.locator('main a[href*="/designs/w02"]').first().tap();
const mm = mp.locator('[role=dialog][aria-labelledby="dm-title"]');
await mm.waitFor(); await mp.waitForTimeout(600);
const box = await mm.boundingBox();
if (Math.round(box.width) !== 390 || Math.round(box.height) !== 844) fail(`mobile modal not full-screen: ${JSON.stringify(box)}`);
const hs = await mp.evaluate(() => document.querySelector('[role=dialog] .overflow-y-auto').scrollWidth > 391);
if (hs) fail('mobile modal scrolls sideways');
await mm.locator('[role=tab]', { hasText: 'Video Preview' }).tap();
if (!(await mm.locator('video').getAttribute('src')).endsWith('/portfolio/W02/preview.mp4')) fail('mobile video src');
await mm.getByRole('button', { name: 'Close design details' }).tap();
await mm.waitFor({ state: 'detached' });
if (merrs.length) fail(`mobile modal console errors: ${merrs[0]}`); else console.log('  ✓ mobile: full-screen modal, video tab, close');
await mctx.close();

// 404
const resp = await page.goto(BASE + '/designs/not-a-design', { waitUntil: 'networkidle' });
if (!(await page.locator('text=This page has wandered off').count())) fail('404 page'); else console.log('  ✓ not-found page');
void resp;

await browser.close();
server.kill();
console.log(fails.length ? `\n✗ ${fails.length} failure(s)` : '\n✓ all checks passed');
process.exit(fails.length ? 1 : 0);

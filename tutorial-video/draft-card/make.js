// Renders the two sample drafts used in Step 07 -> assets/draft-1.jpg and assets/draft-2.jpg
const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [n, time] of [[1, '11.00 pagi – 4.00 petang'], [2, '11.30 pagi – 4.00 petang']]) {
    await p.goto('file://' + path.join(__dirname, 'card.html') + '?time=' + encodeURIComponent(time)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(__dirname, '..', 'assets', `draft-${n}.jpg`), type: 'jpeg', quality: 92 }); }
  await b.close(); })();

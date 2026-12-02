// Renders brand images for the website: social share image (og-image.jpg) and app icon.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from './lib/pw.mjs';
import { fontLinks, STUDIO_ROOT } from './lib/page.mjs';

const PUB = path.resolve(STUDIO_ROOT, '../public');
const a = (p) => 'file://' + path.join(PUB, 'assets', p);
const og = `<!doctype html><html><head>${fontLinks(['Instrument Serif', 'Jost', 'Pinyon Script'])}<style>
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#f6f0e7;font-family:Jost;color:#33251d;overflow:hidden;position:relative}
.t{position:absolute;left:70px;top:150px;width:520px}
.e{font-size:15px;letter-spacing:.38em;text-transform:uppercase;color:#6b5a4e}
h1{font-family:'Instrument Serif';font-weight:400;font-size:74px;line-height:.98;margin-top:22px}h1 em{color:#8a6a56}
.w{position:absolute;left:70px;bottom:56px;display:flex;flex-direction:column;line-height:1}.w b{font-family:'Instrument Serif';font-style:italic;font-weight:400;font-size:34px}.w i{font-style:normal;font-size:10px;letter-spacing:.6em;text-transform:uppercase;margin-top:4px}
img{position:absolute;box-shadow:0 30px 50px -20px rgba(40,25,15,.45)}
</style></head><body>
<div class="t"><div class="e">Digital invitations</div><h1>Your moments, <em>beautifully</em> invited.</h1></div>
<div class="w"><b>paperlessstudio.co</b><i>digital invitations</i></div>
<img src="${a('wedding/WED-003/mockup-02.webp')}" style="left:640px;top:40px;width:300px">
<img src="${a('engagement/ENG-001/mockup-01.webp')}" style="left:880px;top:150px;width:270px">
<img src="${a('wedding/WED-001/mockup-01-sm.webp')}" style="left:600px;top:330px;width:220px">
</body></html>`;
const icon = `<!doctype html><html><head>${fontLinks(['Instrument Serif', 'Pinyon Script'])}<style>*{margin:0}body{width:180px;height:180px;background:#33251d;display:grid;place-items:center;font-family:'Instrument Serif';font-style:italic;color:#e3d0b4;font-size:120px;position:relative}i{position:absolute;right:30px;top:30px;font-style:normal;font-family:sans-serif;font-size:22px}</style></head><body><span style="font-family:'Pinyon Script';font-style:normal">P</span><i>✦</i></body></html>`;

const b = await chromium.launch();
const p = await b.newPage();
for (const [html, w, h, out, type] of [[og, 1200, 630, 'og-image.jpg', 'jpeg'], [icon, 180, 180, 'apple-touch-icon.png', 'png']]) {
  const f = path.join(STUDIO_ROOT, 'out', 'brand.html');
  fs.writeFileSync(f, html);
  await p.setViewportSize({ width: w, height: h });
  await p.goto('file://' + f);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(PUB, out), type, ...(type === 'jpeg' ? { quality: 86 } : {}) });
}
await b.close();
console.log('brand images written');

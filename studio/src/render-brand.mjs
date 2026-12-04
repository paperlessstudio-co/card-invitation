// Renders brand images for the website: social share image (og-image.jpg) and app icon.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from './lib/pw.mjs';
import { fontLinks, STUDIO_ROOT } from './lib/page.mjs';

const PUB = path.resolve(STUDIO_ROOT, '../public');
const a = (p) => 'file://' + path.join(PUB, 'assets', p);
const pf = (f) => 'file://' + path.join(PUB, 'portfolio', f);
const og = `<!doctype html><html><head>${fontLinks(['Instrument Serif', 'Jost', 'Pinyon Script'])}<style>
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#f6f0e7;font-family:Jost;color:#33251d;overflow:hidden;position:relative}
.t{position:absolute;left:70px;top:150px;width:520px}
.e{font-size:15px;letter-spacing:.38em;text-transform:uppercase;color:#6b5a4e}
h1{font-family:'Instrument Serif';font-weight:400;font-size:74px;line-height:.98;margin-top:22px}h1 em{color:#8a6a56}
.w{position:absolute;left:70px;bottom:56px;display:flex;flex-direction:column;line-height:1}.w b{font-family:'Instrument Serif';font-style:italic;font-weight:400;font-size:34px}.w i{font-style:normal;font-size:10px;letter-spacing:.6em;text-transform:uppercase;margin-top:4px}
img{position:absolute;filter:drop-shadow(0 24px 30px rgba(40,25,15,.38))}
.logo{left:64px;bottom:44px;width:210px;filter:none}
</style></head><body>
<div class="t"><div class="e">Digital invitations</div><h1>Your moments, <em>beautifully</em> invited.</h1></div>
<img class="logo" src="${'file://' + path.join(PUB, 'brand/logo-lockup.webp')}">
<img src="${pf('W01/invitation-sm.webp')}" style="left:608px;top:62px;width:226px;transform:rotate(-5deg)">
<img src="${pf('E04/invitation-sm.webp')}" style="left:790px;top:30px;width:250px;z-index:2">
<img src="${pf('E01/invitation-sm.webp')}" style="left:972px;top:78px;width:206px;transform:rotate(6deg)">
</body></html>`;
// eslint-disable-next-line no-unused-vars
const _oldIcon = `<!doctype html><html><head>${fontLinks(['Instrument Serif', 'Pinyon Script'])}<style>*{margin:0}body{width:180px;height:180px;background:#33251d;display:grid;place-items:center;font-family:'Instrument Serif';font-style:italic;color:#e3d0b4;font-size:120px;position:relative}i{position:absolute;right:30px;top:30px;font-style:normal;font-family:sans-serif;font-size:22px}</style></head><body><span style="font-family:'Pinyon Script';font-style:normal">P</span><i>✦</i></body></html>`;

const b = await chromium.launch();
const p = await b.newPage();
// App icons (favicon / apple-touch-icon) come from the owner's logo — see public/brand/README.md.
for (const [html, w, h, out, type] of [[og, 1200, 630, 'og-image.jpg', 'jpeg']]) {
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

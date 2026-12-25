// Quick preview: node src/preview.mjs WED-003 [colourwayIndex] [outDir]
import { chromium } from './lib/pw.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { allDesigns, buildInvitationHTML } from './designs/index.mjs';

const [code, cw = '0', out = process.env.PREVIEW_DIR || '/tmp/preview'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const codes = code === 'all' ? allDesigns.map((d) => d.code) : code.split(',');
const browser = await chromium.launch();
const pg = await browser.newPage({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 0.5 });
for (const c of codes) {
  const d = allDesigns.find((x) => x.code === c);
  const html = buildInvitationHTML(d, Number(cw));
  const file = path.join(out, `${c}.html`);
  fs.writeFileSync(file, html);
  await pg.goto('file://' + file);
  await pg.evaluate(() => document.fonts.ready);
  await pg.screenshot({ path: path.join(out, `${c}-${cw}.png`), omitBackground: true });
  console.log('ok', c);
}
await browser.close();

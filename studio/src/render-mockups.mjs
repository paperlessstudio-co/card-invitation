// Renders 3 mockups per design into public/assets/<collection>/<CODE>/
//   mockup-01.webp (flat lay), mockup-02.webp (editorial angle), mockup-03.webp (detail) + -sm thumbnails
// Usage: node src/render-mockups.mjs [CODE,CODE...] [--preview DIR]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from './lib/pw.mjs';
import { STUDIO_ROOT } from './lib/page.mjs';
import { allDesigns } from './designs/index.mjs';
import { ensureSurface } from './lib/surfaces.mjs';
import { flatLay, editorial, detail, palette, surfaceTint, SW, SH } from './lib/scene.mjs';

const REPO = path.resolve(STUDIO_ROOT, '..');
const OUT = path.join(STUDIO_ROOT, 'out');
const args = process.argv.slice(2);
const only = args[0] && !args[0].startsWith('--') ? args[0].split(',') : null;
const designs = allDesigns.filter((d) => !only || only.includes(d.code));
fs.mkdirSync(path.join(OUT, 'mockups'), { recursive: true });

const browser = await chromium.launch();
const sp = await browser.newPage();
const surf = {};
for (const d of designs) {
  const pal = palette(d);
  surf[d.code] = await ensureSurface(sp, d.mockup.surface, surfaceTint(d, pal) || '#cccccc');
}
await sp.close();

const jobs = designs.flatMap((d) => [['01', flatLay], ['02', editorial], ['03', detail]].map(([n, fn]) => ({ d, n, fn })));
const worker = async () => {
  const pg = await browser.newPage({ viewport: { width: SW, height: SH }, deviceScaleFactor: 1 });
  while (jobs.length) {
    const { d, n, fn } = jobs.shift();
    const html = fn(d, path.join(OUT, 'cards', `${d.code}-0.png`), surf[d.code]);
    const file = path.join(OUT, 'mockups', `${d.code}-${n}.html`);
    fs.writeFileSync(file, html);
    await pg.goto('file://' + file);
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForTimeout(60);
    await pg.screenshot({ path: path.join(OUT, 'mockups', `${d.code}-${n}.png`) });
    process.stdout.write(`${d.code}-${n} `);
  }
  await pg.close();
};
await Promise.all([worker(), worker(), worker()]);
await browser.close();
console.log('\nconverting…');
execFileSync('python3', ['-c', `
import json,sys
from PIL import Image
out=sys.argv[1]
for code,dir in json.loads(sys.argv[2]):
    for n in ['01','02','03']:
        im=Image.open(f'{out}/mockups/{code}-{n}.png').convert('RGB')
        im.save(f'{dir}/mockup-{n}.webp',quality=84,method=6)
        im.resize((600,750),Image.LANCZOS).save(f'{dir}/mockup-{n}-sm.webp',quality=82,method=6)
`, OUT, JSON.stringify(designs.map((d) => [d.code, path.join(REPO, 'public/assets', d.collection, d.code)]))], { stdio: 'inherit' });
console.log('done');

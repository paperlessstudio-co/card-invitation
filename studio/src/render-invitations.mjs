// Renders every invitation in every colourway.
//   studio/out/cards/<CODE>-<i>.png          2000×2800 master with alpha (used by mockups & videos)
//   public/assets/<collection>/<CODE>/invitation.webp        1200×1680 colourway 1
//   public/assets/<collection>/<CODE>/colourway-<n>.webp     other colourways
//   public/assets/<collection>/<CODE>/invitation-sm.webp     600px thumbnail
// Usage: node src/render-invitations.mjs [CODE,CODE...]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from './lib/pw.mjs';
import { STUDIO_ROOT } from './lib/page.mjs';
import { allDesigns, buildInvitationHTML } from './designs/index.mjs';

const REPO = path.resolve(STUDIO_ROOT, '..');
const OUT = path.join(STUDIO_ROOT, 'out');
const only = process.argv[2]?.split(',');
const designs = allDesigns.filter((d) => !only || only.includes(d.code));
fs.mkdirSync(path.join(OUT, 'cards'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'html'), { recursive: true });

const jobs = designs.flatMap((d) => d.colourways.map((_, i) => ({ d, i })));
const browser = await chromium.launch();
const worker = async () => {
  const pg = await browser.newPage({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 2 });
  while (jobs.length) {
    const { d, i } = jobs.shift();
    const file = path.join(OUT, 'html', `${d.code}-${i}.html`);
    fs.writeFileSync(file, buildInvitationHTML(d, i));
    await pg.goto('file://' + file);
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForTimeout(80);
    await pg.locator('#card').screenshot({ path: path.join(OUT, 'cards', `${d.code}-${i}.png`), omitBackground: true });
    process.stdout.write(`${d.code}-${i} `);
  }
  await pg.close();
};
await Promise.all([worker(), worker(), worker()]);
await browser.close();
console.log('\nconverting…');

const conv = designs.map((d) => {
  const dir = path.join(REPO, 'public/assets', d.collection, d.code);
  fs.mkdirSync(dir, { recursive: true });
  return [d.code, dir, d.colourways.length];
});
execFileSync('python3', ['-c', `
import json,sys
from PIL import Image
out=sys.argv[1]
for code,dir,n in json.loads(sys.argv[2]):
    for i in range(n):
        im=Image.open(f'{out}/cards/{code}-{i}.png').convert('RGBA')
        big=im.resize((1200,1680),Image.LANCZOS)
        name='invitation' if i==0 else f'colourway-{i+1}'
        big.save(f'{dir}/{name}.webp',quality=90,method=6)
        if i==0:
            big.resize((600,840),Image.LANCZOS).save(f'{dir}/invitation-sm.webp',quality=86,method=6)
        else:
            big.resize((600,840),Image.LANCZOS).save(f'{dir}/{name}-sm.webp',quality=84,method=6)
`, OUT, JSON.stringify(conv)], { stdio: 'inherit' });
console.log('done', designs.length, 'designs');

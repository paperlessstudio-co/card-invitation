// Renders the clay-style 3D sprites (hand press frames + decorations) to assets/sprites/.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'assets', 'sprites');
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext();
  await ctx.route('http://s.local/**', r => { const p = path.join(ROOT, new URL(r.request().url()).pathname);
    r.fulfill({ status: fs.existsSync(p) ? 200 : 404, contentType: MIME[path.extname(p)] || 'application/octet-stream', body: fs.existsSync(p) ? fs.readFileSync(p) : '' }); });
  const p = await ctx.newPage(); p.on('pageerror', e => console.error('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.error(m.text()));
  await p.goto('http://s.local/sprites3d/scene.html'); await p.waitForFunction(() => window.ready3d);
  const meta = {};
  const save = async (name, file, size, press) => {
    const r = await p.evaluate(([n, s, pr]) => window.renderSprite(n, s, pr), [name, size, press]);
    fs.writeFileSync(path.join(OUT, file), Buffer.from(r.data.split(',')[1], 'base64')); return r.tip;
  };
  meta.hand = { size: [660, 1080], frames: [] };
  for (let i = 0; i <= 6; i++) meta.hand.frames.push(await save('hand', `hand_${i}.png`, meta.hand.size, i / 6));
  for (const n of ['bow', 'envelope', 'heart', 'sparkle', 'flower', 'pearl', 'gift', 'pencil', 'coin', 'magnifier', 'check', 'chat']) { await save(n, `${n}.png`, [420, 420], 0); }
  fs.writeFileSync(path.join(OUT, 'sprites.js'), 'window.SPRITES = ' + JSON.stringify(meta) + ';\n');
  console.log(JSON.stringify(meta.hand.frames.map(f => [Math.round(f.x), Math.round(f.y)])));
  await b.close();
})();

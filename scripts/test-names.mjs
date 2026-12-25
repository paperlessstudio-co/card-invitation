// Test of the one-time product-name update (owner, 2026-12-21): Static Image Invitation → Digital E-Card, Video
// Invitation → Animated Video Invitation, Combo Package (Video + Static Image) → Digital Invitation Bundle.
// The live database still holds the old starting texts, so this test puts them back into a local database (plus one
// text "the studio wrote itself"), runs the Worker again and checks that only the old texts were renamed, that prices,
// ids and orders are unchanged, and that the update runs only once.
// Run after `npm run build`:  npm run test:names
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const PORT = 8806, BASE = `http://127.0.0.1:${PORT}`;
const state = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-names-'));
let failures = 0;
const ok = (cond, msg) => { if (cond) console.log('  ✓', msg); else { failures++; console.log('  ✗', msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let server;
async function start() {
  server = spawn('npx', ['wrangler', 'dev', '--port', String(PORT), '--ip', '127.0.0.1', '--persist-to', state, '--var', 'ADMIN_PASSWORD:e2e-names-password-1', '--log-level', 'warn'],
    { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
  server.stdout.on('data', () => {}); server.stderr.on('data', () => {});
  for (let i = 0; i < 120; i++) { try { if ((await fetch(BASE + '/api/catalogue')).ok) return; } catch { /* not yet */ } await sleep(500); }
  throw new Error('wrangler dev did not start');
}
async function stop() {
  try { process.kill(-server.pid, 'SIGTERM'); } catch { /* gone */ }
  for (let i = 0; i < 40; i++) { try { await fetch(BASE + '/'); } catch { return; } await sleep(250); }
}
const sql = (command) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'paperless-orders', '--local', '--persist-to', state, '--json', '--command', command], { cwd: root, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } }).toString();
const q = (s) => `'${s.replace(/'/g, "''")}'`;
const cat = async () => (await fetch(BASE + '/api/catalogue')).json();

try {
  console.log('Fresh database: new names from the start');
  await start();
  let c = await cat();
  ok(c.pricing.packages.map((p) => p.label).join(' | ') === 'Digital E-Card | Animated Video Invitation | Digital Invitation Bundle', `package names (${c.pricing.packages.map((p) => p.label).join(' | ')})`);
  ok(c.pricing.packages.map((p) => p.price).join(',') === '8,12,15', 'standard prices RM8 / RM12 / RM15');
  // The products are filled in on the studio's first visit to Products (signed in).
  const login = await fetch(BASE + '/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: 'e2e-names-password-1' }) });
  const cookie = (login.headers.get('set-cookie') || '').split(';')[0];
  ok((await fetch(BASE + '/api/admin/products', { headers: { cookie } })).ok, 'products filled in (signed in)');
  await stop();

  console.log('Database with the old texts (as on the live site before the update)');
  sql([
    `UPDATE settings SET value = json_set(value,`,
    `'$.packages[0].label', 'Static Image Invitation', '$.packages[0].short', 'Static Image',`,
    `'$.packages[1].label', 'Video Invitation', '$.packages[1].short', 'Video',`,
    `'$.packages[2].label', 'Combo Package (Video + Static Image)', '$.packages[2].short', 'Combo · Video + Image',`,
    `'$.packages[2].text', ${q('The animated video plus the static image cards (front and back) — share them with your guests.')},`,
    `'$.packages[2].price', 18,`,
    `'$.addons[1].label', 'PDF of Video Invitation', '$.addons[1].text', ${q('Every page of your video invitation as one PDF file, easy to share and print. With the Video or Combo package.')}`,
    `) WHERE key = 'pricing';`,
    `UPDATE promotions SET data = json_set(data, '$.name', 'Combo Special', '$.description', 'Video Invitation + Static Image Combo at a special price.', '$.banner', ${q('My own banner text')}) WHERE id = 'combo-special';`,
    `DELETE FROM meta WHERE key IN ('package_names_2026_12', 'product_texts_2026_12');`,
  ].join(' '));
  const products = JSON.parse(sql(`SELECT slug FROM products LIMIT 1`))[0].results;
  if (products.length) {
    sql(`UPDATE divisions SET data = json_set(data, '$.short', 'Static and video invitations for every celebration', '$.intro', 'Personalised digital invitations, as a picture, a video or both.') WHERE slug = 'invitations';
      UPDATE products SET data = json_set(data, '$.receive', 'A personalised invitation as a picture, a video, or both (Combo).') WHERE json_extract(data, '$.kind') = 'invitation';
      UPDATE products SET data = json_set(data, '$.short', 'Static, video or combo wedding invitations') WHERE slug = 'wedding-invitation';
      UPDATE products SET data = json_set(data, '$.receive', 'My own words about the Combo') WHERE slug = 'birthday-invitation';
      UPDATE settings SET value = '{"live":true}' WHERE key = 'expansion';`); // the Products switch is ON on the live site
  }
  console.log('After the update');
  await start();
  c = await cat();
  const [img, vid, combo] = c.pricing.packages;
  ok(img.id === 'image' && img.label === 'Digital E-Card' && img.short === 'Digital E-Card', `image → Digital E-Card (${img.label} / ${img.short})`);
  ok(vid.id === 'video' && vid.label === 'Animated Video Invitation' && vid.short === 'Animated Video Invitation', `video → Animated Video Invitation (${vid.label} / ${vid.short})`);
  ok(combo.id === 'video-image' && combo.label === 'Digital Invitation Bundle' && combo.short === 'Digital Invitation Bundle', `video-image → Digital Invitation Bundle (${combo.label} / ${combo.short})`);
  ok(combo.text.includes('Animated Video Invitation plus the Digital E-Card'), 'bundle description renamed');
  ok(img.price === 8 && vid.price === 12 && combo.price === 18, `prices untouched, incl. the studio's own RM18 (${img.price}/${vid.price}/${combo.price})`);
  const pdf = c.pricing.addons.find((a) => a.id === 'pdf');
  ok(pdf.label === 'PDF of Animated Video Invitation' && /Digital Invitation Bundle/.test(pdf.text) && pdf.price === 2, `PDF add-on renamed, still +RM2 (${pdf.label})`);
  const promo = JSON.parse(JSON.parse(sql(`SELECT data FROM promotions WHERE id = 'combo-special'`))[0].results[0].data);
  ok(promo.name === 'Bundle Special' && /Digital Invitation Bundle/.test(promo.description), `promotion renamed (${promo.name}), id still combo-special`);
  ok(promo.banner === 'My own banner text', 'a banner the studio wrote itself is kept');
  if (products.length) {
    const div = JSON.parse(JSON.parse(sql(`SELECT data FROM divisions WHERE slug = 'invitations'`))[0].results[0].data);
    ok(/Digital E-Cards and Animated Video Invitations/.test(div.short) && /Digital Invitation Bundle/.test(div.intro), `division texts renamed (${div.short})`);
    const rows = JSON.parse(sql(`SELECT slug, data FROM products WHERE json_extract(data, '$.kind') = 'invitation'`))[0].results.map((r) => ({ slug: r.slug, ...JSON.parse(r.data) }));
    ok(rows.filter((p) => p.slug !== 'birthday-invitation').every((p) => /Digital Invitation Bundle/.test(p.receive)), 'invitation products: "what you receive" renamed');
    ok(rows.find((p) => p.slug === 'birthday-invitation').receive === 'My own words about the Combo', "a product text the studio wrote itself is kept");
    ok(/Digital E-Card, Animated Video Invitation or Digital Invitation Bundle/.test(rows.find((p) => p.slug === 'wedding-invitation').short), 'wedding invitation short line renamed');
  } else console.log('  (products not seeded in this run; product texts not checked)');
  const log = JSON.parse(sql(`SELECT message FROM activity ORDER BY id DESC LIMIT 10`))[0].results.map((r) => r.message).join('\n');
  ok(/Product names updated/.test(log), 'the update is in the activity log');
  await stop();

  console.log('Runs only once');
  sql(`UPDATE settings SET value = json_set(value, '$.packages[0].label', 'Static Image Invitation') WHERE key = 'pricing';`);
  await start();
  c = await cat();
  ok(c.pricing.packages[0].label === 'Static Image Invitation', 'a name the studio sets later (even an old one) is not changed again');
  await stop();
} catch (e) {
  failures++;
  console.error(e);
  await stop();
} finally {
  fs.rmSync(state, { recursive: true, force: true });
}
console.log(failures ? `\n${failures} check(s) failed` : '\nAll product-name checks passed');
process.exit(failures ? 1 : 0);

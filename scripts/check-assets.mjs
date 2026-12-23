// Verifies every asset referenced in src/data/designs.json exists, and that each preview
// video is a genuine, unique H.264 MP4 (not a renamed image).   Usage: npm run check
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const designs = JSON.parse(fs.readFileSync(path.join(root, 'src/data/designs.json'), 'utf8'));
const pub = (p) => path.join(root, 'public', p);
const problems = [];
const hashes = new Map();
let hasFfprobe = true;
try { execFileSync('ffprobe', ['-version'], { stdio: 'ignore' }); } catch { hasFfprobe = false; }

for (const d of designs) {
  const files = [...d.colourways.flatMap((c) => [c.image, c.thumb]), ...d.mockups.flatMap((m) => [m.image, m.thumb]), ...(d.pages ?? []).flatMap((m) => [m.image, m.thumb])];
  if (d.video) files.push(d.video.src, d.video.poster);
  // Colour themes: every theme needs a colour preview of the same artwork, page for page (scripts/recolour.py).
  for (const t of d.colourThemes ?? []) {
    if (!t.image || !t.thumb) { problems.push(`${d.code}: colour theme "${t.name}" has no preview (run scripts/recolour.py)`); continue; }
    files.push(t.image, t.thumb, ...(t.pages ?? []).flatMap((m) => [m.image, m.thumb]));
    if ((t.pages ?? []).length !== (d.pages ?? []).length) problems.push(`${d.code}: colour theme "${t.name}" needs ${(d.pages ?? []).length} page preview(s)`);
  }
  for (const f of files) if (!fs.existsSync(pub(f))) problems.push(`${d.code}: missing ${f}`);
  if (d.kind !== 'portfolio' && d.mockups.length < 2) problems.push(`${d.code}: needs at least 2 mockups`);
  if (d.video && fs.existsSync(pub(d.video.src))) {
    const buf = fs.readFileSync(pub(d.video.src));
    if (buf.subarray(4, 8).toString() !== 'ftyp') problems.push(`${d.code}: ${d.video.src} is not an MP4 container`);
    const h = crypto.createHash('sha1').update(buf).digest('hex');
    if (hashes.has(h)) problems.push(`${d.code}: video is identical to ${hashes.get(h)}`);
    hashes.set(h, d.code);
    if (hasFfprobe) {
      const info = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=codec_name,width,height,nb_read_packets:format=duration', '-of', 'json', pub(d.video.src)]).toString();
      const j = JSON.parse(info), s = j.streams[0];
      if (s.codec_name !== 'h264') problems.push(`${d.code}: codec ${s.codec_name}`);
      if (Number(j.format.duration) < 4) problems.push(`${d.code}: video too short (${j.format.duration}s)`);
      if (Number(s.nb_read_packets) < 100) problems.push(`${d.code}: only ${s.nb_read_packets} frames`);
    }
  }
}
const codes = designs.map((d) => d.code);
// Portfolio: catalogue codes must be sequential per category, and no source file may be catalogued twice.
const seen = new Map();
for (const d of designs.filter((x) => x.kind === 'portfolio')) {
  if (!/^[WEBAMS]\d{2,}$/.test(d.code) || d.code[0] !== d.category) problems.push(`${d.code}: code must be category letter + number`);
  for (const f of d.source?.files ?? []) { if (seen.has(f.sha256)) problems.push(`${d.code}: ${f.name} already catalogued as ${seen.get(f.sha256)}`); seen.set(f.sha256, d.code); }
}
for (const cat of 'WEBAMS') {
  const nums = designs.filter((x) => x.kind === 'portfolio' && x.category === cat).map((x) => Number(x.code.slice(1))).sort((a, b) => a - b);
  nums.forEach((n, i) => { if (n !== i + 1) problems.push(`${cat}: codes are not sequential (${nums.join(', ')})`); });
}
const dupes = codes.filter((c, i) => codes.indexOf(c) !== i);
if (dupes.length) problems.push(`duplicate design codes: ${dupes.join(', ')}`);

if (problems.length) { console.error(problems.join('\n')); console.error(`\n✗ ${problems.length} problem(s)`); process.exit(1); }
console.log(`✓ ${designs.length} designs, all images and ${designs.reduce((n, d) => n + (d.colourThemes?.length ?? 0), 0)} colour previews present, ${hashes.size} unique videos${hasFfprobe ? ' (H.264, ≥4 s, ≥100 frames)' : ''}`);

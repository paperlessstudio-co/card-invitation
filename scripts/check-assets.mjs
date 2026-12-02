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
  const files = [...d.colourways.flatMap((c) => [c.image, c.thumb]), ...d.mockups.flatMap((m) => [m.image, m.thumb])];
  if (d.video) files.push(d.video.src, d.video.poster);
  for (const f of files) if (!fs.existsSync(pub(f))) problems.push(`${d.code}: missing ${f}`);
  if (d.mockups.length < 2) problems.push(`${d.code}: needs at least 2 mockups`);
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
const dupes = codes.filter((c, i) => codes.indexOf(c) !== i);
if (dupes.length) problems.push(`duplicate design codes: ${dupes.join(', ')}`);

if (problems.length) { console.error(problems.join('\n')); console.error(`\n✗ ${problems.length} problem(s)`); process.exit(1); }
console.log(`✓ ${designs.length} designs, all images present, ${hashes.size} unique videos${hasFfprobe ? ' (H.264, ≥4 s, ≥100 frames)' : ''}`);

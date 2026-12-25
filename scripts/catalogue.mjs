// Studio catalogue helper.
//
//   node scripts/catalogue.mjs scan [DRIVE_FOLDER_ID]   list a (public) Google Drive folder, flag files that are
//                                                        already catalogued (same Drive file or identical content)
//                                                        and download only the new ones into .intake/ for analysis
//   node scripts/catalogue.mjs next                      show the next catalogue code per category (also check /api/catalogue and the admin:
//                                                        codes made there are not in designs.json)
//   node scripts/catalogue.mjs register                  rewrite docs/CATALOGUE.md from src/data/designs.json
//
// Categories: W Wedding · E Engagement · B Birthday · A Baby, Aqiqah & Children's Events ·
//             M Modern & Minimalist · S Special Occasions.   Name format: "W01 — Wedding Floral Elegance".
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const DATA = path.join(root, 'src/data/designs.json');
const DEFAULT_FOLDER = '1womp89LiHG2jfxrIRiZf3uhrxRXqFwUS'; // "My Design"
export const CATEGORIES = {
  W: { name: 'Wedding', collection: 'wedding' },
  E: { name: 'Engagement', collection: 'engagement' },
  B: { name: 'Birthday', collection: 'birthday' },
  A: { name: 'Baby, Aqiqah & Children\'s Events', collection: 'baby-family' },
  M: { name: 'Modern & Minimalist', collection: 'modern-minimalist' },
  S: { name: 'Special Occasions', collection: 'special-occasions' },
};

const designs = () => JSON.parse(fs.readFileSync(DATA, 'utf8'));
const portfolio = () => designs().filter((d) => d.kind === 'portfolio');

function nextCodes() {
  const p = portfolio();
  return Object.fromEntries(Object.keys(CATEGORIES).map((c) => {
    const n = Math.max(0, ...p.filter((d) => d.category === c).map((d) => Number(d.code.slice(1)))) + 1;
    return [c, `${c}${String(n).padStart(2, '0')}`];
  }));
}

function listFolder(id, prefix = '') {
  const html = execFileSync('curl', ['-sL', '-m', '60', `https://drive.google.com/embeddedfolderview?id=${id}`]).toString();
  const out = [];
  for (const m of html.matchAll(/<a href="([^"]+)"[^>]*>[\s\S]*?<div class="flip-entry-title">([^<]*)<\/div>/g)) {
    const url = m[1], name = m[2].replace(/&amp;/g, '&').replace(/&#39;/g, "'");
    if (url.includes('/folders/')) out.push(...listFolder(url.split('/folders/')[1].split(/[?#]/)[0], `${prefix}${name}/`));
    else { const fid = (url.match(/\/d\/([^/]+)/) || [])[1]; if (fid) out.push({ name: prefix + name, driveId: fid }); }
  }
  return out;
}

const cmd = process.argv[2];
if (cmd === 'next') {
  const n = nextCodes();
  for (const [c, code] of Object.entries(n)) console.log(`${code}  ${CATEGORIES[c].name}`);
} else if (cmd === 'scan') {
  const folder = process.argv[3] || DEFAULT_FOLDER;
  const known = new Map();
  for (const d of portfolio()) for (const f of d.source?.files ?? []) { known.set(f.driveId, d.code); known.set(f.sha256, d.code); }
  const intake = path.join(root, '.intake');
  fs.mkdirSync(intake, { recursive: true });
  const files = listFolder(folder);
  let fresh = 0;
  for (const f of files) {
    if (known.has(f.driveId)) { console.log(`  already catalogued  ${known.get(f.driveId)}  ${f.name}`); continue; }
    const out = path.join(intake, `${f.driveId}__${path.basename(f.name)}`);
    if (!fs.existsSync(out)) execFileSync('curl', ['-sL', '-m', '600', '-o', out, `https://drive.usercontent.google.com/download?id=${f.driveId}&export=download&confirm=t`]);
    const sha = crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex');
    if (known.has(sha)) { console.log(`  duplicate content   ${known.get(sha)}  ${f.name}`); fs.rmSync(out); continue; }
    fresh++; console.log(`  NEW                 ${f.name}  (${f.driveId}, sha256 ${sha.slice(0, 12)}…) → ${path.relative(root, out)}`);
  }
  console.log(`\n${files.length} files, ${fresh} new. Next free codes: ${Object.values(nextCodes()).join(' ')}`);
} else if (cmd === 'register') {
  const p = portfolio();
  const rows = Object.entries(CATEGORIES).flatMap(([c, info]) => {
    const list = p.filter((d) => d.category === c).sort((a, b) => a.code.localeCompare(b.code));
    if (!list.length) return [`\n### ${c} — ${info.name}\n\n_No designs yet. Next code: ${c}01._\n`];
    return [`\n### ${c} — ${info.name}\n`, '| Code & name | Occasion | Theme | Style | Palette | Original files |', '|---|---|---|---|---|---|',
      ...list.map((d) => `| **${d.code} — ${d.name}** | ${d.occasion} | ${d.theme ?? ''} | ${d.styles.join(', ')} | ${d.palette} (${d.colourways[0].swatches.join(' ')}) | ${(d.source?.files ?? []).map((f) => `\`${f.name}\``).join(', ')} |`)];
  });
  const md = `# Studio catalogue register\n\nCompleted paperlessstudio.co designs, organised by category. Generated from \`src/data/designs.json\` — run \`node scripts/catalogue.mjs register\` after adding designs.\n\nOriginal files are kept unaltered in Google Drive (folder *My Design*); the website shows resized copies. Each source file is fingerprinted (SHA-256 + Drive file ID) so the same design is never catalogued twice.\n${rows.join('\n')}\n\n_Total: ${p.length} designs._\n`;
  fs.writeFileSync(path.join(root, 'docs/CATALOGUE.md'), md);
  console.log(`wrote docs/CATALOGUE.md (${p.length} designs)`);
} else {
  console.log('usage: node scripts/catalogue.mjs scan [folderId] | next | register');
}

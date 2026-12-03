// Writes the website's product data file (../src/data/designs.json) from the design definitions.
// Hand-added designs already in designs.json (not generated here) are preserved.
import fs from 'node:fs';
import path from 'node:path';
import { STUDIO_ROOT } from './lib/page.mjs';
import { allDesigns, retired } from './designs/index.mjs';

const REPO = path.resolve(STUDIO_ROOT, '..');
const FILE = path.join(REPO, 'src/data/designs.json');
const existing = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : [];
const generatedCodes = new Set(allDesigns.map((d) => d.code));

// A small curated set to feature on the homepage.
const FEATURED = ['BDY-003', 'BAB-001', 'FST-001', 'BRD-001', 'GRD-001', 'CRP-003', 'SPC-002', 'FST-002'];

const swatches = (c) => {
  const vals = [c.paper, c.panel || c.inner || c.p2, c.acc || c.gold || c.g1 || c.accent || c.line || c.frame, c.ink].filter((v) => typeof v === 'string' && v.startsWith('#'));
  return [...new Set(vals)].slice(0, 4);
};

const toneLabel = {
  blush: 'Blush & Rose', rose: 'Blush & Rose', champagne: 'Ivory & Champagne', ivory: 'Ivory & Champagne', sage: 'Sage & Green', green: 'Emerald & Forest',
  mocha: 'Mocha & Earth', maroon: 'Burgundy & Plum', navy: 'Navy & Midnight', mono: 'Black & Monochrome', pastel: 'Soft Pastel', blue: 'Powder Blue', lilac: 'Lilac & Lavender',
};

const generated = allDesigns.map((d, i) => {
  const base = `assets/${d.collection}/${d.code}`;
  return {
    code: d.code,
    kind: 'sample',
    slug: d.slug,
    name: d.name,
    collection: d.collection,
    occasion: d.concept,
    description: d.description,
    styles: d.styles,
    palette: toneLabel[d.tone] || d.tone,
    language: d.lang,
    formats: ['static', 'video'],
    featured: FEATURED.includes(d.code),
    added: '2026-12-02',
    order: i,
    colourways: d.colourways.map((cw, k) => ({
      name: cw.name,
      palette: toneLabel[cw.tone] || cw.tone,
      swatches: swatches(cw.c),
      image: k === 0 ? `${base}/invitation.webp` : `${base}/colourway-${k + 1}.webp`,
      thumb: k === 0 ? `${base}/invitation-sm.webp` : `${base}/colourway-${k + 1}-sm.webp`,
    })),
    mockups: ['01', '02', '03'].map((n, k) => ({
      image: `${base}/mockup-${n}.webp`,
      thumb: `${base}/mockup-${n}-sm.webp`,
      alt: [`${d.name} invitation flat lay with envelope`, `${d.name} invitation standing on a table`, `Close-up of the ${d.name} typography`][k],
    })),
    video: { src: `${base}/preview.mp4`, poster: `${base}/poster.webp`, style: d.video.style },
  };
});

// Keep hand-added and portfolio designs; drop generated samples that are no longer generated (retired).
const manual = existing.filter((x) => !generatedCodes.has(x.code) && x.kind !== 'sample' && !retired.includes(x.code));
fs.mkdirSync(path.dirname(FILE), { recursive: true });
fs.writeFileSync(FILE, JSON.stringify([...generated, ...manual], null, 2) + '\n');
console.log(`wrote ${generated.length} generated + ${manual.length} hand-added designs to src/data/designs.json`);

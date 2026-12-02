// Builds a standalone HTML page for Chromium to render.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defs } from './orn.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FS = path.join(ROOT, 'node_modules/@fontsource');

const slug = (fam) => fam.toLowerCase().replace(/ /g, '-');

export function fontLinks(families) {
  const out = [];
  for (const fam of new Set(families)) {
    const dir = path.join(FS, slug(fam));
    if (!fs.existsSync(dir)) throw new Error(`Font not installed: ${fam}`);
    for (const file of fs.readdirSync(dir)) {
      if (/^\d{3}(-italic)?\.css$/.test(file)) out.push(`<link rel="stylesheet" href="file://${path.join(dir, file)}">`);
    }
  }
  return out.join('\n');
}

export function page({ fonts = [], css = '', body = '', w = 1000, h = 1400, bg = 'transparent' }) {
  return `<!doctype html><html><head><meta charset="utf-8">${fontLinks(fonts)}
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${w}px;height:${h}px;background:${bg};overflow:hidden}
body{-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision;font-kerning:normal}
svg{display:block;overflow:visible}
.abs{position:absolute}
.fill{position:absolute;inset:0}
.center{text-align:center}
.caps{text-transform:uppercase}
.sample{position:absolute;left:0;right:0;bottom:22px;text-align:center;font:500 11px/1 'Jost',sans-serif;letter-spacing:.42em;text-transform:uppercase;opacity:.55}
${css}
</style></head><body><svg width="0" height="0" style="position:absolute"><defs>${defs()}</defs></svg>${body}</body></html>`;
}

export const STUDIO_ROOT = ROOT;

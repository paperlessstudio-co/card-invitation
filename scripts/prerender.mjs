// Pre-renders every route to static HTML (SEO + instant first paint), writes sitemap.xml and 404.html.
// Runs after `vite build`. Works on any build machine (no browser needed).
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { loadEnv } from 'vite';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const base = process.env.BASE_PATH || '/';
const SSR_OUT = path.join(root, 'node_modules/.ssr');

execSync(`npx vite build --ssr src/entry-server.tsx --outDir ${SSR_OUT} --logLevel warn`, { cwd: root, stdio: 'inherit', env: { ...process.env } });
const { render, routes } = await import(pathToFileURL(path.join(SSR_OUT, 'entry-server.js')).href);

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
fs.writeFileSync(path.join(dist, '404.html'), template); // SPA fallback for static hosts (e.g. GitHub Pages)
const cfg = fs.readFileSync(path.join(root, 'src/config/site.ts'), 'utf8');
// Same address the app build uses: VITE_SITE_URL from the environment, else from .env.production, else site.ts.
const envUrl = loadEnv('production', root, 'VITE_').VITE_SITE_URL;
const siteUrl = (envUrl || (cfg.match(/url:\s*'([^']+)'/) || [])[1] || '').replace(/\/$/, '');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const listed = [];
for (const url of routes) {
  const { html, head } = render(url, base.replace(/\/$/, '') || '/');
  if (!head.noindex) listed.push(url);
  const img = `${siteUrl}/${head.image.replace(/^\//, '')}`;
  let page = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(head.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(head.description)}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${esc(head.title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${esc(head.description)}" />`)
    .replace(/<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${esc(img)}" />\n    <meta property="og:url" content="${esc(siteUrl + url)}" />\n    <link rel="canonical" href="${esc(siteUrl + (url === '/' ? '' : url))}" />`)
    .replace('<div id="root"></div>', `<div id="root">${html}</div>`);
  // Private pages (admin, order confirmation) are kept out of search engines and the sitemap.
  if (head.noindex) page = page.replace('</head>', '    <meta name="robots" content="noindex, nofollow" />\n  </head>');
  // Write both /page/index.html and /page.html so every host maps the clean URL to the right file.
  const outs = url === '/' ? [path.join(dist, 'index.html')] : [path.join(dist, url, 'index.html'), path.join(dist, `${url}.html`)];
  for (const out of outs) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, page); }
}
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map((r) => `  <url><loc>${siteUrl}${r === '/' ? '/' : r}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.appendFileSync(path.join(dist, 'robots.txt'), `Sitemap: ${siteUrl}/sitemap.xml\n`);
fs.rmSync(SSR_OUT, { recursive: true, force: true });
console.log(`pre-rendered ${routes.length} pages`);

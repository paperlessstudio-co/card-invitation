import { StrictMode, useEffect, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './styles/index.css';
import App from './App';
import { applyCatalogue, type CatalogueData } from './data/catalogue';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';
const root = document.getElementById('root')!;

// The live catalogue (designs, categories, prices, promotions from the Studio Manager database) is put into the
// page by the server. Use it before the first render, so prices and promotions are right from the first paint.
let live = false;
try {
  const el = document.getElementById('ps-catalogue');
  if (el?.textContent) { applyCatalogue(JSON.parse(el.textContent) as CatalogueData); live = true; }
} catch (e) { console.error('Could not read the live catalogue; showing the built-in one.', e); }

// No right-click "Save image / Save video" on watermarked design pictures (they carry the PREVIEW watermark on screen
// only; the files themselves are the clean web copies).
document.addEventListener('contextmenu', (e) => {
  const t = e.target as Element | null;
  try { if (t && (t.tagName === 'IMG' || t.tagName === 'VIDEO') && t.closest(':has(> [data-watermark])')) e.preventDefault(); } catch { /* old browser */ }
});

/** "Preview on website" from the admin: load drafts too (needs the admin sign-in), then draw the site again. */
function Root() {
  const [key, setKey] = useState(0);
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('preview')) return;
    fetch('/api/admin/catalogue/preview', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: CatalogueData) => { applyCatalogue({ ...data, preview: true }); setKey((k) => k + 1); })
      .catch(() => { /* not signed in: the normal website is shown */ });
  }, []);
  return (
    <StrictMode>
      <BrowserRouter basename={basename}>
        <App key={key} />
      </BrowserRouter>
    </StrictMode>
  );
}

// Pages are pre-rendered at build time. With the live catalogue they are drawn fresh (it may differ from the
// build); without it (e.g. a static copy of the site) the pre-rendered page is hydrated as before.
if (root.hasChildNodes() && !live) hydrateRoot(root, <Root />);
else createRoot(root).render(<Root />);

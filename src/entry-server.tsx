import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App';
import { ssrHead } from './lib/seo';
import { designs, designPath, designsInSub, subPath, subsOf } from './data/catalogue';
import { collections } from './data/collections';

/** All routes to pre-render. */
export const routes = ['/', '/collections', '/about', '/how-to-order', '/custom-design', '/contact', '/terms',
  '/order', '/order/track', '/order/success', '/admin',
  ...collections.map((c) => `/collections/${c.slug}`),
  ...collections.flatMap((c) => subsOf(c.slug).filter((s) => designsInSub(c.slug, s.slug).length).map((s) => subPath(c.slug, s.slug))),
  ...designs.map(designPath)];

export function render(url: string, basename: string) {
  const html = renderToString(
    <StrictMode>
      <StaticRouter location={basename === '/' ? url : basename + (url === '/' ? '' : url)} basename={basename === '/' ? undefined : basename}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );
  return { html, head: { ...ssrHead } };
}

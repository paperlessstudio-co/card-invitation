import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './styles/index.css';
import App from './App';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';
const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// Pages are pre-rendered to static HTML at build time; hydrate them when present.
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);

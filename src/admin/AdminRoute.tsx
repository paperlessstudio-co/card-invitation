// /admin — the studio's private dashboard. Its code loads only on this page (not part of the public site's
// bundle); every order, file and action behind it needs the admin login on the server.
import { useEffect, useState, type ComponentType } from 'react';
import { useSeo } from '../lib/seo';

export default function AdminRoute() {
  useSeo({ title: 'Studio admin', description: 'Private order dashboard.', path: '/admin', noindex: true });
  const [Page, setPage] = useState<ComponentType | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { import('./AdminPage').then((m) => setPage(() => m.default)).catch(() => setFailed(true)); }, []);
  if (Page) return <Page />;
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-4 text-ink-soft">
      {failed ? <p>Couldn’t load the dashboard. Please check your connection and reload.</p> : <p>Loading…</p>}
    </main>
  );
}

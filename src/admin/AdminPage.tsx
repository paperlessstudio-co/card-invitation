// Paperless Studio — Studio Manager (/admin). One place to run the website and the business: catalogue, prices,
// promotions, orders, payments, customers and daily work. Everything shown comes from /api/admin/*, which needs the
// signed-in session; the server checks every change again.
import { lazy, Suspense, useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { cx } from '../lib/util';
import { ApiError, get, post } from '../order/api';
import { RefreshTick, SignedOut, ToastHost, useApi } from './kit';
import { registerNotifications } from './Push';
import { markStudioDevice } from '../lib/stats';

const Overview = lazy(() => import('./Overview'));
const Orders = lazy(() => import('./Orders'));
const Catalogue = lazy(() => import('./Catalogue'));
const Pricing = lazy(() => import('./Pricing'));
const Promotions = lazy(() => import('./Promotions'));
const Customers = lazy(() => import('./Customers'));
const Payments = lazy(() => import('./Payments'));
const Requests = lazy(() => import('./Requests'));
const Calendar = lazy(() => import('./Calendar'));
const Finance = lazy(() => import('./Finance'));
const Activity = lazy(() => import('./Activity'));
const Messages = lazy(() => import('./Messages'));
const Checklist = lazy(() => import('./Checklist'));
const Reviews = lazy(() => import('./Reviews'));
const Stats = lazy(() => import('./Stats'));
const Studio = lazy(() => import('./Studio'));
const Delivery = lazy(() => import('./Delivery'));
const Products = lazy(() => import('./Products'));
const Packages = lazy(() => import('./Packages'));
const Library = lazy(() => import('./Library'));

type View = 'overview' | 'checklist' | 'orders' | 'studio' | 'delivery' | 'payments' | 'requests' | 'customers' | 'calendar' | 'catalogue' | 'pricing' | 'promotions' | 'finance' | 'activity' | 'messages' | 'reviews' | 'stats' | 'products' | 'library' | 'packages';
// The Studio Manager's sections (owner, 2026-12-19): overview, orders, production (AI Studio for standard catalogue
// orders, Custom Orders made by hand, delivery), payments, designs and settings. View ids never change (old links work).
const NAV: { group: string; items: [View, string, string][] }[] = [
  { group: '', items: [['overview', 'Dashboard Overview', '⌂'], ['checklist', 'My Checklist', '☑']] },
  { group: 'Orders', items: [['orders', 'Order Management', '▤'], ['customers', 'Customers', '☺'], ['calendar', 'Calendar', '▦']] },
  { group: 'Production', items: [['studio', 'AI Studio', '✧'], ['requests', 'Custom Orders', '✎'], ['delivery', 'Delivery Management', '⇪']] },
  { group: 'Payments', items: [['payments', 'Payment Management', '◈'], ['finance', 'Finance', '∑']] },
  { group: 'Design Management', items: [['products', 'Products & Divisions', '◇'], ['packages', 'All-in-One Packages', '▦'], ['library', 'Design Library', '▣'], ['catalogue', 'Catalogue & Designs', '❀'], ['pricing', 'Prices', '¤'], ['promotions', 'Promotions & Discounts', '✦'], ['reviews', 'Reviews', '★']] },
  { group: 'Settings', items: [['messages', 'Message Templates', '✉'], ['activity', 'Notifications & Activity', '◉'], ['stats', 'Website Stats', '↗']] },
];
const MOBILE: [View, string, string][] = [['overview', 'Home', '⌂'], ['orders', 'Orders', '▤'], ['payments', 'Payments', '◈'], ['studio', 'Studio', '✧']];

export default function AdminPage() {
  const [state, setState] = useState<'checking' | 'out' | 'in'>('checking');
  useEffect(() => { get('/api/admin/session').then(() => setState('in')).catch(() => setState('out')); }, []);
  // This phone/computer is the studio's: leave it out of Website Stats.
  useEffect(() => { if (state === 'in') markStudioDevice(); }, [state]);
  const signOut = useCallback(() => setState('out'), []);
  return (
    <ToastHost>
      <SignedOut.Provider value={signOut}>
        <div className="min-h-dvh bg-[#f8f4ee] text-ink">
          {state === 'checking' && <p className="px-4 py-16 text-center text-ink-soft">Loading…</p>}
          {state === 'out' && <Login onIn={() => setState('in')} />}
          {state === 'in' && <Shell onOut={signOut} />}
        </div>
      </SignedOut.Provider>
    </ToastHost>
  );
}

function Brand({ className }: { className?: string }) {
  return (
    <span className={cx('block leading-none', className)}>
      <span className="block font-serif text-[1.45rem]">Paperless Studio</span>
      <span className="mt-1 block text-[0.66rem] uppercase tracking-[0.24em] text-ink-soft">Studio Manager</span>
    </span>
  );
}

function Login({ onIn }: { onIn: () => void }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await post('/api/admin/login', { password: pw }); setPw(''); onIn(); }
    catch (x) { setErr((x as ApiError).message); } finally { setBusy(false); }
  };
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <form onSubmit={submit} className="sm-card w-full max-w-[400px] p-6 sm:p-8">
        <Brand />
        <h1 className="mt-8 font-serif text-[2.2rem] leading-none">Sign in</h1>
        <p className="mt-2 text-[0.92rem] text-ink-soft">Welcome back. Your studio is waiting ✿</p>
        <label htmlFor="pw" className="sm-label mt-6">Password</label>
        <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required className="sm-input" />
        {err && <p role="alert" className="mt-3 rounded-xl bg-[#f5e0d7] px-3 py-2 text-[0.9rem] text-[#8a3a1e]">{err}</p>}
        <button type="submit" disabled={busy || !pw} className="sm-btn sm-btn-primary mt-6 w-full">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}

interface Counts { counts: Record<string, number>; notifications: { tone: string }[] }

function Shell({ onOut }: { onOut: () => void }) {
  const [params, setParams] = useSearchParams();
  // Old links (/admin?order=PS-…) still open the order.
  const view = ((params.get('view') as View) || (params.get('order') ? 'orders' : 'overview'));
  const [menu, setMenu] = useState(false);
  const { data: badge, reload } = useApi<Counts>('/api/admin/overview');
  useEffect(() => { const t = setInterval(reload, 120_000); return () => clearInterval(t); }, [reload]);
  // Refresh: every page loads its data again (new orders, receipts…). Also done when the app comes back on screen.
  useEffect(() => { registerNotifications(); }, []);
  const [tick, setTick] = useState(0);
  const [spin, setSpin] = useState(false);
  const refresh = useCallback(() => { setTick((t) => t + 1); reload(); setSpin(true); setTimeout(() => setSpin(false), 700); }, [reload]);
  useEffect(() => {
    let hidden = 0;
    const onVis = () => { if (document.hidden) hidden = Date.now(); else if (hidden && Date.now() - hidden > 30_000) refresh(); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [refresh]);
  const refreshBtn = (extra?: string) => (
    <button type="button" onClick={refresh} className={cx('sm-btn sm-btn-line sm-btn-sm gap-1.5', extra)} aria-label="Refresh: check for new orders" data-testid="refresh">
      <span aria-hidden className={cx('inline-block', spin && 'animate-spin')}>↻</span>{spin ? 'Refreshing' : 'Refresh'}
    </button>
  );
  useEffect(() => { reload(); window.scrollTo(0, 0); }, [view, reload]);
  const go = useCallback((v: View, extra: Record<string, string> = {}) => { setParams({ view: v, ...extra }); setMenu(false); }, [setParams]);
  const counts: Partial<Record<View, number>> = badge ? {
    checklist: badge.counts.checklist, orders: badge.counts.newOrders, payments: badge.counts.pendingVerification, requests: badge.counts.customRequests,
    activity: badge.notifications.filter((n) => n.tone !== 'info').length, reviews: badge.counts.reviews,
    studio: badge.counts.studio, delivery: badge.counts.delivery,
  } : {};

  const signOut = async (everywhere: boolean) => {
    if (everywhere && !window.confirm('Sign out on every phone and computer?')) return;
    try { await post(everywhere ? '/api/admin/logout-everywhere' : '/api/admin/logout', {}); } catch { /* signed out anyway */ }
    onOut();
  };

  const nav = (
    <nav aria-label="Studio Manager" className="grid gap-5">
      {NAV.map((g) => (
        <div key={g.group || 'home'}>
          {g.group && <p className="mb-1.5 px-3 text-[0.66rem] uppercase tracking-[0.22em] text-taupe">{g.group}</p>}
          <ul className="grid gap-0.5">
            {g.items.map(([v, label, icon]) => (
              <li key={v}>
                <button type="button" onClick={() => go(v)} aria-current={view === v ? 'page' : undefined}
                  className={cx('flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[0.94rem] transition-colors', view === v ? 'bg-white text-ink shadow-[0_1px_3px_rgba(51,37,29,.1)]' : 'text-ink-soft hover:bg-white/60 hover:text-ink')}>
                  <span aria-hidden className="w-4 text-center text-mocha">{icon}</span>
                  <span className="flex-1">{label}</span>
                  {!!counts[v] && <span className="sm-pill sm-tone-dark">{counts[v]}</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="grid gap-1 border-t border-line pt-4">
        <a href="/" target="_blank" rel="noopener" className="flex min-h-10 items-center gap-3 rounded-xl px-3 text-[0.88rem] text-ink-soft hover:text-ink"><span aria-hidden className="w-4 text-center">↗</span>View website</a>
        <a href="/api/admin/export.csv" className="flex min-h-10 items-center gap-3 rounded-xl px-3 text-[0.88rem] text-ink-soft hover:text-ink"><span aria-hidden className="w-4 text-center">⇩</span>Export orders (CSV)</a>
        <button type="button" onClick={() => signOut(false)} className="flex min-h-10 items-center gap-3 rounded-xl px-3 text-left text-[0.88rem] text-ink-soft hover:text-ink"><span aria-hidden className="w-4 text-center">⎋</span>Sign out</button>
        <button type="button" onClick={() => signOut(true)} className="flex min-h-10 items-center gap-3 rounded-xl px-3 text-left text-[0.88rem] text-ink-soft hover:text-ink"><span aria-hidden className="w-4 text-center">⊘</span>Sign out everywhere</button>
      </div>
    </nav>
  );

  const pages: Record<View, ReactNode> = {
    overview: <Overview go={go} />, checklist: <Checklist go={go} />, orders: <Orders />, studio: <Studio />, delivery: <Delivery />, catalogue: <Catalogue />, pricing: <Pricing />, promotions: <Promotions />,
    customers: <Customers />, payments: <Payments />, requests: <Requests />, calendar: <Calendar />, finance: <Finance />, activity: <Activity />, messages: <Messages />, reviews: <Reviews go={go} />, stats: <Stats />,
    products: <Products />, packages: <Packages />, library: <Library />,
  };

  return (
    <div className="lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh overflow-y-auto border-r border-line bg-[#f3ede4] px-3 py-6 lg:block">
        <Link to="/admin" className="mb-4 block px-3"><Brand /></Link>
        <div className="mb-6 px-3">{refreshBtn('w-full')}</div>
        {nav}
      </aside>

      {/* Phone / tablet top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-[#f8f4ee]/95 px-4 py-2.5 backdrop-blur lg:hidden">
        <button type="button" onClick={() => go('overview')} className="text-left"><Brand className="[&>span:first-child]:text-[1.2rem]" /></button>
        <span className="flex items-center gap-2">
          {refreshBtn()}
          <button type="button" onClick={() => setMenu(true)} className="sm-btn sm-btn-line sm-btn-sm" aria-expanded={menu}>Menu</button>
        </span>
      </header>
      {menu && (
        <div className="fixed inset-0 z-[70] bg-ink/30 lg:hidden" onClick={(e) => { if (e.target === e.currentTarget) setMenu(false); }}>
          <div className="ml-auto h-full w-[86%] max-w-[340px] overflow-y-auto bg-[#f3ede4] px-3 py-5 shadow-2xl">
            <div className="mb-5 flex items-center justify-between px-3"><Brand /><button type="button" onClick={() => setMenu(false)} className="sm-btn sm-btn-soft sm-btn-sm">Close</button></div>
            {nav}
          </div>
        </div>
      )}

      <main className="min-w-0 px-4 pb-28 pt-5 sm:px-6 lg:px-10 lg:pb-16 lg:pt-8">
        <div className="mx-auto max-w-[1180px]">
          <RefreshTick.Provider value={tick}>
            <Suspense fallback={<p className="py-10 text-center text-ink-soft">Loading…</p>}>{pages[view] ?? pages.overview}</Suspense>
          </RefreshTick.Provider>
        </div>
      </main>

      {/* Phone bottom bar: the things done most often, one thumb away */}
      <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {MOBILE.map(([v, label, icon]) => (
          <button key={v} type="button" onClick={() => go(v)} aria-current={view === v ? 'page' : undefined} className={cx('relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.7rem]', view === v ? 'text-ink' : 'text-ink-soft')}>
            <span aria-hidden className="text-[1.05rem] text-mocha">{icon}</span>{label}
            {!!counts[v] && <span className="absolute right-[22%] top-1.5 size-2 rounded-full bg-[#b0532f]" aria-label={`${counts[v]} new`} />}
          </button>
        ))}
        <button type="button" onClick={() => setMenu(true)} className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.7rem] text-ink-soft"><span aria-hidden className="text-[1.05rem] text-mocha">☰</span>More</button>
      </nav>
    </div>
  );
}

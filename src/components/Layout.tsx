import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { site } from '../config/site';
import { collections } from '../data/collections';
import { bannerPromotions, previewMode, promoUntil } from '../data/catalogue';
import { cx } from '../lib/util';
import { OrderProvider } from './Order';
import { DesignModalHost } from './DesignModal';
import { countPage } from '../lib/stats';
import { Icon, Wordmark } from './ui';
import { divisionPath, shopBundles, shopDivisions, shopOn } from '../data/shop';

const baseNav = [
  { to: '/', label: 'Home', end: true },
  { to: '/collections', label: 'Collections' },
  { to: '/about', label: 'About' },
  { to: '/how-to-order', label: 'How to Order' },
  { to: '/contact', label: 'Contact' },
];
/** The full menu; "Products" only once the studio has switched the new products on. */
const navItems = () => (shopOn() ? [...baseNav.slice(0, 2), { to: '/products', label: 'Products' }, ...baseNav.slice(2)] : baseNav);

const MenuIcon = () => <svg width="22" height="12" viewBox="0 0 22 12" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden><path d="M0 1h22M0 11h14" /></svg>;
const SearchIcon = () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden><circle cx="7.5" cy="7.5" r="6.5" /><path d="m12.5 12.5 4.5 4.5" /></svg>;

/** Searches the existing catalogue (/collections?q=…). */
function SearchPanel({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);
  return (
    <div className="border-t border-lux-champagne bg-lux-ivory fade-in" data-testid="site-search">
      <form role="search" className="mx-auto flex max-w-2xl items-center gap-3 px-5 py-5 sm:py-7"
        onSubmit={(e) => { e.preventDefault(); const t = q.trim(); navigate(t ? `/collections?q=${encodeURIComponent(t)}` : '/collections'); onClose(); }}>
        <label htmlFor="site-q" className="sr-only">Search designs</label>
        <input id="site-q" ref={input} type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}
          placeholder="Search designs, e.g. floral or W01" className="min-h-12 w-full border-0 border-b border-lux-nude bg-transparent px-1 font-display text-[1.5rem] text-espresso placeholder:text-lux-taupe focus:border-espresso focus:outline-none sm:text-[1.9rem]" />
        <button type="submit" className="lux-nav min-h-12 shrink-0 px-2">Search</button>
      </form>
    </div>
  );
}

function Header() {
  const nav = navItems();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(false);
  const loc = useLocation();
  const closeBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => { setOpen(false); setSearch(false); }, [loc.pathname, loc.search]);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);
  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);
  const top = [{ to: '/collections', label: 'Collections' }, ...(shopOn() ? [{ to: '/products', label: 'Products' }] : []), { to: '/about', label: 'About' }];

  return (
    <header className={cx('sticky top-0 z-40 bg-lux-ivory transition-shadow duration-500', scrolled ? 'shadow-[0_1px_0_var(--color-lux-champagne)]' : 'border-b border-lux-champagne')}>
      {/* A fine champagne ribbon edge along the top. */}
      <div aria-hidden className={cx('bg-lux-champagne transition-all duration-500', scrolled ? 'h-0' : 'h-[3px]')} />
      <div className={cx('mx-auto grid max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-2 transition-all duration-500 sm:px-6 lg:px-16', scrolled ? 'h-16' : 'h-[4.5rem] lg:h-[6.5rem]')}>
        <div className="flex items-center gap-7 xl:gap-9">
          <button className="lux-nav flex min-h-12 min-w-12 items-center justify-center gap-3 lg:justify-start" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="site-menu" aria-label="Open menu">
            <MenuIcon /><span className="hidden lg:inline" aria-hidden>Menu</span>
          </button>
          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-7 whitespace-nowrap xl:gap-9">
              {top.map((n) => <li key={n.to} className={cx(n.to === '/about' && top.length > 2 && 'hidden xl:block')}><NavLink to={n.to} className="link-u lux-nav py-1">{n.label}</NavLink></li>)}
            </ul>
          </nav>
        </div>
        <Link to="/" aria-label={`${site.name} — home`} className="justify-self-center">
          <Wordmark className={cx('transition-all duration-500', scrolled ? '!h-[44px] lg:!h-[52px]' : '!h-[52px] lg:!h-[78px]')} />
        </Link>
        <div className="flex items-center justify-end gap-6 xl:gap-8">
          <Link to="/order/track" className="lux-nav hidden border-b border-transparent pb-1 hover:border-lux-taupe lg:inline">Track order</Link>
          <Link to="/order" className="lux-nav hidden border-b border-lux-taupe pb-1 hover:border-espresso sm:inline">Order</Link>
          <button className="flex min-h-12 min-w-12 items-center justify-center text-espresso" onClick={() => setSearch(!search)} aria-expanded={search} aria-label={search ? 'Close search' : 'Search designs'}>
            {search ? <Icon.close /> : <SearchIcon />}
          </button>
        </div>
      </div>
      {search && <SearchPanel onClose={() => setSearch(false)} />}

      {/* The menu: full screen on phones, a side panel on larger screens. */}
      <div className={cx('fixed inset-0 z-50 transition-all duration-500', open ? 'visible opacity-100' : 'pointer-events-none invisible opacity-0')} aria-hidden={!open}>
        <button className="absolute inset-0 hidden cursor-default bg-espresso/25 md:block" tabIndex={-1} aria-hidden onClick={() => setOpen(false)} />
        <div id="site-menu" role={open ? 'dialog' : undefined} aria-modal={open || undefined} aria-label="Menu"
          className={cx('absolute inset-y-0 left-0 w-full overflow-y-auto bg-lux-ivory font-body text-espresso transition-transform duration-500 md:w-[26rem] md:shadow-[0_0_60px_-20px_rgba(81,66,56,.45)]', open ? 'translate-x-0' : '-translate-x-6 md:-translate-x-full')}>
          <div className="flex h-[4.5rem] items-center justify-between border-b border-lux-champagne px-2 sm:px-6">
            <button ref={closeBtn} className="lux-nav flex min-h-12 min-w-12 items-center justify-center gap-3" onClick={() => setOpen(false)} aria-label="Close menu"><Icon.close /></button>
            <Wordmark className="!h-[44px]" />
            <span className="w-12" aria-hidden />
          </div>
          <nav aria-label="Menu" className="px-7 py-8 sm:px-9">
            <ul className="space-y-0.5">
              {nav.map((n, i) => (
                <li key={n.to} style={{ transitionDelay: `${i * 45}ms` }} className={cx('transition-all duration-500', open ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0')}>
                  <NavLink to={n.to} end={n.end} className="block py-2.5 font-display text-[2.1rem] font-light leading-tight aria-[current=page]:italic">{n.label}</NavLink>
                </li>
              ))}
            </ul>
            <div className="my-8 h-px bg-lux-champagne" />
            <p className="lux-label mb-4">Collections</p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-[0.92rem] font-light">
              {collections.map((c) => <li key={c.slug}><Link to={`/collections/${c.slug}`} className="tap-area text-lux-soft hover:text-espresso">{c.name}</Link></li>)}
            </ul>
            {shopOn() && shopDivisions().length > 0 && (
              <>
                <p className="lux-label mb-4 mt-8">Products</p>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-[0.92rem] font-light">
                  {shopDivisions().map((d) => <li key={d.slug}><Link to={divisionPath(d)} className="tap-area text-lux-soft hover:text-espresso">{d.name}</Link></li>)}
                  {shopBundles().length > 0 && <li><Link to="/packages" className="tap-area text-lux-soft hover:text-espresso">All-in-One Packages</Link></li>}
                </ul>
              </>
            )}
            <Link to="/order" className="lux-btn lux-btn-solid mt-10 w-full">Order now</Link>
            <Link to="/order/track" className="lux-btn lux-btn-line mt-3 w-full">Track my order</Link>
            <a href={site.ordering.url} target="_blank" rel="noopener" className="mt-5 flex min-h-12 items-center justify-center gap-2.5 text-[0.86rem] font-light text-lux-soft hover:text-espresso"><Icon.threads />Message us on {site.ordering.channelName}</a>
          </nav>
        </div>
      </div>
    </header>
  );
}

function Footer({ flush }: { flush: boolean }) {
  const { contact, social } = site;
  const linkCls = 'tap-area link-u text-lux-ivory/90 hover:text-lux-ivory';
  return (
    <footer className={cx('bg-espresso font-body font-light text-lux-ivory', !flush && 'mt-28')}>
      <div className="mx-auto max-w-[74rem] px-7 pb-10 pt-16 sm:px-10 sm:pt-24">
        <div className="grid gap-12 md:grid-cols-[1.5fr_1fr_1fr_1.3fr] md:gap-12">
          <div>
            <Wordmark light className="!h-[86px] -ml-1" />
            <p className="mt-6 max-w-[20rem] text-[0.9rem] leading-[1.85] text-lux-champagne">Thoughtfully designed digital invitations for life’s most meaningful celebrations, made in {site.location}.</p>
          </div>
          <div className="grid grid-cols-2 gap-8 md:contents">
            <div>
              <p className="mb-5 text-[0.625rem] font-medium uppercase tracking-[0.36em] text-lux-nude">Explore</p>
              <ul className="space-y-3 text-[0.9rem]">
                <li><Link to="/collections" className={linkCls}>Catalogue</Link></li>
                {shopOn() && <li><Link to="/products" className={linkCls}>Products</Link></li>}
                {shopOn() && shopBundles().length > 0 && <li><Link to="/packages" className={linkCls}>Packages</Link></li>}
                <li><Link to="/order" className={linkCls}>Order Now</Link></li>
                <li><Link to="/order/track" className={linkCls}>Track Order</Link></li>
              </ul>
            </div>
            <div>
              <p className="mb-5 text-[0.625rem] font-medium uppercase tracking-[0.36em] text-lux-nude">Studio</p>
              <ul className="space-y-3 text-[0.9rem]">
                <li><Link to="/about" className={linkCls}>About Us</Link></li>
                <li><Link to="/contact" className={linkCls}>Contact Us</Link></li>
                <li><Link to="/how-to-order" className={linkCls}>How to Order</Link></li>
                <li><Link to="/custom-design" className={linkCls}>Custom Design</Link></li>
                <li><Link to="/terms" className={linkCls}>Terms &amp; Conditions</Link></li>
              </ul>
            </div>
          </div>
          <div>
            <p className="mb-5 text-[0.625rem] font-medium uppercase tracking-[0.36em] text-lux-nude">Follow</p>
            <div className="flex flex-col gap-3 text-[0.9rem]">
              {social.threads && <a href={social.threads} target="_blank" rel="noopener" className="group inline-flex items-center gap-3"><span className="grid size-11 place-items-center border border-lux-taupe transition group-hover:bg-lux-ivory group-hover:text-espresso"><Icon.threads /></span><span className="break-words">{site.ordering.handle}</span></a>}
              {social.instagram && <a href={social.instagram} target="_blank" rel="noopener" className="group inline-flex items-center gap-3"><span className="grid size-11 place-items-center border border-lux-taupe transition group-hover:bg-lux-ivory group-hover:text-espresso"><Icon.instagram /></span>Instagram</a>}
              {contact.email && <a href={`mailto:${contact.email}`} className="link-u mt-1 break-all">{contact.email}</a>}
            </div>
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-2 border-t border-[#6b5a4e] pt-7 text-[0.75rem] text-lux-nude sm:mt-20 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name}. All designs are original works of the studio.</p>
          <p>Names, dates and venues shown on the designs are samples — yours will be personalised.</p>
        </div>
      </div>
    </footer>
  );
}

export default function Layout() {
  const loc = useLocation();
  useEffect(() => { if (!loc.hash) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); }, [loc.pathname, loc.hash]);
  // Website Stats in the Studio Manager (anonymous counters; not in the admin preview).
  const designParam = new URLSearchParams(loc.search).get('design');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (!previewMode) countPage(loc.pathname, loc.search); }, [loc.pathname]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (!previewMode && designParam) countPage(loc.pathname, loc.search, false); }, [designParam]);
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">Skip to content</a>
      <OrderProvider>
        {bannerPromotions().map((p) => (
          <p key={p.id} className="bg-ink px-4 py-2 text-center text-[0.7rem] uppercase tracking-[0.18em] text-paper" data-testid="promo-banner">
            <Link to="/collections" className="hover:underline">{p.banner}{promoUntil(p) && <span className="normal-case tracking-normal opacity-80"> · {promoUntil(p)}</span>}</Link>
          </p>
        ))}
        {previewMode && (
          <p className="bg-[#f4e6c8] px-4 py-2 text-center text-[0.78rem] text-ink" role="status">Preview mode: drafts and hidden designs are shown. Customers don’t see this. <a href="/admin?view=catalogue" className="underline">Back to Studio Manager</a></p>
        )}
        <Header />
        <main id="main" key={loc.pathname} className="page-enter"><Outlet /></main>
        <DesignModalHost />
        <Footer flush={loc.pathname === '/'} />
      </OrderProvider>
    </>
  );
}

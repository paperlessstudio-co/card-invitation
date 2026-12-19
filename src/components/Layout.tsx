import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { site } from '../config/site';
import { collections } from '../data/collections';
import { bannerPromotions, previewMode, promoUntil } from '../data/catalogue';
import { cx, helloMessage } from '../lib/util';
import { OrderButton, OrderProvider } from './Order';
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
/** The menu; "Products" only once the studio has switched the new products on. */
const navItems = () => (shopOn() ? [...baseNav.slice(0, 2), { to: '/products', label: 'Products' }, ...baseNav.slice(2)] : baseNav);

function Header() {
  const nav = navItems();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);

  return (
    <header className={cx('sticky top-0 z-40 transition-all duration-500', scrolled ? 'bg-paper/92 backdrop-blur-md shadow-[0_1px_0_var(--color-line)]' : 'bg-paper')}>
      <div className={cx('container-x flex items-center justify-between transition-all duration-500', scrolled ? 'h-16' : 'h-20 lg:h-24')}>
        <Link to="/" aria-label={`${site.name} — home`}><Wordmark className={cx('transition-all duration-500', scrolled ? '!h-[46px] lg:!h-[54px]' : '!h-[58px] lg:!h-[74px]')} /></Link>
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-5 lg:gap-9">
            {nav.map((n) => (
              // With Products in the menu, tablets (768–1023px) drop "Home" from the top bar (the logo goes home).
              <li key={n.to} className={cx(n.to === '/' && nav.length > baseNav.length && 'hidden lg:block')}><NavLink to={n.to} end={n.end} className="link-u whitespace-nowrap text-[0.74rem] uppercase tracking-[0.16em] lg:tracking-[0.22em] py-1">{n.label}</NavLink></li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <OrderButton title="Say hello" message={helloMessage()} className="hidden lg:inline-flex btn btn-outline !py-2.5 !px-4">Enquire</OrderButton>
          <Link to="/order" className="btn btn-solid !min-h-10 !py-2.5 !px-4">Order<span className="hidden lg:inline">&nbsp;now</span></Link>
          <button className="md:hidden -mr-2 p-2" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mnav" aria-label={open ? 'Close menu' : 'Open menu'}>{open ? <Icon.close /> : <Icon.menu />}</button>
        </div>
      </div>
      <div id="mnav" className={cx('md:hidden fixed inset-x-0 top-[inherit] bottom-0 bg-paper transition-all duration-500 overflow-y-auto', open ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none')} style={{ top: scrolled ? 64 : 80 }}>
        <nav aria-label="Mobile" className="container-x py-8">
          <ul className="space-y-1">
            {nav.map((n, i) => (
              <li key={n.to} style={{ transitionDelay: `${i * 50}ms` }} className={cx('transition-all duration-500', open ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2')}>
                <NavLink to={n.to} end={n.end} className="block py-3 font-serif text-4xl">{n.label}</NavLink>
              </li>
            ))}
          </ul>
          <div className="rule my-8" />
          <p className="eyebrow mb-4">Collections</p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {collections.map((c) => <li key={c.slug}><Link to={`/collections/${c.slug}`} className="tap-area text-ink-soft">{c.name}</Link></li>)}
          </ul>
          {shopOn() && shopDivisions().length > 0 && (
            <>
              <p className="eyebrow mb-4 mt-8">Products</p>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {shopDivisions().map((d) => <li key={d.slug}><Link to={divisionPath(d)} className="tap-area text-ink-soft">{d.name}</Link></li>)}
                {shopBundles().length > 0 && <li><Link to="/packages" className="tap-area text-ink-soft">All-in-One Packages</Link></li>}
              </ul>
            </>
          )}
          <Link to="/order" className="btn btn-solid mt-10 w-full">Order now</Link>
          <Link to="/order/track" className="btn btn-outline mt-3 w-full">Track my order</Link>
          <a href={site.ordering.url} target="_blank" rel="noopener" className="btn btn-ghost mt-3 w-full"><Icon.threads />Message us on {site.ordering.channelName}</a>
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  const nav = navItems();
  const { contact, social } = site;
  return (
    <footer className="bg-ink text-paper/85 mt-28">
      <div className="container-x pt-20 pb-10">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Wordmark light className="!h-24" />
            <p className="mt-6 max-w-sm text-paper/70 text-[0.95rem]">{site.tagline} Thoughtfully designed digital invitations, made in {site.location} and sent straight to your phone.</p>
            <div className="mt-7 flex gap-3">
              {social.instagram && <a href={social.instagram} target="_blank" rel="noopener" aria-label="Instagram" className="grid size-10 place-items-center border border-paper/25 hover:bg-paper hover:text-ink transition"><Icon.instagram /></a>}
              {social.threads && <a href={social.threads} target="_blank" rel="noopener" aria-label="Threads" className="grid size-10 place-items-center border border-paper/25 hover:bg-paper hover:text-ink transition"><Icon.threads /></a>}
            </div>
          </div>
          <div className="md:col-span-3">
            <p className="eyebrow !text-paper/50 mb-5">Collections</p>
            <ul className="space-y-2 text-[0.92rem]">
              {collections.map((c) => <li key={c.slug}><Link to={`/collections/${c.slug}`} className="tap-area link-u">{c.name}</Link></li>)}
            </ul>
          </div>
          <div className="md:col-span-2">
            <p className="eyebrow !text-paper/50 mb-5">Studio</p>
            <ul className="space-y-2 text-[0.92rem]">
              {nav.map((n) => <li key={n.to}><Link to={n.to} className="tap-area link-u">{n.label}</Link></li>)}
              <li><Link to="/order" className="tap-area link-u">Order Now</Link></li>
              <li><Link to="/order/track" className="tap-area link-u">Track Order</Link></li>
              <li><Link to="/custom-design" className="tap-area link-u">Custom Design</Link></li>
              <li><Link to="/terms" className="tap-area link-u">Terms &amp; Conditions</Link></li>
            </ul>
          </div>
          <div className="md:col-span-2">
            <p className="eyebrow !text-paper/50 mb-5">Contact</p>
            <ul className="space-y-2 text-[0.92rem]">
              <li><a href={site.ordering.url} target="_blank" rel="noopener" className="link-u">{site.ordering.channelName}<br /><span className="text-paper/60 [overflow-wrap:anywhere]">{site.ordering.handle}</span></a></li>
              {contact.email && <li><a href={`mailto:${contact.email}`} className="link-u break-all">{contact.email}</a></li>}
              {social.instagram && <li><a href={social.instagram} target="_blank" rel="noopener" className="link-u">Instagram</a></li>}
            </ul>
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-3 border-t border-paper/15 pt-8 text-[0.75rem] text-paper/50 sm:flex-row sm:justify-between">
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
        <Footer />
      </OrderProvider>
    </>
  );
}

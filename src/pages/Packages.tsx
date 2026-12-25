// All-in-One packages on the website (expansion Phase 4): /packages and /packages/:slug, the packages section of
// /products and the home tile. Only what the studio set up in /admin → All-in-One Packages: no Hidden packages, a
// branded placeholder when there is no real picture, and the saving only when it is exact (Available packages).
import { Link, useParams } from 'react-router-dom';
import { site } from '../config/site';
import { labelText, money } from '../data/catalogue';
import { bundlePrice } from '../data/packages';
import { picksDesign, productStatusText, type Bundle } from '../data/products';
import { INSPIRATION_NOTE, bundleBySlug, bundleExtras, bundleItemNames, bundleMessage, bundleOrderLink, bundlePath, bundleSaving, bundleWorth, designsOf, productBySlug, productPath, shopBundles } from '../data/shop';
import { cardTitle, showcaseAlt, showcaseOf, type ShowcaseTheme } from '../data/showcases';
import { asset, cx } from '../lib/util';
import { useSeo } from '../lib/seo';
import { OrderButton } from '../components/Order';
import { Watermark } from '../components/Media';
import { CustomBand } from '../components/Sections';
import { ItemIcon } from '../components/ItemIcon';
import { Icon, Reveal, SectionHeading } from '../components/ui';
import { Placeholder, ShopCard } from './Shop';
import NotFound from './NotFound';

const kicker = (b: Bundle) => (b.code ? `Package ${b.code}` : 'All-in-One');
const grid = 'grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4';

/** The package's showcase when the studio hasn't uploaded its own picture (see data/showcases.ts). */
const shownShowcase = (b: Bundle) => (b.cover?.image ? null : showcaseOf(b));
const NEUTRAL: ShowcaseTheme = { tint: 'var(--color-ivory)', ink: 'var(--color-mocha)' };

/** The package's picture: the studio's own upload, else its showcase mockup, else the branded placeholder. */
function Cover({ b, big = false }: { b: Bundle; big?: boolean }) {
  const show = shownShowcase(b);
  if (show) {
    return (
      <div className="relative overflow-hidden bg-cream" style={{ aspectRatio: `${show.width} / ${show.height}` }} data-showcase={b.slug}>
        <img src={asset(big ? show.image : show.thumb)} srcSet={`${asset(show.thumb)} 600w, ${asset(show.image)} ${show.width}w`}
          sizes={big ? '(min-width: 1280px) 600px, (min-width: 1024px) 46vw, 100vw' : '(min-width: 1024px) 23vw, (min-width: 640px) 31vw, 48vw'}
          width={show.width} height={show.height} alt={showcaseAlt(b, show, bundleItemNames(b))}
          loading={big ? 'eager' : 'lazy'} fetchPriority={big ? 'high' : undefined} decoding="async" className="absolute inset-0 size-full object-cover" />
        <Watermark size={big ? 'md' : undefined} corner />
      </div>
    );
  }
  return (
    <div className="relative aspect-[1211/1299] overflow-hidden bg-cream">
      {b.cover?.image ? (
        <>
          <img src={asset(big ? b.cover.image : b.cover.thumb || b.cover.image)} alt={b.cover.alt || `${b.name} package`} loading={big ? undefined : 'lazy'} decoding="async"
            className="absolute inset-0 m-auto max-h-[90%] max-w-[90%] object-contain drop-shadow-[0_14px_20px_rgba(40,25,15,.22)]" />
          <Watermark size={big ? 'md' : undefined} />
        </>
      ) : <Placeholder p={b} big={big} kicker={kicker(b)} />}
    </div>
  );
}

/** A small botanical sprig in the package's colours, for the mini cards. */
function Sprig({ ink, gold, className }: { ink: string; gold: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path d="M62 3C49 9 37 21 27 40" fill="none" stroke={ink} strokeWidth="0.8" opacity=".5" />
      <path d="M48 12c-6-1-10 2-11 6 5 1 9-1 11-6Z M38 24c-6 0-9 3-10 7 5 0 9-2 10-7Z" fill={ink} opacity=".3" />
      <path d="M45 17c1-6-1-10-5-12-1 5 1 9 5 12Z M35 29c1-6-1-10-5-12-1 5 1 9 5 12Z" fill={ink} opacity=".2" />
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="54" cy="4.2" rx="2.9" ry="4.4" transform={`rotate(${a} 54 9)`} fill={ink} opacity=".82" />)}
      <circle cx="54" cy="9" r="1.7" fill={gold} />
      {[0, 120, 240].map((a) => <ellipse key={a} cx="25" cy="39.5" rx="1.6" ry="2.6" transform={`rotate(${a} 25 42)`} fill={ink} opacity=".55" />)}
    </svg>
  );
}

/** A package item that the showcase picture lists but doesn't draw, as a mini card in the package's style. */
function MiniCard({ slug, name, kind, theme }: { slug: string; name: string; kind?: string; theme: ShowcaseTheme }) {
  const gold = theme.gold ?? '#b8954f';
  return (
    <figure className="relative flex aspect-[4/5] sm:aspect-[6/5] flex-col items-center justify-center overflow-hidden bg-[#fbf7f2] px-2 text-center shadow-[0_12px_24px_-14px_rgba(60,30,20,.45)]" data-mini-card={slug}>
      <span aria-hidden className="pointer-events-none absolute inset-[6px] border" style={{ borderColor: `${theme.ink}30` }} />
      <Sprig ink={theme.ink} gold={gold} className="absolute right-0 top-0 w-[44%] sm:w-[36%]" />
      <Sprig ink={theme.ink} gold={gold} className="absolute bottom-0 left-0 w-[30%] sm:w-[24%] rotate-180" />
      <span style={{ color: theme.ink }}><ItemIcon slug={slug} kind={kind} className="size-4 sm:size-5" /></span>
      <p aria-hidden className="mt-1.5 font-script text-[1.2rem] leading-[1.05] text-ink sm:text-[1.55rem]">{cardTitle(slug, name)}</p>
      <span aria-hidden className="mt-2 flex items-center gap-1.5"><i className="h-px w-4 sm:w-6" style={{ background: gold }} /><i className="size-1 rotate-45" style={{ background: gold }} /><i className="h-px w-4 sm:w-6" style={{ background: gold }} /></span>
      <figcaption className="sr-only">{name}</figcaption>
    </figure>
  );
}

/** A package in a grid. No price while Coming Soon; "Save RMx" only when it is exact. */
export function BundleCard({ b, delay = 0 }: { b: Bundle; delay?: number }) {
  const price = bundlePrice(b);
  const saving = bundleSaving(b);
  const open = b.status === 'available';
  return (
    <Reveal delay={delay} className="group">
      <Link to={bundlePath(b)} className="block" data-bundle={b.slug}>
        <div className="relative">
          <Cover b={b} />
          {/* On a showcase the tags sit at the bottom, clear of the package title printed at the top of the picture. */}
          <div className={cx('absolute left-3 flex flex-wrap gap-1.5', shownShowcase(b) ? 'bottom-3' : 'top-3')}>
            {!open && <span className="tag" data-testid="bundle-status">{productStatusText[b.status]}</span>}
            {open && b.labels.map((l) => <span key={l} className="tag tag-label">{labelText[l]}</span>)}
            {open && price && price.price < price.regular && <span className="tag tag-promo">{b.promo?.label || 'Promo'}</span>}
            {saving != null && <span className="tag tag-label" data-testid="bundle-saving">Save {money(saving)}</span>}
          </div>
        </div>
        <div className="mt-3.5">
          <p className="flex justify-between gap-2 text-[0.64rem] uppercase tracking-[0.2em] text-ink-soft">
            <span className="whitespace-nowrap">{kicker(b)} · {b.items.length} items</span>
            {open && price && <span className="whitespace-nowrap normal-case tracking-normal text-[0.78rem] text-ink">{price.price < price.regular && <s className="mr-1 hidden opacity-60 sm:inline">{money(price.regular)}</s>}{money(price.price)}</span>}
          </p>
          <h3 className="mt-1 font-serif text-[1.2rem] leading-tight sm:text-[1.4rem]">{b.name}</h3>
          <p className="mt-0.5 text-[0.78rem] leading-snug text-ink-soft">{b.short}</p>
        </div>
      </Link>
    </Reveal>
  );
}

/** The packages section on /products (nothing when there are none). */
export function PackagesSection() {
  const list = shopBundles();
  if (!list.length) return null;
  return (
    <section id="packages" className="container-x scroll-mt-24 border-t border-line py-14" data-testid="packages-section">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <h2 className="text-h2">All-in-One Packages</h2>
          <p className="mt-3 text-ink-soft">Matching sets in one style, at one price.</p>
        </div>
        <Link to="/packages" className="btn btn-ghost">View all packages <Icon.arrow /></Link>
      </div>
      <div className={cx(grid, 'mt-10')}>{list.slice(0, 8).map((b, i) => <BundleCard key={b.slug} b={b} delay={(i % 4) * 60} />)}</div>
    </section>
  );
}

/** /packages */
export function PackagesPage() {
  const list = shopBundles();
  useSeo({ title: 'All-in-One Packages', description: `Matching invitation and event sets by ${site.name}, in one style and one price.`, path: '/packages' });
  if (!list.length) return <NotFound />;
  return (
    <>
      <section className="container-x pt-8 pb-12 lg:pt-12">
        <nav aria-label="Breadcrumb" className="text-[0.75rem] uppercase tracking-[0.18em] text-ink-soft"><Link to="/products" className="link-u">Products</Link> <span className="mx-2">/</span> Packages</nav>
        <h1 className="mt-6 text-display max-w-4xl">All-in-One <em>Packages</em></h1>
        <p className="mt-6 max-w-xl text-[1.08rem] text-ink-soft">Everything for your event in one matching style, at one price. Choose your invitation design and everything else is custom-designed to match it.</p>
      </section>
      <section className="container-x pb-10">
        <div className={grid}>{list.map((b, i) => <BundleCard key={b.slug} b={b} delay={(i % 4) * 60} />)}</div>
      </section>
      <div className="mt-20"><CustomBand /></div>
    </>
  );
}

/** /packages/:slug */
export function BundlePage() {
  const { slug = '' } = useParams();
  const b = bundleBySlug(slug);
  useSeo({ title: b ? b.name : 'Not found', description: b ? `${b.short}. ${b.description || ''}`.trim() : 'Not found', path: `/packages/${slug}`, image: b?.cover?.image ? asset(b.cover.image) : b ? showcaseOf(b)?.image : undefined });
  if (!b) return <NotFound />;
  const price = bundlePrice(b);
  const open = b.status === 'available';
  const worth = bundleWorth(b);
  const saving = bundleSaving(b);
  const names = bundleItemNames(b);
  const extras = open ? bundleExtras(b) : [];
  const others = shopBundles().filter((x) => x.slug !== b.slug);
  const show = shownShowcase(b);
  const theme = show?.theme ?? NEUTRAL;
  const unpictured = show?.notPictured ? b.items.map((it, n) => ({ it, n })).filter(({ it }) => show.notPictured!.includes(it.product)) : [];

  return (
    <>
      <section className="container-x grid gap-10 pt-8 pb-16 lg:grid-cols-12 lg:gap-14 lg:pt-12">
        <div className="lg:col-span-6">
          <div className={cx(!unpictured.length && 'lg:sticky lg:top-24')}>
            <Cover b={b} big />
            {unpictured.length > 0 && (
              <div className="mt-6" data-testid="showcase-more">
                <p className="eyebrow text-center">Also in this package</p>
                <div className="mt-3 grid grid-cols-3 gap-3 sm:gap-4">
                  {unpictured.map(({ it, n }) => <MiniCard key={it.product} slug={it.product} name={names[n]} kind={productBySlug(it.product)?.kind} theme={theme} />)}
                </div>
              </div>
            )}
            {show && <p className="mt-4 text-center text-[0.78rem] text-ink-soft" data-testid="showcase-note">All {b.items.length} items, shown in a sample design. Yours are custom-designed to match the invitation design you choose.</p>}
          </div>
        </div>
        <div className="lg:col-span-6">
          <nav aria-label="Breadcrumb" className="text-[0.72rem] uppercase tracking-[0.18em] text-ink-soft">
            <Link to="/products" className="link-u">Products</Link><span className="mx-2">/</span><Link to="/packages" className="link-u">Packages</Link>
          </nav>
          <div className="mt-5 flex flex-wrap gap-1.5">
            {!open && <span className="tag" data-testid="bundle-status">{productStatusText[b.status]}</span>}
            {open && b.labels.map((l) => <span key={l} className="tag tag-label">{labelText[l]}</span>)}
          </div>
          <p className="eyebrow mt-3">{kicker(b)}</p>
          <h1 className="mt-2 text-h1">{b.name}</h1>
          <p className="mt-3 text-[1.05rem] text-ink-soft">{b.short}</p>
          {b.description && <p className="mt-5 text-[0.98rem] leading-relaxed">{b.description}</p>}

          {price && (
            <div className="mt-7 border-y border-line py-5" data-testid="bundle-price">
              <p className="flex items-baseline justify-between gap-4">
                <span className="eyebrow">{open ? 'Package price' : 'Expected price'}</span>
                <span className="font-serif text-[2.2rem] leading-none">{price.price < price.regular && <s className="mr-2 font-sans text-[0.5em] opacity-60">{money(price.regular)}</s>}{money(price.price)}</span>
              </p>
              {saving != null && worth.value != null && (
                <p className="mt-3 text-[0.9rem] text-mocha" data-testid="bundle-worth">Worth {money(worth.value)} bought separately · you save {money(saving)}</p>
              )}
              {price.price < price.regular && b.promo?.endAt && <p className="mt-2 text-[0.84rem] text-mocha">{b.promo.label || 'Promotion'} until {new Date(b.promo.endAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' })}</p>}
              <p className="mt-2 text-[0.84rem] text-ink-soft">One price for every design.</p>
            </div>
          )}

          <div className="mt-7">
            <p className="eyebrow">What’s inside · {b.items.length} items</p>
            <ul className="mt-3 divide-y divide-line border-y border-line" data-testid="bundle-items">
              {b.items.map((it, n) => {
                const p = productBySlug(it.product);
                return (
                  <li key={n} className="flex items-center justify-between gap-3 py-2.5 text-[0.95rem]">
                    <span className="flex items-center gap-3.5">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full" style={{ background: theme.tint, color: theme.ink }}><ItemIcon slug={it.product} kind={p?.kind} /></span>
                      {names[n]}
                    </span>
                    {p && (p.kind === 'invitation' ? <Link to={productPath(p)} className="link-u shrink-0 text-[0.72rem] uppercase tracking-[0.16em] text-ink-soft" aria-label={`See ${p.name} designs`}>See designs</Link>
                      : designsOf(p).length > 0 && !picksDesign(p) ? <Link to={productPath(p)} className="link-u shrink-0 text-[0.72rem] uppercase tracking-[0.16em] text-ink-soft" aria-label={`See ${p.name} samples`}>Samples</Link> : null)}
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-[0.84rem] text-ink-soft">You choose your invitation design when you order. Everything else in the package is custom-designed to match it: no templates to choose.</p>
            <p className="mt-2 text-[0.84rem] text-ink-soft" data-testid="inspiration-note">{INSPIRATION_NOTE}</p>
          </div>

          <div className="mt-8" data-testid="bundle-actions">
            {open ? (
              <>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                  <Link to={bundleOrderLink(b.slug)} className="btn btn-solid w-full sm:w-auto" data-testid="order-online">Order online</Link>
                  <OrderButton title={b.name} label={`Order ${b.name} via ${site.ordering.channelName} — opens ${site.ordering.channelName}`} message={bundleMessage(b)} className="btn btn-outline w-full sm:w-auto"><Icon.threads />Ask on {site.ordering.channelName}</OrderButton>
                </div>
                <p className="mt-3 text-[0.82rem] text-ink-soft">Order online and choose your invitation design, or ask us on {site.ordering.channelName} to help you choose. Full payment is needed before we start.</p>
              </>
            ) : (
              <div className="border border-line bg-ivory/60 p-5" data-testid="coming-soon">
                <p className="font-serif text-[1.35rem]">Coming soon</p>
                <p className="mt-1.5 text-[0.9rem] text-ink-soft">This package isn’t ready to order yet. Follow us on {site.ordering.channelName} to hear when it launches.</p>
                <a href={site.ordering.url} target="_blank" rel="noopener" className="btn btn-ghost mt-3 !px-0"><Icon.threads />{site.ordering.handle}</a>
              </div>
            )}
          </div>
        </div>
      </section>

      {extras.length > 0 && (
        <section className="container-x border-t border-line pt-12" data-testid="suggestions">
          <SectionHeading eyebrow="Optional extras" title={<>Add to your <em>package</em></>} intro="Not included: order them with your package if you like." />
          <div className={cx(grid, 'mt-10')}>{extras.slice(0, 4).map((x, n) => <ShopCard key={x.slug} p={x} delay={n * 60} />)}</div>
        </section>
      )}
      {others.length > 0 && (
        <section className="container-x mt-16 border-t border-line pt-10">
          <p className="eyebrow">Other packages</p>
          <ul className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
            {others.map((x) => <li key={x.slug}><Link to={bundlePath(x)} className="group inline-flex items-center gap-2 font-serif text-[1.5rem]"><span className="link-u">{x.name}</span><Icon.arrow className="size-4 transition group-hover:translate-x-1" /></Link></li>)}
          </ul>
        </section>
      )}
      <div className="mt-16"><CustomBand /></div>
    </>
  );
}

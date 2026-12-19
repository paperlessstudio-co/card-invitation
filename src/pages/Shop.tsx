import { useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { site } from '../config/site';
import { labelText, money } from '../data/catalogue';
import { picksDesign, productPrices, productStatusText, type LibraryDesign, type Picture, type Product } from '../data/products';
import {
  designsOf, divisionBySlug, divisionPath, invitationDesigns, productBySlug, productCustomMessage, productMessage, productOrderLink, productPath, productPicture,
  productPriceText, productsIn, shopBundles, shopDivisions, suggestionsFor, INSPIRATION_NOTE,
} from '../data/shop';
import { PackagesSection } from './Packages';
import { asset, cx } from '../lib/util';
import { useSeo } from '../lib/seo';
import { OrderButton } from '../components/Order';
import { VideoPreview, Watermark } from '../components/Media';
import { CustomBand } from '../components/Sections';
import { Icon, Reveal, SectionHeading } from '../components/ui';
import NotFound from './NotFound';

/** Branded placeholder for a product with no real design picture yet (never a made-up preview). */
export function Placeholder({ p, big = false, kicker }: { p: { name: string; status: string }; big?: boolean; kicker?: string }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[linear-gradient(165deg,var(--color-ivory),var(--color-cream))] p-5 text-center" data-placeholder>
      <img src={asset('brand/logo-round-transparent.webp')} alt="" aria-hidden width={120} height={120} className={cx('opacity-70', big ? 'w-24' : 'w-14')} />
      {kicker && <p className={cx('mt-3 uppercase tracking-[0.24em] text-ink-soft', big ? 'text-[0.7rem]' : 'text-[0.56rem]')}>{kicker}</p>}
      <p className={cx('font-serif leading-tight text-mocha', kicker ? 'mt-1' : 'mt-3', big ? 'text-[1.6rem]' : 'text-[1.05rem]')}>{p.name}</p>
      {p.status === 'coming_soon' && <p className="mt-2 text-[0.6rem] uppercase tracking-[0.24em] text-ink-soft">Coming soon</p>}
    </div>
  );
}

const statusTag = (p: Product) => (p.status === 'available' ? null : <span className={cx('tag', p.status === 'custom' && 'tag-label')} data-testid="product-status">{productStatusText[p.status]}</span>);

/** A product in a grid: its real picture (or the branded placeholder), status, price. */
export function ShopCard({ p, delay = 0 }: { p: Product; delay?: number }) {
  const pic = productPicture(p);
  const price = productPriceText(p);
  const count = p.kind === 'invitation' ? invitationDesigns(p).length : designsOf(p).length;
  return (
    <Reveal delay={delay} className="group">
      <Link to={productPath(p)} className="block" data-product={p.slug}>
        <div className="relative aspect-[4/5] overflow-hidden bg-cream">
          {pic ? (
            <>
              <img src={asset(pic.thumb || pic.image)} alt={pic.alt || `${p.name} design`} loading="lazy" decoding="async"
                className="absolute inset-x-0 bottom-0 top-6 m-auto h-[84%] w-auto max-w-[88%] object-contain drop-shadow-[0_14px_20px_rgba(40,25,15,.22)] transition-transform duration-[1100ms] ease-[var(--ease-soft)] group-hover:scale-[1.04]" />
              <Watermark />
            </>
          ) : <Placeholder p={p} />}
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {statusTag(p)}
            {p.status !== 'coming_soon' && p.labels.map((l) => <span key={l} className="tag tag-label">{labelText[l]}</span>)}
            {p.status !== 'coming_soon' && p.featured && <span className="tag tag-label">Featured</span>}
            {price?.regular && p.status === 'available' && <span className="tag tag-promo">{p.promo?.label || 'Promo'}</span>}
          </div>
        </div>
        <div className="mt-3.5">
          <p className="flex justify-between gap-2 text-[0.64rem] uppercase tracking-[0.2em] text-ink-soft">
            <span className="whitespace-nowrap">{p.status === 'coming_soon' ? 'Coming soon' : count ? `${count} design${count === 1 ? '' : 's'}` : productStatusText[p.status]}</span>
            {price && p.status !== 'coming_soon' && <span className="whitespace-nowrap normal-case tracking-normal text-[0.78rem] text-ink">{price.regular && <s className="mr-1 hidden opacity-60 sm:inline">{price.regular}</s>}{price.text}</span>}
          </p>
          <h3 className="mt-1 font-serif text-[1.2rem] leading-tight sm:text-[1.4rem]">{p.name}</h3>
          <p className="mt-0.5 text-[0.78rem] leading-snug text-ink-soft">{p.short}</p>
        </div>
      </Link>
    </Reveal>
  );
}

const grid = 'grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4';

/** /products — every division and its products. */
export function ShopPage() {
  const divisions = shopDivisions();
  useSeo({ title: 'Products', description: `Digital invitations, stationery, event essentials, editable templates and videos by ${site.name}.`, path: '/products' });
  if (!divisions.length) return <NotFound />;
  return (
    <>
      <section className="container-x pt-10 pb-12 lg:pt-16">
        <p className="eyebrow">The studio</p>
        <h1 className="mt-5 text-display max-w-4xl">Everything for your <em>celebration</em></h1>
        <p className="mt-6 max-w-xl text-[1.05rem] text-ink-soft">Invitations, stationery, event essentials and videos, all in the {site.name} style. Products marked <strong className="font-medium text-ink">Coming Soon</strong> are on their way.</p>
        <nav aria-label="Divisions" className="mt-8 flex flex-wrap gap-2">
          {divisions.map((d) => <a key={d.slug} href={`#${d.slug}`} className="btn btn-outline !min-h-9 !px-4 !py-2 text-[0.7rem]">{d.name}</a>)}
          {shopBundles().length > 0 && <a href="#packages" className="btn btn-outline !min-h-9 !px-4 !py-2 text-[0.7rem]">Packages</a>}
        </nav>
      </section>
      <PackagesSection />
      {divisions.map((d) => {
        const list = productsIn(d.slug);
        return (
          <section key={d.slug} id={d.slug} className="container-x scroll-mt-24 border-t border-line py-14" data-division={d.slug}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-xl">
                <h2 className="text-h2">{d.name}</h2>
                <p className="mt-3 text-ink-soft">{d.short}</p>
              </div>
              <Link to={divisionPath(d)} className="btn btn-ghost">View {d.name} <Icon.arrow /></Link>
            </div>
            <div className={cx(grid, 'mt-10')}>
              {list.slice(0, 8).map((p, i) => <ShopCard key={p.slug} p={p} delay={(i % 4) * 60} />)}
            </div>
          </section>
        );
      })}
      <div className="mt-10"><CustomBand /></div>
    </>
  );
}

/** /products/:division — one division. */
export function DivisionPage() {
  const { division = '' } = useParams();
  const d = divisionBySlug(division);
  useSeo({ title: d ? d.name : 'Not found', description: d ? `${d.intro || d.short} — ${site.name}` : 'Not found', path: `/products/${division}` });
  if (!d) return <NotFound />;
  const list = productsIn(d.slug);
  const others = shopDivisions().filter((x) => x.slug !== d.slug);
  return (
    <>
      <section className="container-x pt-8 pb-12 lg:pt-12">
        <nav aria-label="Breadcrumb" className="text-[0.75rem] uppercase tracking-[0.18em] text-ink-soft"><Link to="/products" className="link-u">Products</Link> <span className="mx-2">/</span> {d.name}</nav>
        <h1 className="mt-6 text-display max-w-4xl">{d.name}</h1>
        <p className="mt-6 max-w-xl text-[1.08rem] text-ink-soft">{d.intro || d.short}</p>
        {d.slug === 'invitations' && <Link to="/collections" className="btn btn-ghost mt-6">Browse every invitation design <Icon.arrow /></Link>}
      </section>
      <section className="container-x pb-10">
        <div className={grid}>{list.map((p, i) => <ShopCard key={p.slug} p={p} delay={(i % 4) * 60} />)}</div>
      </section>
      {others.length > 0 && (
        <section className="container-x mt-16 border-t border-line pt-10">
          <p className="eyebrow">More from the studio</p>
          <ul className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
            {others.map((x) => <li key={x.slug}><Link to={divisionPath(x)} className="group inline-flex items-center gap-2 font-serif text-[1.5rem]"><span className="link-u">{x.name}</span><Icon.arrow className="size-4 transition group-hover:translate-x-1" /></Link></li>)}
          </ul>
        </section>
      )}
      <div className="mt-20"><CustomBand /></div>
    </>
  );
}

/** Big picture of the chosen design, with its extra pages and video. */
function Gallery({ p, d }: { p: Product; d: LibraryDesign | null }) {
  const pics: Picture[] = d ? [d.cover, ...d.pages].filter((x): x is Picture => !!x?.image) : [];
  const [i, setI] = useState(0);
  const [video, setVideo] = useState(false);
  const cur = pics[Math.min(i, pics.length - 1)];
  if (!d || !cur) return <div className="relative aspect-[4/5] overflow-hidden bg-cream"><Placeholder p={p} big /></div>;
  return (
    <div>
      {video && d.video ? (
        <VideoPreview src={d.video.src} poster={d.video.poster || cur.image} title={d.name} contain sound />
      ) : (
        <div className="relative aspect-[4/5] overflow-hidden bg-cream">
          <img src={asset(cur.image)} alt={cur.alt || `${d.name} — ${p.name}`} className="absolute inset-0 m-auto max-h-[92%] max-w-[92%] object-contain drop-shadow-[0_20px_28px_rgba(40,25,15,.22)]" />
          <Watermark size="md" />
        </div>
      )}
      {(pics.length > 1 || d.video) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {pics.map((x, n) => (
            <button key={x.image + n} type="button" onClick={() => { setI(n); setVideo(false); }} aria-label={`Picture ${n + 1}`} aria-pressed={!video && n === i}
              className={cx('size-16 overflow-hidden border bg-cream', !video && n === i ? 'border-ink' : 'border-line')}>
              <img src={asset(x.thumb || x.image)} alt="" className="size-full object-contain" />
            </button>
          ))}
          {d.video && (
            <button type="button" onClick={() => setVideo(true)} aria-pressed={video} className={cx('grid size-16 place-items-center border bg-cream text-[0.6rem] uppercase tracking-[0.16em]', video ? 'border-ink' : 'border-line')}>
              <Icon.film className="size-5" />Video
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** /products/:division/:product — one product, its designs, price and how to order. */
export function ProductPage() {
  const { division = '', product = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const p = productBySlug(product);
  const designs = useMemo(() => (p ? designsOf(p) : []), [p]);
  const chosen = designs.find((x) => x.code.toLowerCase() === (params.get('design') || '').toLowerCase()) ?? designs[0] ?? null;
  // Design-first ordering (owner, 2026-12-19): products the studio makes are custom-designed to match the customer's
  // invitation design. Their designs are samples, for inspiration only, and the product's own price is used.
  const made = !!p && p.kind === 'product' && !picksDesign(p);
  const lines = p ? productPrices(p, made ? null : chosen) : [];
  const [option, setOption] = useState('');
  const line = lines.find((l) => l.id === option) ?? lines[0];
  useSeo({ title: p ? p.name : 'Not found', description: p ? `${p.short}. ${p.description || ''}`.trim() : 'Not found', path: `/products/${division}/${product}`, image: chosen?.cover?.image ? asset(chosen.cover.image) : undefined });
  if (!p || p.division !== division) return <NotFound />;
  if (p.kind === 'invitation') return <Navigate to={productPath(p)} replace />;
  const d = divisionBySlug(p.division);
  const canva = p.fulfilment === 'canva' && p.status === 'available' && designs.length > 0;
  const suggestions = suggestionsFor(p);
  // Decision D1: a made product still Coming Soon on its own can already be bought inside an Available package.
  const inPackages = p.status === 'coming_soon' && shopBundles().some((b) => b.status === 'available' && b.items.some((i) => i.product === p.slug));
  const pick = (code: string) => setParams((q) => { const n = new URLSearchParams(q); n.set('design', code.toLowerCase()); return n; }, { replace: true, preventScrollReset: true });

  return (
    <>
      <section className="container-x grid gap-10 pt-8 pb-16 lg:grid-cols-12 lg:gap-14 lg:pt-12">
        <div className="lg:col-span-6"><Gallery key={chosen?.code ?? 'none'} p={p} d={chosen} /></div>
        <div className="lg:col-span-6">
          <nav aria-label="Breadcrumb" className="text-[0.72rem] uppercase tracking-[0.18em] text-ink-soft">
            <Link to="/products" className="link-u">Products</Link><span className="mx-2">/</span>
            {d ? <Link to={divisionPath(d)} className="link-u">{d.name}</Link> : null}
          </nav>
          <div className="mt-5 flex flex-wrap gap-1.5">{statusTag(p)}{canva && <span className="tag tag-label" data-testid="canva-tag">Editable in Canva</span>}</div>
          <h1 className="mt-3 text-h1">{p.name}</h1>
          <p className="mt-3 text-[1.05rem] text-ink-soft">{p.short}</p>
          {p.description && <p className="mt-5 text-[0.98rem] leading-relaxed">{p.description}</p>}

          {line && (
            <div className="mt-7 border-y border-line py-5" data-testid="product-price">
              {lines.length > 1 && p.status !== 'coming_soon' ? (
                <fieldset>
                  <legend className="eyebrow mb-3">Choose an option</legend>
                  <div className="grid gap-2">
                    {lines.map((l) => (
                      <label key={l.id} className={cx('flex cursor-pointer items-center justify-between gap-3 border px-4 py-3', l.id === line.id ? 'border-ink' : 'border-line')}>
                        <span className="flex items-center gap-3"><input type="radio" name="option" checked={l.id === line.id} onChange={() => setOption(l.id)} className="accent-[var(--color-ink)]" />{l.label}</span>
                        <span className="font-serif text-[1.3rem]">{l.price < l.regular && <s className="mr-1.5 font-sans text-[0.7em] opacity-60">{money(l.regular)}</s>}{p.priceFrom ? 'from ' : ''}{money(l.price)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : (
                <p className="flex items-baseline justify-between gap-4">
                  <span className="eyebrow">{p.status === 'coming_soon' ? 'Expected price' : p.priceFrom ? 'Starting from' : 'Price'}</span>
                  <span className="font-serif text-[2.2rem] leading-none">{line.price < line.regular && <s className="mr-2 font-sans text-[0.5em] opacity-60">{money(line.regular)}</s>}{money(line.price)}</span>
                </p>
              )}
              {p.priceNote && <p className="mt-3 text-[0.84rem] text-ink-soft">{p.priceNote}</p>}
              {line.price < line.regular && p.promo?.endAt && <p className="mt-2 text-[0.84rem] text-mocha">{p.promo.label || 'Promotion'} until {new Date(p.promo.endAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' })}</p>}
            </div>
          )}

          {designs.length > 1 && (
            <div className="mt-7">
              <p className="eyebrow mb-3">{made ? `Sample designs · for inspiration only · ${designs.length}` : `Choose a design · ${designs.length}`}</p>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4" data-testid="design-picker">
                {designs.map((x) => (
                  <button key={x.code} type="button" onClick={() => pick(x.code)} aria-pressed={x.code === chosen?.code} data-code={x.code}
                    className={cx('text-left', x.code === chosen?.code ? 'opacity-100' : 'opacity-75 hover:opacity-100')}>
                    <span className={cx('relative block aspect-[4/5] overflow-hidden border bg-cream', x.code === chosen?.code ? 'border-ink' : 'border-line')}>
                      {x.cover && <img src={asset(x.cover.thumb || x.cover.image)} alt="" className="absolute inset-0 m-auto max-h-[90%] max-w-[90%] object-contain" />}
                    </span>
                    <span className="mt-1.5 block text-[0.6rem] tracking-[0.18em] text-ink-soft">{x.code}</span>
                    <span className="block text-[0.82rem] leading-tight">{x.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {chosen && (
            <p className="mt-5 text-[0.9rem]"><span className="text-ink-soft">{made ? 'Sample:' : 'Design:'}</span> <strong className="font-medium">{chosen.name}</strong> <span className="text-ink-soft">· {chosen.code}</span>
              {chosen.labels.map((l) => <span key={l} className="tag tag-label ml-2 align-middle">{labelText[l]}</span>)}
              {(chosen.summary || chosen.description) && <span className="mt-1 block text-ink-soft">{chosen.description || chosen.summary}</span>}</p>
          )}

          {p.receive && (
            <div className="mt-7">
              <p className="eyebrow">What you receive</p>
              <p className="mt-2 text-[0.95rem] text-ink-soft">{p.receive}</p>
            </div>
          )}
          {made && (
            <div className="mt-5 border border-line bg-ivory/60 p-4 text-[0.9rem]" data-testid="made-note">
              <p>When you order, you first choose your invitation design. Your {p.name} is then custom-designed to match its colours, fonts and style: there’s no template to pick.</p>
              <p className="mt-2 text-ink-soft" data-testid="inspiration-note">{INSPIRATION_NOTE}</p>
            </div>
          )}
          {canva && <p className="mt-4 text-[0.9rem] text-ink-soft">You edit this template yourself in Canva (a free Canva account is enough). After your payment is confirmed you get the template link and step-by-step instructions.</p>}

          <div className="mt-8" data-testid="product-actions">
            {p.status === 'available' && (
              <>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                  <Link to={productOrderLink(p, made ? undefined : chosen?.code, line?.id)} className="btn btn-solid w-full sm:w-auto" data-testid="order-online">Order online</Link>
                  <OrderButton title={p.name} label={`Order ${p.name} via ${site.ordering.channelName} — opens ${site.ordering.channelName}`} message={productMessage(p, chosen, line?.id)} className="btn btn-outline w-full sm:w-auto"><Icon.threads />Ask on {site.ordering.channelName}</OrderButton>
                </div>
                <p className="mt-3 text-[0.82rem] text-ink-soft">Order online, pay by DuitNow QR and upload your receipt, or ask us first on {site.ordering.channelName}. Full payment is needed before we start.</p>
              </>
            )}
            {p.status === 'custom' && (
              <>
                <OrderButton title={p.name} label={`Request a custom order for ${p.name} — opens ${site.ordering.channelName}`} message={productCustomMessage(p, chosen)} className="btn btn-solid w-full sm:w-auto"><Icon.threads />Request a custom order</OrderButton>
                <p className="mt-3 text-[0.82rem] text-ink-soft">Made to order: tell us about your event and we’ll send you a quotation before you pay.</p>
              </>
            )}
            {p.status === 'coming_soon' && (
              <div className="border border-line bg-ivory/60 p-5" data-testid="coming-soon">
                <p className="font-serif text-[1.35rem]">Coming soon</p>
                {inPackages
                  ? <p className="mt-1.5 text-[0.9rem] text-ink-soft" data-testid="in-packages">On its own soon. You can already get it inside our <Link to="/packages" className="underline underline-offset-4">All-in-One Packages</Link>.</p>
                  : <p className="mt-1.5 text-[0.9rem] text-ink-soft">This product isn’t ready to order yet. Follow us on {site.ordering.channelName} to hear when it launches.</p>}
                <a href={site.ordering.url} target="_blank" rel="noopener" className="btn btn-ghost mt-3 !px-0"><Icon.threads />{site.ordering.handle}</a>
              </div>
            )}
          </div>
        </div>
      </section>

      {suggestions.length > 0 && (
        <section className="container-x border-t border-line pt-12" data-testid="suggestions">
          <SectionHeading eyebrow="Goes well with" title={<>You may also <em>like</em></>} />
          <div className={cx(grid, 'mt-10')}>{suggestions.slice(0, 4).map((x, n) => <ShopCard key={x.slug} p={x} delay={n * 60} />)}</div>
        </section>
      )}
      {d && (
        <section className="container-x mt-16">
          <Link to={divisionPath(d)} className="btn btn-ghost"><Icon.back />All of {d.name}</Link>
        </section>
      )}
      <div className="mt-16"><CustomBand /></div>
    </>
  );
}

/** Home page: the divisions, when the studio has switched the new products on. */
export function DivisionsTeaser() {
  const divisions = shopDivisions();
  const bundles = shopBundles(), ready = bundles.filter((b) => b.status === 'available').length;
  if (!divisions.length) return null;
  return (
    <section className="container-x pb-24" data-testid="home-divisions">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading eyebrow="More from the studio" title={<>Everything for your <em>celebration</em></>} intro="Beyond invitations: matching stationery, event essentials, editable templates and videos." />
        <Reveal><Link to="/products" className="btn btn-ghost">View all products <Icon.arrow /></Link></Reveal>
      </div>
      <div className="mt-12 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
        {divisions.map((d, i) => {
          const list = productsIn(d.slug), ready = list.filter((p) => p.status !== 'coming_soon').length;
          return (
            <Reveal key={d.slug} delay={(i % 3) * 80} className="bg-paper">
              <Link to={divisionPath(d)} className="group flex h-full flex-col p-7 lg:p-8">
                <span className="font-serif text-[2.2rem] leading-none text-rose/80">{String(i + 1).padStart(2, '0')}</span>
                <span className="mt-5 font-serif text-[1.6rem] leading-tight">{d.name}</span>
                <span className="mt-2 flex-1 text-[0.92rem] text-ink-soft">{d.short}</span>
                <span className="mt-5 flex items-center justify-between text-[0.64rem] uppercase tracking-[0.2em] text-ink-soft">
                  <span>{ready ? `${ready} to order` : 'Coming soon'}{ready && ready < list.length ? ` · ${list.length - ready} soon` : ''}</span>
                  <Icon.arrow className="size-4 transition group-hover:translate-x-1" />
                </span>
              </Link>
            </Reveal>
          );
        })}
        {bundles.length > 0 && (
          <Reveal delay={(divisions.length % 3) * 80} className="bg-paper">
            <Link to="/packages" className="group flex h-full flex-col p-7 lg:p-8" data-testid="home-packages">
              <span className="font-serif text-[2.2rem] leading-none text-rose/80">{String(divisions.length + 1).padStart(2, '0')}</span>
              <span className="mt-5 font-serif text-[1.6rem] leading-tight">All-in-One Packages</span>
              <span className="mt-2 flex-1 text-[0.92rem] text-ink-soft">Matching sets in one style, at one price.</span>
              <span className="mt-5 flex items-center justify-between text-[0.64rem] uppercase tracking-[0.2em] text-ink-soft">
                <span>{ready ? `${ready} to order` : 'Coming soon'}{ready && ready < bundles.length ? ` · ${bundles.length - ready} soon` : ''}</span>
                <Icon.arrow className="size-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          </Reveal>
        )}
      </div>
    </section>
  );
}

import { Link } from 'react-router-dom';
import { designPackages, designPath, designsIn, labelText, money, onPromo, packagePrice, priceFrom, promoFor, type Design } from '../data/catalogue';
import { collectionBySlug, type Collection } from '../data/collections';
import { asset, cx } from '../lib/util';
import { Icon, Reveal } from './ui';
import { Watermark } from './Media';
import { plainClick, useDesignModal } from './DesignModal';

/**
 * Product card used in grids. Tapping it opens the Design Details Modal on top of the catalogue
 * (search and filters stay as they are). It is still a real link to the design's own page, so
 * "open in new tab" and search engines keep working.
 */
export function ProductCard({ d, delay = 0, priority = false }: { d: Design; delay?: number; priority?: boolean }) {
  const coll = collectionBySlug(d.collection);
  const price = priceFrom(d);
  const openDesign = useDesignModal();
  return (
    <Reveal delay={delay} className="group">
      <Link to={designPath(d)} className="block" aria-label={`${d.name}, ${d.code}: view details`} aria-haspopup="dialog"
        onClick={(e) => { if (plainClick(e)) { e.preventDefault(); openDesign(d); } }}>
        <div className="relative aspect-[4/5] overflow-hidden bg-cream">
          {d.mockups.length ? (
            <>
              <img src={asset(d.mockups[0].thumb)} alt={d.mockups[0].alt} width={600} height={750} loading={priority ? 'eager' : 'lazy'} decoding="async"
                className="absolute inset-0 size-full object-cover transition-all duration-[1100ms] ease-[var(--ease-soft)] group-hover:scale-[1.045] group-hover:opacity-0" />
              <img src={asset(d.colourways[0].thumb)} alt="" width={600} height={840} loading="lazy" decoding="async" aria-hidden
                className="absolute inset-0 m-auto h-[86%] w-auto object-contain opacity-0 scale-95 transition-all duration-[900ms] ease-[var(--ease-soft)] group-hover:opacity-100 group-hover:scale-100 drop-shadow-[0_12px_18px_rgba(40,25,15,.22)]" />
            </>
          ) : (
            <img src={asset(d.colourways[0].thumb)} alt={`${d.name} invitation`} width={540} height={960} loading={priority ? 'eager' : 'lazy'} decoding="async"
              className="absolute inset-x-0 bottom-0 top-8 m-auto h-[84%] w-auto object-contain drop-shadow-[0_14px_20px_rgba(40,25,15,.25)] transition-transform duration-[1100ms] ease-[var(--ease-soft)] group-hover:scale-[1.04]" />
          )}
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {d.labels?.map((l) => <span key={l} className="tag tag-label">{labelText[l]}</span>)}
            {designPackages(d).filter((p) => onPromo(d, p.id)).slice(0, 2).map((p) => <span key={p.id} className="tag tag-promo" data-testid="card-promo">{promoFor(d, p.id)!.badge} · {p.short.split(' · ')[0]} {money(packagePrice(d, p.id)!)}</span>)}
            {d.featured && <span className="tag tag-label">Featured</span>}
            {d.formats.includes('video') && <span className="tag inline-flex items-center gap-1"><Icon.film />Video</span>}
          </div>
          <Watermark />
          {d.kind !== 'portfolio' && <span className="absolute right-3 top-3 tag">Sample</span>}
          <span className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:opacity-100">
            <span className="btn btn-light w-full !py-3">View Details <Icon.arrow /></span>
          </span>
        </div>
        <div className="mt-3.5 sm:mt-4">
          <p className="flex justify-between gap-2 text-[0.64rem] tracking-[0.2em] text-ink-soft"><span>{d.code}</span>{price !== null && <span className="tracking-normal text-[0.78rem] text-ink">from {money(price)}</span>}</p>
          <h3 className="mt-1 font-serif text-[1.25rem] leading-tight sm:text-[1.45rem]">{d.name}</h3>
          <p className="mt-0.5 text-[0.78rem] text-ink-soft leading-snug">{d.summary || d.occasion}</p>
          <span className="mt-2.5 inline-flex items-center gap-1.5 border-b border-ink/30 pb-0.5 text-[0.64rem] uppercase tracking-[0.2em] transition-colors group-hover:border-ink">View Details <Icon.arrow className="size-3" /></span>
        </div>
        <p className="sr-only">{coll?.name}.{d.description ? ` ${d.description}` : ''}</p>
      </Link>
    </Reveal>
  );
}

/** A fan of up to three invitation cards (shown full, never cropped) on a soft paper panel. */
export function ArtFan({ items, className = '', eager = false, top = false }: { items: Design[]; className?: string; eager?: boolean; top?: boolean }) {
  const list = items.slice(0, 3);
  const pos = list.length === 1 ? ['left-1/2 -translate-x-1/2 h-[84%] z-10']
    : list.length === 2 ? ['left-[12%] h-[74%] -rotate-[5deg]', 'right-[12%] h-[80%] rotate-[4deg] z-10']
    : ['left-[6%] h-[66%] -rotate-[7deg]', 'left-1/2 -translate-x-1/2 h-[80%] z-10', 'right-[6%] h-[66%] rotate-[7deg]'];
  const order = list.length === 3 ? [list[1], list[0], list[2]] : list;
  // `top`: keep the cards in the upper part so text laid over the bottom stays readable.
  // (Tailwind needs these literal classes: h-[48%] h-[58%] h-[53%] h-[60%])
  const fit = (c: string) => (top ? c.replace(/h-\[(\d+)%\]/, (_, n) => `h-[${Math.round(Number(n) * 0.72)}%]`) : c);
  return (
    <div className={cx(/\babsolute\b/.test(className) ? '' : 'relative', 'overflow-hidden bg-gradient-to-br from-cream via-ivory to-beige paper-grain', className)}>
      {order.map((d, i) => (
        <img key={d.code} src={asset(d.colourways[0].thumb)} alt={`${d.name} invitation`} loading={eager ? 'eager' : 'lazy'} decoding="async"
          className={cx('absolute w-auto drop-shadow-[0_18px_26px_rgba(40,25,15,.28)] transition-transform duration-[1200ms] ease-[var(--ease-soft)] group-hover:scale-[1.03]', top ? 'top-[7%]' : 'top-1/2 -translate-y-1/2', fit(pos[i]))} />
      ))}
      <Watermark />
    </div>
  );
}

/** Cover visual for a collection: its cover mockup photo, or a fan of its portfolio cards. */
export function CollectionArt({ c, mockup = 0, className = '', eager = false, top = false }: { c: Collection; mockup?: number; className?: string; eager?: boolean; top?: boolean }) {
  const list = designsIn(c.slug);
  if (c.coverImage) return <div className={cx(/\babsolute\b/.test(className) ? '' : 'relative', 'overflow-hidden bg-cream', className)}><img src={asset(c.coverImage)} alt={`${c.name} collection`} loading={eager ? 'eager' : 'lazy'} decoding="async" className="size-full object-cover transition-transform duration-[1400ms] ease-[var(--ease-soft)] group-hover:scale-[1.04]" /><Watermark /></div>;
  const cover = list.find((d) => d.code === c.cover) ?? list[0];
  if (!cover) return <div className={cx('bg-cream', className)} />;
  const m = cover.mockups[mockup] ?? cover.mockups[0];
  if (m) return <div className={cx(/\babsolute\b/.test(className) ? '' : 'relative', 'overflow-hidden bg-cream', className)}><img src={asset(m.image)} alt={`${c.name} collection`} loading={eager ? 'eager' : 'lazy'} decoding="async" className="size-full object-cover transition-transform duration-[1400ms] ease-[var(--ease-soft)] group-hover:scale-[1.04]" /><Watermark /></div>;
  return <ArtFan items={[cover, ...list.filter((d) => d !== cover)]} className={className} eager={eager} top={top} />;
}

/** Collection card for the homepage / collections index. */
export function CollectionCard({ c, size = 'md', delay = 0 }: { c: Collection; size?: 'lg' | 'md'; delay?: number }) {
  const list = designsIn(c.slug);
  return (
    <Reveal delay={delay} className="group">
      <Link to={`/collections/${c.slug}`} className="block">
        <div className={cx('relative overflow-hidden bg-cream', size === 'lg' ? 'aspect-[4/5] md:aspect-[5/6]' : 'aspect-[4/5]')}>
          <CollectionArt c={c} mockup={size === 'lg' ? 1 : 0} className="absolute inset-0" top />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/5 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 text-paper">
            <p className="text-[0.68rem] uppercase tracking-[0.3em] opacity-85">{String(list.length).padStart(2, '0')} designs</p>
            <h3 className={cx('mt-2 font-serif leading-[1.02]', size === 'lg' ? 'text-[2.4rem] sm:text-[3rem]' : 'text-[2rem]')}>{c.name}</h3>
            <p className="mt-2 text-[0.9rem] opacity-90 max-w-xs">{c.short}</p>
            <span className="mt-4 inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.24em] border-b border-paper/60 pb-1 transition-all group-hover:gap-3">Browse collection <Icon.arrow /></span>
          </div>
        </div>
      </Link>
    </Reveal>
  );
}

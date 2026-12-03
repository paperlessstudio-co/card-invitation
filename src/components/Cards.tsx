import { Link } from 'react-router-dom';
import { site } from '../config/site';
import { designPath, designsIn, priceFrom, type Design } from '../data/catalogue';
import { collectionBySlug, type Collection } from '../data/collections';
import { asset, cx } from '../lib/util';
import { Icon, Reveal } from './ui';

/** Product card used in grids. */
export function ProductCard({ d, delay = 0, priority = false }: { d: Design; delay?: number; priority?: boolean }) {
  const coll = collectionBySlug(d.collection);
  const price = priceFrom(d);
  return (
    <Reveal delay={delay} className="group">
      <Link to={designPath(d)} className="block" aria-label={`${d.name}, ${d.code} — view details`}>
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
            {d.formats.includes('video') && <span className="tag inline-flex items-center gap-1"><Icon.film />Video</span>}
          </div>
          <span className="absolute right-3 top-3 tag">{d.kind === 'portfolio' ? 'Portfolio' : 'Sample'}</span>
          <span className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:opacity-100">
            <span className="btn btn-light w-full !py-3">Preview design <Icon.arrow /></span>
          </span>
        </div>
        <div className="mt-3.5 sm:mt-4">
          <p className="flex justify-between gap-2 text-[0.64rem] tracking-[0.2em] text-ink-soft"><span>{d.code}</span>{price !== null && <span className="tracking-normal text-[0.78rem] text-ink">from {site.pricing.currency}{price}</span>}</p>
          <h3 className="mt-1 font-serif text-[1.25rem] leading-tight sm:text-[1.45rem]">{d.name}</h3>
          <p className="mt-0.5 text-[0.78rem] text-ink-soft leading-snug">{d.occasion}</p>
        </div>
        <p className="sr-only">{coll?.name}. {d.description}</p>
      </Link>
    </Reveal>
  );
}

/** Collection card for the homepage / collections index. */
export function CollectionCard({ c, size = 'md', delay = 0 }: { c: Collection; size?: 'lg' | 'md'; delay?: number }) {
  const list = designsIn(c.slug);
  const cover = list.find((d) => d.code === c.cover) ?? list[0];
  return (
    <Reveal delay={delay} className="group">
      <Link to={`/collections/${c.slug}`} className="block">
        <div className={cx('relative overflow-hidden bg-cream', size === 'lg' ? 'aspect-[4/5] md:aspect-[5/6]' : 'aspect-[4/5]')}>
          {cover && <img src={asset(cover.mockups[size === 'lg' ? 1 : 0].image)} alt={`${c.name} collection`} loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-[1400ms] ease-[var(--ease-soft)] group-hover:scale-[1.04]" />}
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

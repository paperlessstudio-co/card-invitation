import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { site } from '../config/site';
import { allPalettes, allStyles, designs as ALL, priceFrom, subGroups, subPath, type Design } from '../data/catalogue';
import { collections } from '../data/collections';
import { cx } from '../lib/util';
import { ProductCard } from './Cards';
import { Icon } from './ui';

type Sort = 'featured' | 'newest' | 'name';

/**
 * Filterable, searchable design grid. State lives in the URL so results can be shared.
 * `fixedSub` shows one sub-category only. `grouped` (a category page) shows the designs under their
 * sub-category headings while no search or filter is used.
 */
export default function Browser({ fixedCollection, fixedSub, grouped }: { fixedCollection?: string; fixedSub?: string; grouped?: boolean }) {
  const [params, setParams] = useSearchParams();
  const [panel, setPanel] = useState(false);
  const q = params.get('q') ?? '';
  const occasion = fixedCollection ?? params.get('occasion') ?? '';
  const styles = params.getAll('style');
  const palettes = params.getAll('palette');
  const format = params.get('format') ?? '';
  const type = params.get('type') ?? '';
  const maxPrice = params.get('max') ?? '';
  const sort = (params.get('sort') as Sort) || 'featured';

  const update = (fn: (p: URLSearchParams) => void) => { const p = new URLSearchParams(params); fn(p); setParams(p, { replace: true, preventScrollReset: true }); };
  const toggle = (key: string, v: string) => update((p) => { const cur = p.getAll(key); p.delete(key); (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]).forEach((x) => p.append(key, x)); });
  const setOne = (key: string, v: string) => update((p) => (v ? p.set(key, v) : p.delete(key)));
  const clear = () => setParams(new URLSearchParams(), { replace: true, preventScrollReset: true });

  const base = useMemo(() => (fixedCollection ? ALL.filter((d) => d.collection === fixedCollection && (!fixedSub || d.sub === fixedSub)) : ALL), [fixedCollection, fixedSub]);
  const styleOpts = useMemo(() => allStyles.filter((s) => base.some((d) => d.styles.includes(s))), [base]);
  const paletteOpts = useMemo(() => allPalettes.filter((pl) => base.some((d) => d.palette === pl || d.colourways.some((c) => c.palette === pl))), [base]);
  // Only useful when designs are priced differently.
  // The type filter only matters while generated samples and portfolio designs are mixed.
  const hasSamples = base.some((d) => d.kind !== 'portfolio') && base.some((d) => d.kind === 'portfolio');
  // Only offer price limits that actually split the designs (otherwise the filter stays hidden).
  const priceSteps = useMemo(() => {
    if (!site.pricing.showPrices) return [];
    const froms = base.map((d) => priceFrom(d) ?? Infinity);
    return [50, 100, 150, 250].filter((v) => froms.some((f) => f <= v) && froms.some((f) => f > v));
  }, [base]);
  const pricesOn = priceSteps.length > 0;

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let out = base.filter((d: Design) =>
      (!occasion || d.collection === occasion) &&
      (!needle || d.name.toLowerCase().includes(needle) || d.code.toLowerCase().includes(needle) || d.occasion.toLowerCase().includes(needle) || (d.theme ?? '').toLowerCase().includes(needle)) &&
      (!styles.length || styles.every((s) => d.styles.includes(s))) &&
      (!palettes.length || palettes.some((pl) => d.palette === pl || d.colourways.some((c) => c.palette === pl))) &&
      (!format || d.formats.includes(format as Design['formats'][number])) &&
      (!type || (type === 'portfolio' ? d.kind === 'portfolio' : d.kind !== 'portfolio')) &&
      (!maxPrice || (priceFrom(d) ?? Infinity) <= Number(maxPrice)));
    if (sort === 'newest') out = out.slice().sort((a, b) => b.added.localeCompare(a.added) || b.order - a.order);
    else if (sort === 'name') out = out.slice().sort((a, b) => a.name.localeCompare(b.name));
    else out = out.slice().sort((a, b) => Number(b.featured) - Number(a.featured));
    return out;
  }, [base, q, occasion, styles, palettes, format, type, maxPrice, sort]);

  const active = (occasion && !fixedCollection ? 1 : 0) + styles.length + palettes.length + (format ? 1 : 0) + (type ? 1 : 0) + (maxPrice ? 1 : 0);
  // Grouped under sub-category headings only while the whole category is shown (no search, filter or other sort).
  const groups = grouped && fixedCollection && !active && !q.trim() && sort === 'featured' ? subGroups(fixedCollection, list) : [];

  const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <fieldset className="border-t border-line pt-5">
      <legend className="eyebrow mb-3 float-left w-full">{title}</legend>
      <div className="clear-both flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );

  const filters = (
    <div className="space-y-6">
      {!fixedCollection && (
        <Group title="Occasion">
          {collections.map((c) => <button key={c.slug} type="button" className="chip" aria-pressed={occasion === c.slug} onClick={() => setOne('occasion', occasion === c.slug ? '' : c.slug)}>{c.name}</button>)}
        </Group>
      )}
      <Group title="Design style">
        {styleOpts.map((s) => <button key={s} type="button" className="chip" aria-pressed={styles.includes(s)} onClick={() => toggle('style', s)}>{s}</button>)}
      </Group>
      <Group title="Colour palette">
        {paletteOpts.map((pl) => <button key={pl} type="button" className="chip" aria-pressed={palettes.includes(pl)} onClick={() => toggle('palette', pl)}>{pl}</button>)}
      </Group>
      {hasSamples && <Group title="Design type">
        <button type="button" className="chip" aria-pressed={type === 'portfolio'} onClick={() => setOne('type', type === 'portfolio' ? '' : 'portfolio')}>Studio portfolio</button>
        <button type="button" className="chip" aria-pressed={type === 'sample'} onClick={() => setOne('type', type === 'sample' ? '' : 'sample')}>Catalogue samples</button>
      </Group>}
      <Group title="Format">
        <button type="button" className="chip" aria-pressed={format === 'video'} onClick={() => setOne('format', format === 'video' ? '' : 'video')}><Icon.film />Animated Video Invitation</button>
        <button type="button" className="chip" aria-pressed={format === 'static'} onClick={() => setOne('format', format === 'static' ? '' : 'static')}>Digital E-Card</button>
      </Group>
      {pricesOn && (
        <Group title="Price">
          {priceSteps.map((v) => <button key={v} type="button" className="chip" aria-pressed={maxPrice === String(v)} onClick={() => setOne('max', maxPrice === String(v) ? '' : String(v))}>Under {site.pricing.currency}{v}</button>)}
        </Group>
      )}
    </div>
  );

  return (
    <section className="container-x" aria-label="Designs">
      <div className="sticky top-16 z-30 -mx-4 border-b border-line bg-paper/95 px-4 py-4 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative flex-1 min-w-[180px] max-w-md">
            <span className="sr-only">Search by design name or code</span>
            <Icon.search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-taupe" />
            <input type="search" value={q} onChange={(e) => setOne('q', e.target.value)} placeholder="Search name or code, e.g. W01" className="field !pl-10 !py-2.5" />
          </label>
          <button type="button" onClick={() => setPanel(!panel)} aria-expanded={panel} aria-controls="filters" className="btn btn-outline !py-2.5 !px-4">Filters{active ? ` · ${active}` : ''}</button>
          <label className="flex items-center gap-2 text-[0.75rem] uppercase tracking-[0.16em] text-ink-soft">
            <span className="hidden sm:inline">Sort</span>
            <select value={sort} onChange={(e) => setOne('sort', e.target.value === 'featured' ? '' : e.target.value)} className="field !w-auto !py-2.5 !pr-8 normal-case tracking-normal">
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="name">Name A–Z</option>
            </select>
          </label>
          <p className="ml-auto text-[0.8rem] text-ink-soft" aria-live="polite">{list.length} {list.length === 1 ? 'design' : 'designs'}</p>
        </div>
        <div id="filters" className={cx('grid transition-all duration-500', panel ? 'grid-rows-[1fr] opacity-100 mt-5' : 'grid-rows-[0fr] opacity-0')}>
          <div className="overflow-hidden">
            {filters}
            <div className="mt-6 flex gap-4 pb-1">
              <button type="button" onClick={() => setPanel(false)} className="btn btn-solid !py-2.5">Show {list.length} designs</button>
              {active > 0 && <button type="button" onClick={clear} className="btn btn-ghost">Clear all</button>}
            </div>
          </div>
        </div>
      </div>

      {groups.length ? (
        <div className="mt-10 space-y-16 sm:space-y-20" data-testid="sub-groups">
          {groups.map((g, gi) => (
            <section key={g.sub?.slug ?? 'more'} aria-labelledby={`grp-${g.sub?.slug ?? 'more'}`} data-sub={g.sub?.slug ?? ''}>
              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-line pb-4">
                <div>
                  <h2 id={`grp-${g.sub?.slug ?? 'more'}`} className="font-serif text-[2rem] leading-none sm:text-[2.4rem]">{g.sub?.name ?? 'More designs'}</h2>
                  {g.sub?.intro && <p className="mt-2 max-w-xl text-[0.95rem] text-ink-soft">{g.sub.intro}</p>}
                </div>
                {g.sub && fixedCollection
                  ? <Link to={subPath(fixedCollection, g.sub.slug)} className="link-u inline-flex items-center gap-2 text-[0.75rem] uppercase tracking-[0.16em]">{g.designs.length} {g.designs.length === 1 ? 'design' : 'designs'} · View all<Icon.arrow className="size-4" /></Link>
                  : <p className="text-[0.75rem] uppercase tracking-[0.16em] text-ink-soft">{g.designs.length} {g.designs.length === 1 ? 'design' : 'designs'}</p>}
              </div>
              <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3 xl:grid-cols-4">
                {g.designs.map((d, i) => <ProductCard key={d.code} d={d} delay={(i % 4) * 70} priority={gi === 0 && i < 4} />)}
              </div>
            </section>
          ))}
        </div>
      ) : list.length ? (
        <div className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((d, i) => <ProductCard key={d.code} d={d} delay={(i % 4) * 70} priority={i < 4} />)}
        </div>
      ) : (
        <div className="py-24 text-center">
          <p className="font-serif text-3xl">No designs match those filters.</p>
          <p className="mt-3 text-ink-soft">Try removing a filter, or ask us for a custom design.</p>
          <button type="button" onClick={clear} className="btn btn-outline mt-8">Clear filters</button>
        </div>
      )}
    </section>
  );
}

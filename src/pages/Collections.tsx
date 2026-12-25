import { Link, useParams } from 'react-router-dom';
import { coverImage, designs, designsIn, designsInSub, subBySlug, subPath, subsOf } from '../data/catalogue';
import { collectionBySlug, collections, type Collection } from '../data/collections';
import { asset, cx } from '../lib/util';
import { useSeo } from '../lib/seo';
import Browser from '../components/Browser';
import { CollectionArt } from '../components/Cards';
import { CustomBand } from '../components/Sections';
import { Icon, Reveal } from '../components/ui';
import { Watermark } from '../components/Media';
import NotFound from './NotFound';

/** /collections — all designs with every filter. */
export function AllCollections() {
  useSeo({ title: 'Collections', description: `Browse ${designs.length} digital invitation designs across ${collections.length} occasions: weddings, engagements, birthdays, aqiqah and baby celebrations.`, path: '/collections' });
  return (
    <>
      <section className="container-x pt-10 pb-14 lg:pt-16">
        <p className="eyebrow">The catalogue</p>
        <h1 className="mt-5 text-display max-w-4xl">All <em>collections</em></h1>
        <p className="mt-6 max-w-xl text-[1.05rem] text-ink-soft">{designs.length} original designs across {collections.length} occasions. Every design comes as a Digital E-Card or an Animated Video Invitation, and can be personalised.</p>
      </section>
      <section className="container-x pb-16">
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
          {collections.map((c) => {
            return (
              <Link key={c.slug} to={`/collections/${c.slug}`} className="group w-36 shrink-0 snap-start lg:w-auto">
                <CollectionArt c={c} className="aspect-[4/5]" />
                <p className="mt-2.5 font-serif text-[1.15rem] leading-tight">{c.name}</p>
                <p className="text-[0.7rem] tracking-[0.16em] text-ink-soft">{designsIn(c.slug).length} DESIGNS</p>
              </Link>
            );
          })}
        </div>
      </section>
      <Browser />
    </>
  );
}

/** /collections/:slug — one occasion. */
export function CollectionPage() {
  const { slug = '' } = useParams();
  const c = collectionBySlug(slug);
  const list = designsIn(slug);
  useSeo({ title: c ? `${c.name} Invitations` : 'Not found', description: c ? `${c.intro} ${list.length} digital ${c.name.toLowerCase()} invitation designs, available as Digital E-Cards and Animated Video Invitations.` : 'Collection not found', path: `/collections/${slug}`, image: (() => { const cv = list.find((d) => d.code === c?.cover); return cv ? coverImage(cv) : undefined; })() });
  if (!c) return <NotFound />;
  const idx = collections.indexOf(c);
  const next = collections[(idx + 1) % collections.length];
  return (
    <>
      <section className="container-x grid gap-10 pt-8 pb-16 md:grid-cols-12 md:items-end lg:pt-12">
        <div className="md:col-span-6 hero-seq">
          <nav aria-label="Breadcrumb" className="text-[0.75rem] uppercase tracking-[0.18em] text-ink-soft"><Link to="/collections" className="link-u">Collections</Link> <span className="mx-2">/</span> {c.name}</nav>
          <h1 className="mt-6 text-display">{c.name}</h1>
          <p className="mt-6 max-w-lg text-[1.08rem] text-ink-soft">{c.intro}</p>
          <p className="mt-8 eyebrow">{String(list.length).padStart(2, '0')} designs · {c.covers.join(' · ')}</p>
        </div>
        <div className="md:col-span-6">
          <Reveal img className="relative aspect-[16/11] overflow-hidden bg-cream">
            <CollectionArt c={c} mockup={2} className="absolute inset-0" eager />
          </Reveal>
        </div>
      </section>
      <SubNav c={c} />
      <Browser fixedCollection={slug} grouped />
      <section className="container-x mt-24">
        <div className="flex flex-wrap items-end justify-between gap-6 border-t border-line pt-10">
          <div>
            <p className="eyebrow">Next collection</p>
            <Link to={`/collections/${next.slug}`} className="group mt-3 inline-flex items-center gap-4 font-serif text-[2.4rem] sm:text-[3.2rem]"><span className="link-u">{next.name}</span><Icon.arrow className="size-6 transition group-hover:translate-x-1" /></Link>
          </div>
          <Link to={`/collections/${next.slug}`} className="group hidden w-44 sm:block" aria-label={`${next.name} collection`}><CollectionArt c={next} className="aspect-[4/5]" /></Link>
        </div>
      </section>
      <div className="mt-24"><CustomBand /></div>
    </>
  );
}

/** Buttons to a category's sub-categories (All · Floral · Fairy Tale…). Scrolls sideways on phones. */
function SubNav({ c, current }: { c: Collection; current?: string }) {
  const subs = subsOf(c.slug).map((s) => ({ s, n: designsInSub(c.slug, s.slug).length })).filter((x) => x.n || x.s.slug === current);
  if (!subs.length) return null;
  const cls = (on: boolean) => cx('chip shrink-0 !min-h-10 snap-start', on && '!border-ink !bg-ink !text-paper');
  return (
    <nav aria-label={`${c.name} sub-categories`} className="container-x mb-6" data-testid="sub-nav">
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0">
        <li className="shrink-0"><Link to={`/collections/${c.slug}`} className={cls(!current)} aria-current={!current ? 'page' : undefined}>All {c.name}</Link></li>
        {subs.map(({ s, n }) => (
          <li key={s.slug} className="shrink-0"><Link to={subPath(c.slug, s.slug)} className={cls(current === s.slug)} aria-current={current === s.slug ? 'page' : undefined}>{s.name} <span className="opacity-60">{n}</span></Link></li>
        ))}
      </ul>
    </nav>
  );
}

/** /collections/:slug/:sub — one sub-category, e.g. Wedding → Fairy Tale. */
export function SubCategoryPage() {
  const { slug = '', sub: subSlug = '' } = useParams();
  const c = collectionBySlug(slug);
  const sub = c ? subBySlug(slug, subSlug) : undefined;
  const list = sub ? designsInSub(slug, sub.slug) : [];
  useSeo({
    title: c && sub ? `${sub.name} ${c.name} Invitations` : 'Not found',
    description: c && sub ? `${sub.intro ? sub.intro + ' ' : ''}${list.length} digital ${c.name.toLowerCase()} invitation design${list.length === 1 ? '' : 's'} in ${sub.name}, available as Digital E-Cards and Animated Video Invitations.` : 'Collection not found',
    path: `/collections/${slug}/${subSlug}`, image: list[0] ? coverImage(list[0]) : undefined,
  });
  if (!c || !sub) return <NotFound />;
  const siblings = subsOf(slug).filter((s) => designsInSub(slug, s.slug).length);
  const next = siblings.length > 1 ? siblings[(siblings.findIndex((s) => s.slug === sub.slug) + 1) % siblings.length] : null;
  return (
    <>
      <section className="container-x pt-8 pb-10 lg:pt-12">
        <nav aria-label="Breadcrumb" className="text-[0.75rem] uppercase tracking-[0.18em] text-ink-soft">
          <Link to="/collections" className="link-u">Collections</Link> <span className="mx-2">/</span> <Link to={`/collections/${c.slug}`} className="link-u">{c.name}</Link> <span className="mx-2">/</span> {sub.name}
        </nav>
        <h1 className="mt-6 text-display">{sub.name}</h1>
        {sub.intro && <p className="mt-5 max-w-xl text-[1.08rem] text-ink-soft">{sub.intro}</p>}
        <p className="mt-6 eyebrow">{String(list.length).padStart(2, '0')} {list.length === 1 ? 'design' : 'designs'} · {c.name}</p>
      </section>
      <SubNav c={c} current={sub.slug} />
      {list.length ? <Browser fixedCollection={slug} fixedSub={sub.slug} /> : (
        <section className="container-x py-16 text-center">
          <p className="font-serif text-3xl">New designs coming soon.</p>
          <p className="mt-3 text-ink-soft">Browse all {c.name.toLowerCase()} designs, or ask us for a custom design.</p>
          <Link to={`/collections/${c.slug}`} className="btn btn-outline mt-8">All {c.name}</Link>
        </section>
      )}
      {next && (
        <section className="container-x mt-24">
          <div className="flex flex-wrap items-end justify-between gap-6 border-t border-line pt-10">
            <div>
              <p className="eyebrow">More {c.name.toLowerCase()}</p>
              <Link to={subPath(c.slug, next.slug)} className="group mt-3 inline-flex items-center gap-4 font-serif text-[2.4rem] sm:text-[3.2rem]"><span className="link-u">{next.name}</span><Icon.arrow className="size-6 transition group-hover:translate-x-1" /></Link>
            </div>
            {(() => { const d = designsInSub(c.slug, next.slug)[0]; const t = d?.mockups[0]?.thumb ?? d?.colourways[0]?.thumb; return t ? (
              <Link to={subPath(c.slug, next.slug)} className="group hidden w-44 sm:block" aria-label={`${next.name} designs`}>
                <div className="relative aspect-[4/5] overflow-hidden bg-cream"><img src={asset(t)} alt="" loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-[1400ms] group-hover:scale-[1.04]" /><Watermark /></div>
              </Link>) : null; })()}
          </div>
        </section>
      )}
      <div className="mt-24"><CustomBand /></div>
    </>
  );
}

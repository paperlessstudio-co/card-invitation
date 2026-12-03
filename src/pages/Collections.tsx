import { Link, useParams } from 'react-router-dom';
import { designs, designsIn } from '../data/catalogue';
import { collectionBySlug, collections } from '../data/collections';
import { asset } from '../lib/util';
import { useSeo } from '../lib/seo';
import Browser from '../components/Browser';
import { CustomBand } from '../components/Sections';
import { Icon, Reveal } from '../components/ui';
import NotFound from './NotFound';

/** /collections — all designs with every filter. */
export function AllCollections() {
  useSeo({ title: 'Collections', description: `Browse ${designs.length} digital invitation designs across ${collections.length} occasions: weddings, engagements, birthdays, aqiqah, bridal events, graduations, corporate, festive and more.`, path: '/collections' });
  return (
    <>
      <section className="container-x pt-10 pb-14 lg:pt-16">
        <p className="eyebrow">The catalogue</p>
        <h1 className="mt-5 text-display max-w-4xl">All <em>collections</em></h1>
        <p className="mt-6 max-w-xl text-[1.05rem] text-ink-soft">{designs.length} original designs across {collections.length} occasions. Every design comes as a static card or an animated video, and can be personalised.</p>
      </section>
      <section className="container-x pb-16">
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-9 lg:overflow-visible lg:px-0">
          {collections.map((c) => {
            const cover = designs.find((d) => d.code === c.cover)!;
            return (
              <Link key={c.slug} to={`/collections/${c.slug}`} className="group w-36 shrink-0 snap-start lg:w-auto">
                <div className="aspect-[4/5] overflow-hidden bg-cream"><img src={asset(cover.mockups[0].thumb)} alt="" loading="lazy" className="size-full object-cover transition duration-700 group-hover:scale-105" /></div>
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
  useSeo({ title: c ? `${c.name} Invitations` : 'Not found', description: c ? `${c.intro} ${list.length} digital ${c.name.toLowerCase()} invitation designs, available as static cards and animated videos.` : 'Collection not found', path: `/collections/${slug}`, image: list.find((d) => d.code === c?.cover)?.mockups[0]?.image });
  if (!c) return <NotFound />;
  const cover = list.find((d) => d.code === c.cover) ?? list[0];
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
            {cover && <img src={asset(cover.mockups[2].image)} alt={`${c.name} invitation detail`} className="size-full object-cover" fetchPriority="high" />}
          </Reveal>
        </div>
      </section>
      <Browser fixedCollection={slug} />
      <section className="container-x mt-24">
        <div className="flex flex-wrap items-end justify-between gap-6 border-t border-line pt-10">
          <div>
            <p className="eyebrow">Next collection</p>
            <Link to={`/collections/${next.slug}`} className="group mt-3 inline-flex items-center gap-4 font-serif text-[2.4rem] sm:text-[3.2rem]"><span className="link-u">{next.name}</span><Icon.arrow className="size-6 transition group-hover:translate-x-1" /></Link>
          </div>
          <Link to={`/collections/${next.slug}`} className="hidden w-44 sm:block"><img src={asset(designs.find((d) => d.code === next.cover)!.mockups[0].thumb)} alt={`${next.name} collection`} loading="lazy" className="w-full aspect-[4/5] object-cover" /></Link>
        </div>
      </section>
      <div className="mt-24"><CustomBand /></div>
    </>
  );
}

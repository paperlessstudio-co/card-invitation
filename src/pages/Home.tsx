import { Link } from 'react-router-dom';
import { site } from '../config/site';
import { designs, featured, pick, portfolio } from '../data/catalogue';
import { collections } from '../data/collections';
import { asset } from '../lib/util';
import { useSeo } from '../lib/seo';
import { ArtFan, CollectionCard, ProductCard } from '../components/Cards';
import { AmbientVideo } from '../components/Media';
import { CustomBand, PricingTeaser, Steps } from '../components/Sections';
import { Icon, Reveal, SectionHeading } from '../components/ui';

function Hero() {
  // Your own designs lead the homepage; falls back to whatever portfolio pieces exist.
  const hero = [...pick('W01', 'E04', 'E01'), ...portfolio].filter((d, i, all) => all.indexOf(d) === i);
  const heroVideo = pick('E04')[0] ?? portfolio.find((d) => d.video);
  return (
    <section className="relative overflow-hidden">
      <div className="container-x grid gap-12 pb-20 pt-8 lg:grid-cols-12 lg:gap-8 lg:pb-28 lg:pt-14">
        <div className="hero-seq lg:col-span-5 lg:pt-16 relative z-10">
          <p className="eyebrow">Digital invitation studio · {site.location}</p>
          <h1 className="mt-6 text-display">Thoughtfully designed invitations for <em className="italic text-mocha">life’s special</em> moments.</h1>
          <p className="mt-7 max-w-md text-[1.08rem] text-ink-soft">Discover a curated collection of digital invitations, thoughtfully designed to make every celebration feel a little more special.</p>
          <div className="mt-10 flex flex-wrap items-center gap-5">
            <Link to="/collections" className="btn btn-solid">Explore Collections <Icon.arrow /></Link>
            <Link to="/how-to-order" className="btn btn-ghost">How ordering works</Link>
          </div>
          <dl className="mt-14 grid max-w-md grid-cols-3 gap-6 border-t border-line pt-6">
            <div><dt className="eyebrow !tracking-[0.2em]">Designs</dt><dd className="mt-1 font-serif text-3xl">{designs.length}</dd></div>
            <div><dt className="eyebrow !tracking-[0.2em]">Occasions</dt><dd className="mt-1 font-serif text-3xl">{collections.length}</dd></div>
            <div><dt className="eyebrow !tracking-[0.2em]">Formats</dt><dd className="mt-1 font-serif text-3xl">Static &amp; video</dd></div>
          </dl>
        </div>
        <div className="relative lg:col-span-7 h-[520px] xs:h-[600px] sm:h-[700px] lg:h-[780px]">
          {hero[0] && (
            <Reveal img className="absolute right-0 top-0 w-[46%] sm:w-[40%] z-10">
              <img src={asset(hero[0].colourways[0].image)} alt={`${hero[0].name} invitation`} width={1080} height={1920} fetchPriority="high" className="w-full drop-shadow-[0_30px_40px_rgba(40,25,15,.35)]" />
            </Reveal>
          )}
          {heroVideo?.video && (
            <Reveal img delay={250} className="absolute left-0 top-[8%] w-[40%] sm:w-[34%] z-20 shadow-[0_30px_60px_-20px_rgba(40,25,15,.5)]">
              <AmbientVideo src={heroVideo.video.src} poster={heroVideo.video.poster} className="w-full aspect-[9/16] object-cover bg-cream" label={`${heroVideo.name} animated invitation`} />
            </Reveal>
          )}
          {hero[2] && (
            <Reveal img delay={450} className="absolute bottom-0 left-[36%] sm:left-[38%] w-[30%] sm:w-[26%] z-30">
              <img src={asset(hero[2].colourways[0].thumb)} alt={`${hero[2].name} invitation`} width={540} height={960} className="w-full drop-shadow-[0_24px_32px_rgba(40,25,15,.4)]" />
            </Reveal>
          )}
          <p className="absolute bottom-4 left-0 z-40 hidden sm:block font-script text-[2.5rem] leading-[1.05] text-mocha -rotate-6">Your moments,<br />beautifully invited.</p>
        </div>
      </div>
    </section>
  );
}

function Featured() {
  const order = ['wedding', 'engagement', 'birthday', 'baby-family'];
  const big = collections.filter((c) => order.includes(c.slug));
  const rest = collections.filter((c) => !order.includes(c.slug));
  return (
    <section className="container-x py-20 lg:py-28">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading eyebrow="The collections" title={<>An invitation for <em>every occasion</em></>} intro="Nine curated collections, each with its own mood — from reverent walimatulurus to confetti-filled birthdays." />
        <Reveal><Link to="/collections" className="btn btn-ghost">View all collections <Icon.arrow /></Link></Reveal>
      </div>
      <div className="mt-14 grid gap-5 sm:gap-6 md:grid-cols-12">
        <div className="md:col-span-7"><CollectionCard c={big[0]} size="lg" /></div>
        <div className="grid gap-5 sm:gap-6 md:col-span-5 md:mt-24 sm:grid-cols-2 md:grid-cols-1">
          <CollectionCard c={big[1]} delay={120} />
        </div>
        <div className="md:col-span-4 md:-mt-10"><CollectionCard c={big[2]} delay={60} /></div>
        <div className="md:col-span-4 md:mt-12"><CollectionCard c={big[3]} delay={140} /></div>
        <div className="md:col-span-4"><CollectionCard c={rest[0]} delay={220} /></div>
      </div>
      <Reveal className="mt-14">
        <ul className="flex flex-wrap gap-x-8 gap-y-3 border-t border-line pt-8">
          {rest.slice(1).map((c) => (
            <li key={c.slug}><Link to={`/collections/${c.slug}`} className="group inline-flex items-baseline gap-3 font-serif text-[1.6rem] sm:text-[2rem]"><span className="link-u">{c.name}</span><Icon.arrow className="opacity-40 transition group-hover:translate-x-1 group-hover:opacity-100" /></Link></li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}

function Portfolio() {
  if (!portfolio.length) return null;
  return (
    <section className="container-x py-20 lg:py-28">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading eyebrow="From the studio" title={<>Recently <em>completed</em></>} intro="Completed invitations designed in the studio — each one can be personalised with your own names, date and venue." />
        <Reveal><Link to="/collections?type=portfolio" className="btn btn-ghost">View the portfolio <Icon.arrow /></Link></Reveal>
      </div>
      <div className="mt-14 grid grid-cols-2 gap-x-4 gap-y-12 sm:grid-cols-3 sm:gap-x-6">
        {portfolio.map((d, i) => <ProductCard key={d.code} d={d} delay={(i % 3) * 80} />)}
      </div>
    </section>
  );
}

function Bestsellers() {
  return (
    <section className="bg-ivory py-20 lg:py-28">
      <div className="container-x">
        <SectionHeading eyebrow="Studio favourites" title={<>Featured <em>designs</em></>} intro="A few pieces we keep coming back to. Every design is available as a static card and an animated video." />
        <div className="mt-14 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
          {featured.slice(0, 8).map((d, i) => <ProductCard key={d.code} d={d} delay={(i % 4) * 80} />)}
        </div>
        <Reveal className="mt-14 text-center"><Link to="/collections" className="btn btn-outline">Browse all {designs.length} designs</Link></Reveal>
      </div>
    </section>
  );
}

function Studio() {
  const art = pick('W02', 'E02', 'E03');
  return (
    <section className="container-x grid items-center gap-14 py-24 md:grid-cols-12 lg:py-32">
      <Reveal img className="md:col-span-5"><ArtFan items={art.length ? art : portfolio} className="aspect-[4/5]" /></Reveal>
      <div className="md:col-span-6 md:col-start-7">
        <p className="eyebrow mb-5">The studio</p>
        <Reveal as="h2" className="text-h1">A little studio for <em>meaningful</em> moments.</Reveal>
        <Reveal as="p" delay={100} className="mt-7 text-[1.08rem] text-ink-soft max-w-lg">A little studio creating thoughtful digital invitations for meaningful moments. From intimate celebrations to grand occasions, every design is created with care, creativity and attention to detail.</Reveal>
        <Reveal delay={180}><p className="mt-6 font-script text-[2.4rem] text-mocha">— {site.name}</p></Reveal>
        <Reveal delay={240} className="mt-8"><Link to="/about" className="btn btn-ghost">More about us <Icon.arrow /></Link></Reveal>
      </div>
    </section>
  );
}

export default function Home() {
  useSeo({ description: `${site.name} — curated digital wedding, engagement, birthday, aqiqah, Hari Raya and event invitations. Static cards and animated video invitations, personalised and ordered by message.`, path: '/' });
  return (
    <>
      <Hero />
      <Featured />
      <Portfolio />
      <Bestsellers />
      <Studio />
      <section className="container-x pb-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow="How it works" title={<>Four simple <em>steps</em></>} />
          <Reveal><Link to="/how-to-order" className="btn btn-ghost">Ordering details <Icon.arrow /></Link></Reveal>
        </div>
        <div className="mt-12"><Steps /></div>
      </section>
      <PricingTeaser />
      <CustomBand />
    </>
  );
}

import { Link } from 'react-router-dom';
import { site } from '../config/site';
import { byCode, designPath, reviews } from '../data/catalogue';
import { collectionBySlug, collections } from '../data/collections';
import { useSeo } from '../lib/seo';
import { Reveal } from '../components/ui';

/*
 * Homepage — quiet-luxury redesign (owner's brief, 2026-12-20).
 * Typography is the hero: no invitation pictures, previews or mockups on this page; customers meet the designs
 * once they open a collection. Everything links into the existing catalogue, which is unchanged.
 */

/** The occasions as the homepage names them, each pointing at its catalogue category (live list from the Studio Manager). */
const OCCASIONS: { label: string; slug: string; fallback?: string }[] = [
  { label: 'Wedding Invitations', slug: 'wedding' },
  { label: 'Engagement Invitations', slug: 'engagement' },
  { label: 'Birthday Invitations', slug: 'birthday' },
  { label: 'Aqiqah & Celebrations', slug: 'baby-family' },
  // No "Special Occasions" category yet: until the studio creates one (slug special-occasions), this asks for a custom design.
  { label: 'Other Special Occasions', slug: 'special-occasions', fallback: '/custom-design' },
];

function occasionRows() {
  const row = (o: (typeof OCCASIONS)[number]) => (collectionBySlug(o.slug) ? [{ label: o.label, to: `/collections/${o.slug}` }] : o.fallback ? [{ label: o.label, to: o.fallback }] : []);
  const named = new Set(OCCASIONS.map((o) => o.slug));
  // Any other category the studio adds later still gets a row, before "Other Special Occasions".
  const extra = collections.filter((c) => !named.has(c.slug)).map((c) => ({ label: c.name, to: `/collections/${c.slug}` }));
  return [...OCCASIONS.slice(0, -1).flatMap(row), ...extra, ...row(OCCASIONS[OCCASIONS.length - 1])];
}

/** A fine champagne ribbon line that draws itself in once (decoration only). */
function Ribbon({ className = '', d1, d2 }: { className?: string; d1: string; d2?: string }) {
  return (
    <svg viewBox="0 0 1440 600" preserveAspectRatio="none" fill="none" aria-hidden className={className}>
      <g className="ribbon-drift">
        <path d={d1} className="ribbon-draw" stroke="var(--color-lux-nude)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        {d2 && <path d={d2} className="ribbon-draw" stroke="var(--color-lux-champagne)" strokeWidth="1" vectorEffect="non-scaling-stroke" style={{ animationDelay: '.6s' }} />}
      </g>
    </svg>
  );
}

const Bow = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 64 34" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden className={className}>
    <path d="M32 15C22 2 4 2 6 12c2 8 18 6 26 3Z" /><path d="M32 15c10-13 28-13 26-3-2 8-18 6-26 3Z" />
    <path d="M30 16c-4 6-10 12-16 17" /><path d="M34 16c4 6 10 12 16 17" />
    <circle cx="32" cy="15" r="2.2" fill="currentColor" stroke="none" />
  </svg>
);

const Sparkle = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 12 12" fill="currentColor" aria-hidden className={className}><path d="M6 0 7 5l5 1-5 1-1 5-1-5-5-1 5-1Z" /></svg>
);

const Arrow = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 28 10" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden className={className}><path d="M0 5h27M23 1l4 4-4 4" /></svg>
);

function Hero() {
  return (
    <section className="relative overflow-hidden px-6 pb-24 pt-20 text-center sm:pb-32 sm:pt-28 lg:pb-40 lg:pt-36" data-testid="home-hero">
      <Ribbon className="pointer-events-none absolute inset-x-0 top-[17%] h-[33%] w-full sm:top-[18%] sm:h-[52%]"
        d1="M-20 470C220 360 330 560 520 450S820 250 960 360s290 160 500-30" d2="M-20 490C230 380 340 580 528 470S826 270 966 380s290 160 494-28" />
      <div className="hero-seq relative mx-auto flex max-w-5xl flex-col items-center">
        <Bow className="h-7 w-[52px] text-lux-taupe sm:h-[34px] sm:w-16" />
        <p className="lux-label mt-7 sm:mt-9"><span className="hidden sm:inline">Paperless Studio · </span>Digital invitations</p>
        <h1 className="mt-7 font-display text-[3.6rem] font-light leading-[1] tracking-[-0.01em] text-espresso xs:text-[4rem] sm:mt-10 sm:text-[5.6rem] lg:text-[8.25rem] lg:leading-[0.98] lg:tracking-[-0.015em]">
          Your moments,<br /><em className="font-light text-[#8a7462]">beautifully invited.</em>
        </h1>
        <p className="mt-8 max-w-[22rem] font-body text-[1rem] font-light leading-[1.75] text-lux-soft sm:mt-11 sm:max-w-[32rem] sm:text-[1.125rem]">Thoughtfully designed digital invitations for life’s most meaningful celebrations.</p>
        <Link to="/collections" className="lux-btn lux-btn-solid mt-10 w-full max-w-[20rem] sm:mt-13 sm:w-auto sm:max-w-none">Explore Collection</Link>
        <p className="lux-label mt-9 whitespace-nowrap max-sm:!text-[0.625rem] max-sm:!tracking-[0.2em] sm:mt-11">Wedding · Engagement · Celebrations</p>
      </div>
    </section>
  );
}

function Introduction() {
  return (
    <section className="flex flex-col items-center px-7 pb-24 pt-4 text-center sm:pb-36 sm:pt-8">
      <Reveal className="flex items-center gap-4 text-lux-taupe" >
        <span className="h-px w-14 bg-lux-nude sm:w-24" /><Sparkle className="size-2.5 sm:size-3" /><span className="h-px w-14 bg-lux-nude sm:w-24" />
      </Reveal>
      <Reveal as="h2" className="mt-8 font-display text-[2.5rem] font-normal leading-[1.1] text-espresso sm:mt-10 sm:text-[3.75rem]">An Invitation <em className="font-light">to Remember</em></Reveal>
      <Reveal as="p" delay={120} className="mt-6 max-w-[37.5rem] font-body text-[0.97rem] font-light leading-[1.85] text-lux-soft sm:mt-8 sm:text-[1.0625rem]">
        Every celebration deserves a beautiful beginning. At Paperless Studio, we create thoughtfully designed digital invitations that bring your special moments to life.
      </Reveal>
    </section>
  );
}

function Collections() {
  const rows = occasionRows();
  return (
    <section id="collections" className="scroll-mt-20 bg-white px-6 py-20 sm:px-10 sm:py-32" data-testid="home-collections">
      <div className="mx-auto max-w-[69rem]">
        <Reveal className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
          <div>
            <p className="lux-label">The collections</p>
            <h2 className="mt-4 font-display text-[2.6rem] font-normal leading-[1.06] text-espresso sm:mt-5 sm:text-[3.75rem]">Our Collections</h2>
          </div>
          <p className="max-w-[21rem] font-body text-[0.95rem] font-light leading-[1.75] text-lux-soft">Choose an occasion to discover the designs made for it.</p>
        </Reveal>
        <nav aria-label="Collections" className="mt-10 border-t border-lux-nude sm:mt-16">
          <ul>
            {rows.map((r, i) => (
              <Reveal as="li" key={r.to + r.label} delay={i * 70} className="border-b border-lux-champagne">
                <Link to={r.to} className="lux-row grid min-h-[4.75rem] grid-cols-[2.4rem_1fr_auto] items-center gap-2 py-3 text-espresso sm:grid-cols-[5.6rem_1fr_auto] sm:py-8">
                  <span className="font-body text-[0.6875rem] font-medium tracking-[0.22em] text-lux-label">{String(i + 1).padStart(2, '0')}</span>
                  <span className="lux-row-name font-display text-[1.7rem] font-normal leading-[1.15] sm:text-[2.9rem] sm:font-light">{r.label}</span>
                  <span className="flex items-center gap-3.5 lux-nav !text-lux-label"><span className="hidden sm:inline">View</span><Arrow className="lux-row-arrow h-2.5 w-5 text-espresso sm:w-7" /></span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </nav>
        <Reveal className="mt-10 text-center sm:mt-14">
          <Link to="/collections" className="lux-nav border-b border-lux-taupe pb-1 hover:border-espresso">View all designs</Link>
        </Reveal>
      </div>
    </section>
  );
}

const FEATURES = [
  { n: '01', title: 'Thoughtfully Designed', text: 'Beautifully curated designs for your special occasions.', icon: <path d="M15 2 17 13l11 2-11 2-2 11-2-11-11-2 11-2Z" /> },
  { n: '02', title: 'Personalised for You', text: 'Make every invitation meaningful with personalised details.', icon: <><path d="m4 26 4-8L21 5l4 4-13 13Z" /><path d="m18 8 4 4M4 26l8-4" /></> },
  { n: '03', title: 'Digital & Convenient', text: 'Share your invitation effortlessly with family and friends.', icon: <><path d="M3 14 27 4l-7 23-6-10Z" /><path d="M14 17 27 4" /></> },
];

function Why() {
  return (
    <section className="px-7 py-20 sm:px-10 sm:py-36">
      <div className="mx-auto max-w-[74rem]">
        <Reveal as="p" className="lux-label text-center">Why Paperless Studio</Reveal>
        <div className="mt-11 grid sm:mt-[4.5rem] md:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.n} delay={i * 110}
              className={['border-b border-lux-champagne py-9 text-center max-md:first:pt-0 max-md:last:border-0 max-md:last:pb-0 md:border-b-0 md:py-2 md:text-left',
                i === 0 ? 'md:pr-12 md:border-r' : i === 1 ? 'md:px-12 md:border-r' : 'md:pl-12'].join(' ')}>
              <svg viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden className="mx-auto hidden size-[30px] text-lux-taupe md:mx-0 md:block">{f.icon}</svg>
              <p className="font-display text-[1.15rem] italic text-lux-label md:mt-7 md:text-[1.25rem]">{f.n}</p>
              <h3 className="mt-1.5 font-display text-[1.9rem] font-normal leading-[1.15] text-espresso md:mt-2 md:text-[2.1rem]">{f.title}</h3>
              <p className="mx-auto mt-3 max-w-[20rem] font-body text-[0.94rem] font-light leading-[1.8] text-lux-soft md:mx-0 md:mt-4">{f.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Customer reviews the studio approved in /admin → Reviews (text only; hidden while there are none). */
function Reviews() {
  const list = reviews.slice(0, 3);
  if (!list.length) return null;
  return (
    <section className="border-t border-lux-champagne px-7 py-20 sm:px-10 sm:py-28" data-testid="home-reviews">
      <div className="mx-auto max-w-[74rem]">
        <Reveal as="p" className="lux-label text-center">Kind words</Reveal>
        <div className="mt-11 grid gap-12 md:mt-16 md:grid-cols-3 md:gap-14">
          {list.map((r, i) => {
            const d = r.design ? byCode(r.design) : undefined;
            return (
              <Reveal key={r.id} delay={i * 100} className="text-center">
                <p className="text-[0.8rem] tracking-[0.3em] text-lux-taupe" aria-label={`${r.rating} out of 5 stars`}>{'★'.repeat(r.rating)}<span className="text-lux-champagne">{'★'.repeat(5 - r.rating)}</span></p>
                <blockquote className="mt-5 font-display text-[1.35rem] font-normal italic leading-[1.5] text-espresso">“{r.text}”</blockquote>
                <p className="mt-5 font-body text-[0.82rem] font-light text-lux-soft">— {r.name}{d && <> · <Link to={designPath(d)} className="underline decoration-lux-nude underline-offset-4 hover:text-espresso">{d.name}</Link></>}</p>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function FinalCall() {
  return (
    <section className="relative overflow-hidden bg-lux-champagne px-6 py-20 text-center sm:py-32">
      <Ribbon className="pointer-events-none absolute inset-x-0 top-[10%] h-[70%] w-full" d1="M-20 420C260 220 420 500 720 300s460-180 740 40" />
      <div className="relative flex flex-col items-center">
        <Reveal as="h2" className="font-display text-[2.75rem] font-light leading-[1.06] text-espresso sm:text-[4.5rem]">Let’s Make Your <br className="sm:hidden" /><em>Moments Special.</em></Reveal>
        <Reveal as="p" delay={100} className="mt-5 max-w-[18rem] font-body text-[0.97rem] font-light leading-[1.75] text-[#5e4d41] sm:mt-7 sm:max-w-none sm:text-[1.0625rem]">Find the perfect invitation for your next celebration.</Reveal>
        <Reveal delay={180} className="mt-9 w-full sm:mt-12 sm:w-auto">
          <Link to="/collections" className="lux-btn lux-btn-line w-full max-w-[20rem] sm:w-auto sm:max-w-none">Explore Our Designs</Link>
        </Reveal>
      </div>
    </section>
  );
}

export default function Home() {
  useSeo({ description: `${site.name} — curated digital wedding, engagement, birthday, aqiqah and baby invitations. Digital E-Cards and Animated Video Invitations, personalised and ordered by message.`, path: '/' });
  return (
    <div className="bg-lux-ivory font-body text-espresso">
      <Hero />
      <Introduction />
      <Collections />
      <Why />
      <Reviews />
      <FinalCall />
    </div>
  );
}

import { Link } from 'react-router-dom';
import { site } from '../config/site';
import { addonPrice, designs, hasOwnPrices, money, onPromo, packagePrice, pick, promoPrice, regularPrice, type Design, customPricing, designPackages, packages, addons, promotions, rsvpAddon } from '../data/catalogue';
import { asset, customOrderLink } from '../lib/util';
import { Icon, PromoTag, Reveal, SectionHeading } from './ui';
import { Watermark } from './Media';

/** Numbered ordering steps. */
export function Steps() {
  return (
    <ol className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
      {site.orderSteps.map((s, i) => (
        <Reveal as="li" key={s.title} delay={i * 90} className="bg-paper p-7 lg:p-9">
          <span className="font-serif text-[3.4rem] leading-none text-rose/80">{String(i + 1).padStart(2, '0')}</span>
          <h3 className="mt-6 font-serif text-[1.6rem] leading-tight">{s.title}</h3>
          <p className="mt-3 text-[0.95rem] text-ink-soft">{s.text}</p>
        </Reveal>
      ))}
    </ol>
  );
}

/** Custom design band. */
export function CustomBand() {
  const pickd = pick('E03', 'W01', 'E02');
  const c = customPricing;
  return (
    <section className="relative overflow-hidden bg-cream paper-grain" aria-labelledby="custom-band-title">
      <div className="container-x grid items-center gap-14 py-24 md:grid-cols-2 lg:py-32">
        <div>
          <p className="eyebrow mb-5">Custom invitations</p>
          <Reveal as="h2" className="text-h1"><span id="custom-band-title">Something a little <em className="italic">more personal?</em></span></Reveal>
          <Reveal as="p" delay={60} className="mt-5 font-serif text-[1.6rem] leading-tight text-mocha">Starting from {money(c.from)}</Reveal>
          <Reveal as="p" delay={100} className="mt-4 max-w-md text-[1.05rem] text-ink-soft">Create something unique for your special occasion. Share your reference — a theme, colour palette, or sample design you love.</Reveal>
          <Reveal as="ul" delay={140} className="mt-6 grid max-w-md gap-2 text-[0.95rem] sm:grid-cols-2">
            {site.pricing.custom.features.map((f) => <li key={f} className="flex gap-2.5"><span className="mt-[0.65em] size-1 shrink-0 rounded-full bg-rose" />{f}</li>)}
          </Reveal>
          <Reveal as="p" delay={170} className="mt-6 max-w-md border-l-2 border-rose pl-4 text-[0.9rem] text-ink-soft"><strong className="font-medium text-ink">{site.pricing.custom.rsvpNote}</strong> {`RSVP can be added for +${money(rsvpAddon.price)}.`}</Reveal>
          <Reveal delay={200} className="mt-8 flex flex-wrap gap-4">
            <Link to={customOrderLink()} className="btn btn-solid">Request Custom Design</Link>
            <Link to="/custom-design" className="btn btn-ghost">How it works</Link>
          </Reveal>
        </div>
        <div className="relative h-[420px] sm:h-[500px]">
          {pickd.map((d, i) => (
            <Reveal key={d.code} delay={i * 140} img className={['absolute left-0 top-10 w-[46%] rotate-[-5deg]', 'absolute left-[27%] top-0 z-10 w-[48%]', 'absolute right-0 top-16 w-[44%] rotate-[6deg]'][i]}>
              <img src={asset(d.colourways[0].thumb)} alt={`${d.name} invitation`} loading="lazy" className="w-full drop-shadow-[0_18px_24px_rgba(50,30,20,.25)]" />
              <Watermark />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Price list. Without `design` it shows the standard prices (site.ts); with `design` it shows that
 * design's own prices. Every number comes from packagePrice(), the single price lookup.
 */
export function PriceList({ withCustom = true, design }: { withCustom?: boolean; design?: Design }) {
  const p = { ...site.pricing, packages: design ? designPackages(design) : packages, addons: design ? addons.filter((a) => addonPrice(design, a.id) !== null) : addons };
  const priceOf = (id: string, standard: number) => (design ? packagePrice(design, id) : p.showPrices ? (promoPrice(id) ?? standard) : null);
  const promoOf = (id: string, standard: number) => (design ? onPromo(design, id) : p.showPrices && promoPrice(id) !== null && promoPrice(id)! < standard);
  const normalOf = (id: string, standard: number) => (design ? regularPrice(design, id) : standard);
  const allPromo = (id: string) => promotions.find((x) => x.scope === 'all' && (!x.packages.length || x.packages.includes(id)));
  const someOwn = !design && designs.some(hasOwnPrices);
  return (
    <div className="mx-auto max-w-3xl">
      <ul className="border-t border-line">
        {p.packages.map((pk, i) => {
          const pr = priceOf(pk.id, pk.price);
          return (
            <Reveal as="li" key={pk.id} delay={i * 80} className="grid grid-cols-[auto_1fr_auto] items-baseline gap-x-5 border-b border-line py-6 sm:gap-x-8">
              <span className="min-w-[1.6rem] text-[0.7rem] tracking-[0.2em] text-taupe">{String(i + 1).padStart(2, '0')}</span>
              <span>
                <span className="block font-serif text-[1.55rem] leading-tight sm:text-[1.9rem]">{pk.label}{promoOf(pk.id, pk.price) && (design ? <PromoTag d={design} id={pk.id} /> : <PromoTag>{allPromo(pk.id)?.badge}</PromoTag>)}</span>
                <span className="mt-1 block text-[0.9rem] text-ink-soft">{pk.text}{promoOf(pk.id, pk.price) && !design && <strong className="font-medium text-ink"> {allPromo(pk.id)?.name ?? 'Promo'}: {money(pr!)} for every design.</strong>}</span>
              </span>
              <span className="whitespace-nowrap font-serif text-[1.9rem] leading-none sm:text-[2.4rem]">{promoOf(pk.id, pk.price) && <s className="mr-2 font-sans text-[0.55em] opacity-60">{money(normalOf(pk.id, pk.price)!)}</s>}{pr !== null ? money(pr) : '—'}</span>
            </Reveal>
          );
        })}
        {p.addons.map((a) => {
          const pr = design ? addonPrice(design, a.id) : p.showPrices ? a.price : null;
          return (
            <Reveal as="li" key={a.id} className="grid grid-cols-[auto_1fr_auto] items-baseline gap-x-5 border-b border-line py-6 sm:gap-x-8">
              <span className="min-w-[1.6rem] text-[0.7rem] tracking-[0.2em] text-taupe">+</span>
              <span>
                <span className="block font-serif text-[1.55rem] leading-tight sm:text-[1.9rem]">{a.label} add-on</span>
                <span className="mt-1 block text-[0.9rem] text-ink-soft">{a.text}</span>
              </span>
              <span className="font-serif text-[1.9rem] leading-none sm:text-[2.4rem]">{pr !== null ? `+${money(pr)}` : '—'}</span>
            </Reveal>
          );
        })}
        {withCustom && (
          <Reveal as="li" className="grid grid-cols-[auto_1fr_auto] items-baseline gap-x-5 border-b border-line py-6 sm:gap-x-8">
            <span className="min-w-[1.6rem] text-[0.7rem] tracking-[0.2em] text-taupe">{String(p.packages.length + 1).padStart(2, '0')}</span>
            <span>
              <span className="block font-serif text-[1.55rem] leading-tight sm:text-[1.9rem]">{p.custom.label}</span>
              <span className="mt-1 block text-[0.9rem] text-ink-soft">{p.custom.text}</span>
              <span className="mt-1.5 block text-[0.84rem] text-ink"><strong className="font-medium">{p.custom.rsvpNote}</strong> <span className="text-ink-soft">{`RSVP can be added for +${money(rsvpAddon.price)}.`}</span></span>
            </span>
            <span className="text-right"><span className="block text-[0.62rem] uppercase tracking-[0.18em] text-ink-soft">Starting from</span><span className="font-serif text-[1.9rem] leading-none sm:text-[2.4rem]">{money(customPricing.from)}</span></span>
          </Reveal>
        )}
      </ul>
      {design && hasOwnPrices(design) && <p className="mt-6 text-center text-[0.85rem] text-ink-soft">Prices shown are for {design.code}, {design.name}.</p>}
      {someOwn && <p className="mt-6 text-center text-[0.85rem] text-ink-soft">{p.standardNote}</p>}
      <p className="mt-6 text-center text-[0.72rem] uppercase tracking-[0.32em] text-ink-soft">{p.note.split(' · ').join('  •  ')}</p>
      <p className="mt-2 text-center text-[0.85rem] text-ink-soft">Estimated completion: {site.processingTime} · Delivered through Google Drive</p>
    </div>
  );
}

const prepIcons = [
  <svg key="0" viewBox="0 0 32 32" className="size-8" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden><rect x="4" y="6" width="22" height="21" rx="2" /><path d="M4 12h22M10 3v6M20 3v6" /><circle cx="23" cy="23" r="5.5" fill="var(--color-paper)" /><path d="M23 20.5V23l1.8 1.4" /></svg>,
  <svg key="1" viewBox="0 0 32 32" className="size-8" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden><path d="M5 7h22v15H13l-6 5v-5H5z" /><path d="M16 18.5s-4.5-2.7-4.5-5.4a2.3 2.3 0 0 1 4.5-.8 2.3 2.3 0 0 1 4.5.8c0 2.7-4.5 5.4-4.5 5.4z" /></svg>,
  <svg key="2" viewBox="0 0 32 32" className="size-8" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden><path d="M16 4a12 12 0 1 0 0 24c1.6 0 2-1.2 1.4-2.4-.8-1.6.2-3.1 2-3.1H23a5 5 0 0 0 5-5C28 10.3 22.6 4 16 4z" /><circle cx="10" cy="14" r="1.6" /><circle cx="14" cy="9.5" r="1.6" /><circle cx="20" cy="9.5" r="1.6" /></svg>,
  <svg key="3" viewBox="0 0 32 32" className="size-8" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden><path d="M8 3h11l6 6v13M8 3v26h10M19 3v6h6" /><path d="M12 14h9M12 18h7" /><circle cx="24" cy="25" r="4.5" /><path d="M24 23v4M22 25h4" /></svg>,
];

/** What to prepare before ordering. */
export function WhatToPrepare() {
  return (
    <section className="container-x py-24">
      <SectionHeading align="center" eyebrow="Before you order" title={<>What to <em>prepare</em>?</>} intro="Here’s what you need to provide for us to start designing your digital invitation." />
      <div className="mt-14 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
        {site.whatToPrepare.map((g, i) => (
          <Reveal key={g.title} delay={i * 90} className="bg-paper p-7 lg:p-8">
            <div className="flex items-center justify-between text-mocha"><span className="font-serif text-[2.6rem] leading-none text-rose/80">{String(i + 1).padStart(2, '0')}</span>{prepIcons[i]}</div>
            <h3 className="mt-6 font-serif text-[1.55rem] leading-tight">{g.title}</h3>
            <ul className="mt-4 space-y-2 text-[0.92rem] text-ink-soft">
              {g.items.map((it) => <li key={it} className="flex gap-2.5"><span className="mt-[0.6em] size-1 shrink-0 rounded-full bg-rose" />{it}</li>)}
            </ul>
          </Reveal>
        ))}
      </div>
      <Reveal className="mx-auto mt-12 max-w-xl text-center">
        <p className="font-script text-[2.4rem] leading-tight text-mocha">Share all the details with us</p>
        <p className="mt-2 text-ink-soft">so we can create the perfect invitation for your special day.</p>
      </Reveal>
    </section>
  );
}

/** Terms & conditions + important note. */
export function TermsList() {
  return (
    <div>
      <ol className="grid gap-px bg-line md:grid-cols-2">
        {site.terms.map((t, i) => (
          <Reveal as="li" key={t.title} delay={(i % 2) * 90} className="flex gap-5 bg-paper p-7 lg:p-9">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-cream font-serif text-lg text-mocha">{String(i + 1).padStart(2, '0')}</span>
            <span><span className="block font-serif text-[1.55rem] leading-tight">{t.title}</span><span className="mt-2 block text-[0.95rem] text-ink-soft">{t.text}</span></span>
          </Reveal>
        ))}
      </ol>
      <Reveal className="mt-10 border border-rose/50 bg-blush/30 p-7 sm:p-9">
        <p className="flex items-center gap-3 font-sans text-[0.78rem] uppercase tracking-[0.32em] text-mocha"><span aria-hidden className="grid size-7 place-items-center rounded-full bg-mocha font-serif text-base normal-case tracking-normal text-paper">!</span>Important</p>
        <ul className="mt-5 space-y-2.5 text-[0.98rem]">
          {site.termsImportant.map((t) => <li key={t} className="flex gap-3"><span className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-mocha" />{t}</li>)}
        </ul>
      </Reveal>
      <p className="mt-10 text-center font-script text-[2.2rem] text-mocha">Thank you for your support ♡</p>
    </div>
  );
}

/** Compact pricing teaser used on the homepage. */
export function PricingTeaser() {
  return (
    <section className="bg-ivory py-24">
      <div className="container-x">
        <SectionHeading align="center" eyebrow="Price list" title={<>Simple, <em>honest</em> pricing</>} intro="Every design in the catalogue is available in any of these packages." />
        <div className="mt-12"><PriceList withCustom={false} /></div>
        <Reveal className="mt-10 flex flex-wrap justify-center gap-4"><Link to="/how-to-order" className="btn btn-outline">How to order <Icon.arrow /></Link><Link to="/terms" className="btn btn-ghost">Terms &amp; conditions</Link></Reveal>
      </div>
    </section>
  );
}

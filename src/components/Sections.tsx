import { Link } from 'react-router-dom';
import { site } from '../config/site';
import { designs } from '../data/catalogue';
import { asset, customLink } from '../lib/util';
import { Icon, Reveal, SectionHeading } from './ui';

/** Numbered ordering steps. */
export function Steps({ compact = false }: { compact?: boolean }) {
  return (
    <ol className={compact ? 'grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-5' : 'grid gap-px bg-line md:grid-cols-5'}>
      {site.orderSteps.map((s, i) => (
        <Reveal as="li" key={s.title} delay={i * 90} className="bg-paper p-7 lg:p-8">
          <span className="font-serif text-[3.4rem] leading-none text-rose/80">{String(i + 1).padStart(2, '0')}</span>
          <h3 className="mt-6 font-serif text-[1.45rem] leading-tight">{s.title}</h3>
          <p className="mt-3 text-[0.92rem] text-ink-soft">{s.text}</p>
        </Reveal>
      ))}
    </ol>
  );
}

/** "Something a little more personal?" custom design band. */
export function CustomBand() {
  const pick = ['WED-006', 'SPC-002', 'GRD-001'].map((c) => designs.find((d) => d.code === c)!).filter(Boolean);
  return (
    <section className="relative overflow-hidden bg-cream paper-grain">
      <div className="container-x grid items-center gap-14 py-24 md:grid-cols-2 lg:py-32">
        <div>
          <p className="eyebrow mb-5">Custom design</p>
          <Reveal as="h2" className="text-h1">Something a little <em className="italic">more personal?</em></Reveal>
          <Reveal as="p" delay={100} className="mt-6 max-w-md text-[1.05rem] text-ink-soft">Have a specific vision in mind? Share your references, preferred colours and ideas. We would love to create something that feels uniquely yours.</Reveal>
          <Reveal delay={200} className="mt-9 flex flex-wrap gap-4">
            <a href={customLink()} target="_blank" rel="noopener" className="btn btn-solid"><Icon.whatsapp />Request a Custom Design</a>
            <Link to="/custom-design" className="btn btn-ghost">How it works</Link>
          </Reveal>
        </div>
        <div className="relative h-[420px] sm:h-[500px]">
          {pick.map((d, i) => (
            <Reveal key={d.code} delay={i * 140} img className={['absolute left-0 top-10 w-[46%] rotate-[-5deg]', 'absolute left-[27%] top-0 z-10 w-[48%]', 'absolute right-0 top-16 w-[44%] rotate-[6deg]'][i]}>
              <img src={asset(d.colourways[0].thumb)} alt={`${d.name} invitation`} loading="lazy" className="w-full drop-shadow-[0_18px_24px_rgba(50,30,20,.25)]" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/** What customers can personalise. */
export function Customisation() {
  const items = ['Names & titles', 'Event date', 'Event time', 'Venue', 'Full address & map link', 'Invitation wording', 'Colour palette', 'Typography', 'Reference images', 'Decorative requests'];
  return (
    <section className="container-x py-24">
      <div className="grid gap-12 md:grid-cols-12">
        <div className="md:col-span-5">
          <SectionHeading eyebrow="Customisation" title={<>Every design is <em>made yours</em></>} intro="Each catalogue design is a starting point. Send us your details and we personalise the wording, colours and layout until it feels right." />
        </div>
        <div className="md:col-span-7">
          <ul className="grid grid-cols-1 gap-px bg-line xs:grid-cols-2">
            {items.map((it, i) => (
              <Reveal as="li" key={it} delay={i * 40} className="flex items-baseline gap-4 bg-paper px-5 py-4">
                <span className="text-[0.7rem] tracking-[0.2em] text-taupe">{String(i + 1).padStart(2, '0')}</span>
                <span className="font-serif text-[1.3rem]">{it}</span>
              </Reveal>
            ))}
          </ul>
          <Reveal className="mt-8 border-l-2 border-rose pl-5 text-ink-soft">
            <p><span className="font-script text-[1.6rem] text-mocha mr-1">Note</span> Have a design reference? Feel free to share it with us. We also welcome personalised design requests.</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/** Static vs Video vs Custom explanation. */
export function Deliverables({ className = '' }: { className?: string }) {
  const p = site.pricing;
  const price = (v: number | null) => (p.showPrices && v !== null ? `from ${p.currency}${v}` : null);
  const rows = [
    { k: 'static', title: p.static.label, text: 'A personalised digital invitation card delivered as a high-resolution image file — perfect for WhatsApp, Instagram and printing at home.', meta: p.static.note, price: price(p.static.from), time: site.turnaround.static },
    { k: 'video', title: p.video.label, text: 'An animated invitation video with motion graphics and elegant transitions — made for WhatsApp status, Reels and TikTok.', meta: p.video.note, price: price(p.video.from), time: site.turnaround.video },
    { k: 'custom', title: p.custom.label, text: 'A personalised invitation created from your references and preferences, from colours and illustration to layout.', meta: p.custom.note, price: price(p.custom.from), time: site.turnaround.custom },
  ];
  return (
    <div className={`grid gap-px bg-line md:grid-cols-3 ${className}`}>
      {rows.map((r, i) => (
        <Reveal key={r.k} delay={i * 100} className="bg-paper p-7 lg:p-9">
          <p className="eyebrow">{String(i + 1).padStart(2, '0')} · {r.meta}</p>
          <h3 className="mt-4 font-serif text-[1.9rem] leading-tight">{r.title}</h3>
          <p className="mt-3 text-[0.95rem] text-ink-soft">{r.text}</p>
          <p className="mt-6 text-[0.8rem] text-ink-soft"><span className="uppercase tracking-[0.18em] text-[0.68rem]">Turnaround</span> · {r.time}</p>
          <p className="mt-1 text-[0.9rem]">{r.price ?? 'Pricing shared on WhatsApp'}</p>
        </Reveal>
      ))}
    </div>
  );
}

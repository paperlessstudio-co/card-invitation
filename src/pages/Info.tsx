import { Link } from 'react-router-dom';
import { site } from '../config/site';
import { designs, money, pick, customPricing, rsvpAddon } from '../data/catalogue';
import { ArtFan } from '../components/Cards';
import { asset, customMessage, customOrderLink, helloMessage } from '../lib/util';
import { OrderButton } from '../components/Order';
import { useSeo } from '../lib/seo';
import { PriceList, Steps, TermsList, WhatToPrepare } from '../components/Sections';
import { Icon, KeepWords, Reveal, SectionHeading } from '../components/ui';
import { Watermark } from '../components/Media';

const byCode = (c: string) => designs.find((d) => d.code === c);

function PageHead({ eyebrow, title, intro }: { eyebrow: string; title: React.ReactNode; intro: string }) {
  return (
    <section className="container-x pt-10 pb-16 lg:pt-16 hero-seq">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-5 text-display max-w-4xl">{title}</h1>
      <p className="mt-6 max-w-xl text-[1.08rem] text-ink-soft">{intro}</p>
    </section>
  );
}

export function About() {
  useSeo({ title: 'About the studio', description: `${site.name} is a small Malaysian design studio creating original digital invitations — Digital E-Cards and Animated Video Invitations — for weddings, engagements, birthdays and every special moment.`, path: '/about' });
  const a = pick('W02', 'E04', 'W01'), kids = pick('A01', 'B02', 'A02'), c = byCode('FST-002');
  return (
    <>
      <PageHead eyebrow="About" title={<>A little studio, <em>a lot of care</em>.</>} intro="A little studio creating thoughtful digital invitations for meaningful moments. From intimate celebrations to grand occasions, every design is created with care, creativity and attention to detail." />
      <section className="container-x grid gap-6 md:grid-cols-12">
        <Reveal img className="md:col-span-7"><ArtFan items={a} className="aspect-[4/5] md:aspect-auto md:h-full md:min-h-[560px]" /></Reveal>
        <div className="md:col-span-5 grid gap-6">
          {kids.length > 0 && <Reveal img delay={120}><ArtFan items={kids} className="aspect-[4/3]" /></Reveal>}
          {c?.mockups[1] && <Reveal img delay={220} className="relative"><img src={asset(c.mockups[1].image)} alt={c.mockups[1].alt} className="w-full aspect-[4/3] object-cover" /><Watermark /></Reveal>}
          {!c?.mockups[1] && <ArtFan items={pick('E01', 'E03')} className="aspect-[4/3]" />}
        </div>
      </section>
      <section className="container-x grid gap-14 py-24 md:grid-cols-12">
        <div className="md:col-span-5"><SectionHeading eyebrow="Our approach" title={<>Designed like <em>paper</em>, delivered like a message.</>} /></div>
        <div className="md:col-span-6 md:col-start-7 space-y-6 text-[1.05rem] text-ink-soft">
          <Reveal as="p">We love the feeling of a beautifully made paper invitation — the weight of the card, the careful type, the little ribbon. Our designs bring that same care to the phone screen, where most invitations are opened today.</Reveal>
          <Reveal as="p" delay={80}>Every design in the catalogue is original: illustrated, typeset and animated in the studio. Each one has its own palette, its own typography and its own personality — never the same template in a different colour.</Reveal>
          <Reveal as="p" delay={160}>We design for Malaysian celebrations — walimatulurus, majlis pertunangan, birthdays, aqiqah, cukur jambul and gender reveals.</Reveal>
        </div>
      </section>
      <section className="bg-ivory py-20">
        <div className="container-x grid gap-px bg-line sm:grid-cols-3">
          {[['Original', 'Every illustration, layout and animation is made in-house.'], ['Personal', 'Wording, colours and details are tailored to your event.'], ['Shareable', 'Delivered as image and video files, ready for WhatsApp & social.']].map(([t, x], i) => (
            <Reveal key={t} delay={i * 100} className="bg-ivory p-8"><p className="font-script text-[2.6rem] text-mocha leading-none">{t}</p><p className="mt-4 text-ink-soft">{x}</p></Reveal>
          ))}
        </div>
      </section>
      <section className="container-x pt-24 text-center">
        <Reveal as="h2" className="text-h2">Ready to find your design?</Reveal>
        <Reveal delay={100} className="mt-8 flex flex-wrap justify-center gap-4"><Link to="/collections" className="btn btn-solid">Explore Collections <Icon.arrow /></Link><Link to="/contact" className="btn btn-outline">Contact us</Link></Reveal>
      </section>
    </>
  );
}

export function HowToOrder() {
  useSeo({ title: 'How to order', description: `How to order a digital invitation from ${site.name}: choose a design, pick a package, share your details, approve your preview and receive your final Digital E-Card or Animated Video Invitation.`, path: '/how-to-order' });
  const faqs = [
    ['How do I pay?', 'Place your order with the Order Now form. At the end you’ll see the exact amount and our DuitNow QR code: scan it with your banking or e-wallet app, pay, then upload your receipt. Your order is confirmed once we verify the payment. Full payment is required before the design process begins.'],
    ['How do I track my order?', 'Open Track Order (link at the bottom of every page) and enter your order number (PS-XXXXXX) and the phone number you used. Please save your order number and check back often: your draft, changes, approval and final files are all there.'],
    ['Will you send my draft by chat?', 'No. Your draft and every update appear on Track Order, and you approve or ask for changes there too. If something isn’t right or you’re stuck, message us on Threads with your order number.'],
    ['What do I need to send?', 'The order form asks for everything: design, package, colour theme and your event details. See “What to prepare” above to have it ready.'],
    ['How much is a custom design?', `Custom designs start from ${money(customPricing.packages.image)} (Digital E-Card), ${money(customPricing.packages.video)} (Animated Video Invitation) or ${money(customPricing.packages['video-image'])} (Digital Invitation Bundle). ${site.pricing.custom.rsvpNote} RSVP can be added for +${money(rsvpAddon.price)}. Send a free request and your quotation appears on Track Order; you pay only after you approve it.`],
    ['When will my draft be ready?', `Usually within ${site.draftTime} after your payment is confirmed, or within 24 hours with Express. Track Order shows the date your draft is expected, so you know when to check.`],
    ['How long does it take?', `Estimated completion is ${site.processingTime}.`],
    ['Can I change the wording or language?', 'Yes. Designs can be written in Bahasa Melayu, English or a mix of both, and the wording is fully customisable.'],
    ['How long do I have to check my draft?', 'You have 3 days from when your draft appears on Track Order to check every detail, then tap Approve draft or Request changes there. If we don’t hear from you within 3 days, the draft is taken as approved and we prepare your final files.'],
    ['How many revisions are included?', site.revisions],
    ['How will I receive my files?', 'Your download link appears on Track Order. Files are kept on Google Drive as high-quality image (JPG/PNG) and MP4 video files. Files are available for 7 days from the delivery date, so please download and save them within this period.'],
    ['Are the names on the designs real?', 'No — the names, dates and venues on our designs are sample details. Yours will be personalised with your own.'],
  ];
  return (
    <>
      <PageHead eyebrow="How to order" title={<>From browsing to <em>sending</em>, in four steps.</>} intro="Order online in a few minutes, then follow everything on Track Order: your draft, changes and final files. Need help? Message us on Threads." />
      <section className="container-x"><Steps /></section>
      <section className="bg-ivory py-24 mt-24">
        <div className="container-x">
          <SectionHeading align="center" eyebrow="Price list" title={<>Choose your <em>package</em></>} intro="Every design in the catalogue is available in any of these packages." />
          <div className="mt-12"><PriceList /></div>
        </div>
      </section>
      <WhatToPrepare />
      <section className="container-x grid gap-12 py-12 md:grid-cols-12">
        <div className="md:col-span-4"><SectionHeading eyebrow="FAQ" title={<>Good to <em>know</em></>} /></div>
        <div className="md:col-span-8 border-t border-line">
          {faqs.map(([q, a]) => (
            <details key={q} className="group border-b border-line py-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-serif text-[1.5rem] leading-tight">{q}<span className="text-xl transition group-open:rotate-45">+</span></summary>
              <p className="mt-4 max-w-2xl text-ink-soft">{a}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="container-x pt-16 text-center">
        <Reveal className="flex flex-wrap justify-center gap-4"><Link to="/collections" className="btn btn-solid">Choose a design <Icon.arrow /></Link><Link to="/order" className="btn btn-outline">Order now</Link><Link to="/order/track" className="btn btn-outline">Track order</Link><Link to="/terms" className="btn btn-outline">Terms &amp; conditions</Link><OrderButton title="Ask a question" message={helloMessage()} className="btn btn-outline">Ask a question</OrderButton></Reveal>
      </section>
    </>
  );
}

export function CustomDesign() {
  useSeo({ title: 'Custom invitation design', description: `Request a fully personalised digital invitation from ${site.name}. Share your references, colours and ideas and we will design something uniquely yours.`, path: '/custom-design' });
  const art = pick('W02', 'E01', 'E02');
  const bring = ['Your occasion, date and venue', 'Names and the wording you have in mind', 'Colours, flowers or motifs you love', 'Screenshots or photos for reference', 'Digital E-Card, Animated Video Invitation, or both (Digital Invitation Bundle)', 'Any deadline we should know about'];
  return (
    <>
      <PageHead eyebrow="Custom design" title={<>Something a little <em>more personal</em>?</>} intro="Feel free to request a custom design! You can also share your reference — whether it’s a theme, colour palette, or sample design you love." />
      <section className="container-x grid gap-14 md:grid-cols-12">
        <Reveal img className="md:col-span-6"><ArtFan items={art} className="aspect-[4/5]" /></Reveal>
        <div className="md:col-span-5 md:col-start-8">
          <p className="eyebrow mb-5">What to send us</p>
          <ul className="border-t border-line">
            {bring.map((b, i) => <Reveal as="li" key={b} delay={i * 60} className="flex gap-5 border-b border-line py-4"><span className="text-[0.7rem] tracking-[0.2em] text-taupe pt-1.5">{String(i + 1).padStart(2, '0')}</span><span className="font-serif text-[1.35rem]">{b}</span></Reveal>)}
          </ul>
          <Reveal className="mt-10 border border-line bg-ivory p-6 sm:p-7">
            <p className="eyebrow">Custom invitations</p>
            <p className="mt-3 font-serif text-[2rem] leading-none">Starting from {money(customPricing.from)}</p>
            <p className="mt-3 text-[0.95rem] text-ink-soft">Create something unique for your special occasion.</p>
            <ul className="mt-4 space-y-1.5 text-[0.95rem]">
              {site.pricing.custom.features.map((f) => <li key={f} className="flex gap-2.5"><span className="mt-[0.65em] size-1 shrink-0 rounded-full bg-rose" />{f}</li>)}
            </ul>
            <dl className="mt-5 grid grid-cols-3 gap-px border border-line bg-line text-center">
              {[['Digital E-Card', 'image'], ['Animated Video Invitation', 'video'], ['Digital Invitation Bundle', 'video-image']].map(([label, id]) => (
                <div key={id} className="bg-paper px-2 py-3"><dt className="text-[0.66rem] uppercase tracking-[0.16em] text-ink-soft"><KeepWords text={label} /></dt><dd className="mt-1 font-serif text-[1.4rem] leading-none">from {money(customPricing.packages[id])}</dd></div>
              ))}
            </dl>
            <p className="mt-5 border-l-2 border-rose pl-4 text-[0.9rem] text-ink-soft"><strong className="font-medium text-ink">{site.pricing.custom.rsvpNote}</strong> {`RSVP can be added for +${money(rsvpAddon.price)}.`}</p>
          </Reveal>
          <Reveal className="mt-8 border-l-2 border-rose pl-5 text-ink-soft">Have a design reference? Feel free to share it with us. We also welcome personalised design requests.</Reveal>
          <Reveal className="mt-9 flex flex-col gap-3 sm:flex-row"><Link to={customOrderLink()} className="btn btn-solid w-full sm:w-auto">Request Custom Design</Link><OrderButton title="Ask about a custom design" message={customMessage()} className="btn btn-outline w-full sm:w-auto"><Icon.threads />Ask on Threads</OrderButton></Reveal>
          <p className="mt-4 text-[0.82rem] text-ink-soft">The request is free. Your quotation appears on Track Order (valid {site.pricing.custom.quoteValidDays} days); after you approve it you pay by DuitNow QR, and work starts once your payment is verified. Estimated completion: {site.processingTime} after your details are confirmed and payment is verified. Prefer to talk first? Ask on Threads ({site.ordering.handle}).</p>
        </div>
      </section>
    </>
  );
}

export function Contact() {
  useSeo({ title: 'Contact', description: `Contact ${site.name} on Threads for questions about our digital invitations, or track your order online.`, path: '/contact' });
  const { contact, social } = site;
  const art = pick('E04', 'W01', 'E03');
  return (
    <>
      <PageHead eyebrow="Contact" title={<>Let’s make something <em>lovely</em>.</>} intro="Already ordered? Your draft and every update are on Track Order. For questions, or if something isn’t right, message us on Threads with your order number." />
      <section className="container-x grid gap-14 md:grid-cols-12">
        <div className="md:col-span-6 space-y-px bg-line">
          <a href={site.ordering.url} target="_blank" rel="noopener" className="group flex items-center justify-between bg-paper py-8 pr-2">
            <span><span className="eyebrow block">{site.ordering.channelName}</span><span className="mt-2 block font-serif text-[2rem] sm:text-[2.6rem] break-all">{site.ordering.handle}</span><span className="mt-1 block text-[0.88rem] text-ink-soft">{contact.responseTime}</span></span>
            <Icon.arrow className="size-6 transition group-hover:translate-x-1" />
          </a>
          {contact.email && (
            <a href={`mailto:${contact.email}`} className="group flex items-center justify-between bg-paper py-8 pr-2">
              <span><span className="eyebrow block">Email</span><span className="mt-2 block font-serif text-[1.6rem] sm:text-[2rem] break-all">{contact.email}</span></span><Icon.arrow className="size-6 transition group-hover:translate-x-1" />
            </a>
          )}
          {social.instagram && <a href={social.instagram} target="_blank" rel="noopener" className="group flex items-center justify-between bg-paper py-8 pr-2"><span><span className="eyebrow block">Instagram</span><span className="mt-2 block font-serif text-[1.6rem] sm:text-[2rem]">Follow our latest designs</span></span><Icon.instagram className="size-6" /></a>}
          <div className="bg-paper pt-10">
            <p className="eyebrow mb-4">Ordering a design?</p>
            <p className="text-ink-soft">Open any design with <strong className="font-medium text-ink">View Details</strong>, choose your package and tap <strong className="font-medium text-ink">Order This Design</strong>. Have a question first? Tap <strong className="font-medium text-ink">Enquire via Threads</strong>: your message is prepared with the design name, code, package and price, ready to paste and send to us.</p>
            <div className="mt-6 flex flex-wrap gap-4"><Link to="/collections" className="btn btn-solid">Browse designs</Link><Link to={customOrderLink()} className="btn btn-outline">Request Custom Design</Link><Link to="/order/track" className="btn btn-ghost">Track order</Link></div>
          </div>
        </div>
        <Reveal img className="md:col-span-5 md:col-start-8"><ArtFan items={art} className="aspect-[4/5]" /></Reveal>
      </section>
    </>
  );
}

export function Terms() {
  useSeo({ title: 'Terms & conditions', description: `Terms & conditions for ${site.name} digital invitations: payment, processing time, file storage, revisions, Google Drive delivery and final approval.`, path: '/terms' });
  return (
    <>
      <PageHead eyebrow="Terms & conditions" title={<>The <em>small print</em>, kept simple.</>} intro="Please read these before placing your order. By confirming an order you agree to the terms below." />
      <section className="container-x"><TermsList /></section>
      <section className="container-x pt-16 text-center">
        <Reveal className="flex flex-wrap justify-center gap-4"><Link to="/how-to-order" className="btn btn-solid">How to order <Icon.arrow /></Link><Link to="/collections" className="btn btn-outline">Browse designs</Link></Reveal>
      </section>
    </>
  );
}

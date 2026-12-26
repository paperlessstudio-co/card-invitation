import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { site } from '../config/site';
import { addonFits, addonPrice, addons, designPackages, onPromo, colourOptions, colourPages, coverImage, designPath, designs, findDesign, fittingAddons, isPortfolio, labelText, money, packagePrice, packages, selectionLabel, similarDesigns, subOf, subPath, totalPrice } from '../data/catalogue';
import { collectionBySlug } from '../data/collections';
import { asset, cx, orderMessage, orderLink, customOrderLink } from '../lib/util';
import { OrderButton } from '../components/Order';
import { useSeo } from '../lib/seo';
import { ProductCard } from '../components/Cards';
import { VideoPreview, Watermark } from '../components/Media';
import { PriceList } from '../components/Sections';
import { ColourThemePicker, CopyCodeButton, ShareButton } from '../components/DesignModal';
import { DesignNotes, Icon, KeepWords, PackagePrice, PromoNote, PromoTag, Reveal } from '../components/ui';
import NotFound from './NotFound';

type Slide = { kind: 'image'; src: string; thumb: string; alt: string } | { kind: 'video'; src: string; poster: string };

export default function DesignPage() {
  const { param = '' } = useParams();
  const d = findDesign(param);
  const [cw, setCw] = useState(0);
  const [slide, setSlide] = useState(0);
  const [pkg, setPkg] = useState<string>(() => (d ? designPackages(d)[0]?.id : undefined) ?? packages[0].id);
  const [extras, setExtras] = useState<string[]>([]);
  const [colourName, setColourName] = useState(() => (d ? colourOptions(d)[0].name : ''));
  const [zoom, setZoom] = useState(false);

  useEffect(() => { setCw(0); setSlide(0); setPkg(((d && designPackages(d)[0]) ?? packages[0]).id); setExtras([]); setColourName(d ? colourOptions(d)[0].name : ''); }, [param]);
  useSeo({
    title: d ? `${d.name} (${d.code}) — ${d.occasion}` : 'Design not found',
    description: d ? `${d.description ? d.description + ' ' : ''}Digital ${d.occasion.toLowerCase()} invitation, available as a Digital E-Card or Animated Video Invitation. Design code ${d.code}.` : 'Design not found',
    image: d ? coverImage(d) : undefined,
    path: d ? designPath(d) : '',
  });

  const slides: Slide[] = useMemo(() => {
    if (!d) return [];
    const c = d.colourways[cw];
    // A colour theme with a preview shows the same artwork (and pages) in its colours.
    const theme = colourOptions(d).find((o) => o.name === colourName && !o.asShown && o.colourway === undefined && o.image);
    const [first, ...rest] = theme ? colourPages(d, theme) : [];
    const art: Slide = first ? { kind: 'image', src: first.image, thumb: first.thumb, alt: first.alt }
      : { kind: 'image', src: c.image, thumb: c.thumb, alt: `${d.name} invitation artwork — ${c.name}` };
    const m = d.mockups.map((x): Slide => ({ kind: 'image', src: x.image, thumb: x.thumb, alt: x.alt }));
    const pages = (theme ? rest : d.pages ?? []).map((x): Slide => ({ kind: 'image', src: x.image, thumb: x.thumb, alt: x.alt }));
    const vid: Slide[] = d.video ? [{ kind: 'video', src: d.video.src, poster: d.video.poster }] : [];
    // Samples: mockup, artwork, video, more mockups. Portfolio: the original design, its pages, then the video.
    return m.length ? [m[0], art, ...vid, ...m.slice(1), ...pages] : [art, ...vid, ...pages];
  }, [d, cw, colourName]);

  const go = useCallback((n: number) => setSlide((i) => (i + n + slides.length) % slides.length), [slides.length]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,select,textarea,video')) return;
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'Escape') setZoom(false);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [go]);
  useEffect(() => { document.body.style.overflow = zoom ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [zoom]);

  if (!d) return <NotFound />;
  const coll = collectionBySlug(d.collection)!;
  const idx = designs.indexOf(d);
  const prev = designs[(idx - 1 + designs.length) % designs.length];
  const next = designs[(idx + 1) % designs.length];
  const related = similarDesigns(d, 4);
  const current = slides[slide];
  const offered = designPackages(d);
  const selected = offered.find((p) => p.id === pkg) ?? offered[0] ?? packages[0];
  const selectedPrice = totalPrice(d, selected.id, extras);
  // An add-on that doesn't fit the new package (the PDF needs a video) is dropped.
  const choosePkg = (id: string) => { setPkg(id); setExtras((x) => fittingAddons(id, x, d)); };
  // Every colour option with artwork switches the gallery: a colourway, or a colour theme's colour preview.
  // The same page stays open; from the video or a mockup it jumps to the invitation in the new colours.
  const artIndex = d.mockups.length ? 1 : 0;
  const pickColour = (name: string) => {
    setColourName(name);
    const o = colourOptions(d).find((x) => x.name === name);
    const cwNext = o?.colourway ?? 0;
    if (cwNext !== cw) setCw(cwNext);
    const onArtwork = current.kind === 'image' && !current.src.includes('mockup');
    if (o?.image && !onArtwork) setSlide(artIndex);
  };
  const recoloured = !!colourOptions(d).find((o) => o.name === colourName && !o.asShown && o.colourway === undefined && o.image);

  return (
    <>
      <div className="container-x pt-6 pb-4 flex flex-wrap items-center justify-between gap-3 text-[0.75rem] uppercase tracking-[0.18em] text-ink-soft">
        <nav aria-label="Breadcrumb"><Link to="/collections" className="link-u">Collections</Link><span className="mx-2">/</span><Link to={`/collections/${coll.slug}`} className="link-u">{coll.name}</Link><span className="mx-2">/</span>{subOf(d) && <><Link to={subPath(coll.slug, subOf(d)!.slug)} className="link-u">{subOf(d)!.name}</Link><span className="mx-2">/</span></>}<span className="text-ink">{d.code}</span></nav>
        <Link to={`/collections/${coll.slug}`} className="inline-flex items-center gap-2 link-u"><Icon.back />Back to collection</Link>
      </div>

      <section className="container-x grid gap-10 pb-20 lg:grid-cols-12 lg:gap-14">
        {/* Gallery */}
        <div className="lg:col-span-7">
          <div className="relative bg-cream">
            {current.kind === 'video' ? (
              <VideoPreview src={current.src} poster={current.poster} title={d.name} contain={!!d.video?.aspect && d.video.aspect !== '4/5'} sound={!!d.video?.audio} />
            ) : (
              <button type="button" onClick={() => setZoom(true)} className="block w-full cursor-zoom-in" aria-label="View larger image">
                <div className="relative aspect-[4/5] flex items-center justify-center overflow-hidden">
                  <Watermark size="md" />
                  <img key={current.src} src={asset(current.src)} alt={current.alt} className={cx('fade-in', current.src.includes('mockup') ? 'size-full object-cover' : 'h-[90%] w-auto object-contain drop-shadow-[0_20px_30px_rgba(40,25,15,.25)]')} />
                </div>
              </button>
            )}
            <button type="button" onClick={() => go(-1)} className="absolute left-3 top-1/2 -translate-y-1/2 grid size-11 place-items-center bg-paper/85 backdrop-blur hover:bg-paper" aria-label="Previous image"><Icon.back /></button>
            <button type="button" onClick={() => go(1)} className="absolute right-3 top-1/2 -translate-y-1/2 grid size-11 place-items-center bg-paper/85 backdrop-blur hover:bg-paper" aria-label="Next image"><Icon.arrow /></button>
            <span className="absolute left-3 top-3 tag" data-colour-preview>{recoloured && current.kind === 'image' ? `Colour preview · ${colourName}` : isPortfolio(d) ? 'Studio portfolio' : 'Sample design'} · {slide + 1} / {slides.length}</span>
          </div>
          <ul className="mt-3 grid grid-cols-5 gap-2 sm:gap-3" aria-label="Gallery thumbnails">
            {slides.map((s, i) => (
              <li key={i}>
                <button type="button" onClick={() => setSlide(i)} aria-label={s.kind === 'video' ? 'Video preview' : s.alt} aria-current={i === slide}
                  className={cx('relative block aspect-[4/5] w-full overflow-hidden bg-cream transition', i === slide ? 'ring-1 ring-ink ring-offset-2 ring-offset-paper' : 'opacity-70 hover:opacity-100')}>
                  <img src={asset(s.kind === 'video' ? s.poster : s.thumb)} alt="" loading="lazy" className={cx('size-full', (s.kind === 'image' && !s.src.includes('mockup')) || (s.kind === 'video' && !!d.video?.aspect && d.video.aspect !== '4/5') ? 'object-contain p-1' : 'object-cover')} />
                  {s.kind === 'video' && <span className="absolute inset-0 grid place-items-center bg-ink/25 text-paper"><Icon.play className="size-5" /></span>}
                </button>
              </li>
            ))}
          </ul>
          {recoloured && current.kind === 'video' && <p className="mt-3 text-[0.8rem] text-ink-soft">This video preview is in the original colours. The pictures show {colourName}.</p>}
        </div>

        {/* Info */}
        <div className="lg:col-span-5">
          <div>
            <p className="eyebrow">{coll.name} · {d.occasion}</p>
            {!!d.labels?.length && <p className="mt-3 flex gap-1.5">{d.labels.map((l) => <span key={l} className="tag tag-label">{labelText[l]}</span>)}</p>}
            <h1 className="mt-4 text-h1">{d.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <p className="mr-1 text-[0.8rem] tracking-[0.24em] text-ink-soft">DESIGN CODE · {d.code}</p>
              <CopyCodeButton code={d.code} />
              <ShareButton d={d} />
            </div>
            {d.description && <p className="mt-6 whitespace-pre-line text-[1.04rem] text-ink-soft">{d.description}</p>}
            <PromoNote d={d} ids={offered.map((p) => p.id)} className="mt-6" />
            <DesignNotes d={d} className="mt-6" />

            <div className="mt-8 border-t border-line pt-6">
              <ColourThemePicker d={d} value={colourName} onChange={pickColour} />
            </div>

            <div className="mt-6 border-t border-line pt-6">
              <p className="eyebrow mb-3">Package</p>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Package">
                {offered.map((p) => {
                  const pr = packagePrice(d, p.id);
                  return (
                    <button key={p.id} type="button" role="radio" aria-checked={pkg === p.id} onClick={() => choosePkg(p.id)}
                      className={cx('flex items-center justify-between gap-2 border px-3.5 py-3 text-left transition last:odd:col-span-2', pkg === p.id ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink/50')}>
                      <span className="text-[0.72rem] uppercase leading-snug tracking-[0.12em]"><KeepWords text={p.short} />{onPromo(d, p.id) && <PromoTag d={d} id={p.id} />}</span>
                      {pr !== null && <PackagePrice d={d} id={p.id} className="font-serif text-[1.25rem] leading-none" />}
                    </button>
                  );
                })}
              </div>
              {addons.filter((a) => addonPrice(d, a.id) !== null).map((a) => {
                const fits = addonFits(a.id, pkg, d);
                const pr = addonPrice(d, a.id);
                return (
                  <label key={a.id} className={cx('mt-2 flex items-center justify-between gap-3 border border-dashed border-ink/30 px-3.5 py-3 transition-colors has-[:checked]:border-solid has-[:checked]:border-ink has-[:checked]:bg-ivory has-[:focus-visible]:outline has-[:focus-visible]:outline-[1.5px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-mocha', fits ? 'cursor-pointer hover:border-ink/60' : 'cursor-not-allowed opacity-55')}>
                    <span className="flex items-center gap-3">
                      <input type="checkbox" checked={extras.includes(a.id)} disabled={!fits} onChange={(e) => setExtras((x) => (e.target.checked ? [...x, a.id] : x.filter((y) => y !== a.id)))} className="size-4 shrink-0 accent-[var(--color-ink)]" />
                      <span className="text-[0.72rem] uppercase leading-snug tracking-[0.12em]">Add {a.label}<span className="block normal-case tracking-normal text-[0.78rem] text-ink-soft">{a.text}</span></span>
                    </span>
                    {pr !== null && <span className="whitespace-nowrap font-serif text-[1.2rem] leading-none">+{money(pr)}</span>}
                  </label>
                );
              })}
              <p className="mt-3 text-[0.85rem] text-ink-soft">{selected.text} <span className="whitespace-nowrap">{d.formats.includes('static') ? site.pricing.note : 'One event · one video'}.</span></p>
            </div>

            <div className="mt-6 border border-rose/40 bg-blush/25 p-5">
              <p className="flex items-center gap-2 font-serif text-[1.35rem] leading-tight"><span aria-hidden className="text-rose">✦</span>{site.designOptions.title}</p>
              <ul className="mt-3 space-y-2 text-[0.88rem] text-ink-soft">
                {site.designOptions.items.map((o) => <li key={o.label}><strong className="font-medium text-ink">{o.label}</strong> — {o.text}</li>)}
              </ul>
              <p className="mt-3 text-[0.72rem] uppercase tracking-[0.18em] text-mocha">{site.designOptions.note}</p>
            </div>

            <div className="mt-7">
              <p className="mb-3 flex items-baseline justify-between gap-4 bg-ivory px-4 py-3 text-[0.82rem] text-ink-soft" aria-live="polite">Selected: <span><strong className="font-medium text-ink">{selectionLabel(selected.id, extras, d)}</strong><span className="block">Colour theme: <strong className="font-medium text-ink">{colourName}</strong></span></span>{selectedPrice !== null && <span className="ml-auto font-serif text-[1.4rem] leading-none text-ink">{money(selectedPrice)}</span>}</p>
              <Link to={orderLink(d, { pkg, addons: extras, colour: colourName })} className="btn btn-solid w-full !py-4">Order This Design{selectedPrice !== null ? ` · ${money(selectedPrice)}` : ''}</Link>
              <OrderButton title={`Enquire about ${d.code}`} message={orderMessage(d, { pkg, addons: extras, colour: colourName })} className="btn btn-outline mt-3 w-full"><Icon.threads />Enquire via Threads</OrderButton>
              <Link to={customOrderLink(d)} className="btn btn-ghost mt-2 w-full">Request Custom Design</Link>
              <p className="mt-3 text-[0.78rem] text-ink-soft">Order This Design opens our order form with “{d.code} · {selectionLabel(selected.id, extras, d)} · {colourName}” filled in. You pay by DuitNow QR and upload your receipt; your order is confirmed after we verify the payment. Questions first? Enquire via Threads ({site.ordering.handle}) copies your enquiry; nothing is sent automatically. <Link to="/terms" className="underline underline-offset-2">Terms</Link></p>
            </div>

            <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-6 text-[0.88rem]">
              <div><dt className="eyebrow !text-[0.62rem]">Occasion</dt><dd className="mt-1">{d.occasion}</dd></div>
              <div><dt className="eyebrow !text-[0.62rem]">Ready in</dt><dd className="mt-1">{site.processingTime}</dd></div>
              <div><dt className="eyebrow !text-[0.62rem]">Wording</dt><dd className="mt-1">{d.language} (any language on request)</dd></div>
              <div><dt className="eyebrow !text-[0.62rem]">Style</dt><dd className="mt-1">{d.styles.join(', ')}</dd></div>
              <div><dt className="eyebrow !text-[0.62rem]">Deliverables</dt><dd className="mt-1">{[d.formats.includes('static') && 'Image (JPG/PNG)', d.formats.includes('video') && 'MP4 video'].filter(Boolean).join(' · ')}, via Google Drive</dd></div>
              <div><dt className="eyebrow !text-[0.62rem]">Revisions</dt><dd className="mt-1">{site.revisions}</dd></div>
            </dl>
            <details className="mt-6 border-t border-line pt-5 group">
              <summary className="cursor-pointer list-none flex items-center justify-between eyebrow">What can be customised? <span className="text-lg transition group-open:rotate-45">+</span></summary>
              <p className="mt-4 text-[0.9rem] text-ink-soft">{site.customisable}</p>
            </details>
          </div>
        </div>
      </section>

      <section className="container-x pb-20">
        <p className="eyebrow text-center">Price list</p>
        <h2 className="mt-3 mb-10 text-center text-h2">Choose your <em>package</em></h2>
        <PriceList design={d} />
      </section>

      <div className="container-x"><nav aria-label="More designs" className="grid grid-cols-2 gap-px border-y border-line bg-line">
        {[{ d: prev, label: 'Previous design', dir: 'prev' }, { d: next, label: 'Next design', dir: 'next' }].map(({ d: x, label, dir }) => (
          <Link key={dir} to={designPath(x)} className={cx('group flex items-center gap-4 bg-paper py-6 sm:py-8', dir === 'next' ? 'justify-end text-right pl-4' : 'pr-4')}>
            {dir === 'prev' && <Icon.back className="shrink-0 transition group-hover:-translate-x-1" />}
            <img src={asset(x.colourways[0].thumb)} alt="" loading="lazy" className={cx('hidden h-20 w-auto sm:block', dir === 'next' && 'order-2')} />
            <span className={dir === 'next' ? 'order-1' : ''}><span className="eyebrow block">{label}</span><span className="font-serif text-xl sm:text-2xl">{x.name}</span><span className="ml-2 text-[0.7rem] tracking-[0.18em] text-ink-soft">{x.code}</span></span>
            {dir === 'next' && <Icon.arrow className="order-3 shrink-0 transition group-hover:translate-x-1" />}
          </Link>
        ))}
      </nav></div>

      <section className="container-x pt-20">
        <Reveal className="flex items-end justify-between gap-6"><h2 className="text-h2">Similar <em>designs</em></h2><Link to={`/collections/${coll.slug}`} className="btn btn-ghost hidden sm:inline-flex">All {coll.name} <Icon.arrow /></Link></Reveal>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
          {related.map((x, i) => <ProductCard key={x.code} d={x} delay={i * 80} />)}
        </div>
      </section>

      {zoom && current.kind === 'image' && (
        <div role="dialog" aria-modal="true" aria-label={current.alt} className="fixed inset-0 z-50 flex items-center justify-center bg-ink/92 p-4 fade-in" onClick={() => setZoom(false)}>
          <div className="relative flex max-h-full max-w-full" onClick={(e) => e.stopPropagation()}>
            <img src={asset(current.src)} alt={current.alt} className="max-h-[calc(100vh-2rem)] max-w-full object-contain" />
            <Watermark size="md" />
          </div>
          <button type="button" onClick={() => setZoom(false)} className="absolute right-4 top-4 grid size-11 place-items-center bg-paper text-ink" aria-label="Close" autoFocus><Icon.close /></button>
          <button type="button" onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-4 top-1/2 grid size-11 -translate-y-1/2 place-items-center bg-paper/90" aria-label="Previous image"><Icon.back /></button>
          <button type="button" onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-4 top-1/2 grid size-11 -translate-y-1/2 place-items-center bg-paper/90" aria-label="Next image"><Icon.arrow /></button>
        </div>
      )}
    </>
  );
}

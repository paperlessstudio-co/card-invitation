import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { site } from '../config/site';
import { addonFits, addonPrice, addons, byCode, designPackages, onPromo, colourOptions, colourPages, designPath, fittingAddons, formatNames, labelText, money, packagePrice, packages, priceFrom, rsvpAddon, selectionLabel, similarDesigns, totalPrice, type ColourOption, type Design, customPricing } from '../data/catalogue';
import { collectionBySlug } from '../data/collections';
import { asset, copyText, cx, lockScroll, orderMessage, orderLink, customOrderLink } from '../lib/util';
import { OrderButton } from './Order';
import { DesignNotes, Icon, KeepWords, PackagePrice, PromoNote, PromoTag } from './ui';
import { Watermark } from './Media';

/*
 * Design Details Modal.
 * The open design lives in the URL (?design=e05) next to the catalogue's search and filter params, so:
 *  - closing it keeps every search/filter selection,
 *  - the browser Back button closes it,
 *  - a link with ?design=… opens it directly.
 */

const PARAM = 'design';
type ModalState = { designModal?: boolean } | null;

/** Returns a function that opens the details modal for a design, on top of the current page. */
export function useDesignModal() {
  const navigate = useNavigate();
  const loc = useLocation();
  return useCallback((d: Design, opts: { replace?: boolean } = {}) => {
    const p = new URLSearchParams(loc.search);
    p.set(PARAM, d.code.toLowerCase());
    navigate({ pathname: loc.pathname, search: `?${p}`, hash: loc.hash }, {
      replace: opts.replace,
      preventScrollReset: true,
      // Remember that we added a history entry, so closing can simply go back.
      state: opts.replace ? loc.state : { designModal: true },
    });
  }, [navigate, loc]);
}

/** True for a plain left click (not a click meant to open the link in a new tab). */
export const plainClick = (e: ReactMouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** Renders the modal when the URL asks for one. Mounted once in the layout. */
export function DesignModalHost() {
  const loc = useLocation();
  const navigate = useNavigate();
  // Pages are pre-rendered without the modal; only render it after hydration.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const code = new URLSearchParams(loc.search).get(PARAM);
  const d = code ? byCode(code.toUpperCase()) : undefined;

  const close = useCallback(() => {
    if ((loc.state as ModalState)?.designModal) { navigate(-1); return; }
    const p = new URLSearchParams(loc.search);
    p.delete(PARAM);
    const search = p.toString();
    navigate({ pathname: loc.pathname, search: search ? `?${search}` : '', hash: loc.hash }, { replace: true, preventScrollReset: true });
  }, [loc, navigate]);

  if (!mounted || !d) return null;
  return <DesignModal d={d} onClose={close} />;
}

/** Modal shell: overlay, focus handling, Escape, outside click and scroll lock. */
function DesignModal({ d, onClose }: { d: Design; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const downOnOverlay = useRef(false);
  const openDesign = useDesignModal();
  // onClose changes whenever the URL does (e.g. switching to a similar design); keep the latest in a ref
  // so the setup below (scroll lock, focus, keyboard) runs once per opening, not on every switch.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    // Remember where the catalogue was, so closing always returns to the same spot
    // (focusing elements inside the modal can nudge the page behind it).
    const scrollY = window.scrollY;
    panel.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
    const unlock = lockScroll();
    const onKey = (e: KeyboardEvent) => {
      // The Threads panel can open on top of this modal; let it handle the keyboard first.
      if (document.querySelector('[data-order-dialog]')) return;
      if (e.key === 'Escape') { e.preventDefault(); closeRef.current(); return; }
      if (e.key === 'Tab' && panel.current) {
        const f = [...panel.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),textarea,input,video[controls],[tabindex="0"]')].filter((el) => el.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (!panel.current.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      unlock();
      window.scrollTo({ top: scrollY, behavior: 'instant' as ScrollBehavior });
      prev?.focus?.({ preventScroll: true });
    };
  }, []);

  // A similar design was chosen: show it in place and start from the top.
  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [d.code]);

  const select = useCallback((x: Design) => openDesign(x, { replace: true }), [openDesign]);
  const desktop = () => window.matchMedia('(min-width: 40rem)').matches;

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/55 backdrop-blur-[2px] fade-in sm:items-center sm:p-6 lg:p-10"
      onMouseDown={(e) => { downOnOverlay.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (e.target === e.currentTarget && downOnOverlay.current && desktop()) onClose(); }}
    >
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="dm-title" aria-describedby={d.description ? "dm-desc" : undefined}
        className="modal-enter relative flex h-[100dvh] w-full flex-col bg-paper shadow-[0_30px_80px_-20px_rgba(30,18,10,.55)] sm:h-auto sm:max-h-[min(92vh,980px)] sm:max-w-[1120px]">
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-4 py-2.5 sm:px-7">
          <p className="eyebrow !text-[0.66rem]">Design details · {d.code}</p>
          <button type="button" onClick={onClose} data-autofocus aria-label="Close design details" className="-mr-2 grid size-11 place-items-center transition-colors hover:bg-cream">
            <Icon.close />
          </button>
        </div>
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <DesignDetails key={d.code} d={d} onSelect={select} />
        </div>
      </div>
    </div>
  );
}

/** Small "copy design code" button with feedback. */
export function CopyCodeButton({ code, className }: { code: string; className?: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  useEffect(() => { if (state === 'idle') return; const t = setTimeout(() => setState('idle'), 2000); return () => clearTimeout(t); }, [state]);
  return (
    <>
      <button type="button" className={cx('chip !px-2.5 !py-1 hover:border-ink/50', className)} aria-label={`Copy design code ${code}`}
        onClick={async () => setState((await copyText(code)) ? 'ok' : 'fail')}>
        {state === 'ok' ? <Icon.check /> : <Icon.copy />}{state === 'ok' ? 'Copied' : state === 'fail' ? 'Copy failed' : 'Copy code'}
      </button>
      <span className="sr-only" aria-live="polite">{state === 'ok' ? `Design code ${code} copied` : ''}</span>
    </>
  );
}

/** "Share" button: the phone's share sheet where supported, otherwise copies the design link. */
export function ShareButton({ d, className }: { d: Design; className?: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'fail'>('idle');
  useEffect(() => { if (state === 'idle') return; const t = setTimeout(() => setState('idle'), 2200); return () => clearTimeout(t); }, [state]);
  const share = async () => {
    const url = new URL(asset(designPath(d)), window.location.origin).href;
    if (typeof navigator.share === 'function') {
      try { await navigator.share({ title: `${d.name} (${d.code}) · ${site.name}`, text: `${d.name}, design ${d.code}, from ${site.name}`, url }); return; }
      catch (e) { if ((e as Error)?.name === 'AbortError') return; /* otherwise fall back to copying */ }
    }
    setState((await copyText(url)) ? 'copied' : 'fail');
  };
  return (
    <>
      <button type="button" onClick={share} className={cx('chip !px-2.5 !py-1 hover:border-ink/50', className)} aria-label={`Share ${d.name}`}>
        {state === 'copied' ? <Icon.check /> : <Icon.share />}{state === 'copied' ? 'Link copied' : state === 'fail' ? 'Copy failed' : 'Share'}
      </button>
      <span className="sr-only" aria-live="polite">{state === 'copied' ? 'Link to this design copied' : ''}</span>
    </>
  );
}

/** Clean placeholder when an image or video cannot be shown. */
function Fallback({ what }: { what: string }) {
  return (
    <div className="grid size-full place-items-center p-8 text-center">
      <div>
        <p className="font-serif text-[1.5rem] leading-tight">{what} unavailable</p>
        <p className="mt-2 text-[0.85rem] text-ink-soft">Ask us on {site.ordering.channelName} and we’ll share this design’s preview with you.</p>
      </div>
    </div>
  );
}

function Preview({ d, colour }: { d: Design; colour?: ColourOption }) {
  const [tab, setTab] = useState<'static' | 'video'>('static');
  const [page, setPage] = useState(0);
  const [imgError, setImgError] = useState<Record<string, boolean>>({});
  const [videoError, setVideoError] = useState(false);
  const id = useId();
  // The chosen colour theme's preview (same artwork, only the colours changed); the same page stays open.
  const pages = colourPages(d, colour);
  const current = pages[page] ?? pages[0];
  const recoloured = !!colour && !colour.asShown && !!colour.image;
  const tabs = [{ key: 'static' as const, label: 'E-Card Preview' }, { key: 'video' as const, label: 'Video Preview' }];
  const onTabKey = (e: ReactKeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = tab === 'static' ? 'video' : 'static';
    setTab(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  };

  return (
    <div className="flex h-full flex-col">
      <div role="tablist" aria-label="Preview type" className="grid grid-cols-2 border-b border-line">
        {tabs.map((t) => (
          <button key={t.key} id={`${id}-tab-${t.key}`} type="button" role="tab" aria-selected={tab === t.key} aria-controls={`${id}-panel-${t.key}`}
            tabIndex={tab === t.key ? 0 : -1} onClick={() => setTab(t.key)} onKeyDown={onTabKey}
            className={cx('-mb-px flex items-center justify-center gap-2 border-b py-3 text-[0.7rem] uppercase tracking-[0.2em] transition-colors',
              tab === t.key ? 'border-ink text-ink' : 'border-transparent text-ink-soft hover:text-ink')}>
            {t.key === 'video' && <Icon.film />}{t.label}
          </button>
        ))}
      </div>

      {tab === 'static' ? (
        <div role="tabpanel" id={`${id}-panel-static`} aria-labelledby={`${id}-tab-static`} className="flex flex-1 flex-col">
          <div className="relative h-[60vh] min-h-[340px] sm:h-[min(66vh,640px)]">
            {imgError[current.image] ? <Fallback what="Image" /> : (
              <img key={current.image} src={asset(current.image)} alt={current.alt} decoding="async" onError={() => setImgError((m) => ({ ...m, [current.image]: true }))}
                className="fade-in absolute inset-0 m-auto max-h-[92%] max-w-[90%] object-contain drop-shadow-[0_18px_28px_rgba(40,25,15,.25)]" />
            )}
            {!imgError[current.image] && <Watermark size="md" />}
            <span className="absolute left-3 top-3 tag" data-colour-preview>{recoloured ? `Colour preview · ${colour.name}` : 'As shown'}</span>
          </div>
          {pages.length > 1 && (
            <ul className="flex justify-center gap-2 px-4 pb-4" aria-label="Pages of this design">
              {pages.map((pg, i) => (
                <li key={pg.image}>
                  <button type="button" onClick={() => setPage(i)} aria-current={i === page} aria-label={`Page ${i + 1}: ${pg.alt}`}
                    className={cx('block h-20 w-14 overflow-hidden bg-paper/60 p-1 transition', i === page ? 'ring-1 ring-ink ring-offset-2 ring-offset-cream' : 'opacity-60 hover:opacity-100')}>
                    <img src={asset(pg.thumb)} alt="" loading="lazy" className="size-full object-contain" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div role="tabpanel" id={`${id}-panel-video`} aria-labelledby={`${id}-tab-video`} className="flex flex-1 flex-col">
          <div className="relative h-[60vh] min-h-[340px] bg-ink sm:h-[min(66vh,640px)]">
            {!d.video || videoError ? <div className="absolute inset-0 bg-cream"><Fallback what="Video preview" /></div> : (
              // No autoplay: the visitor presses play. Videos have music, so sound only starts on their tap.
              <>
                <video key={d.video.src} src={asset(d.video.src)} poster={asset(d.video.poster)} controls playsInline preload="metadata" controlsList="nodownload nofullscreen" disablePictureInPicture
                  onError={() => setVideoError(true)} className="absolute inset-0 size-full object-contain" aria-label={`${d.name} video invitation preview`} />
                <Watermark size="md" />
              </>
            )}
          </div>
          {d.video && !videoError && (
            <p className="px-4 py-3 text-center text-[0.76rem] text-ink-soft">
              Tap play to watch{d.video.duration ? ` · ${Math.round(d.video.duration)} sec` : ''}{d.video.audio ? ' · this preview has music' : ''}
              {recoloured && <span className="block">This video preview is in the original colours. See {colour.name} in the Static Preview.</span>}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Colour theme choice: the colours as shown plus the design's 1–2 alternative themes, each with a small preview of
 * the same artwork in those colours. No other colours on catalogue designs: those are a Custom Design.
 */
export function ColourThemePicker({ d, value, onChange }: { d: Design; value: string; onChange: (name: string) => void }) {
  const opts = colourOptions(d);
  const id = useId();
  // Some designs (the birthday collection) come only in their original colours: no choice to make.
  if (opts.length === 1) {
    return (
      <div data-colour-single>
        <p className="eyebrow mb-3">Colour theme</p>
        <p className="flex items-center gap-3 text-[0.86rem]">
          <span className="flex h-6 w-20 shrink-0 overflow-hidden border border-line/80" aria-hidden>{opts[0].swatches.map((c, i) => <span key={i} className="block h-full flex-1" style={{ background: c }} />)}</span>
          <span>{opts[0].name} <span className="text-[0.6rem] uppercase tracking-[0.16em] text-ink-soft">· As shown</span></span>
        </p>
        <p className="mt-2.5 text-[0.78rem] text-ink-soft">
          This design comes in the colours shown. Want different colours? Choose a <Link to="/custom-design" className="underline underline-offset-2">Custom Design</Link> (from {money(customPricing.from)}).
        </p>
      </div>
    );
  }
  return (
    <fieldset>
      <legend className="eyebrow float-left mb-3 w-full">Choose your colour theme</legend>
      <div className={cx('clear-both grid gap-2', opts.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
        {opts.map((o) => (
          <label key={o.name}
            className={cx('flex cursor-pointer flex-col gap-2 border p-2.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-[1.5px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-mocha',
              value === o.name ? 'border-ink ring-1 ring-ink' : 'border-line hover:border-ink/50')}>
            <input type="radio" name={`colour-${id}`} value={o.name} checked={value === o.name} onChange={() => onChange(o.name)} className="sr-only" />
            {o.thumb && (
              <span className="block h-28 bg-cream sm:h-32" aria-hidden>
                <img src={asset(o.thumb)} alt="" loading="lazy" className="mx-auto h-full w-auto object-contain p-1.5" />
              </span>
            )}
            <span className="flex h-6 w-full overflow-hidden border border-line/80" aria-hidden>{o.swatches.map((c, i) => <span key={i} className="block h-full flex-1" style={{ background: c }} />)}</span>
            <span className="text-[0.78rem] leading-snug">{o.name}<span className="block text-[0.6rem] uppercase tracking-[0.16em] text-ink-soft">{o.asShown ? 'As shown' : 'Colour option'}</span></span>
          </label>
        ))}
      </div>
      <p className="mt-2.5 text-[0.78rem] text-ink-soft">
        The pictures are colour previews of this same design, only the colours change. All colour themes are the same price. Want different colours? Choose a <Link to="/custom-design" className="underline underline-offset-2">Custom Design</Link> (from {money(customPricing.from)}).
      </p>
    </fieldset>
  );
}

/** Everything inside the modal for one design. */
function DesignDetails({ d, onSelect }: { d: Design; onSelect: (d: Design) => void }) {
  const coll = collectionBySlug(d.collection);
  const offered = designPackages(d);
  const firstPkg = (offered[0] ?? packages[0]).id;
  const [pkg, setPkg] = useState<string>(firstPkg);
  const [extras, setExtras] = useState<string[]>([]);
  const [colour, setColour] = useState(() => colourOptions(d)[0].name);
  const [text, setText] = useState(() => orderMessage(d, { pkg: firstPkg }));
  const [copied, setCopied] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const selected = offered.find((p) => p.id === pkg) ?? offered[0] ?? packages[0];
  const price = totalPrice(d, selected.id, extras);
  const similar = similarDesigns(d, 4);
  const cw = d.colourways[0];
  const chosen = colourOptions(d).find((o) => o.name === colour);
  const choose = (id: string, withExtras = extras, withColour = colour) => {
    // An add-on that doesn't fit the new package (the PDF needs a video) is dropped.
    const fit = fittingAddons(id, withExtras, d);
    setPkg(id); setExtras(fit); setColour(withColour);
    setText(orderMessage(d, { pkg: id, addons: fit, colour: withColour }));
    setCopied(false);
  };
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 2200); return () => clearTimeout(t); }, [copied]);

  return (
    <>
      <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="bg-cream md:sticky md:top-0 md:self-start">
          <Preview d={d} colour={chosen} />
        </div>

        <div className="px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
          <p className="eyebrow">{coll?.name} · {d.occasion}</p>
          {!!d.labels?.length && (
            <p className="mt-3 flex gap-1.5">{d.labels.map((l) => <span key={l} className="tag tag-label">{labelText[l]}</span>)}</p>
          )}
          <h2 id="dm-title" className="mt-3 font-serif text-[2.1rem] leading-[1.05] sm:text-[2.6rem]">{d.name}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <p className="mr-1 text-[0.74rem] tracking-[0.24em] text-ink-soft">DESIGN CODE · <span className="text-ink">{d.code}</span></p>
            <CopyCodeButton code={d.code} />
            <ShareButton d={d} />
          </div>
          {d.description && <p id="dm-desc" className="mt-5 whitespace-pre-line text-[0.98rem] text-ink-soft">{d.description}</p>}
          <PromoNote d={d} ids={offered.map((p) => p.id)} className="mt-5" />
          <DesignNotes d={d} className="mt-5" />

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 text-[0.86rem]">
            <div><dt className="eyebrow !text-[0.6rem]">Occasion</dt><dd className="mt-1">{coll?.name} · {d.occasion}</dd></div>
            <div><dt className="eyebrow !text-[0.6rem]">Design style</dt><dd className="mt-1">{d.styles.join(', ')}</dd></div>
            <div>
              <dt className="eyebrow !text-[0.6rem]">Colour palette</dt>
              <dd className="mt-1.5 flex items-center gap-2">
                <span className="flex h-5 overflow-hidden border border-line" aria-hidden>{(chosen?.swatches ?? cw.swatches).map((s, i) => <span key={i} className="block h-full w-4" style={{ background: s }} />)}</span>
                <span>{chosen && !chosen.asShown ? chosen.palette : d.palette}</span>
              </dd>
            </div>
            <div><dt className="eyebrow !text-[0.6rem]">Available formats</dt><dd className="mt-1">{formatNames(d)}</dd></div>
            {d.theme && <div className="col-span-2"><dt className="eyebrow !text-[0.6rem]">Theme</dt><dd className="mt-1">{d.theme}</dd></div>}
          </dl>

          <div className="mt-6 border-t border-line pt-5">
            <ColourThemePicker d={d} value={colour} onChange={(c) => choose(pkg, extras, c)} />
          </div>

          <fieldset className="mt-6 border-t border-line pt-5">
            <legend className="eyebrow float-left mb-3 w-full">Choose your package</legend>
            <div className="clear-both grid gap-2">
              {offered.map((p) => {
                const pr = packagePrice(d, p.id);
                return (
                  <label key={p.id}
                    className={cx('flex cursor-pointer items-center justify-between gap-3 border px-4 py-3 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-[1.5px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-mocha',
                      pkg === p.id ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink/50')}>
                    <input type="radio" name={`pkg-${d.code}`} value={p.id} checked={pkg === p.id} onChange={() => choose(p.id)} className="sr-only" />
                    <span className="flex items-center gap-3">
                      <span aria-hidden className={cx('grid size-4 shrink-0 place-items-center rounded-full border', pkg === p.id ? 'border-paper' : 'border-ink/40')}>{pkg === p.id && <span className="size-2 rounded-full bg-paper" />}</span>
                      <span className="text-[0.74rem] uppercase leading-snug tracking-[0.12em]"><KeepWords text={p.label} />{onPromo(d, p.id) && <PromoTag d={d} id={p.id} />}</span>
                    </span>
                    {pr !== null && <PackagePrice d={d} id={p.id} className="font-serif text-[1.3rem] leading-none" />}
                  </label>
                );
              })}
            </div>
            <p className="mt-2.5 text-[0.82rem] text-ink-soft">{selected.text}</p>
            {addons.filter((a) => addonPrice(d, a.id) !== null).map((a, i) => {
              const fits = addonFits(a.id, pkg, d);
              const pr = addonPrice(d, a.id);
              return (
                <label key={a.id} className={cx('flex items-center justify-between gap-3 border border-dashed border-ink/30 px-4 py-3 transition-colors has-[:checked]:border-solid has-[:checked]:border-ink has-[:checked]:bg-ivory has-[:focus-visible]:outline has-[:focus-visible]:outline-[1.5px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-mocha', i === 0 ? 'mt-4' : 'mt-2', fits ? 'cursor-pointer hover:border-ink/60' : 'cursor-not-allowed opacity-55')}>
                  <span className="flex items-center gap-3">
                    <input type="checkbox" checked={extras.includes(a.id)} disabled={!fits} onChange={(e) => choose(pkg, e.target.checked ? [...extras, a.id] : extras.filter((x) => x !== a.id))} className="size-4 shrink-0 accent-[var(--color-ink)]" />
                    <span>
                      <span className="block text-[0.74rem] uppercase tracking-[0.12em]">Add {a.label}</span>
                      <span className="block text-[0.78rem] text-ink-soft">{a.text}</span>
                    </span>
                  </span>
                  {pr !== null && <span className="whitespace-nowrap font-serif text-[1.2rem] leading-none">+{money(pr)}</span>}
                </label>
              );
            })}
          </fieldset>

          <div className="mt-5 flex items-baseline justify-between gap-4 bg-ivory px-4 py-3.5" aria-live="polite">
            <p className="text-[0.82rem] text-ink-soft">Selected: <strong className="font-medium text-ink">{selectionLabel(selected.id, extras, d)}</strong><span className="block">Colour theme: <strong className="font-medium text-ink">{colour}</strong></span></p>
            {price !== null && <p className="font-serif text-[1.6rem] leading-none">{money(price)}</p>}
          </div>

          <Link to={orderLink(d, { pkg, addons: extras, colour })} className="btn btn-solid mt-5 w-full !py-4">Order This Design{price !== null ? ` · ${money(price)}` : ''}</Link>
          <p className="mt-2 text-[0.76rem] text-ink-soft">Opens our order form with your choices filled in. You pay by DuitNow QR and upload your receipt there. Your order is confirmed after we verify the payment.</p>

          <div className="mt-6 border-t border-line pt-5">
            <p className="eyebrow !text-[0.62rem]">Have a question first?</p>
            <div className="mt-3 flex items-end justify-between gap-3">
              <label htmlFor={`msg-${d.code}`} className="text-[0.78rem] text-ink-soft">Your enquiry message</label>
              <button type="button" className="chip !px-2.5 !py-1 hover:border-ink/50" aria-live="polite"
                onClick={async () => setCopied(await copyText(text, area.current))}>
                {copied ? <><Icon.check />Copied</> : <><Icon.copy />Copy message</>}
              </button>
            </div>
            <textarea id={`msg-${d.code}`} ref={area} value={text} onChange={(e) => { setText(e.target.value); setCopied(false); }} rows={6}
              className="field mt-2 resize-y font-sans text-[0.84rem] leading-relaxed" />
            <div className="mt-3 grid gap-2.5">
              <OrderButton title={`Enquire about ${d.code}`} message={text} className="btn btn-outline w-full"><Icon.threads />Enquire via Threads</OrderButton>
              <Link to={customOrderLink(d)} className="btn btn-ghost w-full">Request Custom Design</Link>
            </div>
            <p className="mt-3 text-[0.76rem] text-ink-soft">
              Enquire via Threads opens our {site.ordering.channelName} profile {site.ordering.handle} and copies your message. Nothing is sent automatically. Tap <strong className="font-medium text-ink">Message</strong>, paste and send. Custom designs start from {money(customPricing.from)} by quotation (RSVP not included; add RSVP for +{money(rsvpAddon.price)}).
            </p>
          </div>

          <div className="mt-7 grid gap-5 border-t border-line pt-6 text-[0.86rem]">
            <div>
              <p className="eyebrow !text-[0.62rem]">Customisation</p>
              <p className="mt-2 text-ink-soft">{site.customisable}</p>
              <ul className="mt-2 space-y-1 text-ink-soft">
                {site.designOptions.items.map((o) => <li key={o.label}><strong className="font-medium text-ink">{o.label}:</strong> {o.text}</li>)}
              </ul>
            </div>
            <div>
              <p className="eyebrow !text-[0.62rem]">Revisions</p>
              <p className="mt-2 text-ink-soft">{site.revisions}</p>
            </div>
            <div>
              <p className="eyebrow !text-[0.62rem]">Ready in</p>
              <p className="mt-2 text-ink-soft">{site.processingTime} · delivered through Google Drive</p>
            </div>
          </div>

          <Link to={designPath(d)} className="btn btn-ghost mt-7">Open the full design page <Icon.arrow /></Link>
        </div>
      </div>

      {similar.length > 0 && (
        <section aria-labelledby={`similar-${d.code}`} className="border-t border-line px-5 py-8 sm:px-8 lg:px-10">
          <h3 id={`similar-${d.code}`} className="font-serif text-[1.7rem] leading-tight">Similar designs</h3>
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
            {similar.map((x) => {
              const from = priceFrom(x);
              return (
                <li key={x.code}>
                  <Link to={designPath(x)} onClick={(e) => { if (plainClick(e)) { e.preventDefault(); onSelect(x); } }} className="group block" aria-label={`${x.name}, ${x.code}: view details`}>
                    <span className="relative block aspect-[4/5] overflow-hidden bg-cream">
                      <img src={asset(x.colourways[0].thumb)} alt="" loading="lazy" className="absolute inset-0 m-auto h-[86%] w-auto object-contain drop-shadow-[0_10px_14px_rgba(40,25,15,.22)] transition-transform duration-700 group-hover:scale-[1.04]" />
                      <Watermark />
                      {x.labels?.map((l) => <span key={l} className="tag tag-label absolute left-2 top-2">{labelText[l]}</span>)}
                    </span>
                    <span className="mt-2 flex justify-between gap-2 text-[0.62rem] tracking-[0.2em] text-ink-soft"><span>{x.code}</span>{from !== null && <span className="tracking-normal text-[0.74rem] text-ink">from {money(from)}</span>}</span>
                    <span className="mt-0.5 block font-serif text-[1.1rem] leading-tight">{x.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

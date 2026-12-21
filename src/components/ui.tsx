import { Fragment, useEffect, useRef, useState, type ReactNode, type ElementType } from 'react';
import { cx } from '../lib/util';
import { money, onPromo, packagePrice, promoFor, promoUntil, regularPrice, type Design } from '../data/catalogue';
import { asset } from '../lib/util';

/** A package price for a design; during a promo the normal price is shown crossed out before it. */
export function PackagePrice({ d, id, className = '' }: { d: Design; id: string; className?: string }) {
  const pr = packagePrice(d, id);
  if (pr === null) return null;
  const promo = onPromo(d, id);
  return (
    <span className={cx('whitespace-nowrap', className)}>
      {promo && <s className="mr-1.5 font-sans text-[0.62em] opacity-60" aria-label={`Normal price ${money(regularPrice(d, id)!)}`}>{money(regularPrice(d, id)!)}</s>}
      {money(pr)}
    </span>
  );
}

/** Small promotion tag next to a package on promotion (the promotion's own badge text, e.g. "Bundle Special"). */
/** A product name that never breaks at its hyphen ("Digital E-Card" stays "E-Card" on narrow tiles). */
export const KeepWords = ({ text }: { text: string }) =>
  <>{text.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}{w.includes('-') ? <span className="whitespace-nowrap">{w}</span> : w}</Fragment>)}</>;

export const PromoTag = ({ className = '', d, id, children }: { className?: string; d?: Design; id?: string; children?: ReactNode }) =>
  <span className={cx('tag tag-promo ml-2 align-middle', className)}>{children || (d && id && promoFor(d, id)?.badge) || 'Promo'}</span>;

/** The promotions running on this design (description, optional end date and picture), for the design details. */
export function PromoNote({ d, ids, className = '' }: { d: Design; ids: string[]; className?: string }) {
  const seen = new Set<string>();
  const list = ids.map((id) => promoFor(d, id)).filter((p): p is NonNullable<typeof p> => !!p && !seen.has(p.id) && !!seen.add(p.id));
  if (!list.length && !d.promoText) return null;
  return (
    <div className={cx('border border-rose/40 bg-blush/25 px-4 py-3.5 text-[0.86rem]', className)} data-testid="promo-note">
      {list.map((p) => (
        <div key={p.id} className="flex gap-3">
          {p.image && <img src={asset(p.image)} alt="" className="size-14 shrink-0 object-cover" loading="lazy" />}
          <p><strong className="font-medium text-ink">{p.name}</strong>{p.description ? <span className="text-ink-soft"> · {p.description}</span> : null}{promoUntil(p) && <span className="block text-[0.78rem] text-mocha">Promotion {promoUntil(p)} (Malaysia time)</span>}</p>
        </div>
      ))}
      {d.promoText && <p className={cx('text-ink-soft', list.length > 0 && 'mt-2')}>{d.promoText}</p>}
    </div>
  );
}

/** The studio's notes and package information for a design (shown only when written). */
export function DesignNotes({ d, className = '' }: { d: Design; className?: string }) {
  if (!d.notes && !d.packageInfo) return null;
  return (
    <div className={cx('grid gap-3 text-[0.88rem]', className)}>
      {d.packageInfo && <p><span className="eyebrow !text-[0.6rem] block">Package information</span><span className="mt-1 block whitespace-pre-line text-ink-soft">{d.packageInfo}</span></p>}
      {d.notes && <p><span className="eyebrow !text-[0.6rem] block">Notes</span><span className="mt-1 block whitespace-pre-line text-ink-soft">{d.notes}</span></p>}
    </div>
  );
}

/** Fades/slides content in when it scrolls into view. */
export function Reveal({ children, as: Tag = 'div', className = '', delay = 0, img = false }: { children: ReactNode; as?: ElementType; className?: string; delay?: number; img?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setIn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) { setIn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setIn(true); io.disconnect(); } }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={cx(img ? 'reveal-img' : 'reveal', inView && 'in', className)} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>{children}</Tag>;
}

export function SectionHeading({ eyebrow, title, intro, align = 'left', className = '' }: { eyebrow?: string; title: ReactNode; intro?: ReactNode; align?: 'left' | 'center'; className?: string }) {
  return (
    <Reveal className={cx('max-w-2xl', align === 'center' && 'mx-auto text-center', className)}>
      {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
      <h2 className="text-h2">{title}</h2>
      {intro && <p className="mt-5 text-ink-soft text-[1.02rem] leading-relaxed">{intro}</p>}
    </Reveal>
  );
}

/** Tiny inline icons (kept deliberately small and line-based). */
export const Icon = {
  arrow: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-4', p.className)} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><path d="M4 12h15M14 6l6 6-6 6" /></svg>,
  back: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-4', p.className)} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><path d="M20 12H5M10 6l-6 6 6 6" /></svg>,
  play: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-4', p.className)} fill="currentColor" aria-hidden><path d="M7 4.5v15l13-7.5z" /></svg>,
  close: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-5', p.className)} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><path d="M5 5l14 14M19 5L5 19" /></svg>,
  menu: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-5', p.className)} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><path d="M3 8h18M3 16h18" /></svg>,
  instagram: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-4', p.className)} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".8" fill="currentColor" /></svg>,
  threads: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-4', p.className)} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><path d="M16.6 11.2c-.3-2.4-1.9-3.6-4.3-3.6-2.1 0-3.6 1-4.1 2.7M16.6 11.2c-3.4-.9-7.6-.2-7.4 2.4.2 2.6 5.6 2.6 6.9-.6.6-1.6.5-3.6.5-1.8ZM16.6 11.2c2.6 1 3.4 3.4 2.4 5.6-1.3 2.8-4.6 3.9-7.4 3.6-4.3-.5-6.8-3.5-6.8-8.4 0-5 2.7-8.2 7.2-8.4 3.6-.1 6 1.6 7 4.4" /></svg>,
  mail: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-4', p.className)} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><rect x="3" y="5.5" width="18" height="13" rx="1" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></svg>,
  search: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-4', p.className)} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>,
  copy: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-3.5', p.className)} fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><rect x="8.5" y="8.5" width="11" height="11" rx="1" /><path d="M15.5 8.5v-3a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3" /></svg>,
  share: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-3.5', p.className)} fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M12 3.5v11M8 7.5l4-4 4 4M5.5 12v7.5h13V12" /></svg>,
  check: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-3.5', p.className)} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>,
  film: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-3.5', p.className)} fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><rect x="3.5" y="5" width="17" height="14" rx="1.5" /><path d="m10 9.5 4.5 2.5-4.5 2.5z" fill="currentColor" /></svg>,
};

/** Brand logo (the owner's paperless.co logo, background removed). */
export function Wordmark({ className = '', light = false }: { className?: string; light?: boolean }) {
  return (
    <img src={`${import.meta.env.BASE_URL}brand/logo-lockup${light ? '-light' : ''}.webp`} alt="paperless.co — digital invitations"
      width={600} height={328} className={cx('block h-[52px] w-auto lg:h-[60px]', className)} />
  );
}

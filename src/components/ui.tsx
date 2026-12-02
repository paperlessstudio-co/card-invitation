import { useEffect, useRef, useState, type ReactNode, type ElementType } from 'react';
import { cx } from '../lib/util';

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
  whatsapp: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-4', p.className)} fill="currentColor" aria-hidden><path d="M12 2.2A9.8 9.8 0 0 0 3.6 17l-1.3 4.8 4.9-1.3A9.8 9.8 0 1 0 12 2.2Zm0 17.9a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8.1 8.1 0 1 1 12 20.1Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" /></svg>,
  instagram: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-4', p.className)} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".8" fill="currentColor" /></svg>,
  threads: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-4', p.className)} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><path d="M16.6 11.2c-.3-2.4-1.9-3.6-4.3-3.6-2.1 0-3.6 1-4.1 2.7M16.6 11.2c-3.4-.9-7.6-.2-7.4 2.4.2 2.6 5.6 2.6 6.9-.6.6-1.6.5-3.6.5-1.8ZM16.6 11.2c2.6 1 3.4 3.4 2.4 5.6-1.3 2.8-4.6 3.9-7.4 3.6-4.3-.5-6.8-3.5-6.8-8.4 0-5 2.7-8.2 7.2-8.4 3.6-.1 6 1.6 7 4.4" /></svg>,
  mail: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-4', p.className)} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><rect x="3" y="5.5" width="18" height="13" rx="1" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></svg>,
  search: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-4', p.className)} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>,
  film: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={cx('size-3.5', p.className)} fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><rect x="3.5" y="5" width="17" height="14" rx="1.5" /><path d="m10 9.5 4.5 2.5-4.5 2.5z" fill="currentColor" /></svg>,
};

/** Studio wordmark: script P monogram + paperlessstudio.co. */
export function Wordmark({ className = '', light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-4 leading-none', light ? 'text-paper' : 'text-ink', className)}>
      <span aria-hidden className={cx('relative font-script text-[2.3rem] leading-[0.8] pt-1', light ? 'text-sand' : 'text-mocha')}>P<span className="absolute -right-1.5 top-0 text-[0.55rem] font-sans">✦</span></span>
      <span className="flex flex-col">
        <span className="font-serif text-[1.42rem] tracking-[-0.005em]">paperlessstudio<span className={light ? 'text-sand' : 'text-mocha'}>.co</span></span>
        <span className="mt-1 font-sans text-[0.52rem] uppercase tracking-[0.42em] opacity-75">Digital Invitations</span>
      </span>
    </span>
  );
}

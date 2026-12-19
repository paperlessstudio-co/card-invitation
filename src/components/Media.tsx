import { useEffect, useRef, useState } from 'react';
import { asset, cx } from '../lib/util';
import { Icon } from './ui';

/** Text of the watermark on every design picture and video of the public website (owner, 2026-12-12). */
export const WATERMARK = 'PREVIEW • paperlessstudio.co';

/**
 * Small "PREVIEW • paperlessstudio.co" label laid over the centre of a design picture or video. Put it inside the
 * positioned box that holds the picture (the picture is centred in that box, so the label sits on the artwork).
 * Taps go through it. `size`: sm on cards, md for the big previews.
 */
export function Watermark({ size = 'sm', corner = false }: { size?: 'sm' | 'md'; corner?: boolean }) {
  return <span aria-hidden className={cx('wm', size === 'md' && 'wm-md', corner && 'wm-corner')} data-watermark>{WATERMARK}</span>;
}

/**
 * Video preview that only downloads the MP4 after the visitor asks for it
 * (poster image is shown until then). Native controls once playing.
 */
export function VideoPreview({ src, poster, title, className = '', contain = false, sound = false }: { src: string; poster: string; title: string; className?: string; contain?: boolean; sound?: boolean }) {
  const [active, setActive] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (active) ref.current?.play().catch(() => {}); }, [active]);
  useEffect(() => setActive(false), [src]);
  return (
    <div className={cx('relative aspect-[4/5] overflow-hidden bg-ink', className)}>
      {active ? (
        <video ref={ref} key={src} src={asset(src)} poster={asset(poster)} controls playsInline loop muted controlsList="nodownload nofullscreen" disablePictureInPicture className={cx('size-full fade-in', contain ? 'object-contain' : 'object-cover')} aria-label={`${title} — animated preview`} />
      ) : (
        <button type="button" onClick={() => setActive(true)} className="group absolute inset-0 size-full" aria-label={`Play ${title} video preview`}>
          <img src={asset(poster)} alt="" loading="lazy" className={cx('size-full transition-transform duration-1000 group-hover:scale-[1.03]', contain ? 'object-contain' : 'object-cover')} />
          <span className="absolute inset-0 bg-ink/15 transition-colors group-hover:bg-ink/25" />
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 grid size-20 place-items-center rounded-full border border-paper/70 bg-paper/15 text-paper backdrop-blur-sm transition-transform duration-500 group-hover:scale-110">
            <Icon.play className="size-6 translate-x-0.5" />
          </span>
          <span className="absolute bottom-4 left-4 tag !bg-paper/90">{sound ? 'Full video · tap 🔊 for music' : '7 sec · video preview'}</span>
        </button>
      )}
      <Watermark size="md" />
    </div>
  );
}

/** Ambient looping video (muted) that plays only while on screen. */
export function AmbientVideo({ src, poster, className = '', label }: { src: string; poster: string; className?: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [load, setLoad] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setLoad(true); if (el.src) el.play().catch(() => {}); } else el.pause();
    }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => { if (load) ref.current?.play().catch(() => {}); }, [load]);
  return <video ref={ref} className={className} poster={asset(poster)} src={load ? asset(src) : undefined} muted loop playsInline preload="none" controlsList="nodownload" disablePictureInPicture aria-label={label} />;
}

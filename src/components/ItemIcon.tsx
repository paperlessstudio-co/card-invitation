// Line icons for the items inside a package ("What's inside"), in the style of the package showcases.
import type { ReactNode } from 'react';
import { cx } from '../lib/util';

const paths: Record<string, ReactNode> = {
  invitation: <><rect x="3" y="5.5" width="18" height="13" rx="1" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15" rx="1.5" /><path d="M3.5 9.5h17M8 3v4M16 3v4" /><path d="M7.5 13h1M11.5 13h1M15.5 13h1M7.5 16.5h1M11.5 16.5h1" strokeLinecap="round" /></>,
  heart: <path d="M12 19.5s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10Z" />,
  rsvp: <><path d="M3 9.5 12 4l9 5.5V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" /><path d="m3.5 10 8.5 5.5 8.5-5.5" /></>,
  pin: <><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>,
  home: <><path d="M4 10.5 12 4l8 6.5" /><path d="M6 9v11h12V9M10 20v-5.5h4V20" /></>,
  menu: <><path d="M7 3v7a2 2 0 0 0 2 2M7 3v18M4.5 3v5.5A2.5 2.5 0 0 0 7 11a2.5 2.5 0 0 0 2.5-2.5V3" /><path d="M17 21V3c-2 1-3 3.5-3 7v3h3" /></>,
  list: <><path d="M9 6.5h11M9 12h11M9 17.5h11" /><circle cx="5" cy="6.5" r=".9" fill="currentColor" /><circle cx="5" cy="12" r=".9" fill="currentColor" /><circle cx="5" cy="17.5" r=".9" fill="currentColor" /></>,
  qr: <><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" /><rect x="8.5" y="8.5" width="7" height="7" rx=".5" /></>,
  seating: <><circle cx="12" cy="12" r="3.2" /><circle cx="12" cy="4.8" r="1.4" /><circle cx="12" cy="19.2" r="1.4" /><circle cx="4.8" cy="12" r="1.4" /><circle cx="19.2" cy="12" r="1.4" /></>,
  play: <><circle cx="12" cy="12" r="8.5" /><path d="m10 8.5 5.5 3.5-5.5 3.5z" fill="currentColor" /></>,
  poster: <><rect x="5" y="3" width="14" height="18" rx="1" /><path d="m10.2 9.5 4.3 2.5-4.3 2.5z" fill="currentColor" /><path d="M8 17.5h8" /></>,
  photos: <><rect x="3.5" y="5" width="17" height="14" rx="1.5" /><circle cx="9" cy="10" r="1.6" /><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5" /></>,
  sign: <><rect x="4" y="4" width="16" height="11" rx="1" /><path d="M8 20l2-5M16 20l-2-5" /></>,
  card: <><rect x="4" y="5" width="16" height="14" rx="1" /><path d="M8 10h8M9.5 14h5" /></>,
};

/** Which icon a product gets: by its slug, then by the kind of product. */
export function itemIconKey(slug: string, kind?: string): string {
  if (kind === 'invitation' || slug.endsWith('-invitation')) return 'invitation';
  const bySlug: Record<string, string> = {
    'save-the-date': 'calendar', 'thank-you-card': 'heart', 'rsvp-card': 'rsvp', 'direction-card': 'pin',
    'welcome-screen': 'home', 'wedding-menu': 'menu', 'programme-card': 'list', 'qr-guestbook': 'qr',
    'seating-chart': 'seating', 'countdown-video': 'play', 'animated-poster': 'poster', 'photo-slideshow': 'photos',
    'highlight-video': 'play', 'event-animation': 'play', 'wedding-signage': 'sign', 'table-numbers': 'card',
  };
  return bySlug[slug] ?? 'card';
}

export function ItemIcon({ slug, kind, className }: { slug: string; kind?: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx('size-[18px]', className)} fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" aria-hidden data-icon={itemIconKey(slug, kind)}>
      {paths[itemIconKey(slug, kind)]}
    </svg>
  );
}

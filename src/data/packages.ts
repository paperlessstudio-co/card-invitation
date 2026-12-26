/**
 * All-in-One packages (owner's expansion brief, Phase 4). Shared by the website, the Studio Manager and the server.
 *
 * SOURCE OF TRUTH: the D1 table `bundles`, edited in /admin → All-in-One Packages. `seedBundles()` is only the
 * starting data (packages A–E from the brief, with the owner's choice of 2026-12-19 for A and E: "kekalkan RM49 tambah
 * barang"), added once and Hidden until the studio publishes them.
 *
 * Owner's rules: nothing hard-coded; a package is Available only when every product inside it can be sold (Available,
 * or made by the studio with a price and its details: no sample designs needed, owner 2026-12-19); the
 * saving is shown only when it can be worked out exactly from today's prices and is more than zero; one package price
 * for every invitation design (designs with their own prices included).
 */
import { designsIn, designsInSub, packagePrice } from './catalogue';
import { afterPromo, designPricesApply, productPrices, promoRunning, sellableInPackage, type Bundle, type BundleItem, type LibraryDesign, type Product } from './products';

/** Names of the invitation parts a package can include. */
export const INVITATION_PARTS: Record<string, string> = { image: 'Digital E-Card', video: 'Animated Video Invitation', 'video-image': 'Digital Invitation Bundle' };

export const bundleLabel = (b: Pick<Bundle, 'code' | 'name'>) => (b.code ? `Package ${b.code} · ${b.name}` : b.name);

/** The package's price now (its promotion applied while it runs). */
export function bundlePrice(b: Bundle, at = Date.now()): { regular: number; price: number } | null {
  if (b.price == null) return null;
  return { regular: b.price, price: promoRunning(b.promo, at) ? afterPromo(b.promo!, b.price) : b.price };
}

/** "Wedding Invitation (Digital Invitation Bundle)", "Photo Slideshow (60 seconds)", "Save the Date". */
export function itemName(i: BundleItem, products: Product[]) {
  const p = products.find((x) => x.slug === i.product);
  if (!p) return i.product;
  const extra = p.kind === 'invitation' ? INVITATION_PARTS[i.pkg ?? 'video-image'] ?? i.pkg : p.variations.find((v) => v.id === i.variation)?.label;
  return extra ? `${p.name} (${extra})` : p.name;
}

/**
 * The lowest price a customer pays today for one item bought on its own: the cheapest design of the invitation
 * category in that package, or the cheapest design / option of the product. Null when it has no price yet.
 * Works on the live catalogue (website) and on the catalogue loaded by the server (useLiveCatalogue).
 */
export function itemPrice(i: BundleItem, products: Product[], libraryDesigns: LibraryDesign[], at = Date.now()): number | null {
  const p = products.find((x) => x.slug === i.product);
  if (!p) return null;
  if (p.kind === 'invitation') {
    if (!p.link?.category) return null;
    const list = p.link.sub ? designsInSub(p.link.category, p.link.sub) : designsIn(p.link.category);
    const prices = list.map((d) => packagePrice(d, i.pkg ?? 'video-image')).filter((n): n is number => n != null);
    return prices.length ? Math.min(...prices) : null;
  }
  const own = designPricesApply(p) ? libraryDesigns.filter((d) => d.product === p.slug && d.status === 'published').flatMap((d) => productPrices(p, d, at)) : [];
  const lines = [...productPrices(p, null, at), ...own]
    .filter((l) => !i.variation || l.id === i.variation);
  return lines.length ? Math.min(...lines.map((l) => l.price)) : null;
}

export interface BundleValue {
  /** Sum of the items bought separately (null when an item has no price: then no saving is shown). */
  value: number | null;
  price: { regular: number; price: number } | null;
  /** value − price, only when both are known and the package really costs less; else null. */
  saving: number | null;
  lines: { item: BundleItem; name: string; price: number | null }[];
}

export function bundleValue(b: Bundle, products: Product[], libraryDesigns: LibraryDesign[], at = Date.now()): BundleValue {
  const lines = b.items.map((item) => ({ item, name: itemName(item, products), price: itemPrice(item, products, libraryDesigns, at) }));
  const value = lines.length && lines.every((l) => l.price != null) ? Math.round(lines.reduce((s, l) => s + l.price!, 0) * 100) / 100 : null;
  const price = bundlePrice(b, at);
  const saving = value != null && price && value - price.price > 0 ? Math.round((value - price.price) * 100) / 100 : null;
  return { value, price, saving, lines };
}

/**
 * What a package still needs before customers can buy it ([] = ready). `products` must carry the status customers
 * see (an Available product that isn't ready counts as Coming Soon). A made-to-order product that is still Coming
 * Soon on its own is fine once it has a price and its order details (decision D1, owner 2026-12-19).
 */
export function bundleProblems(b: Bundle, products: Product[]): string[] {
  const out: string[] = [];
  if (b.price == null) out.push('Set the package price.');
  if (b.items.length < 2) out.push('Add at least two products.');
  const missing = b.items.filter((i) => !products.some((p) => p.slug === i.product));
  if (missing.length) out.push(`Remove products that no longer exist: ${missing.map((i) => i.product).join(', ')}.`);
  const notReady = b.items.map((i) => products.find((p) => p.slug === i.product)).filter((p): p is Product => !!p && !sellableInPackage(p));
  const why = (p: Product) => p.status === 'hidden' ? `${p.name} is Hidden` : p.kind === 'invitation' ? `${p.name} must be Available (with published invitation designs)`
    : p.fulfilment === 'canva' ? `${p.name} (Canva template) must be Available` : `${p.name} needs a price and its order details`;
  if (notReady.length) out.push(`Not ready yet: ${[...new Set(notReady.map(why))].join('; ')}. No sample designs are needed.`);
  return out;
}

/** Products suggested with a package: Available ones that aren't inside it. */
export function bundleSuggestions(b: Bundle, products: Product[]): Product[] {
  const inside = new Set(b.items.map((i) => i.product));
  return b.recommends.map((s) => products.find((p) => p.slug === s)).filter((p): p is Product => !!p && p.status === 'available' && !inside.has(p.slug));
}

/* ================= starting data ================= */

const inv = (product: string): BundleItem => ({ product, pkg: 'video-image' });
const items = (...slugs: string[]): BundleItem[] => slugs.map((product) => ({ product }));
const WEDDING_BASE = ['save-the-date', 'rsvp-card', 'thank-you-card', 'welcome-screen'];

export function seedBundles(): Bundle[] {
  const base = (b: Partial<Bundle> & Pick<Bundle, 'slug' | 'code' | 'name' | 'short' | 'price' | 'items'>, sort: number): Bundle =>
    ({ description: '', status: 'hidden', promo: null, recommends: [], labels: [], featured: false, cover: null, ...b, sort });
  return [
    base({ slug: 'engagement-essentials', code: 'A', name: 'Engagement Essentials', price: 49, short: 'Invitation, save the date, RSVP, thank you and direction cards for your engagement',
      items: [inv('engagement-invitation'), ...items('save-the-date', 'thank-you-card', 'rsvp-card', 'direction-card')], recommends: ['welcome-screen', 'programme-card'] }, 10),
    base({ slug: 'wedding-essentials', code: 'B', name: 'Wedding Essentials', price: 69, short: 'The wedding basics in one matching set',
      items: [inv('wedding-invitation'), ...items(...WEDDING_BASE)], recommends: ['wedding-menu', 'qr-guestbook', 'programme-card', 'direction-card'] }, 20),
    base({ slug: 'complete-wedding-kit', code: 'C', name: 'Complete Wedding Kit', price: 99, short: 'From the invitation to the guestbook QR, all in one style',
      items: [inv('wedding-invitation'), ...items(...WEDDING_BASE, 'wedding-menu', 'programme-card', 'qr-guestbook')], recommends: ['seating-chart', 'direction-card', 'table-numbers', 'countdown-video'] }, 30),
    base({ slug: 'premium-wedding-experience', code: 'D', name: 'Premium Wedding Experience', price: 149, short: 'The full set, with seating chart, directions and a countdown video',
      items: [inv('wedding-invitation'), ...items(...WEDDING_BASE, 'wedding-menu', 'programme-card', 'qr-guestbook', 'seating-chart', 'direction-card', 'countdown-video')],
      recommends: ['table-numbers', 'wedding-signage', 'photo-slideshow'] }, 40),
    base({ slug: 'birthday-celebration-kit', code: 'E', name: 'Birthday Celebration Kit', price: 49, short: 'Invitation, animated poster, save the date and thank you card',
      items: [inv('birthday-invitation'), ...items('animated-poster', 'thank-you-card', 'save-the-date')], recommends: ['photo-slideshow'] }, 50),
  ];
}

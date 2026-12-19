/**
 * The website side of the divisions and products (expansion Phase 3): what customers see on /products. Everything
 * here reads the live catalogue (`expansion` in catalogue.ts), which the server only sends once the studio
 * switched the new products on (or in the admin preview). Hidden products and divisions never reach the website.
 */
import { collectionBySlug } from './collections';
import { designsIn, designsInSub, expansion, money, priceFrom, subPath, type Design } from './catalogue';
import { bundleLabel, bundlePrice, bundleSuggestions, bundleValue, itemName } from './packages';
import { picksDesign, productFrom, productPrices, type Bundle, type Division, type LibraryDesign, type Picture, type Product } from './products';

/** The owner's words (2026-12-19), shown wherever customers add stationery (design-first ordering). */
export const INSPIRATION_NOTE = 'All additional stationery will be custom-designed to complement your selected invitation theme. Sample designs are for visual reference only.';

/** True when the website shows the new divisions and products. */
export const shopOn = () => !!expansion;

const bySort = <T extends { sort: number; name: string }>(a: T, b: T) => a.sort - b.sort || a.name.localeCompare(b.name);

export const productsIn = (division: string): Product[] => (expansion?.products ?? []).filter((p) => p.division === division).sort(bySort);

/** Divisions that have something to show, in the studio's order. */
export const shopDivisions = (): Division[] => (expansion?.divisions ?? []).slice().sort(bySort).filter((d) => productsIn(d.slug).length > 0);
export const divisionBySlug = (slug: string) => shopDivisions().find((d) => d.slug === slug);
export const productBySlug = (slug: string) => expansion?.products.find((p) => p.slug === slug);

export const divisionPath = (d: Division | string) => `/products/${typeof d === 'string' ? d : d.slug}`;

/** Invitation products open their existing category page; every other product has its own page. */
export const productPath = (p: Product) =>
  p.kind === 'invitation'
    ? (p.link?.sub ? subPath(p.link.category, p.link.sub) : p.link?.category ? `/collections/${p.link.category}` : '/custom-design')
    : `/products/${p.division}/${p.slug}`;

/** The published Design Library designs of a product (only for Available / Custom Order products). */
export const designsOf = (p: Product): LibraryDesign[] =>
  (expansion?.designs ?? []).filter((d) => d.product === p.slug).sort((a, b) => a.sort - b.sort || a.code.localeCompare(b.code));

/** Invitation designs behind an invitation product (its category, or one sub-category of it). */
export const invitationDesigns = (p: Product): Design[] =>
  p.kind !== 'invitation' || !p.link?.category ? [] : p.link.sub ? designsInSub(p.link.category, p.link.sub) : designsIn(p.link.category);

/** A real picture for a product's card: its own cover, else its first design's picture. None = branded placeholder. */
export function productPicture(p: Product): Picture | null {
  if (p.cover?.image) return p.cover;
  if (p.kind === 'invitation') {
    const list = invitationDesigns(p);
    const c = p.link ? collectionBySlug(p.link.category) : undefined;
    const d = (!p.link?.sub && list.find((x) => x.code === c?.cover)) || list[0];
    return d ? { image: d.colourways[0].image, thumb: d.colourways[0].thumb, alt: `${d.name} invitation` } : null;
  }
  return designsOf(p).find((d) => d.cover?.image)?.cover ?? null;
}

/** "from RM8" / "RM15" / null for a product card, with the regular price when a promotion lowers it. */
export function productPriceText(p: Product): { text: string; regular?: string } | null {
  if (p.kind === 'invitation') {
    const prices = invitationDesigns(p).map(priceFrom).filter((n): n is number => n !== null);
    return prices.length ? { text: `from ${money(Math.min(...prices))}` } : null;
  }
  const low = productFrom(p, designsOf(p));
  if (!low) return null;
  const several = p.priceFrom || p.variations.length > 1 || (picksDesign(p) && designsOf(p).some((d) => d.price && Object.keys(d.price).length));
  return { text: `${several ? 'from ' : ''}${money(low.price)}`, regular: low.price < low.regular ? money(low.regular) : undefined };
}

/** Only Available products are ever suggested to customers (owner's brief: no pushing what can't be bought). */
export const suggestionsFor = (p: Product): Product[] =>
  p.recommends.map(productBySlug).filter((x): x is Product => !!x && x.status === 'available' && x.slug !== p.slug);

/** Enquiry message for a product (Threads can't prefill messages: the customer copies and pastes it). */
export function productMessage(p: Product, d?: LibraryDesign | null, option?: string) {
  // Made products: a design is only a sample the customer liked; the product's own price applies.
  const own = picksDesign(p);
  const lines = productPrices(p, own ? d : null);
  const line = lines.find((l) => l.id === option) ?? lines[0];
  const price = line ? `${p.priceFrom ? 'from ' : ''}${money(line.price)}${line.price < line.regular ? ' (Promo)' : ''}` : '';
  return [
    "Hi Paperless Studio! I'm interested in this product.",
    '',
    `Product: ${p.name}`,
    ...(d ? (own ? [`Design: ${d.name}`, `Design Code: ${d.code}`] : [`Sample I like: ${d.name} (${d.code})`]) : []),
    ...(line && p.variations.length ? [`Option: ${line.label}`] : []),
    ...(own ? [] : ['Invitation design to match: ']),
    ...(price ? [`Price: ${price}`] : []),
    'Event date: ',
    '',
    "I'd like to know the next steps. Thank you!",
  ].join('\n');
}

/** Message for a product the studio makes on request (status Custom Order). */
export function productCustomMessage(p: Product, d?: LibraryDesign | null) {
  return [
    "Hi Paperless Studio! I'd like to request a custom order.",
    '',
    `Product: ${p.name}`,
    ...(d ? [`Reference design: ${d.name} (${d.code})`] : []),
    'Occasion: ',
    'Event date: ',
    'Details: ',
    '',
    'Please share the price and the next steps. Thank you!',
  ].join('\n');
}


/* ================= All-in-One packages (Phase 4) ================= */

/** Packages customers can see (never Hidden ones), in the studio's order. */
export const shopBundles = (): Bundle[] => (expansion?.bundles ?? []).slice().sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
export const bundleBySlug = (slug: string) => shopBundles().find((b) => b.slug === slug);
export const bundlePath = (b: Bundle | string) => `/packages/${typeof b === 'string' ? b : b.slug}`;

/** Worth bought separately and the saving, at today's prices (saving null = not shown). */
export const bundleWorth = (b: Bundle) => bundleValue(b, expansion?.products ?? [], expansion?.designs ?? []);
/** The saving shown to customers: only for an Available package whose saving is exact and above zero. */
export const bundleSaving = (b: Bundle) => (b.status === 'available' ? bundleWorth(b).saving : null);
export const bundleItemNames = (b: Bundle) => b.items.map((i) => itemName(i, expansion?.products ?? []));
/** Extras for a package: Available products that aren't inside it. */
export const bundleExtras = (b: Bundle) => bundleSuggestions(b, expansion?.products ?? []);

/** Enquiry message for a package (copied for Threads). */
export function bundleMessage(b: Bundle) {
  const price = bundlePrice(b);
  return [
    "Hi Paperless Studio! I'm interested in this package.",
    '',
    `Package: ${bundleLabel(b)}`,
    ...(price ? [`Price: ${money(price.price)}${price.price < price.regular ? ' (Promo)' : ''}`] : []),
    `Includes: ${bundleItemNames(b).join(', ')}`,
    'Event date: ',
    '',
    'Invitation design I like: ',
    '',
    "I'd like to know the next steps. Thank you!",
  ].join('\n');
}

/** A product link into the order form: /order?product=…&design=…&option=… */
export const productOrderLink = (p: Product, design?: string, option?: string) =>
  `/order?product=${p.slug}${design ? `&design=${design}` : ''}${option && option !== 'base' ? `&option=${option}` : ''}`;
/** A package link into the order form. */
export const bundleOrderLink = (slug: string) => `/order?bundle=${slug}`;

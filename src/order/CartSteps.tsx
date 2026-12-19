// The order form's parts for the new products (expansion Phase 5): an All-in-One package, extra products with
// their option, the products' questions, and their lines on the review. Only used while the new products are on the
// website (`shopOn()`); invitation-only orders look exactly as before.
// Design-first ordering (owner, 2026-12-19): the customer chooses an invitation design first; every product the
// studio makes is custom-designed to match it, so customers never pick a template for RSVP, Thank You, Menu…
// Sample designs are inspiration only. Only Canva templates (the design IS the product) still have a design picker.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { addonFits, addonPrice, addons, designPackages, money, type Design } from '../data/catalogue';
import { bundleLabel, bundlePrice, INVITATION_PARTS } from '../data/packages';
import { PRODUCT_FIELDS, picksDesign, productPrices, type Bundle, type LibraryDesign, type Product } from '../data/products';
import { INSPIRATION_NOTE, designsOf, invitationDesigns, productBySlug, productPath, productsIn, shopBundles, shopDivisions } from '../data/shop';
export { INSPIRATION_NOTE };
import { asset, cx } from '../lib/util';
import { Watermark } from '../components/Media';
import {
  bundleInvite, bundleLines, cartDesigns, cartProduct, hasInvite, isOptionalField, itemLines, MAX_ITEMS, neededFields, orderBundle, orderDesign,
  type CartItem, type OrderInput,
} from './shared';
import { Choice, Field, Note, niceDate } from './parts';

type Edit = (fn: (o: OrderInput) => OrderInput) => void;
const priceText = (regular: number, price: number) => (price < regular ? <><s className="mr-1 font-sans text-[0.7em] opacity-60">{money(regular)}</s>{money(price)}</> : money(price));
const firstDesign = (p: Product) => (picksDesign(p) ? cartDesigns(p.slug)[0]?.code ?? '' : '');
const firstOption = (p: Product) => p.variations[0]?.id ?? '';


/** A product can be put in the cart: Available, and (Canva templates only) with at least one design to choose. */
const orderable = (p: Product) => p.kind === 'product' && p.status === 'available' && (!picksDesign(p) || cartDesigns(p.slug).length > 0);

/** "Custom-designed to match W01 · Wedding Floral Elegance · Sage" for a product the studio makes. */
function Matches({ d, colour }: { d?: Design; colour?: string }) {
  return <p className="mt-1 text-[0.86rem] text-ink-soft" data-testid="matches">{d ? <>Custom-designed to match <strong className="font-medium text-ink">{d.code} · {d.name}</strong>{colour ? ` · ${colour}` : ''}</> : 'Custom-designed to match your invitation design'}</p>;
}

/** A link to a product's sample designs (only when the studio uploaded some): inspiration only, nothing to pick. */
function Samples({ p }: { p: Product }) {
  if (picksDesign(p) || !designsOf(p).length) return null;
  return <Link to={productPath(p)} target="_blank" rel="noopener" className="mt-1 inline-block text-[0.82rem] underline underline-offset-4" data-testid="samples-link">See sample designs (for inspiration) ↗</Link>;
}

/**
 * The All-in-One packages a customer can choose for an invitation design: Available ones whose invitation is in that
 * design's category and offers its part (decision D4: packages without an invitation aren't offered here).
 */
export function packagesFor(d?: Design): Bundle[] {
  if (!d) return [];
  return shopBundles().filter((b) => {
    if (b.status !== 'available') return false;
    const inv = bundleInvite(b), p = inv ? cartProduct(inv.product) : undefined;
    return !!p && invitationDesigns(p).some((x) => x.code === d.code) && designPackages(d).some((x) => x.id === inv!.pkg);
  });
}

/** Pictures of a product's designs to choose from. */
function DesignPicker({ product, value, onChange, label }: { product: Product; value: string; onChange: (code: string) => void; label: string }) {
  const list = cartDesigns(product.slug);
  return (
    <div role="radiogroup" aria-label={label} className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="cart-designs">
      {list.map((d: LibraryDesign) => (
        <button key={d.code} type="button" role="radio" aria-checked={d.code === value} onClick={() => onChange(d.code)} data-code={d.code}
          className={cx('overflow-hidden border bg-white text-left', d.code === value ? 'border-ink outline outline-1 outline-ink' : 'border-line hover:border-taupe')}>
          <span className="relative block aspect-[4/5] bg-cream">{d.cover && <img src={asset(d.cover.thumb || d.cover.image)} alt="" loading="lazy" className="absolute inset-0 m-auto max-h-[90%] max-w-[90%] object-contain" />}<Watermark /></span>
          <span className="block px-2 py-1.5 text-[0.78rem] leading-tight"><strong className="block font-medium">{d.code}</strong>{d.name}</span>
        </button>
      ))}
    </div>
  );
}

function OptionSelect({ product, design, value, onChange, id }: { product: Product; design?: LibraryDesign; value: string; onChange: (v: string) => void; id: string }) {
  if (!product.variations.length) return null;
  const lines = productPrices(product, design);
  return (
    <label className="mt-3 block text-[0.9rem]" htmlFor={id}>Option
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="field mt-1 !min-h-11 !py-2 !text-base">
        {lines.map((l) => <option key={l.id} value={l.id}>{l.label} · {money(l.price)}</option>)}
      </select>
    </label>
  );
}

/* ================= the package step ================= */

/**
 * The package: its price, what's inside (each product custom-designed to match the invitation design; a design to
 * choose only for Canva templates), and the invitation's add-ons. `compact` leaves out the price card (shown by the
 * package list above it).
 */
export function StepBundle({ o, d, edit, errors, compact = false }: { o: OrderInput; d?: Design; edit: Edit; errors: Record<string, string>; compact?: boolean }) {
  const b = orderBundle(o);
  if (!b) return <Note>This package can’t be ordered right now. Go back one step to remove it.</Note>;
  const bp = bundlePrice(b);
  const inv = bundleInvite(b);
  const lines = bundleLines(o);
  const setPick = (i: number, patch: Partial<{ design: string; option: string }>) => edit((ord) => {
    const picks = [...ord.picks];
    while (picks.length <= i) picks.push({ design: '', option: '' });
    picks[i] = { ...picks[i], ...patch };
    return { ...ord, picks };
  });
  const toggle = (id: string) => edit((ord) => ({ ...ord, addons: ord.addons.includes(id) ? ord.addons.filter((x) => x !== id) : [...ord.addons, id] }));
  return (
    <>
      {!compact && (
        <div className="mt-6 border border-line bg-white p-4" data-testid="cart-bundle">
          <p className="eyebrow !text-[0.62rem]">All-in-One package</p>
          <p className="mt-1 flex items-baseline justify-between gap-3"><strong className="font-serif text-[1.5rem] font-normal leading-tight">{bundleLabel(b)}</strong>{bp && <span className="whitespace-nowrap font-serif text-[1.6rem]">{priceText(bp.regular, bp.price)}</span>}</p>
          <p className="mt-1 text-[0.88rem] text-ink-soft">One price for everything inside, for every design.</p>
        </div>
      )}
      <p className={cx(compact ? 'mt-6' : 'mt-5', 'eyebrow !text-[0.62rem]')} data-testid={compact ? 'cart-bundle' : undefined}>Included in {bundleLabel(b)}</p>
      <ul className="mt-2 grid gap-3">
        {inv && (
          <li className="border border-line bg-white p-4">
            <p className="font-medium">{cartProduct(inv.product)?.name} ({INVITATION_PARTS[inv.pkg ?? 'video-image']})</p>
            <p className="text-[0.88rem] text-ink-soft">{d ? `${d.code} · ${d.name} · ${o.design.colour}` : 'Choose its design in the previous step.'}</p>
          </li>
        )}
        {lines.map((l) => {
          const p = l.product;
          const it = b.items[l.pos];
          if (!p) return null;
          const pick = o.picks[l.pos] ?? { design: '', option: '' };
          return (
            <li key={l.pos} className="border border-line bg-white p-4" data-error={errors[`picks.${l.pos}`] ? 'true' : undefined} tabIndex={-1} data-pick={p.slug}>
              <p className="font-medium">{p.name}{it.variation ? ` (${p.variations.find((v) => v.id === it.variation)?.label ?? ''})` : ''}</p>
              {picksDesign(p) ? <>
                <p className="text-[0.86rem] text-ink-soft">Choose its design · editable Canva template</p>
                <DesignPicker product={p} value={pick.design} onChange={(code) => setPick(l.pos, { design: code })} label={`Design for ${p.name}`} />
              </> : <><Matches d={d} colour={o.design.colour} /><Samples p={p} /></>}
              {!it.variation && <OptionSelect id={`o-pick-${l.pos}`} product={p} design={l.design} value={pick.option || firstOption(p)} onChange={(v) => setPick(l.pos, { option: v })} />}
              {errors[`picks.${l.pos}`] && <p role="alert" className="mt-2 text-[0.86rem] text-[#a5552f]">{errors[`picks.${l.pos}`]}</p>}
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-[0.86rem] text-ink-soft" data-testid="inspiration-note">{INSPIRATION_NOTE}</p>
      {inv && d && (
        <fieldset className="mt-7">
          <legend className="text-[0.92rem]">Add-ons for the invitation</legend>
          <div className="mt-2 grid gap-2.5">
            {addons.filter((a) => addonPrice(d, a.id) !== null).map((a) => {
              const fits = addonFits(a.id, inv.pkg!, d);
              return <Choice key={a.id} kind="checkbox" name={`addon-${a.id}`} checked={fits && o.addons.includes(a.id)} disabled={!fits} onSelect={() => toggle(a.id)}
                title={`Add ${a.label}`} text={fits ? a.text : 'Not available with this package.'} price={`+${money(addonPrice(d, a.id)!)}`} />;
            })}
          </div>
        </fieldset>
      )}
    </>
  );
}

/** Picks a package's designs to start with (the first design of each product) when a package is chosen. */
export const startPicks = (o: OrderInput): OrderInput => {
  const b = orderBundle(o);
  if (!b) return o;
  return { ...o, picks: b.items.map((it, i) => {
    const p = cartProduct(it.product);
    const had = o.picks[i];
    return p && p.kind === 'product' ? { design: picksDesign(p) ? had?.design || firstDesign(p) : '', option: had?.option || it.variation || firstOption(p) } : { design: '', option: '' };
  }) };
};

/* ================= the extras step ================= */

/** Suggestions for this order: what the invitation, the package and the chosen products recommend (Available only). */
function suggestions(o: OrderInput, d?: Design): Product[] {
  const inside = new Set([...o.items.map((i) => i.product), ...(orderBundle(o)?.items.map((i) => i.product) ?? [])]);
  const from: string[] = [];
  if (d) {
    const inv = (productsIn('invitations').length ? productsIn('invitations') : []).find((p) => p.kind === 'invitation' && p.link?.category === d.collection && (!p.link.sub || p.link.sub === d.sub));
    if (inv) from.push(...inv.recommends);
  }
  const b = orderBundle(o);
  if (b) from.push(...b.recommends);
  for (const it of o.items) from.push(...(cartProduct(it.product)?.recommends ?? []));
  return [...new Set(from)].map((s) => cartProduct(s)).filter((p): p is Product => !!p && orderable(p) && !inside.has(p.slug) && (!canvaOnly(o) || picksDesign(p)));
}

/** Products that can be put in the cart right now (Available; Canva templates with ≥1 design). `canva` = templates only. */
export const buyableProducts = (only?: 'canva' | 'made'): Product[] => shopDivisions().flatMap((dv) => productsIn(dv.slug))
  .filter((p) => orderable(p) && (!only || (only === 'canva') === picksDesign(p)));

/** An order of Canva templates only: no invitation and no design to match (decision D3). */
export const canvaOnly = (o: OrderInput) => o.type === 'catalogue' && !hasInvite(o) && !o.bundle && !o.design.code && o.items.every((i) => { const p = cartProduct(i.product); return !p || picksDesign(p); });

export function StepExtras({ o, d, edit, errors }: { o: OrderInput; d?: Design; edit: Edit; errors: Record<string, string> }) {
  const lines = itemLines(o);
  const sugg = suggestions(o, d);
  const templates = canvaOnly(o);
  // Everything else that can be bought (not what is already in the package or the cart: never charged twice).
  const inside = new Set([...o.items.map((i) => i.product), ...(orderBundle(o)?.items.map((i) => i.product) ?? [])]);
  const all = buyableProducts(templates ? 'canva' : undefined).filter((p) => !inside.has(p.slug));
  const add = (p: Product) => edit((ord) => (ord.items.length >= MAX_ITEMS ? ord : { ...ord, items: [...ord.items, { product: p.slug, design: firstDesign(p), option: firstOption(p) }] }));
  const setItem = (i: number, patch: Partial<CartItem>) => edit((ord) => ({ ...ord, items: ord.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const remove = (i: number) => edit((ord) => ({ ...ord, items: ord.items.filter((_, j) => j !== i) }));
  const onlyProducts = !hasInvite(o) && !o.bundle;
  const build = !o.bundle && !templates;
  return (
    <>
      <p className="mt-6 text-ink-soft">{templates ? 'Choose the Canva templates you’d like. Each one is the design you pick, ready for you to edit.'
        : o.bundle ? <>Add anything that isn’t in your package (optional: tap Continue to skip). Items already in your package aren’t listed, so nothing is charged twice.</>
        : <>Add the items you need{d ? <>, each custom-designed to match <strong className="font-medium text-ink">{d.code} · {d.name}</strong></> : ''}. The total updates as you go.{hasInvite(o) ? ' This step is optional: tap Continue to skip it.' : ''}</>}</p>
      {!templates && <p className="mt-2 text-[0.86rem] text-ink-soft" data-testid="inspiration-note">{INSPIRATION_NOTE}</p>}
      {lines.length > 0 && (
        <ul className="mt-5 grid gap-3" data-testid="cart-items">
          {lines.map((l) => {
            const it = o.items[l.pos];
            const p = l.product;
            return (
              <li key={l.pos} className="border border-line bg-white p-4" data-item={it.product} data-error={errors[`items.${l.pos}`] ? 'true' : undefined} tabIndex={-1}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-medium">{p?.name ?? 'Product no longer available'}</p>
                  {l.price && <span className="whitespace-nowrap font-serif text-[1.4rem]">{priceText(l.price.regular, l.price.price)}</span>}
                </div>
                {p && p.status === 'available' && <>
                  {picksDesign(p)
                    ? <DesignPicker product={p} value={it.design} onChange={(code) => setItem(l.pos, { design: code })} label={`Design for ${p.name}`} />
                    : <><Matches d={d} colour={o.design.colour} /><Samples p={p} /></>}
                  <OptionSelect id={`o-item-${l.pos}`} product={p} design={l.design} value={it.option} onChange={(v) => setItem(l.pos, { option: v })} />
                  {p.fulfilment === 'canva' && <p className="mt-2 text-[0.84rem] text-ink-soft">Editable Canva template: you get the template link after we confirm your payment.</p>}
                </>}
                {errors[`items.${l.pos}`] && <p role="alert" className="mt-2 text-[0.86rem] text-[#a5552f]">{errors[`items.${l.pos}`]}</p>}
                <button type="button" onClick={() => remove(l.pos)} className="btn btn-ghost mt-2 !min-h-10 !px-0 !text-[0.68rem]" aria-label={`Remove ${p?.name ?? 'product'}`}>Remove</button>
              </li>
            );
          })}
        </ul>
      )}
      {errors.items && <p data-error="true" tabIndex={-1} role="alert" className="mt-3 text-[0.86rem] text-[#a5552f]">{errors.items}</p>}
      {!build && sugg.length > 0 && o.items.length < MAX_ITEMS && (
        <section className="mt-7" data-testid="cart-suggestions">
          <h2 className="font-serif text-[1.4rem]">You may also like</h2>
          <ul className="mt-3 grid gap-2.5">
            {sugg.slice(0, 4).map((p) => <AddRow key={p.slug} p={p} onAdd={() => add(p)} />)}
          </ul>
        </section>
      )}
      {o.items.length < MAX_ITEMS && all.length > 0 && (
        <details className="mt-6 border-t border-line pt-4" open={build || (onlyProducts && !o.items.length)}>
          <summary className="cursor-pointer text-[0.92rem]">{templates ? 'Canva templates you can order' : 'Everything you can add'} ({all.length})</summary>
          <ul className="mt-3 grid gap-2.5" data-testid="cart-all">
            {all.map((p) => <AddRow key={p.slug} p={p} onAdd={() => add(p)} />)}
          </ul>
        </details>
      )}
      {!all.length && onlyProducts && !o.items.length && <Note>No products can be ordered online yet. Please go back and choose an invitation.</Note>}
    </>
  );
}

function AddRow({ p, onAdd }: { p: Product; onAdd: () => void }) {
  // Made products: the product's own price (samples are inspiration only). Canva templates: their designs' prices.
  const lines = picksDesign(p) ? cartDesigns(p.slug).flatMap((d) => productPrices(p, d)) : productPrices(p);
  const low = lines.length ? lines.reduce((a, b) => (b.price < a.price ? b : a)) : null;
  return (
    <li className="flex items-center justify-between gap-3 border border-line bg-white px-4 py-3" data-add={p.slug}>
      <span className="min-w-0"><span className="block font-medium">{p.name}</span><span className="block text-[0.84rem] text-ink-soft">{p.short}</span><Samples p={p} /></span>
      <span className="flex shrink-0 items-center gap-3">
        {low && <span className="font-serif text-[1.2rem]">{lines.length > 1 && low.price !== Math.max(...lines.map((l) => l.price)) ? <span className="mr-1 font-sans text-[0.7rem]">from</span> : null}{money(low.price)}</span>}
        <button type="button" onClick={onAdd} className="btn btn-outline !min-h-10 !px-3 !py-1.5 !text-[0.66rem]" aria-label={`Add ${p.name}`}>+ Add</button>
      </span>
    </li>
  );
}

/* ================= the products' questions ================= */

const AREA = new Set(['message', 'rsvp', 'menu', 'programme', 'directions', 'tables', 'seating', 'notes', 'names', 'venue']);

export function ProductQuestions({ o, edit, errors, setErrors, today }: { o: OrderInput; edit: Edit; errors: Record<string, string>; setErrors: (fn: (e: Record<string, string>) => Record<string, string>) => void; today: string }) {
  const ids = neededFields(o).filter((id) => id !== 'photos');
  if (!ids.length) return null;
  const names = [...new Set([...bundleLines(o), ...itemLines(o)].filter((l) => l.product?.fulfilment === 'made').map((l) => l.product!.name))];
  return (
    <section className="mt-8" data-testid="product-questions">
      <h2 className="font-serif text-[1.5rem]">For your {names.length === 1 ? names[0] : 'products'}</h2>
      {names.length > 1 && <p className="mt-1 text-[0.88rem] text-ink-soft">{names.join(', ')}</p>}
      {ids.map((id) => {
        const f = PRODUCT_FIELDS.find((x) => x.id === id)!;
        const key = `details.${id}`;
        const value = o.details[id] ?? '';
        // The notes box: customisation requests for everything the studio makes (owner, 2026-12-19).
        const label = id === 'notes' ? 'Notes for your stationery' : f.label;
        const help = id === 'notes' ? 'Wording, colours or anything you’d like changed or added. Everything is designed to match your invitation.' : f.help;
        return <Field key={id} id={`o-details-${id}`} label={label} required={!isOptionalField(id)} help={id === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? niceDate(value) : help || undefined}
          type={id === 'date' ? 'date' : 'text'} min={id === 'date' ? today : undefined} area={AREA.has(id)} rows={3} value={value} error={errors[key]}
          onChange={(v) => { edit((ord) => ({ ...ord, details: { ...ord.details, [id]: v } })); if (errors[key]) setErrors(({ [key]: _, ...rest }) => rest); }} />;
      })}
    </section>
  );
}

/** True when the chosen products ask for photos (uploaded as pictures with the order). */
export const asksPhotos = (o: OrderInput) => neededFields(o).includes('photos');

/* ================= review ================= */

export function cartRows(o: OrderInput): [string, ReactNode][] {
  const b = orderBundle(o), d = orderDesign(o);
  const rows: [string, ReactNode][] = [];
  if (b) rows.push(['Package', bundleLabel(b)]);
  const what = (l: ReturnType<typeof itemLines>[number]) => `${l.product!.name} · ${l.design ? `${l.design.code} ${l.design.name}` : d ? `matches ${d.code}` : 'matches your invitation'}${l.product!.variations.length && l.price ? ` · ${l.price.label}` : ''}`;
  for (const l of bundleLines(o)) if (l.product) rows.push([`In the package`, what(l)]);
  for (const l of itemLines(o)) if (l.product) rows.push([o.bundle ? 'Extra' : 'Item', what(l)]);
  return rows;
}
export const detailRows = (o: OrderInput): [string, string][] =>
  neededFields(o).filter((id) => id !== 'photos').map((id) => [PRODUCT_FIELDS.find((f) => f.id === id)!.label, id === 'date' ? niceDate(o.details[id] ?? '') : o.details[id] ?? '']);

/** The product for a link (only one that can be ordered). */
export const linkedProduct = (slug: string | null) => { const p = slug ? productBySlug(slug) : undefined; return p && p.kind === 'product' && p.status === 'available' ? p : undefined; };

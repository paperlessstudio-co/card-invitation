// The order form's parts for the new products (expansion Phase 5): an All-in-One package, extra products with
// their design and option, the products' questions, and their lines on the review. Only used while the new products
// are on the website (`shopOn()`); invitation-only orders look exactly as before.
import type { ReactNode } from 'react';
import { addonFits, addonPrice, addons, money, type Design } from '../data/catalogue';
import { bundleLabel, bundlePrice, INVITATION_PARTS } from '../data/packages';
import { PRODUCT_FIELDS, productPrices, type LibraryDesign, type Product } from '../data/products';
import { productBySlug, productsIn, shopDivisions } from '../data/shop';
import { asset, cx } from '../lib/util';
import { Watermark } from '../components/Media';
import {
  bundleInvite, bundleLines, cartDesigns, cartProduct, hasInvite, isOptionalField, itemLines, MAX_ITEMS, neededFields, orderBundle,
  type CartItem, type OrderInput,
} from './shared';
import { Choice, Field, Note, niceDate } from './parts';

type Edit = (fn: (o: OrderInput) => OrderInput) => void;
const priceText = (regular: number, price: number) => (price < regular ? <><s className="mr-1 font-sans text-[0.7em] opacity-60">{money(regular)}</s>{money(price)}</> : money(price));
const firstDesign = (p: Product) => cartDesigns(p.slug)[0]?.code ?? '';
const firstOption = (p: Product) => p.variations[0]?.id ?? '';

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

/** The package: its price, what's inside, a design for each product inside, and the invitation's add-ons. */
export function StepBundle({ o, d, edit, errors }: { o: OrderInput; d?: Design; edit: Edit; errors: Record<string, string> }) {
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
      <div className="mt-6 border border-line bg-white p-4" data-testid="cart-bundle">
        <p className="eyebrow !text-[0.62rem]">All-in-One package</p>
        <p className="mt-1 flex items-baseline justify-between gap-3"><strong className="font-serif text-[1.5rem] font-normal leading-tight">{bundleLabel(b)}</strong>{bp && <span className="whitespace-nowrap font-serif text-[1.6rem]">{priceText(bp.regular, bp.price)}</span>}</p>
        <p className="mt-1 text-[0.88rem] text-ink-soft">One price for everything inside, for every design.</p>
      </div>
      <ul className="mt-4 grid gap-3">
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
              <p className="text-[0.86rem] text-ink-soft">Choose its design{p.fulfilment === 'canva' ? ' · editable Canva template' : ''}</p>
              <DesignPicker product={p} value={pick.design} onChange={(code) => setPick(l.pos, { design: code })} label={`Design for ${p.name}`} />
              {!it.variation && <OptionSelect id={`o-pick-${l.pos}`} product={p} design={l.design} value={pick.option || firstOption(p)} onChange={(v) => setPick(l.pos, { option: v })} />}
              {errors[`picks.${l.pos}`] && <p role="alert" className="mt-2 text-[0.86rem] text-[#a5552f]">{errors[`picks.${l.pos}`]}</p>}
            </li>
          );
        })}
      </ul>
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
    return p && p.kind === 'product' ? { design: had?.design || firstDesign(p), option: had?.option || it.variation || firstOption(p) } : { design: '', option: '' };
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
  return [...new Set(from)].map((s) => cartProduct(s)).filter((p): p is Product => !!p && p.kind === 'product' && p.status === 'available' && !inside.has(p.slug) && cartDesigns(p.slug).length > 0);
}

/** Products that can be put in the cart right now (Available, with ≥1 design). */
export const buyableProducts = (): Product[] => shopDivisions().flatMap((dv) => productsIn(dv.slug)).filter((p) => p.kind === 'product' && p.status === 'available' && cartDesigns(p.slug).length > 0);

export function StepExtras({ o, d, edit, errors }: { o: OrderInput; d?: Design; edit: Edit; errors: Record<string, string> }) {
  const lines = itemLines(o);
  const sugg = suggestions(o, d);
  // Everything else that can be bought (not what is already in the package or the cart).
  const inside = new Set([...o.items.map((i) => i.product), ...(orderBundle(o)?.items.map((i) => i.product) ?? [])]);
  const all = buyableProducts().filter((p) => !inside.has(p.slug));
  const add = (p: Product) => edit((ord) => (ord.items.length >= MAX_ITEMS ? ord : { ...ord, items: [...ord.items, { product: p.slug, design: firstDesign(p), option: firstOption(p) }] }));
  const setItem = (i: number, patch: Partial<CartItem>) => edit((ord) => ({ ...ord, items: ord.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const remove = (i: number) => edit((ord) => ({ ...ord, items: ord.items.filter((_, j) => j !== i) }));
  const onlyProducts = !hasInvite(o) && !o.bundle;
  return (
    <>
      <p className="mt-6 text-ink-soft">{onlyProducts ? 'Choose the products you’d like. Each one is made in the design you pick.' : 'Matching extras for your event. This step is optional: tap Continue to skip it.'}</p>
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
                  <DesignPicker product={p} value={it.design} onChange={(code) => setItem(l.pos, { design: code })} label={`Design for ${p.name}`} />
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
      {sugg.length > 0 && o.items.length < MAX_ITEMS && (
        <section className="mt-7" data-testid="cart-suggestions">
          <h2 className="font-serif text-[1.4rem]">You may also like</h2>
          <ul className="mt-3 grid gap-2.5">
            {sugg.slice(0, 4).map((p) => <AddRow key={p.slug} p={p} onAdd={() => add(p)} />)}
          </ul>
        </section>
      )}
      {o.items.length < MAX_ITEMS && all.length > 0 && (
        <details className="mt-6 border-t border-line pt-4" open={onlyProducts && !o.items.length}>
          <summary className="cursor-pointer text-[0.92rem]">All products you can order ({all.length})</summary>
          <ul className="mt-3 grid gap-2.5" data-testid="cart-all">
            {all.map((p) => <AddRow key={p.slug} p={p} onAdd={() => add(p)} />)}
          </ul>
        </details>
      )}
      {!all.length && onlyProducts && !o.items.length && <Note>No products can be ordered online yet. Please choose an invitation instead.</Note>}
    </>
  );
}

function AddRow({ p, onAdd }: { p: Product; onAdd: () => void }) {
  const lines = cartDesigns(p.slug).flatMap((d) => productPrices(p, d));
  const low = lines.length ? lines.reduce((a, b) => (b.price < a.price ? b : a)) : null;
  return (
    <li className="flex items-center justify-between gap-3 border border-line bg-white px-4 py-3" data-add={p.slug}>
      <span className="min-w-0"><span className="block font-medium">{p.name}</span><span className="block text-[0.84rem] text-ink-soft">{p.short}</span></span>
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
        return <Field key={id} id={`o-details-${id}`} label={f.label} required={!isOptionalField(id)} help={id === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? niceDate(value) : f.help || undefined}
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
  const b = orderBundle(o);
  const rows: [string, ReactNode][] = [];
  if (b) rows.push(['Package', bundleLabel(b)]);
  for (const l of bundleLines(o)) if (l.product) rows.push([`In the package`, `${l.product.name} · ${l.design ? `${l.design.code} ${l.design.name}` : '—'}${l.product.variations.length && l.price ? ` · ${l.price.label}` : ''}`]);
  for (const l of itemLines(o)) if (l.product) rows.push(['Extra', `${l.product.name} · ${l.design ? `${l.design.code} ${l.design.name}` : '—'}${l.product.variations.length && l.price ? ` · ${l.price.label}` : ''}`]);
  return rows;
}
export const detailRows = (o: OrderInput): [string, string][] =>
  neededFields(o).filter((id) => id !== 'photos').map((id) => [PRODUCT_FIELDS.find((f) => f.id === id)!.label, id === 'date' ? niceDate(o.details[id] ?? '') : o.details[id] ?? '']);

/** The product for a link (only one that can be ordered). */
export const linkedProduct = (slug: string | null) => { const p = slug ? productBySlug(slug) : undefined; return p && p.kind === 'product' && p.status === 'available' ? p : undefined; };

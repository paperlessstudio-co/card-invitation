// Products & Divisions (expansion, owner's brief 2026-12-19): everything the studio sells, in divisions, with a
// status set by the studio only (Coming Soon · Available · Custom Order · Hidden). Available needs a price and the order
// details it asks for (Canva templates also a published design); the server checks it again. Sample designs are
// optional (owner, 2026-12-19): made products are custom-designed to match the customer's invitation design.
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { labelText } from '../data/catalogue';
import {
  PRODUCT_STATUSES, productFrom, productPrices, productStatusText, promoRunning,
  type Division, type ProductPromo, type ProductStatus,
} from '../data/products';
import { cx } from '../lib/util';
import { Card, Check, Empty, Input, Loading, PageHead, Pill, Select, Sheet, TextArea, Toggle, fromMyt, rm, toMyt, useApi, useSend, useToast, type Tone } from './kit';
import { Radio, Section, type Pic } from './designkit';
import { mediaUrl, uploadPicture } from './media';
import type { AdminProduct, AdminProducts } from './types';

export const STATUS_TONE: Record<ProductStatus, Tone> = { available: 'good', coming_soon: 'warn', custom: 'info', hidden: 'plain' };
export const ProductPill = ({ s }: { s: ProductStatus }) => <Pill tone={STATUS_TONE[s]}>{productStatusText[s]}</Pill>;

/** "RM10", "from RM20", "RM8 (was RM10)" for a product right now. */
export function priceText(p: AdminProduct, data: AdminProducts) {
  if (p.kind === 'invitation') return 'Prices per design (Catalogue & Designs)';
  const from = productFrom(p, data.designs.filter((d) => d.status === 'published'));
  if (!from) return 'No price yet';
  const many = p.variations.length > 1 || p.priceFrom || data.designs.some((d) => d.product === p.slug && d.price);
  const now = `${many ? 'from ' : ''}${rm(from.price)}`;
  return from.price < from.regular ? `${now} (was ${rm(from.regular)})` : now;
}

export default function Products() {
  const { data, error, reload } = useApi<AdminProducts>('/api/admin/products');
  const send = useSend();
  const toast = useToast();
  const [, setParams] = useSearchParams();
  const [filter, setFilter] = useState<'' | ProductStatus>('');
  const [editing, setEditing] = useState<string | null>(null);
  const [division, setDivision] = useState<Division | 'new' | null>(null);
  if (!data) return <><PageHead title="Products & Divisions" /><Loading error={error} /></>;

  const count = (s: ProductStatus) => data.products.filter((p) => p.status === s).length;
  const setStatus = async (p: AdminProduct, s: ProductStatus) => {
    if (s === p.status) return;
    if (s === 'available' && p.problems.length) { toast(`${p.name} isn’t ready yet: ${p.problems.join(' ')}`, 'bad'); return; }
    if (s === 'hidden' && !window.confirm(`Hide ${p.name} completely from the website? It stays here and you can show it again any time.`)) return;
    if (await send(`/api/admin/products/${p.slug}/status`, { status: s }, `${p.name} is now ${productStatusText[s]}.`)) reload();
  };
  const move = async (p: AdminProduct, dir: -1 | 1) => {
    const same = data.products.filter((x) => x.division === p.division);
    const i = same.indexOf(p), j = i + dir;
    if (j < 0 || j >= same.length) return;
    const all = data.products.map((x) => x.slug);
    const a = all.indexOf(same[i].slug), b = all.indexOf(same[j].slug);
    [all[a], all[b]] = [all[b], all[a]];
    if (await send('/api/admin/products/order', { slugs: all })) reload();
  };
  const switchLive = async (live: boolean) => {
    if (!window.confirm(live
      ? 'Show the new products on the website now? Customers will see Products in the menu and the divisions on the home page. Coming Soon products can’t be bought.'
      : 'Hide all the new products from the website? The invitations stay exactly as they are.')) return;
    if (await send('/api/admin/expansion', { live }, live ? 'The new products are on the website.' : 'The new products are hidden from the website.')) reload();
  };
  const current = editing && editing !== 'new' ? data.products.find((p) => p.slug === editing) : null;

  return (
    <>
      <PageHead title="Products & Divisions" sub="Everything you sell, in divisions. New products stay Coming Soon until you make them Available: only you change a status."
        actions={<button type="button" className="sm-btn sm-btn-primary" onClick={() => setEditing('new')} data-testid="add-product">+ Add product</button>} />

      <div className="mb-5" data-testid="expansion-card"><Card>
        <Toggle big on={data.live} onChange={switchLive} label="Show the new products on the website"
          sub={data.live
            ? 'ON: customers see Products in the menu, the divisions on the home page and every product that isn’t Hidden.'
            : 'OFF: customers see the website exactly as before. Check it first with Preview, then switch it on.'} />
        <div className="mt-3 flex flex-wrap gap-2">
          <a href="/products?preview=1" target="_blank" rel="noopener" className="sm-btn sm-btn-line sm-btn-sm" data-testid="preview-products">Preview on website ↗</a>
        </div>
        <p className="mt-3 text-[0.84rem] text-ink-soft">Coming Soon = shown with a placeholder, can’t be bought · Available = designs, prices and ordering · Custom Order = enquiry only · Hidden = not on the website.
          Sample designs are optional, added in <button type="button" className="underline underline-offset-4" onClick={() => setParams({ view: 'library' })}>Design Library</button>: products you make are custom-designed to match the customer’s invitation, so they can be Available without samples (Canva templates need their design).</p>
      </Card></div>

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Show">
        {(['', ...PRODUCT_STATUSES] as ('' | ProductStatus)[]).map((s) => (
          <button key={s || 'all'} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)} className={cx('sm-btn sm-btn-sm', filter === s ? 'sm-btn-primary' : 'sm-btn-line')}>
            {s ? `${productStatusText[s]} (${count(s)})` : `All (${data.products.length})`}
          </button>
        ))}
      </div>

      <div className="grid gap-6">
        {data.divisions.map((dv) => {
          const list = data.products.filter((p) => p.division === dv.slug && (!filter || p.status === filter));
          if (filter && !list.length) return null;
          return (
            <section key={dv.slug} data-division={dv.slug}>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <h2 className="sm-h2">{dv.name}</h2>
                {dv.status === 'hidden' && <Pill>Hidden</Pill>}
                <span className="flex-1" />
                <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => setDivision(dv)}>Edit division</button>
              </div>
              {!list.length ? <Empty>No products in this division.</Empty> : (
                <ul className="grid gap-2">
                  {list.map((p, i) => (
                    <li key={p.slug} className="sm-card flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap" data-product={p.slug}>
                      {p.cover ? <img src={mediaUrl(p.cover.thumb || p.cover.image)} alt="" className="h-16 w-14 shrink-0 rounded-lg bg-ivory object-cover" />
                        : <span aria-hidden className="grid h-16 w-14 shrink-0 place-items-center rounded-lg bg-ivory font-serif text-[1.1rem] text-mocha">{p.code || '✿'}</span>}
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium">{p.name}</span>
                          <ProductPill s={p.status} />
                          {p.status === 'available' && p.shown !== 'available' && <Pill tone="bad">Shown as Coming Soon</Pill>}
                          {p.fulfilment === 'canva' && <Pill tone="plain">Canva</Pill>}
                          {p.labels.map((l) => <Pill key={l} tone="dark">{labelText[l]}</Pill>)}
                          {p.featured && <Pill tone="info">Featured</Pill>}
                        </p>
                        <p className="mt-0.5 text-[0.82rem] text-ink-soft">
                          {priceText(p, data)} · {p.kind === 'invitation'
                            ? `${p.invitationDesigns} published design${p.invitationDesigns === 1 ? '' : 's'} in ${data.categories.find((c) => c.slug === p.link?.category)?.name ?? 'its category'}`
                            : `${p.published} published design${p.published === 1 ? '' : 's'}${p.designs > p.published ? ` (${p.designs - p.published} not published)` : ''}`}
                        </p>
                        {p.problems.length > 0 && p.status !== 'custom' && p.status !== 'hidden' && (
                          <p className="mt-0.5 text-[0.8rem] text-[#765512]" data-testid="problems">To sell it: {p.problems.join(' ')}</p>
                        )}
                      </div>
                      <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:justify-end">
                        <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => move(p, -1)} disabled={i === 0 || !!filter} aria-label={`Move ${p.name} up`}>↑</button>
                        <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => move(p, 1)} disabled={i === list.length - 1 || !!filter} aria-label={`Move ${p.name} down`}>↓</button>
                        <select aria-label={`Status of ${p.name}`} value={p.status} onChange={(e) => setStatus(p, e.target.value as ProductStatus)} className="sm-input !min-h-9 !w-auto !py-1 text-[0.86rem]" data-testid="status">
                          {PRODUCT_STATUSES.map((s) => <option key={s} value={s}>{productStatusText[s]}{s === 'available' && p.problems.length ? ' (not ready)' : ''}</option>)}
                        </select>
                        <button type="button" className="sm-btn sm-btn-primary sm-btn-sm" onClick={() => setEditing(p.slug)}>Edit</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
      <p className="mt-4"><button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => setDivision('new')}>+ Add division</button></p>

      {editing && (editing === 'new' || current) && (
        <ProductEditor key={editing} data={data} product={current ?? null} onClose={() => setEditing(null)} onSaved={(slug) => { reload(); setEditing(slug); }} onDeleted={() => { reload(); setEditing(null); }} />
      )}
      {division && <DivisionEditor key={division === 'new' ? 'new' : division.slug} division={division === 'new' ? null : division} onClose={() => setDivision(null)} onSaved={() => { reload(); setDivision(null); }} />}
    </>
  );
}

/* ================= product editor ================= */

interface VarForm { id: string; label: string; price: string }
interface Form {
  division: string; code: string; name: string; short: string; description: string; receive: string;
  fulfilment: 'made' | 'canva'; price: string; priceFrom: boolean; priceNote: string; variations: VarForm[];
  promoOn: boolean; promo: { type: ProductPromo['type']; value: string; startAt: string; endAt: string; label: string };
  fields: string[]; recommends: string[]; labels: string[]; featured: boolean; cover: Pic | null; afterPurchase: string;
}
const formOf = (p: AdminProduct | null, division: string): Form => ({
  division: p?.division ?? division, code: p?.code ?? '', name: p?.name ?? '', short: p?.short ?? '', description: p?.description ?? '', receive: p?.receive ?? '',
  fulfilment: p?.fulfilment ?? 'made', price: p?.price != null ? String(p.price) : '', priceFrom: !!p?.priceFrom, priceNote: p?.priceNote ?? '',
  variations: (p?.variations ?? []).map((v) => ({ id: v.id, label: v.label, price: String(v.price) })),
  promoOn: !!p?.promo, promo: { type: p?.promo?.type ?? 'price', value: p?.promo ? String(p.promo.value) : '', startAt: toMyt(p?.promo?.startAt), endAt: toMyt(p?.promo?.endAt), label: p?.promo?.label ?? 'Promo' },
  fields: p?.fields ?? [], recommends: p?.recommends ?? [], labels: p?.labels ?? [], featured: !!p?.featured, cover: p?.cover ?? null, afterPurchase: p?._private?.afterPurchase ?? '',
});

function ProductEditor({ data, product, onClose, onSaved, onDeleted }: { data: AdminProducts; product: AdminProduct | null; onClose: () => void; onSaved: (slug: string) => void; onDeleted: () => void }) {
  const send = useSend();
  const toast = useToast();
  const [f, setF] = useState<Form>(() => formOf(product, data.divisions[1]?.slug ?? data.divisions[0]?.slug ?? ''));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [up, setUp] = useState('');
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setF((x) => ({ ...x, [k]: v })); setDirty(true); };
  const invitation = product?.kind === 'invitation';
  const codeLocked = !!product && product.designs + data.designs.filter((d) => d.product === product.slug && d.status === 'archived').length > 0;

  const body = () => ({
    division: f.division, code: f.code.trim().toUpperCase(), name: f.name, short: f.short, description: f.description, receive: f.receive, fulfilment: f.fulfilment,
    price: f.price.trim(), priceFrom: f.priceFrom, priceNote: f.priceNote,
    variations: f.variations.map((v) => ({ id: v.id, label: v.label, price: v.price.trim() })),
    promo: f.promoOn ? { type: f.promo.type, value: f.promo.value.trim(), startAt: fromMyt(f.promo.startAt), endAt: fromMyt(f.promo.endAt), label: f.promo.label } : null,
    fields: f.fields, recommends: f.recommends, labels: f.labels, featured: f.featured, cover: f.cover, afterPurchase: f.afterPurchase,
  });
  const save = async () => {
    setBusy(true);
    const r = await send<{ ok: boolean; slug: string }>(product ? `/api/admin/products/${product.slug}` : '/api/admin/products', { product: body() }, product ? 'Changes saved ✓' : 'Product added as Coming Soon ✓');
    setBusy(false);
    if (r) { setDirty(false); onSaved(r.slug); }
  };
  const remove = async () => {
    if (!product || !window.confirm(`Delete ${product.name}? This can’t be undone. (To take it off the website but keep it, set it to Hidden instead.)`)) return;
    if (await send(`/api/admin/products/${product.slug}/delete`, {}, `${product.name} deleted.`)) onDeleted();
  };
  const close = () => { if (!dirty || window.confirm('Close without saving your changes?')) onClose(); };
  const coverPick = async (file?: File) => {
    if (!file) return;
    try { const r = await uploadPicture(file, (p) => setUp(`Uploading… ${p}%`)); set('cover', { image: r.image, thumb: r.thumb }); toast('Picture uploaded. Remember to save.'); }
    catch (e) { toast((e as Error).message, 'bad'); }
    setUp('');
  };

  // What customers would pay with these settings (today's date, the product's own price, no design prices).
  const preview = useMemo(() => {
    const n = (v: string) => (v.trim() === '' ? NaN : Number(v));
    const promo: ProductPromo | null = f.promoOn && Number.isFinite(n(f.promo.value)) ? { type: f.promo.type, value: n(f.promo.value), startAt: fromMyt(f.promo.startAt), endAt: fromMyt(f.promo.endAt) } : null;
    const tmp = { ...(product ?? {}), kind: 'product', name: f.name || 'Price', price: Number.isFinite(n(f.price)) ? n(f.price) : null, promo,
      variations: f.variations.filter((v) => Number.isFinite(n(v.price))).map((v) => ({ id: v.id || v.label, label: v.label || 'Option', price: n(v.price) })) } as AdminProduct;
    const lines = productPrices(tmp);
    return { lines, running: promoRunning(promo), scheduled: !!promo && !promoRunning(promo) && !!promo.startAt && Date.parse(promo.startAt) > Date.now() };
  }, [f, product]);

  const others = data.products.filter((p) => p.slug !== product?.slug);
  const footer = (
    <div className="flex flex-wrap items-center gap-2">
      {product && !invitation && <button type="button" className="sm-btn sm-btn-danger" disabled={busy || product.designs > 0} onClick={remove} title={product.designs > 0 ? 'Delete or move its designs first' : undefined}>Delete</button>}
      <span className="flex-1" />
      <button type="button" className="sm-btn sm-btn-primary" disabled={busy || !!up} onClick={save} data-testid="save-product">{busy ? 'Saving…' : product ? 'Save changes' : 'Add product'}</button>
    </div>
  );

  return (
    <Sheet open onClose={close} wide title={product ? product.name : 'Add product'} footer={footer}>
      {product && (
        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl bg-ivory p-3 text-[0.86rem]">
          <ProductPill s={product.status} />
          {product.problems.length ? <span className="text-[#765512]">To make it Available: {product.problems.join(' ')}</span> : <span className="text-ink-soft">Ready to sell.</span>}
        </div>
      )}
      {!product && <p className="mb-5 rounded-xl bg-ivory p-3 text-[0.86rem] text-ink-soft">New products start as <b>Coming Soon</b>. Set a price and the details customers fill in, then set it to <b>Available</b>. Sample designs are optional (Canva templates need their design in the Design Library).</p>}

      <Section title="1. Product">
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Division" value={f.division} onChange={(v) => set('division', v)} options={data.divisions.map((d) => [d.slug, d.name] as [string, string])} />
          {invitation
            ? <p className="self-end text-[0.84rem] text-ink-soft">Invitation designs, prices and ordering stay in <b>Catalogue & Designs</b> and <b>Prices</b>.</p>
            : <Input label="Design code letters" value={f.code} onChange={(v) => set('code', v.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5))} required
                help={codeLocked ? 'Its designs use these letters, so they can’t change.' : 'Its designs are numbered with these, e.g. RSVP → RSVP01.'} className={codeLocked ? '[&_input]:bg-ivory' : ''} />}
          <Input label="Name" value={f.name} onChange={(v) => set('name', v)} required className="sm:col-span-2" placeholder="e.g. Digital RSVP Card" />
          <Input label="Short line (on cards)" value={f.short} onChange={(v) => set('short', v)} className="sm:col-span-2" />
          <TextArea label="Description" value={f.description} onChange={(v) => set('description', v)} rows={3} className="sm:col-span-2" />
          <TextArea label="What the customer receives" value={f.receive} onChange={(v) => set('receive', v)} rows={2} className="sm:col-span-2" help="Say exactly what they get (files, sizes). Only promise what you deliver." />
        </div>
      </Section>

      {!invitation && (
        <Section title="2. Price">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Price" prefix="RM" inputMode="decimal" value={f.price} onChange={(v) => set('price', v)} help={f.variations.length ? 'With options below, each option’s price is used.' : f.fulfilment === 'canva' ? 'Templates can have their own price in the Design Library.' : 'Customers pay this price. Sample designs don’t change it.'} />
            <Input label="Small print under the price" value={f.priceNote} onChange={(v) => set('priceNote', v)} placeholder="e.g. Longer videos are quoted first" />
          </div>
          <Check checked={f.priceFrom} onChange={(v) => set('priceFrom', v)} label="Show as “from” price" sub="For prices that depend on length or detail" />
          <p className="sm-label mt-4">Options at different prices (optional, e.g. video length)</p>
          <ul className="grid gap-2">
            {f.variations.map((v, i) => (
              <li key={i} className="flex items-end gap-2">
                <Input label={`Option ${i + 1}`} value={v.label} onChange={(x) => set('variations', f.variations.map((y, j) => (j === i ? { ...y, label: x } : y)))} placeholder="e.g. 30 seconds" className="flex-1" />
                <Input label="Price" prefix="RM" inputMode="decimal" value={v.price} onChange={(x) => set('variations', f.variations.map((y, j) => (j === i ? { ...y, price: x } : y)))} className="w-32" />
                <button type="button" className="sm-btn sm-btn-soft mb-0.5" aria-label={`Remove option ${i + 1}`} onClick={() => set('variations', f.variations.filter((_, j) => j !== i))}>✕</button>
              </li>
            ))}
          </ul>
          {f.variations.length < 8 && <button type="button" className="sm-btn sm-btn-soft sm-btn-sm mt-2" onClick={() => set('variations', [...f.variations, { id: '', label: '', price: '' }])}>+ Add option</button>}

          <div className="mt-5 rounded-xl border border-line p-3">
            <Toggle on={f.promoOn} onChange={(v) => set('promoOn', v)} label="Promotion" sub="The normal price is shown crossed out while it runs" />
            {f.promoOn && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Select label="Type" value={f.promo.type} onChange={(v) => set('promo', { ...f.promo, type: v as ProductPromo['type'] })} options={[['price', 'Promotional price (RM)'], ['percent', '% off'], ['amount', 'RM off']]} />
                <Input label={f.promo.type === 'percent' ? '% off' : 'RM'} inputMode="decimal" value={f.promo.value} onChange={(v) => set('promo', { ...f.promo, value: v })} />
                <Input label="Starts (optional)" type="datetime-local" value={f.promo.startAt} onChange={(v) => set('promo', { ...f.promo, startAt: v })} />
                <Input label="Ends (optional)" type="datetime-local" value={f.promo.endAt} onChange={(v) => set('promo', { ...f.promo, endAt: v })} />
                <Input label="Badge" value={f.promo.label} onChange={(v) => set('promo', { ...f.promo, label: v })} className="sm:col-span-2" />
              </div>
            )}
          </div>
          <p className="mt-3 rounded-xl bg-ivory p-3 text-[0.86rem]" data-testid="price-preview">
            {preview.lines.length
              ? <>Customers pay now: {preview.lines.map((l) => <span key={l.id} className="mr-3 inline-block">{l.id !== 'base' && `${l.label}: `}<b>{rm(l.price)}</b>{l.price < l.regular && <> <s className="text-ink-soft">{rm(l.regular)}</s></>}</span>)}
                {preview.scheduled && <span className="block text-ink-soft">The promotion hasn’t started yet.</span>}</>
              : 'No price yet: the product can’t be Available without one.'}
          </p>
        </Section>
      )}

      {!invitation && (
        <Section title="3. How it’s made">
          <div className="grid gap-2 sm:grid-cols-2">
            <Radio checked={f.fulfilment === 'made'} onChange={() => set('fulfilment', 'made')} label="Made by the studio" sub="From the customer’s details, with a draft to approve" />
            <Radio checked={f.fulfilment === 'canva'} onChange={() => set('fulfilment', 'canva')} label="Editable Canva template" sub="The customer gets a Canva link and edits it" />
          </div>
          {f.fulfilment === 'made' ? (
            <>
              <p className="sm-label mt-4">Details customers fill in when they order</p>
              <div className="grid gap-x-4 sm:grid-cols-2">
                {data.fields.map((x) => <Check key={x.id} checked={f.fields.includes(x.id)} label={x.label} sub={x.help || undefined}
                  onChange={(on) => set('fields', on ? [...f.fields, x.id] : f.fields.filter((y) => y !== x.id))} />)}
              </div>
            </>
          ) : <p className="mt-3 text-[0.84rem] text-ink-soft">Each design needs its Canva template link (Design Library) before it can be published. Customers only see the link after you confirm their payment.</p>}
          <TextArea label="After-purchase instructions (only shown to customers who paid)" value={f.afterPurchase} onChange={(v) => set('afterPurchase', v)} rows={3} className="mt-4" />
        </Section>
      )}

      <Section title={invitation ? '2. Suggested with it' : '4. Suggested with it'}>
        <p className="mb-2 text-[0.84rem] text-ink-soft">Shown to customers who choose this product. Only Available products are ever suggested; they can always skip.</p>
        <div className="grid gap-x-4 sm:grid-cols-2">
          {others.map((p) => <Check key={p.slug} checked={f.recommends.includes(p.slug)} label={p.name} sub={productStatusText[p.status]}
            onChange={(on) => set('recommends', on ? [...f.recommends, p.slug].slice(0, 8) : f.recommends.filter((y) => y !== p.slug))} />)}
        </div>
      </Section>

      <Section title={invitation ? '3. Labels & picture' : '5. Labels & picture'}>
        <div className="flex flex-wrap gap-x-6">
          {(['new', 'bestseller'] as const).map((l) => <Check key={l} checked={f.labels.includes(l)} label={labelText[l]} onChange={(on) => set('labels', on ? [...f.labels, l] : f.labels.filter((x) => x !== l))} />)}
          <Check checked={f.featured} onChange={(v) => set('featured', v)} label="Featured" />
        </div>
        <p className="sm-label mt-4">Card picture (optional)</p>
        {up && <p role="status" className="mb-2 text-[0.86rem]">{up}</p>}
        <div className="flex flex-wrap items-start gap-3">
          {f.cover ? <img src={mediaUrl(f.cover.thumb || f.cover.image)} alt="" className="h-32 rounded-xl border border-line bg-ivory object-contain" />
            : <span className="grid h-32 w-28 place-items-center rounded-xl border-2 border-dashed border-line bg-white px-2 text-center text-[0.76rem] text-ink-soft">Branded placeholder</span>}
          <div className="grid gap-2">
            <label className="sm-btn sm-btn-line sm-btn-sm cursor-pointer">{f.cover ? 'Replace picture' : 'Upload picture'}<input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="sr-only" onChange={(e) => { coverPick(e.target.files?.[0]); e.target.value = ''; }} /></label>
            {f.cover && <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => set('cover', null)}>Remove</button>}
          </div>
        </div>
        <p className="mt-2 text-[0.8rem] text-ink-soft">Without a picture, the website shows a Paperless Studio placeholder. Never a made-up preview.</p>
      </Section>
    </Sheet>
  );
}

/* ================= division editor ================= */

function DivisionEditor({ division, onClose, onSaved }: { division: Division | null; onClose: () => void; onSaved: () => void }) {
  const send = useSend();
  const [f, setF] = useState({ name: division?.name ?? '', short: division?.short ?? '', intro: division?.intro ?? '', status: division?.status ?? 'published' });
  const save = async () => { if (await send(division ? `/api/admin/divisions/${division.slug}` : '/api/admin/divisions', { division: f }, 'Division saved ✓')) onSaved(); };
  return (
    <Sheet open onClose={onClose} title={division ? `Edit ${division.name}` : 'Add division'} footer={<div className="flex justify-end"><button type="button" className="sm-btn sm-btn-primary" onClick={save}>Save</button></div>}>
      <div className="grid gap-4">
        <Input label="Name" value={f.name} onChange={(v) => setF({ ...f, name: v })} required />
        <Input label="Short line" value={f.short} onChange={(v) => setF({ ...f, short: v })} />
        <TextArea label="Introduction" value={f.intro} onChange={(v) => setF({ ...f, intro: v })} rows={3} />
        <Toggle on={f.status === 'published'} onChange={(v) => setF({ ...f, status: v ? 'published' : 'hidden' })} label="Shown on the website" sub="Hidden divisions hide all their products" />
      </div>
    </Sheet>
  );
}

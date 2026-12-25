// All-in-One Packages (expansion Phase 4, owner's brief 2026-12-19): matching sets of products at one price.
// Everything is edited here (name, price, promotion, what's inside, picture); nothing is hard-coded. A package can be
// Available only when every product inside can be sold (no sample designs needed, owner 2026-12-19); the saving is shown only when it is exact and above zero.
// The server checks all of it again.
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { labelText } from '../data/catalogue';
import { bundleLabel, bundleProblems, bundleValue, INVITATION_PARTS } from '../data/packages';
import { BUNDLE_STATUSES, productStatusText, promoRunning, type Bundle, type BundleItem, type BundleStatus, type Product, type ProductPromo } from '../data/products';
import { Card, Check, Empty, Input, Loading, PageHead, Pill, Select, Sheet, TextArea, Toggle, fromMyt, rm, toMyt, useApi, useSend, useToast, type Tone } from './kit';
import { Section, type Pic } from './designkit';
import { showcaseOf } from '../data/showcases';
import { asset } from '../lib/util';
import { mediaUrl, uploadPicture } from './media';
import { ProductPill } from './Products';
import type { AdminBundle, AdminBundles, AdminProducts } from './types';

const TONE: Record<BundleStatus, Tone> = { available: 'good', coming_soon: 'warn', hidden: 'plain' };
const BundlePill = ({ s }: { s: BundleStatus }) => <Pill tone={TONE[s]}>{productStatusText[s]}</Pill>;

/** "Worth RM96 separately · saves RM47" or why no saving is shown. */
function WorthLine({ b }: { b: Pick<AdminBundle, 'worth'> }) {
  const w = b.worth;
  if (!w.price) return <span>No price yet</span>;
  const now = <><b>{rm(w.price.price)}</b>{w.price.price < w.price.regular && <> <s className="text-ink-soft">{rm(w.price.regular)}</s></>}</>;
  if (w.value == null) return <span>{now} · <span className="text-[#765512]">no saving shown: some items have no price yet</span></span>;
  if (w.saving == null) return <span>{now} · <span className="text-[#765512]">no saving shown: worth {rm(w.value)} separately, not more than the package</span></span>;
  return <span>{now} · worth {rm(w.value)} separately · <b>saves {rm(w.saving)}</b></span>;
}

export default function Packages() {
  const { data, error, reload } = useApi<AdminBundles>('/api/admin/bundles');
  const products = useApi<AdminProducts>('/api/admin/products');
  const send = useSend();
  const toast = useToast();
  const [, setParams] = useSearchParams();
  const [editing, setEditing] = useState<string | null>(null);
  if (!data || !products.data) return <><PageHead title="All-in-One Packages" /><Loading error={error || products.error} /></>;
  const p = products.data;

  const setStatus = async (b: AdminBundle, s: BundleStatus) => {
    if (s === b.status) return;
    if (s === 'available' && b.problems.length) { toast(`${b.name} can’t be sold yet: ${b.problems.join(' ')}`, 'bad'); return; }
    if (s === 'hidden' && !window.confirm(`Hide ${b.name} from the website? It stays here and you can show it again any time.`)) return;
    if (await send(`/api/admin/bundles/${b.slug}/status`, { status: s }, `${b.name} is now ${productStatusText[s]}.`)) reload();
  };
  const move = async (i: number, dir: -1 | 1) => {
    const all = data.bundles.map((x) => x.slug), j = i + dir;
    if (j < 0 || j >= all.length) return;
    [all[i], all[j]] = [all[j], all[i]];
    if (await send('/api/admin/bundles/order', { slugs: all })) reload();
  };
  const refresh = () => { reload(); products.reload(); };
  const current = editing && editing !== 'new' ? data.bundles.find((b) => b.slug === editing) : null;

  return (
    <>
      <PageHead title="All-in-One Packages" sub="Matching sets at one price. No sample designs needed: everything inside is custom-designed to match the invitation design the customer chooses. A product still Coming Soon on its own can be sold inside an Available package once it has a price and its order details."
        actions={<button type="button" className="sm-btn sm-btn-primary" onClick={() => setEditing('new')} data-testid="add-bundle">+ Add package</button>} />

      <div className="mb-5"><Card>
        <p className="text-[0.86rem] text-ink-soft">
          Packages appear on the website with the other products ({p.live ? <b>switched ON</b> : <>the switch is <b>OFF</b>, so customers don’t see them yet</>}; see <button type="button" className="underline underline-offset-4" onClick={() => setParams({ view: 'products' })}>Products & Divisions</button>).
          “Worth” = the cheapest design or option of each item bought on its own at today’s prices. The saving is only shown to customers when every item has a price and the package costs less.
          One package price for every invitation design.
        </p>
        <div className="mt-3"><a href="/packages?preview=1" target="_blank" rel="noopener" className="sm-btn sm-btn-line sm-btn-sm" data-testid="preview-packages">Preview on website ↗</a></div>
      </Card></div>

      {!data.bundles.length ? <Empty>No packages yet.</Empty> : (
        <ul className="grid gap-2">
          {data.bundles.map((b, i) => (
            <li key={b.slug} className="sm-card flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap" data-bundle={b.slug}>
              {b.cover ? <img src={mediaUrl(b.cover.thumb || b.cover.image)} alt="" className="h-16 w-14 shrink-0 rounded-lg bg-ivory object-cover" />
                : showcaseOf(b) ? <img src={asset(showcaseOf(b)!.thumb)} alt="" className="h-16 w-14 shrink-0 rounded-lg bg-ivory object-cover" data-showcase={b.slug} />
                : <span aria-hidden className="grid h-16 w-14 shrink-0 place-items-center rounded-lg bg-ivory font-serif text-[1.3rem] text-mocha">{b.code || '✿'}</span>}
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium">{bundleLabel(b)}</span>
                  <BundlePill s={b.status} />
                  {b.status === 'available' && b.shown !== 'available' && <Pill tone="bad">Shown as Coming Soon</Pill>}
                  {b.promo && promoRunning(b.promo, Date.parse(data.now)) && <Pill tone="info">{b.promo.label || 'Promo'}</Pill>}
                  {b.labels.map((l) => <Pill key={l} tone="dark">{labelText[l]}</Pill>)}
                  {b.featured && <Pill tone="info">Featured</Pill>}
                </p>
                <p className="mt-0.5 text-[0.82rem] text-ink-soft" data-testid="worth"><WorthLine b={b} /> · {b.items.length} item{b.items.length === 1 ? '' : 's'}</p>
                {b.problems.length > 0 && b.status !== 'hidden' && <p className="mt-0.5 text-[0.8rem] text-[#765512]" data-testid="problems">To sell it: {b.problems.join(' ')}</p>}
              </div>
              <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:justify-end">
                <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${b.name} up`}>↑</button>
                <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => move(i, 1)} disabled={i === data.bundles.length - 1} aria-label={`Move ${b.name} down`}>↓</button>
                <select aria-label={`Status of ${b.name}`} value={b.status} onChange={(e) => setStatus(b, e.target.value as BundleStatus)} className="sm-input !min-h-9 !w-auto !py-1 text-[0.86rem]" data-testid="status">
                  {BUNDLE_STATUSES.map((s) => <option key={s} value={s}>{productStatusText[s]}{s === 'available' && b.problems.length ? ' (not ready)' : ''}</option>)}
                </select>
                <button type="button" className="sm-btn sm-btn-primary sm-btn-sm" onClick={() => setEditing(b.slug)}>Edit</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (editing === 'new' || current) && (
        <BundleEditor key={editing} data={data} products={p} bundle={current ?? null} onClose={() => setEditing(null)}
          onSaved={(slug) => { refresh(); setEditing(slug); }} onDeleted={() => { refresh(); setEditing(null); }} />
      )}
    </>
  );
}

/* ================= editor ================= */

interface Form {
  code: string; name: string; short: string; description: string; price: string;
  promoOn: boolean; promo: { type: ProductPromo['type']; value: string; startAt: string; endAt: string; label: string };
  items: BundleItem[]; recommends: string[]; labels: string[]; featured: boolean; cover: Pic | null;
}
const formOf = (b: AdminBundle | null): Form => ({
  code: b?.code ?? '', name: b?.name ?? '', short: b?.short ?? '', description: b?.description ?? '', price: b?.price != null ? String(b.price) : '',
  promoOn: !!b?.promo, promo: { type: b?.promo?.type ?? 'price', value: b?.promo ? String(b.promo.value) : '', startAt: toMyt(b?.promo?.startAt), endAt: toMyt(b?.promo?.endAt), label: b?.promo?.label ?? 'Promo' },
  items: b?.items.map((i) => ({ ...i })) ?? [], recommends: b?.recommends ?? [], labels: b?.labels ?? [], featured: !!b?.featured, cover: b?.cover ?? null,
});

function BundleEditor({ data, products, bundle, onClose, onSaved, onDeleted }: {
  data: AdminBundles; products: AdminProducts; bundle: AdminBundle | null; onClose: () => void; onSaved: (slug: string) => void; onDeleted: () => void;
}) {
  const send = useSend();
  const toast = useToast();
  const [f, setF] = useState<Form>(() => formOf(bundle));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [up, setUp] = useState('');
  const [adding, setAdding] = useState('');
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setF((x) => ({ ...x, [k]: v })); setDirty(true); };
  const all = products.products;
  const byDivision = products.divisions.map((d) => [d, all.filter((x) => x.division === d.slug)] as const).filter(([, l]) => l.length);
  const productOf = (slug: string) => all.find((x) => x.slug === slug);

  const promoOf = (): ProductPromo | null => {
    const n = f.promo.value.trim() === '' ? NaN : Number(f.promo.value);
    return f.promoOn && Number.isFinite(n) ? { type: f.promo.type, value: n, startAt: fromMyt(f.promo.startAt), endAt: fromMyt(f.promo.endAt), label: f.promo.label } : null;
  };
  // Worth, saving and readiness with these settings, at today's prices (the server works them out again).
  const check = useMemo(() => {
    const priceN = f.price.trim() === '' ? null : Number(f.price);
    const tmp: Bundle = { slug: bundle?.slug ?? 'new', code: f.code, name: f.name, short: '', description: '', status: 'coming_soon', sort: 0,
      price: priceN != null && Number.isFinite(priceN) ? priceN : null, promo: promoOf(), items: f.items, recommends: [], labels: [], featured: false };
    const shown: Product[] = all.map((x) => ({ ...x, status: x.shown }));
    return { worth: bundleValue(tmp, all, products.designs.filter((d) => d.status === 'published')), problems: bundleProblems(tmp, shown) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f, all, products.designs, bundle]);

  const body = () => ({
    code: f.code.trim().toUpperCase(), name: f.name, short: f.short, description: f.description, price: f.price.trim(),
    promo: promoOf() ?? (f.promoOn ? { type: f.promo.type, value: f.promo.value.trim(), startAt: fromMyt(f.promo.startAt), endAt: fromMyt(f.promo.endAt), label: f.promo.label } : null),
    items: f.items, recommends: f.recommends.filter((s) => !f.items.some((i) => i.product === s)), labels: f.labels, featured: f.featured, cover: f.cover,
  });
  const save = async () => {
    setBusy(true);
    const r = await send<{ ok: boolean; slug: string }>(bundle ? `/api/admin/bundles/${bundle.slug}` : '/api/admin/bundles', { bundle: body() }, bundle ? 'Changes saved ✓' : 'Package added as Hidden ✓');
    setBusy(false);
    if (r) { setDirty(false); onSaved(r.slug); }
  };
  const remove = async () => {
    if (!bundle || !window.confirm(`Delete ${bundle.name}? This can’t be undone. (To take it off the website but keep it, set it to Hidden instead.)`)) return;
    if (await send(`/api/admin/bundles/${bundle.slug}/delete`, {}, `${bundle.name} deleted.`)) onDeleted();
  };
  const close = () => { if (!dirty || window.confirm('Close without saving your changes?')) onClose(); };
  const showcase = bundle ? showcaseOf(bundle) : null;
  const coverPick = async (file?: File) => {
    if (!file) return;
    try { const r = await uploadPicture(file, (n) => setUp(`Uploading… ${n}%`)); set('cover', { image: r.image, thumb: r.thumb }); toast('Picture uploaded. Remember to save.'); }
    catch (e) { toast((e as Error).message, 'bad'); }
    setUp('');
  };
  const addItem = (slug: string) => {
    const x = productOf(slug);
    if (!x) return;
    set('items', [...f.items, x.kind === 'invitation' ? { product: slug, pkg: 'video-image' } : { product: slug }]);
    setAdding('');
  };
  const setItem = (i: number, v: BundleItem) => set('items', f.items.map((y, j) => (j === i ? v : y)));
  const moveItem = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= f.items.length) return;
    const next = [...f.items];
    [next[i], next[j]] = [next[j], next[i]];
    set('items', next);
  };

  const footer = (
    <div className="flex flex-wrap items-center gap-2">
      {bundle && <button type="button" className="sm-btn sm-btn-danger" disabled={busy || bundle.status === 'available'} onClick={remove} title={bundle.status === 'available' ? 'Set it to Coming Soon or Hidden first' : undefined}>Delete</button>}
      <span className="flex-1" />
      <button type="button" className="sm-btn sm-btn-primary" disabled={busy || !!up} onClick={save} data-testid="save-bundle">{busy ? 'Saving…' : bundle ? 'Save changes' : 'Add package'}</button>
    </div>
  );
  const w = check.worth;

  return (
    <Sheet open onClose={close} wide title={bundle ? bundleLabel(bundle) : 'Add package'} footer={footer}>
      {bundle
        ? <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl bg-ivory p-3 text-[0.86rem]"><BundlePill s={bundle.status} />
            {bundle.problems.length ? <span className="text-[#765512]">To make it Available: {bundle.problems.join(' ')}</span> : <span className="text-ink-soft">Ready to sell.</span>}</div>
        : <p className="mb-5 rounded-xl bg-ivory p-3 text-[0.86rem] text-ink-soft">New packages start as <b>Hidden</b>. Set them to Coming Soon to show them, and to Available when every product inside has a price and its order details (no sample designs needed).</p>}

      <Section title="1. Package">
        <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
          <Input label="Letter" value={f.code} onChange={(v) => set('code', v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3))} help="Shown as “Package A”. Optional." />
          <Input label="Name" value={f.name} onChange={(v) => set('name', v)} required placeholder="e.g. Wedding Essentials" />
          <Input label="Short line (on cards)" value={f.short} onChange={(v) => set('short', v)} className="sm:col-span-2" />
          <TextArea label="Description" value={f.description} onChange={(v) => set('description', v)} rows={3} className="sm:col-span-2" />
        </div>
      </Section>

      <Section title="2. What’s inside">
        <p className="mb-2 text-[0.84rem] text-ink-soft">The customer chooses the design of each item when they order. For invitations, choose which part is included.</p>
        {!f.items.length ? <Empty>Nothing inside yet.</Empty> : (
          <ul className="grid gap-2" data-testid="bundle-items">
            {f.items.map((it, i) => {
              const x = productOf(it.product);
              const line = w.lines[i];
              return (
                <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-2.5" data-item={it.product}>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-1.5"><span className="font-medium">{x?.name ?? it.product}</span>{x ? <ProductPill s={x.shown} /> : <Pill tone="bad">Removed</Pill>}</p>
                    <p className="text-[0.8rem] text-ink-soft">{line?.price != null ? `${rm(line.price)} on its own` : 'No price yet'}</p>
                  </div>
                  {x?.kind === 'invitation' && (
                    <select aria-label={`Part of ${x.name}`} className="sm-input !min-h-9 !w-auto !py-1 text-[0.86rem]" value={it.pkg ?? 'video-image'} onChange={(e) => setItem(i, { ...it, pkg: e.target.value })}>
                      {data.invitationParts.map((o) => <option key={o.id} value={o.id}>{INVITATION_PARTS[o.id] ?? o.label}</option>)}
                    </select>
                  )}
                  {x?.kind === 'product' && x.variations.length > 0 && (
                    <select aria-label={`Option of ${x.name}`} className="sm-input !min-h-9 !w-auto !py-1 text-[0.86rem]" value={it.variation ?? ''} onChange={(e) => setItem(i, { product: it.product, ...(e.target.value ? { variation: e.target.value } : {}) })}>
                      <option value="">Any option</option>
                      {x.variations.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
                    </select>
                  )}
                  <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => moveItem(i, -1)} disabled={i === 0} aria-label={`Move ${x?.name ?? it.product} up`}>↑</button>
                  <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => moveItem(i, 1)} disabled={i === f.items.length - 1} aria-label={`Move ${x?.name ?? it.product} down`}>↓</button>
                  <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => set('items', f.items.filter((_, j) => j !== i))} aria-label={`Remove ${x?.name ?? it.product}`}>✕</button>
                </li>
              );
            })}
          </ul>
        )}
        {f.items.length < 20 && (
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <label className="grid flex-1 gap-1"><span className="sm-label">Add a product</span>
              <select className="sm-input" value={adding} onChange={(e) => addItem(e.target.value)} data-testid="add-item">
                <option value="">Choose…</option>
                {byDivision.map(([d, list]) => (
                  <optgroup key={d.slug} label={d.name}>
                    {list.map((x) => <option key={x.slug} value={x.slug}>{x.name} ({productStatusText[x.shown]})</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
          </div>
        )}
      </Section>

      <Section title="3. Price">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Package price" prefix="RM" inputMode="decimal" value={f.price} onChange={(v) => set('price', v)} required help="The same for every design." />
        </div>
        <div className="mt-4 rounded-xl border border-line p-3">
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
        <div className="mt-3 rounded-xl bg-ivory p-3 text-[0.86rem]" data-testid="bundle-check">
          <p><WorthLine b={{ worth: w }} /></p>
          {w.price && w.price.price < w.price.regular && <p className="text-ink-soft">The promotion is running now.</p>}
          {f.promoOn && promoOf() && !promoRunning(promoOf()) && <p className="text-ink-soft">The promotion isn’t running right now (check its dates).</p>}
          {check.problems.length > 0 && <p className="mt-1 text-[#765512]">To make it Available: {check.problems.join(' ')}</p>}
        </div>
      </Section>

      <Section title="4. Suggested with it">
        <p className="mb-2 text-[0.84rem] text-ink-soft">Extras shown to customers who look at this package. Products already inside are never suggested, and only Available ones are shown; customers can always skip.</p>
        <div className="grid gap-x-4 sm:grid-cols-2">
          {all.filter((x) => !f.items.some((i) => i.product === x.slug)).map((x) => <Check key={x.slug} checked={f.recommends.includes(x.slug)} label={x.name} sub={productStatusText[x.shown]}
            onChange={(on) => set('recommends', on ? [...f.recommends, x.slug].slice(0, 10) : f.recommends.filter((y) => y !== x.slug))} />)}
        </div>
      </Section>

      <Section title="5. Labels & picture">
        <div className="flex flex-wrap gap-x-6">
          {(['new', 'bestseller'] as const).map((l) => <Check key={l} checked={f.labels.includes(l)} label={labelText[l]} onChange={(on) => set('labels', on ? [...f.labels, l] : f.labels.filter((x) => x !== l))} />)}
          <Check checked={f.featured} onChange={(v) => set('featured', v)} label="Featured" />
        </div>
        <p className="sm-label mt-4">Package picture (optional)</p>
        {up && <p role="status" className="mb-2 text-[0.86rem]">{up}</p>}
        <div className="flex flex-wrap items-start gap-3">
          {f.cover ? <img src={mediaUrl(f.cover.thumb || f.cover.image)} alt="" className="h-32 rounded-xl border border-line bg-ivory object-contain" />
            : showcase ? <img src={asset(showcase.thumb)} alt="" className="h-32 rounded-xl border border-line bg-ivory object-contain" data-testid="showcase-preview" />
            : <span className="grid h-32 w-28 place-items-center rounded-xl border-2 border-dashed border-line bg-white px-2 text-center text-[0.76rem] text-ink-soft">Branded placeholder</span>}
          <div className="grid gap-2">
            <label className="sm-btn sm-btn-line sm-btn-sm cursor-pointer">{f.cover ? 'Replace picture' : 'Upload picture'}<input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="sr-only" onChange={(e) => { coverPick(e.target.files?.[0]); e.target.value = ''; }} /></label>
            {f.cover && <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => set('cover', null)}>Remove</button>}
          </div>
        </div>
        <p className="mt-2 text-[0.8rem] text-ink-soft">{showcase && !f.cover
          ? 'Showing the package showcase (all the items together). Upload your own picture only if you want to replace it.'
          : `Use a real picture of your designs. Without one, the website shows ${showcase ? 'the package showcase' : 'a Paperless Studio placeholder'}.`}</p>
      </Section>
    </Sheet>
  );
}

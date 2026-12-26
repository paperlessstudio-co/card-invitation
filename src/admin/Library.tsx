// Design Library (expansion, owner's brief 2026-12-19): the designs of every new product (RSVP01, STD01…), with
// pictures, preview video, own prices, labels and publishing. A published design appears under its product on the
// website by itself; publishing a design never changes the product's status. Invitation designs (W01, E01…) stay in
// Catalogue & Designs, unchanged.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { labelText, nextCode, type DesignStatus } from '../data/catalogue';
import { LIBRARY_CODE, productPrices, productStatusText } from '../data/products';
import { Card, Check, Empty, Input, Loading, PageHead, Pill, Select, Sheet, StatusPill, TextArea, rm, useApi, useSend, useToast, when } from './kit';
import { Media, Radio, Section, type MediaValue } from './designkit';
import { mediaUrl } from './media';
import { ProductPill } from './Products';
import type { AdminLibraryDesign, AdminProducts } from './types';

const WORDS: Record<DesignStatus, string> = { draft: 'a draft', published: 'published', unpublished: 'unpublished', archived: 'archived' };

export default function Library() {
  const { data, error, reload } = useApi<AdminProducts>('/api/admin/products');
  const send = useSend();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [product, setProduct] = useState(params.get('product') ?? '');
  const [status, setStatus] = useState<'' | DesignStatus>('');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  if (!data) return <><PageHead title="Design Library" /><Loading error={error} /></>;

  const products = data.products.filter((p) => p.kind === 'product');
  const productOf = (slug: string) => data.products.find((p) => p.slug === slug);
  const list = data.designs.filter((d) => (status ? d.status === status : d.status !== 'archived') && (!product || d.product === product) &&
    (!q || `${d.code} ${d.name} ${d.summary}`.toLowerCase().includes(q.toLowerCase())));
  const chosen = productOf(product);

  const setDesignStatus = async (d: AdminLibraryDesign, s: DesignStatus) => {
    if (s === 'unpublished' && !window.confirm(`Take ${d.code} off the website? Customers can’t choose it while unpublished.`)) return;
    if (s === 'archived' && !window.confirm(`Archive ${d.code}? It is hidden and filed away. You can restore it later.`)) return;
    const r = await send<{ ok: boolean; warning?: string }>(`/api/admin/library/${d.code}/status`, { status: s }, `${d.code} is now ${WORDS[s]}.`);
    if (r?.warning) toast(r.warning, 'info');
    if (r) reload();
  };
  const move = async (d: AdminLibraryDesign, dir: -1 | 1) => {
    const same = list.filter((x) => x.product === d.product);
    const i = same.indexOf(d), j = i + dir;
    if (j < 0 || j >= same.length) return;
    const all = data.designs.map((x) => x.code);
    const a = all.indexOf(same[i].code), b = all.indexOf(same[j].code);
    [all[a], all[b]] = [all[b], all[a]];
    if (await send('/api/admin/library/order', { codes: all }, 'Display order saved.')) reload();
  };
  const current = editing && editing !== 'new' ? data.designs.find((d) => d.code === editing) : null;

  return (
    <>
      <PageHead title="Design Library" sub="Sample designs for the products (optional) and the designs of Canva templates. Upload, check, then publish: a published design shows under its product on the website by itself."
        actions={<button type="button" className="sm-btn sm-btn-primary" disabled={!products.length} onClick={() => setEditing('new')} data-testid="add-library-design">+ Add design</button>} />
      <Card className="mb-5">
        <p className="text-[0.88rem] text-ink-soft">Invitation designs (W01, E01…) are still edited in <button type="button" className="underline underline-offset-4" onClick={() => setParams({ view: 'catalogue' })}>Catalogue & Designs</button>.
          Publishing a design here never makes its product Available: you set that in <button type="button" className="underline underline-offset-4" onClick={() => setParams({ view: 'products' })}>Products & Divisions</button>.</p>
        <p className="mt-2 text-[0.88rem] text-ink-soft" data-testid="samples-optional"><b className="font-medium text-ink">Samples are optional.</b> Products you make (RSVP, Thank You, Menu…) are custom-designed to match the customer’s invitation design, so they can be sold and put in packages without any sample here. Samples only inspire customers; they don’t pick them, and the product’s price is used.
          Canva templates are different: each one needs its published design with its Canva link, because that design is what the customer buys.</p>
      </Card>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Input label="Search" value={q} onChange={setQ} placeholder="Code or name" className="min-w-[180px] flex-1" />
        <Select label="Product" value={product} onChange={setProduct} className="w-full sm:w-64"
          options={[['', 'All products'], ...data.divisions.flatMap((dv) => products.filter((p) => p.division === dv.slug).map((p) => [p.slug, `${p.name} (${p.code})`] as [string, string]))]} />
        <Select label="Status" value={status} onChange={(v) => setStatus(v as DesignStatus | '')} className="w-full sm:w-44"
          options={[['', 'All (not archived)'], ['published', 'Published'], ['draft', 'Draft'], ['unpublished', 'Unpublished'], ['archived', 'Archived']]} />
      </div>
      {chosen && (
        <p className="mb-3 flex flex-wrap items-center gap-2 text-[0.86rem]"><b>{chosen.name}</b> <ProductPill s={chosen.status} />
          <span className="text-ink-soft">{chosen.published} published · {chosen.fulfilment === 'canva' ? 'Canva template' : 'made by the studio'}</span></p>
      )}
      {!list.length ? <Empty>{data.designs.length ? 'No designs match.' : 'No designs yet. Tap “+ Add design” to upload the first one.'}</Empty> : (
        <ul className="grid gap-2.5" data-testid="library-list">
          {list.map((d) => {
            const p = productOf(d.product);
            const same = list.filter((x) => x.product === d.product);
            const prices = p ? productPrices(p, d) : [];
            return (
              <li key={d.code} className="sm-card flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap" data-code={d.code}>
                {d.cover ? <img src={mediaUrl(d.cover.thumb || d.cover.image)} alt="" className="h-20 w-16 shrink-0 rounded-lg bg-ivory object-cover" loading="lazy" />
                  : <span className="grid h-20 w-16 shrink-0 place-items-center rounded-lg bg-ivory text-[0.7rem] text-ink-soft">No picture</span>}
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium">{d.code}</span><span className="truncate">{d.name}</span><StatusPill s={d.status} />
                    {d.labels.map((l) => <Pill key={l} tone="dark">{labelText[l]}</Pill>)}{d.featured && <Pill tone="info">Featured</Pill>}
                    {p?.fulfilment === 'canva' && !d._private.canvaLink && <Pill tone="bad">No Canva link</Pill>}
                  </p>
                  <p className="mt-0.5 text-[0.82rem] text-ink-soft">{p?.name ?? d.product} · {prices.length ? prices.map((l) => `${l.id === 'base' ? '' : l.label + ' '}${rm(l.price)}${l.price < l.regular ? ` (was ${rm(l.regular)})` : ''}`).join(' · ') : 'No price'}{d.price ? ' · own price' : ''}</p>
                </div>
                <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:justify-end">
                  <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => move(d, -1)} disabled={same.indexOf(d) === 0} aria-label={`Move ${d.code} up`}>↑</button>
                  <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => move(d, 1)} disabled={same.indexOf(d) === same.length - 1} aria-label={`Move ${d.code} down`}>↓</button>
                  {d.status === 'published' ? <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => setDesignStatus(d, 'unpublished')}>Unpublish</button>
                    : d.status === 'archived' ? <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => setDesignStatus(d, 'draft')}>Restore</button>
                    : <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => setDesignStatus(d, 'published')}>Publish</button>}
                  <button type="button" className="sm-btn sm-btn-primary sm-btn-sm" onClick={() => setEditing(d.code)}>Edit</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && (editing === 'new' || current) && (
        <LibraryEditor key={editing} data={data} design={current ?? null} startProduct={product || products[0]?.slug || ''}
          onClose={() => setEditing(null)} onSaved={(code) => { reload(); setEditing(code); }} onDeleted={() => { reload(); setEditing(null); }} onStatus={setDesignStatus} />
      )}
    </>
  );
}

interface Form extends MediaValue {
  product: string; code: string; name: string; summary: string; description: string;
  priceMode: 'product' | 'own'; price: Record<string, string>; labels: string[]; featured: boolean; canvaLink: string;
}

function LibraryEditor({ data, design, startProduct, onClose, onSaved, onDeleted, onStatus }: {
  data: AdminProducts; design: AdminLibraryDesign | null; startProduct: string; onClose: () => void; onSaved: (code: string) => void; onDeleted: () => void;
  onStatus: (d: AdminLibraryDesign, s: DesignStatus) => Promise<void>;
}) {
  const send = useSend();
  const toast = useToast();
  const products = data.products.filter((p) => p.kind === 'product');
  const codeFor = (slug: string) => { const p = products.find((x) => x.slug === slug); return p ? nextCode(p.code, data.codes) : ''; };
  const [f, setF] = useState<Form>(() => ({
    product: design?.product ?? startProduct, code: design?.code ?? codeFor(startProduct), name: design?.name ?? '', summary: design?.summary ?? '', description: design?.description ?? '',
    cover: design?.cover ?? null, pages: design?.pages ?? [], video: design?.video ? { src: design.video.src, aspect: design.video.aspect } : null,
    priceMode: design?.price ? 'own' : 'product', price: Object.fromEntries(Object.entries(design?.price ?? {}).map(([k, v]) => [k, String(v)])),
    labels: design?.labels ?? ['new'], featured: !!design?.featured, canvaLink: design?._private?.canvaLink ?? '',
  }));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Form, v: any) => { setF((x) => ({ ...x, [k]: v })); setDirty(true); };
  const product = products.find((p) => p.slug === f.product);
  const locked = !!design && (design.status !== 'draft' || !!design._published);
  const status = design?.status ?? 'draft';
  const priceKeys = product?.variations.length ? product.variations.map((v) => [v.id, v.label, v.price] as const) : [['base', 'Price', product?.price ?? null] as const];

  const codeError = (() => {
    if (locked) return '';
    const c = f.code.trim().toUpperCase();
    if (!LIBRARY_CODE.test(c) || (product && !new RegExp(`^${product.code}\\d{2,3}$`).test(c))) return `Use ${product?.code ?? 'the product letters'} and a number, e.g. ${product?.code ?? 'RSVP'}01.`;
    if (c !== design?.code && data.codes.includes(c)) return `${c} is already used.`;
    return '';
  })();
  const save = async (s?: DesignStatus) => {
    if (codeError) { toast(codeError, 'bad'); return; }
    setBusy(true);
    const r = await send<{ ok: boolean; code: string; warning?: string }>(design ? `/api/admin/library/${design.code}` : '/api/admin/library', {
      design: {
        product: f.product, code: f.code.trim().toUpperCase(), name: f.name, summary: f.summary, description: f.description, cover: f.cover, pages: f.pages, video: f.video,
        price: f.priceMode === 'own' ? Object.fromEntries(Object.entries(f.price).filter(([, v]) => v.trim() !== '')) : null,
        labels: f.labels, featured: f.featured, canvaLink: f.canvaLink.trim(),
      }, ...(s ? { status: s } : {}),
    }, s === 'published' ? 'Saved and published ✓' : s === 'draft' ? 'Saved as a draft.' : 'Changes saved ✓');
    setBusy(false);
    if (r?.warning) toast(r.warning, 'info');
    if (r) { setDirty(false); onSaved(r.code); }
  };
  const remove = async () => {
    if (!design || !window.confirm(`Delete ${design.code} ${design.name}? This can’t be undone.`)) return;
    if (await send(`/api/admin/library/${design.code}/delete`, {}, `${design.code} deleted.`)) onDeleted();
  };
  const close = () => { if (!dirty || window.confirm('Close without saving your changes?')) onClose(); };

  const footer = (
    <div className="flex flex-wrap items-center gap-2">
      {design && status !== 'published' && <button type="button" className="sm-btn sm-btn-danger" disabled={busy} onClick={remove}>Delete</button>}
      <span className="flex-1" />
      {!design ? <>
        <button type="button" className="sm-btn sm-btn-line" disabled={busy} onClick={() => save('draft')} data-testid="save-draft">Save as draft</button>
        <button type="button" className="sm-btn sm-btn-primary" disabled={busy} onClick={() => save('published')} data-testid="save-publish">Save & publish</button>
      </> : <>
        {status !== 'published' && status !== 'archived' && <button type="button" className="sm-btn sm-btn-line" disabled={busy} onClick={() => save('published')} data-testid="save-publish">Save & publish</button>}
        <button type="button" className="sm-btn sm-btn-primary" disabled={busy} onClick={() => save()} data-testid="save-design">{busy ? 'Saving…' : 'Save changes'}</button>
      </>}
    </div>
  );

  return (
    <Sheet open onClose={close} wide title={design ? `${design.code} · ${design.name}` : 'Add design'} footer={footer}>
      {design && (
        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl bg-ivory p-3">
          <StatusPill s={status} />
          <span className="text-[0.8rem] text-ink-soft">Last saved {when(design._updated)}{design._published ? ` · first published ${when(design._published)}` : ''}</span>
          <span className="flex-1" />
          {status === 'published' && <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => onStatus(design, 'unpublished')}>Unpublish</button>}
          {status !== 'archived' ? <button type="button" className="sm-btn sm-btn-danger sm-btn-sm" onClick={() => onStatus(design, 'archived')}>Archive</button>
            : <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => onStatus(design, 'draft')}>Restore as draft</button>}
        </div>
      )}
      {product && <p className="mb-5 flex flex-wrap items-center gap-2 text-[0.84rem] text-ink-soft">Product status: <ProductPill s={product.status} />
        {product.status !== 'available' && <span>Customers can’t buy it until you set {product.name} to Available ({productStatusText.coming_soon} for now).</span>}</p>}

      <Section title="1. Design">
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Product" value={f.product} onChange={(v) => { if (locked) return; setF((x) => ({ ...x, product: v, code: design ? x.code : codeFor(v), price: {} })); setDirty(true); }}
            options={data.divisions.flatMap((dv) => products.filter((p) => p.division === dv.slug).map((p) => [p.slug, `${p.name} (${p.code})`] as [string, string]))}
            help={locked ? 'A design that has been on the website stays with its product.' : undefined} />
          <Input label="Design code" value={f.code} onChange={(v) => set('code', v.toUpperCase())} error={codeError || undefined} required className={locked ? '[&_input]:bg-ivory' : ''}
            help={locked ? 'Used by the website and orders, so it can’t change.' : 'Suggested automatically.'} />
          <Input label="Design name" value={f.name} onChange={(v) => set('name', v)} required className="sm:col-span-2" placeholder="e.g. Sage Garden RSVP" />
          <Input label="Short description (on cards)" value={f.summary} onChange={(v) => set('summary', v)} className="sm:col-span-2" />
          <TextArea label="Full description" value={f.description} onChange={(v) => set('description', v)} rows={3} className="sm:col-span-2" />
        </div>
      </Section>

      <Section title="2. Pictures & video">
        <Media f={f} set={set} />
      </Section>

      <Section title="3. Price">
        {product && product.fulfilment !== 'canva' && <p className="mb-3 text-[0.84rem] text-[#765512]">This is a sample for inspiration: customers pay {product.name}’s own price. An own price here is not used.</p>}
        <div className="grid gap-2 sm:grid-cols-2">
          <Radio checked={f.priceMode === 'product'} onChange={() => set('priceMode', 'product')} label="The product’s price"
            sub={product ? (productPrices(product).map((l) => `${l.id === 'base' ? '' : l.label + ' '}${rm(l.regular)}`).join(' · ') || 'Not set yet') : ''} />
          <Radio checked={f.priceMode === 'own'} onChange={() => set('priceMode', 'own')} label="Its own price" sub="For a design that costs more or less" />
        </div>
        {f.priceMode === 'own' && (
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {priceKeys.map(([id, label, std]) => <Input key={id} label={label} prefix="RM" inputMode="decimal" value={f.price[id] ?? ''} onChange={(v) => set('price', { ...f.price, [id]: v })} placeholder={std != null ? String(std) : ''} />)}
          </div>
        )}
      </Section>

      {product?.fulfilment === 'canva' && (
        <Section title="4. Canva template">
          <Input label="Canva template link (private)" value={f.canvaLink} onChange={(v) => set('canvaLink', v)} placeholder="https://www.canva.com/design/…/view?mode=preview"
            help="Needed before publishing. Customers only see it on Track Order after you confirm their payment. Never shown on the website." />
        </Section>
      )}

      <Section title={product?.fulfilment === 'canva' ? '5. Labels' : '4. Labels'}>
        <div className="flex flex-wrap gap-x-6">
          {(['new', 'bestseller'] as const).map((l) => <Check key={l} checked={f.labels.includes(l)} label={labelText[l]} onChange={(on) => set('labels', on ? [...f.labels, l] : f.labels.filter((x) => x !== l))} />)}
          <Check checked={f.featured} onChange={(v) => set('featured', v)} label="Featured" />
        </div>
      </Section>
    </Sheet>
  );
}

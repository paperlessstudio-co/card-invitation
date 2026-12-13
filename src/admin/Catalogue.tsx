// Catalogue Management: designs (add, edit, pictures, video, prices, publish) and categories.
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { CODE_PATTERN, labelText, nextCode, type Design, type DesignStatus } from '../data/catalogue';
import type { Collection, SubCategory } from '../data/collections';
import { cx } from '../lib/util';
import { Check, Empty, Input, Loading, PageHead, Pill, Select, Sheet, StatusPill, Tabs, TextArea, Toggle, rm, useApi, useSend, useToast, when } from './kit';
import { mediaUrl, uploadPicture, uploadVideo } from './media';
import { adminDeal } from './prices';
import type { AdminCatalogue, AdminDesign } from './types';

export default function Catalogue() {
  const { data, error, reload } = useApi<AdminCatalogue>('/api/admin/catalogue');
  const [tab, setTab] = useState<'designs' | 'categories'>('designs');
  if (!data) return <><PageHead title="Catalogue Management" /><Loading error={error} /></>;
  return (
    <>
      <PageHead title="Catalogue Management" sub="Everything here is what customers see on the website. Changes show on the site within a few seconds." />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} items={[['designs', `Designs (${data.designs.filter((d) => d.status !== 'archived').length})`], ['categories', `Categories (${data.categories.filter((c) => c.status !== 'archived').length})`]]} /></div>
      {tab === 'designs' ? <Designs data={data} reload={reload} /> : <Categories data={data} reload={reload} />}
    </>
  );
}

/* ================= designs ================= */

const STATUS_WORDS: Record<DesignStatus, string> = { draft: 'Draft', published: 'Published', unpublished: 'Unpublished', archived: 'Archived' };

function Designs({ data, reload }: { data: AdminCatalogue; reload: () => void }) {
  const send = useSend();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [sub, setSub] = useState('');
  const [status, setStatus] = useState<'' | DesignStatus>('');
  const [editing, setEditing] = useState<string | null>(null);
  const catName = (slug: string) => data.categories.find((c) => c.slug === slug)?.name ?? '—';
  const subName = (d: AdminDesign) => data.categories.find((c) => c.slug === d.collection)?.subs?.find((x) => x.slug === d.sub)?.name;
  const catSubs = data.categories.find((c) => c.slug === cat)?.subs ?? [];

  const list = data.designs.filter((d) =>
    (status ? d.status === status : d.status !== 'archived') && (!cat || d.collection === cat) && (!cat || !sub || (sub === '-' ? !d.sub : d.sub === sub)) &&
    (!q || `${d.code} ${d.name} ${d.theme ?? ''} ${d.styles.join(' ')}`.toLowerCase().includes(q.toLowerCase())));

  const move = async (code: string, dir: -1 | 1) => {
    // Moves a design up or down among the designs shown (same category when filtered), keeping everyone else's place.
    const all = data.designs.map((d) => d.code);
    const shown = list.map((d) => d.code);
    const i = shown.indexOf(code), j = i + dir;
    if (j < 0 || j >= shown.length) return;
    const a = all.indexOf(shown[i]), b = all.indexOf(shown[j]);
    [all[a], all[b]] = [all[b], all[a]];
    if (await send('/api/admin/designs/order', { codes: all }, 'Display order saved.')) reload();
  };
  const setDesignStatus = async (d: AdminDesign, s: DesignStatus) => {
    if (s === 'unpublished' && !window.confirm(`Hide ${d.code} from the website? It can’t be ordered while unpublished. Existing orders are not affected.`)) return;
    if (s === 'archived' && !window.confirm(`Archive ${d.code}? It is hidden from the website and filed away. You can restore it later.`)) return;
    if (await send(`/api/admin/designs/${d.code}/status`, { status: s }, `${d.code} is now ${STATUS_WORDS[s].toLowerCase()}.`)) reload();
  };

  const current = editing && editing !== 'new' ? data.designs.find((d) => d.code === editing) : null;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Input label="Search" value={q} onChange={setQ} placeholder="Code, name, theme…" className="min-w-[200px] flex-1" />
        <Select label="Category" value={cat} options={[['', 'All categories'], ...data.categories.filter((c) => c.status !== 'archived').map((c) => [c.slug, c.name] as [string, string])]} className="w-full sm:w-48" onChange={(v) => { setCat(v); setSub(''); }} />
        {cat && catSubs.length > 0 && <Select label="Sub-category" value={sub} onChange={setSub} options={[['', 'All sub-categories'], ...catSubs.map((x) => [x.slug, x.name] as [string, string]), ['-', 'More designs (no sub-category)']]} className="w-full sm:w-48" />}
        <Select label="Status" value={status} onChange={(v) => setStatus(v as DesignStatus | '')} options={[['', 'All (not archived)'], ['published', 'Published'], ['draft', 'Draft'], ['unpublished', 'Unpublished'], ['archived', 'Archived']]} className="w-full sm:w-48" />
        <button type="button" className="sm-btn sm-btn-primary w-full sm:w-auto" onClick={() => setEditing('new')} data-testid="add-design">+ Add New Design</button>
      </div>
      {!list.length ? <Empty>No designs match.</Empty> : (
        <ul className="grid gap-2.5" data-testid="design-list">
          {list.map((d, i) => {
            const offered = data.pricing.packages.filter((p) => !d.disabledPackages?.includes(p.id));
            return (
              <li key={d.code} className="sm-card flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap" data-code={d.code}>
                <img src={mediaUrl(d.colourways[0]?.thumb || d.colourways[0]?.image)} alt="" className="h-20 w-16 shrink-0 rounded-lg bg-ivory object-cover" loading="lazy" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium">{d.code}</span><span className="truncate">{d.name}</span>
                    <StatusPill s={d.status ?? 'published'} />
                    {d.labels?.map((l) => <Pill key={l} tone="dark">{labelText[l]}</Pill>)}
                    {d.featured && <Pill tone="info">Featured</Pill>}{d.homepage && <Pill tone="info">Homepage</Pill>}
                  </p>
                  <p className="mt-0.5 text-[0.82rem] text-ink-soft">{catName(d.collection)}{subName(d) ? ` → ${subName(d)}` : ''} · {d.price && Object.keys(d.price).length ? 'Own prices' : 'Standard prices'} · {offered.map((p) => {
                    const x = adminDeal(d, p.id, data.pricing, data.promotions);
                    return x ? `${p.short} ${x.price < x.regular ? `${rm(x.price)} (was ${rm(x.regular)})` : rm(x.price)}` : null;
                  }).filter(Boolean).join(' · ')}</p>
                </div>
                <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:justify-end">
                  <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => move(d.code, -1)} disabled={i === 0} aria-label={`Move ${d.code} up`}>↑</button>
                  <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => move(d.code, 1)} disabled={i === list.length - 1} aria-label={`Move ${d.code} down`}>↓</button>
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
      <p className="mt-3 text-[0.8rem] text-ink-soft">↑ ↓ change the order designs appear in on the website. Archived designs are hidden from this list (choose “Archived” above to see them).</p>
      {editing && (editing === 'new' || current) && (
        <DesignEditor key={editing} data={data} design={current ?? null} onClose={() => setEditing(null)} onSaved={(code) => { reload(); setEditing(code); }} onStatus={setDesignStatus} />
      )}
    </>
  );
}

interface Pic { image: string; thumb: string; alt?: string }
/** A colour option customers can choose (besides the colours as shown), with its own pictures. */
interface ThemeForm { key: string; name: string; palette: string; swatches: string[]; cover: Pic | null; pages: Pic[] }
interface Form {
  code: string; name: string; collection: string; sub: string; occasion: string; summary: string; description: string; theme: string; palette: string; colourName: string;
  swatches: string[]; styles: string; language: string; notes: string; packageInfo: string; promoText: string; labels: string[]; featured: boolean; homepage: boolean;
  cover: Pic | null; pages: Pic[]; video: { src: string; aspect: string } | null; themes: ThemeForm[];
  priceMode: 'standard' | 'own'; price: Record<string, string>; disabledPackages: string[]; rsvp: boolean; fromPrice: string;
}

const formOf = (d: AdminDesign | null, cat: string, code: string): Form => ({
  code: d?.code ?? code, name: d?.name ?? '', collection: d?.collection ?? cat, sub: d?.sub ?? '', occasion: d?.occasion ?? '', summary: d?.summary ?? '', description: d?.description ?? '',
  theme: d?.theme ?? '', palette: d?.palette ?? '', colourName: d?.colourways[0]?.name ?? 'As shown', swatches: d?.colourways[0]?.swatches ?? [],
  styles: d?.styles.join(', ') ?? '', language: d?.language ?? 'Bahasa Melayu', notes: d?.notes ?? '', packageInfo: d?.packageInfo ?? '', promoText: d?.promoText ?? '',
  labels: d?.labels ?? [], featured: !!d?.featured, homepage: !!d?.homepage,
  cover: d?.colourways[0]?.image ? { image: d.colourways[0].image, thumb: d.colourways[0].thumb } : null,
  pages: (d?.pages ?? []).map((p) => ({ ...p })),
  themes: (d?.colourThemes ?? []).map((t, i) => ({
    key: `t${i}-${t.name}`, name: t.name, palette: t.palette === t.name ? '' : t.palette ?? '', swatches: [...(t.swatches ?? [])],
    cover: t.image ? { image: t.image, thumb: t.thumb ?? t.image } : null, pages: (t.pages ?? []).map((p) => ({ image: p.image, thumb: p.thumb ?? p.image })),
  })),
  video: d?.video?.src ? { src: d.video.src, aspect: d.video.aspect ?? '9/16' } : null,
  priceMode: d?.price && Object.keys(d.price).length ? 'own' : 'standard',
  price: Object.fromEntries(Object.entries(d?.price ?? {}).map(([k, v]) => [k, String(v)])),
  disabledPackages: d?.disabledPackages ?? [], rsvp: d?.rsvp !== false, fromPrice: d?.fromPrice != null ? String(d.fromPrice) : '',
});

function DesignEditor({ data, design, onClose, onSaved, onStatus }: {
  data: AdminCatalogue; design: AdminDesign | null; onClose: () => void; onSaved: (code: string) => void; onStatus: (d: AdminDesign, s: DesignStatus) => Promise<void>;
}) {
  const send = useSend();
  const toast = useToast();
  const cats = data.categories.filter((c) => c.status !== 'archived');
  const firstCat = cats[0];
  const [f, setF] = useState<Form>(() => formOf(design, firstCat?.slug ?? '', firstCat ? nextCode(firstCat.code, data.codes) : ''));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setF((x) => ({ ...x, [k]: v })); setDirty(true); };
  const codeLocked = !!design && (design.status !== 'draft' || !!design._published);
  const isNew = !design;

  const chooseCategory = (slug: string) => {
    const c = data.categories.find((x) => x.slug === slug);
    setF((x) => ({ ...x, collection: slug, sub: slug === x.collection ? x.sub : '', code: isNew && c ? nextCode(c.code, data.codes) : x.code }));
    setDirty(true);
  };
  const codeError = (() => {
    const c = f.code.trim().toUpperCase();
    if (!CODE_PATTERN.test(c)) return 'Use the category letter(s) and a number, e.g. W07.';
    if (c !== design?.code && data.codes.includes(c)) return `${c} is already used by another design.`;
    return errors.code;
  })();

  const body = () => ({
    code: f.code.trim().toUpperCase(), name: f.name, collection: f.collection, sub: f.sub, occasion: f.occasion, summary: f.summary, description: f.description, theme: f.theme,
    palette: f.palette, colourName: f.colourName, swatches: f.swatches, styles: f.styles.split(',').map((s) => s.trim()).filter(Boolean), language: f.language,
    notes: f.notes, packageInfo: f.packageInfo, promoText: f.promoText, labels: f.labels, featured: f.featured, homepage: f.homepage,
    cover: f.cover, pages: f.pages, video: f.video ? { src: f.video.src, aspect: f.video.aspect } : null,
    colourThemes: f.themes.map((t) => ({ name: t.name.trim(), palette: t.palette.trim(), swatches: t.swatches, image: t.cover?.image ?? '', thumb: t.cover?.thumb ?? '', pages: t.cover ? t.pages : [] })),
    price: f.priceMode === 'own' ? Object.fromEntries(Object.entries(f.price).filter(([, v]) => v.trim() !== '')) : {},
    disabledPackages: f.disabledPackages, rsvp: f.rsvp, fromPrice: f.fromPrice.trim(),
  });

  const themeError = (() => {
    const names = [f.colourName.trim().toLowerCase() || 'as shown'];
    for (const [i, t] of f.themes.entries()) {
      const n = t.name.trim().toLowerCase();
      if (n.length < 2) return `Colour option ${i + 1} needs a name.`;
      if (names.includes(n)) return `“${t.name.trim()}” is used twice. Each colour option needs its own name.`;
      names.push(n);
    }
    return '';
  })();
  const save = async (status?: DesignStatus) => {
    if (codeError && !codeLocked) { toast(codeError, 'bad'); return; }
    if (themeError) { toast(themeError, 'bad'); return; }
    setBusy(true); setErrors({});
    const r = await send<{ ok: boolean; code: string; status: string }>(design ? `/api/admin/designs/${design.code}` : '/api/admin/designs',
      { design: body(), ...(status ? { status } : {}) },
      status === 'published' ? 'Saved and published on the website ✓' : status === 'draft' ? 'Saved as a draft (not on the website yet).' : 'Changes saved ✓');
    setBusy(false);
    if (r) { setDirty(false); onSaved(r.code); }
  };
  const close = () => { if (!dirty || window.confirm('Close without saving your changes?')) onClose(); };

  // Preview of what customers pay (standard or own prices, with today's promotions).
  const previewDesign: Design = {
    ...(design ?? ({} as Design)), code: f.code, collection: f.collection, colourways: [], mockups: [], styles: [], formats: [],
    price: f.priceMode === 'own' ? Object.fromEntries(Object.entries(f.price).filter(([, v]) => v.trim() !== '' && Number.isFinite(Number(v))).map(([k, v]) => [k, Number(v)])) : undefined,
    disabledPackages: f.disabledPackages,
  } as Design;

  const status = design?.status ?? 'draft';
  const previewUrl = design ? `/designs/${design.code.toLowerCase()}-${design.slug}?preview=1` : '';
  const footer = (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {isNew ? <>
        <button type="button" className="sm-btn sm-btn-line" disabled={busy} onClick={() => save('draft')}>Save as draft</button>
        <button type="button" className="sm-btn sm-btn-primary" disabled={busy} onClick={() => save('published')} data-testid="save-publish">Save & publish</button>
      </> : <>
        {status !== 'published' && status !== 'archived' && <button type="button" className="sm-btn sm-btn-line" disabled={busy} onClick={() => save('published')} data-testid="save-publish">Save & publish</button>}
        <button type="button" className="sm-btn sm-btn-primary" disabled={busy} onClick={() => save()} data-testid="save-design">{busy ? 'Saving…' : 'Save changes'}</button>
      </>}
    </div>
  );

  return (
    <Sheet open onClose={close} wide title={design ? `${design.code} · ${design.name}` : 'Add New Design'} footer={footer}>
      {design && (
        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl bg-ivory p-3">
          <StatusPill s={status} />
          <span className="text-[0.8rem] text-ink-soft">Last saved {when(design._updated)}{design._published ? ` · first published ${when(design._published)}` : ''}</span>
          <span className="flex-1" />
          <a href={previewUrl} target="_blank" rel="noopener" className="sm-btn sm-btn-line sm-btn-sm">Preview on website ↗</a>
          {status === 'published' && <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => onStatus(design, 'unpublished')}>Unpublish</button>}
          {status !== 'archived' ? <button type="button" className="sm-btn sm-btn-danger sm-btn-sm" onClick={() => onStatus(design, 'archived')}>Archive</button>
            : <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => onStatus(design, 'draft')}>Restore as draft</button>}
        </div>
      )}
      {isNew && <p className="mb-5 rounded-xl bg-ivory p-3 text-[0.86rem] text-ink-soft">Fill in the details, add the pictures, then <b>Save as draft</b> to check it first with “Preview on website”, or <b>Save & publish</b> to put it on the website straight away.</p>}

      <Section title="1. Design details">
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Category" value={f.collection} onChange={chooseCategory} options={cats.map((c) => [c.slug, `${c.name} (${c.code})${c.status !== 'published' ? ' · hidden' : ''}`] as [string, string])} />
          <SubSelect data={data} collection={f.collection} value={f.sub} onChange={(v) => set('sub', v)} />
          <Input label="Design code" value={f.code} onChange={(v) => set('code', v.toUpperCase())} error={codeLocked ? undefined : codeError} required
            help={codeLocked ? 'This code is used by the website and orders, so it can’t change.' : 'Suggested automatically. You can change it before the first publish.'} className={codeLocked ? '[&_input]:bg-ivory' : ''} />
          <Input label="Design name" value={f.name} onChange={(v) => set('name', v)} placeholder="e.g. Wedding Floral Elegance" required className="sm:col-span-2" error={errors.name} />
          <Input label="Event type" value={f.occasion} onChange={(v) => set('occasion', v)} placeholder="e.g. Wedding reception (Walimatulurus)" />
          <Input label="Theme" value={f.theme} onChange={(v) => set('theme', v)} placeholder="e.g. Classic floral, romantic" />
          <Input label="Short description (on cards)" value={f.summary} onChange={(v) => set('summary', v)} placeholder="One line" className="sm:col-span-2" />
          <TextArea label="Full description" value={f.description} onChange={(v) => set('description', v)} rows={3} className="sm:col-span-2" />
          <Input label="Tags (separate with commas)" value={f.styles} onChange={(v) => set('styles', v)} placeholder="floral, elegant, illustrated" />
          <Input label="Language" value={f.language} onChange={(v) => set('language', v)} />
        </div>
      </Section>

      <Section title="2. Colours">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Colour palette" value={f.palette} onChange={(v) => set('palette', v)} placeholder="e.g. Blush & Ivory" />
          <Input label="Colour name customers choose" value={f.colourName} onChange={(v) => set('colourName', v)} help="Usually “As shown”." />
        </div>
        <p className="sm-label mt-4">Colour swatches</p>
        <Swatches value={f.swatches} onChange={(v) => set('swatches', v)} />
        <ColourOptions themes={f.themes} onChange={(v) => set('themes', v)} mainName={f.colourName || 'As shown'} error={themeError} />
      </Section>

      <Section title="3. Pictures & video">
        <Media f={f} set={set} />
      </Section>

      <Section title="4. Prices">
        <div className="grid gap-2 sm:grid-cols-2">
          <Radio checked={f.priceMode === 'standard'} onChange={() => set('priceMode', 'standard')} label="Standard prices" sub={data.pricing.packages.map((p) => `${p.short} ${rm(p.price)}`).join(' · ')} />
          <Radio checked={f.priceMode === 'own'} onChange={() => { setF((x) => ({ ...x, priceMode: 'own', price: Object.keys(x.price).length ? x.price : Object.fromEntries(data.pricing.packages.map((p) => [p.id, String(p.price)])) })); setDirty(true); }} label="Custom prices for this design" sub="Its own price for each package" />
        </div>
        {f.priceMode === 'own' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {data.pricing.packages.map((p) => <Input key={p.id} label={p.short} prefix="RM" inputMode="decimal" value={f.price[p.id] ?? ''} onChange={(v) => set('price', { ...f.price, [p.id]: v })} placeholder={String(p.price)} />)}
            {data.pricing.addons.map((a) => <Input key={a.id} label={`${a.label} add-on`} prefix="RM" inputMode="decimal" value={f.price[a.id] ?? ''} onChange={(v) => set('price', { ...f.price, [a.id]: v })} placeholder={`${a.price} (standard)`} />)}
          </div>
        )}
        <p className="sm-label mt-5">Packages offered</p>
        <div className="grid gap-1 sm:grid-cols-3">
          {data.pricing.packages.map((p) => (
            <Check key={p.id} checked={!f.disabledPackages.includes(p.id)} label={p.label}
              onChange={(on) => set('disabledPackages', on ? f.disabledPackages.filter((x) => x !== p.id) : [...f.disabledPackages, p.id])} />
          ))}
        </div>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Toggle on={f.rsvp} onChange={(v) => set('rsvp', v)} label="RSVP add-on available" sub={`+${rm(Number(f.price.rsvp) || data.pricing.addons.find((a) => a.id === 'rsvp')?.price)} on any package`} />
          <Input label="Starting price shown on cards (optional)" prefix="RM" inputMode="decimal" value={f.fromPrice} onChange={(v) => set('fromPrice', v)} help="Leave empty to show the lowest package price automatically." />
        </div>
        <div className="mt-4 rounded-xl border border-line bg-[#fbf8f4] p-3">
          <p className="text-[0.8rem] uppercase tracking-[0.12em] text-ink-soft">What customers pay today</p>
          <ul className="mt-2 grid gap-1 text-[0.92rem]">
            {data.pricing.packages.filter((p) => !f.disabledPackages.includes(p.id)).map((p) => {
              const x = adminDeal(previewDesign, p.id, data.pricing, data.promotions);
              return <li key={p.id} className="flex justify-between gap-3"><span>{p.label}</span>{x ? <span>{x.price < x.regular && <><s className="text-ink-soft">{rm(x.regular)}</s> </>}<b>{rm(x.price)}</b>{x.applied[0] && <span className="ml-1.5 text-[0.75rem] text-mocha">{x.applied[0].badge}</span>}</span> : <span>—</span>}</li>;
            })}
          </ul>
          {design?.status === 'published' && <p className="mt-2 text-[0.78rem] text-ink-soft">Changing prices of a published design asks you to confirm first. Orders already placed keep their price.</p>}
        </div>
      </Section>

      <Section title="5. On the website">
        <div className="grid gap-1 sm:grid-cols-2">
          <Check checked={f.labels.includes('new')} onChange={(on) => set('labels', on ? [...f.labels, 'new'] : f.labels.filter((l) => l !== 'new'))} label="“New” label" />
          <Check checked={f.labels.includes('bestseller')} onChange={(on) => set('labels', on ? [...f.labels, 'bestseller'] : f.labels.filter((l) => l !== 'bestseller'))} label="“Best Seller” label" />
          <Check checked={f.featured} onChange={(v) => set('featured', v)} label="Featured" sub="Shown first in the portfolio, with a Featured tag" />
          <Check checked={f.homepage} onChange={(v) => set('homepage', v)} label="Show on the homepage" sub="In the big pictures at the top" />
        </div>
        <div className="mt-4 grid gap-4">
          <TextArea label="Package information (optional)" value={f.packageInfo} onChange={(v) => set('packageInfo', v)} rows={2} placeholder="e.g. Video is 40 seconds with music" />
          <TextArea label="Notes for customers (optional)" value={f.notes} onChange={(v) => set('notes', v)} rows={2} placeholder="e.g. The couple illustration can be replaced with your own photo (on request)." />
          <Input label="Promotion text (optional)" value={f.promoText} onChange={(v) => set('promoText', v)} placeholder="e.g. Limited slots this month" help="Shown with this design while a promotion applies to it." />
        </div>
      </Section>
    </Sheet>
  );
}

/** "Sub-category" picker for a design: the sub-categories of its category (made in Categories → Sub-categories). */
function SubSelect({ data, collection, value, onChange, label = 'Sub-category', compact }: { data: AdminCatalogue; collection: string; value: string; onChange: (v: string) => void; label?: ReactNode; compact?: boolean }) {
  const subs = data.categories.find((c) => c.slug === collection)?.subs ?? [];
  return (
    <Select label={label} className={compact ? 'w-full sm:w-56' : undefined} value={subs.some((x) => x.slug === value) ? value : ''} onChange={onChange}
      options={[['', subs.length ? 'None (shown under “More designs”)' : 'None'], ...subs.map((x) => [x.slug, `${x.name}${x.status === 'hidden' ? ' · hidden' : ''}`] as [string, string])]}
      help={compact ? undefined : subs.length ? 'e.g. Wedding → Fairy Tale. Add more in Categories → Sub-categories.' : 'This category has no sub-categories yet. Add them in Categories → Sub-categories.'} />
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mb-7 border-b border-line pb-7 last:border-0"><h3 className="mb-3 font-serif text-[1.25rem]">{title}</h3>{children}</section>;
}

function Radio({ checked, onChange, label, sub }: { checked: boolean; onChange: () => void; label: string; sub?: string }) {
  return (
    <label className={cx('flex cursor-pointer items-start gap-2.5 rounded-xl border p-3', checked ? 'border-mocha bg-[#fbf8f4]' : 'border-line bg-white')}>
      <input type="radio" checked={checked} onChange={onChange} className="mt-1 accent-[var(--color-ink)]" />
      <span><span className="block text-[0.94rem]">{label}</span>{sub && <span className="block text-[0.8rem] text-ink-soft">{sub}</span>}</span>
    </label>
  );
}

/** Colour swatch editor (up to 8 colours). */
function Swatches({ value, onChange, label = 'Swatch' }: { value: string[]; onChange: (v: string[]) => void; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {value.map((s, i) => (
        <span key={i} className="flex items-center gap-1 rounded-full border border-line bg-white py-1 pl-1 pr-2">
          <input type="color" value={s} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} className="size-7 cursor-pointer rounded-full border-0 bg-transparent p-0" aria-label={`${label} ${i + 1}`} />
          <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="text-[0.8rem] text-ink-soft" aria-label={`Remove ${label.toLowerCase()} ${i + 1}`}>✕</button>
        </span>
      ))}
      {value.length < 8 && <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => onChange([...value, '#e8d9c8'])}>+ Add colour</button>}
    </div>
  );
}

/**
 * Colour options customers can choose besides the colours as shown: name, swatches and the design's pictures in that
 * colour (cover + more pages). On the website, choosing one switches the big preview to its pictures.
 */
function ColourOptions({ themes, onChange, mainName, error }: { themes: ThemeForm[]; onChange: (v: ThemeForm[]) => void; mainName: string; error: string }) {
  const edit = (i: number, patch: Partial<ThemeForm>) => onChange(themes.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  const move = (i: number, dir: -1 | 1) => { const j = i + dir; if (j < 0 || j >= themes.length) return; const n = [...themes]; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  return (
    <div className="mt-6" data-testid="colour-options">
      <p className="sm-label">Colour options customers can choose</p>
      <p className="mb-3 text-[0.82rem] text-ink-soft">
        The first choice is always “{mainName}” (the pictures above). Add other colours here with the same design in that colour:
        when a customer picks one on the website, the big preview switches to its pictures. Same price for every colour.
      </p>
      <ul className="grid gap-3">
        {themes.map((t, i) => (
          <li key={t.key} className="sm-card grid gap-3 p-3" data-option={i}>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium">Colour option {i + 2}</span>
              <span className="flex-1" />
              <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move colour option ${i + 2} up`}>↑</button>
              <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => move(i, 1)} disabled={i === themes.length - 1} aria-label={`Move colour option ${i + 2} down`}>↓</button>
              <button type="button" className="sm-btn sm-btn-danger sm-btn-sm" onClick={() => { if (window.confirm(`Remove the colour option “${t.name || 'new colour'}”? Customers won’t be able to choose it any more.`)) onChange(themes.filter((_, j) => j !== i)); }}>Remove</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Colour name customers see" value={t.name} onChange={(v) => edit(i, { name: v })} placeholder="e.g. Soft Pink & Cream" required />
              <Input label="Palette (optional)" value={t.palette} onChange={(v) => edit(i, { palette: v })} placeholder="e.g. Blush & Rose" help="Used to find similar designs." />
            </div>
            <div>
              <p className="sm-label">Swatches</p>
              <Swatches value={t.swatches} onChange={(v) => edit(i, { swatches: v })} label={`Option ${i + 2} swatch`} />
            </div>
            <ThemePictures t={t} onChange={(patch) => edit(i, patch)} index={i} />
          </li>
        ))}
      </ul>
      {error && themes.length > 0 && <p role="alert" className="mt-2 text-[0.84rem] text-[#8a3a1e]">{error}</p>}
      {themes.length < 6 && (
        <button type="button" className="sm-btn sm-btn-line mt-3 w-full sm:w-auto" data-testid="add-colour-option"
          onClick={() => onChange([...themes, { key: 'new' + Date.now(), name: '', palette: '', swatches: [], cover: null, pages: [] }])}>+ Add colour option</button>
      )}
    </div>
  );
}

/** The pictures of one colour option: its cover (shown first) and more pages, uploaded like the design's own. */
function ThemePictures({ t, onChange, index }: { t: ThemeForm; onChange: (patch: Partial<ThemeForm>) => void; index: number }) {
  const toast = useToast();
  const [progress, setProgress] = useState('');
  const coverIn = useRef<HTMLInputElement>(null), pagesIn = useRef<HTMLInputElement>(null);
  const busy = !!progress;
  const upload = async (files: FileList | null, as: 'cover' | 'pages') => {
    if (!files?.length) return;
    const list = [...files];
    try {
      let cover = t.cover, pages = t.pages;
      for (let i = 0; i < list.length; i++) {
        const up = await uploadPicture(list[i], (p) => setProgress(`Uploading picture ${i + 1} of ${list.length}… ${p}%`));
        const pic = { image: up.image, thumb: up.thumb };
        if (as === 'cover' && i === 0) cover = pic; else pages = [...pages, pic];
      }
      onChange({ cover, pages });
      toast('Picture uploaded. Remember to save.');
    } catch (e) { toast((e as Error).message, 'bad'); }
    setProgress('');
  };
  const movePage = (i: number, dir: -1 | 1) => { const p = [...t.pages]; const j = i + dir; if (j < 0 || j >= p.length) return; [p[i], p[j]] = [p[j], p[i]]; onChange({ pages: p }); };
  const accept = 'image/jpeg,image/png,image/webp,image/heic,image/heif';
  return (
    <div>
      <input ref={coverIn} type="file" accept={accept} className="sr-only" onChange={(e) => { upload(e.target.files, 'cover'); e.target.value = ''; }} data-testid={`option-cover-input-${index}`} />
      <input ref={pagesIn} type="file" multiple accept={accept} className="sr-only" onChange={(e) => { upload(e.target.files, 'pages'); e.target.value = ''; }} data-testid={`option-pages-input-${index}`} />
      {progress && <p role="status" className="mb-2 rounded-xl bg-[#f7ebd2] px-3 py-2 text-[0.86rem] text-[#765512]">{progress}</p>}
      <p className="sm-label">Pictures in this colour</p>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        <li>
          {t.cover ? (
            <div className="rounded-xl border border-line bg-white p-1.5">
              <a href={mediaUrl(t.cover.image)} target="_blank" rel="noopener"><img src={mediaUrl(t.cover.thumb || t.cover.image)} alt={`${t.name || 'Colour option'} cover`} className="aspect-[4/5] w-full rounded-lg bg-ivory object-cover" /></a>
              <div className="mt-1 flex flex-wrap justify-center gap-1 text-[0.72rem]">
                <button type="button" disabled={busy} onClick={() => coverIn.current?.click()} className="rounded px-1.5 py-1 hover:bg-ivory">Replace</button>
                <button type="button" onClick={() => { if (window.confirm('Remove the pictures of this colour? Customers will see the original pictures with these swatches.')) onChange({ cover: null, pages: [] }); }} className="rounded px-1.5 py-1 text-[#8a3a1e] hover:bg-[#fbf1ec]" aria-label="Remove pictures of this colour">✕</button>
              </div>
            </div>
          ) : (
            <button type="button" disabled={busy} onClick={() => coverIn.current?.click()} className="grid aspect-[4/5] w-full place-items-center rounded-xl border-2 border-dashed border-line bg-white p-2 text-center text-[0.8rem] text-ink-soft hover:border-taupe">+ Upload main picture</button>
          )}
        </li>
        {t.cover && t.pages.map((p, i) => (
          <li key={p.image + i} className="rounded-xl border border-line bg-white p-1.5">
            <a href={mediaUrl(p.image)} target="_blank" rel="noopener"><img src={mediaUrl(p.thumb || p.image)} alt={`${t.name || 'Colour option'} page ${i + 2}`} className="aspect-[4/5] w-full rounded-lg bg-ivory object-cover" /></a>
            <div className="mt-1 flex flex-wrap justify-center gap-1 text-[0.72rem]">
              <button type="button" onClick={() => movePage(i, -1)} disabled={i === 0} className="rounded px-1.5 py-1 hover:bg-ivory disabled:opacity-30" aria-label="Move left">←</button>
              <button type="button" onClick={() => movePage(i, 1)} disabled={i === t.pages.length - 1} className="rounded px-1.5 py-1 hover:bg-ivory disabled:opacity-30" aria-label="Move right">→</button>
              <button type="button" onClick={() => onChange({ pages: t.pages.filter((_, j) => j !== i) })} className="rounded px-1.5 py-1 text-[#8a3a1e] hover:bg-[#fbf1ec]" aria-label="Remove page">✕</button>
            </div>
          </li>
        ))}
        {t.cover && <li><button type="button" disabled={busy} onClick={() => pagesIn.current?.click()} className="grid aspect-[4/5] w-full place-items-center rounded-xl border-2 border-dashed border-line bg-white text-[0.8rem] text-ink-soft hover:border-taupe">+ Add pages</button></li>}
      </ul>
      {!t.cover && <p className="mt-1.5 text-[0.78rem] text-ink-soft">Without a picture, customers see the original pictures with these swatches.</p>}
    </div>
  );
}

/* ---------------- pictures & video ---------------- */

function Media({ f, set }: { f: Form; set: <K extends keyof Form>(k: K, v: Form[K]) => void }) {
  const toast = useToast();
  const [progress, setProgress] = useState<string>('');
  const coverIn = useRef<HTMLInputElement>(null), pagesIn = useRef<HTMLInputElement>(null), videoIn = useRef<HTMLInputElement>(null);
  const busy = !!progress;

  const pictures = async (files: FileList | null, as: 'cover' | 'pages') => {
    if (!files?.length) return;
    const list = [...files];
    try {
      let pages = f.pages, cover = f.cover;
      for (let i = 0; i < list.length; i++) {
        const up = await uploadPicture(list[i], (p) => setProgress(`Uploading picture ${i + 1} of ${list.length}… ${p}%`));
        const pic = { image: up.image, thumb: up.thumb };
        if (as === 'cover' && i === 0) cover = pic; else pages = [...pages, pic];
      }
      if (cover !== f.cover) set('cover', cover);
      if (pages !== f.pages) set('pages', pages);
      toast(list.length > 1 ? `${list.length} pictures uploaded. Remember to save.` : 'Picture uploaded. Remember to save.');
    } catch (e) { toast((e as Error).message, 'bad'); }
    setProgress('');
  };
  const video = async (file?: File) => {
    if (!file) return;
    try {
      const up = await uploadVideo(file, (p) => setProgress(`Uploading video… ${p}%`));
      set('video', { src: up.src, aspect: up.aspect });
      toast('Video uploaded. Remember to save.');
    } catch (e) { toast((e as Error).message, 'bad'); }
    setProgress('');
  };
  const movePage = (i: number, dir: -1 | 1) => { const p = [...f.pages]; const j = i + dir; if (j < 0 || j >= p.length) return; [p[i], p[j]] = [p[j], p[i]]; set('pages', p); };
  const makeCover = (i: number) => {
    const p = [...f.pages]; const [pic] = p.splice(i, 1);
    if (f.cover) p.splice(i, 0, { image: f.cover.image, thumb: f.cover.thumb });
    set('pages', p); set('cover', { image: pic.image, thumb: pic.thumb });
  };

  return (
    <div>
      <p className="mb-3 text-[0.84rem] text-ink-soft">JPG, PNG, WebP or iPhone photos. Pictures are resized for the web automatically (1080 px wide, same shape, never cropped). Videos: MP4 up to 25 MB.</p>
      <input ref={coverIn} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="sr-only" onChange={(e) => { pictures(e.target.files, 'cover'); e.target.value = ''; }} data-testid="cover-input" />
      <input ref={pagesIn} type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="sr-only" onChange={(e) => { pictures(e.target.files, 'pages'); e.target.value = ''; }} data-testid="pages-input" />
      <input ref={videoIn} type="file" accept="video/mp4" className="sr-only" onChange={(e) => { video(e.target.files?.[0]); e.target.value = ''; }} data-testid="video-input" />
      {progress && <p role="status" className="mb-3 rounded-xl bg-[#f7ebd2] px-3 py-2 text-[0.88rem] text-[#765512]">{progress}</p>}

      <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
        <div>
          <p className="sm-label">Cover picture (thumbnail)</p>
          {f.cover ? (
            <div>
              <a href={mediaUrl(f.cover.image)} target="_blank" rel="noopener"><img src={mediaUrl(f.cover.thumb || f.cover.image)} alt="Cover" className="w-full rounded-xl border border-line bg-ivory object-contain" /></a>
              <button type="button" className="sm-btn sm-btn-line sm-btn-sm mt-2 w-full" disabled={busy} onClick={() => coverIn.current?.click()}>Replace cover</button>
            </div>
          ) : (
            <button type="button" disabled={busy} onClick={() => coverIn.current?.click()} className="grid aspect-[4/5] w-full place-items-center rounded-xl border-2 border-dashed border-line bg-white text-[0.9rem] text-ink-soft hover:border-taupe">+ Upload cover</button>
          )}
        </div>
        <div>
          <p className="sm-label">More pages / previews (in this order)</p>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {f.pages.map((p, i) => (
              <li key={p.image + i} className="rounded-xl border border-line bg-white p-1.5">
                <a href={mediaUrl(p.image)} target="_blank" rel="noopener"><img src={mediaUrl(p.thumb || p.image)} alt={`Page ${i + 2}`} className="aspect-[4/5] w-full rounded-lg bg-ivory object-cover" /></a>
                <div className="mt-1 flex flex-wrap justify-center gap-1 text-[0.72rem]">
                  <button type="button" onClick={() => movePage(i, -1)} disabled={i === 0} className="rounded px-1.5 py-1 hover:bg-ivory disabled:opacity-30" aria-label="Move left">←</button>
                  <button type="button" onClick={() => movePage(i, 1)} disabled={i === f.pages.length - 1} className="rounded px-1.5 py-1 hover:bg-ivory disabled:opacity-30" aria-label="Move right">→</button>
                  <button type="button" onClick={() => makeCover(i)} className="rounded px-1.5 py-1 hover:bg-ivory">Cover</button>
                  <button type="button" onClick={() => { if (window.confirm('Remove this picture from the design?')) set('pages', f.pages.filter((_, j) => j !== i)); }} className="rounded px-1.5 py-1 text-[#8a3a1e] hover:bg-[#fbf1ec]" aria-label="Remove">✕</button>
                </div>
              </li>
            ))}
            <li><button type="button" disabled={busy} onClick={() => pagesIn.current?.click()} className="grid aspect-[4/5] w-full place-items-center rounded-xl border-2 border-dashed border-line bg-white text-[0.82rem] text-ink-soft hover:border-taupe">+ Add pictures</button></li>
          </ul>
        </div>
      </div>

      <div className="mt-5">
        <p className="sm-label">Preview video</p>
        {f.video ? (
          <div className="flex flex-wrap items-start gap-3">
            <video src={mediaUrl(f.video.src)} controls playsInline preload="metadata" className="max-h-72 rounded-xl border border-line bg-ink" style={{ aspectRatio: f.video.aspect.replace('/', ' / ') }} />
            <div className="grid gap-2">
              <button type="button" className="sm-btn sm-btn-line sm-btn-sm" disabled={busy} onClick={() => videoIn.current?.click()}>Replace video</button>
              <button type="button" className="sm-btn sm-btn-danger sm-btn-sm" onClick={() => { if (window.confirm('Remove the video from this design?')) set('video', null); }}>Remove video</button>
            </div>
          </div>
        ) : <button type="button" disabled={busy} className="sm-btn sm-btn-line" onClick={() => videoIn.current?.click()}>+ Upload MP4 video</button>}
      </div>
    </div>
  );
}

/* ================= categories ================= */

const SUGGESTED: [string, string][] = [['Aqiqah', 'AQ'], ['Cukur Jambul', 'CJ'], ['Baby Shower', 'BS'], ['Gender Reveal', 'GR'], ['Graduation', 'G'], ['Anniversary', 'AN'], ['Corporate', 'C']];

function Categories({ data, reload }: { data: AdminCatalogue; reload: () => void }) {
  const send = useSend();
  const [showArchived, setShowArchived] = useState(false);
  const [editing, setEditing] = useState<Collection | 'new' | null>(null);
  const [subsOf, setSubsOf] = useState<string | null>(null);
  const [preset, setPreset] = useState<[string, string] | null>(null);
  const list = data.categories.filter((c) => showArchived || c.status !== 'archived');
  const count = (slug: string) => data.designs.filter((d) => d.collection === slug && d.status === 'published').length;
  const existing = new Set(data.categories.map((c) => c.name.toLowerCase()));

  const move = async (slug: string, dir: -1 | 1) => {
    const all = data.categories.map((c) => c.slug);
    const i = all.indexOf(slug), j = i + dir;
    if (j < 0 || j >= all.length) return;
    [all[i], all[j]] = [all[j], all[i]];
    if (await send('/api/admin/categories/order', { slugs: all }, 'Category order saved.')) reload();
  };
  const setStatus = async (c: Collection, status: string) => {
    if (status !== 'published' && count(c.slug) && !window.confirm(`Hide ${c.name}? Its ${count(c.slug)} published design(s) will not show on the website until you publish it again.`)) return;
    if (await send(`/api/admin/categories/${c.slug}/status`, { status }, `${c.name} is now ${status === 'published' ? 'on the website' : status}.`)) reload();
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button type="button" className="sm-btn sm-btn-primary" onClick={() => { setPreset(null); setEditing('new'); }} data-testid="add-category">+ Add category</button>
        <label className="flex items-center gap-2 text-[0.88rem] text-ink-soft"><input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} className="accent-[var(--color-ink)]" />Show archived</label>
      </div>
      {SUGGESTED.some(([n]) => !existing.has(n.toLowerCase())) && (
        <p className="mb-4 flex flex-wrap items-center gap-1.5 text-[0.84rem] text-ink-soft">Ideas:
          {SUGGESTED.filter(([n]) => !existing.has(n.toLowerCase())).map((s) => <button key={s[0]} type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => { setPreset(s); setEditing('new'); }}>+ {s[0]}</button>)}
        </p>
      )}
      <ul className="grid gap-2.5" data-testid="category-list">
        {list.map((c, i) => {
          const cover = c.coverImage || data.designs.find((d) => d.code === c.cover)?.colourways[0]?.thumb;
          return (
            <li key={c.slug} className="sm-card flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap">
              {cover ? <img src={mediaUrl(cover)} alt="" className="h-16 w-14 shrink-0 rounded-lg bg-ivory object-cover" /> : <span className="grid h-16 w-14 shrink-0 place-items-center rounded-lg bg-ivory font-serif text-xl">{c.code}</span>}
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-1.5"><span className="font-medium">{c.name}</span><Pill>{c.code}01, {c.code}02…</Pill><StatusPill s={c.status ?? 'published'} /></p>
                <p className="mt-0.5 truncate text-[0.82rem] text-ink-soft">{count(c.slug)} design(s) on the website · /collections/{c.slug}</p>
                <p className="mt-0.5 text-[0.82rem] text-ink-soft" data-testid="sub-summary">{c.subs?.length ? `Sub-categories: ${c.subs.map((x) => x.name + (x.status === 'hidden' ? ' (hidden)' : '')).join(' · ')}` : 'No sub-categories yet'}</p>
              </div>
              <div className="flex w-full flex-wrap gap-1.5 sm:w-auto">
                <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => move(c.slug, -1)} disabled={i === 0} aria-label={`Move ${c.name} up`}>↑</button>
                <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => move(c.slug, 1)} disabled={i === list.length - 1} aria-label={`Move ${c.name} down`}>↓</button>
                {c.status === 'published' ? <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => setStatus(c, 'hidden')}>Hide</button>
                  : <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => setStatus(c, 'published')}>Publish</button>}
                {c.status === 'archived' ? <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => setStatus(c, 'hidden')}>Restore</button>
                  : <button type="button" className="sm-btn sm-btn-danger sm-btn-sm" onClick={() => { if (window.confirm(`Archive ${c.name}?`)) setStatus(c, 'archived'); }}>Archive</button>}
                <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => setSubsOf(c.slug)} data-testid={`subs-${c.slug}`}>Sub-categories ({c.subs?.length ?? 0})</button>
                <button type="button" className="sm-btn sm-btn-primary sm-btn-sm" onClick={() => setEditing(c)}>Edit</button>
              </div>
            </li>
          );
        })}
      </ul>
      {subsOf && data.categories.some((c) => c.slug === subsOf) && <SubCategories key={subsOf} data={data} cat={data.categories.find((c) => c.slug === subsOf)!} reload={reload} onClose={() => setSubsOf(null)} />}
      {editing && <CategoryEditor key={editing === 'new' ? 'new' + (preset?.[0] ?? '') : editing.slug} data={data} cat={editing === 'new' ? null : editing} preset={preset} onClose={() => setEditing(null)} onSaved={() => { reload(); setEditing(null); }} />}
    </>
  );
}

function CategoryEditor({ data, cat, preset, onClose, onSaved }: { data: AdminCatalogue; cat: Collection | null; preset: [string, string] | null; onClose: () => void; onSaved: () => void }) {
  const send = useSend();
  const toast = useToast();
  const [f, setF] = useState({
    name: cat?.name ?? preset?.[0] ?? '', code: cat?.code ?? preset?.[1] ?? '', short: cat?.short ?? '', intro: cat?.intro ?? '',
    covers: cat?.covers.join(', ') ?? '', cover: cat?.cover ?? '', coverImage: cat?.coverImage ?? '', status: cat?.status ?? 'hidden',
  });
  const [busy, setBusy] = useState(false);
  const inp = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const designs = useMemo(() => data.designs.filter((d) => d.collection === cat?.slug && d.status !== 'archived'), [data, cat]);
  const nameTaken = data.categories.some((c) => c.slug !== cat?.slug && c.name.toLowerCase() === f.name.trim().toLowerCase());
  const codeTaken = data.categories.some((c) => c.slug !== cat?.slug && c.code === f.code.trim().toUpperCase());
  const save = async () => {
    setBusy(true);
    const r = await send(cat ? `/api/admin/categories/${cat.slug}` : '/api/admin/categories', { category: { ...f, code: f.code.trim().toUpperCase(), covers: f.covers.split(',').map((s) => s.trim()).filter(Boolean) } }, cat ? 'Category saved ✓' : 'Category added ✓');
    setBusy(false);
    if (r) onSaved();
  };
  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try { const up = await uploadPicture(file); set('coverImage', up.thumb); toast('Cover uploaded. Remember to save.'); } catch (e) { toast((e as Error).message, 'bad'); }
    setBusy(false);
  };
  return (
    <Sheet open onClose={onClose} title={cat ? `Edit ${cat.name}` : 'Add category'} footer={<div className="flex justify-end"><button type="button" className="sm-btn sm-btn-primary" disabled={busy || nameTaken || codeTaken} onClick={save} data-testid="save-category">{busy ? 'Saving…' : 'Save category'}</button></div>}>
      <div className="grid gap-4">
        <Input label="Category name" value={f.name} onChange={(v) => set('name', v)} required error={nameTaken ? 'There is already a category with this name.' : undefined} placeholder="e.g. Aqiqah" />
        <Input label="Code letters" value={f.code} onChange={(v) => set('code', v.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3))} required error={codeTaken ? 'Another category uses these letters.' : undefined} help={`Design codes in this category start with these letters, e.g. ${f.code || 'AQ'}01.`} />
        <Input label="Short description" value={f.short} onChange={(v) => set('short', v)} placeholder="e.g. Aqiqah & cukur jambul" />
        <TextArea label="Description (top of the category page)" value={f.intro} onChange={(v) => set('intro', v)} rows={3} />
        <Input label="Covers (separate with commas)" value={f.covers} onChange={(v) => set('covers', v)} placeholder="Floral, Cute, Islamic" />
        <div>
          <p className="sm-label">Cover image</p>
          <div className="flex items-center gap-3">
            {f.coverImage ? <img src={mediaUrl(f.coverImage)} alt="" className="h-24 w-20 rounded-lg border border-line object-cover" /> : <span className="grid h-24 w-20 place-items-center rounded-lg bg-ivory text-[0.75rem] text-ink-soft">None</span>}
            <div className="grid gap-2">
              <input ref={inp} type="file" accept="image/*" className="sr-only" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
              <button type="button" className="sm-btn sm-btn-line sm-btn-sm" disabled={busy} onClick={() => inp.current?.click()}>{f.coverImage ? 'Replace' : 'Upload'} cover</button>
              {f.coverImage && <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => set('coverImage', '')}>Remove (use a design’s picture)</button>}
            </div>
          </div>
          {designs.length > 0 && <Select className="mt-3" label="…or use the picture of a design" value={f.cover} onChange={(v) => set('cover', v)} options={[['', '—'], ...designs.map((d) => [d.code, `${d.code} ${d.name}`] as [string, string])]} />}
        </div>
        {!cat && <Select label="Status" value={f.status} onChange={(v) => set('status', v as 'hidden')} options={[['hidden', 'Hidden (add designs first)'], ['published', 'Published on the website']]} />}
      </div>
    </Sheet>
  );
}

/* ---------------- sub-categories (Wedding → Floral, Fairy Tale…) ---------------- */

interface SubRow { key: string; slug?: string; name: string; intro: string; status: 'published' | 'hidden' }

function SubCategories({ data, cat, reload, onClose }: { data: AdminCatalogue; cat: Collection; reload: () => void; onClose: () => void }) {
  const send = useSend();
  const toast = useToast();
  const saved = cat.subs ?? [];
  const [rows, setRows] = useState<SubRow[]>(() => saved.map((x) => ({ key: x.slug, slug: x.slug, name: x.name, intro: x.intro ?? '', status: x.status ?? 'published' })));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const designs = data.designs.filter((d) => d.collection === cat.slug && d.status !== 'archived');
  const inSub = (slug?: string) => designs.filter((d) => slug && d.sub === slug);
  const edit = (next: SubRow[]) => { setRows(next); setDirty(true); };
  const change = (i: number, k: 'name' | 'intro' | 'status', v: string) => edit(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const move = (i: number, dir: -1 | 1) => { const j = i + dir; if (j < 0 || j >= rows.length) return; const n = [...rows]; [n[i], n[j]] = [n[j], n[i]]; edit(n); };
  const remove = (i: number) => {
    const r = rows[i], n = inSub(r.slug).length;
    if (window.confirm(`Delete “${r.name || 'this sub-category'}”?${n ? ` Its ${n} design(s) stay on the website, under “More designs”.` : ''}`)) edit(rows.filter((_, j) => j !== i));
  };
  const names = rows.map((r) => r.name.trim().toLowerCase());
  const problem = rows.some((r) => r.name.trim().length < 2) ? 'Each sub-category needs a name.' : names.some((n, i) => names.indexOf(n) !== i) ? 'Two sub-categories have the same name.' : '';

  const save = async () => {
    if (problem) { toast(problem, 'bad'); return; }
    setBusy(true);
    const r = await send<{ subs: SubCategory[] }>(`/api/admin/categories/${cat.slug}/subs`, { subs: rows.map(({ slug, name, intro, status }) => ({ slug, name: name.trim(), intro: intro.trim(), status })) }, 'Sub-categories saved ✓');
    setBusy(false);
    if (r) { setRows(r.subs.map((x) => ({ key: x.slug, slug: x.slug, name: x.name, intro: x.intro ?? '', status: x.status ?? 'published' }))); setDirty(false); reload(); }
  };
  const close = () => { if (!dirty || window.confirm('Close without saving your sub-category changes?')) onClose(); };
  const moveDesign = async (code: string, sub: string) => {
    if (await send(`/api/admin/designs/${code}/sub`, { sub }, sub ? `${code} moved to ${saved.find((x) => x.slug === sub)?.name}.` : `${code} moved to More designs.`)) reload();
  };

  return (
    <Sheet open onClose={close} wide title={`${cat.name} · Sub-categories`}
      footer={<div className="flex flex-wrap items-center justify-end gap-2">{dirty && <span className="text-[0.82rem] text-ink-soft">Not saved yet</span>}<button type="button" className="sm-btn sm-btn-primary" disabled={busy || !dirty} onClick={save} data-testid="save-subs">{busy ? 'Saving…' : 'Save sub-categories'}</button></div>}>
      <p className="mb-4 rounded-xl bg-ivory p-3 text-[0.86rem] text-ink-soft">
        Sub-categories group the designs on the {cat.name} page, e.g. {cat.name} → Floral, Fairy Tale. Each one also gets its own page.
        Designs without a sub-category are shown under <b>More designs</b>.
      </p>
      <ul className="grid gap-2.5" data-testid="sub-list">
        {rows.map((r, i) => {
          const n = inSub(r.slug).length;
          return (
            <li key={r.key} className="sm-card grid gap-3 p-3" data-sub={r.slug ?? 'new'}>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1.6fr]">
                <Input label="Name" value={r.name} onChange={(v) => change(i, 'name', v)} placeholder="e.g. Fairy Tale" required />
                <Input label="Short description (optional)" value={r.intro} onChange={(v) => change(i, 'intro', v)} placeholder="e.g. Storybook castles, tiaras and enchanted gardens." />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[0.82rem] text-ink-soft">{r.slug ? `${n} design(s) · /collections/${cat.slug}/${r.slug}` : 'New — save to use it'}</span>
                {r.status === 'hidden' && <Pill>Hidden</Pill>}
                <span className="flex-1" />
                <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${r.name} up`}>↑</button>
                <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Move ${r.name} down`}>↓</button>
                <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => change(i, 'status', r.status === 'hidden' ? 'published' : 'hidden')}>{r.status === 'hidden' ? 'Show' : 'Hide'}</button>
                <button type="button" className="sm-btn sm-btn-danger sm-btn-sm" onClick={() => remove(i)}>Delete</button>
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length < 40 && <button type="button" className="sm-btn sm-btn-line mt-3 w-full sm:w-auto" onClick={() => edit([...rows, { key: 'new' + Date.now(), name: '', intro: '', status: 'published' }])} data-testid="add-sub">+ Add sub-category</button>}
      {problem && dirty && <p className="mt-2 text-[0.84rem] text-[#8a3a1e]">{problem}</p>}

      <h3 className="mb-1 mt-7 font-serif text-[1.25rem]">Which designs go where</h3>
      <p className="mb-3 text-[0.84rem] text-ink-soft">Changes here save straight away.{dirty ? ' Save the sub-categories above first to use new ones.' : ''}</p>
      {!designs.length ? <Empty>No designs in {cat.name} yet.</Empty> : (
        <ul className="grid gap-2" data-testid="sub-designs">
          {designs.map((d) => (
            <li key={d.code} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-white p-2.5" data-code={d.code}>
              <img src={mediaUrl(d.colourways[0]?.thumb || d.colourways[0]?.image)} alt="" className="h-14 w-11 shrink-0 rounded-md bg-ivory object-cover" loading="lazy" />
              <span className="min-w-0 flex-1"><span className="font-medium">{d.code}</span> <span className="text-[0.9rem]">{d.name}</span>{d.status !== 'published' && <> <StatusPill s={d.status ?? 'draft'} /></>}</span>
              <SubSelect data={data} collection={cat.slug} value={d.sub ?? ''} onChange={(v) => moveDesign(d.code, v)} label={<span className="sr-only">Sub-category for {d.code}</span>} compact />
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

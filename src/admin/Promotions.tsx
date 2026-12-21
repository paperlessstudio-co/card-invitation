// Promotions & Discounts: the one-tap Bundle Special switch (id combo-special), and every other promotion with dates and rules.
// Original prices are never changed here: a promotion only works out a lower price on top of them.
import { useRef, useState } from 'react';
import type { Design } from '../data/catalogue';
import { cx } from '../lib/util';
import { Card, Check, Empty, Input, Loading, PageHead, Pill, Select, Sheet, StatusPill, Tabs, TextArea, Toggle, fromMyt, rm, toMyt, useApi, useSend, useToast, when } from './kit';
import { mediaUrl, uploadPicture } from './media';
import { adminDeal, describeDiscount } from './prices';
import type { AdminCatalogue, AdminPromotion, PromoState } from './types';

const COMBO = 'combo-special';

export default function Promotions() {
  const { data, error, reload } = useApi<AdminCatalogue>('/api/admin/catalogue');
  const [tab, setTab] = useState<PromoState>('active');
  const [editing, setEditing] = useState<AdminPromotion | 'new' | null>(null);
  if (!data) return <><PageHead title="Promotions & Discounts" /><Loading error={error} /></>;
  const combo = data.promotions.find((p) => p.id === COMBO);
  const by = (s: PromoState) => data.promotions.filter((p) => p.state === s);
  return (
    <>
      <PageHead title="Promotions & Discounts" sub="Original prices are never changed. A promotion shows the normal price crossed out next to the promo price, and orders save the price agreed at the time."
        actions={<button type="button" className="sm-btn sm-btn-primary" onClick={() => setEditing('new')} data-testid="new-promo">+ New promotion</button>} />
      {combo && <ComboCard data={data} p={combo} reload={reload} onEdit={() => setEditing(combo)} />}

      <div className="mb-4 mt-8"><Tabs value={tab} onChange={setTab} items={(['active', 'scheduled', 'inactive', 'expired', 'archived'] as PromoState[]).map((s) => [s, `${{ active: 'Active', scheduled: 'Scheduled', inactive: 'Off', expired: 'Expired', archived: 'Archived' }[s]} (${by(s).length})`])} /></div>
      {by(tab).length ? <div className="grid gap-3">{by(tab).map((p) => <PromoRow key={p.id} p={p} data={data} reload={reload} onEdit={() => setEditing(p)} />)}</div>
        : <Empty>{tab === 'active' ? 'No promotion is running right now. Normal prices are shown on the website.' : 'Nothing here.'}</Empty>}
      <p className="mt-4 text-[0.8rem] text-ink-soft">Times are Malaysia time. A promotion with an end date stops at that exact time by itself and switches off. Promotions don’t combine unless you tick “Can combine” on both.</p>
      {editing && <PromoEditor key={editing === 'new' ? 'new' : editing.id} data={data} p={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { reload(); setEditing(null); }} />}
    </>
  );
}

/** What a promotion does to the catalogue: groups of designs going from one normal price to one promo price. */
function effect(data: AdminCatalogue, p: AdminPromotion | (Omit<AdminPromotion, 'state'> & { state?: PromoState })) {
  const live = data.designs.filter((d) => d.status === 'published');
  const rows = new Map<string, { pkg: string; from: number; to: number; codes: string[] }>();
  for (const d of live) for (const pk of data.pricing.packages) {
    const x = adminDeal(d as Design, pk.id, data.pricing, [], [p as AdminPromotion]);
    if (!x || x.price >= x.regular) continue;
    const k = `${pk.id}|${x.regular}|${x.price}`;
    const r = rows.get(k) ?? { pkg: pk.short, from: x.regular, to: x.price, codes: [] };
    r.codes.push(d.code); rows.set(k, r);
  }
  return [...rows.values()];
}

function ComboCard({ data, p, reload, onEdit }: { data: AdminCatalogue; p: AdminPromotion; reload: () => void; onEdit: () => void }) {
  const send = useSend();
  const [value, setValue] = useState(String(p.value));
  const [busy, setBusy] = useState(false);
  const on = p.enabled && !p.archived;
  const rows = effect(data, p);
  const toggle = async (v: boolean) => {
    setBusy(true);
    if (await send(`/api/admin/promotions/${p.id}/state`, { action: v ? 'on' : 'off' }, v ? `${p.name} is ON. The website shows the promo price now.` : `${p.name} is OFF. Normal prices are back on the website.`)) reload();
    setBusy(false);
  };
  const savePrice = async () => {
    setBusy(true);
    const { state: _s, enabled: _e, archived: _a, createdAt: _c, updatedAt: _u, ...rest } = p;
    if (await send(`/api/admin/promotions/${p.id}`, { promotion: { ...rest, value: Number(value) } }, `Promo price saved: RM${value}.`)) reload();
    setBusy(false);
  };
  return (
    <Card className={cx('border-2', on ? 'border-[#cfdcc4]' : 'border-line')}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[0.74rem] uppercase tracking-[0.16em] text-ink-soft">Quick promotion</p>
          <h2 className="mt-1 font-serif text-[1.7rem] leading-tight">{p.name}</h2>
          <p className="mt-1 text-[0.92rem] text-ink-soft">{p.description || 'Digital Invitation Bundle (Animated Video Invitation + Digital E-Card) for one fixed price.'}</p>
        </div>
        <div className="w-full sm:w-64" data-testid="combo-toggle"><Toggle big on={on} disabled={busy || p.archived} onChange={toggle} label={on ? (p.state === 'scheduled' ? 'ON · starts later' : p.state === 'expired' ? 'Ended' : 'ON · on the website') : 'OFF'} sub={p.endAt ? `Ends ${when(p.endAt)}` : 'No end date'} /></div>
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <Input label="Bundle promo price" prefix="RM" inputMode="decimal" value={value} onChange={setValue} className="w-40" />
        <button type="button" className="sm-btn sm-btn-line" disabled={busy || value === String(p.value) || !(Number(value) > 0)} onClick={savePrice}>Save price</button>
        <button type="button" className="sm-btn sm-btn-soft" onClick={onEdit}>More settings (dates, banner…)</button>
      </div>
      <div className="mt-4 rounded-xl bg-[#fbf8f4] p-3 text-[0.88rem]">
        <p className="font-medium">{on ? 'Customers see now:' : 'When switched ON, customers will see:'}</p>
        {rows.length ? <ul className="mt-1 grid gap-0.5">{rows.map((r) => <li key={r.pkg + r.from}>{r.pkg}: <s className="text-ink-soft">{rm(r.from)}</s> → <b>{rm(r.to)}</b> <span className="text-ink-soft">· {r.codes.length} design{r.codes.length === 1 ? '' : 's'} ({r.codes.join(', ')})</span></li>)}</ul>
          : <p className="mt-1 text-ink-soft">No published design would get a lower price.</p>}
        <p className="mt-2 text-[0.78rem] text-ink-soft">Normal prices stay saved and come back the moment you switch it off. Orders already placed keep their price.</p>
      </div>
    </Card>
  );
}

function PromoRow({ p, data, reload, onEdit }: { p: AdminPromotion; data: AdminCatalogue; reload: () => void; onEdit: () => void }) {
  const send = useSend();
  const act = async (action: string, msg: string) => { if (await send(`/api/admin/promotions/${p.id}/state`, { action }, msg)) reload(); };
  const scope = p.scope === 'all' ? 'All designs' : p.scope === 'categories' ? p.categories.map((s) => data.categories.find((c) => c.slug === s)?.name ?? s).join(', ') : p.designs.join(', ');
  const pk = p.packages.length ? p.packages.map((id) => data.pricing.packages.find((x) => x.id === id)?.short ?? id).join(', ') : 'every package';
  const n = new Set(effect(data, p).flatMap((r) => r.codes)).size;
  return (
    <div className="sm-card p-4" data-promo={p.id}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5"><span className="font-medium">{p.name}</span><StatusPill s={p.state} /><Pill tone="dark">{p.badge}</Pill>{p.stackable && <Pill>Can combine</Pill>}</p>
          <p className="mt-1 text-[0.86rem] text-ink-soft">{describeDiscount(p)} · {pk} · {scope} · {n} published design{n === 1 ? '' : 's'}</p>
          <p className="mt-0.5 text-[0.8rem] text-ink-soft">{p.startAt ? `From ${when(p.startAt)}` : 'Starts when switched on'}{p.endAt ? ` · until ${when(p.endAt)}` : ' · no end date'}</p>
        </div>
        {!p.archived && p.state !== 'expired' && <div className="w-40"><Toggle on={p.enabled} onChange={(v) => act(v ? 'on' : 'off', v ? `${p.name} is ON.` : `${p.name} is OFF. Normal prices are back.`)} label={p.enabled ? 'ON' : 'OFF'} /></div>}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={onEdit}>Edit</button>
        <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => act('duplicate', 'Copy made (OFF). Edit it to set the new dates.')}>Duplicate</button>
        {p.archived ? <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => act('restore', 'Restored (OFF).')}>Restore</button>
          : <button type="button" className="sm-btn sm-btn-danger sm-btn-sm" onClick={() => { if (window.confirm(`Archive “${p.name}”? It switches off and is filed away.`)) act('archive', 'Archived.'); }}>Archive</button>}
      </div>
    </div>
  );
}

function PromoEditor({ data, p, onClose, onSaved }: { data: AdminCatalogue; p: AdminPromotion | null; onClose: () => void; onSaved: () => void }) {
  const send = useSend();
  const toast = useToast();
  const [f, setF] = useState({
    name: p?.name ?? '', description: p?.description ?? '', badge: p?.badge ?? '', banner: p?.banner ?? '', type: p?.type ?? 'price', value: p ? String(p.value) : '',
    scope: p?.scope ?? 'all', categories: p?.categories ?? [], designs: p?.designs ?? [], packages: p?.packages ?? [], stackable: !!p?.stackable,
    startAt: toMyt(p?.startAt), endAt: toMyt(p?.endAt), showExpiry: p?.showExpiry !== false, image: p?.image ?? '', enabled: p ? p.enabled : false,
  });
  const [busy, setBusy] = useState(false);
  const img = useRef<HTMLInputElement>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const toggleIn = (k: 'categories' | 'designs' | 'packages', id: string) => set(k, f[k].includes(id) ? f[k].filter((x) => x !== id) : [...f[k], id]);
  const promo = { ...f, id: p?.id ?? 'new', value: Number(f.value) || 0, startAt: fromMyt(f.startAt), endAt: fromMyt(f.endAt), badge: f.badge || f.name } as unknown as AdminPromotion;
  const rows = Number(f.value) > 0 ? effect(data, promo) : [];
  const save = async () => {
    setBusy(true);
    const r = await send(p ? `/api/admin/promotions/${p.id}` : '/api/admin/promotions', {
      promotion: { ...f, value: f.value, startAt: fromMyt(f.startAt), endAt: fromMyt(f.endAt), image: f.image || undefined }, enabled: f.enabled,
    }, p ? 'Promotion saved ✓' : 'Promotion created ✓');
    setBusy(false);
    if (r) onSaved();
  };
  const upload = async (file?: File) => {
    if (!file) return;
    try { const up = await uploadPicture(file); set('image', up.image); } catch (e) { toast((e as Error).message, 'bad'); }
  };
  const live = data.designs.filter((d) => d.status !== 'archived');
  return (
    <Sheet open onClose={onClose} wide title={p ? `Edit ${p.name}` : 'New promotion'}
      footer={<div className="flex flex-wrap items-center justify-between gap-3"><div className="w-56"><Toggle on={f.enabled} onChange={(v) => set('enabled', v)} label={f.enabled ? 'Switch ON when saved' : 'Keep OFF for now'} /></div><button type="button" className="sm-btn sm-btn-primary" disabled={busy} onClick={save} data-testid="save-promo">{busy ? 'Saving…' : 'Save promotion'}</button></div>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Promotion name" value={f.name} onChange={(v) => set('name', v)} required placeholder="e.g. Raya Special" />
        <Input label="Badge (short, on cards)" value={f.badge} onChange={(v) => set('badge', v)} placeholder="e.g. Raya Promo" />
        <TextArea label="Description (shown in design details)" value={f.description} onChange={(v) => set('description', v)} rows={2} className="sm:col-span-2" />
        <Input label="Banner line at the top of the website (optional)" value={f.banner} onChange={(v) => set('banner', v)} className="sm:col-span-2" placeholder="e.g. Raya promo: every Digital Invitation Bundle RM10 this week ✿" />
      </div>
      <h3 className="mb-2 mt-6 font-serif text-[1.2rem]">Discount</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Type" value={f.type} onChange={(v) => set('type', v as 'price')} options={[['price', 'Fixed promo price (RM)'], ['percent', 'Percentage off (%)'], ['amount', 'Amount off (RM)']]} />
        <Input label={f.type === 'percent' ? 'Percent off' : f.type === 'amount' ? 'RM off' : 'Promo price (RM)'} prefix={f.type === 'percent' ? '%' : 'RM'} inputMode="decimal" value={f.value} onChange={(v) => set('value', v)} required />
      </div>
      <p className="sm-label mt-4">Packages (none ticked = every package)</p>
      <div className="flex flex-wrap gap-x-5">{data.pricing.packages.map((pk) => <Check key={pk.id} checked={f.packages.includes(pk.id)} onChange={() => toggleIn('packages', pk.id)} label={pk.label} />)}</div>
      <div className="mt-3"><Select label="Applies to" value={f.scope} onChange={(v) => set('scope', v as 'all')} options={[['all', 'All designs'], ['categories', 'Chosen categories'], ['designs', 'Chosen designs']]} /></div>
      {f.scope === 'categories' && <div className="mt-2 flex flex-wrap gap-x-5">{data.categories.filter((c) => c.status !== 'archived').map((c) => <Check key={c.slug} checked={f.categories.includes(c.slug)} onChange={() => toggleIn('categories', c.slug)} label={c.name} />)}</div>}
      {f.scope === 'designs' && <div className="mt-2 grid max-h-64 gap-x-5 overflow-y-auto rounded-xl border border-line p-2 sm:grid-cols-2">{live.map((d) => <Check key={d.code} checked={f.designs.includes(d.code)} onChange={() => toggleIn('designs', d.code)} label={`${d.code} ${d.name}`} />)}</div>}
      <div className="mt-3"><Check checked={f.stackable} onChange={(v) => set('stackable', v)} label="Can combine with another promotion" sub="Leave unticked: then only the best single promotion applies." /></div>

      <h3 className="mb-2 mt-6 font-serif text-[1.2rem]">Dates (Malaysia time, optional)</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Starts" type="datetime-local" value={f.startAt} onChange={(v) => set('startAt', v)} help="Empty = as soon as it is switched on." />
        <Input label="Ends" type="datetime-local" value={f.endAt} onChange={(v) => set('endAt', v)} help="Empty = until you switch it off." />
      </div>
      <Check checked={f.showExpiry} onChange={(v) => set('showExpiry', v)} label="Show the end date to customers" />

      <h3 className="mb-2 mt-6 font-serif text-[1.2rem]">Promotion picture (optional)</h3>
      <div className="flex items-center gap-3">
        {f.image && <img src={mediaUrl(f.image)} alt="" className="h-24 rounded-lg border border-line" />}
        <input ref={img} type="file" accept="image/*" className="sr-only" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
        <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => img.current?.click()}>{f.image ? 'Replace' : 'Upload'} picture</button>
        {f.image && <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => set('image', '')}>Remove</button>}
      </div>

      <div className="mt-6 rounded-xl bg-[#fbf8f4] p-3 text-[0.88rem]">
        <p className="font-medium">Price preview (published designs)</p>
        {rows.length ? <ul className="mt-1 grid gap-0.5">{rows.map((r) => <li key={r.pkg + r.from + r.to}>{r.pkg}: <s className="text-ink-soft">{rm(r.from)}</s> → <b>{rm(r.to)}</b> <span className="text-ink-soft">· {r.codes.join(', ')}</span></li>)}</ul>
          : <p className="mt-1 text-ink-soft">No published design gets a lower price with these settings yet.</p>}
      </div>
    </Sheet>
  );
}

// Custom Orders: every custom design order, kept apart from standard catalogue orders (owner, 2026-12-19). Custom
// orders are made by hand by the studio and never go to AI generation. Two parts: requests that still need a
// quotation or payment, and custom orders in production (by workflow stage). The studio can also record a custom
// order itself for a customer who arranged it by direct message.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CUSTOM_STAGES, EVENT_TYPES, REQUEST_STATUSES, isCoupleEvent } from '../order/shared';
import { cx } from '../lib/util';
import { Empty, Input, Loading, PageHead, Pill, Select, Sheet, StatusPill, Tabs, TextArea, day, rm, useApi, useSend, when } from './kit';
import type { OrderDetail, OrderRow } from './types';

const PRODUCTION = (o: OrderRow) => o.progress !== 'Cancelled' && (o.request_status === 'Converted to Order' || o.payment_status === 'Payment Confirmed');

export default function Requests() {
  const [, setParams] = useSearchParams();
  const { data, error, reload } = useApi<{ orders: OrderRow[] }>('/api/admin/orders');
  const [tab, setTab] = useState<'production' | 'requests'>('production');
  const [stage, setStage] = useState<string>('open');
  const [adding, setAdding] = useState(false);
  const head = <PageHead title="Custom Orders" sub={<>Made by you, by hand. <b className="font-medium">AI generation never runs for custom orders.</b> Requests need a quotation first; once the payment is approved they move to production.</>}
    actions={<button type="button" className="sm-btn sm-btn-primary" onClick={() => setAdding(true)}>+ Record custom order</button>} />;
  const sheet = adding && <RecordCustom onClose={() => setAdding(false)} onSaved={(ref) => { setAdding(false); reload(); setParams({ view: 'orders', order: ref }); }} />;
  if (!data) return <>{head}<Loading error={error} />{sheet}</>;
  const all = data.orders.filter((o) => o.type === 'custom');
  const open = (ref: string) => setParams({ view: 'orders', order: ref });

  const inProd = all.filter(PRODUCTION);
  const reqs = all.filter((o) => !PRODUCTION(o));
  const stageOf = (o: OrderRow) => o.request_status ?? 'New Request';
  const shown = reqs.filter((o) => stage === 'all' || (stage === 'open' ? !['Converted to Order', 'Rejected'].includes(stageOf(o)) && o.progress !== 'Cancelled' : stageOf(o) === stage));
  const chips: [string, string][] = [['open', 'Open'], ...REQUEST_STATUSES.filter((s) => s !== 'Converted to Order').map((s) => [s, s] as [string, string]), ['all', 'All']];

  const row = (o: OrderRow, right: React.ReactNode) => (
    <li key={o.ref}><button type="button" onClick={() => open(o.ref)} className="sm-card grid w-full gap-1 p-3.5 text-left hover:border-taupe sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <span className="min-w-0"><Pill tone="dark" className="mr-1.5">CUSTOM</Pill><span className="font-medium">{o.ref}</span> · {o.name}{o.is_new && <span className="ml-1.5 sm-pill sm-tone-warn">New</span>}{o.source === 'studio' && <span className="ml-1.5 text-[0.78rem] text-ink-soft">recorded by you</span>}
        <span className="block truncate text-[0.84rem] text-ink-soft">{o.package}{o.addons.length ? ` + ${o.addons.join(', ')}` : ''}{o.event_type ? ` · ${o.event_type}` : ''}{o.event_date ? ` ${day(o.event_date)}` : ''} · {when(o.submitted_at)}</span></span>
      <span className="flex flex-wrap items-center gap-1.5 sm:justify-end">{right}</span>
    </button></li>
  );

  return (
    <>
      {head}
      <div className="mb-4"><Tabs value={tab} onChange={setTab} items={[['production', `In production (${inProd.filter((o) => o.stage !== 'Delivered / Completed').length})`], ['requests', `Requests & quotations (${reqs.filter((o) => o.progress !== 'Cancelled' && stageOf(o) !== 'Rejected').length})`]]} /></div>
      {tab === 'production' ? (
        inProd.length ? (
          <div className="grid gap-5" data-testid="custom-production">
            {CUSTOM_STAGES.map((s) => {
              const list = inProd.filter((o) => o.stage === s);
              if (!list.length) return null;
              return (
                <section key={s}>
                  <h2 className="mb-2 font-serif text-[1.25rem]">{s} <span className="text-ink-soft">({list.length})</span></h2>
                  <ul className="grid gap-2">{list.map((o) => row(o, <><span className="font-serif text-[1.15rem]">{rm(o.quote_amount ?? o.total)}</span><StatusPill s={o.payment_status} /></>))}</ul>
                </section>
              );
            })}
          </div>
        ) : <Empty>No custom orders in production. A custom order moves here once you approve its payment.</Empty>
      ) : (
        <>
          <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Request stage">
            {chips.map(([id, label]) => {
              const n = id === 'all' || id === 'open' ? null : reqs.filter((o) => stageOf(o) === id).length;
              return <button key={id} type="button" aria-pressed={stage === id} onClick={() => setStage(id)} className={cx('sm-btn sm-btn-sm shrink-0', stage === id ? 'sm-btn-primary' : 'sm-btn-line')}>{label}{n ? ` (${n})` : ''}</button>;
            })}
          </div>
          {shown.length ? <ul className="grid gap-2" data-testid="request-list">{shown.map((o) => row(o, <><span className="font-serif text-[1.2rem]">{o.quote_amount != null ? rm(o.quote_amount) : `from ${rm(o.estimate ?? 0)}`}</span><StatusPill s={stageOf(o)} /><StatusPill s={o.payment_status} /></>))}</ul>
            : <Empty>No custom requests here.</Empty>}
        </>
      )}
      {sheet}
    </>
  );
}

/** Record a custom order arranged by direct message. Only the name and phone are needed; the rest can come later. */
function RecordCustom({ onClose, onSaved }: { onClose: () => void; onSaved: (ref: string) => void }) {
  const send = useSend();
  const [you, setYou] = useState({ name: '', phone: '', threads: '', email: '' });
  const [pkg, setPkg] = useState('video-image');
  const [price, setPrice] = useState('');
  const [desc, setDesc] = useState('');
  const [needBy, setNeedBy] = useState('');
  const [notes, setNotes] = useState('');
  const [ev, setEv] = useState<Record<string, string>>({ type: '', bride: '', groom: '', main: '', bp: '', gp: '', date: '', time: '', venue: '', wording: '', colours: '', music: '' });
  const [busy, setBusy] = useState(false);
  const couple = isCoupleEvent(ev.type);
  const f = (k: string, label: string, area = false) => area
    ? <TextArea key={k} label={label} value={ev[k]} onChange={(v) => setEv({ ...ev, [k]: v })} rows={2} className="sm:col-span-2" />
    : <Input key={k} label={label} value={ev[k]} onChange={(v) => setEv({ ...ev, [k]: v })} />;
  const save = async () => {
    setBusy(true);
    const r = await send<OrderDetail>('/api/admin/orders', { you, pkg, price, custom: { desc, theme: '', palette: '' }, ev, needBy, notes }, 'Custom order recorded.');
    setBusy(false);
    if (r) onSaved(r.order.ref);
  };
  return (
    <Sheet open onClose={onClose} wide title="Record a custom order" footer={<div className="flex justify-end gap-2"><button type="button" className="sm-btn sm-btn-soft" onClick={onClose}>Cancel</button><button type="button" disabled={busy || you.name.trim().length < 2 || !you.phone.trim()} className="sm-btn sm-btn-primary" onClick={save}>{busy ? 'Saving…' : 'Save custom order'}</button></div>}>
      <p className="mb-4 text-[0.84rem] text-ink-soft">For a customer who arranged a custom design with you by direct message. Only the name and phone number are needed now; add the rest later with <b className="font-medium">Edit details</b>. The customer can follow it on Track Order with the order number and their phone number. Nothing is sent to them.</p>
      <h3 className="mb-2 font-serif text-[1.2rem]">Customer</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Name *" value={you.name} onChange={(v) => setYou({ ...you, name: v })} />
        <Input label="Phone *" value={you.phone} onChange={(v) => setYou({ ...you, phone: v })} inputMode="tel" placeholder="012-345 6789" />
        <Input label="Threads" value={you.threads} onChange={(v) => setYou({ ...you, threads: v })} placeholder="@username" />
        <Input label="Email" value={you.email} onChange={(v) => setYou({ ...you, email: v })} inputMode="email" />
      </div>
      <h3 className="mb-2 mt-6 font-serif text-[1.2rem]">Order</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="What they ordered" value={pkg} onChange={setPkg} options={[['image', 'Static Image Invitation'], ['video', 'Video Invitation'], ['video-image', 'Combo Package (Video + Static Image)']]} />
        <Input label="Agreed price (RM)" value={price} onChange={(v) => setPrice(v.replace(/[^\d.]/g, ''))} inputMode="decimal" help="Empty = not agreed yet (set a quotation later)." />
        <Input label="Needed by" type="date" value={needBy} onChange={setNeedBy} />
        <TextArea label="What they want (design idea)" value={desc} onChange={setDesc} rows={3} className="sm:col-span-2" />
      </div>
      <h3 className="mb-2 mt-6 font-serif text-[1.2rem]">Event (if you have it)</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Event type" value={ev.type} onChange={(v) => setEv({ ...ev, type: v })} options={[['', 'Not known yet'], ...EVENT_TYPES.map((x) => x as string)]} />
        <Input label="Event date" type="date" value={ev.date} onChange={(v) => setEv({ ...ev, date: v })} />
        {couple ? [f('bride', 'Bride'), f('groom', 'Groom'), f('bp', 'Bride’s parents'), f('gp', 'Groom’s parents')] : f('main', 'Name(s)')}
        {f('time', 'Time')}{f('venue', 'Venue & address', true)}{f('wording', 'Wording / special requests', true)}{f('colours', 'Colour theme')}{f('music', 'Music')}
      </div>
      <TextArea className="mt-6" label="Private notes" value={notes} onChange={setNotes} rows={2} />
    </Sheet>
  );
}

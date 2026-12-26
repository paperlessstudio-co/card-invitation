// Delivery Management (owner, 2026-12-19): every approved order (standard and custom) from final files to the
// customer's Google Drive link and delivery. Saving uses the order's own Delivery section (same rules: links must be
// https, "Delivered" sets the 7-day save-by date and puts "Delete files from Google Drive" on My Checklist that day).
// Nothing is sent to the customer: they see the links on Track Order once the order is Delivered.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CopyBtn, Empty, Input, Loading, PageHead, Pill, day, useApi, useSend } from './kit';
import type { OrderRow } from './types';

const GROUPS: { id: string; title: string; hint: string; stages: string[] }[] = [
  { id: 'final', title: 'Final files to prepare', hint: 'The customer approved the draft. Upload the final files (no watermark) on the order: Files → + Final.', stages: ['Customer Approved Draft'] },
  { id: 'link', title: 'Add the Google Drive link', hint: 'Final files are ready. Upload them to a Google Drive folder named after the order number, share it as “Anyone with the link → Viewer”, paste the link here.', stages: ['Final Files Generated', 'Final Files Ready'] },
  { id: 'deliver', title: 'Link added: deliver', hint: 'Mark it Delivered: the link then appears on the customer’s Track Order. No need to send it by chat.', stages: ['Google Drive Link Added'] },
  { id: 'done', title: 'Delivered', hint: 'Delete the Drive files after the save-by date (it is on My Checklist that day).', stages: ['Delivered / Completed'] },
];

export default function Delivery() {
  const [, setParams] = useSearchParams();
  const { data, error, reload } = useApi<{ orders: OrderRow[] }>('/api/admin/orders');
  const [showDone, setShowDone] = useState(false);
  const head = <PageHead title="Delivery Management" sub="Final files, Google Drive links and delivery, for standard and custom orders. Customers only ever get the link to their own final files." />;
  if (!data) return <>{head}<Loading error={error} /></>;
  const live = data.orders.filter((o) => o.progress !== 'Cancelled');
  return (
    <>
      {head}
      <div className="grid gap-6" data-testid="delivery-board">
        {GROUPS.map((g) => {
          let list = live.filter((o) => g.stages.includes(o.stage));
          if (g.id === 'done') list = list.sort((a, b) => (b.delivery?.deliveredOn ?? '').localeCompare(a.delivery?.deliveredOn ?? ''));
          const shown = g.id === 'done' && !showDone ? list.slice(0, 5) : list;
          return (
            <section key={g.id} data-group={g.id}>
              <h2 className="font-serif text-[1.35rem]">{g.title} <span className="text-ink-soft">({list.length})</span></h2>
              <p className="mb-2 text-[0.82rem] text-ink-soft">{g.hint}</p>
              {shown.length ? <ul className="grid gap-2">{shown.map((o) => <DeliveryRow key={o.ref} o={o} open={() => setParams({ view: 'orders', order: o.ref })} saved={reload} />)}</ul> : <Empty>Nothing here.</Empty>}
              {g.id === 'done' && list.length > 5 && <button type="button" className="sm-btn sm-btn-soft sm-btn-sm mt-2" onClick={() => setShowDone(!showDone)}>{showDone ? 'Show fewer' : `Show all ${list.length}`}</button>}
            </section>
          );
        })}
      </div>
    </>
  );
}

function DeliveryRow({ o, open, saved }: { o: OrderRow; open: () => void; saved: () => void }) {
  const send = useSend();
  const dl = o.delivery ?? {};
  const [drive, setDrive] = useState(dl.links?.drive ?? '');
  const [busy, setBusy] = useState(false);
  const save = async (status?: string) => {
    setBusy(true);
    const body = { links: { ...(dl.links ?? {}), drive: drive.trim() }, status: status ?? dl.status ?? 'Ready to deliver', deliveredOn: dl.deliveredOn ?? '', downloadBy: dl.downloadBy ?? '', reminderOn: dl.reminderOn ?? '' };
    const r = await send(`/api/admin/orders/${o.ref}/delivery`, body, status === 'Delivered' ? `${o.ref} marked Delivered.` : 'Google Drive link saved.');
    setBusy(false);
    if (r) saved();
  };
  const delivered = o.stage === 'Delivered / Completed';
  return (
    <li className="sm-card grid gap-2 p-3.5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:items-center" data-ref={o.ref}>
      <button type="button" onClick={open} className="min-w-0 text-left">
        <span className="flex flex-wrap items-center gap-1.5"><span className="font-medium tracking-wide">{o.ref}</span>{o.type === 'custom' ? <Pill tone="dark">CUSTOM</Pill> : <Pill tone="info">Standard</Pill>}<span className="text-ink-soft">{o.finals} final file{o.finals === 1 ? '' : 's'}</span></span>
        <span className="block truncate">{o.name} <span className="text-ink-soft">· {o.type === 'custom' ? o.package : `${o.design_code} ${o.design_name}`}</span></span>
        {delivered ? <span className="block text-[0.8rem] text-ink-soft">Delivered {day(dl.deliveredOn)}{dl.downloadBy ? ` · save by ${day(dl.downloadBy)}` : ''}{dl.status === 'Files removed' ? ' · files removed' : ''}</span>
          : o.need_by && <span className="block text-[0.8rem] text-ink-soft">Needed by {day(o.deadline || o.need_by)}</span>}
      </button>
      {delivered ? (
        <div className="flex flex-wrap items-center gap-2">{dl.links?.drive ? <><a href={dl.links.drive} target="_blank" rel="noopener noreferrer" className="sm-btn sm-btn-line sm-btn-sm">Open Drive ↗</a><CopyBtn text={dl.links.drive} label="Copy link" className="sm-btn-sm" /></> : <span className="text-[0.84rem] text-ink-soft">No Drive link saved.</span>}</div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
          <Input label="Google Drive link" value={drive} onChange={setDrive} placeholder="https://drive.google.com/…" />
          <button type="button" disabled={busy || !drive.trim() || drive.trim() === (dl.links?.drive ?? '')} className="sm-btn sm-btn-line" onClick={() => save()}>Save link</button>
          <button type="button" disabled={busy || !(dl.links?.drive || drive.trim()) || o.stage === 'Customer Approved Draft' && !o.finals} className="sm-btn sm-btn-primary" onClick={() => window.confirm(`Mark ${o.ref} as Delivered? The customer then sees the link on Track Order (nothing is sent automatically).`) && save('Delivered')}>Mark delivered</button>
        </div>
      )}
    </li>
  );
}

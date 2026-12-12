// Custom requests: every custom design request by stage, from new request to converted order.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { REQUEST_STATUSES } from '../order/shared';
import { cx } from '../lib/util';
import { Empty, Loading, PageHead, StatusPill, day, rm, useApi, when } from './kit';
import type { OrderRow } from './types';

export default function Requests() {
  const [, setParams] = useSearchParams();
  const { data, error } = useApi<{ orders: OrderRow[]; customFrom?: number }>('/api/admin/orders');
  const [stage, setStage] = useState<string>('open');
  if (!data) return <><PageHead title="Custom Requests" /><Loading error={error} /></>;
  const reqs = data.orders.filter((o) => o.type === 'custom');
  const stageOf = (o: OrderRow) => o.request_status ?? 'New Request';
  const shown = reqs.filter((o) => stage === 'all' || (stage === 'open' ? !['Converted to Order', 'Rejected'].includes(stageOf(o)) && o.progress !== 'Cancelled' : stageOf(o) === stage));
  const chips: [string, string][] = [['open', 'Open'], ...REQUEST_STATUSES.map((s) => [s, s] as [string, string]), ['all', 'All']];
  return (
    <>
      <PageHead title="Custom Requests" sub="Custom designs start from a price; the quotation you send decides the final price (RSVP not included in the starting price). When the customer approves and you confirm the payment, the request becomes an order by itself." />
      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Request stage">
        {chips.map(([id, label]) => {
          const n = id === 'all' || id === 'open' ? null : reqs.filter((o) => stageOf(o) === id).length;
          return <button key={id} type="button" aria-pressed={stage === id} onClick={() => setStage(id)} className={cx('sm-btn sm-btn-sm shrink-0', stage === id ? 'sm-btn-primary' : 'sm-btn-line')}>{label}{n ? ` (${n})` : ''}</button>;
        })}
      </div>
      {shown.length ? (
        <ul className="grid gap-2" data-testid="request-list">
          {shown.map((o) => (
            <li key={o.ref}><button type="button" onClick={() => setParams({ view: 'orders', order: o.ref })} className="sm-card grid w-full gap-1 p-3.5 text-left hover:border-taupe sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <span className="min-w-0"><span className="font-medium">{o.ref}</span> · {o.name}{o.is_new && <span className="ml-1.5 sm-pill sm-tone-warn">New</span>}
                <span className="block truncate text-[0.84rem] text-ink-soft">{o.package}{o.addons.length ? ` + ${o.addons.join(', ')}` : ''} · {o.event_type}{o.event_date ? ` ${day(o.event_date)}` : ''} · received {when(o.submitted_at)}</span></span>
              <span className="flex flex-wrap items-center gap-1.5 sm:justify-end"><span className="font-serif text-[1.2rem]">{o.quote_amount != null ? rm(o.quote_amount) : `from ${rm(o.estimate ?? 0)}`}</span><StatusPill s={stageOf(o)} /><StatusPill s={o.payment_status} /></span>
            </button></li>
          ))}
        </ul>
      ) : <Empty>No custom requests here.</Empty>}
    </>
  );
}

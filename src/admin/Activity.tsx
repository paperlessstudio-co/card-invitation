// Notifications (what needs attention now) and the activity log (every change to designs, prices, promotions,
// orders and payments).
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { cx } from '../lib/util';
import { Card, Empty, Loading, PageHead, Select, useApi, when } from './kit';
import type { Notice } from './types';

const AREAS: [string, string][] = [['', 'Everything'], ['catalogue', 'Designs & categories'], ['prices', 'Prices'], ['promotions', 'Promotions'], ['orders', 'Orders'], ['payments', 'Payments'], ['customers', 'Customers'], ['finance', 'Finance'], ['settings', 'Settings']];

export default function Activity() {
  const [, setParams] = useSearchParams();
  const [area, setArea] = useState('');
  const { data: ov } = useApi<{ notifications: Notice[] }>('/api/admin/overview');
  const { data, error } = useApi<{ activity: { id: number; at: string; area: string; ref: string | null; message: string }[] }>(`/api/admin/activity${area ? `?area=${area}` : ''}`);
  const open = (ref?: string | null, kind?: string) => { if (kind === 'promotion') setParams({ view: 'promotions' }); else if (ref && /^PS-/.test(ref)) setParams({ view: 'orders', order: ref }); };
  return (
    <>
      <PageHead title="Notifications & Activity" sub="Notifications show here in the Studio Manager. Customer messages are never sent automatically: use the copy buttons and send them on Threads." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Notifications">
          {!ov ? <Loading /> : ov.notifications.length ? (
            <ul className="grid gap-1" data-testid="notifications">{ov.notifications.map((n, i) => (
              <li key={i}><button type="button" onClick={() => open(n.ref, n.kind)} className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-[0.9rem] hover:bg-ivory">
                <span aria-hidden className={cx('mt-1.5 size-2 shrink-0 rounded-full', n.tone === 'urgent' ? 'bg-[#b0532f]' : n.tone === 'warn' ? 'bg-[#c9973a]' : 'bg-[#5d6a94]')} />
                <span><span className="sr-only">{n.tone}: </span>{n.text}</span></button></li>))}
            </ul>
          ) : <Empty>No notifications. ✿</Empty>}
        </Card>
        <Card title="Activity log" action={<Select label={<span className="sr-only">Show</span>} value={area} onChange={setArea} options={AREAS} className="w-48" />}>
          {!data ? <Loading error={error} /> : data.activity.length ? (
            <ol className="grid gap-2 text-[0.86rem]" data-testid="activity-log">{data.activity.map((a) => (
              <li key={a.id}><button type="button" disabled={!a.ref || !/^PS-/.test(a.ref)} onClick={() => open(a.ref)} className="text-left enabled:hover:underline">{a.message}</button>
                <span className="block text-[0.74rem] text-ink-soft">{when(a.at)} · {AREAS.find(([k]) => k === a.area)?.[1] ?? a.area}</span></li>))}
            </ol>
          ) : <Empty>Nothing recorded yet.</Empty>}
        </Card>
      </div>
    </>
  );
}

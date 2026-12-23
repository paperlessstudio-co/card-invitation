// Calendar: event dates, delivery deadlines, draft deadlines, approvals waiting and overdue orders, by month.
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { cx } from '../lib/util';
import { Card, Empty, Loading, PageHead, day, monthName, todayMyt, useApi } from './kit';
import type { OrderRow } from './types';

type Kind = 'event' | 'deadline' | 'draft' | 'approval' | 'overdue';
interface Item { date: string; kind: Kind; o: OrderRow }
const KIND: Record<Kind, [string, string]> = {
  overdue: ['Overdue', 'bg-[#b0532f]'], deadline: ['Delivery deadline', 'bg-[#8a6a56]'], draft: ['Draft due', 'bg-[#c9973a]'],
  approval: ['Waiting for approval', 'bg-[#5d6a94]'], event: ['Event day', 'bg-[#6b8a5a]'],
};
const DONE = ['Completed', 'Delivered', 'Cancelled'];

export default function Calendar() {
  const [, setParams] = useSearchParams();
  const { data, error } = useApi<{ orders: OrderRow[] }>('/api/admin/orders');
  const today = todayMyt();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [picked, setPicked] = useState<string | null>(today);
  const items = useMemo(() => {
    const out: Item[] = [];
    for (const o of data?.orders ?? []) {
      if (o.progress === 'Cancelled') continue;
      const open = !DONE.includes(o.progress), due = o.deadline || o.need_by;
      if (o.event_date) out.push({ date: o.event_date, kind: 'event', o });
      if (open && due) out.push({ date: due < today ? today : due, kind: due < today ? 'overdue' : 'deadline', o });
      if (open && o.draft_due && !o.draft_sent_at) out.push({ date: o.draft_due, kind: 'draft', o });
      if (o.progress === 'Awaiting Customer Approval' && o.draft_sent_at) out.push({ date: today, kind: 'approval', o });
    }
    return out;
  }, [data, today]);
  if (!data) return <><PageHead title="Calendar" /><Loading error={error} /></>;

  const [y, m] = month.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1)), days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // weeks start on Monday
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  const on = (d: string) => items.filter((x) => x.date === d);
  const shift = (n: number) => { const d = new Date(Date.UTC(y, m - 1 + n, 1)); setMonth(d.toISOString().slice(0, 7)); setPicked(null); };
  const agenda = picked ? on(picked) : items.filter((x) => x.date.startsWith(month)).sort((a, b) => a.date.localeCompare(b.date));
  const open = (ref: string) => setParams({ view: 'orders', order: ref });

  return (
    <>
      <PageHead title="Calendar" sub="Deadlines and events from every open order. Tap a day, then an order to open it." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => shift(-1)} aria-label="Previous month">‹</button>
            <h2 className="sm-h2">{monthName(month)}</h2>
            <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => shift(1)} aria-label="Next month">›</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[0.72rem] uppercase tracking-wider text-ink-soft">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}</div>
          <div className="mt-1 grid grid-cols-7 gap-1" data-testid="calendar-grid">
            {cells.map((d, i) => d ? (
              <button key={d} type="button" onClick={() => setPicked(d)} aria-pressed={picked === d} aria-label={`${day(d)}: ${on(d).length} item(s)`}
                className={cx('flex min-h-14 flex-col items-center rounded-lg border p-1 text-[0.86rem]', picked === d ? 'border-mocha bg-[#fbf8f4]' : 'border-transparent hover:bg-ivory', d === today && 'font-semibold')}>
                <span className={cx(d === today && 'rounded-full bg-ink px-1.5 text-paper')}>{Number(d.slice(8))}</span>
                <span className="mt-1 flex flex-wrap justify-center gap-0.5">{on(d).slice(0, 4).map((x, j) => <span key={j} className={cx('size-1.5 rounded-full', KIND[x.kind][1])} />)}</span>
              </button>
            ) : <span key={'x' + i} />)}
          </div>
          <ul className="mt-3 flex flex-wrap gap-3 text-[0.76rem] text-ink-soft">{(Object.keys(KIND) as Kind[]).map((k) => <li key={k} className="flex items-center gap-1.5"><span className={cx('size-2 rounded-full', KIND[k][1])} />{KIND[k][0]}</li>)}</ul>
        </Card>
        <Card title={picked ? day(picked) : `All of ${monthName(month)}`} action={picked && <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => setPicked(null)}>Whole month</button>}>
          {agenda.length ? (
            <ul className="grid gap-1.5">{agenda.map((x, i) => (
              <li key={i}><button type="button" onClick={() => open(x.o.ref)} className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-ivory">
                <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', KIND[x.kind][1])} />
                <span className="min-w-0"><span className="block text-[0.9rem]">{KIND[x.kind][0]} · {x.o.name}</span>
                  <span className="block text-[0.78rem] text-ink-soft">{!picked && `${day(x.date)} · `}{x.o.ref} · {x.o.type === 'custom' ? 'Custom' : x.o.design_code} · {x.o.progress}{x.kind === 'overdue' ? ` · was due ${day(x.o.deadline || x.o.need_by)}` : ''}</span></span>
              </button></li>))}
            </ul>
          ) : <Empty>Nothing on this {picked ? 'day' : 'month'}.</Empty>}
        </Card>
      </div>
    </>
  );
}

// Overview: today's numbers, money, what needs attention, deadlines and recent activity. Real data only.
import { useState } from 'react';
import { cx } from '../lib/util';
import { Card, CopyBtn, Empty, Loading, PageHead, Stat, StatusPill, Toggle, day, monthName, rm, useApi, useSend, when } from './kit';
import { paymentReminder } from './Orders';
import PushCard from './Push';
import { ChecklistCard } from './Checklist';
import { threadsUrl } from '../order/shared';
import type { Notice } from './types';

type Go = (v: any, extra?: Record<string, string>) => void;
interface OverviewData {
  counts: Record<'total' | 'newOrders' | 'pendingVerification' | 'inProgress' | 'awaitingApproval' | 'completed' | 'cancelled' | 'customRequests' | 'overdue', number>;
  money: { revenue: number; pendingAmount: number; thisMonth: number };
  statusCounts: Record<string, number>;
  monthly: { month: string; amount: number; orders: number }[];
  upcoming: { ref: string; name: string; design: string; deadline: string; progress: string; event_date: string }[];
  recent: { at: string; ref: string | null; text: string; who: string }[];
  notifications: Notice[];
  today: Record<'receipts' | 'drafts' | 'deliveries' | 'reminders' | 'filesToRemove' | 'quotes', TodayItem[]>;
  unpaid: { ref: string; name: string; type: string; amount: number | null; since: string; hours: number; threads: string }[];
  unfinished: Unfinished[];
  autoCancel: boolean;
  autoCancelDays: number;
}
interface TodayItem { ref: string; name: string; note: string }
interface Unfinished { ref: string; type: string; name: string; phone: string; threads: string; design_code: string | null; design_name: string | null; package: string; addons: string[]; total: number | null; estimate: number | null; created_at: string; updated_at: string; followup: string | null }

/** Message for a customer who filled in the order form but didn't submit it (sent by hand on Threads). */
export const followUpMessage = (u: Unfinished) => {
  const link = `${window.location.origin}/order${u.type === 'custom' ? '?type=custom' : u.design_code ? `?code=${u.design_code}` : ''}`;
  const what = u.type === 'custom' ? 'a custom design request' : `${u.design_code} ${u.design_name ?? ''} · ${u.package}`.replace(/\s+/g, ' ');
  return `Hi ${u.name.split(' ')[0]}! We saw you started an order on paperless.co (${what}) but it wasn’t sent yet. Can we help with anything, e.g. the payment or the details? You can finish it here:\n${link}\n\nOr just reply here and we’ll help you 🤍`;
};

const TODAY: [keyof OverviewData['today'], string][] = [
  ['receipts', 'Receipts to verify'], ['drafts', 'Drafts to send'], ['deliveries', 'Orders due'], ['quotes', 'Quotations expiring (24 hours)'],
  ['reminders', 'Download reminders to send'], ['filesToRemove', 'Files to remove from Google Drive'],
];
const age = (h: number) => (h < 48 ? `${h} hours` : `${Math.floor(h / 24)} days`);

const ORDER = ['New Order', 'Quotation Pending', 'Quotation Sent', 'Quotation Approved', 'Awaiting Payment Verification', 'Payment Confirmed', 'In Design', 'Draft Sent', 'Awaiting Customer Approval', 'Revision', 'Completed', 'Delivered', 'Cancelled'];

export default function Overview({ go }: { go: Go }) {
  const { data, error, setData } = useApi<OverviewData>('/api/admin/overview');
  const send = useSend();
  const hour = Number(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kuala_Lumpur', hour: 'numeric', hour12: false }));
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  if (!data) return <><PageHead title={hello} /><Loading error={error} /></>;
  const c = data.counts, m = data.money;
  const open = (ref?: string | null) => ref && /^PS-/.test(ref) ? go('orders', { order: ref }) : undefined;
  const urgent = data.notifications.filter((n) => n.tone !== 'info');
  const todayCount = TODAY.reduce((n, [k]) => n + data.today[k].length, 0);
  const setAuto = async (on: boolean) => {
    if (on && !window.confirm(`Turn on auto-cancel?\n\nOrders with no receipt and no payment recorded ${data.autoCancelDays} days after they were placed will be cancelled automatically every night.\n\nIf customers send receipts on Threads, confirm those payments here first.`)) return;
    const r = await send<{ autoCancel: boolean }>('/api/admin/settings/auto-cancel', { on }, on ? 'Auto-cancel is on.' : 'Auto-cancel is off.');
    if (r) setData({ ...data, autoCancel: r.autoCancel });
  };
  return (
    <>
      <PageHead title={`${hello} ✿`} sub={new Date().toLocaleDateString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        actions={<><button type="button" className="sm-btn sm-btn-line" onClick={() => go('catalogue')}>+ Add design</button><button type="button" className="sm-btn sm-btn-primary" onClick={() => go('promotions')}>Promotions</button></>} />

      <ChecklistCard go={go} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4" data-testid="overview-stats">
        <Stat label="New orders" value={c.newOrders} tone={c.newOrders ? 'warn' : undefined} onClick={() => go('orders', { f: 'new' })} hint="Not opened yet" />
        <Stat label="Receipts to verify" value={c.pendingVerification} tone={c.pendingVerification ? 'warn' : undefined} onClick={() => go('payments')} hint={rm(m.pendingAmount) + ' waiting'} />
        <Stat label="In progress" value={c.inProgress} onClick={() => go('orders', { f: 'work' })} hint="Paid, being designed" />
        <Stat label="Awaiting approval" value={c.awaitingApproval} onClick={() => go('orders', { f: 'approval' })} hint="Draft sent to customer" />
        <Stat label="Completed / delivered" value={c.completed} onClick={() => go('orders', { f: 'done' })} />
        <Stat label="Custom requests" value={c.customRequests} onClick={() => go('requests')} hint="Open" />
        <Stat label="Overdue" value={c.overdue} tone={c.overdue ? 'bad' : undefined} onClick={() => go('calendar')} />
        <Stat label="All orders" value={c.total} onClick={() => go('orders')} hint={c.cancelled ? `${c.cancelled} cancelled` : undefined} />
      </div>

      <PushCard />

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title={<>Today{todayCount > 0 && <span className="ml-2 align-middle sm-pill sm-tone-dark">{todayCount}</span>}</>}>
          {todayCount ? (
            <div className="grid gap-4" data-testid="today">
              {TODAY.filter(([k]) => data.today[k].length).map(([k, label]) => (
                <section key={k}>
                  <h3 className="mb-1 text-[0.74rem] uppercase tracking-[0.12em] text-ink-soft">{label} · {data.today[k].length}</h3>
                  <ul className="grid gap-0.5">{data.today[k].slice(0, 6).map((t) => (
                    <li key={t.ref}><button type="button" onClick={() => open(t.ref)} className="flex w-full items-baseline justify-between gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-ivory">
                      <span className="min-w-0 truncate text-[0.92rem]">{t.name} <span className="text-[0.78rem] text-ink-soft">{t.ref}</span></span>
                      <span className="shrink-0 text-right text-[0.8rem] text-ink-soft">{t.note}</span>
                    </button></li>))}
                    {data.today[k].length > 6 && <li className="px-2 text-[0.8rem] text-ink-soft">+ {data.today[k].length - 6} more</li>}
                  </ul>
                </section>
              ))}
            </div>
          ) : <Empty>Nothing due today ✿</Empty>}
        </Card>
        <Card title={<>Waiting for payment{data.unpaid.length > 0 && <span className="ml-2 align-middle sm-pill sm-tone-dark">{data.unpaid.length}</span>}</>}>
          <p className="mb-3 text-[0.84rem] text-ink-soft">Orders placed more than 24 hours ago with no receipt yet. Copy the reminder and send it on Threads.</p>
          {data.unpaid.length ? (
            <ul className="grid gap-2" data-testid="unpaid">{data.unpaid.slice(0, 10).map((u) => (
              <li key={u.ref} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3 py-2">
                <button type="button" onClick={() => open(u.ref)} className="min-w-0 text-left">
                  <span className="block truncate text-[0.92rem]">{u.name} · {rm(u.amount)}</span>
                  <span className="block text-[0.78rem] text-ink-soft">{u.ref} · waiting {age(u.hours)}{u.threads ? ` · Threads ${u.threads}` : ''}</span>
                </button>
                <span className="flex gap-2">
                  <CopyBtn label="Copy reminder" text={paymentReminder(u.name, u.ref, u.amount)} />
                  {u.threads && <a href={threadsUrl(u.threads)} target="_blank" rel="noopener noreferrer" className="sm-btn sm-btn-soft sm-btn-sm">Threads ↗</a>}
                </span>
              </li>))}
              {data.unpaid.length > 10 && <li className="text-[0.8rem] text-ink-soft"><button type="button" className="underline underline-offset-4" onClick={() => go('orders', { f: 'unpaid' })}>See all {data.unpaid.length}</button></li>}
            </ul>
          ) : <Empty>No unpaid orders older than 24 hours.</Empty>}
          <div className="mt-4 border-t border-line pt-3">
            <UnfinishedList list={data.unfinished ?? []} onChange={(u) => setData({ ...data, unfinished: u })} />
          </div>
          <div className="mt-4 border-t border-line pt-3">
            <Toggle on={data.autoCancel} onChange={setAuto} label={`Cancel unpaid orders after ${data.autoCancelDays} days`}
              sub="Every night. Only orders with no receipt uploaded and no payment recorded. Off by default." />
          </div>
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card title="Money received" action={<button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => go('finance')}>Finance</button>}>
          <div className="flex flex-wrap gap-x-8 gap-y-2">
            <p><span className="block text-[0.74rem] uppercase tracking-[0.12em] text-ink-soft">This month</span><span className="font-serif text-[1.9rem]">{rm(m.thisMonth)}</span></p>
            <p><span className="block text-[0.74rem] uppercase tracking-[0.12em] text-ink-soft">All time (confirmed)</span><span className="font-serif text-[1.9rem]">{rm(m.revenue)}</span></p>
            <p><span className="block text-[0.74rem] uppercase tracking-[0.12em] text-ink-soft">Not verified yet</span><span className="font-serif text-[1.9rem] text-ink-soft">{rm(m.pendingAmount)}</span></p>
          </div>
          <Bars data={data.monthly} />
          <p className="mt-2 text-[0.78rem] text-ink-soft">Only payments you confirmed count. Receipts waiting for checking are not money received.</p>
        </Card>
        <Card title="Needs attention" action={<button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => go('activity')}>All</button>}>
          {urgent.length ? (
            <ul className="grid gap-1.5" data-testid="urgent">
              {urgent.slice(0, 8).map((n, i) => (
                <li key={i}><button type="button" onClick={() => (n.kind === 'promotion' ? go('promotions') : open(n.ref))} className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-[0.9rem] hover:bg-ivory">
                  <span aria-hidden className={cx('mt-1.5 size-2 shrink-0 rounded-full', n.tone === 'urgent' ? 'bg-[#b0532f]' : 'bg-[#c9973a]')} />
                  <span><span className="sr-only">{n.tone === 'urgent' ? 'Urgent: ' : 'Soon: '}</span>{n.text}</span>
                </button></li>
              ))}
            </ul>
          ) : <Empty>Nothing urgent. All caught up ✿</Empty>}
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card title="Upcoming deadlines">
          {data.upcoming.length ? (
            <ul className="grid gap-1">{data.upcoming.map((u) => (
              <li key={u.ref}><button type="button" onClick={() => open(u.ref)} className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-ivory">
                <span className="min-w-0"><span className="block truncate text-[0.92rem]">{u.name} · {u.design}</span><span className="block text-[0.78rem] text-ink-soft">{u.progress}</span></span>
                <span className="shrink-0 text-[0.84rem]">{day(u.deadline)}</span>
              </button></li>))}
            </ul>
          ) : <Empty>No upcoming deadlines.</Empty>}
        </Card>
        <Card title="Orders by status">
          {Object.keys(data.statusCounts).length ? (
            <ul className="grid gap-1.5">
              {ORDER.filter((s) => data.statusCounts[s]).concat(Object.keys(data.statusCounts).filter((s) => !ORDER.includes(s))).map((s) => {
                const n = data.statusCounts[s], max = Math.max(...Object.values(data.statusCounts));
                return (
                  <li key={s} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3">
                    <span className="flex items-center gap-2"><StatusPill s={s} /></span><span className="text-[0.9rem] tabular-nums">{n}</span>
                    <span className="col-span-2 mt-0.5 h-1.5 rounded-full bg-ivory"><span className="block h-full rounded-full bg-[#b0643a]/70" style={{ width: `${(n / max) * 100}%` }} /></span>
                  </li>
                );
              })}
            </ul>
          ) : <Empty>No orders yet.</Empty>}
        </Card>
        <Card title="Recent activity">
          {data.recent.length ? (
            <ul className="grid gap-2">{data.recent.slice(0, 10).map((r, i) => (
              <li key={i} className="text-[0.86rem]"><button type="button" onClick={() => open(r.ref)} className="text-left hover:underline" disabled={!r.ref}>
                <span className={cx('mr-1.5 text-[0.7rem] uppercase tracking-wider', r.who === 'customer' ? 'text-[#3f4868]' : 'text-taupe')}>{r.who === 'customer' ? 'Customer' : 'You'}</span>{r.text}</button>
                <span className="block text-[0.74rem] text-ink-soft">{when(r.at)}</span></li>))}
            </ul>
          ) : <Empty>Nothing yet.</Empty>}
        </Card>
      </div>
    </>
  );
}

/** Confirmed money per month (last 6 months): single-series bars, values on hover/tap, a table for screen readers. */
function Bars({ data }: { data: OverviewData['monthly'] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.amount), 1);
  const W = 600, H = 170, top = 22, bottom = 24, gap = 18, bw = (W - gap * (data.length + 1)) / data.length;
  if (data.every((d) => d.amount === 0)) return <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-8 text-center text-[0.9rem] text-ink-soft">No confirmed payments in the last 6 months yet. The chart fills in as you confirm payments.</p>;
  const peak = data.reduce((b, d, i) => (d.amount > data[b].amount ? i : b), 0);
  return (
    <figure className="mt-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Confirmed payments per month, last 6 months" onMouseLeave={() => setHover(null)}>
        <line x1={0} x2={W} y1={H - bottom} y2={H - bottom} stroke="#e6dccf" strokeWidth={1} />
        {data.map((d, i) => {
          const h = d.amount ? Math.max(4, ((H - top - bottom) * d.amount) / max) : 0;
          const x = gap + i * (bw + gap), y = H - bottom - h;
          const show = hover === i || (hover === null && (i === peak || i === data.length - 1) && d.amount > 0);
          return (
            <g key={d.month} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}>
              <rect x={x - gap / 2} y={0} width={bw + gap} height={H} fill="transparent" />
              {h > 0 && <path d={`M${x},${H - bottom} V${y + 4} a4,4 0 0 1 4,-4 H${x + bw - 4} a4,4 0 0 1 4,4 V${H - bottom} Z`} fill="#b0643a" opacity={hover === null || hover === i ? 1 : 0.45} />}
              {show && <text x={x + bw / 2} y={y - 6} textAnchor="middle" fontSize="13" fill="#33251d">{`RM${d.amount}`}</text>}
              <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize="12" fill="#7a685b">{monthName(d.month).slice(0, 3)}</text>
            </g>
          );
        })}
      </svg>
      {hover !== null && <p className="text-center text-[0.8rem] text-ink-soft" aria-live="polite">{monthName(data[hover].month)}: {rm(data[hover].amount)} received · {data[hover].orders} order{data[hover].orders === 1 ? '' : 's'} placed</p>}
      <table className="sr-only"><caption>Confirmed payments per month</caption><thead><tr><th>Month</th><th>Received</th><th>Orders</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.month}><td>{monthName(d.month)}</td><td>{rm(d.amount)}</td><td>{d.orders}</td></tr>)}</tbody></table>
    </figure>
  );
}

/** Orders filled in up to "Review & pay" but never submitted (last 3 days), to follow up on Threads. */
function UnfinishedList({ list, onChange }: { list: Unfinished[]; onChange: (u: Unfinished[]) => void }) {
  const send = useSend();
  const act = async (ref: string, action: 'messaged' | 'dismiss') => {
    const r = await send<{ unfinished: Unfinished[] }>(`/api/admin/unfinished/${ref}`, { action }, action === 'messaged' ? 'Marked as followed up.' : 'Removed from the list.');
    if (r) onChange(r.unfinished);
  };
  return (
    <div data-testid="unfinished">
      <p className="text-[0.92rem] font-medium">Started but not submitted{list.length > 0 && <span className="ml-2 align-middle sm-pill sm-tone-dark">{list.length}</span>}</p>
      <p className="mb-3 mt-1 text-[0.84rem] text-ink-soft">Customers who filled in the order form up to “Review & pay” in the last 3 days but didn’t send it. A friendly message often helps.</p>
      {list.length ? (
        <ul className="grid gap-2">{list.map((u) => (
          <li key={u.ref} className="rounded-xl border border-line px-3 py-2">
            <span className="block truncate text-[0.92rem]">{u.name} · {u.type === 'custom' ? `Custom · from ${rm(u.estimate)}` : `${u.design_code} · ${rm(u.total)}`}{u.followup === 'messaged' && <span className="ml-2 sm-pill sm-tone-good">Messaged</span>}</span>
            <span className="block text-[0.78rem] text-ink-soft">{u.package}{u.addons.length ? ` + ${u.addons.join(', ')}` : ''} · {when(u.updated_at)}{u.threads ? ` · Threads ${u.threads}` : ''}</span>
            <span className="mt-2 flex flex-wrap gap-2">
              <CopyBtn label="Copy message" text={followUpMessage(u)} />
              {u.threads && <a href={threadsUrl(u.threads)} target="_blank" rel="noopener noreferrer" className="sm-btn sm-btn-soft sm-btn-sm">Threads ↗</a>}
              {u.followup !== 'messaged' && <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => act(u.ref, 'messaged')}>I sent it</button>}
              <button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => act(u.ref, 'dismiss')}>Dismiss</button>
            </span>
          </li>))}
        </ul>
      ) : <Empty>No unfinished orders right now.</Empty>}
    </div>
  );
}

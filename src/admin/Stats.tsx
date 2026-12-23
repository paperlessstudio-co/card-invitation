// Website Stats: visits, the order funnel and the designs people look at (cloudflare/stats.ts). Anonymous daily
// counters only. The studio's own phone/computer is not counted once it has signed in here.
import { useState } from 'react';
import { cx } from '../lib/util';
import { Card, Empty, Loading, PageHead, Stat, Tabs, day, useApi } from './kit';

interface StatsData {
  days: number; from: string; to: string;
  totals: { visits: number; pages: number; designViews: number; order: number; review: number; submit: number; paid: number };
  pages: { group: string; count: number }[];
  daily: { day: string; visits: number; pages: number }[];
  designs: { code: string; name: string; views: number; orders: number; paid: number }[];
}
const PAGE_NAMES: Record<string, string> = { home: 'Home page', collection: 'Collections', design: 'Design pages', order: 'Order form', track: 'Track Order', other: 'Other pages' };
// A share only makes sense up to 100% (orders that came from Threads or your own devices can be more than the visits counted).
const pct = (a: number, b: number) => (b > 0 && a <= b ? `${Math.round((a / b) * 100)}%` : '');
const BAR = '#b0643a';

export default function Stats() {
  const [days, setDays] = useState<'7' | '30' | '90'>('30');
  const { data, error } = useApi<StatsData>(`/api/admin/stats?days=${days}`);
  const head = <PageHead title="Website Stats" sub="How many people visit, which designs they look at, and how many go on to order. Your own phone and computer are not counted." actions={<Tabs value={days} onChange={setDays} items={[['7', '7 days'], ['30', '30 days'], ['90', '90 days']]} />} />;
  if (!data) return <>{head}<Loading error={error} /></>;
  const t = data.totals;
  const funnel: [string, number, string][] = [
    ['Visits', t.visits, 'People who opened the website (once per visit)'],
    ['Opened the order form', t.order, 'Visits that reached /order'],
    ['Reached “Review & pay”', t.review, 'Filled in their details and saw the total'],
    ['Submitted an order', t.submit, 'Orders and custom requests sent to you'],
    ['Paid (confirmed)', t.paid, 'Orders placed in these days that you confirmed'],
  ];
  const maxF = Math.max(1, ...funnel.map((f) => f[1]));
  return (
    <>
      {head}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="stats-totals">
        <Stat label="Visits" value={t.visits} hint={`${day(data.from)} – ${day(data.to)}`} />
        <Stat label="Pages viewed" value={t.pages} hint={t.visits ? `${(t.pages / t.visits).toFixed(1)} per visit` : undefined} />
        <Stat label="Designs opened" value={t.designViews} />
        <Stat label="Orders submitted" value={t.submit} hint={pct(t.submit, t.visits) ? `${pct(t.submit, t.visits)} of visits` : undefined} tone={t.submit ? 'good' : undefined} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Visits per day">
          <DailyBars data={data.daily} />
        </Card>
        <Card title="From visit to order">
          <ol className="grid gap-3" data-testid="funnel">
            {funnel.map(([label, n, help], i) => (
              <li key={label}>
                <p className="flex items-baseline justify-between gap-2 text-[0.92rem]"><span>{label}</span><span className="font-medium tabular-nums">{n}{i > 0 && pct(n, funnel[i - 1][1]) && <span className="ml-2 text-[0.8rem] font-normal text-ink-soft">{pct(n, funnel[i - 1][1])} of the step before</span>}</span></p>
                <div className="mt-1 h-2.5 rounded-full bg-ivory"><div className="h-full rounded-full" style={{ width: `${(n / maxF) * 100}%`, background: BAR, minWidth: n ? 4 : 0 }} /></div>
                <p className="mt-0.5 text-[0.76rem] text-ink-soft">{help}</p>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[0.78rem] text-ink-soft">Many visitors still order through Threads, so not every order passes through the form.</p>
        </Card>
      </div>

      <Card title="Designs: looked at vs ordered" className="mt-4">
        {data.designs.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[0.9rem]" data-testid="stats-designs">
              <thead><tr className="text-[0.76rem] uppercase tracking-wider text-ink-soft"><th className="py-1.5 pr-2 font-normal">Design</th><th className="px-2 text-right font-normal">Opened</th><th className="px-2 text-right font-normal">Orders</th><th className="px-2 text-right font-normal">Paid</th><th className="hidden pl-2 text-right font-normal sm:table-cell">Order rate</th></tr></thead>
              <tbody>{data.designs.map((d) => (
                <tr key={d.code} className="border-t border-line">
                  <td className="py-1.5 pr-2"><b className="font-medium">{d.code}</b> <span className="block text-[0.8rem] text-ink-soft sm:inline sm:text-[0.9rem]">{d.name}</span></td>
                  <td className="px-2 text-right tabular-nums">{d.views}</td><td className="px-2 text-right tabular-nums">{d.orders}</td><td className="px-2 text-right tabular-nums">{d.paid}</td>
                  <td className="hidden pl-2 text-right tabular-nums sm:table-cell">{pct(d.orders, d.views) || '—'}</td>
                </tr>))}
              </tbody>
            </table>
          </div>
        ) : <Empty>No designs opened in these days yet.</Empty>}
        <p className="mt-2 text-[0.78rem] text-ink-soft">A design that many people open but few order may need a clearer picture, price or description.</p>
      </Card>

      <Card title="Pages" className="mt-4">
        <ul className="grid gap-1 text-[0.92rem]">{data.pages.filter((p) => p.count).sort((a, b) => b.count - a.count).map((p) => <li key={p.group} className="flex justify-between gap-2 border-b border-line py-1 last:border-0"><span>{PAGE_NAMES[p.group] ?? p.group}</span><span className="tabular-nums">{p.count}</span></li>)}</ul>
        {!data.pages.some((p) => p.count) && <Empty>No visits counted in these days yet. Counting started on 17 Dec 2026.</Empty>}
      </Card>
    </>
  );
}

/** Visits per day: one bar per day, hover or tap a bar for its number. */
function DailyBars({ data }: { data: StatsData['daily'] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (data.every((d) => d.visits === 0)) return <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-[0.9rem] text-ink-soft">No visits counted yet. The chart fills in as people visit your website.</p>;
  const max = Math.max(...data.map((d) => d.visits), 1);
  const W = 600, H = 150, top = 6, bottom = 2, gap = data.length > 40 ? 1 : 2, bw = (W - gap * (data.length - 1)) / data.length;
  const peak = data.reduce((b, d, i) => (d.visits > data[b].visits ? i : b), 0);
  const shown = hover ?? peak;
  return (
    <figure>
      <p className="mb-1 text-[0.86rem]" aria-live="polite"><b className="font-medium tabular-nums">{data[shown].visits}</b> visit{data[shown].visits === 1 ? '' : 's'} · {day(data[shown].day)}{hover === null && <span className="text-ink-soft"> (busiest day)</span>}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Visits per day, ${day(data[0].day)} to ${day(data[data.length - 1].day)}`} onMouseLeave={() => setHover(null)}>
        <line x1={0} x2={W} y1={H - bottom} y2={H - bottom} stroke="#e6dccf" strokeWidth={1} />
        {data.map((d, i) => {
          const h = d.visits ? Math.max(3, ((H - top - bottom) * d.visits) / max) : 0;
          const x = i * (bw + gap), y = H - bottom - h, r = Math.min(4, bw / 2);
          return (
            <g key={d.day} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}>
              <rect x={x - gap / 2} y={0} width={bw + gap} height={H} fill="transparent" />
              {h > 0 && <path d={`M${x},${H - bottom} V${y + r} a${r},${r} 0 0 1 ${r},-${r} H${x + bw - r} a${r},${r} 0 0 1 ${r},${r} V${H - bottom} Z`} fill={BAR} opacity={hover === null || hover === i ? 1 : 0.45} />}
            </g>
          );
        })}
      </svg>
      <p className="mt-1 flex justify-between text-[0.76rem] text-ink-soft"><span>{day(data[0].day)}</span><span>{day(data[data.length - 1].day)}</span></p>
      <details className="mt-2 text-[0.84rem]">
        <summary className="cursor-pointer text-ink-soft">See as a table</summary>
        <table className="mt-2 w-full text-left"><thead><tr className="text-ink-soft"><th className="font-normal">Day</th><th className="text-right font-normal">Visits</th><th className="text-right font-normal">Pages</th></tr></thead>
          <tbody>{[...data].reverse().map((d) => <tr key={d.day} className={cx('border-t border-line', !d.visits && 'text-ink-soft')}><td>{day(d.day)}</td><td className="text-right tabular-nums">{d.visits}</td><td className="text-right tabular-nums">{d.pages}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}

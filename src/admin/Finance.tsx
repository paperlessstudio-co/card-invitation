// Finance: money received (confirmed only), refunds, expenses, estimated net, monthly figures and promotion savings.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, Empty, Input, Loading, PageHead, Select, Stat, Tabs, day, monthName, rm, todayMyt, useApi, useSend, when } from './kit';

interface Fin {
  months: { month: string; revenue: number; refunds: number; expenses: number; discounts: number; orders: number; net: number }[];
  payments: { id: number; ref: string; kind: string; amount: number; received_on: string; method: string; name: string }[];
  expenses: { id: number; spent_on: string; category: string; description: string; amount: number; note: string }[];
  promotions: { name: string; orders: number; saved: number }[];
  sales: { month: string; design: string; package: string; addons: string[]; amount: number; category: string; bundle: string; products: string[]; productDesigns: string[]; divisions: string[] }[];
  totals: { revenue: number; refunds: number; expenses: number; net: number; pending: number; pendingCount: number; discounts: number; originalValue: number; agreedValue: number };
}
const CATS = ['Software & apps', 'Fonts & assets', 'Advertising', 'Equipment', 'Internet & phone', 'Fees', 'Other'];

export default function Finance() {
  const { data, error, setData } = useApi<Fin>('/api/admin/finance');
  const [, setParams] = useSearchParams();
  const send = useSend();
  const [f, setF] = useState({ spentOn: todayMyt(), category: 'Software & apps', description: '', amount: '', note: '' });
  if (!data) return <><PageHead title="Finance" /><Loading error={error} /></>;
  const t = data.totals;
  const add = async () => { const r = await send<Fin>('/api/admin/expenses', f, 'Expense added.'); if (r) { setData(r); setF({ ...f, description: '', amount: '', note: '' }); } };
  const del = async (id: number) => { if (!window.confirm('Delete this expense?')) return; const r = await send<Fin>(`/api/admin/expenses/${id}/delete`, {}, 'Expense deleted.'); if (r) setData(r); };
  return (
    <>
      <PageHead title="Finance" sub="Money received counts confirmed payments only. Receipts not checked yet are shown separately and never counted as revenue." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Received" value={rm(t.revenue)} hint="Confirmed payments" />
        <Stat label="Waiting to verify" value={rm(t.pending)} hint={`${t.pendingCount} order(s) · not revenue`} tone={t.pendingCount ? 'warn' : undefined} />
        <Stat label="Refunds + expenses" value={rm(t.refunds + t.expenses)} hint={`${rm(t.refunds)} refunds · ${rm(t.expenses)} expenses`} />
        <Stat label="Estimated net" value={rm(t.net)} hint="Received − refunds − expenses" tone={t.net >= 0 ? 'good' : 'bad'} />
      </div>
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="By month" pad={false}>
          {data.months.length ? (
            <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-[0.88rem]">
              <thead><tr className="border-b border-line text-left text-[0.74rem] uppercase tracking-wider text-ink-soft"><th className="p-3">Month</th><th className="p-3 text-right">Orders</th><th className="p-3 text-right">Received</th><th className="p-3 text-right">Refunds</th><th className="p-3 text-right">Expenses</th><th className="p-3 text-right">Net</th></tr></thead>
              <tbody>{data.months.map((m) => <tr key={m.month} className="border-b border-line last:border-0"><td className="p-3">{monthName(m.month)}</td><td className="p-3 text-right">{m.orders}</td><td className="p-3 text-right">{rm(m.revenue)}</td><td className="p-3 text-right">{rm(m.refunds)}</td><td className="p-3 text-right">{rm(m.expenses)}</td><td className="p-3 text-right font-medium">{rm(m.net)}</td></tr>)}</tbody>
            </table></div>
          ) : <div className="p-4"><Empty>No money recorded yet.</Empty></div>}
        </Card>
        <BestSellers sales={data.sales} />
        <Backups />
        <Card title="Discounts & promotions">
          <p className="text-[0.9rem]">On paid orders: normal price <b>{rm(t.originalValue)}</b> · agreed price <b>{rm(t.agreedValue)}</b> · customers saved <b>{rm(t.discounts)}</b></p>
          {data.promotions.length ? <ul className="mt-3 grid gap-1 text-[0.9rem]">{data.promotions.map((p) => <li key={p.name} className="flex justify-between"><span>{p.name} · {p.orders} order{p.orders === 1 ? '' : 's'}</span><span>−{rm(p.saved)}</span></li>)}</ul>
            : <p className="mt-2 text-ink-soft">No paid orders used a promotion yet.</p>}
        </Card>
        <Card title="Add an expense">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Date" type="date" value={f.spentOn} onChange={(v) => setF({ ...f, spentOn: v })} />
            <Select label="Category" value={f.category} onChange={(v) => setF({ ...f, category: v })} options={CATS} />
            <Input label="What for" value={f.description} onChange={(v) => setF({ ...f, description: v })} placeholder="e.g. Canva Pro" className="sm:col-span-2" />
            <Input label="Amount" prefix="RM" inputMode="decimal" value={f.amount} onChange={(v) => setF({ ...f, amount: v })} />
            <Input label="Note (optional)" value={f.note} onChange={(v) => setF({ ...f, note: v })} />
          </div>
          <button type="button" disabled={!f.description || !f.amount} className="sm-btn sm-btn-primary mt-3 w-full" onClick={add}>Add expense</button>
        </Card>
        <Card title="Expenses">
          {data.expenses.length ? <ul className="grid gap-1.5 text-[0.88rem]">{data.expenses.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-2"><span className="min-w-0"><span className="block truncate">{e.description}</span><span className="block text-[0.76rem] text-ink-soft">{day(e.spent_on)} · {e.category}{e.note ? ` · ${e.note}` : ''}</span></span>
              <span className="flex items-center gap-2">{rm(e.amount)}<button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => del(e.id)} aria-label={`Delete ${e.description}`}>✕</button></span></li>))}</ul>
            : <Empty>No expenses yet.</Empty>}
        </Card>
        <Card title="Payment history" className="lg:col-span-2">
          {data.payments.length ? <ul className="grid gap-1 text-[0.88rem]">{data.payments.slice(0, 50).map((p) => (
            <li key={p.id} className="flex justify-between gap-2"><span>{day(p.received_on)} · <button type="button" className="underline underline-offset-4" onClick={() => setParams({ view: 'orders', order: p.ref })}>{p.ref}</button> · {p.name} · <span className="text-ink-soft">{p.method}</span></span><span className={p.kind === 'refund' ? 'text-[#8a3a1e]' : ''}>{p.kind === 'refund' ? '−' : ''}{rm(p.amount)}</span></li>))}</ul>
            : <Empty>No payments yet.</Empty>}
        </Card>
      </div>
    </>
  );
}

type Period = 'month' | 'year' | 'all';
type Group = { name: string; orders: number; amount: number };

/** What sells best: designs, packages and add-ons on paid orders, for this month, this year or all time. */
function BestSellers({ sales }: { sales: Fin['sales'] }) {
  const [period, setPeriod] = useState<Period>('year');
  const [division, setDivision] = useState('');
  const today = todayMyt();
  const allDivisions = [...new Set(sales.flatMap((s) => s.divisions ?? []))].sort();
  const list = sales.filter((s) => (period === 'all' || (period === 'year' ? s.month.startsWith(today.slice(0, 4)) : s.month === today.slice(0, 7)))
    && (!division || (s.divisions ?? []).includes(division)));
  const group = (key: (s: Fin['sales'][number]) => string[]) => {
    const m = new Map<string, Group>();
    for (const s of list) for (const k of key(s)) { const g = m.get(k) ?? { name: k, orders: 0, amount: 0 }; g.orders++; g.amount += s.amount; m.set(k, g); }
    return [...m.values()].sort((a, b) => b.orders - a.orders || b.amount - a.amount);
  };
  const designs = group((s) => (s.design === 'No invitation' ? [] : [s.design])), packages = group((s) => [s.package]), addons = group((s) => s.addons);
  const categories = group((s) => (s.category ? [s.category] : [])), bundles = group((s) => (s.bundle ? [s.bundle] : []));
  const products = group((s) => [...new Set(s.products ?? [])]), productDesigns = group((s) => [...new Set(s.productDesigns ?? [])]), divisions = group((s) => s.divisions ?? []);
  const shop = sales.some((s) => (s.products ?? []).length > 0 || s.bundle);
  const total = list.reduce((n, s) => n + s.amount, 0);
  return (
    <Card title="Best sellers" className="lg:col-span-2">
      <Tabs value={period} onChange={setPeriod} items={[['month', 'This month'], ['year', 'This year'], ['all', 'All time']]} />
      {allDivisions.length > 1 && <div className="mt-3 max-w-xs"><Select label="Division" value={division} onChange={setDivision} options={[['', 'All divisions'], ...allDivisions.map((d) => [d, d] as [string, string])]} /></div>}
      {list.length ? (
        <>
          <p className="mt-3 text-[0.9rem]">{list.length} paid order{list.length === 1 ? '' : 's'} · {rm(Math.round(total * 100) / 100)} received</p>
          <div className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-3" data-testid="best-sellers">
            <Ranking title="Designs" rows={designs} amounts />
            <Ranking title="Packages" rows={packages} amounts />
            <Ranking title="Add-ons" rows={addons} of={list.length} />
            <Ranking title="Invitation categories" rows={categories} amounts />
            {shop && <>
              <Ranking title="Divisions" rows={divisions} amounts />
              <Ranking title="Products" rows={products} />
              <Ranking title="Product designs" rows={productDesigns} />
              <Ranking title="All-in-One packages" rows={bundles} amounts />
            </>}
          </div>
          {shop && <p className="mt-3 text-[0.78rem] text-ink-soft">Amounts are per order: an order with several products counts in each of them.</p>}
        </>
      ) : <div className="mt-3"><Empty>No paid orders in this period yet.</Empty></div>}
    </Card>
  );
}

function Ranking({ title, rows, amounts, of }: { title: string; rows: Group[]; amounts?: boolean; of?: number }) {
  const max = Math.max(1, ...rows.map((r) => r.orders));
  return (
    <section>
      <h3 className="mb-2 text-[0.74rem] uppercase tracking-[0.12em] text-ink-soft">{title}</h3>
      {rows.length ? <ol className="grid gap-2">{rows.slice(0, 8).map((r, i) => (
        <li key={r.name} className="text-[0.88rem]">
          <span className="flex justify-between gap-2"><span className="min-w-0 truncate">{i + 1}. {r.name}</span>
            <span className="shrink-0 tabular-nums text-ink-soft">{r.orders}{of ? ` of ${of}` : ''}{amounts ? ` · ${rm(Math.round(r.amount * 100) / 100)}` : ''}</span></span>
          <span className="mt-1 block h-1.5 rounded-full bg-ivory"><span className="block h-full rounded-full bg-[#b0643a]/70" style={{ width: `${(r.orders / max) * 100}%` }} /></span>
        </li>))}</ol>
        : <p className="text-[0.86rem] text-ink-soft">None yet.</p>}
    </section>
  );
}

/** Monthly backups (orders + money spreadsheets), saved on the 1st of every month; the newest 12 are kept. */
function Backups() {
  const { data, setData } = useApi<{ backups: { name: string; at: string; size: number }[] }>('/api/admin/backups');
  const send = useSend();
  const [busy, setBusy] = useState(false);
  const now = async () => { setBusy(true); const r = await send<{ backups: { name: string; at: string; size: number }[] }>('/api/admin/backups', {}, 'Backup saved.'); if (r) setData(r); setBusy(false); };
  const byDate = new Map<string, string[]>();
  for (const b of data?.backups ?? []) { const d = b.name.slice(0, 10); byDate.set(d, [...(byDate.get(d) ?? []), b.name]); }
  return (
    <Card title="Backups" className="lg:col-span-2" action={<button type="button" disabled={busy} className="sm-btn sm-btn-soft sm-btn-sm" onClick={now}>{busy ? 'Saving…' : 'Back up now'}</button>}>
      <p className="text-[0.86rem] text-ink-soft">On the 1st of every month, all orders and all money records are saved as spreadsheets. The newest 12 are kept. Download one now and then and keep it in your Google Drive too.</p>
      {byDate.size ? <ul className="mt-3 grid gap-1.5 text-[0.9rem]" data-testid="backups">{[...byDate.entries()].map(([d, names]) => (
        <li key={d} className="flex flex-wrap items-center justify-between gap-2"><span>{day(d)}</span>
          <span className="flex gap-2">{names.sort((a, b) => b.localeCompare(a)).map((n) => <a key={n} href={`/api/admin/backups/${n}`} className="sm-btn sm-btn-line sm-btn-sm">{n.includes('orders') ? 'Orders' : 'Money'} ⇩</a>)}</span>
        </li>))}</ul>
        : <p className="mt-3 text-[0.88rem] text-ink-soft">{data ? 'No backups yet. The first one is saved on the 1st of next month, or tap Back up now.' : 'Loading…'}</p>}
      {data?.backups[0]?.at && <p className="mt-2 text-[0.78rem] text-ink-soft">Last saved {when(data.backups.reduce((a, b) => (b.at > a ? b.at : a), ''))}</p>}
      <div className="mt-4 rounded-xl bg-ivory p-3">
        <p className="text-[0.88rem]"><b>Full backup</b>: everything in the Studio Manager (orders, customers, money, designs, prices, promotions, products, settings, history) in one file. Download it before big changes and keep it in your Google Drive. Pictures, videos and receipts are stored separately and are not in this file.</p>
        <a href="/api/admin/backup/full" className="sm-btn sm-btn-primary sm-btn-sm mt-2" data-testid="full-backup">Download full backup ⇩</a>
      </div>
    </Card>
  );
}

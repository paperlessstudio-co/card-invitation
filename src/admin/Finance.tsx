// Finance: money received (confirmed only), refunds, expenses, estimated net, monthly figures and promotion savings.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, Empty, Input, Loading, PageHead, Select, Stat, day, monthName, rm, todayMyt, useApi, useSend } from './kit';

interface Fin {
  months: { month: string; revenue: number; refunds: number; expenses: number; discounts: number; orders: number; net: number }[];
  payments: { id: number; ref: string; kind: string; amount: number; received_on: string; method: string; name: string }[];
  expenses: { id: number; spent_on: string; category: string; description: string; amount: number; note: string }[];
  promotions: { name: string; orders: number; saved: number }[];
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
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title="By month" pad={false}>
          {data.months.length ? (
            <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-[0.88rem]">
              <thead><tr className="border-b border-line text-left text-[0.74rem] uppercase tracking-wider text-ink-soft"><th className="p-3">Month</th><th className="p-3 text-right">Orders</th><th className="p-3 text-right">Received</th><th className="p-3 text-right">Refunds</th><th className="p-3 text-right">Expenses</th><th className="p-3 text-right">Net</th></tr></thead>
              <tbody>{data.months.map((m) => <tr key={m.month} className="border-b border-line last:border-0"><td className="p-3">{monthName(m.month)}</td><td className="p-3 text-right">{m.orders}</td><td className="p-3 text-right">{rm(m.revenue)}</td><td className="p-3 text-right">{rm(m.refunds)}</td><td className="p-3 text-right">{rm(m.expenses)}</td><td className="p-3 text-right font-medium">{rm(m.net)}</td></tr>)}</tbody>
            </table></div>
          ) : <div className="p-4"><Empty>No money recorded yet.</Empty></div>}
        </Card>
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

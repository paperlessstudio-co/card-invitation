// Payments: receipts waiting to be checked, problems, part-payments, and every payment and refund recorded.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PAYMENT } from '../order/shared';
import { Card, Empty, Loading, PageHead, Pill, Stat, StatusPill, Tabs, day, rm, useApi, when } from './kit';
import { amountDue } from './Orders';
import type { OrderRow } from './types';

interface Fin { payments: { id: number; ref: string; kind: string; amount: number; received_on: string; method: string; note: string; name: string; design_code: string | null }[]; totals: { revenue: number; refunds: number; pending: number; pendingCount: number } }

export default function Payments() {
  const [, setParams] = useSearchParams();
  const { data, error } = useApi<{ orders: OrderRow[] }>('/api/admin/orders');
  const { data: fin } = useApi<Fin>('/api/admin/finance');
  const [tab, setTab] = useState<'verify' | 'issue' | 'partial' | 'history'>('verify');
  if (!data) return <><PageHead title="Payments" /><Loading error={error} /></>;
  const open = (ref: string) => setParams({ view: 'orders', order: ref });
  const live = data.orders.filter((o) => o.progress !== 'Cancelled');
  const lists = {
    verify: live.filter((o) => o.payment_status === PAYMENT.pending),
    issue: live.filter((o) => o.payment_status === PAYMENT.issue),
    partial: live.filter((o) => o.payment_status === PAYMENT.partial),
  };
  return (
    <>
      <PageHead title="Payments" sub="Uploading a receipt never confirms a payment. Only payments you confirm count as money received." />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="To verify" value={lists.verify.length} tone={lists.verify.length ? 'warn' : undefined} hint={rm(lists.verify.reduce((s, o) => s + (amountDue(o) ?? 0), 0)) + ' waiting'} />
        <Stat label="Payment issues" value={lists.issue.length} tone={lists.issue.length ? 'bad' : undefined} />
        <Stat label="Received (confirmed)" value={fin ? rm(fin.totals.revenue) : '…'} hint="All time" />
        <Stat label="Refunded" value={fin ? rm(fin.totals.refunds) : '…'} />
      </div>
      <div className="mb-4"><Tabs value={tab} onChange={setTab} items={[['verify', `To verify (${lists.verify.length})`], ['issue', `Issues (${lists.issue.length})`], ['partial', `Partly paid (${lists.partial.length})`], ['history', 'History']]} /></div>
      {tab !== 'history' ? (
        lists[tab].length ? (
          <ul className="grid gap-2" data-testid="payment-queue">
            {lists[tab].map((o) => (
              <li key={o.ref}><button type="button" onClick={() => open(o.ref)} className="sm-card flex w-full flex-wrap items-center justify-between gap-3 p-3.5 text-left hover:border-taupe">
                <span className="min-w-0"><span className="font-medium">{o.ref}</span> · {o.name}<span className="block text-[0.82rem] text-ink-soft">{o.type === 'custom' ? 'Custom design' : `${o.design_code} ${o.design_name}`} · updated {when(o.updated_at)}</span></span>
                <span className="flex items-center gap-2"><span className="font-serif text-[1.3rem]">{rm(amountDue(o))}</span>{o.paid > 0 && <Pill>Paid {rm(o.paid)}</Pill>}<StatusPill s={o.payment_status} /><span className="sm-btn sm-btn-primary sm-btn-sm">Check</span></span>
              </button></li>
            ))}
          </ul>
        ) : <Empty>{tab === 'verify' ? 'No receipts waiting. ✿' : 'Nothing here.'}</Empty>
      ) : (
        <Card pad={false}>
          {!fin ? <Loading /> : fin.payments.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-[0.9rem]">
                <thead><tr className="border-b border-line text-left text-[0.78rem] uppercase tracking-wider text-ink-soft"><th className="p-3">Date</th><th className="p-3">Order</th><th className="p-3">Customer</th><th className="p-3">Method</th><th className="p-3 text-right">Amount</th></tr></thead>
                <tbody>{fin.payments.map((p) => (
                  <tr key={p.id} className="border-b border-line last:border-0">
                    <td className="p-3">{day(p.received_on)}</td>
                    <td className="p-3"><button type="button" className="underline underline-offset-4" onClick={() => open(p.ref)}>{p.ref}</button></td>
                    <td className="p-3">{p.name}</td><td className="p-3 text-ink-soft">{p.method}{p.note ? ` · ${p.note}` : ''}</td>
                    <td className={`p-3 text-right ${p.kind === 'refund' ? 'text-[#8a3a1e]' : ''}`}>{p.kind === 'refund' ? '−' : ''}{rm(p.amount)}</td>
                  </tr>))}
                </tbody>
              </table>
            </div>
          ) : <div className="p-4"><Empty>No payments recorded yet.</Empty></div>}
        </Card>
      )}
    </>
  );
}

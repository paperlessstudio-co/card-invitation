// Customers: one profile per phone number (no duplicates), built from their orders, with the studio's own notes.
import { useState } from 'react';
import { threadsUrl } from '../order/shared';
import { useSearchParams } from 'react-router-dom';
import { Card, Empty, Input, Loading, PageHead, Sheet, TextArea, day, rm, useApi, useSend } from './kit';

interface Customer { phone_norm: string; name: string; phone: string; email: string; threads: string; notes?: string; orders: number; spent: number; refs: string[]; last_order: string; first_order: string }

export default function Customers() {
  const { data, error, reload } = useApi<{ customers: Customer[] }>('/api/admin/customers');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Customer | null>(null);
  if (!data) return <><PageHead title="Customers" /><Loading error={error} /></>;
  const t = q.trim().toLowerCase(), digits = t.replace(/\D/g, '');
  const list = data.customers.filter((c) => !t || c.name.toLowerCase().includes(t) || c.email.toLowerCase().includes(t) || c.threads.toLowerCase().includes(t) || (digits.length >= 3 && c.phone.replace(/\D/g, '').includes(digits)) || c.refs.some((r) => r.toLowerCase().includes(t)));
  return (
    <>
      <PageHead title="Customers" sub={`${data.customers.length} customer${data.customers.length === 1 ? '' : 's'}. One profile per phone number; spending counts confirmed payments only.`} />
      <Input label="Search" type="search" value={q} onChange={setQ} placeholder="Name, phone, email, Threads, order no." className="mb-4 max-w-md" />
      {list.length ? (
        <ul className="grid gap-2 sm:grid-cols-2" data-testid="customer-list">
          {list.map((c) => (
            <li key={c.phone_norm}><button type="button" onClick={() => setOpen(c)} className="sm-card w-full p-3.5 text-left hover:border-taupe">
              <span className="flex items-center justify-between gap-2"><span className="font-medium">{c.name}</span><span className="font-serif text-[1.2rem]">{rm(c.spent)}</span></span>
              <span className="block text-[0.84rem] text-ink-soft">{c.phone}{c.threads ? ` · ${c.threads}` : ''}</span>
              <span className="block text-[0.8rem] text-ink-soft">{c.orders} order{c.orders === 1 ? '' : 's'} · last {day(c.last_order.slice(0, 10))}</span>
            </button></li>
          ))}
        </ul>
      ) : <Empty>{data.customers.length ? 'No customers match.' : 'Customers appear here after their first order.'}</Empty>}
      {open && <CustomerSheet key={open.phone_norm} c={open} onClose={() => setOpen(null)} onSaved={() => { reload(); setOpen(null); }} />}
    </>
  );
}

function CustomerSheet({ c, onClose, onSaved }: { c: Customer; onClose: () => void; onSaved: () => void }) {
  const send = useSend();
  const [, setParams] = useSearchParams();
  const [f, setF] = useState({ name: c.name, email: c.email, threads: c.threads, notes: c.notes ?? '' });
  return (
    <Sheet open onClose={onClose} title={c.name} footer={<div className="flex justify-end"><button type="button" className="sm-btn sm-btn-primary" onClick={async () => { if (await send(`/api/admin/customers/${c.phone_norm}`, f, 'Customer saved ✓')) onSaved(); }}>Save</button></div>}>
      <div className="mb-5 grid grid-cols-3 gap-2 text-center">
        <p className="rounded-xl bg-ivory p-2"><span className="block text-[0.7rem] uppercase tracking-wider text-ink-soft">Orders</span><span className="font-serif text-[1.3rem]">{c.orders}</span></p>
        <p className="rounded-xl bg-ivory p-2"><span className="block text-[0.7rem] uppercase tracking-wider text-ink-soft">Spent</span><span className="font-serif text-[1.3rem]">{rm(c.spent)}</span></p>
        <p className="rounded-xl bg-ivory p-2"><span className="block text-[0.7rem] uppercase tracking-wider text-ink-soft">Last order</span><span className="text-[0.92rem]">{day(c.last_order.slice(0, 10))}</span></p>
      </div>
      <div className="grid gap-3">
        <Input label="Name" value={f.name} onChange={(v) => setF({ ...f, name: v })} />
        <div><p className="sm-label">Phone</p><p className="rounded-xl bg-ivory px-3 py-2.5">{c.phone}</p><p className="mt-1 text-[0.8rem] text-ink-soft">The phone number identifies the customer. If it was typed wrongly, correct it on the order.</p></div>
        <Input label="Email" value={f.email} onChange={(v) => setF({ ...f, email: v })} inputMode="email" />
        <Input label="Threads username" value={f.threads} onChange={(v) => setF({ ...f, threads: v })} />
        {c.threads && <a href={threadsUrl(c.threads)} target="_blank" rel="noopener noreferrer" className="sm-btn sm-btn-soft sm-btn-sm justify-self-start">Open {c.threads} on Threads ↗</a>}
        <TextArea label="Notes (private)" value={f.notes} onChange={(v) => setF({ ...f, notes: v })} rows={4} />
      </div>
      <Card title="Orders" className="mt-5">
        <ul className="grid gap-1">{[...c.refs].reverse().map((r) => <li key={r}><button type="button" className="underline underline-offset-4" onClick={() => setParams({ view: 'orders', order: r })}>{r}</button></li>)}</ul>
      </Card>
    </Sheet>
  );
}

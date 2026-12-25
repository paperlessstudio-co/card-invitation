// Orders: the list (search, filters, sort) and one order's page (details, payment, progress, revisions, delivery,
// files, messages, history). Nothing here sends anything to the customer: messages are copied and sent on Threads.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { collections } from '../data/collections';
import { cx } from '../lib/util';
import { ApiError, fileSize, get } from '../order/api';
import { ProductionCard } from './Production';
import { CANCELLED_STAGE, CUSTOMER_STAGE, EVENT_TYPES, ITEM_STAGES, PAYMENT, PROGRESS, REQUEST_STATUSES, isCoupleEvent, stagesFor, type Progress } from '../order/shared';
import { GUEST_TEMPLATES, fillTemplate, guestValues, type Template } from '../order/templates';
import { Card, CopyBtn, Empty, Input, Loading, PageHead, Pill, Select, Sheet, StatusPill, Tabs, TextArea, day, dayLong, rm, todayMyt, useApi, useSend, useToast, when } from './kit';
import type { OrderDetail, OrderItem, OrderRow } from './types';
import { PRODUCT_FIELDS } from '../data/products';

const IN_WORK = ['Payment Confirmed', 'In Design', 'Draft Sent', 'Awaiting Customer Approval', 'Revision'];
export const FILTERS: { id: string; label: string; test: (o: OrderRow) => boolean }[] = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'new', label: 'New', test: (o) => o.is_new },
  { id: 'verify', label: 'Payment to verify', test: (o) => o.payment_status === PAYMENT.pending && o.progress !== 'Cancelled' },
  { id: 'unpaid', label: 'Awaiting payment', test: (o) => o.type === 'catalogue' && o.payment_status === PAYMENT.awaiting && o.progress !== 'Cancelled' },
  { id: 'quote', label: 'Quotation needed', test: (o) => o.type === 'custom' && o.progress === 'Quotation Pending' },
  { id: 'custom', label: 'Custom requests', test: (o) => o.type === 'custom' },
  { id: 'work', label: 'In progress', test: (o) => IN_WORK.includes(o.progress) },
  { id: 'approval', label: 'Awaiting approval', test: (o) => o.progress === 'Awaiting Customer Approval' || o.progress === 'Draft Sent' },
  { id: 'done', label: 'Completed', test: (o) => o.progress === 'Completed' || o.progress === 'Delivered' },
  { id: 'issue', label: 'Payment issue', test: (o) => o.payment_status === PAYMENT.issue },
  { id: 'cancelled', label: 'Cancelled', test: (o) => o.progress === 'Cancelled' },
];
export const amountDue = (o: Pick<OrderRow, 'type' | 'quote_amount' | 'total'>) => (o.type === 'custom' ? o.quote_amount : o.total);
export const priceOf = (o: OrderRow) => (o.type === 'custom' ? (o.quote_amount != null ? rm(o.quote_amount) : `from ${rm(o.estimate ?? 0)}`) : rm(o.total));
export const trackLink = (ref: string) => `${window.location.origin}/order/track?ref=${ref}`;
export const paymentReminder = (name: string, ref: string, amount: number | null) =>
  `Hi ${name.split(' ')[0]}! Your order ${ref} is waiting for payment of ${amount != null ? rm(amount) : ''}. Please pay with our DuitNow QR and upload your receipt on Track Order:\n${trackLink(ref)}\n\nIf the upload doesn't work, you can send the receipt to us here with your order number.`;
const due = (o: OrderRow) => o.deadline || o.need_by;
const categoryOf = (code: string | null) => { const p = code?.match(/^[A-Z]+/)?.[0]; return collections.find((c) => c.code === p)?.slug ?? ''; };

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const ref = params.get('order');
  if (ref) return <OrderPage key={ref} ref_={ref} onBack={() => { const p = new URLSearchParams(params); p.delete('order'); p.set('view', 'orders'); setParams(p); }} />;
  return <OrderList />;
}

/* ================= list ================= */

function OrderList() {
  const [params, setParams] = useSearchParams();
  const { data, error } = useApi<{ orders: OrderRow[] }>('/api/admin/orders');
  const [q, setQ] = useState('');
  const filter = params.get('f') || 'all';
  const [status, setStatus] = useState('');
  const [cat, setCat] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState<'new' | 'old' | 'deadline'>('new');
  const [more, setMore] = useState(false);
  const setFilter = (f: string) => { const p = new URLSearchParams(params); p.set('view', 'orders'); if (f === 'all') p.delete('f'); else p.set('f', f); setParams(p, { replace: true }); };

  const shown = useMemo(() => {
    if (!data) return [];
    const t = q.trim().toLowerCase(), digits = t.replace(/\D/g, '');
    const test = FILTERS.find((f) => f.id === filter)?.test ?? (() => true);
    const list = data.orders.filter((o) => test(o) && (!status || o.progress === status) && (!cat || (cat === 'custom' ? o.type === 'custom' : categoryOf(o.design_code) === cat))
      && (!from || o.submitted_at.slice(0, 10) >= from) && (!to || o.submitted_at.slice(0, 10) <= to)
      && (!t || o.ref.toLowerCase().includes(t) || o.name.toLowerCase().includes(t) || (o.design_code ?? '').toLowerCase().includes(t) || (o.design_name ?? '').toLowerCase().includes(t)
        || o.event_names.toLowerCase().includes(t) || (digits.length >= 3 && o.phone.replace(/\D/g, '').includes(digits))));
    return list.sort((a, b) => sort === 'old' ? a.submitted_at.localeCompare(b.submitted_at) : sort === 'deadline' ? (due(a) || '9').localeCompare(due(b) || '9') : b.submitted_at.localeCompare(a.submitted_at));
  }, [data, q, filter, status, cat, from, to, sort]);

  const today = todayMyt();
  return (
    <>
      <PageHead title="Orders" sub="Every order and custom request. Tap one to open it." actions={<a href="/api/admin/export.csv" className="sm-btn sm-btn-line">Export CSV</a>} />
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end gap-2">
          <Input label="Search" value={q} onChange={setQ} placeholder="Order no., name, phone, design…" className="min-w-[220px] flex-1" type="search" />
          <Select label="Sort" value={sort} onChange={(v) => setSort(v as 'new')} options={[['new', 'Newest first'], ['old', 'Oldest first'], ['deadline', 'Deadline soonest']]} className="w-44" />
          <button type="button" className="sm-btn sm-btn-line" onClick={() => setMore(!more)} aria-expanded={more}>{more ? 'Fewer filters' : 'More filters'}</button>
        </div>
        {more && (
          <div className="grid gap-3 rounded-2xl bg-ivory p-3 sm:grid-cols-4">
            <Select label="Status" value={status} onChange={setStatus} options={[['', 'Any status'], ...PROGRESS.map((p) => p as string)]} />
            <Select label="Category" value={cat} onChange={setCat} options={[['', 'Any category'], ...collections.map((c) => [c.slug, c.name] as [string, string]), ['custom', 'Custom design']]} />
            <Input label="Placed from" type="date" value={from} onChange={setFrom} />
            <Input label="Placed until" type="date" value={to} onChange={setTo} />
          </div>
        )}
        <div className="flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Filter orders">
          {FILTERS.map((f) => {
            const n = data ? data.orders.filter(f.test).length : 0;
            return <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={cx('sm-btn sm-btn-sm shrink-0', filter === f.id ? 'sm-btn-primary' : 'sm-btn-line')}>{f.label}{f.id !== 'all' && n > 0 ? ` (${n})` : ''}</button>;
          })}
        </div>
      </div>

      {!data ? <Loading error={error} /> : shown.length === 0 ? (
        <div className="mt-6"><Empty>{data.orders.length ? 'No orders match.' : 'No orders yet. New orders appear here as soon as customers submit them.'}</Empty></div>
      ) : (
        <ul className="mt-4 grid gap-2" data-testid="order-list">
          {shown.map((o) => {
            const late = !['Completed', 'Delivered', 'Cancelled'].includes(o.progress) && due(o) && due(o) < today;
            return (
              <li key={o.ref}>
                <button type="button" onClick={() => setParams({ view: 'orders', order: o.ref })} className={cx('sm-card grid w-full gap-1 p-3.5 text-left transition hover:border-taupe sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-center sm:gap-4', o.is_new && '!border-[#c9973a]')}>
                  <span>
                    <span className="font-medium tracking-wide">{o.ref}</span> {o.is_new && <Pill tone="warn">New</Pill>} {o.express && <Pill tone="bad">⚡ Express</Pill>}
                    <span className="block text-[0.78rem] text-ink-soft">{when(o.submitted_at)}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate">{o.name} <span className="text-ink-soft">· {o.phone}</span></span>
                    <span className="block truncate text-[0.86rem] text-ink-soft">{o.type === 'custom' ? <><Pill tone="dark" className="mr-1">CUSTOM</Pill>{o.package}</> : `${o.design_code} ${o.design_name} · ${o.package}`}{o.addons.length ? ` + ${o.addons.join(', ')}` : ''}</span>
                    {due(o) && <span className={cx('block text-[0.78rem]', late ? 'text-[#8a3a1e]' : 'text-ink-soft')}>{late ? 'Overdue · ' : 'Due '}{day(due(o))}{o.event_date ? ` · event ${day(o.event_date)}` : ''}</span>}
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                    <span className="mr-1 font-serif text-[1.25rem]">{priceOf(o)}</span>
                    {o.discount > 0 && <Pill tone="info">Promo</Pill>}
                    <StatusPill s={o.payment_status} />
                    <Pill tone={o.stage === CANCELLED_STAGE ? 'bad' : 'plain'} className="!bg-white">{o.stage}</Pill>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/* ================= one order ================= */

type Act = (path: string, body: unknown, done: string) => Promise<boolean>;

function OrderPage({ ref_, onBack }: { ref_: string; onBack: () => void }) {
  const { data: loaded, error } = useApi<OrderDetail>(`/api/admin/orders/${encodeURIComponent(ref_)}`);
  const [d, setD] = useState<OrderDetail | null>(null);
  const [edit, setEdit] = useState(false);
  const send = useSend();
  useEffect(() => { if (loaded) setD(loaded); }, [loaded]);
  const reload = useCallback(() => { get<OrderDetail>(`/api/admin/orders/${encodeURIComponent(ref_)}`).then(setD).catch(() => {}); }, [ref_]);
  const act: Act = async (path, body, done) => { const r = await send<OrderDetail>(`/api/admin/orders/${ref_}/${path}`, body as Record<string, unknown>, done); if (r) setD(r); return !!r; };

  const back = <button type="button" onClick={onBack} className="sm-btn sm-btn-soft sm-btn-sm mb-3">← All orders</button>;
  if (!d) return <>{back}<Loading error={error} /></>;
  const o = d.order, ev = o.event, custom = o.type === 'custom';
  const hello = `Hi ${o.name.split(' ')[0]}!`;
  return (
    <>
      {back}
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-serif text-[2.3rem] leading-none" data-testid="detail-ref">{o.ref}</h1>
        {custom ? <Pill tone="dark" className="!text-[0.8rem] tracking-[0.12em]">CUSTOM ORDER · manual production</Pill> : <Pill tone="info" className="!text-[0.8rem]">Standard catalogue order</Pill>}
        {o.source === 'studio' && <Pill tone="plain">Recorded by you</Pill>}
        {o.express && <Pill tone="bad" className="!text-[0.8rem]">⚡ Express · draft in 24 hours</Pill>}
        <StatusPill s={o.payment_status} /><StatusPill s={o.progress} />
      </div>
      <p className="mt-1 text-[0.86rem] text-ink-soft">Received {when(o.submitted_at)} · Customer sees “{CUSTOMER_STAGE[o.progress as Progress] ?? o.progress}” on Track Order</p>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="grid content-start gap-4">
          <Card title="Customer" action={<button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => setEdit(true)}>Edit details</button>}>
            <Rows rows={[['Name', o.name], ['Phone', <a key="p" href={`tel:${o.phone.replace(/[^\d+]/g, '')}`} className="underline underline-offset-4">{o.phone}</a>],
              ['Email', o.email && <a key="e" href={`mailto:${o.email}`} className="underline underline-offset-4">{o.email}</a>],
              ['Threads', o.threads && <a key="t" href={`https://www.threads.com/@${o.threads.replace(/^@/, '')}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{o.threads}</a>],
              ['Customer notes', d.customer?.notes]]} />
          </Card>
          <Card title={custom ? 'Custom request' : 'Order & price'}>
            <Rows rows={[
              ...(custom ? [['Idea', o.custom?.desc], ['Theme', o.custom?.theme], ['Colours', o.custom?.palette]] : [['Design', `${o.design_code} · ${o.design_name}`], ['Colour theme', o.colour]]).map(([k, v]) => [k as string, (v ?? '') as ReactNode] as [string, ReactNode]),
              ['Package', o.package], ['Add-ons', o.addons.join(', ') || 'None'],
              ['Price lines', o.price_lines.map((l) => `${l.label} ${rm(l.amount)}`).join('\n')],
              ['Original price', o.original_total != null && o.discount > 0 ? rm(o.original_total) : ''],
              ['Promotion', o.promotions.length ? o.promotions.map((p) => `${p.name} (−${rm(p.saved)})`).join(', ') : ''],
              [custom ? 'Agreed price' : 'Final agreed price', <b key="t" className="font-medium">{custom ? (o.quote_amount != null ? rm(o.quote_amount) : `from ${rm(o.estimate ?? 0)} (no quotation yet)`) : rm(o.total)}</b>],
            ]} />
            <p className="mt-2 text-[0.78rem] text-ink-soft">This price was saved when the order was placed. Later price or promotion changes never change it.</p>
          </Card>
          {d.items.length > 0 && <ItemsCard d={d} act={act} />}
          {(o.package_id !== 'products' || custom) && <Card title="Invitation details" action={<button type="button" className="sm-btn sm-btn-line sm-btn-sm" onClick={() => setEdit(true)}>Edit</button>}>
            <Rows rows={[['Event', ev.type], ...(isCoupleEvent(ev.type) ? [['Bride', ev.bride], ['Groom', ev.groom], ['Bride’s parents', ev.bp], ['Groom’s parents', ev.gp]] : [['Name', ev.main]]) as [string, string][],
              ['Date', dayLong(ev.date)], ['Time', ev.time], ['Venue', ev.venue], ['Wording', ev.wording], ['Colour notes', ev.colours], ['Music', ev.music],
              ['Needed by', <b key="n" className="font-medium">{day(o.need_by)}</b>], ['Delivery deadline', o.deadline ? day(o.deadline) : ''], ['Draft due', o.draft_due ? day(o.draft_due) : '']]} />
            <CopyBtn className="mt-4" label="Copy all details" text={[`${o.ref}${custom ? ' (custom)' : ` · ${o.design_code} ${o.design_name}`}${o.colour ? ` · ${o.colour}` : ''}`, `Package: ${o.package}${o.addons.length ? ' + ' + o.addons.join(', ') : ''}`,
              `Event: ${ev.type}`, isCoupleEvent(ev.type) ? `Bride: ${ev.bride}${ev.bp ? ` (${ev.bp})` : ''}\nGroom: ${ev.groom}${ev.gp ? ` (${ev.gp})` : ''}` : `Name: ${ev.main}`,
              `Date: ${day(ev.date)}`, `Time: ${ev.time}`, `Venue: ${ev.venue}`, ev.wording && `Wording:\n${ev.wording}`, ev.colours && `Colours: ${ev.colours}`, ev.music && `Music: ${ev.music}`, `Needed by: ${day(o.need_by)}`].filter(Boolean).join('\n')} />
          </Card>}
          {o.package_id === 'products' && o.need_by && <Card title="Needed by"><p className="font-medium">{day(o.need_by)}</p></Card>}
          {!custom && o.package_id !== 'products' && <ProductionCard ref_={o.ref} onOrderChanged={reload} />}
          <FilesCard d={d} setD={setD} />
          <DeliveryCard d={d} act={act} />
          <HistoryCard d={d} act={act} />
        </div>
        <div className="order-first grid content-start gap-4 lg:order-none">
          <WorkflowCard d={d} act={act} />
          {custom && <QuoteCard d={d} act={act} hello={hello} />}
          <PaymentCard d={d} act={act} />
          <ProgressCard d={d} act={act} />
          <RevisionCard d={d} act={act} />
          <MessagesCard d={d} act={act} />
          <NotesCard d={d} act={act} />
        </div>
      </div>
      {edit && <EditDetails d={d} onClose={() => setEdit(false)} act={act} />}
    </>
  );
}

function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="grid grid-cols-[36%_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[0.93rem]">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="contents"><dt className="text-ink-soft">{k}</dt><dd className="whitespace-pre-line break-words">{v}</dd></div>)}</dl>;
}

/* ---------------- payment ---------------- */

function PaymentCard({ d, act }: { d: OrderDetail; act: Act }) {
  const o = d.order;
  const amount = amountDue(o);
  const paid = d.payments.reduce((s, p) => s + (p.kind === 'refund' ? -p.amount : p.amount), 0);
  const balance = amount != null ? Math.round((amount - paid) * 100) / 100 : null;
  const receipts = d.files.filter((f) => f.kind === 'receipt');
  const [amt, setAmt] = useState(balance && balance > 0 ? String(balance) : '');
  const [on, setOn] = useState(todayMyt());
  const [method, setMethod] = useState('DuitNow QR');
  const [note, setNote] = useState('');
  const reset = (ok: boolean) => { if (ok) setNote(''); };
  const body = (status: string) => ({ status, note, amount: amt, receivedOn: on, method });
  return (
    <Card title="Payment" className={o.payment_status === PAYMENT.pending ? '!border-[#e2c98f]' : ''}>
      <div className="grid grid-cols-3 gap-2 text-center">
        <p className="rounded-xl bg-ivory p-2"><span className="block text-[0.7rem] uppercase tracking-wider text-ink-soft">Due</span><span className="font-serif text-[1.3rem]">{amount != null ? rm(amount) : '—'}</span></p>
        <p className="rounded-xl bg-ivory p-2"><span className="block text-[0.7rem] uppercase tracking-wider text-ink-soft">Received</span><span className="font-serif text-[1.3rem]">{rm(Math.round(paid * 100) / 100)}</span></p>
        <p className="rounded-xl bg-ivory p-2"><span className="block text-[0.7rem] uppercase tracking-wider text-ink-soft">Balance</span><span className="font-serif text-[1.3rem]">{balance != null ? rm(Math.max(0, balance)) : '—'}</span></p>
      </div>
      <p className="mt-3 text-[0.92rem]">Status: <StatusPill s={o.payment_status} /></p>
      {o.payment_status !== PAYMENT.notRequired ? (
        <>
          {receipts.length > 0 ? <div className="mt-3 flex gap-2 overflow-x-auto">
            {receipts.map((f) => <a key={f.id} href={`/api/admin/files/${f.id}`} target="_blank" rel="noopener" className="block h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-line bg-ivory">
              {f.mime === 'application/pdf' ? <span className="grid size-full place-items-center text-[0.75rem]">PDF</span> : <img src={`/api/admin/files/${f.id}`} alt={f.name} className="size-full object-cover" />}</a>)}
          </div> : <p className="mt-3 text-[0.86rem]"><b>No receipt uploaded yet.</b> The customer can pay and upload it on Track Order.</p>}
          <p className="mt-3 rounded-xl bg-[#f7ebd2] px-3 py-2 text-[0.84rem] text-[#5f4510]">{receipts.length > 0 ? 'A receipt is not proof of payment. ' : 'Only confirm if the customer paid (e.g. sent the receipt on Threads). '}Open your bank app and check that <b>{amount != null ? rm(amount) : 'the amount'}</b> really arrived before confirming.</p>
          {o.payment_status === PAYMENT.awaiting && <CopyBtn className="mt-3" label="Copy payment reminder" text={paymentReminder(o.name, o.ref, amount)} />}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Input label="Amount received" prefix="RM" inputMode="decimal" value={amt} onChange={setAmt} />
            <Input label="Date received" type="date" value={on} onChange={setOn} />
            <Input label="Method" value={method} onChange={setMethod} />
            <Input label="Note (optional)" value={note} onChange={setNote} />
          </div>
          {amt && amount != null && Number(amt) !== balance && Number(amt) > 0 && <p className="mt-2 text-[0.82rem] text-[#8a3a1e]">This is {Number(amt) < (balance ?? 0) ? 'less' : 'more'} than the balance ({rm(balance)}). Use “Partially paid” if only part arrived.</p>}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" disabled={o.payment_status === PAYMENT.confirmed} className="sm-btn sm-btn-primary !px-2" onClick={() => window.confirm(`Approve this payment? Only if ${amt ? 'RM' + amt : amount != null ? rm(amount) : 'the payment'} for ${o.ref} really arrived in your account.`) && act('payment', body('confirmed'), 'Payment approved.').then(reset)}>Approve payment</button>
            <button type="button" disabled={o.payment_status === PAYMENT.confirmed} className="sm-btn sm-btn-danger !px-2" onClick={() => {
              const why = note.trim() || window.prompt('Why is the payment rejected? (e.g. amount not received, wrong amount, unreadable receipt)')?.trim();
              if (why) act('payment', { ...body('issue'), note: why }, 'Payment rejected (Payment Issue). Tell the customer what’s wrong; they can upload a new receipt on Track Order.').then(reset);
            }}>Reject payment</button>
            <button type="button" className="sm-btn sm-btn-line !px-2" onClick={() => act('payment', body('partial'), 'Recorded as partially paid.').then(reset)}>Partially paid</button>
            <button type="button" disabled={paid <= 0} className="sm-btn sm-btn-danger !px-2" onClick={() => window.confirm(`Record a refund of ${amt ? 'RM' + amt : rm(paid)} for ${o.ref}?`) && act('payment', body('refunded'), 'Refund recorded.').then(reset)}>Refund</button>
          </div>
        </>
      ) : <p className="mt-2 text-[0.86rem] text-ink-soft">No payment yet. The customer pays after approving the quotation.</p>}
      {o.payment_status === PAYMENT.confirmed && o.progress !== 'Cancelled' && (
        <div className="mt-4 rounded-xl border border-[#cfe0cf] bg-[#eef5ee] p-3" data-testid="receipt-card">
          <p className="text-[0.9rem]"><b className="font-medium">Receipt {o.receipt_no ?? ''}</b> <span className="text-ink-soft">· the customer can download it on Track Order.</span></p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <a href={`/api/admin/orders/${o.ref}/receipt`} target="_blank" rel="noopener" className="sm-btn sm-btn-line !px-2 text-center">Open receipt (PDF)</a>
            <a href={`/api/admin/orders/${o.ref}/receipt?download=1`} className="sm-btn sm-btn-line !px-2 text-center">Download</a>
          </div>
          <p className="mt-2 text-[0.78rem] text-ink-soft">If the customer can’t find it, download it here and send it to them on Threads.</p>
        </div>
      )}
      {d.payments.length > 0 && (
        <div className="mt-4 border-t border-line pt-3">
          <p className="text-[0.82rem] text-ink-soft">Payment history</p>
          <ul className="mt-1 grid gap-1 text-[0.88rem]">{d.payments.map((p) => <li key={p.id} className="flex justify-between gap-2"><span>{day(p.received_on)} · {p.method}{p.note ? ` · ${p.note}` : ''}</span><span className={p.kind === 'refund' ? 'text-[#8a3a1e]' : ''}>{p.kind === 'refund' ? '−' : ''}{rm(p.amount)}</span></li>)}</ul>
        </div>
      )}
    </Card>
  );
}

/* ---------------- progress & revisions ---------------- */

function ProgressCard({ d, act }: { d: OrderDetail; act: Act }) {
  const o = d.order;
  const [p, setP] = useState(o.progress);
  const [note, setNote] = useState('');
  useEffect(() => setP(o.progress), [o.progress]);
  const options = o.type === 'custom' ? PROGRESS : PROGRESS.filter((x) => !x.startsWith('Quotation'));
  return (
    <Card title="Customer-facing status (Track Order)">
      <p className="mb-2 text-[0.8rem] text-ink-soft">What the customer sees on Track Order. Most changes happen by themselves; use this for Cancelled or a correction.</p>
      <Select label="Status" value={p} onChange={setP} options={options.map((x) => x as string)} />
      <Input className="mt-3" label="Note for the history (optional, private)" value={note} onChange={setNote} />
      {p !== o.progress && ['In Design', 'Draft Sent', 'Completed', 'Delivered'].includes(p) && o.payment_status !== PAYMENT.confirmed && <p className="mt-2 text-[0.84rem] text-[#8a3a1e]">Payment isn’t confirmed on this order yet.</p>}
      <button type="button" disabled={p === o.progress} className="sm-btn sm-btn-primary mt-3 w-full" onClick={() => (p !== 'Cancelled' || window.confirm('Cancel this order?')) && act('progress', { progress: p, note }, `Progress updated to ${p}.`).then((ok) => ok && setNote(''))}>Update progress</button>
    </Card>
  );
}

/** The studio's workflow track (standard and custom orders have separate tracks), with when each stage was reached. */
function WorkflowCard({ d, act }: { d: OrderDetail; act: Act }) {
  const o = d.order;
  const stages = stagesFor(o.type);
  const current = o.stage ?? '';
  const reached = new Map<string, string>();
  for (const e of d.events) if (e.kind === 'stage' && e.value && !reached.has(e.value)) reached.set(e.value, e.at);
  const idx = stages.indexOf(current);
  const [pick, setPick] = useState('');
  const [note, setNote] = useState('');
  const manualOptions = stages.filter((s) => s !== 'Generating Draft');
  return (
    <Card title="Workflow" className="!border-taupe" action={<Pill tone={current === CANCELLED_STAGE ? 'bad' : 'dark'} className="!text-[0.78rem]">{current || '—'}</Pill>}>
      <ol className="grid gap-1 text-[0.88rem]" data-testid="workflow">
        {stages.map((s, i) => {
          const done = idx >= 0 && i < idx, now = i === idx;
          const skipped = done && !reached.has(s);
          return (
            <li key={s} className={cx('flex items-baseline gap-2', now ? 'font-medium text-ink' : done ? 'text-ink' : 'text-taupe')} data-stage={s} aria-current={now ? 'step' : undefined}>
              <span aria-hidden className={cx('w-4 shrink-0 text-center', now && 'text-[#b0532f]')}>{now ? '●' : done ? '✓' : '○'}</span>
              <span className="flex-1">{i + 1}. {s}</span>
              {reached.has(s) && <span className="shrink-0 text-[0.74rem] text-ink-soft">{when(reached.get(s))}</span>}
              {skipped && <span className="shrink-0 text-[0.74rem] text-taupe">—</span>}
            </li>
          );
        })}
        {current === CANCELLED_STAGE && <li className="font-medium text-[#8a3a1e]">✕ Cancelled</li>}
      </ol>
      {o.type === 'custom' && <p className="mt-3 rounded-xl bg-ivory px-3 py-2 text-[0.8rem] text-ink-soft"><b className="font-medium text-ink">Custom order:</b> made by you by hand. AI generation never runs for custom orders. Upload your drafts and final files under Files.</p>}
      <details className="mt-3 rounded-xl border border-line p-3">
        <summary className="cursor-pointer text-[0.86rem]">Set the stage by hand{o.stage_manual ? ' · set by hand now' : ''}</summary>
        <p className="mt-2 text-[0.78rem] text-ink-soft">The stage normally moves by itself when you approve a payment, upload files, record a draft, a revision, the approval or the Drive link. A stage you set by hand stays until the next of those changes. It is not shown to the customer.</p>
        <Select className="mt-2" label="Stage" value={pick} onChange={setPick} options={[['', 'Choose…'], ...manualOptions.map((x) => x as string)]} />
        <Input className="mt-2" label="Note (optional, private)" value={note} onChange={setNote} />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" disabled={!pick || pick === current} className="sm-btn sm-btn-primary !px-2" onClick={() => act('stage', { stage: pick, note }, `Workflow: ${pick}.`).then((ok) => ok && (setPick(''), setNote('')))}>Set stage</button>
          <button type="button" disabled={!o.stage_manual} className="sm-btn sm-btn-line !px-2" onClick={() => act('stage', { stage: '', note }, 'Workflow back to automatic.')}>Automatic</button>
        </div>
      </details>
    </Card>
  );
}

function RevisionCard({ d, act }: { d: OrderDetail; act: Act }) {
  const o = d.order;
  const [text, setText] = useState('');
  const [link, setLink] = useState(o.delivery?.links?.draft ?? '');
  const hasFiles = d.files.some((f) => f.kind === 'draft');
  const sendLabel = o.draft_sent_at ? 'Send updated draft' : 'Send draft';
  const used = o.revisions_used ?? 0, inc = o.included_revisions ?? 2, left = Math.max(0, inc - used);
  return (
    <Card title="Draft, approval & revisions">
      <ol className="grid gap-1 text-[0.88rem]">
        <li>{o.draft_sent_at ? '✓' : '○'} First draft sent {o.draft_sent_at ? `· ${when(o.draft_sent_at)}` : ''}</li>
        <li>{used ? '✓' : '○'} Minor revisions: <b>{used}</b> used of {inc} included · {left} left</li>
        <li>{o.final_approved_at ? '✓' : '○'} Customer approved {o.final_approved_at ? `· ${when(o.final_approved_at)}` : ''}</li>
      </ol>
      {used > inc && <p className="mt-2 rounded-xl bg-[#f7ebd2] px-3 py-2 text-[0.82rem] text-[#5f4510]">{used - inc} revision(s) beyond the included {inc}. Nothing is charged automatically; agree any extra with the customer yourself.</p>}
      {o.revisions.length > 0 && <ul className="mt-2 grid gap-1 text-[0.84rem] text-ink-soft">{o.revisions.map((r, i) => <li key={i}>#{i + 1} · {when(r.at)}{r.by === 'customer' ? ' · from Track Order' : ''} · {r.text}</li>)}</ul>}
      <p className="mt-2 rounded-xl bg-ivory px-3 py-2 text-[0.8rem] text-ink-soft">Paste the draft link and tap <b className="font-medium">{sendLabel}</b>: the customer gets an <b className="font-medium">Open your draft</b> button on Track Order, with Approve and Request changes. Files under <b className="font-medium">Files → Drafts</b> show there too, if you upload any. Their answer shows here and on your phone. They have <b className="font-medium">3 days</b> to reply; no reply = approved.</p>
      <div className="mt-3 grid gap-2">
        <Input label="Draft link" value={link} onChange={setLink} placeholder="https://" inputMode="text" help="Google Drive: set sharing to “Anyone with the link → Viewer”, or the customer can’t open it." />
        <button type="button" disabled={!link.trim() && !hasFiles} className="sm-btn sm-btn-primary" onClick={() => act('revision', { action: 'draft-sent', link: link.trim() }, 'Draft is on the customer’s Track Order.')}>{sendLabel}</button>
        <TextArea label="Customer asked to change…" value={text} onChange={setText} rows={2} />
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={!text.trim()} className="sm-btn sm-btn-line !px-2" onClick={() => act('revision', { action: 'request', text }, 'Revision request recorded.').then((ok) => ok && setText(''))}>Add revision</button>
          <button type="button" disabled={!used} className="sm-btn sm-btn-soft !px-2" onClick={() => window.confirm('Remove the last revision request (entered by mistake)?') && act('revision', { action: 'undo-request' }, 'Last revision removed.')}>Undo last</button>
        </div>
        <button type="button" disabled={!!o.final_approved_at} className="sm-btn sm-btn-primary" onClick={() => act('revision', { action: 'approved' }, 'Customer approval recorded.')}>Customer approved the final</button>
      </div>
    </Card>
  );
}

/* ---------------- quotation (custom) ---------------- */

function QuoteCard({ d, act, hello }: { d: OrderDetail; act: Act; hello: string }) {
  const o = d.order;
  const [amount, setAmount] = useState(o.quote_amount ? String(o.quote_amount) : String(o.estimate ?? ''));
  const [note, setNote] = useState(o.quote_note ?? '');
  const approved = o.quote_status === 'approved';
  const expired = !!o.quote_valid_until && o.quote_valid_until < new Date().toISOString();
  const message = o.quote_amount ? `${hello} Your quotation for custom invitation ${o.ref} is ${rm(o.quote_amount)}.${o.quote_note ? ` ${o.quote_note}` : ''} It's valid until ${when(o.quote_valid_until)}.\n\nTo approve and pay, open Track Order with your order number and phone number (you can also download the quotation as a PDF there):\n${trackLink(o.ref)}` : '';
  return (
    <Card title="Quotation" className="!border-taupe">
      <Select label="Request stage" value={o.request_status ?? 'New Request'} onChange={(v) => (v !== 'Rejected' || window.confirm('Reject this request? The order is cancelled.')) && act('request-status', { status: v }, `Stage: ${v}.`)} options={REQUEST_STATUSES.map((s) => s as string)} />
      <p className="mt-3 text-[0.9rem]">Estimate from their choices: <b className="font-medium">from {rm(o.estimate ?? 0)}</b> <span className="text-ink-soft">(RSVP not included in the starting price)</span></p>
      {o.quote_status && <p className="mt-1 text-[0.9rem]">Quotation: <b className="font-medium">{approved ? `Approved · ${rm(o.quote_amount)}` : expired ? `Expired · ${rm(o.quote_amount)}` : `Sent · ${rm(o.quote_amount)}, valid until ${when(o.quote_valid_until)}`}</b></p>}
      {!approved && (
        <form className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); act('quote', { amount: Number(amount), note }, `Quotation RM${amount} saved. Now send it to the customer (copy the message below).`); }}>
          <Input label="Quotation amount (RM)" inputMode="numeric" value={amount} onChange={(v) => setAmount(v.replace(/\D/g, ''))} />
          <TextArea label="What’s included (shown to the customer)" value={note} onChange={setNote} rows={3} placeholder="e.g. Custom Digital Invitation Bundle with 2 illustrated pages + RSVP" />
          <button type="submit" disabled={!amount} className="sm-btn sm-btn-primary w-full">{o.quote_status ? 'Update quotation' : 'Set quotation'}</button>
          <p className="text-[0.78rem] text-ink-soft">Valid 3 days from when you save it. The customer approves it on Track Order.</p>
        </form>
      )}
      {message && !approved && <div className="mt-3 border-t border-line pt-3"><CopyBtn label="Copy quotation message" text={message} /></div>}
      {o.quote_status === 'sent' && !expired && <button type="button" className="sm-btn sm-btn-line mt-3 w-full" onClick={() => window.confirm('Mark this quotation as approved by the customer (e.g. they approved on Threads)?') && act('quote-approve', {}, 'Quotation marked approved. Customer can now pay on Track Order.')}>Customer approved on Threads</button>}
      {(o.quote_status === 'sent' || approved) && o.quote_amount != null && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <a href={`/api/admin/orders/${o.ref}/quotation`} target="_blank" rel="noopener" className="sm-btn sm-btn-line !px-2 text-center">Open quotation (PDF)</a>
          <a href={`/api/admin/orders/${o.ref}/quotation?download=1`} className="sm-btn sm-btn-line !px-2 text-center">Download</a>
        </div>
      )}
      {approved && <p className="mt-3 text-[0.84rem] text-ink-soft">Approved. Once you confirm the payment, this request becomes an order automatically (no need to enter anything again).</p>}
    </Card>
  );
}

/* ---------------- files & delivery ---------------- */

function FilesCard({ d, setD }: { d: OrderDetail; setD: (x: OrderDetail) => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const inp = useRef<HTMLInputElement>(null);
  const kind = useRef<'draft' | 'final'>('draft');
  const groups: [string, string][] = [['receipt', 'Payment receipts'], ['reference', 'Customer’s reference pictures'], ['gen_draft', 'Generated drafts (only you see these until you approve them)'], ['draft', 'Drafts (shown on Track Order)'], ['gen_final', 'Generated finals (waiting for your approval)'], ['final', 'Final files'], ['music', 'Music for the video']];
  const upload = async (file?: File) => {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) { toast('This file is larger than 25 MB. Put it on Google Drive and save the link under Delivery.', 'bad'); return; }
    setBusy(kind.current);
    try {
      const r = await fetch(`/api/admin/orders/${d.order.ref}/files?kind=${kind.current}`, { method: 'POST', body: file, headers: { 'x-file-name': encodeURIComponent(file.name) } });
      const j = await r.json();
      if (!r.ok) throw new ApiError(j.error || 'Upload failed.', r.status);
      setD(j); toast('File added (private).');
    } catch (e) { toast((e as Error).message, 'bad'); }
    setBusy('');
  };
  return (
    <Card title={`Files (${d.files.length})`} action={<div className="flex gap-1.5">
      <button type="button" disabled={!!busy} className="sm-btn sm-btn-line sm-btn-sm" onClick={() => { kind.current = 'draft'; inp.current?.click(); }}>{busy === 'draft' ? 'Uploading…' : '+ Draft'}</button>
      <button type="button" disabled={!!busy} className="sm-btn sm-btn-line sm-btn-sm" onClick={() => { kind.current = 'final'; inp.current?.click(); }}>{busy === 'final' ? 'Uploading…' : '+ Final'}</button></div>}>
      <input ref={inp} type="file" accept="image/jpeg,image/png,image/webp,application/pdf,video/mp4" className="sr-only" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
      {d.files.length === 0 ? <p className="text-ink-soft">No files.</p> : groups.map(([k, label]) => {
        const list = d.files.filter((f) => f.kind === k);
        if (!list.length) return null;
        return (
          <div key={k} className="mb-4 last:mb-0">
            <p className="mb-2 text-[0.86rem]">{label}</p>
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {list.map((f) => (
                <li key={f.id} className="overflow-hidden rounded-xl border border-line">
                  <a href={`/api/admin/files/${f.id}`} target="_blank" rel="noopener" className="block aspect-square bg-ivory">
                    {f.mime === 'application/pdf' ? <span className="grid size-full place-items-center text-[0.9rem] text-ink-soft">PDF · open</span>
                      : f.mime === 'video/mp4' ? <span className="grid size-full place-items-center text-[0.9rem] text-ink-soft">Video · open</span>
                      : <img src={`/api/admin/files/${f.id}`} alt={f.name} loading="lazy" className="size-full object-contain" />}
                  </a>
                  <div className="p-2 text-[0.76rem]"><p className="truncate">{f.name}</p><p className="text-ink-soft">{fileSize(f.size)} · {when(f.created_at)}</p>
                    <a href={`/api/admin/files/${f.id}?download=1`} className="mt-1 inline-block underline underline-offset-4">Download</a></div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <p className="mt-3 text-[0.76rem] text-ink-soft">All files are private: only you can open them, after signing in.</p>
    </Card>
  );
}

const DELIVERY = ['Not started', 'Draft shared', 'Ready to deliver', 'Delivered', 'Files removed'];
/* ---------------- products of the order (expansion Phase 5) ---------------- */

function ItemsCard({ d, act }: { d: OrderDetail; act: Act }) {
  const answers = Object.entries(d.order.details ?? {}).filter(([, v]) => v);
  const bundle = d.order.cart?.bundle;
  const style = d.order.cart?.style;
  const matches = style ? `Custom-designed to match ${style.code} · ${style.name} · ${style.colour}` : '';
  return (
    <Card title={`Products (${d.items.length})`}>
      {bundle && <p className="mb-3 text-[0.9rem]">All-in-One package: <b className="font-medium">{bundle.name}</b> · {rm(bundle.price)}</p>}
      {style && <p className="mb-3 text-[0.9rem]" data-testid="order-style">{style.invitation ? 'Invitation design' : 'Style reference (no invitation in this order)'}: <b className="font-medium">{style.code} · {style.name}</b> · {style.colour}</p>}
      <ul className="grid gap-3" data-testid="order-items">
        {d.items.map((it) => <ItemRow key={it.id} it={it} act={act} matches={matches} />)}
      </ul>
      {answers.length > 0 && <>
        <p className="mt-4 text-[0.78rem] uppercase tracking-[0.14em] text-ink-soft">Details for the products</p>
        <Rows rows={answers.map(([k, v]) => [PRODUCT_FIELDS.find((f) => f.id === k)?.label ?? k, v] as [string, ReactNode])} />
      </>}
      <p className="mt-3 text-[0.78rem] text-ink-soft">Canva templates: the customer sees the template link and the steps on Track Order once you approve the payment. Other products: their link shows on Track Order when you set them to Delivered.</p>
    </Card>
  );
}

function ItemRow({ it, act, matches }: { it: OrderItem; act: Act; matches: string }) {
  const [stage, setStage] = useState(it.stage);
  const [note, setNote] = useState(it.note ?? '');
  const [link, setLink] = useState(it.link ?? '');
  const canva = it.fulfilment === 'canva';
  return (
    <li className="border border-line p-3" data-item-id={it.id}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-medium">{it.name}{it.in_bundle && <span className="ml-2 text-[0.72rem] uppercase tracking-[0.12em] text-ink-soft">in package</span>}</p>
        <span className="text-[0.9rem]">{it.in_bundle ? '' : rm(it.price)}</span>
      </div>
      <p className="text-[0.86rem] text-ink-soft">{[it.design_code ? `${it.design_code}${it.design_name ? ` · ${it.design_name}` : ''}` : !canva && matches, it.option_label, canva ? 'Canva template (link sent automatically on Track Order after payment)' : ''].filter(Boolean).join(' · ')}</p>
      {!canva && <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Select label="Stage" value={stage} onChange={setStage} options={[...ITEM_STAGES]} />
        <Input label="Link for the customer" value={link} onChange={setLink} placeholder="https://" inputMode="text" help="Shown on Track Order when Delivered." />
        <div className="sm:col-span-2"><Input label="Note (only you)" value={note} onChange={setNote} /></div>
      </div>}
      {!canva && <button type="button" className="sm-btn sm-btn-line sm-btn-sm mt-2" onClick={() => act(`items/${it.id}`, { stage, note, link }, `${it.name} saved.`)}>Save</button>}
    </li>
  );
}

function DeliveryCard({ d, act }: { d: OrderDetail; act: Act }) {
  const dl = d.order.delivery ?? {};
  const [links, setLinks] = useState<Record<string, string>>({ drive: '', draft: '', image: '', video: '', pdf: '', site: '', ...(dl.links ?? {}) });
  const [status, setStatus] = useState(dl.status ?? 'Not started');
  const [deliveredOn, setDeliveredOn] = useState(dl.deliveredOn ?? '');
  const [downloadBy, setDownloadBy] = useState(dl.downloadBy ?? '');
  const [reminderOn, setReminderOn] = useState(dl.reminderOn ?? '');
  const L: [string, string][] = [['drive', 'Google Drive folder'], ['image', 'Final image'], ['video', 'Final video'], ['pdf', 'PDF'], ['site', 'Invitation link (website / RSVP)']];
  return (
    <Card title="Delivery">
      <div className="grid gap-3 sm:grid-cols-2">
        {L.map(([k, label]) => <Input key={k} label={label} value={links[k] ?? ''} onChange={(v) => setLinks({ ...links, [k]: v })} placeholder="https://" inputMode="text" />)}
        <Select label="Delivery status" value={status} onChange={setStatus} options={DELIVERY} />
        <Input label="Delivered on" type="date" value={deliveredOn} onChange={setDeliveredOn} help="Empty = today when marked Delivered." />
        <Input label="Customer saves files by" type="date" value={downloadBy} onChange={setDownloadBy} help="Empty = 7 days after delivery." />
        <Input label="Send download reminder on" type="date" value={reminderOn} onChange={setReminderOn} help="Empty = 5 days after delivery." />
      </div>
      <button type="button" className="sm-btn sm-btn-primary mt-3 w-full" onClick={() => act('delivery', { links, status, deliveredOn, downloadBy, reminderOn }, 'Delivery saved.')}>Save delivery</button>
      {dl.downloadBy && <p className="mt-2 text-[0.82rem] text-ink-soft">Customer should save the files by {day(dl.downloadBy)} (7 days). Reminder on {day(dl.reminderOn)}.</p>}
    </Card>
  );
}

/* ---------------- messages, notes, history ---------------- */

function MessagesCard({ d, act }: { d: OrderDetail; act: Act }) {
  const { data } = useApi<{ templates: Template[] }>('/api/admin/templates');
  const o = d.order;
  const [id, setId] = useState('update');
  const ev = o.event ?? {};
  // Which family hosts the majlis: the bride's, unless only the groom's parents were given.
  const [side, setSide] = useState<'bride' | 'groom'>(!ev.bp && ev.gp ? 'groom' : 'bride');
  const t = data?.templates.find((x) => x.id === id);
  const guest = GUEST_TEMPLATES.includes(id);
  const couple = !!(ev.bride || ev.groom);
  const left = Math.max(0, (o.included_revisions ?? 2) - (o.revisions_used ?? 0));
  const text = t ? fillTemplate(t.text, {
    ...guestValues(ev, side, o.delivery?.links?.site || ''),
    firstName: o.name.split(' ')[0], ref: o.ref, design: o.type === 'custom' ? 'Custom design' : `${o.design_code} ${o.design_name}`, package: o.package,
    amount: amountDue(o) != null ? rm(amountDue(o)) : '', draftDue: o.draft_due ? day(o.draft_due) : 'soon', track: trackLink(o.ref), revisionsLeft: left,
    drive: o.delivery?.links?.drive || o.delivery?.links?.image || '', downloadBy: o.delivery?.downloadBy ? day(o.delivery.downloadBy) : '',
    quote: o.quote_amount != null ? rm(o.quote_amount) : '', quoteNote: o.quote_note ?? '', quoteValid: when(o.quote_valid_until), stage: CUSTOMER_STAGE[o.progress as Progress] ?? o.progress,
  }) : '';
  return (
    <Card title="Message the customer">
      <p className="mb-2 text-[0.8rem] text-ink-soft">Optional: customers follow their order on Track Order. To message someone anyway, copy, paste in Threads and send it yourself. Nothing is sent automatically.</p>
      <Select label="Template" value={id} onChange={setId} options={(data?.templates ?? []).map((x) => [x.id, x.title] as [string, string])} />
      {guest && couple && <div className="mt-3"><p className="sm-label">Which family is hosting?</p><Tabs value={side} onChange={setSide} items={[['bride', 'Bride’s family'], ['groom', 'Groom’s family']]} /></div>}
      {guest && <p className="mt-2 text-[0.8rem] text-ink-soft">Fill in the [brackets] below before copying. The wording itself is in Malay, for the guests.{!o.delivery?.links?.site && id === 'guest-rsvp' ? ' Add the invitation link in Delivery → “Invitation link (website / RSVP)” for the 🔗 line.' : ''}</p>}
      {t && <EditableMessage key={`${id}-${side}-${text}`} text={text} onSent={(final) => act('message', { text: `${t.title}: ${final}`.slice(0, 1500) }, 'Added to the communication history.')} />}
    </Card>
  );
}

/** The filled-in message, editable before copying (e.g. to add an RSVP date or contact numbers). */
function EditableMessage({ text, onSent }: { text: string; onSent: (final: string) => void }) {
  const [v, setV] = useState(text);
  return (
    <>
      <textarea value={v} onChange={(e) => setV(e.target.value)} rows={Math.min(22, Math.max(5, v.split('\n').length + 1))} aria-label="Message to copy" data-testid="message-text"
        className="sm-input mt-2 !text-[0.86rem] leading-relaxed" />
      <div className="mt-2 flex flex-wrap gap-2">
        <CopyBtn text={v} label="Copy message" />
        {v !== text && <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => setV(text)}>Undo my changes</button>}
        <button type="button" className="sm-btn sm-btn-soft sm-btn-sm" onClick={() => onSent(v)}>I sent it · add to history</button>
      </div>
    </>
  );
}

function NotesCard({ d, act }: { d: OrderDetail; act: Act }) {
  const [notes, setNotes] = useState(d.order.notes ?? '');
  return (
    <Card title="Private notes">
      <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} aria-label="Private notes" className="sm-input" placeholder="Only you can see these." />
      <button type="button" disabled={notes === (d.order.notes ?? '')} onClick={() => act('notes', { notes }, 'Notes saved.')} className="sm-btn sm-btn-line mt-2 w-full">Save notes</button>
    </Card>
  );
}

function HistoryCard({ d, act }: { d: OrderDetail; act: Act }) {
  const [text, setText] = useState('');
  const [dir, setDir] = useState<'out' | 'in'>('in');
  return (
    <Card title="History & communication">
      <div className="mb-4 grid gap-2 rounded-xl bg-ivory p-3">
        <Select label="Record a message" value={dir} onChange={(v) => setDir(v as 'in')} options={[['in', 'Customer said (on Threads)'], ['out', 'I sent on Threads']]} />
        <TextArea label="Message or short summary" value={text} onChange={setText} rows={2} />
        <button type="button" disabled={!text.trim()} className="sm-btn sm-btn-line sm-btn-sm justify-self-start" onClick={() => act('message', { text, direction: dir }, 'Added to the history.').then((ok) => ok && setText(''))}>Add to history</button>
      </div>
      <ol className="grid gap-2 text-[0.86rem]">
        {[...d.events].reverse().map((e, i) => <li key={i} className="grid grid-cols-[minmax(0,140px)_minmax(0,1fr)] gap-3"><span className="text-ink-soft">{when(e.at)}</span><span className="break-words">{e.message} <span className="text-taupe">· {e.actor}</span></span></li>)}
      </ol>
    </Card>
  );
}

function EditDetails({ d, onClose, act }: { d: OrderDetail; onClose: () => void; act: Act }) {
  const o = d.order;
  const [you, setYou] = useState({ name: o.name, phone: o.phone, email: o.email ?? '', threads: o.threads ?? '' });
  const [ev, setEv] = useState<Record<string, string>>({ ...o.event });
  const [deadline, setDeadline] = useState(o.deadline ?? '');
  const [draftDue, setDraftDue] = useState(o.draft_due ?? '');
  const couple = isCoupleEvent(ev.type);
  const e = (k: string, label: string, area = false) => area
    ? <TextArea key={k} label={label} value={ev[k] ?? ''} onChange={(v) => setEv({ ...ev, [k]: v })} rows={3} className="sm:col-span-2" />
    : <Input key={k} label={label} value={ev[k] ?? ''} onChange={(v) => setEv({ ...ev, [k]: v })} />;
  return (
    <Sheet open onClose={onClose} wide title={`Edit ${o.ref}`} footer={<div className="flex justify-end"><button type="button" className="sm-btn sm-btn-primary" onClick={() => act('details', { you, ev, deadline, draftDue }, 'Details saved. The change is in the history.').then((ok) => ok && onClose())}>Save details</button></div>}>
      <p className="mb-4 text-[0.84rem] text-ink-soft">Corrections are written to the order’s history. The agreed price never changes here.</p>
      <h3 className="mb-2 font-serif text-[1.2rem]">Customer</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Name" value={you.name} onChange={(v) => setYou({ ...you, name: v })} />
        <Input label="Phone" value={you.phone} onChange={(v) => setYou({ ...you, phone: v })} inputMode="tel" />
        <Input label="Email" value={you.email} onChange={(v) => setYou({ ...you, email: v })} inputMode="email" />
        <Input label="Threads" value={you.threads} onChange={(v) => setYou({ ...you, threads: v })} />
      </div>
      <h3 className="mb-2 mt-6 font-serif text-[1.2rem]">Event</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Event type" value={ev.type ?? ''} onChange={(v) => setEv({ ...ev, type: v })} options={EVENT_TYPES.map((x) => x as string)} />
        <Input label="Date" type="date" value={ev.date ?? ''} onChange={(v) => setEv({ ...ev, date: v })} />
        {couple ? [e('bride', 'Bride'), e('groom', 'Groom'), e('bp', 'Bride’s parents'), e('gp', 'Groom’s parents')] : e('main', 'Name')}
        {e('time', 'Time')}{e('venue', 'Venue', true)}{e('wording', 'Wording', true)}{e('colours', 'Colour notes')}{e('music', 'Music')}
      </div>
      <h3 className="mb-2 mt-6 font-serif text-[1.2rem]">Studio dates</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Delivery deadline" type="date" value={deadline} onChange={setDeadline} help={`Customer needs it by ${day(o.need_by)}.`} />
        <Input label="Draft due (the customer sees this date)" type="date" value={draftDue} onChange={setDraftDue} />
      </div>
    </Sheet>
  );
}


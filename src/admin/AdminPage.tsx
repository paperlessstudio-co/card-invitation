// The studio dashboard: sign in, see every order, check receipts, confirm payments, move orders along and
// send custom quotations. Everything it shows comes from /api/admin/*, which needs the signed-in session.
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { site } from '../config/site';
import { money } from '../data/catalogue';
import { cx } from '../lib/util';
import { ApiError, fileSize, get, post } from '../order/api';
import { CopyButton, Alert, Note, niceDate, niceTime } from '../order/parts';
import { CUSTOMER_STAGE, PAYMENT, PROGRESS, isCoupleEvent, type Progress } from '../order/shared';

/* ---------- types ---------- */
interface ListRow {
  ref: string; type: 'catalogue' | 'custom'; submitted_at: string; name: string; phone: string; threads: string;
  design_code: string | null; design_name: string | null; package: string; addons: string[]; total: number; estimate: number | null;
  quote_amount: number | null; quote_status: string | null; payment_status: string; progress: string; is_new: boolean;
}
interface Detail {
  order: ListRow & {
    email: string; colour: string | null; package_id: string; price_lines: { label: string; amount: number }[]; notes: string;
    quote_note: string | null; quote_valid_until: string | null; need_by: string;
    event: Record<string, string>; custom: { desc: string; theme: string; palette: string } | null;
  };
  files: { id: string; kind: 'receipt' | 'reference'; name: string; mime: string; size: number; created_at: string }[];
  events: { at: string; actor: string; kind: string; message: string }[];
}

const IN_WORK = ['Payment Confirmed', 'In Design', 'Draft Sent', 'Awaiting Customer Approval', 'Revision'];
const FILTERS: { id: string; label: string; test: (o: ListRow) => boolean }[] = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'new', label: 'New', test: (o) => o.is_new },
  { id: 'verify', label: 'Payment to verify', test: (o) => o.payment_status === PAYMENT.pending },
  { id: 'unpaid', label: 'Awaiting payment', test: (o) => o.payment_status === PAYMENT.awaiting && o.progress !== 'Cancelled' },
  { id: 'quote', label: 'Quotation needed', test: (o) => o.type === 'custom' && o.progress === 'Quotation Pending' },
  { id: 'custom', label: 'Custom requests', test: (o) => o.type === 'custom' },
  { id: 'work', label: 'In progress', test: (o) => IN_WORK.includes(o.progress) },
  { id: 'done', label: 'Completed', test: (o) => o.progress === 'Completed' || o.progress === 'Delivered' },
  { id: 'issue', label: 'Payment issue', test: (o) => o.payment_status === PAYMENT.issue },
  { id: 'cancelled', label: 'Cancelled', test: (o) => o.progress === 'Cancelled' },
];
const trackLink = (ref: string) => `${window.location.origin}/order/track?ref=${ref}`;
const priceOf = (o: ListRow) => (o.type === 'custom' ? (o.quote_amount != null ? money(o.quote_amount) : `from ${money(o.estimate ?? 0)}`) : money(o.total));
const payTone = (s: string) => (s === PAYMENT.confirmed ? 'bg-[#e4eadf] text-[#3f5a36]' : s === PAYMENT.pending ? 'bg-[#fbeed3] text-[#7a5410]' : s === PAYMENT.issue ? 'bg-[#f6dcd2] text-[#8a3416]' : 'bg-cream text-ink-soft');

function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-block px-2 py-0.5 text-[0.68rem] uppercase tracking-[0.12em]', className)}>{children}</span>;
}

/* ================= page ================= */
export default function AdminPage() {
  const [state, setState] = useState<'checking' | 'out' | 'in'>('checking');
  useEffect(() => { get('/api/admin/session').then(() => setState('in')).catch(() => setState('out')); }, []);
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1100px] items-center gap-3 px-4 py-3">
          <Link to="/admin" className="font-serif text-[1.5rem] leading-none">paperless.co <span className="font-sans text-[0.7rem] uppercase tracking-[0.2em] text-ink-soft">Studio</span></Link>
          {state === 'in' && <SignOut onOut={() => setState('out')} />}
        </div>
      </header>
      {state === 'checking' && <p className="px-4 py-16 text-center text-ink-soft">Loading…</p>}
      {state === 'out' && <Login onIn={() => setState('in')} />}
      {state === 'in' && <Dashboard onOut={() => setState('out')} />}
    </div>
  );
}

function SignOut({ onOut }: { onOut: () => void }) {
  const [open, setOpen] = useState(false);
  const out = async (everywhere: boolean) => {
    if (everywhere && !window.confirm('Sign out on every phone and computer?')) return;
    try { await post(everywhere ? '/api/admin/logout-everywhere' : '/api/admin/logout', {}); } catch { /* signed out anyway */ }
    onOut();
  };
  return (
    <div className="relative ml-auto flex items-center gap-2">
      <a href="/api/admin/export.csv" className="btn btn-outline !min-h-10 !px-3 !py-2 !text-[0.66rem]">Export CSV</a>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="btn btn-ghost !min-h-10 !px-3 !py-2 !text-[0.66rem]">Account</button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-56 border border-line bg-white p-1 shadow-lg">
          <button type="button" onClick={() => out(false)} className="block w-full px-3 py-2.5 text-left text-[0.92rem] hover:bg-cream">Sign out</button>
          <button type="button" onClick={() => out(true)} className="block w-full px-3 py-2.5 text-left text-[0.92rem] hover:bg-cream">Sign out everywhere</button>
        </div>
      )}
    </div>
  );
}

function Login({ onIn }: { onIn: () => void }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await post('/api/admin/login', { password: pw }); setPw(''); onIn(); }
    catch (x) { setErr((x as ApiError).message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="mx-auto mt-16 max-w-[380px] px-4">
      <h1 className="font-serif text-[2.4rem]">Sign in</h1>
      <p className="mt-1 text-ink-soft">Studio dashboard for {site.name}.</p>
      <label htmlFor="pw" className="mt-6 block text-[0.92rem]">Password</label>
      <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required className="field mt-1.5 min-h-12 !text-base" />
      {err && <Alert>{err}</Alert>}
      <button type="submit" disabled={busy || !pw} className="btn btn-solid mt-6 w-full">{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}

/* ================= list ================= */
function Dashboard({ onOut }: { onOut: () => void }) {
  const [params, setParams] = useSearchParams();
  const open = params.get('order');
  const [orders, setOrders] = useState<ListRow[] | null>(null);
  const [err, setErr] = useState('');
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');

  const load = useCallback(() => {
    get<{ orders: ListRow[] }>('/api/admin/orders').then((r) => { setOrders(r.orders); setErr(''); })
      .catch((e: ApiError) => (e.status === 401 ? onOut() : setErr(e.message)));
  }, [onOut]);
  useEffect(() => { if (!open) load(); }, [open, load]);

  const shown = useMemo(() => {
    const f = FILTERS.find((x) => x.id === filter)!;
    const term = q.trim().toLowerCase(), digits = term.replace(/\D/g, '');
    return (orders ?? []).filter((o) => f.test(o) && (!term || [o.ref, o.name, o.design_code, o.design_name, o.threads].some((v) => v?.toLowerCase().includes(term)) || (digits.length >= 3 && o.phone.replace(/\D/g, '').includes(digits))));
  }, [orders, filter, q]);

  if (open) return <OrderDetail ref_={open} onBack={() => setParams({})} onOut={onOut} />;
  const count = (id: string) => (orders ?? []).filter(FILTERS.find((x) => x.id === id)!.test).length;
  const confirmed = (orders ?? []).filter((o) => o.payment_status === PAYMENT.confirmed && o.progress !== 'Cancelled').reduce((s, o) => s + o.total, 0);
  const stats: [string, string | number, string][] = [
    ['New', count('new'), 'new'], ['Payment to verify', count('verify'), 'verify'], ['Awaiting payment', count('unpaid'), 'unpaid'], ['Quotation needed', count('quote'), 'quote'],
    ['In progress', count('work'), 'work'], ['Completed', count('done'), 'done'], ['Total orders', orders?.length ?? 0, 'all'],
  ];
  return (
    <main className="mx-auto max-w-[1100px] px-4 pb-20 pt-6">
      <h1 className="font-serif text-[2.2rem] leading-none">Orders</h1>
      {err && <Alert>{err}</Alert>}
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {stats.map(([label, n, id]) => (
          <button key={label} type="button" onClick={() => setFilter(id)} className={cx('border bg-white p-3 text-left', filter === id ? 'border-ink' : 'border-line hover:border-taupe')}>
            <span className="block text-[0.7rem] uppercase tracking-[0.14em] text-ink-soft">{label}</span>
            <span className="mt-1 block font-serif text-[2rem] leading-none">{orders ? n : '–'}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-[0.88rem] text-ink-soft">Payments confirmed (excluding cancelled): <strong className="font-medium text-ink">{money(confirmed)}</strong></p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order no., name, phone, design…" aria-label="Search orders" className="field min-h-11 !text-base sm:max-w-[340px]" />
        <div className="flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Filter orders">
          {FILTERS.map((f) => <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className="chip shrink-0 !min-h-9">{f.label}</button>)}
        </div>
      </div>

      {!orders ? <p className="mt-10 text-ink-soft">Loading orders…</p> : shown.length === 0 ? (
        <p className="mt-10 text-ink-soft">{orders.length ? 'No orders match.' : 'No orders yet. New orders appear here as soon as customers submit them.'}</p>
      ) : (
        <ul className="mt-5 grid gap-2.5" data-testid="order-list">
          {shown.map((o) => (
            <li key={o.ref}>
              <button type="button" onClick={() => setParams({ order: o.ref })} className={cx('grid w-full gap-1 border bg-white p-3.5 text-left hover:border-ink sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-center sm:gap-4', o.is_new ? 'border-rose' : 'border-line')}>
                <span>
                  <span className="font-medium tracking-wide">{o.ref}</span> {o.is_new && <Badge className="bg-rose text-white">New</Badge>}
                  <span className="block text-[0.8rem] text-ink-soft">{niceTime(o.submitted_at)}</span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate">{o.name} · <span className="text-ink-soft">{o.phone}</span></span>
                  <span className="block truncate text-[0.88rem] text-ink-soft">{o.type === 'custom' ? <><Badge className="mr-1 bg-ink text-paper">Custom</Badge>{o.package}</> : `${o.design_code} ${o.design_name} · ${o.package}`}{o.addons.length ? ` + ${o.addons.join(', ')}` : ''}</span>
                </span>
                <span className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                  <span className="mr-1 font-serif text-[1.3rem]">{priceOf(o)}</span>
                  <Badge className={payTone(o.payment_status)}>{o.payment_status}</Badge>
                  <Badge className="border border-line text-ink">{o.progress}</Badge>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

/* ================= one order ================= */
function Card({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return <section className={cx('border border-line bg-white p-4 sm:p-5', className)}><h2 className="mb-3 font-sans text-[0.72rem] uppercase tracking-[0.18em] text-ink-soft">{title}</h2>{children}</section>;
}
function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="grid grid-cols-[34%_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[0.94rem]">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="contents"><dt className="text-ink-soft">{k}</dt><dd className="whitespace-pre-line break-words">{v}</dd></div>)}</dl>;
}

function OrderDetail({ ref_, onBack, onOut }: { ref_: string; onBack: () => void; onOut: () => void }) {
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    get<Detail>(`/api/admin/orders/${encodeURIComponent(ref_)}`).then(setD).catch((e: ApiError) => (e.status === 401 ? onOut() : setErr(e.message)));
  }, [ref_, onOut]);
  const act = async (key: string, path: string, body: unknown, done: string) => {
    setBusy(key); setErr(''); setMsg('');
    try { setD(await post<Detail>(`/api/admin/orders/${ref_}/${path}`, body)); setMsg(done); return true; }
    catch (e) { const ae = e as ApiError; if (ae.status === 401) onOut(); setErr(ae.message); return false; }
    finally { setBusy(''); }
  };

  const back = <button type="button" onClick={onBack} className="btn btn-ghost !min-h-10 !px-0 !text-[0.7rem]">← All orders</button>;
  if (!d) return <main className="mx-auto max-w-[1100px] px-4 pt-4">{back}{err ? <Alert>{err}</Alert> : <p className="mt-8 text-ink-soft">Loading…</p>}</main>;
  const o = d.order, ev = o.event, custom = o.type === 'custom';
  const receipts = d.files.filter((f) => f.kind === 'receipt'), refs = d.files.filter((f) => f.kind === 'reference');
  const hello = `Hi ${o.name.split(' ')[0]}!`;
  return (
    <main className="mx-auto max-w-[1100px] px-4 pb-24 pt-4">
      {back}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <h1 className="font-serif text-[2.4rem] leading-none" data-testid="detail-ref">{o.ref}</h1>
        {custom && <Badge className="bg-ink text-paper">Custom request</Badge>}
        <Badge className={payTone(o.payment_status)}>{o.payment_status}</Badge>
        <Badge className="border border-line">{o.progress}</Badge>
      </div>
      <p className="mt-1 text-[0.88rem] text-ink-soft">Received {niceTime(o.submitted_at)}</p>
      {msg && <p role="status" className="mt-4 border border-sage bg-[#eef1ea] px-4 py-2.5 text-[0.92rem]">{msg}</p>}
      {err && <Alert>{err}</Alert>}

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid content-start gap-4">
          <Card title="Customer">
            <Rows rows={[['Name', o.name], ['Phone', <a key="p" href={`tel:${o.phone.replace(/[^\d+]/g, '')}`} className="underline underline-offset-4">{o.phone}</a>], ['Email', o.email && <a key="e" href={`mailto:${o.email}`} className="underline underline-offset-4">{o.email}</a>],
              ['Threads', o.threads && <a key="t" href={`https://www.threads.com/@${o.threads.replace(/^@/, '')}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{o.threads}</a>]]} />
          </Card>
          <Card title={custom ? 'Custom request' : 'Order'}>
            <Rows rows={[
              ...(custom ? [['Idea', o.custom?.desc], ['Theme', o.custom?.theme], ['Colours', o.custom?.palette]] as [string, string | undefined][] : [['Design', `${o.design_code} · ${o.design_name}`], ['Colour theme', o.colour]] as [string, string | null][]).map(([k, v]) => [k, v ?? ''] as [string, ReactNode]),
              ['Package', o.package], ['Add-ons', o.addons.join(', ') || 'None'],
              [custom ? 'Starting price' : 'Price', <span key="pr">{o.price_lines.map((l) => `${l.label} ${money(l.amount)}`).join('\n')}{'\n'}<strong className="font-medium">{custom ? `from ${money(o.estimate ?? 0)}` : `Total ${money(o.total)}`}</strong></span>],
            ]} />
          </Card>
          <Card title="Invitation details">
            <Rows rows={[['Event', ev.type], ...(isCoupleEvent(ev.type) ? [['Bride', ev.bride], ['Groom', ev.groom], ['Bride’s parents', ev.bp], ['Groom’s parents', ev.gp]] : [['Name', ev.main]]) as [string, string][],
              ['Date', niceDate(ev.date)], ['Time', ev.time], ['Venue', ev.venue], ['Wording', ev.wording], ['Colour notes', ev.colours], ['Music', ev.music],
              ['Needed by', <strong key="n" className="font-medium">{niceDate(o.need_by)}</strong>]]} />
            <CopyButton className="mt-4" label="Copy all details" text={[`${o.ref}${custom ? ' (custom)' : ` · ${o.design_code} ${o.design_name}`}${o.colour ? ` · ${o.colour}` : ''}`, `Package: ${o.package}${o.addons.length ? ' + ' + o.addons.join(', ') : ''}`,
              `Event: ${ev.type}`, isCoupleEvent(ev.type) ? `Bride: ${ev.bride}${ev.bp ? ` (${ev.bp})` : ''}\nGroom: ${ev.groom}${ev.gp ? ` (${ev.gp})` : ''}` : `Name: ${ev.main}`,
              `Date: ${niceDate(ev.date)}`, `Time: ${ev.time}`, `Venue: ${ev.venue}`, ev.wording && `Wording:\n${ev.wording}`, ev.colours && `Colours: ${ev.colours}`, ev.music && `Music: ${ev.music}`, `Needed by: ${niceDate(o.need_by)}`].filter(Boolean).join('\n')} />
          </Card>
          <Card title={`Files (${d.files.length})`}>
            {d.files.length === 0 ? <p className="text-ink-soft">No files.</p> : (
              <>
                {[['Payment receipts', receipts], ['Reference pictures', refs]].filter(([, l]) => (l as Detail['files']).length).map(([label, list]) => (
                  <div key={label as string} className="mb-4 last:mb-0">
                    <p className="mb-2 text-[0.88rem]">{label as string}</p>
                    <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {(list as Detail['files']).map((f) => (
                        <li key={f.id} className="border border-line">
                          <a href={`/api/admin/files/${f.id}`} target="_blank" rel="noopener" className="block aspect-square bg-cream">
                            {f.mime === 'application/pdf' ? <span className="grid size-full place-items-center text-[0.9rem] text-ink-soft">PDF · open</span>
                              : <img src={`/api/admin/files/${f.id}`} alt={f.name} loading="lazy" className="size-full object-contain" />}
                          </a>
                          <div className="p-2 text-[0.78rem]">
                            <p className="truncate">{f.name}</p>
                            <p className="text-ink-soft">{fileSize(f.size)} · {niceTime(f.created_at)}</p>
                            <a href={`/api/admin/files/${f.id}?download=1`} className="mt-1 inline-block underline underline-offset-4">Download</a>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </>
            )}
          </Card>
          <Card title="History">
            <ol className="grid gap-2 text-[0.88rem]">
              {d.events.map((e, i) => <li key={i} className="grid grid-cols-[minmax(0,150px)_minmax(0,1fr)] gap-3"><span className="text-ink-soft">{niceTime(e.at)}</span><span>{e.message} <span className="text-taupe">· {e.actor}</span></span></li>)}
            </ol>
          </Card>
        </div>

        <div className="grid content-start gap-4">
          {custom && <QuoteCard d={d} busy={busy} act={act} hello={hello} />}
          <PaymentCard d={d} busy={busy} act={act} hello={hello} />
          <ProgressCard d={d} busy={busy} act={act} hello={hello} />
          <NotesCard d={d} busy={busy} act={act} />
        </div>
      </div>
    </main>
  );
}

type Act = (key: string, path: string, body: unknown, done: string) => Promise<boolean>;

function QuoteCard({ d, busy, act, hello }: { d: Detail; busy: string; act: Act; hello: string }) {
  const o = d.order;
  const [amount, setAmount] = useState(o.quote_amount ? String(o.quote_amount) : String(o.estimate ?? ''));
  const [note, setNote] = useState(o.quote_note ?? '');
  const approved = o.quote_status === 'approved';
  const expired = !!o.quote_valid_until && o.quote_valid_until < new Date().toISOString();
  const message = o.quote_amount ? `${hello} Your quotation for custom invitation ${o.ref} is ${money(o.quote_amount)}.${o.quote_note ? ` ${o.quote_note}` : ''} It's valid until ${niceTime(o.quote_valid_until!)}.\n\nTo approve and pay, open Track Order with your order number and phone number:\n${trackLink(o.ref)}` : '';
  return (
    <Card title="Quotation" className="border-ink">
      <p className="text-[0.9rem]">Estimate from their choices: <strong className="font-medium">from {money(o.estimate ?? 0)}</strong></p>
      {o.quote_status && <p className="mt-1 text-[0.9rem]">Status: <strong className="font-medium">{approved ? `Approved · ${money(o.quote_amount!)}` : expired ? `Expired · ${money(o.quote_amount!)}` : `Sent · ${money(o.quote_amount!)}, valid until ${niceTime(o.quote_valid_until!)}`}</strong></p>}
      {!approved && (
        <form className="mt-3" onSubmit={(e) => { e.preventDefault(); act('quote', 'quote', { amount: Number(amount), note }, `Quotation ${money(Number(amount))} saved. Now send it to the customer (copy the message below).`); }}>
          <label htmlFor="q-amt" className="text-[0.88rem]">Quotation amount (RM)</label>
          <input id="q-amt" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} className="field mt-1 min-h-11 !text-base" />
          <label htmlFor="q-note" className="mt-3 block text-[0.88rem]">What’s included (shown to the customer)</label>
          <textarea id="q-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} className="field mt-1 !text-base" placeholder="e.g. Custom combo with 2 illustrated pages + RSVP" />
          <button type="submit" disabled={!!busy || !amount} className="btn btn-solid mt-3 w-full">{busy === 'quote' ? 'Saving…' : o.quote_status ? 'Update quotation' : 'Set quotation'}</button>
          <p className="mt-2 text-[0.8rem] text-ink-soft">Valid {site.pricing.custom.quoteValidDays} days from when you save it. The customer approves it on Track Order.</p>
        </form>
      )}
      {message && !approved && <div className="mt-4 border-t border-line pt-3"><p className="text-[0.88rem]">Send payment instructions on Threads:</p><CopyButton className="mt-2" label="Copy quotation message" text={message} /></div>}
      {o.quote_status === 'sent' && !expired && (
        <button type="button" disabled={!!busy} onClick={() => window.confirm('Mark this quotation as approved by the customer (e.g. they approved on Threads)?') && act('qa', 'quote-approve', {}, 'Quotation marked approved. Customer can now pay on Track Order.')} className="btn btn-outline mt-3 w-full">Customer approved on Threads</button>
      )}
    </Card>
  );
}

function PaymentCard({ d, busy, act, hello }: { d: Detail; busy: string; act: Act; hello: string }) {
  const o = d.order;
  const [note, setNote] = useState('');
  const hasReceipt = d.files.some((f) => f.kind === 'receipt');
  const amount = o.type === 'custom' ? o.quote_amount : o.total;
  return (
    <Card title="Payment">
      <p className="text-[0.94rem]">Status: <Badge className={payTone(o.payment_status)}>{o.payment_status}</Badge></p>
      {amount != null && <p className="mt-1 text-[0.94rem]">Amount due: <strong className="font-medium">{money(amount)}</strong></p>}
      {o.payment_status === PAYMENT.notRequired ? (
        <p className="mt-2 text-[0.88rem] text-ink-soft">No payment yet. The customer pays after approving the quotation.</p>
      ) : (
        <>
          {hasReceipt
            ? <Note className="!mt-3">A receipt is not proof of payment. Check that <strong className="font-medium text-ink">{amount != null ? money(amount) : 'the amount'}</strong> actually reached your account before confirming.</Note>
            : <Note className="!mt-3"><strong className="font-medium text-ink">No receipt uploaded yet.</strong> The customer can upload it on Track Order. Only confirm if you’ve checked that {amount != null ? money(amount) : 'the payment'} reached your account (for example, they sent the receipt on Threads).</Note>}
          <label htmlFor="p-note" className="mt-3 block text-[0.88rem]">Note (optional; for an issue, say what’s wrong)</label>
          <input id="p-note" value={note} onChange={(e) => setNote(e.target.value)} className="field mt-1 min-h-11 !text-base" />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" disabled={!!busy || o.payment_status === PAYMENT.confirmed} onClick={() => window.confirm(`Confirm you received ${amount != null ? money(amount) : 'the payment'} for ${o.ref}?`) && act('pay', 'payment', { status: PAYMENT.confirmed, note }, 'Payment confirmed.').then((ok) => ok && setNote(''))} className="btn btn-solid !px-2">Confirm payment</button>
            <button type="button" disabled={!!busy} onClick={() => act('pay', 'payment', { status: PAYMENT.issue, note }, 'Marked as Payment Issue. Tell the customer what’s wrong; they can upload a new receipt on Track Order.').then((ok) => ok && setNote(''))} className="btn btn-outline !px-2">Payment issue</button>
          </div>
          {o.payment_status === PAYMENT.awaiting && <CopyButton className="mt-3" label="Copy payment reminder" text={`${hello} Your order ${o.ref} is waiting for payment of ${money(amount ?? 0)}. Please pay with our DuitNow QR and upload your receipt on Track Order:\n${trackLink(o.ref)}`} />}
          {o.payment_status === PAYMENT.issue && <CopyButton className="mt-3" label="Copy payment issue message" text={`${hello} We couldn't verify your payment for order ${o.ref}. Please check the amount (${money(amount ?? 0)}) and upload a new receipt on Track Order:\n${trackLink(o.ref)}`} />}
        </>
      )}
    </Card>
  );
}

function ProgressCard({ d, busy, act, hello }: { d: Detail; busy: string; act: Act; hello: string }) {
  const o = d.order;
  const [p, setP] = useState(o.progress);
  const [note, setNote] = useState('');
  useEffect(() => setP(o.progress), [o.progress]);
  const options = o.type === 'custom' ? PROGRESS : PROGRESS.filter((x) => !x.startsWith('Quotation'));
  return (
    <Card title="Progress">
      <label htmlFor="pg" className="text-[0.88rem]">Status</label>
      <select id="pg" value={p} onChange={(e) => setP(e.target.value)} className="field mt-1 min-h-11 !text-base">
        {options.map((x) => <option key={x}>{x}</option>)}
      </select>
      <label htmlFor="pg-note" className="mt-3 block text-[0.88rem]">Note for the history (optional, private)</label>
      <input id="pg-note" value={note} onChange={(e) => setNote(e.target.value)} className="field mt-1 min-h-11 !text-base" />
      {p !== o.progress && ['In Design', 'Draft Sent', 'Completed', 'Delivered'].includes(p) && o.payment_status !== PAYMENT.confirmed && (
        <p className="mt-2 text-[0.84rem] text-[#8a3416]">Payment isn’t confirmed on this order yet.</p>
      )}
      <button type="button" disabled={!!busy || p === o.progress} onClick={() => (p !== 'Cancelled' || window.confirm('Cancel this order?')) && act('progress', 'progress', { progress: p, note }, `Progress updated to ${p}.`).then((ok) => ok && setNote(''))} className="btn btn-solid mt-3 w-full">{busy === 'progress' ? 'Saving…' : 'Update progress'}</button>
      <p className="mt-2 text-[0.8rem] text-ink-soft">Customers see “{CUSTOMER_STAGE[o.progress as Progress] ?? o.progress}” on Track Order.</p>
      <CopyButton className="mt-3" label="Copy update message" text={`${hello} Update on your order ${o.ref}: ${CUSTOMER_STAGE[o.progress as Progress] ?? o.progress}.\n\nTrack it anytime: ${trackLink(o.ref)}`} />
    </Card>
  );
}

function NotesCard({ d, busy, act }: { d: Detail; busy: string; act: Act }) {
  const [notes, setNotes] = useState(d.order.notes ?? '');
  return (
    <Card title="Private notes">
      <textarea rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} aria-label="Private notes" className="field !text-base" placeholder="Only you can see these." />
      <button type="button" disabled={!!busy || notes === (d.order.notes ?? '')} onClick={() => act('notes', 'notes', { notes }, 'Notes saved.')} className="btn btn-outline mt-2 w-full">{busy === 'notes' ? 'Saving…' : 'Save notes'}</button>
    </Card>
  );
}

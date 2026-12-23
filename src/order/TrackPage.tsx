// /order/track — order number + phone number shows the order's progress (no private details), lets a custom
// customer approve their quotation, and take a payment receipt when one is needed.
import { useEffect, useState, type FormEvent } from 'react';
import { site } from '../config/site';
import { money } from '../data/catalogue';
import { useSeo } from '../lib/seo';
import { cx } from '../lib/util';
import { ApiError, openDocument, post, prepareFile, uploadFile } from './api';
import { Alert, Field, Note, PaymentBox, Uploader, niceDate, niceTime, type UploadItem } from './parts';
import { DeliverySection, DraftSection, ItemsSection, ReviewSection, type DeliveryView, type DraftView, type ItemView, type ReviewView } from './TrackExtras';

interface View {
  ref: string; type: 'catalogue' | 'custom'; submittedAt: string;
  design: { code: string; name: string; colour: string } | null; package: string; addons: string[];
  total: number; estimate: number | null;
  quote: { amount: number; note: string; validUntil: string; status: string; expired: boolean } | null;
  payment: string; stage: string; steps: string[]; when: Record<string, string>;
  canApprove: boolean; canUpload: boolean; amountDue: number | null;
  documents?: { receipt: boolean; receiptNo: string | null; quotation: boolean };
  firstName?: string;
  draftBy?: { day: string; late: boolean } | null;
  draft?: DraftView | null; delivery?: DeliveryView | null; review?: ReviewView; approved?: boolean; items?: ItemView[];
}

export default function TrackPage() {
  useSeo({ title: 'Track your order', description: `Check the progress of your ${site.name} invitation order with your order number and phone number.`, path: '/order/track' });
  const [ref, setRef] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [view, setView] = useState<View | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('ref');
    if (q) setRef(q.toUpperCase());
    try { const last = JSON.parse(sessionStorage.getItem('ps-last-order') || 'null'); if (last?.ref && (!q || q.toUpperCase() === last.ref) && last.phone) { setRef(last.ref); setPhone(last.phone); } } catch { /* none */ }
  }, []);

  const find = async (e?: FormEvent) => {
    e?.preventDefault();
    const er: Record<string, string> = {};
    if (!ref.trim()) er.ref = 'Please enter your order number.';
    if (!phone.trim()) er.phone = 'Please enter the phone number you used for the order.';
    setErrors(er); setMsg('');
    if (Object.keys(er).length) return;
    setBusy(true);
    try { setView(await post<View>('/api/track', { ref: ref.trim(), phone })); }
    catch (err) { setView(null); setMsg((err as ApiError).message); }
    finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-[640px] px-4 pb-20 pt-10 sm:pt-14">
      <p className="eyebrow">Order · paperlessstudio.co</p>
      <h1 className="mt-3 font-serif text-[2.6rem] leading-[1.05] sm:text-[3.2rem]">Track your order</h1>
      {!view ? (
        <form onSubmit={find} noValidate className="mt-2">
          <p className="mt-4 text-ink-soft">Enter your order number and the phone number you used when ordering.</p>
          <p className="mt-4 border border-line bg-ivory px-4 py-3 text-[0.92rem]" data-testid="track-intro">Everything about your order is on this page: payment, your draft, changes and final files. We don’t send drafts by chat, so please keep your order number and check back here often.</p>
          <Field id="t-ref" label="Order number" required placeholder="PS-XXXXXX" value={ref} onChange={(v) => setRef(v.toUpperCase())} error={errors.ref} />
          <Field id="t-phone" label="Phone number" required type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={setPhone} error={errors.phone} />
          {msg && <Alert>{msg}</Alert>}
          <button type="submit" disabled={busy} className="btn btn-solid mt-6 w-full">{busy ? 'Checking…' : 'Track order'}</button>
        </form>
      ) : (
        <Result view={view} phone={phone} onChange={setView} onBack={() => { setView(null); setMsg(''); }} />
      )}
      <p className="mt-10 text-[0.9rem] text-ink-soft">Something not right, or a question we haven’t answered here? Message us on Threads <a href={site.ordering.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{site.ordering.handle}</a> with your order number.</p>
    </div>
  );
}

function Result({ view: v, phone, onChange, onBack }: { view: View; phone: string; onChange: (v: View) => void; onBack: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [receipt, setReceipt] = useState<UploadItem | null>(null);
  const [done, setDone] = useState('');
  const cancelled = v.stage === 'Cancelled';
  const at = v.steps.indexOf(v.stage);

  const approve = async () => {
    setBusy(true); setErr('');
    try { onChange(await post<View>('/api/track/approve', { ref: v.ref, phone })); setDone('Thank you, your quotation is approved. You can pay now.'); }
    catch (e) { setErr((e as ApiError).message); } finally { setBusy(false); }
  };
  const add = async (files: File[]) => {
    if (!files[0]) return;
    const file = await prepareFile(files[0], 'receipt');
    if (typeof file === 'string') { setErr(file); return; }
    setErr('');
    const item: UploadItem = { key: Math.random().toString(36).slice(2), name: file.name, size: file.size, mime: file.type, progress: 0, url: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined };
    setReceipt(item);
    uploadFile(file, 'receipt', (p) => setReceipt((r) => (r?.key === item.key ? { ...r, progress: p } : r)))
      .then((u) => setReceipt((r) => (r?.key === item.key ? { ...r, id: u.id, progress: 100 } : r)))
      .catch((e: ApiError) => setReceipt((r) => (r?.key === item.key ? { ...r, error: e.message } : r)));
  };
  const [getting, setGetting] = useState('');
  const download = async (kind: 'receipt' | 'quotation') => {
    setGetting(kind); setErr('');
    try { await openDocument({ ref: v.ref, phone, kind }); setTimeout(() => setGetting(''), 4000); }
    catch (e) { setErr((e as ApiError).message); setGetting(''); }
  };
  const sendReceipt = async () => {
    if (!receipt?.id) { setErr(receipt && !receipt.error ? 'Please wait for your receipt to finish uploading.' : 'Please upload your payment receipt.'); return; }
    setBusy(true); setErr('');
    try { onChange(await post<View>('/api/track/receipt', { ref: v.ref, phone, receipt: receipt.id })); setReceipt(null); setDone('Receipt received. Your payment is now Pending Verification.'); }
    catch (e) { setErr((e as ApiError).message); } finally { setBusy(false); }
  };

  return (
    <div className="mt-6 fade-in">
      <div className="border border-line bg-white p-5">
        <p className="flex flex-wrap items-baseline justify-between gap-2"><span className="font-serif text-[2rem] leading-none" data-testid="track-ref">{v.ref}</span>
          <span className={cx('px-2.5 py-1 text-[0.72rem] uppercase tracking-[0.14em]', cancelled ? 'bg-[#f3e1d9] text-[#7a3a1d]' : 'bg-cream text-ink')} data-testid="track-stage">{v.stage}</span></p>
        <dl className="mt-4 grid grid-cols-[38%_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[0.94rem]">
          <dt className="text-ink-soft">Order</dt><dd>{v.design ? `${v.design.code} · ${v.design.name}` : 'Custom invitation design'}</dd>
          {v.design?.colour && <><dt className="text-ink-soft">Colour theme</dt><dd>{v.design.colour}</dd></>}
          <dt className="text-ink-soft">Package</dt><dd>{v.package}{v.addons.length ? ` + ${v.addons.length} add-on${v.addons.length > 1 ? 's' : ''}` : ''}</dd>
          <dt className="text-ink-soft">{v.type === 'custom' && !v.amountDue ? 'Price' : 'Total'}</dt>
          <dd>{v.type === 'custom' && !v.amountDue ? (v.quote ? money(v.quote.amount) + ' (quotation)' : 'Quotation Pending') : money(v.amountDue ?? v.total)}</dd>
          <dt className="text-ink-soft">Payment</dt><dd data-testid="track-payment">{v.payment}</dd>
          <dt className="text-ink-soft">Received</dt><dd>{niceTime(v.submittedAt)}</dd>
        </dl>
      </div>

      {done && <p role="status" className="mt-5 border border-sage bg-[#eef1ea] px-4 py-3 text-[0.94rem]">{done}</p>}

      {v.documents?.receipt && (
        <section className="mt-6 border border-sage bg-[#eef1ea] p-5" aria-labelledby="rc-title">
          <p className="eyebrow !text-[0.62rem]">Payment confirmed</p>
          <h2 id="rc-title" className="mt-1 font-serif text-[1.7rem] leading-tight">Your receipt is ready</h2>
          <p className="mt-2 text-[0.94rem] text-ink-soft">Download your official receipt{v.documents.receiptNo ? ` (${v.documents.receiptNo})` : ''} as a PDF and keep it for your records.</p>
          <p className="mt-1 text-[0.84rem] text-ink-soft">Can’t open it? Message us on Threads {site.ordering.handle} with your order number.</p>
          <button type="button" onClick={() => download('receipt')} disabled={!!getting} className="btn btn-solid mt-4 w-full" data-testid="download-receipt">{getting === 'receipt' ? 'Preparing…' : 'Download receipt (PDF)'}</button>
        </section>
      )}

      {v.quote && v.quote.status === 'sent' && (
        <section className="mt-6 border border-ink bg-white p-5" aria-labelledby="q-title">
          <p className="eyebrow !text-[0.62rem]">Your quotation</p>
          <h2 id="q-title" className="mt-1 font-serif text-[2.6rem] leading-none">{money(v.quote.amount)}</h2>
          {v.quote.note && <p className="mt-3 whitespace-pre-line text-[0.95rem]">{v.quote.note}</p>}
          {v.quote.expired
            ? <Alert>This quotation expired on {niceDate(v.quote.validUntil.slice(0, 10))}. Please message us on Threads for a new one.</Alert>
            : <>
              <p className="mt-3 text-[0.88rem] text-ink-soft">Valid until {niceTime(v.quote.validUntil)}. Your delivery date is held only after your payment is confirmed.</p>
              <button type="button" onClick={approve} disabled={busy || !v.canApprove} className="btn btn-solid mt-5 w-full">{busy ? 'Approving…' : `Approve quotation · ${money(v.quote.amount)}`}</button>
              <p className="mt-2 text-[0.84rem] text-ink-soft">Want changes first? Message us on Threads before approving.</p>
            </>}
          {v.documents?.quotation && !v.quote.expired && <button type="button" onClick={() => download('quotation')} disabled={!!getting} className="btn btn-outline mt-4 w-full" data-testid="download-quotation">{getting === 'quotation' ? 'Preparing…' : 'Download quotation (PDF)'}</button>}
        </section>
      )}

      {v.draft && <DraftSection<View> d={v.draft} orderRef={v.ref} phone={phone} onChange={(x) => { onChange(x); setDone(x.approved ? 'Thank you for approving your draft! We’re preparing your final files. They will appear on this page.' : 'Thank you! We’ve received your changes. Your updated draft will appear on this page, so please check back here.'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
      {!v.draft && v.approved && !v.delivery && !cancelled && <p className="mt-6 border border-line bg-white px-4 py-3 text-[0.94rem]" data-testid="approved-note">You approved your design. We’re preparing your final files. They will appear on this page.</p>}
      {v.items && v.items.length > 0 && <ItemsSection items={v.items} />}
      {v.delivery && <DeliverySection d={v.delivery} />}
      {v.review && <ReviewSection<View> r={v.review} orderRef={v.ref} phone={phone} firstName={v.firstName ?? ''} onChange={onChange} />}

      {v.documents?.quotation && v.quote?.status === 'approved' && !v.documents.receipt && (
        <button type="button" onClick={() => download('quotation')} disabled={!!getting} className="btn btn-outline mt-6 w-full" data-testid="download-quotation">{getting === 'quotation' ? 'Preparing…' : 'Download quotation (PDF)'}</button>
      )}

      {v.canUpload && v.amountDue != null && (
        <>
          {v.payment === 'Payment Issue' && <Alert>We couldn’t verify your payment. Please check the amount below and upload a clear receipt here. Not sure what’s wrong? Message us on Threads {site.ordering.handle} with your order number.</Alert>}
          {v.payment === 'Awaiting Payment' && v.type === 'catalogue' && <p className="mt-6 text-ink-soft">We haven’t received your payment receipt yet. Please upload it here so we can start on your order.</p>}
          <PaymentBox amount={v.amountDue} orderRef={v.ref} />
          <section className="mt-8" aria-labelledby="r-title">
            <h2 id="r-title" className="font-serif text-[1.7rem]">Upload payment receipt</h2>
            <div className="mt-3"><Uploader kind="receipt" label="Tap to choose your receipt" items={receipt ? [receipt] : []} onAdd={add} onRemove={() => setReceipt(null)} /></div>
            <Note>Your payment will be <strong className="font-medium text-ink">Pending Verification</strong> until we check it.</Note>
            <button type="button" onClick={sendReceipt} disabled={busy} className="btn btn-solid mt-5 w-full">{busy ? 'Sending…' : 'Submit receipt'}</button>
          </section>
        </>
      )}
      {err && <Alert>{err}</Alert>}

      {v.draftBy && (
        <section className="mt-6 border border-ink bg-white p-5" data-testid="draft-by">
          <p className="eyebrow !text-[0.62rem]">Your draft</p>
          {v.draftBy.late
            ? <p className="mt-2 text-[0.98rem]">Your draft is taking a little longer than expected. It will appear on this page as soon as it’s ready. Thank you for waiting!</p>
            : <><p className="mt-1 font-serif text-[1.7rem] leading-tight">Expected by {niceDate(v.draftBy.day)}</p>
              <p className="mt-2 text-[0.94rem] text-ink-soft">It may be ready earlier. Please check this page on or before that day.</p></>}
        </section>
      )}
      {!cancelled && !v.draft && !v.delivery && <p className="mt-6 border border-line bg-ivory px-4 py-3 text-[0.92rem]" data-testid="track-reminder">Your draft and every update appear on this page, not in chat. Please keep your order number and check back here often. Once a draft is up, you have 3 days to reply.</p>}

      <section className="mt-8" aria-labelledby="tl-title">
        <h2 id="tl-title" className="font-serif text-[1.7rem]">Progress</h2>
        {cancelled ? <p className="mt-3 text-ink-soft">This order has been cancelled. Message us on Threads if you have any questions.</p> : (
          <ol className="mt-4 border-l border-line pl-0">
            {v.steps.map((s, i) => {
              const state = i < at ? 'done' : i === at ? 'now' : 'next';
              const when = v.when[s] ?? (i === 0 ? v.submittedAt : '');
              return (
                <li key={s} className="relative pb-5 pl-6 last:pb-0" aria-current={state === 'now' ? 'step' : undefined}>
                  <span className={cx('absolute -left-[6px] top-1.5 size-[11px] rounded-full border', state === 'done' ? 'border-ink bg-ink' : state === 'now' ? 'border-rose bg-rose ring-4 ring-rose/20' : 'border-line bg-paper')} aria-hidden />
                  <p className={cx(state === 'next' ? 'text-taupe' : 'text-ink', state === 'now' && 'font-medium')}>{s}{state === 'now' && <span className="sr-only"> (current)</span>}</p>
                  {state !== 'next' && when && <p className="text-[0.82rem] text-ink-soft">{niceTime(when)}</p>}
                </li>
              );
            })}
          </ol>
        )}
      </section>
      <button type="button" onClick={onBack} className="btn btn-outline mt-8 w-full">Track another order</button>
    </div>
  );
}

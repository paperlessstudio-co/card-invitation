// Track Order after payment: the draft to approve (or ask changes for), the final files and the review form.
// Server side: cloudflare/customer.ts. Nothing here sends a message; the studio gets a phone notification.
import { useState } from 'react';
import { site } from '../config/site';
import { cx } from '../lib/util';
import { ApiError, post } from './api';
import { Alert, Field, niceDate, niceTime } from './parts';

export interface DraftView {
  link?: string | null;
  files: { name: string; mime: string; at: string; url: string }[];
  sentAt: string; replyBy: string; revisionsUsed: number; revisionsIncluded: number;
}
export interface DeliveryView { removed: boolean; deliveredOn: string | null; downloadBy: string | null; past: boolean; links: { label: string; url: string }[] }
export interface ItemView { name: string; design: string; option: string; inBundle: boolean; canva: boolean; stage: string; link: string | null; canvaLink: string | null; steps: string }
export interface ReviewView { canWrite: boolean; mine: { rating: number; text: string; status: 'published' | 'received' } | null }

/** The draft, shown with a DRAFT mark on screen, and the two answers. */
export function DraftSection<V>({ d, orderRef, phone, onChange }: { d: DraftView; orderRef: string; phone: string; onChange: (v: V) => void }) {
  const [mode, setMode] = useState<'idle' | 'changes'>('idle');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [fieldErr, setFieldErr] = useState('');
  const left = Math.max(0, d.revisionsIncluded - d.revisionsUsed);
  const late = Date.parse(d.replyBy) < Date.now();
  const send = async (action: 'approve' | 'changes') => {
    if (action === 'approve' && !window.confirm('Approve this draft? We’ll prepare your final files.')) return;
    if (action === 'changes' && text.trim().length < 3) { setFieldErr('Please tell us what you’d like to change.'); return; }
    setBusy(true); setErr(''); setFieldErr('');
    try { onChange(await post<V>('/api/track/draft', { ref: orderRef, phone, action, text })); }
    catch (e) { setErr((e as ApiError).message); } finally { setBusy(false); }
  };
  return (
    <section className="mt-6 border border-ink bg-white p-5" aria-labelledby="dr-title" data-testid="draft-section">
      <p className="eyebrow !text-[0.62rem]">Draft ready</p>
      <h2 id="dr-title" className="mt-1 font-serif text-[1.9rem] leading-tight">Please check your draft</h2>
      <p className="mt-2 text-[0.94rem] text-ink-soft">Check every detail: names, date, time and venue. You have 3 days to approve it or request minor changes, using the buttons below.</p>
      {d.link && <a href={d.link} target="_blank" rel="noopener noreferrer" className="btn btn-solid mt-4 w-full" data-testid="draft-link">Open your draft</a>}
      {d.files.length > 0 ? (
        <div className="mt-4 grid gap-3">
          {d.files.map((f, i) => (
            <figure key={f.url} className="relative overflow-hidden border border-line bg-ivory" onContextMenu={(e) => e.preventDefault()}>
              {f.mime.startsWith('image/') ? <img src={f.url} alt={`Draft ${i + 1}`} className="block w-full select-none" draggable={false} style={{ WebkitTouchCallout: 'none' }} />
                : f.mime === 'video/mp4' ? <video src={f.url} controls playsInline preload="metadata" controlsList="nodownload" className="block w-full" />
                : <a href={f.url} target="_blank" rel="noopener" className="block p-5 underline underline-offset-4">Open the draft (PDF)</a>}
              {f.mime !== 'application/pdf' && <span aria-hidden className="draft-mark">DRAFT · {site.ordering.handle.replace(/^@/, '')}</span>}
              {i === 0 && d.files.length > 1 && <figcaption className="absolute left-2 top-2 bg-ink px-2 py-0.5 text-[0.7rem] uppercase tracking-[0.12em] text-paper">Latest</figcaption>}
            </figure>
          ))}
        </div>
      ) : !d.link && <p className="mt-4 border border-line bg-ivory px-4 py-3 text-[0.94rem]">Your draft is being added to this page. Please check back shortly. Still can’t see it? Message us on Threads {site.ordering.handle} with your order number.</p>}
      <p className={cx('mt-4 text-[0.9rem]', late ? 'text-[#a5552f]' : 'text-ink-soft')}>
        Please reply by <strong className="font-medium text-ink">{niceTime(d.replyBy)}</strong>. If we don’t hear from you within 3 days, we’ll take the draft as approved and prepare your final files.
      </p>
      <p className="mt-1 text-[0.9rem] text-ink-soft">Minor revisions included: <strong className="font-medium text-ink">{left} of {d.revisionsIncluded} left</strong>.{left === 0 && ' Extra changes may have a small charge; we’ll tell you first.'}</p>
      {mode === 'idle' ? (
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <button type="button" onClick={() => send('approve')} disabled={busy} className="btn btn-solid w-full">{busy ? 'Sending…' : 'Approve draft'}</button>
          <button type="button" onClick={() => setMode('changes')} disabled={busy} className="btn btn-outline w-full">Request changes</button>
        </div>
      ) : (
        <div className="mt-2">
          <Field id="dr-text" label="What would you like to change?" required area rows={4} value={text} onChange={setText} error={fieldErr}
            help="Be specific, e.g. “Change the time to 12:00 pm” or “Spelling of the groom’s name: Muhammad”." />
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => send('changes')} disabled={busy} className="btn btn-solid w-full">{busy ? 'Sending…' : 'Send changes'}</button>
            <button type="button" onClick={() => { setMode('idle'); setFieldErr(''); }} disabled={busy} className="btn btn-outline w-full">Back</button>
          </div>
        </div>
      )}
      {err && <Alert>{err}</Alert>}
    </section>
  );
}

/** The finished invitation: delivery links and the day to save the files by. */
export function DeliverySection({ d }: { d: DeliveryView }) {
  if (d.removed) return (
    <section className="mt-6 border border-line bg-white p-5" data-testid="delivery-section">
      <h2 className="font-serif text-[1.7rem] leading-tight">Your invitation was delivered</h2>
      <p className="mt-2 text-[0.94rem] text-ink-soft">The files have been removed from our Google Drive, as planned. Message us on Threads {site.ordering.handle} if you need them again.</p>
    </section>
  );
  return (
    <section className="mt-6 border border-sage bg-[#eef1ea] p-5" aria-labelledby="dl-title" data-testid="delivery-section">
      <p className="eyebrow !text-[0.62rem]">Delivered</p>
      <h2 id="dl-title" className="mt-1 font-serif text-[1.9rem] leading-tight">Your invitation is ready 🎉</h2>
      {d.links.length > 0 ? (
        <div className="mt-4 grid gap-2">
          {d.links.map((l, i) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className={cx('btn w-full', i === 0 ? 'btn-solid' : 'btn-outline')}>{l.label}</a>)}
        </div>
      ) : <p className="mt-3 text-[0.94rem]">Your download link is being added to this page. Please check back shortly. Still can’t see it? Message us on Threads {site.ordering.handle} with your order number.</p>}
      {d.downloadBy && (
        <p className={cx('mt-4 text-[0.92rem]', d.past ? 'text-[#a5552f]' : 'text-ink-soft')}>
          {d.past ? <>The download period ended on <strong className="font-medium">{niceDate(d.downloadBy)}</strong>. If the files are gone, message us on Threads.</>
            : <>Please download and save your files by <strong className="font-medium text-ink">{niceDate(d.downloadBy)}</strong>. They may be removed from Google Drive after that.</>}
        </p>
      )}
    </section>
  );
}

/** The products of the order (packages and carts), each with its own stage; Canva template links after payment. */
export function ItemsSection({ items }: { items: ItemView[] }) {
  return (
    <section className="mt-6 border border-line bg-white p-5" data-testid="items-section">
      <h2 className="font-serif text-[1.7rem] leading-tight">Your products</h2>
      <ul className="mt-3 divide-y divide-line">
        {items.map((it, i) => (
          <li key={i} className="py-3" data-testid="track-item">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-medium">{it.name}</p>
              <span className="whitespace-nowrap text-[0.78rem] uppercase tracking-[0.12em] text-ink-soft">{it.stage}</span>
            </div>
            {(it.design || it.option) && <p className="text-[0.88rem] text-ink-soft">{[it.design, it.option].filter(Boolean).join(' · ')}</p>}
            {it.canva && !it.canvaLink && <p className="mt-1 text-[0.86rem] text-ink-soft">Your Canva template link appears here once we confirm your payment.</p>}
            {it.canvaLink && (
              <div className="mt-2" data-testid="canva-link">
                <a href={it.canvaLink} target="_blank" rel="noopener noreferrer" className="btn btn-solid w-full sm:w-auto">Open your Canva template</a>
                {it.steps && <p className="mt-2 whitespace-pre-line text-[0.88rem] text-ink-soft">{it.steps}</p>}
              </div>
            )}
            {it.link && <a href={it.link} target="_blank" rel="noopener noreferrer" className="btn btn-outline mt-2 w-full sm:w-auto">Download {it.name}</a>}
          </li>
        ))}
      </ul>
    </section>
  );
}

const Stars = ({ n, size = '1.1rem' }: { n: number; size?: string }) => (
  <span aria-label={`${n} out of 5 stars`} className="text-[#b08d57]" style={{ fontSize: size, letterSpacing: '0.1em' }}>{'★'.repeat(n)}<span className="text-line">{'★'.repeat(5 - n)}</span></span>
);

/** "How did we do?" after delivery. The studio publishes reviews by hand. */
export function ReviewSection<V>({ r, orderRef, phone, firstName, onChange }: { r: ReviewView; orderRef: string; phone: string; firstName: string; onChange: (v: V) => void }) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [name, setName] = useState(firstName);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (r.mine) return (
    <section className="mt-6 border border-line bg-white p-5" data-testid="review-thanks">
      <h2 className="font-serif text-[1.7rem] leading-tight">Thank you for your review 🤍</h2>
      <p className="mt-2"><Stars n={r.mine.rating} /></p>
      <p className="mt-2 whitespace-pre-line text-[0.95rem]">“{r.mine.text}”</p>
      <p className="mt-2 text-[0.84rem] text-ink-soft">{r.mine.status === 'published' ? 'It’s on our website. Thank you for sharing!' : 'We read every review before it goes on our website.'}</p>
    </section>
  );
  if (!r.canWrite) return null;
  const submit = async () => {
    const e: Record<string, string> = {};
    if (!rating) e.rating = 'Please choose 1 to 5 stars.';
    if (text.trim().length < 10) e.text = 'Please write a sentence or two.';
    if (name.trim().length < 2) e.name = 'Please enter the name to show with your review.';
    if (!consent) e.consent = 'Please tick the box to let us show your review.';
    setErrors(e); setErr('');
    if (Object.keys(e).length) return;
    setBusy(true);
    try { onChange(await post<V>('/api/track/review', { ref: orderRef, phone, rating, text, name, consent })); }
    catch (x) { const a = x as ApiError; setErrors(a.fields ?? {}); setErr(a.message); } finally { setBusy(false); }
  };
  return (
    <section className="mt-6 border border-line bg-white p-5" aria-labelledby="rv-title" data-testid="review-form">
      <p className="eyebrow !text-[0.62rem]">Your review</p>
      <h2 id="rv-title" className="mt-1 font-serif text-[1.9rem] leading-tight">How did we do?</h2>
      <p className="mt-2 text-[0.94rem] text-ink-soft">A few words help other couples and families choose us. Thank you!</p>
      <fieldset className="mt-4">
        <legend className="text-[0.92rem]">Your rating</legend>
        <div className="mt-1 flex gap-1" role="radiogroup">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)}
              className={cx('grid size-11 place-items-center text-[1.7rem] leading-none', n <= rating ? 'text-[#b08d57]' : 'text-line')}>★</button>
          ))}
        </div>
        {errors.rating && <p className="mt-1 text-[0.86rem] text-[#a5552f]" role="alert">{errors.rating}</p>}
      </fieldset>
      <Field id="rv-text" label="Your review" required area rows={4} value={text} onChange={setText} error={errors.text} placeholder="e.g. The invitation was so pretty and everyone asked who made it!" />
      <Field id="rv-name" label="Name to show" required value={name} onChange={setName} error={errors.name} help="e.g. your first name, or “Aina & Hakim”." />
      <label className="mt-5 flex items-start gap-3 text-[0.92rem]">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[#604c3e]" />
        <span>{site.name} may show my review and the name above on its website and social media.</span>
      </label>
      {errors.consent && <p className="mt-1 text-[0.86rem] text-[#a5552f]" role="alert">{errors.consent}</p>}
      <button type="button" onClick={submit} disabled={busy} className="btn btn-solid mt-5 w-full">{busy ? 'Sending…' : 'Send review'}</button>
      {err && !Object.keys(errors).length && <Alert>{err}</Alert>}
    </section>
  );
}

export { Stars };

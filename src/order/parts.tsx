// Building blocks for the order, tracking and admin pages, in the site's own style.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { money } from '../data/catalogue';
import { copyText, cx, lockScroll } from '../lib/util';
import { Icon } from '../components/ui';
import { fileSize } from './api';

/* ---------------- dates ---------------- */
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Today on the customer's phone, as YYYY-MM-DD. */
export const localToday = () => isoDate(new Date());
const parseDay = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
/** "Saturday, 6 Feb 2027" */
export const niceDate = (s: string) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s; const d = parseDay(s); return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
/** "12 Dec 2026, 9:42 pm" from an ISO timestamp, in the viewer's time zone. */
export const niceTime = (iso: string) => { const d = new Date(iso); if (Number.isNaN(+d)) return ''; return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${d.getHours() % 12 || 12}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'am' : 'pm'}`; };
/** The date n working days (Mon–Fri) after today. */
export const workdaysFromToday = (n: number) => { const d = new Date(); d.setHours(0, 0, 0, 0); while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; } return isoDate(d); };

/* ---------------- form fields ---------------- */
type FieldProps = {
  id: string; label: string; value: string; onChange: (v: string) => void; error?: string; required?: boolean; help?: ReactNode;
  type?: string; placeholder?: string; area?: boolean; options?: readonly string[]; min?: string; inputMode?: 'tel' | 'email' | 'text' | 'numeric'; autoComplete?: string; rows?: number;
};
export function Field({ id, label, value, onChange, error, required, help, type = 'text', placeholder, area, options, min, inputMode, autoComplete = 'off', rows = 4 }: FieldProps) {
  const desc = [help ? `${id}-help` : '', error ? `${id}-err` : ''].filter(Boolean).join(' ') || undefined;
  const common = { id, 'aria-invalid': !!error || undefined, 'aria-describedby': desc, 'aria-required': required || undefined,
    className: cx('field !text-base !py-3 min-h-12', error && '!border-[#a5552f]') };
  return (
    <div className="mt-5" data-field={id}>
      <label htmlFor={id} className="block text-[0.92rem]">{label}{!required && <span className="text-taupe"> (optional)</span>}</label>
      <div className="mt-1.5">
        {area ? <textarea {...common} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={rows} className={cx(common.className, 'resize-y leading-relaxed')} />
          : options ? (
            <select {...common} value={value} onChange={(e) => onChange(e.target.value)}>
              <option value="">Choose…</option>
              {options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          ) : <input {...common} type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} min={min} inputMode={inputMode} autoComplete={autoComplete} />}
      </div>
      {help && <p id={`${id}-help`} className="mt-1.5 text-[0.84rem] text-ink-soft">{help}</p>}
      {error && <p id={`${id}-err`} className="mt-1.5 text-[0.86rem] text-[#a5552f]" role="alert">{error}</p>}
    </div>
  );
}

/** A big tappable option (radio or checkbox look). */
export function Choice({ checked, onSelect, disabled, kind = 'radio', title, text, price, name }: { checked: boolean; onSelect: () => void; disabled?: boolean; kind?: 'radio' | 'checkbox'; title: ReactNode; text?: ReactNode; price?: ReactNode; name: string }) {
  return (
    <label className={cx('flex items-start gap-3.5 border bg-white px-4 py-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-[1.5px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-mocha',
      checked ? 'border-ink shadow-[inset_0_0_0_1px_var(--color-ink)]' : 'border-line', disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:border-taupe')}>
      <input type={kind} name={name} checked={checked} disabled={disabled} onChange={onSelect} className="sr-only" />
      <span aria-hidden className={cx('mt-1 grid size-[18px] shrink-0 place-items-center border border-ink', kind === 'radio' ? 'rounded-full' : 'rounded-[1px]')}>
        {checked && <span className={cx('size-2.5 bg-ink', kind === 'radio' && 'rounded-full')} />}
      </span>
      <span className="min-w-0 flex-1"><span className="block font-medium">{title}</span>{text && <span className="mt-0.5 block text-[0.88rem] text-ink-soft">{text}</span>}</span>
      {price != null && <span className="whitespace-nowrap font-serif text-[1.5rem] leading-none">{price}</span>}
    </label>
  );
}

export function Note({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('mt-4 border-l-2 border-rose py-1 pl-4 text-[0.92rem] text-ink-soft', className)}>{children}</div>;
}

export function Alert({ children }: { children: ReactNode }) {
  return <div role="alert" className="mt-5 border border-[#e8b9a3] bg-[#f8e6dc] px-4 py-3 text-[0.92rem] text-[#7a3a1d]">{children}</div>;
}

/** Copy button with "Copied" feedback. */
export function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => { if (!done) return; const t = setTimeout(() => setDone(false), 2000); return () => clearTimeout(t); }, [done]);
  return (
    <button type="button" aria-live="polite" onClick={async () => setDone(await copyText(text))} className={cx('btn btn-outline !min-h-10 !px-4 !py-2 !text-[0.7rem]', className)}>
      {done ? <><Icon.check />Copied</> : <><Icon.copy />{label}</>}
    </button>
  );
}

/* ---------------- uploads ---------------- */
export interface UploadItem { key: string; name: string; size: number; mime: string; url?: string; progress: number; id?: string; error?: string }

export function Uploader({ kind, items, onAdd, onRemove, multiple, error, label }: {
  kind: 'receipt' | 'reference'; items: UploadItem[]; onAdd: (files: File[]) => void; onRemove: (key: string) => void; multiple?: boolean; error?: string; label: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const accept = kind === 'receipt' ? 'image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf' : 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';
  return (
    <div>
      <label htmlFor={id}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); onAdd([...e.dataTransfer.files]); }}
        className={cx('block cursor-pointer border-[1.5px] border-dashed px-4 py-7 text-center transition-colors', over ? 'border-ink bg-cream' : 'border-taupe bg-ivory hover:border-ink')}>
        <span className="block font-medium">{label}</span>
        <span className="mt-1 block text-[0.86rem] text-ink-soft">{kind === 'receipt' ? 'JPG, PNG or PDF · up to 10 MB' : 'JPG, PNG or WebP · up to 6 pictures, 10 MB each'}</span>
      </label>
      <input ref={input} id={id} type="file" accept={accept} multiple={multiple} className="sr-only"
        onChange={(e) => { onAdd([...(e.target.files ?? [])]); e.target.value = ''; }} />
      {items.length > 0 && (
        <ul className="mt-3 grid gap-2.5">
          {items.map((f) => (
            <li key={f.key} className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 border border-line bg-white p-2.5">
              {f.url ? <img src={f.url} alt="" className="size-14 object-cover" /> : <span className="grid size-14 place-items-center bg-cream text-[0.75rem] text-ink-soft">{f.mime === 'application/pdf' ? 'PDF' : 'File'}</span>}
              <span className="min-w-0">
                <span className="block truncate text-[0.92rem]">{f.name}</span>
                <span className={cx('block text-[0.8rem]', f.error ? 'text-[#a5552f]' : f.id ? 'text-sage-deep' : 'text-ink-soft')} aria-live="polite">
                  {f.error ? f.error : f.id ? `✓ Uploaded · ${fileSize(f.size)}` : `Uploading… ${f.progress}%`}
                </span>
                {!f.id && !f.error && <span className="mt-1 block h-1 bg-line" aria-hidden><span className="block h-full bg-ink transition-[width]" style={{ width: `${f.progress}%` }} /></span>}
              </span>
              <button type="button" className="btn btn-outline !min-h-10 !px-3 !py-2 !text-[0.68rem]" aria-label={`Remove ${f.name}`}
                onClick={() => { onRemove(f.key); if (kind === 'receipt' && !multiple) input.current?.click(); }}>{kind === 'receipt' && !multiple ? 'Replace' : 'Remove'}</button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="mt-2 text-[0.86rem] text-[#a5552f]" role="alert">{error}</p>}
    </div>
  );
}

/* ---------------- payment ---------------- */
export const QR_SRC = '/payment/duitnow-qr.jpg';

function Lightbox({ onClose }: { onClose: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const unlock = lockScroll();
    btn.current?.focus();
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', on);
    return () => { unlock(); document.removeEventListener('keydown', on); };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Payment QR code" className="fixed inset-0 z-[70] grid place-items-center bg-ink/85 p-4 fade-in" onClick={onClose}>
      <img src={QR_SRC} alt="DuitNow QR code for NWIDA" className="max-h-[86vh] w-auto bg-white" onClick={(e) => e.stopPropagation()} />
      <button ref={btn} type="button" onClick={onClose} className="btn btn-light absolute right-4 top-4 !min-h-10 !py-2"><Icon.close />Close</button>
    </div>
  );
}

/** The payment box: amount, order number, the studio's DuitNow QR (enlarge / save) and instructions. */
export function PaymentBox({ amount, orderRef }: { amount: number; orderRef: string }) {
  const [zoom, setZoom] = useState(false);
  return (
    <section aria-labelledby="pay-title" className="mt-10 border-t border-line pt-8">
      <p className="eyebrow">Payment details</p>
      <h2 id="pay-title" className="mt-2 font-serif text-[2.1rem] leading-tight">Scan to pay</h2>
      <p className="mt-2 text-ink-soft">Please scan the QR code below to complete your payment. Once payment is made, upload your payment receipt to proceed with your order submission.</p>
      <div className="mt-5 border border-line bg-white p-5 text-center">
        <p className="text-[0.9rem] text-ink-soft">Amount to pay</p>
        <p className="mt-1 font-serif text-[3.2rem] leading-none" data-testid="pay-amount">{money(amount)}</p>
        <p className="mt-3 text-[0.92rem]">Order number <strong className="font-medium">{orderRef}</strong> · please put it in the payment reference</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2"><CopyButton text={String(amount)} label="Copy amount" /><CopyButton text={orderRef} label="Copy order number" /></div>
      </div>
      <button type="button" onClick={() => setZoom(true)} className="mx-auto mt-5 block w-full max-w-[300px] cursor-zoom-in border border-line bg-white" aria-label="Enlarge the payment QR code">
        <img src={QR_SRC} alt="DuitNow QR code for NWIDA" width={1072} height={1517} className="h-auto w-full" />
      </button>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => setZoom(true)} className="btn btn-outline !min-h-10 !px-4 !py-2 !text-[0.7rem]">Enlarge QR</button>
        <a href={QR_SRC} download="paperlessstudio-payment-qr.jpg" className="btn btn-outline !min-h-10 !px-4 !py-2 !text-[0.7rem]">Save QR</a>
      </div>
      <Note>Please check the amount is <strong className="font-medium text-ink">{money(amount)}</strong> before you pay. This QR doesn’t fill in the amount for you. Works with any banking or e-wallet app that scans DuitNow QR.</Note>
      {zoom && <Lightbox onClose={() => setZoom(false)} />}
    </section>
  );
}

/** Moves keyboard focus and the view to the first field with an error. */
export function focusFirstError() {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('[aria-invalid="true"], [data-error="true"]');
    el?.scrollIntoView({ block: 'center' });
    el?.focus({ preventScroll: true });
  });
}

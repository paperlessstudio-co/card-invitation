// Building blocks for the Studio Manager: cards, buttons, fields, status pills, sheets, toasts and the API helpers.
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { copyText, cx } from '../lib/util';
import { ApiError, get, post } from '../order/api';

/* ---------------- API ---------------- */

/** Thrown into the page when the session ended, so the shell can show the sign-in again. */
export const SignedOut = createContext<() => void>(() => {});
/** Goes up by one each time the Refresh button is tapped (or the app comes back on screen): every page reloads its data. */
export const RefreshTick = createContext(0);

/** Loads `path` and reloads on demand. 401 → sign-in screen. */
export function useApi<T>(path: string | null) {
  const out = useContext(SignedOut);
  const tick = useContext(RefreshTick);
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!path) return;
    let live = true;
    get<T>(path).then((d) => { if (live) { setData(d); setError(''); } })
      .catch((e: ApiError) => { if (!live) return; if (e.status === 401) out(); else setError(e.message); });
    return () => { live = false; };
  }, [path, n, out, tick]);
  const reload = useCallback(() => setN((x) => x + 1), []);
  return { data, error, reload, setData };
}

/**
 * Sends a change. If the server asks for a yes first (a price change), shows what changes and sends it again
 * with confirmPrices. Returns the answer, or null if it failed or was cancelled (the error is shown as a toast).
 */
export function useSend() {
  const out = useContext(SignedOut);
  const toast = useToast();
  return useCallback(async <T = any,>(path: string, body: Record<string, unknown> = {}, done?: string): Promise<T | null> => {
    try {
      const r = await post<T>(path, body);
      if (done) toast(done);
      return r;
    } catch (e) {
      const ae = e as ApiError;
      if (ae.status === 401) { out(); return null; }
      if (ae.status === 409 && ae.data?.confirm) {
        const ok = window.confirm(`${ae.data.message}\n\n${(ae.data.changes as string[]).map((c) => '• ' + c).join('\n')}`);
        if (!ok) { toast('Nothing was changed.', 'info'); return null; }
        try { const r = await post<T>(path, { ...body, confirmPrices: true }); if (done) toast(done); return r; }
        catch (e2) { toast((e2 as ApiError).message, 'bad'); return null; }
      }
      toast(ae.message, 'bad');
      return null;
    }
  }, [out, toast]);
}

/* ---------------- toasts ---------------- */

type Toast = { id: number; text: string; tone: 'good' | 'bad' | 'info' };
const ToastCtx = createContext<(text: string, tone?: Toast['tone']) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastHost({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast['tone'] = 'good') => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, text, tone }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), tone === 'bad' ? 7000 : 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
        {list.map((t) => (
          <p key={t.id} role={t.tone === 'bad' ? 'alert' : 'status'} className={cx('pointer-events-auto max-w-md rounded-xl px-4 py-2.5 text-[0.92rem] shadow-lg', t.tone === 'bad' ? 'bg-[#8a3a1e] text-white' : t.tone === 'info' ? 'bg-white text-ink border border-line' : 'bg-ink text-paper')}>{t.text}</p>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------------- layout ---------------- */

export function PageHead({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0"><h1 className="sm-h1">{title}</h1>{sub && <p className="mt-1.5 text-[0.92rem] text-ink-soft">{sub}</p>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, action, children, className, pad = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cx('sm-card', pad && 'p-4 sm:p-5', className)}>
      {(title || action) && <div className="mb-3 flex items-center justify-between gap-3">{title && <h2 className="sm-h2">{title}</h2>}{action}</div>}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, tone, onClick }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'warn' | 'bad' | 'good'; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick} className={cx('sm-card block w-full p-4 text-left', onClick && 'transition hover:border-taupe')}>
      <span className="flex items-center gap-1.5 text-[0.74rem] uppercase tracking-[0.12em] text-ink-soft">
        {tone && <span aria-hidden className={cx('size-2 rounded-full', tone === 'bad' ? 'bg-[#b0532f]' : tone === 'warn' ? 'bg-[#c9973a]' : 'bg-[#6b8a5a]')} />}{label}
      </span>
      <span className="mt-1.5 block font-serif text-[2rem] leading-none">{value}</span>
      {hint && <span className="mt-1 block text-[0.8rem] text-ink-soft">{hint}</span>}
    </Tag>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-[0.92rem] text-ink-soft">{children}</p>;
}

export function Loading({ error }: { error?: string }) {
  return error ? <p role="alert" className="rounded-xl bg-[#f5e0d7] px-4 py-3 text-[#8a3a1e]">{error}</p> : <p className="py-10 text-center text-ink-soft">Loading…</p>;
}

/* ---------------- status pills ---------------- */

export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'plain' | 'dark';
export function Pill({ tone = 'plain', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx('sm-pill', `sm-tone-${tone}`, className)}>{children}</span>;
}

const TONES: Record<string, Tone> = {
  // payments
  'Payment Confirmed': 'good', 'Pending Verification': 'warn', 'Payment Issue': 'bad', 'Partially Paid': 'warn', Refunded: 'plain', 'Awaiting Payment': 'info', 'Not Required Yet': 'plain',
  // progress
  'New Order': 'info', 'Awaiting Payment Verification': 'warn', 'In Design': 'info', 'Draft Sent': 'info', 'Awaiting Customer Approval': 'warn', Revision: 'warn',
  Completed: 'good', Delivered: 'good', Cancelled: 'plain', 'Quotation Pending': 'warn', 'Quotation Sent': 'info', 'Quotation Approved': 'info',
  // designs & promotions
  published: 'good', draft: 'warn', unpublished: 'plain', archived: 'plain', hidden: 'plain',
  active: 'good', scheduled: 'info', inactive: 'plain', expired: 'bad',
  // requests
  'New Request': 'info', 'Under Review': 'warn', 'Quotation Prepared': 'warn', 'Awaiting Confirmation': 'warn', Approved: 'good', Rejected: 'plain', 'Converted to Order': 'good',
};
const LABELS: Record<string, string> = { published: 'Published', draft: 'Draft', unpublished: 'Unpublished', archived: 'Archived', hidden: 'Hidden', active: 'Active', scheduled: 'Scheduled', inactive: 'Off', expired: 'Expired', 'Payment Confirmed': 'Confirmed' };
export const StatusPill = ({ s, className }: { s: string; className?: string }) => <Pill tone={TONES[s] ?? 'plain'} className={className}>{LABELS[s] ?? s}</Pill>;

/* ---------------- form fields ---------------- */

export function Input({ label, value, onChange, error, help, type = 'text', placeholder, inputMode, prefix, className, required, id: givenId, min, max, step, list }: {
  label: ReactNode; value: string; onChange: (v: string) => void; error?: string; help?: ReactNode; type?: string; placeholder?: string; inputMode?: 'decimal' | 'numeric' | 'tel' | 'email' | 'text';
  prefix?: string; className?: string; required?: boolean; id?: string; min?: string; max?: string; step?: string; list?: string;
}) {
  const auto = useId(), id = givenId ?? auto;
  return (
    <div className={className}>
      <label htmlFor={id} className="sm-label">{label}{required && <span className="text-[#a5552f]"> *</span>}</label>
      <div className="relative">
        {prefix && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft">{prefix}</span>}
        <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} inputMode={inputMode} min={min} max={max} step={step} list={list}
          aria-invalid={!!error || undefined} className={cx('sm-input', prefix && 'pl-11', error && '!border-[#b0532f]')} />
      </div>
      {help && <p className="mt-1 text-[0.8rem] text-ink-soft">{help}</p>}
      {error && <p role="alert" className="mt-1 text-[0.82rem] text-[#8a3a1e]">{error}</p>}
    </div>
  );
}

export function TextArea({ label, value, onChange, rows = 4, help, placeholder, className, error }: { label: ReactNode; value: string; onChange: (v: string) => void; rows?: number; help?: ReactNode; placeholder?: string; className?: string; error?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="sm-label">{label}</label>
      <textarea id={id} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cx('sm-input resize-y', error && '!border-[#b0532f]')} />
      {help && <p className="mt-1 text-[0.8rem] text-ink-soft">{help}</p>}
      {error && <p role="alert" className="mt-1 text-[0.82rem] text-[#8a3a1e]">{error}</p>}
    </div>
  );
}

export function Select({ label, value, onChange, options, className, help }: { label: ReactNode; value: string; onChange: (v: string) => void; options: (string | [string, string])[]; className?: string; help?: ReactNode }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="sm-label">{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="sm-input">
        {options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}
      </select>
      {help && <p className="mt-1 text-[0.8rem] text-ink-soft">{help}</p>}
    </div>
  );
}

/** A big ON/OFF switch (used for promotions and yes/no settings). */
export function Toggle({ on, onChange, label, sub, disabled, big }: { on: boolean; onChange: (v: boolean) => void; label: ReactNode; sub?: ReactNode; disabled?: boolean; big?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)}
      className={cx('flex w-full items-center justify-between gap-4 rounded-xl text-left disabled:opacity-50', big ? 'py-1' : 'py-1.5')}>
      <span className="min-w-0"><span className={cx('block', big ? 'text-[1.02rem] font-medium' : 'text-[0.94rem]')}>{label}</span>{sub && <span className="block text-[0.8rem] text-ink-soft">{sub}</span>}</span>
      <span aria-hidden className={cx('relative shrink-0 rounded-full transition-colors', big ? 'h-9 w-16' : 'h-7 w-12', on ? 'bg-[#5f7d4f]' : 'bg-beige')}>
        <span className={cx('absolute top-1 rounded-full bg-white shadow transition-all', big ? 'size-7' : 'size-5', on ? (big ? 'left-8' : 'left-6') : 'left-1')} />
        {big && <span className={cx('absolute top-1/2 -translate-y-1/2 text-[0.62rem] font-semibold tracking-wider', on ? 'left-2 text-white' : 'right-2 text-ink-soft')}>{on ? 'ON' : 'OFF'}</span>}
      </span>
    </button>
  );
}

export function Check({ checked, onChange, label, sub }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; sub?: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 py-1">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-[18px] shrink-0 accent-[var(--color-ink)]" />
      <span><span className="block text-[0.94rem]">{label}</span>{sub && <span className="block text-[0.8rem] text-ink-soft">{sub}</span>}</span>
    </label>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, ReactNode][] }) {
  return (
    <div className="inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-ivory p-1" role="group">
      {items.map(([v, l]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className="sm-tab shrink-0">{l}</button>)}
    </div>
  );
}

/* ---------------- sheet (full screen on phones, side panel on desktop) ---------------- */

export function Sheet({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  // The latest onClose, kept in a ref: callers pass a new function on every render (every key typed in a form), and
  // the effect below must run only when the sheet opens. Otherwise it moved focus back to the sheet after each
  // letter, so typing in any field stopped after one character (and the phone keyboard closed).
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', key);
    ref.current?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key); };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-ink/30" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}
        className={cx('flex h-full w-full flex-col bg-paper shadow-2xl outline-none sm:rounded-l-2xl', wide ? 'sm:max-w-[760px]' : 'sm:max-w-[520px]')}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
          <h2 className="sm-h2 min-w-0 truncate">{title}</h2>
          <button type="button" onClick={onClose} className="sm-btn sm-btn-soft sm-btn-sm" aria-label="Close">Close</button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">{children}</div>
        {footer && <div className="border-t border-line bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------------- copy ---------------- */

export function CopyBtn({ text, label = 'Copy', className, onCopied }: { text: string; label?: string; className?: string; onCopied?: () => void }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={cx('sm-btn sm-btn-line sm-btn-sm', className)} onClick={async () => { if (await copyText(text)) { setDone(true); onCopied?.(); setTimeout(() => setDone(false), 2000); } }}>
      {done ? 'Copied ✓' : label}
    </button>
  );
}

/* ---------------- dates & money (Malaysia time) ---------------- */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "12 Dec 2026" from YYYY-MM-DD. */
export const day = (s?: string | null) => { if (!s || !/^\d{4}-\d{2}-\d{2}/.test(s)) return s || '—'; const [y, m, d] = s.slice(0, 10).split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
/** "Sat, 2 Jan 2027": an event date with its day of the week. */
export const dayLong = (s?: string | null) => { if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return day(s); const wd = new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }); return `${wd}, ${day(s)}`; };
/** "12 Dec 2026, 9:42 pm" in Malaysia time from an ISO timestamp. */
export const when = (iso?: string | null) => {
  if (!iso) return '—';
  const t = new Date(iso);
  if (Number.isNaN(+t)) return iso;
  return t.toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
};
/** ISO → value for <input type="datetime-local"> in Malaysia time. */
export const toMyt = (iso?: string | null) => (iso ? new Date(Date.parse(iso) + 8 * 3600_000).toISOString().slice(0, 16) : '');
/** <input type="datetime-local"> value (Malaysia time) → ISO. */
export const fromMyt = (v: string) => (v ? new Date(v + ':00+08:00').toISOString() : null);
/** Today in Malaysia, YYYY-MM-DD. */
export const todayMyt = () => new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);
export const monthName = (ym: string) => { const [y, m] = ym.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
export const rm = (n: number | null | undefined) => (n == null ? '—' : `RM${Number.isInteger(n) ? n : Number(n).toFixed(2)}`);

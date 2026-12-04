import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { site } from '../config/site';
import { cx, waLink } from '../lib/util';
import { Icon } from './ui';

interface OrderRequest { title: string; message: string; note?: string; copied?: Promise<boolean> }
const Ctx = createContext<(r: OrderRequest) => void>(() => {});

/** Copy text to the clipboard, with a fallback for older browsers. */
async function copyText(text: string, el?: HTMLTextAreaElement | null) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back */ }
  if (el) { el.select(); try { return document.execCommand('copy'); } catch { return false; } }
  return false;
}

/** The ordering panel: shows the ready-made message, copies it and opens Threads. */
function OrderDialog({ req, onClose }: { req: OrderRequest; onClose: () => void }) {
  const [text, setText] = useState(req.message);
  const [copied, setCopied] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && panel.current) {
        const f = [...panel.current.querySelectorAll<HTMLElement>('a,button,textarea')];
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener('keydown', on);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', on); document.body.style.overflow = ''; prev?.focus(); };
  }, [onClose]);

  const [auto, setAuto] = useState<boolean | null>(null);
  useEffect(() => { req.copied?.then(setAuto); }, [req.copied]);
  const copy = async () => { setCopied(await copyText(text, area.current)); };
  const { ordering } = site;
  const done = copied || (auto && text === req.message);
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 backdrop-blur-[2px] fade-in sm:items-center sm:p-6" onClick={onClose}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="order-title" onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto bg-paper p-6 shadow-[0_30px_80px_-20px_rgba(30,18,10,.5)] sm:p-9 page-enter">
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="eyebrow">{req.title}</p>
            <h2 id="order-title" className="mt-3 font-serif text-[2rem] leading-tight">Send it to us on {ordering.channelName}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 p-2"><Icon.close /></button>
        </div>
        <ol className="mt-6 space-y-2 text-[0.92rem] text-ink-soft">
          <li><span className="mr-2 font-serif text-lg text-rose">01</span>{done ? <><strong className="font-medium text-ink">✓ Your order details are copied.</strong></> : <>Tap <strong className="font-medium text-ink">Copy message</strong> below.</>}</li>
          <li><span className="mr-2 font-serif text-lg text-rose">02</span>On our {ordering.channelName} profile <strong className="font-medium text-ink">{ordering.handle}</strong>{req.copied ? ' (just opened)' : ''}, tap <strong className="font-medium text-ink">Message</strong>.</li>
          <li><span className="mr-2 font-serif text-lg text-rose">03</span><strong className="font-medium text-ink">Paste</strong> and send — we’ll reply with the next steps.</li>
        </ol>
        <label className="mt-6 block">
          <span className="sr-only">Your message</span>
          <textarea ref={area} value={text} onChange={(e) => { setText(e.target.value); setCopied(false); }} rows={10} className="field resize-y font-sans text-[0.88rem] leading-relaxed" />
        </label>
        <p className="mt-2 text-[0.8rem] text-ink-soft">Added your event date or details here? Tap <strong className="font-medium text-ink">Copy again</strong> before pasting.</p>
        {req.note && <p className="mt-2 text-[0.8rem] text-ink-soft">{req.note}</p>}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <a href={ordering.url} target="_blank" rel="noopener" data-autofocus className="btn btn-solid"><Icon.threads />Message on {ordering.channelName}</a>
          <button type="button" onClick={copy} className="btn btn-outline" aria-live="polite">{copied ? '✓ Copied' : done ? 'Copy again' : 'Copy message'}</button>
        </div>
        <p className="mt-4 text-[0.76rem] text-ink-soft">Nothing is charged on this website. We reply with payment details and next steps — full payment is required before the design process begins.</p>
      </div>
    </div>
  );
}

export function OrderProvider({ children }: { children: ReactNode }) {
  const [req, setReq] = useState<OrderRequest | null>(null);
  const close = useCallback(() => setReq(null), []);
  return (
    <Ctx.Provider value={setReq}>
      {children}
      {req && <OrderDialog key={req.message} req={req} onClose={close} />}
    </Ctx.Provider>
  );
}

/**
 * Any "order / enquire / custom request" button.
 * Threads has no link that opens a DM with prefilled text, so one tap does the closest thing:
 * it is a real link to the studio's Threads profile (opens the Threads app on phones), and the
 * same tap copies the order message and leaves a small panel on the site with it.
 * If a WhatsApp number is set in site.ts, it opens WhatsApp with the message instead.
 */
export function OrderButton({ title, message, note, className, children, label }: { title: string; message: string; note?: string; className?: string; children: ReactNode; label?: string }) {
  const open = useContext(Ctx);
  const wa = waLink(message);
  if (wa) return <a href={wa} target="_blank" rel="noopener" className={className} aria-label={label}>{children}</a>;
  return (
    <a href={site.ordering.url} target="_blank" rel="noopener" className={cx(className)} aria-label={label ?? `${typeof children === 'string' ? children : title} — opens ${site.ordering.channelName}`}
      onClick={() => { const copied = copyText(message); open({ title, message, note, copied }); }}>
      {children}
    </a>
  );
}

// /order/success — shown only after the server has saved the order (the form stores the order number on success).
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { site } from '../config/site';
import { useSeo } from '../lib/seo';
import { LAST_ORDER } from './OrderPage';
import { CopyButton } from './parts';

interface Last { ref: string; type: 'catalogue' | 'custom'; payment?: string; total?: number }

export default function SuccessPage() {
  useSeo({ title: 'Order received', description: 'Your order has been received.', path: '/order/success', noindex: true });
  const nav = useNavigate();
  const [last, setLast] = useState<Last | null>(null);
  useEffect(() => {
    let l: Last | null = null;
    try { l = JSON.parse(sessionStorage.getItem(LAST_ORDER) || 'null'); } catch { /* none */ }
    if (l?.ref) setLast(l); else nav('/order/track', { replace: true });
  }, [nav]);

  if (!last) return <div className="mx-auto max-w-[640px] px-4 py-16 text-ink-soft">Loading…</div>;
  const custom = last.type === 'custom';
  const track = `/order/track?ref=${last.ref}`;
  return (
    <div className="mx-auto max-w-[640px] px-4 pb-20 pt-12 text-center sm:pt-16">
      <p className="eyebrow">{custom ? 'Request received' : 'Order received'}</p>
      <h1 className="mt-3 font-serif text-[2.6rem] leading-[1.05] sm:text-[3.2rem]">Thank you for choosing paperlessstudio.co!</h1>
      <div className="mx-auto mt-8 max-w-[420px] border border-line bg-white p-6">
        <p className="text-[0.78rem] uppercase tracking-[0.18em] text-ink-soft">Your order number</p>
        <p className="mt-2 font-serif text-[2.6rem] leading-none tracking-wide" data-testid="success-ref">{last.ref}</p>
        <CopyButton text={last.ref} label="Copy order number" className="mt-4" />
        <p className="mt-4 text-[0.88rem] text-ink-soft">Save this number. You’ll need it with your phone number to track your order.</p>
      </div>
      <div className="mx-auto mt-8 max-w-[480px] space-y-3 text-left text-[0.98rem] leading-relaxed">
        {custom ? (
          <>
            <p>We’ve received your custom design request. We’ll review it and send your <strong className="font-medium">quotation</strong>, usually within 1–2 working days.</p>
            <p>When it’s ready, open <strong className="font-medium">Track Order</strong> to see the price and approve it. You only pay after you approve. The quotation is valid for {site.pricing.custom.quoteValidDays} days.</p>
          </>
        ) : last.payment === 'Awaiting Payment' ? (
          <>
            <p>We’ve received your order. Your payment status is <strong className="font-medium">Awaiting Payment</strong>.</p>
            <p>Please pay <strong className="font-medium">RM{last.total}</strong> with our DuitNow QR, then upload your receipt on <strong className="font-medium">Track Order</strong> (button below). We start your invitation after your payment is verified; it’s usually ready in {site.processingTime}.</p>
          </>
        ) : (
          <>
            <p>We’ve received your order and payment receipt. Your payment status is <strong className="font-medium">Pending Verification</strong> until we check it.</p>
            <p>Once your payment is confirmed, your invitation is usually ready in {site.processingTime}. We’ll contact you if anything else is needed.</p>
          </>
        )}
        <p>Questions? Message us on Threads <a href={site.ordering.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{site.ordering.handle}</a> with your order number.</p>
      </div>
      <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <Link to={track} className="btn btn-solid w-full sm:w-auto">{last.payment === 'Awaiting Payment' ? 'Pay & upload receipt' : 'Track your order'}</Link>
        <Link to="/" className="btn btn-outline w-full sm:w-auto">Back to home</Link>
      </div>
    </div>
  );
}

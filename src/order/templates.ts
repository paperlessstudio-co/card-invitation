/**
 * Copyable customer message templates for Threads. Nothing is ever sent automatically (Threads has no supported
 * way to send messages for a business): the studio copies a message, pastes it in Threads and sends it.
 * Placeholders in {braces} are filled from the order. The studio can edit the texts in /admin → Messages.
 */
export interface Template { id: string; title: string; text: string }

export const DEFAULT_TEMPLATES: Template[] = [
  { id: 'received', title: 'Order received', text: 'Hi {firstName}! Thank you for your order {ref} ({design} · {package}). We’ve received your receipt and will verify the payment shortly. Track your order anytime: {track}' },
  { id: 'payment-confirmed', title: 'Payment confirmed', text: 'Hi {firstName}! Your payment of {amount} for order {ref} is confirmed. We’ll start on your design and send you a draft by {draftDue}. Thank you!' },
  { id: 'payment-issue', title: 'Payment issue', text: 'Hi {firstName}! We couldn’t verify your payment for order {ref}. Please check the amount ({amount}) and upload a new receipt on Track Order: {track}' },
  { id: 'draft-ready', title: 'Draft ready for approval', text: 'Hi {firstName}! Your draft for order {ref} is ready. Please check every detail (names, date, time, venue) and let us know if it’s approved or what you’d like changed. You have {revisionsLeft} minor revision(s) included.' },
  { id: 'revision-done', title: 'Revision done', text: 'Hi {firstName}! We’ve updated your draft for order {ref} as requested. Please have a look and let us know if it’s approved. Minor revisions left: {revisionsLeft}.' },
  { id: 'delivered', title: 'Final files delivered', text: 'Hi {firstName}! Your final invitation for order {ref} is ready 🎉\n\nDownload it here: {drive}\n\nPlease download and save your files within 7 days (by {downloadBy}). Files may be removed from Google Drive after that. Thank you for choosing paperless.co!' },
  { id: 'download-reminder', title: 'Download reminder', text: 'Hi {firstName}! A gentle reminder to download your invitation files for order {ref} by {downloadBy}: {drive}' },
  { id: 'quotation', title: 'Custom quotation', text: 'Hi {firstName}! Your quotation for custom invitation {ref} is {quote}. {quoteNote} It’s valid until {quoteValid}.\n\nTo approve and pay, open Track Order with your order number and phone number: {track}' },
  { id: 'update', title: 'General update', text: 'Hi {firstName}! Update on your order {ref}: {stage}.\n\nTrack it anytime: {track}' },
];

/** Fills {placeholders}; unknown or empty ones become "—" so nothing odd is sent. */
export const fillTemplate = (text: string, values: Record<string, string | number | null | undefined>) =>
  text.replace(/\{(\w+)\}/g, (_, k) => { const v = values[k]; return v === undefined || v === null || v === '' ? '—' : String(v); });

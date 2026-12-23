/**
 * Copyable customer message templates for Threads. Nothing is ever sent automatically (Threads has no supported
 * way to send messages for a business): the studio copies a message, pastes it in Threads and sends it.
 * Placeholders in {braces} are filled from the order. The studio can edit the texts in /admin → Messages.
 */
export interface Template { id: string; title: string; text: string }

export const DEFAULT_TEMPLATES: Template[] = [
  { id: 'received', title: 'Order received', text: 'Hi {firstName}! Thank you for your order {ref} ({design} · {package}). We’ve received your receipt and will verify the payment shortly. Please save your order number. Your draft and every update will be on Track Order, not in chat, so check back often: {track}' },
  { id: 'payment-confirmed', title: 'Payment confirmed', text: 'Hi {firstName}! Your payment of {amount} for order {ref} is confirmed. We’ll start on your design, and your draft will be on Track Order by {draftDue}. Please check there; we don’t send drafts by chat. Thank you!\n\nYour receipt (PDF) is ready to download on Track Order: {track}' },
  { id: 'payment-issue', title: 'Payment issue', text: 'Hi {firstName}! We couldn’t verify your payment for order {ref}. Please check the amount ({amount}) and upload a new receipt on Track Order: {track}' },
  { id: 'draft-ready', title: 'Draft ready for approval', text: 'Hi {firstName}! Your draft for order {ref} is ready on Track Order. Please check every detail (names, date, time, venue) and reply within 3 days to let us know if it’s approved or what you’d like changed. View the draft and tap Approve or Request changes on Track Order (please reply there, not in this chat): {track}\n\nMinor changes (spelling, names, date, time, venue or wording) can be requested at this stage. Minor revisions left: {revisionsLeft}.\n\nIf we don’t hear from you within 3 days, we’ll take the draft as approved and go ahead with your final files.' },
  { id: 'updated-draft', title: 'Updated draft ready', text: 'Hi {firstName}! Your updated draft for order {ref} is ready on Track Order!\nWe’ve made the requested corrections. Kindly review the updated version and reply within 3 days to let us know if everything looks good or if there’s anything else you’d like us to adjust. View the draft and tap Approve or Request changes on Track Order (please reply there, not in this chat): {track}\n\nMinor changes (spelling, names, date, time, venue or wording) can be requested at this stage. Minor revisions left: {revisionsLeft}.\n\nIf we don’t hear from you within 3 days, we’ll take the draft as approved and go ahead with your final files.' },
  { id: 'revision-done', title: 'Revision done', text: 'Hi {firstName}! We’ve updated your draft for order {ref} as requested. Please check it again and reply within 3 days to let us know if it’s approved or what you’d like changed. View the draft and tap Approve or Request changes on Track Order (please reply there, not in this chat): {track}\n\nMinor changes (spelling, names, date, time, venue or wording) can be requested at this stage. Minor revisions left: {revisionsLeft}.\n\nIf we don’t hear from you within 3 days, we’ll take the draft as approved and go ahead with your final files.' },
  { id: 'delivered', title: 'Final files delivered', text: 'Hi {firstName}! Your final invitation for order {ref} is ready 🎉\n\nDownload it on Track Order with your order number and phone number: {track}\n\nPlease download and save your files within 7 days (by {downloadBy}). Files may be removed from Google Drive after that. Thank you for choosing paperless.co!' },
  { id: 'thank-you', title: 'Thank you + guest message', text: 'Thank you for choosing paperlessstudio.co to be part of your special occasion. We truly appreciate your trust and support. We hope you love the final design, and we’re wishing you a beautiful and memorable celebration! 🤍\n\nI’ve also included a sample invitation message that you can use to invite your guests to the event. Feel free to copy and share it via WhatsApp.\n\nIf you wish to make any changes to the wording or add any additional details, you may edit the message accordingly before sharing it with your guests.\n\nIf you have a moment, we’d love a short review. You can write one on Track Order: {track}' },
  { id: 'download-reminder', title: 'Download reminder', text: 'Hi {firstName}! A gentle reminder to download your invitation files for order {ref} by {downloadBy}: {drive}' },
  { id: 'quotation', title: 'Custom quotation', text: 'Hi {firstName}! Your quotation for custom invitation {ref} is {quote}. {quoteNote} It’s valid until {quoteValid}.\n\nTo approve and pay, open Track Order with your order number and phone number (you can also download the quotation as a PDF there): {track}' },
  { id: 'update', title: 'General update', text: 'Hi {firstName}! Update on your order {ref}: {stage}.\n\nTrack it anytime: {track}' },  // Wording for the couple to send to their guests (given with the finished digital card).
  { id: 'guest-rsvp', title: 'Guest wording (with RSVP)', text: "🕊️ UNDANGAN MAJLIS WALIMATUL URUS 🕊️\n🔗 {link}\n\nبِسْــــــــــــــــــمِ اللهِ الرَّحْمَنِ الرَّحِيْمِ\nاَلسَّلاَمُ عَلَيْكُمْ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ\n\nDengan penuh kesyukuran ke hadrat Ilahi, kami,\n{hosts}\nmenjemput Dato’/Datin/Tuan/Puan/Encik/Cik untuk bersama-sama meraikan walimatul urus {child} kami:\n\n{mainName}\nbersama pasangannya\n{partnerName}\n\nYang bakal berlangsung pada:\n\n╭─────────────── ✦\n🗓️ Tarikh: {eventDate}\n🕰️ Masa: {eventTime}\n📍 Tempat: {venue}\n╰─────────────── ✦\n\n*Kad jemputan digital dan RSVP boleh diakses melalui pautan di atas. Bagi memudahkan susun atur majlis, mohon sahkan kehadiran sebelum [RSVP deadline] di bahagian RSVP.\n\nSemoga kehadiran para undangan menyerikan lagi majlis, dan mahligai yang dibina mendapat keberkatan Allah SWT, insya-Allah.\n\nTerima kasih & salam hormat.\n\n─────────────── ✦\n📞 Hubungi:\n[Name] : [Phone number]\n[Name] : [Phone number]\n─────────────── ✦\n📍 Google Maps: [link]\n📍 Waze: [link]\n─────────────── ✦" },
  { id: 'guest', title: 'Guest wording (without RSVP)', text: "🕊️ JEMPUTAN MAJLIS PERKAHWINAN 🕊️\n\nAssalamualaikum Warahmatullahi Wabarakatuh\n\nDengan izin dan limpah kurnia-Nya, kami\n{hosts}\ndengan penuh rasa kesyukuran ingin menjemput\nDato’/Datin/Tuan/Puan/Encik/Cik\nke Majlis Perkahwinan {child} kami\n\n✦ {mainName} ✦\ndengan pilihan hatinya\n✦ {partnerName} ✦\n\nMaklumat majlis adalah seperti berikut:\n\n╭─────────────── ✦\n🗓️ Tarikh: {eventDate}\n⏰ Masa: {eventTime}\n📍 Tempat: {venue}\n╰─────────────── ✦\n\n{otherFamily}\n\nSemoga kehadiran Dato’/Datin/Tuan/Puan/Encik/Cik menyerikan lagi majlis kami dan mengiringi kedua mempelai dengan doa yang tulus.\n\nTerima kasih & salam hormat. 🤍" },
];

/**
 * Earlier default wordings. The admin saves every template's text, so a saved text that is still one of these
 * (the owner never changed it) is shown as today's default instead.
 */
export const PREVIOUS_DEFAULTS: Record<string, string[]> = {
  // First in each list: the wording before drafts and updates moved to Track Order only (owner, 2026-12-23).
  // Last in the draft lists: the 24-hour wording before 2026-12-23 (owner: 3 days).
  // Before 2026-12-14 (owner: customers must reply within 24 hours of the draft; after that = approved, final goes ahead).
  'draft-ready': ['Hi {firstName}! Your draft for order {ref} is ready. Please check every detail (names, date, time, venue) and reply within 3 days to let us know if it’s approved or what you’d like changed. You can view the draft and tap Approve or Request changes on Track Order: {track}\n\nMinor changes (spelling, names, date, time, venue or wording) can be requested at this stage. Minor revisions left: {revisionsLeft}.\n\nIf we don’t hear from you within 3 days, we’ll take the draft as approved and go ahead with your final files.', 'Hi {firstName}! Your draft for order {ref} is ready. Please check every detail (names, date, time, venue) and let us know if it’s approved or what you’d like changed. You have {revisionsLeft} minor revision(s) included.', 'Hi {firstName}! Your draft for order {ref} is ready. Please check every detail (names, date, time, venue) and reply within 24 hours to let us know if it’s approved or what you’d like changed. You have {revisionsLeft} minor revision(s) included.\n\nIf we don’t hear from you within 24 hours, we’ll take the draft as approved and go ahead with your final files.', 'Hi {firstName}! Your draft for order {ref} is ready. Please check every detail (names, date, time, venue) and reply within 24 hours to let us know if it’s approved or what you’d like changed. You can view the draft and tap Approve or Request changes on Track Order: {track} You have {revisionsLeft} minor revision(s) included.\n\nIf we don’t hear from you within 24 hours, we’ll take the draft as approved and go ahead with your final files.'],
  'updated-draft': ['Hi {firstName}! Your updated draft for order {ref} is ready!\nWe’ve made the requested corrections. Kindly review the updated version and reply within 3 days to let us know if everything looks good or if there’s anything else you’d like us to adjust. You can view the draft and tap Approve or Request changes on Track Order: {track}\n\nMinor changes (spelling, names, date, time, venue or wording) can be requested at this stage. Minor revisions left: {revisionsLeft}.\n\nIf we don’t hear from you within 3 days, we’ll take the draft as approved and go ahead with your final files.', 'Hi {firstName}! Your updated draft for order {ref} is ready!\nWe’ve made the requested corrections. Kindly review the updated version and let us know if everything looks good or if there’s anything else you’d like us to adjust. Once approved, we’ll proceed with the final high-quality files.', 'Hi {firstName}! Your updated draft for order {ref} is ready!\nWe’ve made the requested corrections. Kindly review the updated version and reply within 24 hours to let us know if everything looks good or if there’s anything else you’d like us to adjust.\n\nIf we don’t hear from you within 24 hours, we’ll take the draft as approved and go ahead with your final files.', 'Hi {firstName}! Your updated draft for order {ref} is ready!\nWe’ve made the requested corrections. Kindly review the updated version and reply within 24 hours to let us know if everything looks good or if there’s anything else you’d like us to adjust. You can view it and tap Approve or Request changes on Track Order: {track}\n\nIf we don’t hear from you within 24 hours, we’ll take the draft as approved and go ahead with your final files.'],
  received: ['Hi {firstName}! Thank you for your order {ref} ({design} · {package}). We’ve received your receipt and will verify the payment shortly. Track your order anytime: {track}'],
  delivered: ['Hi {firstName}! Your final invitation for order {ref} is ready 🎉\n\nDownload it here: {drive}\n\nPlease download and save your files within 7 days (by {downloadBy}). Files may be removed from Google Drive after that. Thank you for choosing paperless.co!'],
  // Before 2026-12-17 (owner: receipt and quotation PDFs on Track Order).
  'payment-confirmed': ['Hi {firstName}! Your payment of {amount} for order {ref} is confirmed. We’ll start on your design and send you a draft by {draftDue}. Thank you!\n\nYour receipt (PDF) is ready to download on Track Order: {track}', 'Hi {firstName}! Your payment of {amount} for order {ref} is confirmed. We’ll start on your design and send you a draft by {draftDue}. Thank you!'],
  quotation: ['Hi {firstName}! Your quotation for custom invitation {ref} is {quote}. {quoteNote} It’s valid until {quoteValid}.\n\nTo approve and pay, open Track Order with your order number and phone number: {track}'],
  // 2026-12-17: draft approval / reviews on Track Order added to the wording (older texts last in each list).
  'revision-done': ['Hi {firstName}! We’ve updated your draft for order {ref} as requested. Please check it again and reply within 3 days to let us know if it’s approved or what you’d like changed. You can view the draft and tap Approve or Request changes on Track Order: {track}\n\nMinor changes (spelling, names, date, time, venue or wording) can be requested at this stage. Minor revisions left: {revisionsLeft}.\n\nIf we don’t hear from you within 3 days, we’ll take the draft as approved and go ahead with your final files.', 'Hi {firstName}! We’ve updated your draft for order {ref} as requested. Please have a look and let us know if it’s approved. Minor revisions left: {revisionsLeft}.', 'Hi {firstName}! We’ve updated your draft for order {ref} as requested. Please have a look and reply within 24 hours to let us know if it’s approved or what you’d like changed. Minor revisions left: {revisionsLeft}.\n\nIf we don’t hear from you within 24 hours, we’ll take the draft as approved and go ahead with your final files.', 'Hi {firstName}! We’ve updated your draft for order {ref} as requested. Please have a look and reply within 24 hours to let us know if it’s approved or what you’d like changed. You can view it and tap Approve or Request changes on Track Order: {track} Minor revisions left: {revisionsLeft}.\n\nIf we don’t hear from you within 24 hours, we’ll take the draft as approved and go ahead with your final files.'],
  'thank-you': ['Thank you for choosing paperlessstudio.co to be part of your special occasion. We truly appreciate your trust and support. We hope you love the final design, and we’re wishing you a beautiful and memorable celebration! 🤍\n\nI’ve also included a sample invitation message that you can use to invite your guests to the event. Feel free to copy and share it via WhatsApp.\n\nIf you wish to make any changes to the wording or add any additional details, you may edit the message accordingly before sharing it with your guests.'],
};

/** The messages that ask the customer to check a draft. */
const DRAFT_TEMPLATES = ['draft-ready', 'updated-draft', 'revision-done'];
/**
 * Owner, 2026-12-23: customers have 3 days (was 24 hours) to check a draft. A draft message the studio reworded itself
 * keeps its wording; only a "24 hours" / "24 jam" in it becomes 3 days / 3 hari.
 */
export const draftReplyDays = (id: string, text: string) => (DRAFT_TEMPLATES.includes(id)
  ? text.replace(/24[\s-]*(?:hours?|hrs?)\b/gi, '3 days').replace(/24[\s-]*jam\b/gi, '3 hari') : text);

/** Templates whose wording depends on which family hosts the majlis (pihak perempuan / lelaki). */
export const GUEST_TEMPLATES = ['guest-rsvp', 'guest'];

/**
 * Fills {placeholders}; unknown or empty ones become "—" so nothing odd is sent. A line that is only an empty
 * placeholder is left out (e.g. no other family to mention), and extra blank lines are tidied up.
 */
export const fillTemplate = (text: string, values: Record<string, string | number | null | undefined>) => {
  const empty = (k: string) => { const v = values[k]; return v === undefined || v === null || v === ''; };
  return text.split('\n').filter((line) => { const m = /^\s*\{(\w+)\}\s*$/.exec(line); return !(m && empty(m[1])); }).join('\n')
    .replace(/\{(\w+)\}/g, (_, k) => (empty(k) ? '—' : String(values[k])))
    .replace(/\n{3,}/g, '\n\n').trim();
};

const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
/** 2026-12-12 → "Sabtu, 12 Disember 2026". */
export const tarikhMelayu = (iso?: string | null) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${HARI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d} ${BULAN[m - 1]} ${y}`;
};

/**
 * Names for the guest wording. side 'bride': the bride's parents host ("puteri kami"), the groom's family is
 * mentioned at the end; side 'groom': the other way round. Events with one name (birthday, aqiqah…) use it as is.
 */
export function guestValues(ev: Record<string, string>, side: 'bride' | 'groom', link: string) {
  const bride = side === 'bride';
  const couple = !!(ev.bride || ev.groom);
  return {
    hosts: (bride ? ev.bp : ev.gp) || '[Parents’ names]',
    child: bride ? 'puteri' : 'putera',
    mainName: couple ? (bride ? ev.bride : ev.groom) : ev.main,
    partnerName: couple ? (bride ? ev.groom : ev.bride) : '',
    otherFamily: (bride ? ev.gp : ev.bp) ? `Bersama-sama keluarga pengantin ${bride ? 'lelaki' : 'perempuan'},\n${bride ? ev.gp : ev.bp}` : '',
    eventDate: tarikhMelayu(ev.date), eventTime: ev.time, venue: ev.venue, link,
  };
}

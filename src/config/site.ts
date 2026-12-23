/**
 * ============================================================
 *  PAPERLESS.CO — CENTRAL SITE CONFIGURATION
 * ============================================================
 *  Edit this one file to change the studio name, contact details,
 *  social links, pricing and ordering text everywhere on the site.
 *  Nothing else in the code hard-codes these values.
 */

/** Revision policy — shown in the design details and in the terms. */
const revisions = 'Up to 2 minor revisions are included. Major design changes or additional revisions may incur extra charges.';

/** RSVP add-on price (RM), for any package and for custom designs. */
const rsvpPrice = 15;

/** PDF add-on price (RM): a PDF of the Animated Video Invitation's pages, for the Animated Video Invitation and the Digital Invitation Bundle. */
const pdfPrice = 2;

/** An add-on. `packages` limits it to those package ids (leave it out = every package). */
type Addon = { id: string; label: string; price: number; text: string; packages?: string[] };

export const site = {
  /** Studio name shown in the header, footer, page titles and order messages. */
  name: 'paperless.co',
  /** Short line used under the logo and in search results. */
  tagline: 'Your moments, beautifully invited.',
  /** Small line under the wordmark. */
  descriptor: 'Digital Invitations',
  /**
   * Public website address (used for SEO / social sharing). No trailing slash.
   * A build can override it with the VITE_SITE_URL environment variable.
   */
  url: 'https://paperlessstudio.co',
  /** Where the studio is based (shown in the footer). */
  location: 'Malaysia',

  /**
   * How customers place orders — Threads only (no WhatsApp). Tapping "Enquire via Threads" opens this
   * Threads profile and copies a ready-made enquiry message; the customer taps Message, pastes and sends.
   */
  ordering: {
    /** Where the "Message us" buttons go. */
    channelName: 'Threads',
    /** Your Threads handle (shown on the site). */
    handle: '@paperlessstudio.co',
    /** Link opened by the "Message us" buttons. */
    url: 'https://www.threads.com/@paperlessstudio.co',
  },

  contact: {
    /** Contact email, e.g. 'hello@paperlessstudio.co'. Leave '' to hide it. */
    email: '',
    /** Typical reply time shown on the contact page. */
    responseTime: 'We usually reply within a day.',
  },

  social: {
    /** Full profile URLs. Leave '' to hide a link. */
    threads: 'https://www.threads.com/@paperlessstudio.co',
    instagram: '',
    tiktok: '',
  },

  /**
   * Price list. These are the STANDARD prices, used by every design that has no prices of its own.
   * A design can have its own prices: add "price": { "image": 10, "video": 15, ... } to its entry in
   * src/data/designs.json (keys are the package ids below). Every price on the site — cards, the design
   * modal, design pages, price lists and enquiry messages — is read through packagePrice() in
   * src/data/catalogue.ts, so a price only ever needs changing in one place.
   * Set showPrices: false to hide all prices.
   */
  pricing: {
    showPrices: true,
    /**
     * PROMO (owner, 2026-12-12): "promo for all combo video n static for only RM10".
     * While `active` is true, every catalogue design's package listed in `prices` costs that amount (the normal
     * price is shown crossed out). Custom designs are not included. To END the promo: set active to false.
     */
    promo: {
      active: true,
      label: 'Promo',
      /** Promo price per package id, for every catalogue design. */
      prices: { 'video-image': 10 } as Record<string, number>,
      /** Line in the banner at the top of every page. */
      banner: 'Promo: Digital Invitation Bundle (Animated Video Invitation + Digital E-Card) only RM10 for every design',
    },
    currency: 'RM',
    /** Small print under the price list. */
    note: 'One event · one video · front & back images',
    /** Shown under the standard price list, because some designs have their own prices. */
    standardNote: 'Standard prices. Some designs have their own prices, shown on each design.',
    // Owner, 2026-12-19: the static image is two images, front and back, like a printed card in digital form.
    packages: [
      { id: 'image', label: 'Digital E-Card', short: 'Digital E-Card', price: 8, text: 'Two personalised image cards, a front and a back, like a printed card in digital form.' },
      { id: 'video', label: 'Animated Video Invitation', short: 'Animated Video Invitation', price: 12, text: 'An animated invitation video with motion graphics and transitions.' },
      { id: 'video-image', label: 'Digital Invitation Bundle', short: 'Digital Invitation Bundle', price: 15, text: 'The Animated Video Invitation plus the Digital E-Card (front and back) — share them with your guests.' },
    ],
    /**
     * Add-ons a customer can put on a package (the price is added to the package price). `packages` limits an
     * add-on to those packages (the PDF needs a video). A design can override an add-on price in designs.json with
     * the same id, e.g. "price": { "rsvp": 15 }.
     */
    addons: [
      { id: 'rsvp', label: 'RSVP', price: rsvpPrice, text: 'Add RSVP for your guests to any package.' },
      { id: 'pdf', label: 'PDF of Animated Video Invitation', price: pdfPrice, text: 'Every page of your Animated Video Invitation as one PDF file, easy to share and print. With the Animated Video Invitation or the Digital Invitation Bundle.', packages: ['video', 'video-image'] },
      // Owner, 2026-12-17: Express +RM5, first draft within 24 hours after the payment is confirmed.
      { id: 'express', label: 'Express (draft in 24 hours)', price: 5, text: 'Your first draft within 24 hours after your payment is confirmed. Perfect when your event is close.' },
    ] as Addon[],
    custom: {
      label: 'Custom Design',
      /** Starting price. RSVP is NOT included in it; RSVP is the same +RM15 add-on as for catalogue designs. */
      from: 25,
      /**
       * Starting price per package for a custom design (owner, 2026-12-12). The final price is always set by a
       * quotation that the customer approves before paying. Add-ons (RSVP, PDF) are the same as for catalogue designs.
       */
      packages: { image: 25, video: 35, 'video-image': 45 } as Record<string, number>,
      /** Days a quotation stays valid after it is sent. */
      quoteValidDays: 3,
      text: 'A personalised invitation created from your theme, colour palette or a sample design you love.',
      rsvpNote: 'RSVP is not included in the starting price.',
      rsvpHelp: `RSVP can be added for +RM${rsvpPrice}.`,
      features: [
        'Personalised design',
        'Custom colour palette',
        'Custom theme and illustration',
        'Customer-provided references accepted',
        'Personalised invitation details',
      ],
    },
  },

  /** Revision policy (shown in the design details and the terms). */
  revisions,

  /** What can be personalised on any catalogue design. */
  customisable: 'Names, date, time, venue, full address and invitation wording, the colour theme (from the options shown for the design) and the song in the video. Want other colours or your own reference? Choose a Custom Design.',

  /** Shown on every design page: what can be changed on request for any design. */
  designOptions: {
    title: 'Choose a colour theme · song can be changed',
    items: [
      { label: 'Colour theme', text: 'Choose one of the colour themes shown for this design (birthday designs come in the colours shown). Other colours are only available as a Custom Design.' },
      { label: 'Song', text: 'For Animated Video Invitations, the music can be changed to a song of your choice, on every design.' },
    ],
    note: 'Your chosen colour theme appears in your first draft · write your song in the order form.',
  },

  /** Ordering steps shown on the homepage and How to Order page. */
  orderSteps: [
    { title: 'Place your order', text: 'Choose a design and package, then fill in our order form. Pay by DuitNow QR, upload your receipt and save your order number.' },
    { title: 'Share your details', text: 'Your event details, wording and any special requests go in the same form. We start once your payment is verified.' },
    { title: 'Get your design preview', text: 'Your draft is usually ready within 1–2 working days after your payment is confirmed. It appears on Track Order, not in chat. Check it there within 3 days, then approve it or request changes.' },
    { title: 'Confirm & receive', text: 'Once approved, your final design in high quality is ready to download from Track Order.' },
  ],

  /** When the first draft is ready (keep in step with DRAFT_WORKING_DAYS in src/order/shared.ts). */
  draftTime: '1–2 working days',

  /** Estimated completion time. */
  processingTime: '2–4 working days',

  /** What customers should prepare before ordering. */
  whatToPrepare: [
    { title: 'Event details', items: ['Type of event (wedding / engagement / birthday etc.)', 'Full names', 'Date & day of event', 'Time', 'Venue & full address'] },
    { title: 'Additional information', items: ['RSVP contact number (if any)', 'RSVP deadline (if any)', 'Event itinerary (if any)', 'Special message or wording'] },
    { title: 'Design preference', items: ['Colour theme (from the design’s options; any colour for a custom design)', 'Reference design (if any)', 'Preferred font / style', 'Photos (if any)', 'Music choice (if any) — for Animated Video Invitations'] },
    { title: 'Other requests', items: ['Any special requests or additional details you’d like to include'] },
  ],

  /** Terms & conditions. */
  terms: [
    { title: 'Payment', text: 'Full payment is required before the design process begins. Pay by DuitNow QR and upload your receipt; your order is confirmed only after we verify the payment.' },
    { title: 'Processing time', text: 'Your first draft is usually ready within 1–2 working days after your payment is confirmed (24 hours with Express). Estimated completion: 2–4 working days.' },
    { title: 'File storage & download', text: 'All files will be available for 7 days from the delivery date. Please download and save your videos and images within this period.' },
    { title: 'Design & revision', text: revisions },
    { title: 'Digital delivery', text: 'All invitations will be delivered through Google Drive. Your download link appears on Track Order.' },
    // Owner, 2026-12-23 (was 24 hours): reply within 3 days of the draft; no reply = approved, the final goes ahead.
    { title: 'Final approval', text: 'Your draft is placed on Track Order for your approval before final delivery; drafts are not sent by chat. Please double-check all details and reply on Track Order within 3 days of your draft appearing there, to approve it or tell us what you’d like changed. If we don’t hear from you within 3 days, the draft is taken as approved and we will proceed with your final files. One approval; further changes may incur charges.' },
    { title: 'Custom designs', text: 'Custom design pricing starts from RM25 and depends on your requirements. RSVP is not included in the custom starting price. Custom work begins after you approve the quotation and pay in full.' },
  ],
  termsImportant: [
    'Files may be removed from Google Drive after 7 days from the delivery date.',
    'Please download and save your videos and images within this period.',
    'Please save your order number and check Track Order often. Your draft and all updates appear there, not in chat.',
    'Please check your draft and reply on Track Order within 3 days after it appears there. No reply within 3 days means the draft is approved and we will prepare your final files.',
    'paperless.co will not be responsible for lost files after the stated storage period.',
  ],
} as const;

export type Site = typeof site;

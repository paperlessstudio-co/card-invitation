/**
 * ============================================================
 *  PAPERLESS.CO — CENTRAL SITE CONFIGURATION
 * ============================================================
 *  Edit this one file to change the studio name, contact details,
 *  social links, pricing and ordering text everywhere on the site.
 *  Nothing else in the code hard-codes these values.
 */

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
   * How customers place orders. Tapping "Place an Order" opens this Threads profile and copies a
   * ready-made order message; the customer taps Message, pastes and sends.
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
    /**
     * Optional WhatsApp number in international format, digits only (e.g. '60123456789').
     * Leave '' to keep WhatsApp off the site. When filled in, order buttons open WhatsApp
     * with the message pre-filled instead of the copy-and-send panel.
     */
    whatsapp: '',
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
   * Price list. Packages are shown on every design page, the Pricing section and
   * in the order message. Edit the numbers here; set showPrices: false to hide them.
   */
  pricing: {
    showPrices: true,
    currency: 'RM',
    /** Small print under the price list. */
    note: 'One event · one video · one image',
    packages: [
      { id: 'video', label: 'Video Invitation', price: 12, text: 'An animated invitation video with motion graphics and transitions.' },
      { id: 'image', label: 'Image Invitation', price: 8, text: 'A personalised digital invitation card delivered as an image file.' },
      { id: 'video-image', label: 'Video + Image', price: 15, text: 'The animated video plus the image card — share both with your guests.' },
      { id: 'video-image-rsvp', label: 'Video + Image + RSVP', price: 30, text: 'The video and image card, plus RSVP for your guests.' },
    ],
    custom: { label: 'Custom Design', text: 'A personalised invitation created from your theme, colour palette or a sample design you love. Quoted based on your request.' },
  },

  /** Shown on every design page: what can be changed on request for any design. */
  designOptions: {
    title: 'Colour theme & song can be changed',
    items: [
      { label: 'Colour theme', text: 'Like the design but prefer other colours? We can recolour it to the theme you want.' },
      { label: 'Song', text: 'For video invitations, the music can be changed to a song of your choice.' },
    ],
    note: 'Available on request — just mention it in your order message.',
  },

  /** Ordering steps shown on the homepage and How to Order page. */
  orderSteps: [
    { title: 'Place your order', text: 'Browse our designs and select your preferred package.' },
    { title: 'Share your details', text: 'Tell us your event details, including wording and any special requests.' },
    { title: 'Get your design preview', text: 'We’ll prepare a draft based on your details for your approval.' },
    { title: 'Confirm & receive', text: 'Once approved, we’ll send you your final design in high quality.' },
  ],

  /** Estimated completion time. */
  processingTime: '2–4 working days',

  /** What customers should prepare before ordering. */
  whatToPrepare: [
    { title: 'Event details', items: ['Type of event (wedding / engagement / birthday etc.)', 'Full names', 'Date & day of event', 'Time', 'Venue & full address'] },
    { title: 'Additional information', items: ['RSVP contact number (if any)', 'RSVP deadline (if any)', 'Event itinerary (if any)', 'Special message or wording'] },
    { title: 'Design preference', items: ['Preferred theme or colour palette', 'Reference design (if any)', 'Preferred font / style', 'Photos (if any)', 'Music choice (if any) — for video invitations'] },
    { title: 'Other requests', items: ['Any special requests or additional details you’d like to include'] },
  ],

  /** Terms & conditions. */
  terms: [
    { title: 'Payment', text: 'Full payment is required before the design process begins.' },
    { title: 'Processing time', text: 'Estimated completion: 2–4 working days.' },
    { title: 'File storage & download', text: 'All files will be available for 7 days from the delivery date. Please download and save your videos and images within this period.' },
    { title: 'Design & revision', text: 'Up to 2 minor revisions are included. Additional revisions may incur extra charges.' },
    { title: 'Digital delivery', text: 'All invitations will be delivered through Google Drive.' },
    { title: 'Final approval', text: 'Please double-check all details before approval. One approval; further changes may incur charges.' },
  ],
  termsImportant: [
    'Files may be removed from Google Drive after 7 days from the delivery date.',
    'Please download and save your videos and images within this period.',
    'paperless.co will not be responsible for lost files after the stated storage period.',
  ],
} as const;

export type Site = typeof site;

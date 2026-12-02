/**
 * ============================================================
 *  PAPERLESS STUDIO — CENTRAL SITE CONFIGURATION
 * ============================================================
 *  Edit this one file to change the studio name, contact details,
 *  social links, pricing and ordering text everywhere on the site.
 *  Nothing else in the code hard-codes these values.
 */

export const site = {
  /** Studio name shown in the header, footer, page titles and WhatsApp messages. */
  name: 'Paperless Studio',
  /** Short line used under the logo and in search results. */
  tagline: 'Digital invitations for life’s special moments',
  /** Public website address (used for SEO / social sharing). No trailing slash. */
  url: 'https://paperlessstudio.co',
  /** Where the studio is based (shown in the footer). */
  location: 'Malaysia',

  contact: {
    /**
     * WhatsApp number in international format, digits only (no +, spaces or dashes).
     * Example: Malaysia 018-909 4773  →  '60189094773'
     */
    whatsapp: '60189094773',
    /** How the number is displayed on the site. */
    whatsappDisplay: '+60 18-909 4773',
    /** Contact email, e.g. 'hello@paperlessstudio.co'. Leave '' to hide it. */
    email: '',
    /** Typical reply time shown on the contact page. */
    responseTime: 'We usually reply within a few hours, 9am – 9pm daily.',
  },

  social: {
    /** Full profile URLs. Leave '' to hide an icon. */
    instagram: 'https://www.instagram.com/paperlessstudio.co',
    threads: 'https://www.threads.net/@paperlessstudio.co',
    tiktok: '',
  },

  /**
   * Pricing. Set `showPrices: true` and fill in the numbers to display prices
   * on every design page and to enable the price filter. While false, the site
   * says "Pricing shared on WhatsApp".
   */
  pricing: {
    showPrices: false,
    currency: 'RM',
    static: { from: null as number | null, label: 'Static Invitation', note: 'Personalised image card (PNG / JPG)' },
    video: { from: null as number | null, label: 'Video Invitation', note: 'Animated MP4 with motion & transitions' },
    custom: { from: null as number | null, label: 'Custom Design', note: 'Created from your references & ideas' },
  },

  /** Ordering steps shown on the homepage and How to Order page. */
  orderSteps: [
    { title: 'Explore the collection', text: 'Browse by occasion, style or colour and save the designs you love.' },
    { title: 'Choose your favourite design', text: 'Note the design code and pick a static card, a video, or both.' },
    { title: 'Send your event details', text: 'Message us on WhatsApp with names, date, time, venue and wording.' },
    { title: 'Review your personalised design', text: 'We send a draft for you to check. Small tweaks are part of the process.' },
    { title: 'Receive your final invitation', text: 'Your finished files arrive on WhatsApp, ready to share with guests.' },
  ],

  /** Typical turnaround, shown on How to Order. */
  turnaround: {
    static: '1 – 3 working days',
    video: '3 – 5 working days',
    custom: 'From 5 working days, depending on the brief',
  },
} as const;

export type Site = typeof site;

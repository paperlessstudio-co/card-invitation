# Kad Kahwin Digital · Wardah & Nasrul

A mobile wedding e-card (kad kahwin digital) in Malay. It is a single static page: `index.html` plus `assets/`.

- **Cover:** doors that open with a *Buka Jemputan* button.
- **Invitation:** the main card, the invitation from the parents, the event details and the programme (aturcara). Each part fades in as the guest scrolls.
- **Bottom bar with popups:**
  - **Lokasi:** Google Maps and Waze links.
  - **Kalendar:** a month view, a countdown, Google Calendar and an `.ics` file for Apple Calendar.
  - **Hubungi:** a Call and WhatsApp button for each contact.
  - **Kehadiran:** the RSVP form.
  - **Ucapan:** a wishes form and the list of wishes.
- **Artwork:** the floral and ribbon frame comes from the Canva design (`assets/source/`). `assets/bg-tall.jpg` is the back frame stretched to phone proportions.

## Editing

Text is written directly in `index.html`. The settings are in the `CONFIG` block at the top of the `<script>`:

| Setting | What it is for |
|---|---|
| `start`, `end` | Event time (countdown and calendar) |
| `gmaps`, `waze` | Location links. Replace them with the exact pin if you have one |
| `contacts` | Names and phone numbers. A number that still contains `x` disables its Call and WhatsApp buttons |
| `rsvpWhatsapp` | WhatsApp number that receives RSVPs and wishes when Supabase is not used |
| `supabase` | `url` and `anonKey` for storing RSVPs and wishes in a database |

Also check `assets/majlis.ics` (the date and time) whenever the date changes.

## Where RSVPs and wishes go

1. **Supabase** (recommended): fill in `CONFIG.supabase`. Create a free project at supabase.com, open the SQL Editor, run `supabase.sql`, then copy the Project URL and the anon key from *Project Settings → API*. Guests can submit RSVPs but cannot read the RSVP list. Wishes are shown to everyone. RSVPs can be viewed in the *Table Editor*.
2. **WhatsApp**: if Supabase is empty and `rsvpWhatsapp` holds a real number, *Hantar* opens WhatsApp with the message already filled in.
3. **Preview**: if neither is set, the data is saved in the visitor's own browser only.

## Hosting

This is a static site, so GitHub Pages, Netlify or Cloudflare Pages all work. Upload the whole folder (`index.html` and `assets/`).

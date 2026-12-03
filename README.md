# Paperless Studio — Digital Invitation Catalogue

An editorial catalogue website for **paperlessstudio.co**. Wedding and Engagement show the studio's own completed
designs (W01…, E01…); the other occasion collections still hold generated sample designs (artwork in three
colourways, three mockups and an animated video preview each) until they are replaced. Customers browse, filter,
preview and order through a ready-made message sent on Threads.

## What's inside

| | |
|---|---|
| **Website** | React 19 + TypeScript + Vite 6 + Tailwind CSS 4 + React Router 7, pre-rendered to static HTML (51 pages) |
| **Designs** | 6 studio portfolio designs (W01–W02, E01–E04) + 24 generated samples in 7 collections |
| **Mockups** | 72 for the samples (flat lay, standing editorial, close-up detail) |
| **Videos** | 30 unique MP4 previews (portfolio: full videos with music; samples: 7 s) |
| **Ordering** | “Place an Order” prepares a message (design, code, package & price, colour) to copy and send on Threads |

```
card invitation/original references/   earlier client work used as style reference (not published on the site)
public/assets/<collection>/<CODE>/     generated artwork, mockups, video + poster for every design
src/
  config/site.ts                       ← studio name, Threads, prices, steps, what-to-prepare, terms (edit here)
  data/designs.json                    ← every design (edit here to add / change designs)
  data/collections.ts                  collection titles & intros
  components/                          Header/Footer (Layout), cards, video player, filters, sections
  pages/                               Home, Collections, Collection, Design, About, How to Order, Custom, Contact
  styles/index.css                     design tokens (colours, type, motion) + base components
studio/                                the generator that drew every invitation, mockup and video
scripts/                               prerender, asset check, end-to-end browser test
docs/ADDING-DESIGNS.md                 how to add new designs (no coding needed)
```

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # production build in dist/ (type-check + build + pre-render)
npm run preview      # serve dist/
npm run check        # verify every image / video referenced in designs.json
npm run test:e2e     # browser test of all pages (needs Playwright + Chromium)
```

## Edit contact details & prices

Everything lives in **`src/config/site.ts`** — Threads handle, price list, processing time, the 4 ordering steps,
the *What to prepare* checklist and the terms & conditions. No other file hard-codes them.
(An optional WhatsApp number can be added there later; it is empty, so no WhatsApp links appear.)

## Add designs

See **[docs/ADDING-DESIGNS.md](docs/ADDING-DESIGNS.md)** — upload a folder of images, add one block to
`src/data/designs.json`, commit. The design appears in its collection, search and filters automatically.

## Studio portfolio (your completed designs)

Completed designs are catalogued with studio codes — `W` Wedding, `E` Engagement, `B` Birthday,
`A` Baby, Aqiqah & Children's Events, `M` Modern & Minimalist, `S` Special Occasions — named like
`W01 — Wedding Floral Elegance`. See **[docs/CATALOGUE.md](docs/CATALOGUE.md)** for the register.

```bash
node scripts/catalogue.mjs scan       # check the Drive "My Design" folder for new (not yet catalogued) files
node scripts/catalogue.mjs next       # next free code per category
node scripts/catalogue.mjs register   # refresh docs/CATALOGUE.md
```

Originals stay unaltered in Google Drive; the site uses resized copies in `public/portfolio/<CODE>/`.

## Deploy

The site is a static build (`dist/`), so any static host works.

### Vercel (recommended)
1. Sign in at vercel.com with GitHub → **Add New… → Project** → import `paperlessstudio-co/card-invitation`.
2. Framework preset **Vite** is detected (settings are in `vercel.json`). Choose the branch to deploy, then **Deploy**.
3. Your URL will look like `https://card-invitation.vercel.app`. Add `paperlessstudio.co` under **Settings → Domains**.

### Netlify
**Add new site → Import from Git** → pick the repo. `netlify.toml` already sets `npm run build` and `dist`.

### GitHub Pages (sub-folder)
Build with the repository path as base: `BASE_PATH=/card-invitation/ npm run build`, then publish `dist/`.

## Regenerating artwork (optional)

```bash
cd studio && npm install
npm run invitations   # artwork + colourways   → public/assets/…/invitation*.webp, colourway-*.webp
npm run mockups       # 3 mockups per design  → mockup-0{1,2,3}.webp
npm run videos        # animated previews     → preview.mp4 + poster.webp
npm run catalogue     # refresh src/data/designs.json
npm run brand         # og-image.jpg + apple-touch-icon.png
```

The generator draws every invitation in HTML/SVG (hand-built ornament library: watercolour roses, botanicals,
Islamic geometry, songket pucuk rebung, ketupat, pelita, lanterns…), renders it with Chromium, composes mockup
scenes with procedural surfaces (linen, travertine, marble, oak, velvet, satin, batik), envelopes, wax seals,
ribbons and soft window light, and records each video frame-by-frame from paused CSS animations before encoding
with ffmpeg. It needs Node 20+, Python 3 with Pillow, ffmpeg and Playwright's Chromium.

All names, dates and venues on the sample designs are fictional and marked **Sample design**.

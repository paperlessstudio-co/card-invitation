# Enhancement 2026-12-07: status (working notes)

Owner request: improve (not rebuild) the catalogue: new prices for W02/W03/E05, custom design from RM25 with RSVP
excluded, Design Details Modal with static/video preview, package selection, Threads-only enquiries with copyable
templates, Similar Designs, NEW/BESTSELLER labels, copy code, share. Approved answers: rename packages globally
(prices unchanged for other designs), NEW on E05 only, no BESTSELLER. Later change from the owner: RSVP is a
+RM15 add-on on ANY package for every design, and for custom designs (replaces the RSVP package). Deploy
`catalogue/` to the Pages branch after tests pass (only `catalogue/`; never touch the Arien & Amir e-card at the root).

## Done
- `src/config/site.ts`: package labels/short names, `pricing.standardNote`, `pricing.custom` (from 25, rsvpNote,
  rsvpHelp, features), shared `revisions`, `customisable`; WhatsApp field removed.
- `src/data/designs.json`: `price` on W02, W03, E05 ({image 10, video 15, video-image 20, video-image-rsvp 35});
  `labels: ["new"]` on E05. All other entries unchanged (verified key-by-key).
- `src/data/catalogue.ts`: `Label`, `labelText`, `hasOwnPrices`, `packageLabel`, `formatNames`, `similarDesigns`.
- `src/lib/util.ts`: owner's enquiry + custom templates, `helloMessage`, `copyText`, counted `lockScroll`; `waLink` removed.
- `src/components/Order.tsx`: Threads only, shared helpers, "Nothing is sent automatically" wording.
- `src/components/DesignModal.tsx` (new) + mounted in `Layout.tsx` (`<DesignModalHost />`).
- `src/components/Cards.tsx`: card opens modal, "View Details", labels, `from RMx` via `money()`.
- `src/components/Browser.tsx`: price filter shown only when thresholds split designs (stays hidden now, as before).
- `src/components/Sections.tsx`: CustomBand (Custom invitations, Starting from RM25, features, RSVP note,
  Request Custom Design); `PriceList` takes optional `design`, custom row "Starting from RM25" + RSVP note, standard note.
- `src/pages/Design.tsx`: same packages/prices, selected summary, Enquire via Threads / Request Custom Design,
  copy code, share, labels, revisions, `PriceList design={d}`, Similar designs via `similarDesigns`.
- `src/pages/Info.tsx`: Custom Design page price block, Contact copy, FAQ "How much is a custom design?".
- `src/components/ui.tsx` (whatsapp icon removed; copy/share/check icons), `src/styles/index.css` (`.tag-label`,
  modal animation; `.btn-wa` removed).
- `npx tsc --noEmit` clean; `npm run check` passes; Pages build OK; screenshots on desktop 1440 and mobile 390 look right,
  no console errors.

## RSVP add-on (owner, later the same day)
- `site.ts` `pricing.addons` (RSVP +RM15, constant `rsvpPrice`); RSVP package removed; custom rsvpHelp "RSVP can be added for +RM15."
- `catalogue.ts` `addonPrice`, `totalPrice`, `selectionLabel`; message "Package: … + RSVP add-on (+RM15)" and total price.
- Modal + design page: "Add RSVP +RM15" checkbox; price lists show an "RSVP add-on +RM15" row.

## Colour themes (owner, later the same day)
- `colourThemes` (1–2 per design, approved list) in `designs.json`; `colourOptions()`; `ColourThemePicker` in the modal
  and design page; `Colour Theme:` line in the enquiry; wording: no free colour requests, song changeable on every design.
- Colour previews (owner: "only change the colour theme, not redesign"): `scripts/recolour.py` +
  `scripts/colour-themes.json` made 24 previews (+ the pages of E04/E05) in `public/portfolio/<CODE>/themes/<slug>/`.
  Modal preview, pages and design page gallery switch to the chosen theme; picker shows a small preview per option;
  palette row follows the theme; video note "in the original colours". B02 Sunny Yellow swatch → golden brown to
  match its preview. Tuned: B01 (only the pink frame, not skin/hair/teddy), B02 Sunny Yellow (no green patches),
  A01 Blush (clearly pink).
- Owner's changes after review: birthday (B01, B02) original colours only (themes removed); E01 → Soft Yellow, Pink &
  Champagne + Brown, Champagne & White; E02 Sage → Soft Purple, Champagne & Lilac; E04 → Soft Pink, Sage & Champagne +
  Olive, Red & Champagne; the rest approved. recolour.py gained `connected`, `lightnessMap`, `except`/`only` regions,
  `outsideBackground` (E04's satin shine and ribbons are the same colour, so their areas are marked by hand).
- Then: E04 option 3 → Olive, Red Wine & Champagne (wine red); E02 lilac option removed (Dusty Rose & Ivory only).
- Design page info column is no longer sticky (it is ~1,800px tall, so the bottom part was hard to reach).

## Tests (2026-12-07)
`npm run check`, `npx tsc --noEmit`, `npm run build`, `npm run test:e2e`: all pass (24 pages × desktop/mobile, plus
pricing for all 13 designs, modal, previews, packages, RSVP add-on, copy/share, Threads, similar designs, custom,
labels, mobile modal). Fixed during testing: modal setup re-ran on every design switch; closing now restores the
catalogue scroll position.

## Deployed
- 2026-12-07: `catalogue/` replaced on `claude/trusting-maxwell-etfksw` (commit 3bb4ddc, nothing outside `catalogue/`
  changed). Live smoke test on desktop + mobile: prices, modal, E05 video, Threads destination, custom RM25 + RSVP
  notice, no console errors or failed requests; root e-card still 200.

# Enhancement 2026-12-07: status (working notes)

Owner request: improve (not rebuild) the catalogue: new prices for W02/W03/E05, custom design from RM25 with RSVP
excluded, Design Details Modal with static/video preview, package selection, Threads-only enquiries with copyable
templates, Similar Designs, NEW/BESTSELLER labels, copy code, share. Approved answers: rename packages globally
(prices unchanged for other designs), RSVP package for W02/W03/E05 = RM35, NEW on E05 only, no BESTSELLER, deploy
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

## Pending
1. Update `scripts/e2e.mjs`: existing detail checks ("Place an Order" → "Enquire via Threads", message now
   `Design Code:` / `Design:` / `Package:` / `Price:`; RSVP check → `Package: Video + Image + RSVP` + `Price: RM30` on W01)
   and add tests: prices for all 13 designs (cards + modal), modal open/close (Escape, button, outside click, Back,
   deep link), filters preserved, scroll restored, static image + video src per code, no autoplay, package selection,
   copy message/code, share link, Threads popup, order panel above modal, similar designs, custom RM25 + RSVP notice,
   no WhatsApp links, NEW only on E05, mobile full-screen modal.
2. Run `npm run build && npm run test:e2e` (base `/`), fix failures.
3. Update `docs/ADDING-DESIGNS.md` (prices/labels/WhatsApp lines) and `docs/CATALOGUE.md` if needed.
4. Commit + push `claude/modest-hamilton-k4ckes`.
5. Deploy: build with `BASE_PATH=/card-invitation/catalogue/ VITE_SITE_URL=https://paperlessstudio-co.github.io/card-invitation/catalogue npm run build`,
   replace only `catalogue/` on `claude/trusting-maxwell-etfksw`, push, check the live URL returns 200.
6. Final report to the owner.

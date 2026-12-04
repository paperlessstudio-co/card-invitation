# paperlessstudio.co catalogue: notes for Claude

The owner runs **paperlessstudio.co**, a Malaysian digital invitation studio. They often write in casual Malay/Manglish
and work from a phone; reply in the same tone and keep instructions phone-friendly.

## Site

* React + Vite + Tailwind static site. All content settings live in `src/config/site.ts` (Threads ordering link, price
  list, steps, what-to-prepare, terms). **No WhatsApp or phone number, no Instagram** — the owner asked for Threads only.
* Ordering: Threads has no link that opens a DM with prefilled text (only post/follow web intents). So every order
  button is a real link to the Threads profile (opens the app on phones) that also copies the order message and
  shows a small panel with it — customer taps Message, pastes, sends. See `src/components/Order.tsx`.
* Brand name on the site is **paperless.co** (the owner's logo, `public/brand/`; header/footer use
  `logo-lockup*.webp`, icons use the ribbon bow). The Threads handle is still @paperlessstudio.co.
* The site has **4 collections only — Wedding, Engagement, Birthday, Baby & Family** — and shows **only the owner's
  portfolio designs**. All generated samples and the other collections were removed on 2026-12-04 at the owner's
  request (`studio/` is kept for reference only; `retired` in `studio/src/designs/index.mjs`). If an `S` or `M` design
  arrives, add its collection back to `src/data/collections.ts` (slug `special-occasions` / `modern-minimalist`).
* Every design is an entry in `src/data/designs.json`. `kind: "portfolio"` = a real completed studio design;
  anything else = a generated catalogue sample (codes `WED-001` … made by `studio/`).
* Live copy: GitHub Pages, sub-folder `/catalogue/` on branch `claude/trusting-maxwell-etfksw`
  (`https://paperlessstudio-co.github.io/card-invitation/catalogue/`). The root of that branch is a client e-card —
  never change anything outside `catalogue/` there. Build for it with
  `BASE_PATH=/card-invitation/catalogue/ VITE_SITE_URL=https://paperlessstudio-co.github.io/card-invitation/catalogue npm run build`.

## Cataloguing uploaded designs (standing instruction from the owner)

Whenever the owner uploads completed invitation designs (Google Drive folder *My Design*,
`https://drive.google.com/drive/folders/1womp89LiHG2jfxrIRiZf3uhrxRXqFwUS`, public, readable with curl):

1. `node scripts/catalogue.mjs scan` — lists the folder, skips files already catalogued (Drive ID or SHA-256),
   downloads only new files to `.intake/`.
2. Look at each new file (images directly; videos via extracted frames) and **group files that belong to the same
   design** (main card + extra pages such as Simpan Tarikh / Terima Kasih + its video). One design = one code.
3. Analyse event category, design style, theme and colour palette.
4. Pick the **primary event category** (if it fits several, choose the event it is for):
   `W` Wedding · `E` Engagement · `B` Birthday · `A` Baby, Aqiqah & Children's Events · `M` Modern & Minimalist ·
   `S` Special Occasions.
5. Assign the next **sequential** code in that category (`node scripts/catalogue.mjs next`), order new designs by
   upload/file order. Never reuse or renumber existing codes.
6. Name format: **`W01 — Wedding Floral Elegance`** → `code: "W01"`, `name: "Wedding Floral Elegance"`
   (category word + an elegant 2–3 word name describing the design).
7. **Do not alter the original design.** Only make web copies: images → `public/portfolio/<CODE>/invitation.webp`
   (+ `page-2.webp`…, 1080 px wide, plus `-sm` 540 px), video → `preview.mp4` (720 px, H.264, keep audio).
   Poster = the invitation image. No mockups, no edits, no cropping of the artwork.
8. Add the entry to `designs.json` (copy an existing portfolio entry: `kind`, `catalogueCode`, `category`, `theme`,
   `pages`, `video.aspect: "9/16"`, `source.files` with name, driveId, sha256, bytes).
   Category → site collection: W wedding, E engagement, B birthday, A baby-family, S special-occasions,
   M modern-minimalist (S and M collections don't exist yet — add them to `src/data/collections.ts` when needed).
9. `node scripts/catalogue.mjs register` (updates `docs/CATALOGUE.md`), `npm run check` (verifies files,
   sequential codes and no duplicate source files), `npm run build`, `npm run test:e2e`.
10. Commit and push the working branch, then republish the live site (build command above; only replace `catalogue/`).

The names, dates and venues on the owner's designs are their own sample details, not real customers (confirmed by the
owner), so portfolio designs can be published without asking about privacy.

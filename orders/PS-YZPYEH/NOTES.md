# PS-YZPYEH · E02 Engagement Mocha Ivory Arch · Teal Green, Cream & Purple

Animated Video Invitation only (no card). Tunang / Engagement. Needed by 26 Dec 2026.

| Stage | File |
|---|---|
| Draft (watermarked "PREVIEW • paperlessstudio.co") | `draft/DRAFT_PS-YZPYEH_Video.mp4` |
| Final (after approval, no watermark) | `final/PS-YZPYEH_Video_FINAL.mp4`: **out of date** (rev 1); re-render from the current source once the draft is approved |

1080×1920, 30 fps, 50 s, with the E02 design's own music (from its catalogue preview), faded out at the end.

## Running order (follows the E02 video)
0:00 teal leather gatefold with gold seal "A&F", *Majlis Pertunangan*, Aina & Firdaus (staggered), 10 · 01 · 2027 →
0:05 gatefold opens → 0:07 "Undangan ke Majlis Pertunangan" cover (names, Ahad 10 Januari 2027, An-Naba' 78:8) →
0:15 invitation wording → 0:23 January 2027 calendar (10 circled), time and venue →
0:31 the customer's doa → 0:39 monogram, "Kehadiran dan doa restu anda amat bermakna buat kami" →
0:44 gatefold closes → 0:45 *Terima Kasih*.

## Colours
Same E02 artwork with only its colours changed: chocolate leather → deep teal green, top-left roses → purple / lilac,
bottom-right roses → champagne (rev 1), ivory arch and white blooms kept cream. Text in deep teal and plum; thin champagne-gold lines and seal kept.

## Please confirm with the customer
1. **Date:** 10 January 2027 is a **Sunday (Ahad)**. The video says *Ahad · 10 Januari 2027*.
2. **Language:** the E02 sample is in English, but the doa was given in Malay, so all the headings are in Malay
   (Undangan ke Majlis Pertunangan, Tandakan Tarikh, Masa, Tempat, Doa Buat Mereka, Terima Kasih).
3. **Name order:** bride first, as in the order form: **Aina & Firdaus**, monogram **A&F**.
4. **No hosts/parents** were given, so the wording page reads *"Dengan penuh kesyukuran ke hadrat Ilahi, kami dengan hormatnya
   menjemput Dato' | Datin | Tuan | Puan | Encik | Cik ke majlis pertunangan Nur Aina Adlina & Muhammad Nor Firdaus"*.
   Parents' names can be added if the customer wants them.
5. **Time** written as *2.00 petang – 4.30 petang* (given as 2:00 PM - 4:30 PM).
6. **Venue** written as *Arca Homestay, Kulim Hi-Tech* (given as "Kulim Hi-tech").
7. **Doa** used word for word as given.
8. **Verse** on the cover: *"Dan Kami ciptakan kamu berpasang-pasangan." Surah An-Naba' 78:8* (the Malay of the E02 sample's verse).

## Revisions
- **Rev 1 (owner, 2026-12-23):** the purple on the bottom-right flowers didn't blend well, so the bottom-right rose and the
  pink bloom on the far right are now **champagne**. The top-left purple flowers are unchanged. Text and timing unchanged.

- **Rev 2 (owner, 2026-12-24):** all text about 30% bigger; *Aina & Firdaus* and the A&F logo about 40% bigger (seal
  118 → 165 px, monogram ring 200 → 280 px). Aina & Firdaus are staggered (not on one line) on the opening cover and the
  monogram page. Cover arc "Simpan Tarikh" → **"Undangan ke"**. "Jumpa anda pada 10 · 01 · 2027" removed from the last page.
  To fit the bigger text inside the arch, long script names are on two lines (Nur Aina / Adlina, Muhammad Nor / Firdaus,
  Doa Buat / Mereka) and every page is now a centred column.
- **Rev 3 (owner, 2026-12-24):** rev 2 was too big, so everything is **10% smaller** (seal 149 px, monogram ring 252 px), and
  tidied so nothing is cut or awkward: *Nur Aina Adlina* back on one line, *Doa Buat Mereka* on one line, staggered names
  read **"Aina &" / "Firdaus"** (no overlap), the "Undangan ke" arc sits right above "Majlis Pertunangan", and script
  flourishes are never clipped by the reveal animation. *Muhammad Nor / Firdaus* stays on two lines (too long for the arch).

## Status
- **2026-12-24: still at draft stage.** Rev 3 draft (`draft/DRAFT_PS-YZPYEH_Video.mp4`) is waiting for approval.
  `final/PS-YZPYEH_Video_FINAL.mp4` is the old rev 1 render: do not send it; re-render the final once the draft is approved.

## Source
`source/`: `video.html` (the animation), `render.mjs` (Playwright + ffmpeg), `clean_arch.py` (removes the sample text from the
website's E02 still), `recolour.py` (Mocha & Ivory → teal/cream/purple), `plates/` (artwork), `work/music.m4a`.

    node source/render.mjs draft "draft/DRAFT_PS-YZPYEH_Video.mp4"
    node source/render.mjs final "final/PS-YZPYEH_Video_FINAL.mp4"

# Adding and updating designs

The catalogue is driven by **one data file** and **one folder of images per design**.
You never need to touch the page code to add, remove or edit a design.

| What | Where |
|---|---|
| Studio name, Threads (the only ordering channel), prices, RSVP add-on, custom design price, ordering steps | `src/config/site.ts` |
| Every design (name, code, description, colours, image paths) | `src/data/designs.json` |
| Collections / occasions (titles, intros, cover design) | `src/data/collections.ts` |
| Images & videos | `public/assets/<collection>/<CODE>/` |

After any change is pushed to GitHub, Vercel / Netlify rebuild the site automatically (about 1 minute).

---

## Option A — add your own design (e.g. made in Canva, Procreate or Photoshop)

### 1. Prepare the files

Export these and name them exactly like this:

| File | Size | Notes |
|---|---|---|
| `invitation.webp` (or `.jpg` / `.png`) | about 1200 × 1680 px | the flat card artwork |
| `invitation-sm.webp` | about 600 × 840 px | small version for thumbnails |
| `mockup-01.webp` | 1200 × 1500 px (4:5) | flat lay photo / mockup — used on product cards |
| `mockup-01-sm.webp` | 600 × 750 px | small version |
| `mockup-02.webp` + `mockup-02-sm.webp` | 4:5 | second mockup |
| `mockup-03.webp` + `mockup-03-sm.webp` | 4:5 | optional third mockup (close-up) |
| `preview.mp4` | 720 × 900 px, H.264, 5–10 s | optional video preview |
| `poster.webp` | 720 × 900 px | a still frame from the video |

> Tip: [squoosh.app](https://squoosh.app) converts and resizes images to WebP in the browser — it works on a phone too.
> JPG/PNG also work; just use the same file names in step 3.

### 2. Upload the folder

On GitHub (browser or phone): open `public/assets/<collection>/`, tap **Add file → Upload files**,
and upload into a new folder named after the design code, for example `public/assets/wedding/WED-009/`.
(To create the folder, type `WED-009/` before the file name in the upload screen, or upload the files with
the folder path already in their name.)

Design codes use the collection prefix: `WED` wedding · `ENG` engagement · `BDY` birthday · `BAB` baby & family ·
`BRD` bridal events · `GRD` graduation · `CRP` corporate · `FST` festive · `SPC` other occasions.

### 3. Add an entry to `src/data/designs.json`

Open the file, tap the pencil (edit), and paste a new block **before the final `]`** (put a comma after the
previous block's closing `}`):

```json
{
  "code": "WED-009",
  "slug": "garden-vows",
  "name": "Garden Vows",
  "collection": "wedding",
  "occasion": "Garden Wedding",
  "description": "One or two sentences that describe the mood of the design.",
  "styles": ["Floral", "Romantic"],
  "palette": "Blush & Rose",
  "language": "Bahasa Melayu",
  "formats": ["static", "video"],
  "featured": false,
  "added": "2027-01-15",
  "order": 100,
  "colourways": [
    {
      "name": "Blush",
      "palette": "Blush & Rose",
      "swatches": ["#fbf4ec", "#e5aa9b", "#6b3a2c"],
      "image": "assets/wedding/WED-009/invitation.webp",
      "thumb": "assets/wedding/WED-009/invitation-sm.webp"
    }
  ],
  "mockups": [
    { "image": "assets/wedding/WED-009/mockup-01.webp", "thumb": "assets/wedding/WED-009/mockup-01-sm.webp", "alt": "Garden Vows invitation flat lay" },
    { "image": "assets/wedding/WED-009/mockup-02.webp", "thumb": "assets/wedding/WED-009/mockup-02-sm.webp", "alt": "Garden Vows invitation on a table" },
    { "image": "assets/wedding/WED-009/mockup-03.webp", "thumb": "assets/wedding/WED-009/mockup-03-sm.webp", "alt": "Close-up of Garden Vows" }
  ],
  "video": { "src": "assets/wedding/WED-009/preview.mp4", "poster": "assets/wedding/WED-009/poster.webp" }
}
```

Field notes:

* **slug** — lowercase words joined by `-`; it becomes the page address `/designs/wed-009-garden-vows`.
* **collection** — one of: `wedding`, `engagement`, `birthday`, `baby-family`, `bridal-events`, `graduation`, `corporate`, `festive`, `special-occasions`.
* **styles** — free words used by the *Design style* filter (existing ones: Botanical, Classic, Corporate, Editorial, Elegant, Festive, Floral, Illustrated, Islamic, Luxe, Minimal, Modern, Monochrome, Pastel, Playful, Romantic, Traditional, Vintage).
* **palette** — used by the *Colour palette* filter (e.g. `Blush & Rose`, `Ivory & Champagne`, `Sage & Green`, `Mocha & Earth`, `Navy & Midnight`, `Black & Monochrome`, `Soft Pastel`, `Burgundy & Plum`, `Emerald & Forest`, `Powder Blue`, `Lilac & Lavender`).
* **formats** — `["static"]` for image-only designs (then remove the `"video"` line), or `["static", "video"]`.
* **featured** — `true` shows it in *Featured designs* on the homepage.
* **colourways** — add more blocks for extra colour versions (each with its own image). `swatches` are the colour chips shown on the page.
* **price** *(optional)* — `"price": { "image": 10, "video": 15, "video-image": 20 }` overrides the standard price list for
  this design (keys are the package ids in `site.ts`: `image`, `video`, `video-image`; add `"rsvp"` only to change the
  RSVP add-on for this design). Today only W02, W03, E05, W06, E06, W04 and W05 have their own prices.
* **colourThemes** — 1–2 alternative colour themes customers can choose, each with a colour preview of the same
  artwork, e.g. `{ "name": "Sage & Ivory", "palette": "Sage & Green", "swatches": [...], "image":
  "portfolio/W01/themes/sage-and-ivory/invitation.webp", "thumb": ".../invitation-sm.webp" }` (+ `"pages"` when the
  design has pages). Make the previews with `python3 scripts/recolour.py W01` after adding the theme's rules (which
  hues → which colour) to `scripts/colour-themes.json`; only colours change, nothing is redesigned. Look at every
  result next to the original before publishing. Birthday designs have no `colourThemes` (original colours only).
  The colours as shown (the first `colourways` entry) are always offered first. No other colours on catalogue designs:
  those are a Custom Design.
* **labels** *(optional)* — `"labels": ["new"]` or `["bestseller"]` shows a badge on the card and in the design details.
  Set by hand only (today: E05 = NEW).

Commit the change. The new design appears in its collection, in search and in the filters automatically.

### 4. Check it

Run `npm run check` (on a computer) to confirm every image and video path exists, or simply open the new page on the live site.

---

## Option B — create a new design with the built-in generator (computer needed)

All 36 catalogue designs were made with the generator in `studio/`. It draws the invitation in code, then renders
the artwork, colourways, three mockups and an animated video automatically.

```bash
cd studio
npm install
# 1. Copy one of the design blocks in studio/src/designs/<collection>.mjs, give it a new code and edit it.
npm run invitations -- WED-009     # artwork + colourways
npm run mockups -- WED-009         # 3 mockups
npm run videos -- WED-009          # 7-second MP4 + poster
npm run catalogue                  # updates src/data/designs.json (keeps hand-added designs)
```

Each design block defines: name/code/description, fonts, colourways, the layout (`render`), the mockup surface and
props (`mockup`), and the video style (`video.style`: `envelope`, `reveal`, `cinematic`, `tilt`, `detail`, `playful`, `structured`).

---

## Changing prices, steps or terms

Open `src/config/site.ts`:

* `pricing.packages` — the standard price list (Static Image RM8, Video RM12, Combo Package RM15).
  Change a `price`, rename a `label`, or add a package. `showPrices: false` hides all prices.
* `pricing.addons` — RSVP add-on (+RM15), can be added to any package (the constant `rsvpPrice` at the top of the file);
  PDF of Video Invitation add-on (+RM2, constant `pdfPrice`), only with the Video and Combo packages (`packages` on the add-on).
* `pricing.custom` — Custom Design "Starting from RM25", RSVP not included (RSVP add-on +RM15).
* Per-design prices live in `designs.json` (`"price"`), see above. Every price on the site is read through
  `packagePrice()` / `addonPrice()` / `totalPrice()` in `src/data/catalogue.ts`.
* `orderSteps` — the 4 *How to order* steps.
* `whatToPrepare` — the *What to prepare?* checklist.
* `terms` and `termsImportant` — the *Terms & conditions* page.
* `processingTime` — shown on design pages and the price list.
* `ordering` — your Threads handle and link used by every *Enquire via Threads* / *Request Custom Design* button.
  Threads is the only ordering channel: no WhatsApp.

The *Price* filter appears on collection pages automatically once designs have different prices.

## Removing a design

Delete its block from `src/data/designs.json` (and optionally its folder in `public/assets/`).

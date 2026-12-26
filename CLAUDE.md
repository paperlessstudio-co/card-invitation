# paperlessstudio.co catalogue: notes for Claude

The owner runs **paperlessstudio.co**, a Malaysian digital invitation studio. They often write in casual Malay/Manglish
and work from a phone; reply in the same tone and keep instructions phone-friendly.

## Site

* React + Vite + Tailwind static site. All content settings live in `src/config/site.ts` (Threads ordering link, price
  list, custom design price, revisions, steps, what-to-prepare, terms). **No WhatsApp or phone number, no Instagram** —
  the owner asked for Threads only. The old dormant WhatsApp code path was removed on 2026-12-07; never add it back.
* Source branch history: the catalogue source was on `claude/friendly-einstein-d28r6u`; the 2026-12-07 enhancement
  continues it on `claude/modest-hamilton-k4ckes`.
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
* **Hosting (from 2026-12-10): Cloudflare Workers** (static assets only, Worker `card-invitation`, config `wrangler.jsonc`),
  production branch `claude/stoic-knuth-26awbu` (this source). Workers Builds runs `npm run build` then
  `npx wrangler deploy` on every push to that branch (Node from `.node-version`)
  and the site is live about 2 minutes later. To publish a change: commit on your working branch, then merge it into
  `claude/stoic-knuth-26awbu` and push (ask the owner first). Public address for canonical/og/sitemap: `VITE_SITE_URL` in `.env.production`
  (now `https://card-invitation.paperlessstudioco.workers.dev`; change to `https://paperlessstudio.co` when the domain is
  connected; an env var still overrides it, e.g. the GitHub Pages build command). The Worker (`cloudflare/worker.ts`)
  runs first for every page, `/api/*`, `/media/*` and `*.mp4` (`run_worker_first`; static images, fonts and `_app/*` skip it; since the Studio Manager, see below; video code in `cloudflare/video.ts`) and answers Range requests with 206 — Workers static assets return
  200 for ranges, which breaks iPhone Safari video. `public/_headers` sets caching and security headers. See docs/HOSTING.md.
* **Backup copy: GitHub Pages**, sub-folder `/catalogue/` on branch `claude/trusting-maxwell-etfksw`
  (`https://paperlessstudio-co.github.io/card-invitation/catalogue/`). Kept unchanged as a fallback; it no longer
  receives updates unless the owner asks. The root of that branch is a client e-card (Arien & Amir) that stays on
  GitHub Pages — never change anything outside `catalogue/` there. Build for it with
  `BASE_PATH=/card-invitation/catalogue/ VITE_SITE_URL=https://paperlessstudio-co.github.io/card-invitation/catalogue npm run build`.

## Product names (owner, 2026-12-21; terminology only, not a redesign)

* Customer- and admin-facing names: package `image` = **Digital E-Card**, `video` = **Animated Video Invitation**,
  `video-image` = **Digital Invitation Bundle** (was Static Image Invitation / Video Invitation / Combo Package).
  PDF add-on = "PDF of Animated Video Invitation"; the RM10 promotion is "Bundle Special" (id still `combo-special`).
  Never use the old names in new text. Ids, prices, code identifiers (`combo`, `PROMO_COMBO`), draft/final file
  names (`production.ts` LABEL, owner's format) and stored orders are unchanged.
* Live texts are in D1, so `ensureProductNames` (catalogue.ts, meta `package_names_2026_12`: price list + promotion)
  and `ensureProductNames` (products.ts, meta `product_texts_2026_12`: division/product texts) rename them once,
  only where the value is still the exact old starting text. Test: `npm run test:names`.

## Homepage redesign: quiet luxury (owner's brief, 2026-12-20)

* Owner approved the draft and all recommendations. `src/pages/Home.tsx` is typography only: **no invitation pictures,
  previews, mockups or videos on the homepage** (customers meet designs inside the catalogue). Sections: hero
  ("Your moments, beautifully invited."), An Invitation to Remember, Our Collections (text rows), Why Paperless Studio,
  customer reviews (text only, `home-reviews`, hidden when none), Let's Make Your Moments Special. The product/package
  tiles, portfolio grid, steps and price teaser are no longer on the homepage (their pages are unchanged).
* Collection rows: Wedding → `wedding`, Engagement → `engagement`, Birthday → `birthday`, "Aqiqah & Celebrations" →
  `baby-family`, "Other Special Occasions" → `/custom-design` until a category with slug `special-occasions` exists
  (then it links there). Any other published category gets its own row automatically (`OCCASIONS` in Home.tsx).
* Header and footer (`Layout.tsx`, every customer page): logo centred, Menu button (side panel / full screen on phones,
  `#site-menu`, nav "Menu"), Collections/Products/About on desktop, Track order + Order, search (goes to the
  catalogue's own search, `/collections?q=`). Sticky; compact 64 px when scrolled (the catalogue filter bar uses
  `top-16`). Footer espresso, Threads only (no WhatsApp, no Instagram unless set in site.ts).
* Link preview (og:image) is `public/share.jpg` (typography only, no card pictures; `og-image.jpg` = same picture for
  old links). Design pages still share their own design picture.
* Palette/fonts for these parts only: tokens `lux-*` + `espresso` and `font-display` (Cormorant Garamond) /
  `font-body` (Inter) in `index.css`; `.lux-label`, `.lux-nav`, `.lux-btn*`. Inner pages keep the original tokens.

## Studio Manager (built 2026-12-12; owner guide docs/STUDIO-MANAGER.md)

* `/admin` is the **Studio Manager**: catalogue (designs, categories, uploads), prices, promotions, orders, payments,
  custom requests, customers, calendar, finance, notifications/activity log, message templates (`src/admin/*.tsx`,
  UI kit `kit.tsx`, styles `.sm-*` in `index.css`). Server: `cloudflare/catalogue.ts` (catalogue, prices,
  promotions, media) and `cloudflare/admin.ts` (orders, payments, customers, finance, activity, Today/unpaid lists,
  auto-cancel (setting `auto_cancel_unpaid`, OFF by default), monthly CSV backups in KV `backups/`). Phone
  notifications: `cloudflare/push.ts` (Web Push; VAPID key in D1 `settings.vapid`, table `push_subs`) +
  `public/admin-sw.js` (scope `/admin`, no fetch handler). Every page's data reloads on Refresh (`RefreshTick` in kit).
  Cron (hourly :23): 19 UTC = clean-up (incl. files of orders ended 90+ days ago), auto-cancel, backup on the 1st;
  0 UTC = morning summary notification.
* **The live catalogue is in D1, not in the code.** Tables `categories`, `designs`, `settings` (pricing, templates),
  `promotions`, `media`, `activity`, `payments`, `expenses`, `customers`, `reviews`, `stats`, `meta` (additive migrations v2, v3, v4 in `lib.ts`,
  never destructive). On first run it was seeded from `designs.json`, `collections.ts` and `site.ts` (Combo Special
  RM10 seeded ON). After that **`designs.json`, `collections.ts` and the prices/promo in `site.ts` are only
  starting data / pre-render data**; editing them does NOT change prices or promotions on the live site. The one
  exception: a design code in `designs.json` that isn't in the database yet is added once (published) on the next
  deploy, so the Drive cataloguing workflow below still works. Before choosing a new code, also check the codes the
  owner created in the admin (`GET /api/admin/catalogue` → `codes`). A code that is already taken is skipped
  without an error, so check the live site after the deploy. 2026-12-24: E12, W17–W31 and A04–A07 were added this way
  (code-drawn designs from `claude/magical-tesla-u4u56j`, original colours only, standard prices).
  2026-12-26: E13–E28, W33–W46 and B03–B06 were added the same way (source in `design-studio/`, `catalogue.py` writes the
  website files; reference 29 of that batch could not be opened).
* Every page is served through the Worker (`run_worker_first` is `/*` minus static images/assets), which injects
  the live catalogue as `<script id="ps-catalogue">`; `applyCatalogue()` in `src/data/catalogue.ts` makes it the
  source of every price. New designs/categories without a pre-rendered page get the app shell (200); unpublished
  ones 404. If D1 fails, the static page is served. `?preview=1` (signed in) shows drafts.
* Sub-categories: `Collection.subs` ({slug, name, intro, status}) in the category's data JSON and `Design.sub` (a
  slug of its own category's subs, else none = "More designs"). Pages `/collections/:slug/:sub` (`SubCategoryPage`;
  404 when hidden/missing). Admin: `POST /api/admin/categories/:slug/subs` (whole list; slugs never change once made)
  and `POST /api/admin/designs/:code/sub`. One-time migration `ensureSubCategories` (meta `subcategories_seeded`)
  added the starting groups and placed the 17 seed designs; designs.json carries `sub` for new seed designs.
* Promotions engine: `deal()` in `catalogue.ts` (fixed price / % off / RM off; scope all/categories/designs; package
  filter; best single promotion wins, `stackable` ones on top; start/end dates by server clock). The server re-prices
  every order (`useLiveCatalogue` before `priceOrder`) and stores `original_total`, `discount`, `promotions`;
  a reviewed price holds 2 hours at submit, after that it is re-checked. Hourly cron (`23 * * * *`) switches
  ended promotions off and logs it; clean-up still runs once a day (19:23 UTC).
* Uploaded design media: resized in the browser (1080 px + 540 px, WebP/JPEG), stored in KV `media/<id>.<ext>`,
  served at `/media/…` (immutable). Video MP4 ≤ 25 MB (KV value limit).
* Home-screen app: `/admin` only gets `public/admin.webmanifest` (name "Studio", start/scope `admin`, standalone),
  the iOS web-app meta tags and the mocha ribbon-bow icon `public/admin-*icon*.png`, added in `scripts/prerender.mjs`.
  The public website keeps its own cream icon and is not installable.
* Rules kept: price changes on published designs and standard prices need a confirm (409 `{confirm}` →
  `confirmPrices: true`); payments only counted when the studio confirms them; nothing is messaged automatically.
* Tests: `npm run test:cardfill` (rules), `npm run test:studio` (catalogue, uploads, publish, promotions ON/OFF, expiry, security, phone layout),
  `npm run test:orders`, `npm run test:e2e` (static preview, uses the seed data), `npm run test:push` (encryption).

## Studio workflow, Custom Orders, AI Studio, Delivery (owner's upgrade brief, 2026-12-19)

* Plan, costs and decisions: **docs/AI-STUDIO-PLAN.md**. Owner (2026-12-19): **no paid services, no AI** — the order's
  details go straight into the design's template by rules and the studio checks them. Never claim AI generation.
* **Production from templates (Stage 2):** `src/order/cardfill.ts` (`TEMPLATES` = designs with a template, now only
  W04; `fillCard` rules + flags; `cleanCard`; `checkCard`), `cloudflare/production.ts` (schema v6 tables
  `card_revisions` (never overwritten) and `render_jobs` (unique running job per order); routes
  `GET/POST /api/admin/orders/:ref/production {action: save|refill|render|publish|cancel}`, `POST …/music`,
  `GET/POST /api/admin/renderer`, templates for the live preview at `/api/admin/studio-tpl/…` (signed in; the public
  `/studio-tpl/*` is always 404), renderer API `/api/render/:id/:exp/:sig[/music|/file|/done]` (signed, 3 h)).
  Templates: `public/studio-tpl/<CODE>/static.html` + `video.html` + `plates/` (from branch
  `claude/ecstatic-hypatia-ofqc3j`), read `window.ORDER.card` or a base64 `#hash`. Renderer `production/render.mjs`
  (Playwright + ffmpeg; music = uploaded file or the design's `preview.mp4` audio; video kept under 25 MB), run by
  GitHub Actions in a private repo (`production/github-workflow.yml`, repository_dispatch with the job link; token in
  D1 `settings.renderer`). Generated files are kind `gen_draft` / `gen_final` (only the studio sees them) until
  **Approve & send draft** (copies to `draft` + `markDraftSent`) / **Approve final** (copies to `final`). The final
  renders the revision of the last sent draft. Stage "Generating Draft" (was "AI Generating Invitation") while a draft
  job is queued/running. To add a design: build its template like W04, add it to `TEMPLATES`, check stills by eye.
* Workflow stages: `STANDARD_STAGES` / `CUSTOM_STAGES` / `deriveStage()` / `currentStage()` in `src/order/shared.ts`;
  server `cloudflare/workflow.ts` (`syncStage` after every order change: `orderDetail` covers all admin routes, plus
  submit, Track Order receipt and draft reply; `setStage` = hand-set stage, kept until the derived stage moves on).
  Schema v5 (`lib.ts`): orders `stage`, `stage_manual`, `stage_manual_base`, `source` ('website' | 'studio'). Stage
  changes are events kind `stage` (value = stage) → times on the Workflow card. `progress` stays the customer-facing
  status. "AI Generating Invitation" can't be set by hand.
* `POST /api/admin/orders` = custom order recorded by the studio (`createCustomOrder` in admin.ts; name + Malaysian
  phone required; agreed price → Awaiting Payment / Quotation Approved, else Quotation Pending).
* Pages: `Studio.tsx` (AI Studio board, standard orders only, + renderer connection), `Production.tsx` (Card
  production card on the order page), `Requests.tsx` (now **Custom Orders**), `Delivery.tsx`.
  Menu sections in `AdminPage.tsx`; view ids unchanged. Payment buttons: **Approve payment** / **Reject payment**.
* The repository is public and old per-order branches hold customer data: see the privacy section of the plan.

## Expansion: products, divisions, Design Library (owner's brief, 2026-12-19; plan docs/EXPANSION-PLAN.md)

* Owner approved the plan ("Approve and start"). Phases: 2 product infrastructure (done, admin only) → 3 customer
  catalogue (done, behind the switch) → 4 All-in-One packages (done, behind the switch) → 5 cart/ordering/production/analytics (done, behind the switch) → 6 testing (done). Never mark a phase done
  without its tests. Packages (owner, 2026-12-19: "kekalkan RM49 tambah barang"): A Engagement Essentials RM49 =
  Combo + Save the Date + Thank You + Digital RSVP Card + Direction Card; E Birthday Celebration Kit RM49 = Combo +
  Animated Poster + Thank You + Save the Date; one package price for every design (own-price ones too). Plan section 4.
* Data: `src/data/products.ts` (types, `PRODUCT_FIELDS`, prices `productPrices`/`productFrom`, readiness
  `productProblems`/`shownStatus`, starting data `seedDivisions`/`seedProducts`: 5 divisions, 28 products).
  Server `cloudflare/products.ts`; schema v7 tables `divisions`, `products`, `library_designs` (column `private` =
  Canva links / after-purchase notes, never public). Seeded once (meta `products_seeded`); the 21 new products start
  **Coming Soon**; the 7 invitation products link to the existing categories (`link`), prices untouched.
* Statuses `coming_soon | available | custom | hidden`, set only by the studio. Available needs a price, ≥1 published
  library design and order fields (canva products: no fields; each published design needs its Canva link). Publishing
  a design never changes the product's status. Available-but-not-ready shows as Coming Soon (`shownStatus`).
* New-product designs live in `library_designs` (codes = product letters + digits, e.g. RSVP01; product letters
  2–5, never a category code, and categories can't take a product's letters). Invitation designs stay in `designs`
  and Catalogue & Designs, untouched; codes are unique across both tables.
* Public: `CatalogueData.expansion` only when settings `expansion.live` is true (POST `/api/admin/expansion`, switch in Products & Divisions) or in the admin preview. Hidden products/divisions are left out; designs only for available/custom.
* Admin: `Products.tsx` (view `products`), `Library.tsx` (view `library`), shared uploader `designkit.tsx` (moved
  out of Catalogue.tsx). Routes `/api/admin/products|divisions|library…` in `worker.ts` → `productsApi`.
* Full backup: `GET /api/admin/backup/full` (`cloudflare/backup.ts`, every table as JSON except sessions/rate
  limits; settings `renderer`/`vapid` values blanked), button in Finance → Backups.
* Decisions taken while waiting for the owner: the RSVP add-on (+RM15) is unchanged and separate from the Digital RSVP
  Card product; QR Guestbook = QR design only; the work is based on production (`claude/stoic-knuth-26awbu`), not on
  `claude/friendly-darwin-0ih1ik`; old customer branches untouched.
* **Phase 3 customer pages (built 2026-12-19, behind the switch):** `src/pages/Shop.tsx` (`ShopPage` /products,
  `DivisionPage` /products/:division, `ProductPage` /products/:division/:product, `ShopCard`, `DivisionsTeaser` on
  Home), helpers `src/data/shop.ts` (`shopOn`, `productPath`, `productPicture`, `productPriceText`,
  `suggestionsFor` = Available only, `productMessage` / `productCustomMessage` for Threads). `expansion` is kept in
  `catalogue.ts` by `applyCatalogue`. Menu "Products" (Layout `navItems()`; tablets hide "Home" then) and phone-menu
  divisions only while `shopOn()`. Worker `routeStatus`: /products* = 404 unless live; titles for app-shell pages;
  sitemap lists them. Invitation products have no page (cards open their collection). Coming Soon = branded
  placeholder (ribbon bow), no price on cards, no order button; never fake previews. Ordering = Threads until Phase 5.
  Admin: switch + "Preview on website ↗" (`/products?preview=1`) at the top of Products.tsx.
* **Phase 4 All-in-One packages (built 2026-12-19, behind the switch):** shared `src/data/packages.ts` (`bundleLabel`,
  `bundlePrice`, `itemName`, `itemPrice` = cheapest design/option today, `bundleValue` → worth + saving (null unless
  every item is priced and the package costs less), `bundleProblems`, `bundleSuggestions`, `seedBundles` A–E).
  Types `Bundle`/`BundleItem`/`BundleStatus` (hidden | coming_soon | available) in products.ts. Server
  `cloudflare/bundles.ts`, schema v8 table `bundles` (seeded once Hidden, meta `bundles_seeded`); routes
  `GET/POST /api/admin/bundles`, `/api/admin/bundles/:slug[/status|/delete]`, `/order` (worker calls
  `useLiveCatalogue` before `adminBundles` so invitation prices are live). Available only when every item is
  Available (shown status); price change on Available → 409 confirm; no delete while Available. Public
  `expansion.bundles` (no hidden; unready Available → coming_soon) added in `loadCatalogue`. Pages
  `src/pages/Packages.tsx` (/packages, /packages/:slug, `PackagesSection` on /products, home tile in
  `DivisionsTeaser`, phone menu), helpers `shopBundles`, `bundleSaving` (Available only), `bundleMessage` in shop.ts.
  Admin `src/admin/Packages.tsx` (view `packages`). Owner told: B saves only RM1 while the Combo promo is RM10.
* **Phase 5 ordering + Phase 6 tests (built 2026-12-19, behind the switch):** `OrderInput` has `invite`, `bundle`,
  `picks` (per bundle item), `items` (extras), `details` (product questions); helpers in `src/order/shared.ts`
  (`hasInvite`, `orderBundle`, `bundleLines`, `itemLines`, `neededFields`, `needsWork`, `cartRecord`, `ITEM_STAGES`,
  package id `products` = products only). Form steps by `stepIdsFor` in `OrderPage.tsx` (+ `src/order/CartSteps.tsx`:
  `StepBundle`, `StepExtras`, `ProductQuestions`). Schema v9: `orders.cart/details`, table `order_items` (stage, note,
  link). Server `cloudflare/items.ts` (`orderItems`, `setItem` route `POST /api/admin/orders/:ref/items/:id`,
  `trackItems`: Canva link + after-purchase steps only when Payment Confirmed and not Cancelled). Admin `ItemsCard` in
  Orders.tsx; Track Order `ItemsSection`; Finance best sellers by division/product/category/package. Links
  `productOrderLink` / `bundleOrderLink` in `src/data/shop.ts` ("Order online" buttons). Product orders only work
  while the switch is ON (server prices with the public catalogue).
* **Design-first ordering (owner's brief 2026-12-19, plan + decisions D1–D4 in docs/DESIGN-FIRST-PLAN.md, owner:
  "yes, yes, okay, yes"):** customers pick an invitation design, then **All-in-One Package** or **Build Your Own
  Collection** (`StepHowToOrder` in `OrderPage.tsx`, state `way`; `packagesFor(d)` in CartSteps = Available packages
  whose invitation item takes that design; packages without an invitation stay on /packages only, D4).
  Made products (`fulfilment: 'made'`) need **no sample designs**: they are custom-designed to match the invitation,
  priced from the product (`designPricesApply`/`picksDesign` = Canva only; library designs of made products are
  inspiration, link "See sample designs (for inspiration)", text `INSPIRATION_NOTE` in shop.ts, owner's exact words).
  Canva templates still need a published design with its Canva link. **D1** `sellableInPackage`: a made product that
  is not Hidden and has a price + fields counts as ready inside a package even while Coming Soon on its own.
  **D2** "No invitation, stationery only": the design stays as the style reference (`cart.style`,
  `cart.input.design`, `orders.design_code`; package `products` never gets card production). **D3** "Editable Canva
  templates only" replaces "Other products only". Extras already in the package are refused (no double charge).
  Never change the owner's packages, prices or inclusions.
* **Package showcases (owner, 2026-12-19):** one mockup picture per package A–E (all items together, each in its own
  theme: A blush floral, B sage, C dusty blue, D burgundy/gold, E pastel birthday), the owner's own images converted
  without cropping to `public/brand/packages/<slug>.webp` (+ `-sm`, 600 px). Mapping by package slug + theme colours in
  `src/data/showcases.ts`; `Cover` in `src/pages/Packages.tsx` shows the studio's uploaded picture first, else the
  showcase, else the placeholder. "What's inside" uses themed icons (`src/components/ItemIcon.tsx`).
  Items a picture lists but doesn't draw as a card (`notPictured`, now only D: seating chart, directions, countdown)
  show as matching mini cards under it ("Also in this package"). Showcase watermark sits bottom-right (`wm-corner`). If the owner
  sends a new showcase, replace the two files (keep the slug names) and update width/height.
* Tests: `npm run test:products` (237 checks), `npm run test:cart` (cart, packages, design-first, Canva privacy, item stages, phone form).

## My Checklist (owner, 2026-12-12)

* Owner: "after confirm payment put draft then orders numbers. if not finish by that day, it will bring to tomorrow
  until i tick it. after finish draft then finalize: draft, finalize, delivers gdrive links to customers, and lastly
  i can add task or checklist for myself".
* Server `cloudflare/checklist.ts`, D1 table `tasks` (in `SCHEMA_V2`; partial unique index `(ref, kind)` = one task
  per step per order). Confirming a payment (`setPayment`, key `confirmed`) adds **Draft** for that day; ticking it
  adds **Finalize**, ticking that adds **Deliver Google Drive link to customer**. Untick takes back the next step if
  it isn't ticked. Not ticked = shown every later day with "Carried over from … · N days" (`due` stays the original
  day). Own tasks (`kind: own`): add for any day, Next day →, delete. Cancelled orders' steps drop off. Ticking does
  NOT change the order's status and sends nothing to customers.
* One-time seed (meta `checklist_seeded`): orders already paid and in progress got the step they were at, for that day.
* UI `src/admin/Checklist.tsx`: card at the top of Overview + page "My Checklist" (nav, badge = open tasks
  `counts.checklist`). Morning notification counts open tasks. Routes `GET/POST /api/admin/checklist`,
  `POST /api/admin/checklist/:id {action: done|undo|delete|move}`. Tests in `scripts/e2e-orders.mjs`.
* **Delete files on day 7** (owner, 2026-12-14: "kalau expired file dalam masa 7 hari. tarikh hari ketujuh automatik
  letak reminder dekat checklist n notifications untuk delete files"): task kind `files` ("Delete files from Google
  Drive"), due = the order's `delivery.downloadBy` (7 days after delivery). Added by `addFileDeletionTasks` (cron at
  0 UTC = 8.23 am MYT, and on every checklist load; delivered orders with downloadBy from 7 days ago up to today, once
  per order) and the 0 UTC cron sends its own push (tag `files-delete`, url `/admin?view=checklist`). In-app:
  `notifications()` kind `files`, Today list `filesToRemove` now from the day itself (`<= today`). Ticking it sets
  `delivery.status` to `Files removed` (untick → `Delivered`); `setDelivery` keeps it in step
  (`syncFileDeletionTask`: new downloadBy moves it, Files removed ticks it, earlier status removes it).

## Online orders (built 2026-12-12; see docs/ORDERS.md)

* Pages: `/order` (6-step form; `src/order/OrderPage.tsx`), `/order/success`, `/order/track`, `/admin`
  (`src/admin/`, code loaded only on that page). Server: `cloudflare/orders.ts`, `admin.ts`, `lib.ts`; D1 `paperless-orders`
  (binding DB) and a private Workers KV namespace (binding FILES; KV, not R2, because R2 activation needed a card the
  owner's bank refused), both auto-created on deploy. Secrets (type Secret,
  never plain vars): `ADMIN_PASSWORD`, `ADMIN_EMAIL`, optional `RESEND_API_KEY`. **The owner's email address is only
  a Cloudflare secret; never write it in the repo (it is public).**
* `src/order/shared.ts` is used by both the pages and the server: validation, `priceOrder` (reads catalogue prices, so
  the server always recalculates the total), statuses (`PAYMENT`, `PROGRESS`, `CUSTOMER_STAGE`).
* Owner's rules: never confirm a payment automatically (a receipt = Pending Verification); receipts private (admin
  login only); no WhatsApp; no fake "sent" messages: customer updates are copy buttons for Threads.
* Custom flow (owner-approved): free request → admin quotation (valid 3 days) → customer approves on Track Order →
  pays by QR → uploads receipt → admin verifies. Custom starting prices `pricing.custom.packages`: Static RM25, Video
  RM35, Combo RM45; add-ons as for catalogue. The QR is the owner's exact image `public/payment/duitnow-qr.jpg` (static
  DuitNow, no amount inside; never regenerate it).
* **Receipt & quotation PDFs (owner, 2026-12-17: receipt downloadable on Track Order after the owner approves the
  payment, owner can also get it to send by hand; quotation automatic for custom).** `cloudflare/documents.ts`
  writes the PDF itself (no library: one A4 page, built-in Helvetica with WinAnsi text, logo
  `public/brand/logo-document.jpg` read through ASSETS). Receipt only while `payment_status` = Payment Confirmed and
  not Cancelled; number `RC-YYYY-NNNN` (counter `meta receipt_seq:YYYY`, columns `orders.receipt_no/receipt_at`,
  schema v3) given in `setPayment` on confirm, or on first open for older orders. Quotation (`QT-` + ref) when
  `quote_status` is sent/approved. Customer: `POST /api/track/document {ref, phone, kind}` → `{url}` = signed link
  `GET /api/track/document/:ref/:kind/:exp/:sig` (HMAC, key in `meta document_link_key`, 15 min), opened in the same
  tab so it works in the Threads/Instagram in-app browsers. Admin: `GET /api/admin/orders/:ref/receipt|quotation`
  (`?download=1`). Never emailed or messaged automatically. Tests in `scripts/e2e-orders.mjs`.
* Links into the form: `orderLink(d, {pkg, addons, colour})` → `/order?code=…` (not `?design=`, which opens the design
  modal), `customOrderLink(d?)` → `/order?type=custom&from=…`. Tests: `npm run test:orders`.

## Pricing (owner's rules, 2026-12-07)

* **PROMO ON (owner, 2026-12-12): "promo for all combo video n static for only RM10. later kalau dah habis promo i
  will update u".** `site.ts` → `pricing.promo` (`active: true`, `prices: { 'video-image': 10 }`): the Combo Package
  is RM10 on **every catalogue design** (standard and own-price designs; custom designs not included). `packagePrice()`
  returns the promo price, `regularPrice()` the normal one (shown crossed out), `onPromo()` says if it applies. Shown as:
  banner above the header, "Promo · Combo RM10" tag on cards, Promo tag + ~~normal~~ RM10 in the modal, design page,
  price list and order form; the order's price line on the server says "(Promo)". Totals add RSVP/PDF on top
  (Combo + RSVP = RM25). **Since the Studio Manager the owner turns it ON/OFF in /admin → Promotions & Discounts (Combo Special switch);
  `site.ts` → `pricing.promo` is only the starting value.** The e2e tests assume it ON (`PROMO_COMBO = 10` in
  `scripts/e2e.mjs`, which uses the seed, and `scripts/e2e-orders.mjs`, which uses a fresh database seeded ON).
* **Static Image = two images, front and back** (owner, 2026-12-19: "static image tu akan dapat dua (ibarat depan
  belakang card physical tapi in digital)"): Static Image and Combo package texts and `pricing.note` say so. The live
  texts are in D1 `settings.pricing`; `ensureFrontBackTexts` (meta `package_texts_front_back`) replaced the old
  default texts there once (a text the studio changed itself is kept).
* **Standard prices** (`site.ts` → `pricing.packages`, used by every design without its own prices):
  Static Image Invitation RM8 · Video Invitation RM12 · Combo Package (Video + Static Image) RM15.
* **W02, W03, E05, W06, E06 only** have their own prices in `designs.json` (`"price"`):
  Static Image RM10 · Video RM15 · Combo RM20. Do not apply these to any other design.
* **W32 Kampung Storybook: Animated Video Invitation only, RM23.90** (owner, 2026-12-25; `price.video` 23.9 +
  `disabledPackages`). Characters as shown, only the information and song change; different characters or outfits = Custom
  Design (video from RM35). Source, video renderer and character picker: `samples/storybook-swing/`.
* **W04 and W05 use the standard prices** RM8 / RM12 / RM15 (owner, 2026-12-12; before that RM8/15/20 from 2026-12-10). No `"price"` in their entries.
* **RSVP is an add-on: +RM15 on ANY package, for every design** (`pricing.addons`, constant `rsvpPrice`). The old
  "Video + Image + RSVP" package was replaced by the add-on (owner, 2026-12-07); totals stay the same as before for
  Combo + RSVP (RM30 standard, RM35 for W02/W03/E05).
* **PDF of Video Invitation is an add-on: +RM2** (owner, 2026-12-12: "add on pdf from video digital invitation card
  +RM2"). Id `pdf`, constant `pdfPrice`; only with the **Video** and **Combo** packages (`packages: ['video',
  'video-image']` on the add-on): the checkbox is greyed out for Static Image and is dropped when the customer switches
  to it. Add-ons are a list now: `totalPrice(d, pkg, addonIds)`, `selectionLabel(pkg, addonIds)`,
  `orderMessage(d, { pkg, addons, colour })`; `addonFits()` / `fittingAddons()` apply the package limit.
* **Custom Design: Starting from RM25** (`pricing.custom.from`; per package see Online orders). "RSVP is not included in the starting price." RSVP
  for custom work is the same +RM15 add-on (owner, 2026-12-07).
* Every price on the site is read through `packagePrice()` in `src/data/catalogue.ts` (cards "from", modal, design page,
  price lists, enquiry messages); totals with RSVP via `totalPrice()`. Package ids: `image`, `video`, `video-image`;
  add-on id: `rsvp`.
* Labels: optional `"labels": ["new" | "bestseller"]` per design, set by hand only. Currently **E05, E06, W04, W05 and W06 = NEW**.
  No BESTSELLER until the owner names designs (no sales data).

## Colour themes & song (owner's rules, 2026-12-07)

* **Birthday designs (B01, B02…) come in their original colours only** — no `colourThemes` (owner, 2026-12-07); the
  modal/design page shows "Colour theme: <name> · As shown" and the Custom Design note instead of a picker.
* Every other catalogue design offers its colours **as shown** plus **1–2 alternative colour themes** (`"colourThemes"` in
  `designs.json`: name, palette, swatches, `image`/`thumb`/`pages` = colour preview). Customers pick one in the modal /
  design page (`ColourThemePicker`, with a small preview picture per option); the big preview / gallery switches to
  that theme's colour preview (same page stays open; the video stays in the original colours and says so). It goes
  into the enquiry as `Colour Theme: …`. All colour themes are the same price.
* **Colour previews (owner, 2026-12-07): "not redesign it, only change the colour theme".** Made by
  `python3 scripts/recolour.py [CODES]` from the rules in `scripts/colour-themes.json` (hue-selective recolour in
  OKLab: only pixels of the chosen hues change, each keeps its own lightness/shading; text, skin, hair, gold, cream
  untouched). Output `public/portfolio/<CODE>/themes/<slug>/invitation.webp` (+`-sm`, + every page). Never edit the
  original files, never add/remove/crop anything. `python3 scripts/recolour.py --hues CODE` lists a design's hues to
  write rules. Check every result by eye against the original (contact sheet) before publishing. `npm run check`
  fails if a theme has no preview or is missing a page.
  Rule options beyond hue/lightness: `connected` (background only: pixels joined to the image edge, so names/text
  inside the card keep their colour), `lightnessMap` [from lo, from hi, to lo, to hi] (dark → soft backgrounds keep
  their texture), `except` / `only` (hand-marked polygons in % of width/height, for objects that share the exact
  colour of the background, e.g. E04's satin shine vs its pink ribbons; E01 card + roses), `outsideBackground`,
  `mixWith` (+ `mixTolerance`, `mixAvoid`): recolour only the `from` share of pixels blended with a line colour, so
  thin gold lines keep clean edges when a dark border becomes light (W04 Soft Pink).
* Approved themes (owner, 2026-12-07): E01 Soft Yellow, Pink & Champagne / Brown, Champagne & White; E02 Dusty Rose &
  Ivory only (the lilac option was removed by the owner); E04 Soft Pink, Sage & Champagne / Olive, Red Wine &
  Champagne (wine red, not bright red); W04 Navy, Dusty Blue & Cream / Soft Pink, Sage & Cream (owner, 2026-12-08); W05 Blush Pink & Cream only (owner asked
  for a pink option, 2026-12-08); W06 none (original colours only, owner 2026-12-10); E06 none for now (original colours only until the owner picks themes); the others as first proposed (W01–W03, E03, E05, A01–A03).
* **No other colour requests on catalogue designs.** Any other colour = Custom Design (from RM25). Never write
  "we can recolour it to any theme" again.
* **Song/music can be changed on every design** (video invitations).
* If the owner later supplies real recoloured artwork, add it as an extra entry in `colourways` (with image/thumb):
  `colourOptions()` lists colourways first, and the design page gallery switches to that artwork.
* **Since 2026-12-13 the owner edits colour options in the admin** (owner: "dekat mana nak edit gambar for colour
  options" → "ya buatkan"): Catalogue → Edit design → 2. Colours → "Colour options customers can choose"
  (`ColourOptions` / `ThemePictures` in `src/admin/Catalogue.tsx`): add (max 6), name, palette, swatches, main
  picture + pages (uploaded like design pictures, `media/…`), reorder, remove. Saved as the design's `colourThemes`
  in D1 (`cleanDesign` in `cloudflare/catalogue.ts`: names required and unique incl. the "as shown" name; pages only
  with a main picture; the list is only replaced when the admin sends `colourThemes`). Existing `portfolio/…` theme
  previews stay valid. So the live colour options are in D1: `colourThemes` in `designs.json` and `recolour.py` are
  only starting data for new seed designs. `npm run test:studio` covers add/upload/order/remove and W01 round trip.
* When adding a new design, also add 1–2 `colourThemes` that suit the artwork (and show them to the owner), add their
  rules to `scripts/colour-themes.json` and generate the colour previews.

## Design Details Modal & ordering (added 2026-12-07)

* `src/components/DesignModal.tsx`: catalogue cards ("View Details") open a modal on top of the page. The open design is
  in the URL (`?design=e05`) next to search/filter params → closing keeps filters, Back closes it, links can deep-link.
  Modal: Static Preview / Video Preview tabs (real `portfolio/<CODE>/invitation.webp`, pages, `preview.mp4`; no autoplay;
  fallback if missing), name, code + Copy code + Share (share sheet or copies the design-page link), occasion,
  description, style, palette swatches, formats, theme, package radios with that design's prices, "Add RSVP +RM15"
  checkbox, selected package + total, editable enquiry message + Copy message, "Enquire via Threads" (primary) and "Request Custom Design"
  (secondary), customisation, revisions, ready-in, link to full page, Similar Designs (`similarDesigns()` scoring:
  occasion, palette, styles, theme words; never the current design; links to real design pages).
  Escape / close button / outside click (desktop only) close it; scroll lock is counted (`lockScroll()` in util.ts)
  so the Threads panel can open above the modal. Full-screen on mobile, centred on ≥640px.
* Enquiry templates (`src/lib/util.ts`): `orderMessage()` = owner's "Hi Paperless Studio! I'm interested in this
  design. / Design / Design Code / Package / Price / I'd like to enquire about the customisation process. Thank you!";
  (plus a `Colour Theme:` line, added when colour themes were introduced);
  `customMessage()` = owner's custom template (Occasion / Preferred theme/colour / Reference / Additional details).
  Threads can't prefill DMs: buttons open the profile, copy the message and show the copy-and-paste panel; the site
  never says a message was sent.
* Design UI direction from the owner: classy, minimal, elegant, cute but not childish, clean; keep the existing
  paperless.co tokens/fonts (suggested #F5EFE7 / #DED0BF / #604C3E / #FFFFFF are already matched by ivory/beige/mocha);
  no extra animations, clutter or oversized buttons.

## Watermark on the website (owner, 2026-12-12)

* Owner: "all design in my website can u put small watermark at every video n image — SAMPLE • paperlessstudio.co".
  **Changed to `PREVIEW • paperlessstudio.co` on 2026-12-19** (owner's upgrade brief, same style). Drafts of orders use
  `DRAFT • paperlessstudio.co` (order files only, never the website); final files have no watermark.
  `<Watermark />` (`src/components/Media.tsx`, text `WATERMARK`, styles `.wm` / `.wm-md` in `index.css`) is a small
  pill laid over the centre of every design picture and video on the public site: cards, collection covers, home
  hero, modal (static + video), design page (gallery + zoom), similar designs, order-form design picker. Very small
  thumbnails (page strips, prev/next, colour-option tiles, the order summary) have none. Put it inside the positioned
  box that holds the picture (the picture is centred there). Not shown in the Studio Manager (/admin).
* It is an on-screen overlay: the files themselves stay the clean web copies (originals never altered). Public videos
  have `controlsList="nodownload nofullscreen"` and no picture-in-picture (fullscreen would hide the overlay);
  right-click and iPhone long-press "Save" are blocked on watermarked media (`main.tsx`, `.wm` CSS).

## Studio Manager typing fix (2026-12-12)

* `Sheet` in `src/admin/kit.tsx` must only focus itself when it opens: callers pass a new `onClose` on every render,
  so it is kept in a ref. Before the fix every key typed in the design editor (and every other admin sheet) moved
  focus back to the sheet, so only one letter stayed and the phone keyboard closed. `npm run test:studio` types key
  by key to catch this.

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
8. Add the entry to `designs.json` (copy an existing portfolio entry: `kind`, `catalogueCode`, `category`, `sub`, `theme`,
   `pages`, `video.aspect: "9/16"`, `source.files` with name, driveId, sha256, bytes).
   Category → site collection: W wedding, E engagement, B birthday, A baby-family, S special-occasions,
   M modern-minimalist (S and M collections don't exist yet — add them to `src/data/collections.ts` when needed).
9. `node scripts/catalogue.mjs register` (updates `docs/CATALOGUE.md`), `npm run check` (verifies files,
   sequential codes and no duplicate source files), `npm run build`, `npm run test:e2e`.
10. Commit and push the working branch, then publish by merging into the Cloudflare production branch (see Hosting above).

The names, dates and venues on the owner's designs are their own sample details, not real customers (confirmed by the
owner), so portfolio designs can be published without asking about privacy.

## W04 — Wedding Wine Songket Hibiscus (added 2026-12-08)

The Aliah & Imeer design the owner posted on Threads ("a touch of classic elegance…"). It was not in the Drive folder:
the originals are on branch `claude/magical-cori-vgqoa4` (`deliverables/Aliah-Imeer-static-invitation.png`, 2160x2700,
and `Aliah-Imeer-video-invitation.mp4`, 40 s, no audio), so `source.files` has SHA-256s but no Drive IDs.
Music (owner, 2026-12-08): the audio track of the owner's own TikTok post of this design
(https://vt.tiktok.com/ZSsKwcDtG/, sound "Classical Music", same 40 s video frame for frame), muxed onto `preview.mp4`.
Owner's request: description in English, and say the couple picture can be replaced with the customer's own photo
**on request**. Owner (2026-12-08): the description is ONLY "The couple illustration can be replaced with your
own photo (on request)." Prices: standard RM8/12/15 (owner, 2026-12-12; see Pricing).
Colour themes chosen by the owner: Navy and Soft Pink.

## W05 — Wedding Sage Calla Arch (added 2026-12-08)

The Fatin & Azni design the owner posted on Threads (https://www.threads.com/share/BAgyq9BG9h, "RM10 je dah dapat
mcmni? jom book slot cepat"). Not in the Drive folder: originals are on branch `claude/youthful-darwin-4740l9`
(`v2/out/Kad-Statik-Fatin-Azni-2160x2700.png`, `v2/out/Undangan-Fatin-Azni-1080x1920.mp4`, 44 s, with the client's sound).
Prices: standard RM8/12/15 (owner, 2026-12-12; see Pricing). Description (owner, 2026-12-08): one short line only, "Sage and cream arch with calla lilies,
pearls and a gold wax seal." The modal and design page hide the description paragraph when it is empty. One colour theme: Blush Pink & Cream (owner: "another choice of
colour pink") — the linen background outside the card and the green stems/ribbons become pink; the card stays as is.

## W06 — Wedding Champagne Royale (added 2026-12-10)

The Siti Kamarina & Muhammad Fariz design the owner posted on Threads (https://www.threads.com/share/BAgyWpktre,
"serioussla RM10 je? jom cepat join slot !!"). Not in the Drive folder: originals are on branch
`claude/champagne-royale-stationery-dxjwa4` (`output/champagne_royale_invitation.mp4`, 41.6 s, 1080x1920, with sound;
`output/stills/*.jpg` frames). Web copies: `invitation` = `stills/02_main_invitation.jpg`, pages 2–4 = parents,
Butiran Majlis and Doa cards (`stills/03`, `05`, `06`). Prices from RM10 (RM10/15/20). **No colour themes**
(owner, 2026-12-10: "no other option colours") — the modal shows the original colours "As shown".

## E06 — Engagement Coquette Pink Ribbon (added 2026-12-12)

The Aien & Faisal design the owner posted on Threads (https://www.threads.com/share/BBMlkdTV4M, "yess promo RM10
officially ends .. tapiii"), owner: "tambah new design dekat engagement. price starting RM10". Not in the Drive folder:
originals are on branch `claude/gracious-franklin-uv24wf` (`final/AienFaisal-static-1080x1920.png`,
`final/AienFaisal-video-1080x1920.mp4`, 60.4 s, with sound). Web copies: `invitation` = the static PNG; pages 2–5 are
stills from the video (parents card 22 s, couple names 30.5 s, date/time/venue 41 s, doa 48.5 s). Prices from RM10
(RM10/15/20). No colour themes yet (in `ORIGINAL_ONLY` in `scripts/e2e.mjs`); if the owner wants 1–2, add rules to
`scripts/colour-themes.json`, run `python3 scripts/recolour.py E06` and remove it from `ORIGINAL_ONLY`.

## After-payment features (owner approved, 2026-12-17)

* Owner picked from my suggestions ("2. ✅ 3. ✅ 4. ✅ 5. ✅ 6. ✅ 8. ✅ 9. ✅"; domain and promo end date "nanti dulu").
* **Draft on Track Order** (owner: "Gambar draft di Track Order"): `cloudflare/customer.ts` → `customerExtras` adds
  `draft` (files kind `draft`, newest 8, signed links `/api/track/file/:id/:exp/:sig`, 2 h, `signLink`/`verifyLink`
  in `documents.ts`), `delivery` (links + downloadBy once Delivered) and `review` to the Track Order view.
  `POST /api/track/draft {action approve|changes, text}` (only while `approval_status` = Awaiting approval):
  approve = Approved/Completed, changes = revision `{by:'customer'}` + progress Revision; push to the studio, nothing
  sent to customers. `draft_round_at` (schema v4) = when the latest draft was sent; the 3-day reply and the
  "take it as approved" notification count from it. UI `src/order/TrackExtras.tsx` (`.draft-mark` overlay).
* **Reviews** (owner: "Customer tulis + you approve"): D1 `reviews` (one per order, `pending` until the studio
  publishes; `source` customer|studio). `POST /api/track/review` (after delivery, consent required),
  admin `GET/POST /api/admin/reviews`, `POST /api/admin/reviews/:id {publish|hide|delete|edit}`. Published ones go
  into the live catalogue (`reviews`) and the home page "From our customers" (`Reviews` in `Home.tsx`, max 6; hidden
  when none, so the static/pre-rendered pages have none). Admin page `src/admin/Reviews.tsx`, badge `counts.reviews`.
* **Express add-on** (owner: "+RM5, siap 24 jam"): add-on id `express` RM5 in `site.ts`, added once to the live D1
  pricing by `ensureExpressAddon` (meta `addon_express_added`). `isExpress()` in `shared.ts`. Confirming the payment
  sets `draft_due` to the MYT date of now + 24 h and notes "⚡ Express" on the Draft task; ⚡ in lists and push.
  Pricing saves keep an add-on's price when the page didn't send it.
* **Unfinished orders**: draft-state orders (filled up to Review & pay) of the last 3 days, not followed up/dismissed,
  no later submitted order from the same phone → Overview "Started but not submitted" (copy message, I sent it,
  Dismiss; column `orders.followup`). Nothing is sent automatically.
* **Website Stats** (owner: "Dalam Studio Manager"): `cloudflare/stats.ts`, D1 `stats(day, kind, key, count)`;
  `POST /api/stats` (no cookies, bots ignored, 300/h per visitor), `GET /api/admin/stats?days=7|30|90`, rows kept
  400 days. Client `src/lib/stats.ts` counts only on the live Worker pages (needs `#ps-catalogue`) and never on a
  device that signed in to /admin (`ps-studio` in localStorage). Page `src/admin/Stats.tsx`.
* **Own backup habit**: after the monthly backup (1st), `backupReminder` adds the own task "Save this month’s backup
  to Google Drive" once per month (meta `backup_task:YYYY-MM`).
* Templates draft-ready / updated-draft / revision-done / thank-you now point to Track Order (old texts in
  `PREVIOUS_DEFAULTS`). Tests in `scripts/e2e-orders.mjs` (set `SHOTS=dir` for screenshots).

## Track Order is the only place for updates (owner, 2026-12-23)

* Owner no longer chats drafts or updates to customers. Quotation, receipt upload, draft, changes, approval and final
  files are all on Track Order; customers save their order number and keep checking it. Threads is only for questions
  or problems (and pre-order enquiries). Never write "we'll send/message you your draft" in customer texts.
* Texts: `site.ts` (steps, terms), Info.tsx (FAQ), OrderPage, SuccessPage (`success-track`), TrackPage (`track-intro`,
  `track-reminder`), TrackExtras, templates (old wordings in `PREVIOUS_DEFAULTS`). The studio must upload the draft
  before tapping Mark draft sent: the customer sees it nowhere else and the 3 days start then.

* Expected draft date: approving a payment sets `draft_due` (2 working days Mon–Fri, `DRAFT_WORKING_DAYS`; Express 24
  hours; not for carts of only Canva templates; a date the studio set stays). Track Order shows it (`draftBy`) until
  the draft is sent, and a "taking a little longer" note when it has passed. Public texts: `site.draftTime`.

## Draft reply within 3 days (owner, 2026-12-23; was 24 hours)

* Owner: 24 hours was too short, some customers missed it → **3 days** everywhere a draft reply is mentioned
  (`DRAFT_REPLY_DAYS` in `shared.ts`; texts in `site.ts` terms, FAQ, Track Order, draft templates, admin). `draftReplyDays`
  turns "24 hours/24 jam" into 3 days/3 hari in draft messages the studio reworded itself. **Express stays 24 hours**
  (that is the studio's time to make the first draft), so does the unpaid-order follow-up. History of the rule:

* Owner: "copy messages untuk hantar draft tu ubah sikit ayat mesti reply nk ubah apa in 24 hours selepas hntr draft,
  after 24 hours kita anggap approve dan prepare final terus". Templates `draft-ready`, `updated-draft`,
  `revision-done` (`src/order/templates.ts`) ask the customer to reply within 3 days and say no reply = approved,
  final files go ahead. The admin stores every template's text when Messages is saved, so `PREVIOUS_DEFAULTS` lists
  old default wordings: a saved text equal to one of them is served as the current default (`getTemplates`). When you
  change a default again, add its old text there. Notification (kind `approval`): 3 days after `draft_round_at` with the
  order still Awaiting Customer Approval → "take it as approved, prepare the final" (was 2 days).


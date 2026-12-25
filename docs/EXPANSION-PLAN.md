# Paperless Studio expansion: audit, plan and risks

Phase 1 of the owner's brief "Complete business expansion & e-commerce upgrade" (2026-12-19).
**Status: plan approved by the owner (2026-12-19). Phases 2 and 3 built and tested on branch `claude/magical-goldberg-e0u674`; not deployed yet.**

---

## 1. What exists today (audit)

### Infrastructure

| Part | What it is | Notes |
|---|---|---|
| Hosting | Cloudflare Workers `card-invitation` (static `dist/` + Worker `cloudflare/worker.ts`) | Workers Builds deploys every push to `claude/stoic-knuth-26awbu` (production) about 2 minutes later |
| Front end | React 19 + Vite + Tailwind 4, pre-rendered pages | The Worker injects the live catalogue (`<script id="ps-catalogue">`) into every page |
| Database | Cloudflare D1 `paperless-orders` | Schema v6. Every migration so far is additive and safe to run again (`cloudflare/lib.ts`) |
| File storage | Workers KV `FILES` (private) | Receipts, drafts, design media (`/media/…`), monthly CSV backups. R2 not used, because R2 activation needed a card that was refused |
| Payments | Manual: static DuitNow QR + receipt upload, verified by the studio | No payment gateway. A receipt is never counted as revenue until the studio approves it |
| Admin | `/admin` Studio Manager, one admin password (secret `ADMIN_PASSWORD`), session cookie | 20 pages: catalogue, prices, promotions, orders, payments, custom orders, production, delivery, checklist, finance, stats, reviews… |
| Contact channel | Threads only (no WhatsApp, no phone number) | Order buttons copy a message and open the Threads profile |
| Tests | `test:studio`, `test:orders`, `test:e2e`, `test:cardfill`, `test:push` | Run against a local Worker and local D1 (`wrangler dev`) |

### Live catalogue (read from the live site on 2026-12-19)

* 4 categories, all published: **Wedding** (Floral, Fairy Tale, Traditional, Elegant), **Engagement** (Floral Arch,
  Satin & Ribbon), **Birthday** (Girls, Boys), **Baby & Family** (Aqiqah, Gender Reveal, Baby Shower).
* 18 published designs: W01–W07, E01–E06, B01–B02, A01–A03.
* Packages per design: Static Image RM8 · Video RM12 · Combo RM15 (standard). W02, W03, W06, W07, E05, E06 have their
  own prices: RM10 / RM15 / RM20.
* Add-ons: RSVP +RM15 · PDF of video +RM2 (Video/Combo only) · Express +RM5.
* Custom design: Static RM25 · Video RM35 · Combo RM45 (quotation first).
* **No promotion is running right now** (the Combo Special RM10 is switched off on the live site).

### How an order is stored now

One row in `orders` = **one design + one package + add-ons** (`design_code`, `package`, `addons`, `price_lines`,
`total`). Payment, draft approval, revisions, delivery, the checklist, receipts, Track Order and finance all work on
that single row. This is the main thing the expansion has to change: an order must be able to hold several products
(and a package) without breaking any of these.

### What can be reused

* **Categories + designs + media upload + publish/draft + labels (New / Best Seller) + colour options**: already a
  working design library for invitations. The Design Library extends this instead of starting a second one.
* **Promotions engine** (`deal()`): fixed price / % off / RM off, scope, start and end dates, hourly expiry. Reused for
  product and package promotions.
* **Server-side pricing** (`priceOrder` recalculates every total from the database). Extended to price a cart.
* **Custom order flow** (request → quotation → approve → pay): reused for products set to *Custom Order*.
* **Workflow stages, checklist, draft approval on Track Order, delivery links, receipts**: kept, then made per item.
* **Finance, best sellers, website stats**: extended for products, packages, categories and date filters.

### Things the audit found that matter for this brief

1. **Package savings: two of the five suggested packages don't save the customer money** (details in section 4).
2. **RSVP overlap**: the existing *RSVP add-on (+RM15)* and the new *Digital RSVP Card (RM15)* look like the same
   thing to a customer. This needs your decision.
3. **Design code format** allows 1–3 letters (`W01`); `RSVP01` has 4 letters, so the code rule needs widening.
4. **Storage limit**: Workers KV free plan = 1 GB in total and 1,000 writes a day. Pictures are small, but preview
   videos (up to 25 MB each) will fill 1 GB after about 40 videos. Video products need short, compressed previews
   (about 3–6 MB, 720 px) or another storage later.
5. **Every page carries the whole catalogue.** Fine for 18 designs; with hundreds of designs the catalogue should be
   sent in parts (per division/product). Planned in Phase 3.
6. **One admin login, no roles.** "Assign products to designers" can start as an *assigned to* field; separate
   designer logins with limited permissions would be a later project.
7. **Privacy (outside this brief, but Part 11 asks for it): the GitHub repository is public**, and some older
   branches hold finished files of real customer orders. These should be removed or the repository made private.
   I have not touched them; it needs your go-ahead.
8. `CLAUDE.md` says the Combo promo is ON and the site has "4 collections only"; both are out of date or replaced
   by this brief, and will be updated.

---

## 2. How the new structure fits on top of the old one

```
Division (5)                Product (with status)               Designs (Design Library)
─────────────────────────   ─────────────────────────────────   ─────────────────────────
Digital Invitations    ──►  Wedding / Engagement / Birthday /   W01…, E01…, B01…, A01…
                            Aqiqah / Baby Shower / Gender        (existing designs, existing
                            Reveal (= today's categories and     categories and sub-categories,
                            sub-categories, unchanged URLs)      unchanged prices)
                            Other Event Invitations (Custom)
Digital Stationery     ──►  Save the Date, RSVP Card, …          STD01, RSVP01, …  (none yet)
Wedding & Event Ess.   ──►  Welcome Screen, Seating Chart, …     (none yet)
Editable Templates     ──►  Wedding Templates, … (Canva)         (none yet)
Video & Animation      ──►  Countdown Video, Slideshow, …        (none yet)
```

* **Existing invitations stay exactly as they are**: same categories, same pages and links, same prices, same
  order form path for an invitation-only order.
* **New products** get one of four statuses, set by you only: `Coming Soon` · `Available` · `Custom Order` ·
  `Hidden`. All new products start as **Coming Soon** (they have no designs yet).
* A product can only be switched to **Available** when it has a price, at least one published design (or, for
  Canva templates, a configured Canva link), and the fields its order needs. The admin says what is missing.
* **Never automatic**: uploading a design does not make a product Available; you switch it.

### Database changes (schema v7, additive only)

New tables, nothing removed or renamed:

| Table | Holds |
|---|---|
| `divisions` | The 5 divisions: name, order, intro, status |
| `products` | Every product (a `private` column holds what customers must not see before paying, e.g. after-purchase notes): division, name, status, description, price, promo price + dates, variations (e.g. video length), what the customer receives, which order fields it needs, recommended add-ons, labels, placeholder picture, link to an existing invitation category |
| `bundles` (Phase 4) | All-in-One packages: name, description, picture, price, promo price + dates, included products, status, order |
| `library_designs` | The Design Library: designs of the new products (a `private` column holds Canva template links, never public) |
| `order_items` (Phase 5) | One line per product in an order: product, design, colour, variation, price, its own details, production stage, assigned to, draft/approval/final/delivery state |

New optional columns: `designs.product` (empty = invitation design, as today), `files.item_id` (which product a
draft or final file belongs to). Existing orders keep working with no item rows: the system reads them as one item
from their current columns, so **no existing order record is rewritten**.

---

## 3. Phases (each one tested before the next starts)

### Phase 2: product infrastructure (admin only, invisible to customers)
0. **Full backup first**: add *Download full backup* in the admin (every table, not only orders + money), and you
   take one before the deploy (see section 6).
1. Schema v7 tables; seed the 5 divisions and the 28 products from the brief with the suggested prices, all
   **Coming Soon** (invitation products linked to the existing categories, prices untouched).
2. Admin → **Products**: add / edit / hide products and divisions, status, prices, promo prices with dates,
   strikethrough original price, variations, labels, placeholder picture, required order fields, recommendations.
3. Admin → **Design Library**: one place for all designs of all products (upload pictures and preview videos, name,
   description, product, own price, Featured / New / Best Seller, publish / unpublish, preview before publishing).
   Built on the existing design editor.
4. A public switch (`expansion_live`, OFF) so none of this shows on the website until you turn it on.

### Phase 3: customer catalogue
* Home page and menu show the 5 divisions; division and product pages; Coming Soon cards with a branded placeholder
  (no fake previews, no Buy button); Custom Order cards that open the existing custom request flow with the product
  filled in (plus the Threads button).
* Product page: real designs from the Design Library, price, what you receive, design picker.
* Canva templates: the page says "Editable in Canva" only when a link is configured; the link and instructions are
  shown on Track Order only after you approve the payment.
* QR Guestbook is sold as **QR code design only** (see decisions).

### Phase 4: All-in-One packages
* Admin → **Packages**: create unlimited packages, choose included products, price, promo price with dates, picture,
  status. Nothing hard-coded.
* The 5 suggested packages are added **unpublished**. A package can only be published when every included product
  is Available; otherwise it shows as Coming Soon.
* Savings are calculated by the server from live prices every time (section 4) and shown only when there is a real
  saving.
* Recommendations: per product (and per package: only products not already inside it), only Available ones, a small
  "You may also like" step that can be skipped. No pop-ups.

### Phase 5: ordering, production, analytics
* Cart in the existing order form: invitation and/or products and/or one package, design per item, add-ons, then
  **one event-details step that asks only for what the chosen products need** (a Thank You Card asks for names and
  a message, not the whole wedding form), review with every line, discount and total, then the same DuitNow QR +
  receipt flow. One order number and one payment for the whole cart.
* Order page in the admin: every item of the order with its own details, stage, assigned to, draft and final
  uploads, customer approval and delivery. The existing draft-approval and delivery flow stays as it is for
  invitation-only orders.
* Analytics: revenue (gross, discounts, refunds, net), orders, monthly revenue, average order value, best-selling
  products and designs, categories, package sales, add-on sales, pending/completed, customer history; filters by date
  range, division/category and status. Only real database records (payments the studio approved).

### Phase 6: testing and quality control
Existing test suites must keep passing, plus new tests for: product statuses (Coming Soon not purchasable, Hidden not
visible), design upload/publish, package publish rules and savings, promotions with dates, cart pricing on the
server, add-ons, item production flow, admin-only access, private Canva links, and phone layouts (screenshots).
Then a full order on the deployed site before you switch `expansion_live` on.

---

## 4. Package price check (from today's live prices, no promotion running)

A package includes the Static **and** Video invitation, so its invitation part is compared with that design's
**Combo** price (the cheapest way to buy both separately): RM15 standard, RM20 for designs with their own prices.

| Package | Suggested | Bought separately (standard design / own-price design) | Customer saves |
|---|---:|---:|---|
| A Engagement Essentials | RM49 | Combo 15/20 + Save the Date 10 + Thank You 10 + RSVP Card 15 + Direction Card 10 = **RM60 / RM65** | RM11 / RM16 |
| B Wedding Essentials | RM69 | 15/20 + 10 + 15 + 10 + 25 = **RM75 / RM80** | RM6 / RM11 |
| C Complete Wedding Kit | RM99 | 15/20 + 110 = **RM125 / RM130** | RM26 / RM31 |
| D Premium Wedding Experience | RM149 | 15/20 + 165 = **RM180 / RM185** | RM31 / RM36 |
| E Birthday Celebration Kit | RM49 | 15 + Animated Poster 25 + Thank You 10 + Save the Date 10 = **RM60** | RM11 |

* **Decided by the owner (2026-12-19): "kekalkan RM49 tambah barang"**: A and E stay RM49 and get more products.
  A adds the Digital RSVP Card and Direction Card; E adds Save the Date. (At the first suggestion A cost RM14 / RM9
  more than buying separately and E saved RM1.) Own-price designs: one package price for every design.
* If a Combo promotion is switched on again (e.g. RM10), every package saves RM5–10 less, and B would save only RM1.
  The website recalculates this live and hides the saving whenever it is zero or less.
* The package card shows the smallest real saving ("Save RM6"); checkout shows the exact saving for the chosen design.

---

## 5. Decisions needed from the owner

Taken for now (owner said "Approve and start" without answering; each can still change):
* RSVP: the existing add-on (+RM15) stays unchanged; Digital RSVP Card is a separate product (Coming Soon).
* QR Guestbook: QR code design only.
* Starting branch: built on what is live now (`claude/stoic-knuth-26awbu`); the unpublished template commits stay
  on `claude/friendly-darwin-0ih1ik`.
* Old customer branches: untouched.

Answered (2026-12-19): packages A and E stay RM49 with more products (section 4); one package price for every
design, own-price designs included (the card shows the smallest saving).

1. ~~**Package A and E prices**~~: answered, RM49 with more products.
2. **RSVP**: is the existing RSVP add-on (+RM15) the same thing as the new Digital RSVP Card? Options: (a) keep both,
   different things; (b) the add-on becomes the RSVP Card product; (c) keep the add-on only.
3. ~~**Own-price designs in packages**~~: answered, one package price for every design.
4. **QR Guestbook**: QR code design only for now (recommended), or also build a working guestbook (form + message
   collection + moderation) as a separate, later product?
5. **Starting branch**: branch `claude/friendly-darwin-0ih1ik` has 4 finished but unpublished commits (production
   templates for W05, W06, E06). Build on top of them (they would go live with the first expansion deploy), or start
   from what is live now?
6. **Public repository**: may I remove the old branches that contain customer order files, or will you make the
   repository private?

---

## Phase 2 result (2026-12-19)

Built: schema v7 (divisions, products, library_designs), 5 divisions and 28 products seeded (21 new ones Coming Soon,
invitations linked to the existing categories, prices untouched), admin **Products & Divisions** and **Design
Library**, server-side readiness rules, private Canva links, the `expansion` switch (OFF; customers see no change),
and **Download full backup** (Finance → Backups). Tests: new `npm run test:products` (86 checks) plus all existing
suites (`test:studio`, `test:orders`, `test:e2e`, `test:cardfill`) pass.

## Phase 3 result (2026-12-19)

Built (behind the same switch, still OFF): pages `/products`, `/products/<division>` and
`/products/<division>/<product>` (real Design Library pictures with the PREVIEW watermark, or a branded placeholder,
never a made-up preview; design picker; prices with promotions and options; "What you receive"; Order via Threads
with a ready message for Available products, a quotation request for Custom Order, no order button for Coming Soon;
"Editable in Canva" only when the product is Available with a published template; suggestions only from Available
products). Invitation products open their existing collection pages. Menu item **Products**, divisions on the home
page and in the phone menu, sitemap entries and 404s for hidden/unknown products, all only while the switch is ON.
Admin: the ON/OFF switch and **Preview on website** in Products & Divisions. Ordering online (cart, order form
fields, Track Order delivery of Canva links) is Phase 5; until then products are ordered through Threads.
Also fixed: the footer's Threads handle overflowed by 22 px on tablets (768–820 px), already on the live site.
Tests: `npm run test:products` now 127 checks (switch, preview, customer pages, privacy, phone/tablet layout); all
existing suites pass.

## Phase 4 result (2026-12-19)

Built (behind the same switch, still OFF): **All-in-One packages**.
* Database: schema v8 adds the table `bundles` (additive). Packages A–E are added once, **Hidden**, with the items
  of section 4 (A and E at RM49 with the extra products the owner chose). Nothing else changes; invitation prices are
  untouched.
* Admin → **All-in-One Packages** (Design Management): create/edit/delete (not while Available), letter, name,
  short line, description, price (one price for every design), promotion (price / % off / RM off, start and end
  dates), picture, items (product + invitation part Static / Video / Static + Video, or one of a product's options),
  suggested extras, labels, order. Statuses Hidden / Coming Soon / Available: Available only when every product
  inside is Available (server check); if one stops being Available the website shows the package as Coming Soon.
  Price changes on an Available package ask first; every change is in the activity log.
* Worth and saving: each item's cheapest design or option bought on its own at today's prices (promotions
  included). The saving is shown only for an Available package when every item has a price and the package costs
  less. The admin always sees the worth, or why no saving is shown.
* Website: `/packages` and `/packages/<slug>` (placeholder or real picture, no price on Coming Soon cards, what's
  inside with links, "Worth RMx bought separately · you save RMy", Order via Threads with a ready message, Coming
  Soon box, optional extras = only Available products not inside), a packages section on /products, a home tile,
  phone-menu link, titles, sitemap, 404 for hidden/unknown packages.
* Tests: `npm run test:products` now 198 checks; all suites pass (studio 166, orders 212, e2e 44, cardfill 8).
* Note for the owner: at today's prices (Combo promo RM10 ON) the items of **Package B** are worth RM70 bought
  separately, so B saves only RM1 (A RM6, C RM21, D RM26, E RM6). With the Combo at its normal RM15 every package
  saves RM5 more. Prices are the owner's call; nothing was changed.

## Phase 5 and 6 result (2026-12-19)

Built (behind the same switch, still OFF): **online ordering of the new products and packages**, per-product
production, Canva delivery and sales by product. Invitation-only orders work exactly as before.
* Database: schema v9 (additive) adds `orders.cart` and `orders.details` (JSON) and the table `order_items` (one row
  per product of an order: product, design, option, package or not, price, delivery type, stage, note, link).
* Order form `/order`: the first step offers a third choice, **Other products only**, while Available products
  exist. A new optional **Extras** step ("You may also like" from the invitation, package and cart, Available only,
  plus "All products you can order"; Continue skips it). The **Package** step of an All-in-One package asks a design
  (and option) for every product inside; the invitation design must be one of the package's invitation designs.
  The **Details** step asks each product's own questions (names, date etc. are not asked twice when there is an
  invitation) and "When do you need your order?" when something is made by the studio. Canva templates need no
  details. Review shows every product, the package and the answers. Max 10 extra products.
* Prices: always worked out again on the server (`priceOrder` in `src/order/shared.ts`): package line at the
  package price (+ invitation add-ons on top), one line per extra product (promotion of the product included).
  Coming Soon, Hidden, a design of another product, the same product twice, or a package with a product that is no
  longer Available are refused. The 2-hour price hold at submit covers carts too.
* "Order online" button (main) on every Available product and package page; "Ask on Threads" stays next to it.
* Studio Manager → order page: **Products** card (package name, each product with design/option, stage To do / In
  progress / Draft sent / Revision / Approved / Delivered, a private note and a link for the customer; changes in
  the order history). Products-only orders show "Products only" and skip the invitation details and the template
  production card. Route `POST /api/admin/orders/:ref/items/:id`.
* Track Order: **Your products** with each product's stage; a product's link once it is Delivered; Canva
  templates show the template link and the after-purchase steps **only after the studio approves the payment** (not
  for cancelled orders). The links stay out of the public catalogue and the studio's notes are never shown.
* Finance → Best sellers: also invitation categories, divisions, products, product designs and All-in-One packages,
  with a Division filter (paid orders only).
* Tests: new `npm run test:cart` (cart pricing on the server, Coming Soon / Hidden not buyable, package and extras
  orders, products-only orders, item stages, Canva link only after payment, best sellers, the whole form on a phone
  from a package page and from a product page); `test:products` checks the schema-9 backup.
* To try it live: switch the website ON in Products & Divisions after making at least one product Available; only
  then can the order form take product orders (it uses the same live catalogue as customers).

## 6. Backup and rollback plan

* **Before the first deploy**: a full D1 export (`npx wrangler d1 export paperless-orders --remote --output
  backup-<date>.sql`, needs your Cloudflare login) or the new *Download full backup* button, saved to Google Drive.
  D1 Time Travel also keeps a restore point (7 days on the free plan).
* **Database changes are additive only** (new tables, new optional columns, `CREATE … IF NOT EXISTS`), so the old code
  still runs on the new database and no existing order, customer, payment, file or design is changed.
* **Hidden until switched on**: the expansion deploys behind `expansion_live` (OFF), so customers see no change until
  you turn it on in the admin, and turning it off hides it again.
* **Code rollback**: Cloudflare dashboard → Worker → Deployments → roll back to the previous version (instant), or
  revert the merge on the production branch (redeploys in about 2 minutes).
* **Data rollback (last resort)**: D1 Time Travel restore to the bookmark taken before the deploy. This would also
  undo orders placed after it, so code rollback comes first.

---

## 7. Risks

| Risk | How it is handled |
|---|---|
| Breaking current invitation orders | Invitation-only orders keep their exact current path and columns; all existing tests must pass at every phase |
| Wrong totals in a cart or package | The server prices every cart itself from the database; tests for every package and promotion case |
| Advertising a saving that doesn't exist | Saving computed live; hidden when ≤ RM0 |
| Selling something that isn't ready | Status rules: Coming Soon can't be added to an order (checked on the server, not only hidden buttons) |
| Canva links leaking before payment | Stored in a private table, shown only on Track Order after the payment is approved |
| KV storage full (1 GB) from preview videos | Compressed short previews; storage use shown in the admin; move videos to R2 or another store later if needed |
| Big page size as designs grow | Catalogue sent per division/product from Phase 3 |
| Order form becoming long | Ask only the fields the chosen products need; one shared event-details step |
| Multi-product production getting confusing | One order number; items listed inside it, each with its own stage and files |
| Customer data in the public repository | Decision 6 |

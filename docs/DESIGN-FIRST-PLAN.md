# Design-first ordering: audit and plan (owner's brief, 2026-12-19)

Status: **approved and built (2026-12-19).** Owner: "yes, yes, okay, yes" = decisions D1–D4 as recommended.
Built on `claude/eager-meitner-lghn5x`; no database change, no package, price or inclusion changed.
Based on production `claude/stoic-knuth-26awbu` at `eaf1ed6` (expansion Phases 2–6 live, expansion switch OFF).

## 1. What the owner asked for

1. Customers choose an **invitation design first** (W01, W02, E01…), then choose how to buy:
   **A. All-in-One Package** or **B. Build Your Own Collection (à la carte)**.
2. **No sample designs needed** for RSVP, Thank You, Menu and the other stationery. Everything is custom-made after
   payment to match the chosen invitation (colours, fonts, style, decorations).
3. Sample gallery is **optional**, inspiration only, never a condition for publishing or buying.
4. Use the existing packages, prices and inclusions from the admin. No new or duplicate packages, no price changes,
   no double charging. Extras can be added to a package. Clear price breakdown before checkout.
5. The admin must be able to publish an existing package even when its products have no sample designs.
6. Keep everything else as it is.

## 2. Audit: how it works today

### 2.1 Where the data lives

* Packages: D1 table `bundles` (seeded A–E once, Hidden, then edited by the owner in /admin → All-in-One Packages).
  **The plan never reseeds, rewrites or migrates this table.** Prices, names and inclusions stay exactly as the owner
  set them. (I can't open the live admin from here, so the plan works on whatever packages are in D1.)
* Products: D1 table `products` (28 products, 21 new ones seeded **Coming Soon**). Prices are in the products.
* Sample designs: D1 table `library_designs` (Design Library).
* Invitation designs: D1 table `designs` (Catalogue & Designs). Untouched by this plan.
* Orders: `orders` + `order_items` (schema v9). `order_items.design_code` can already be empty, so **no database
  change is needed**.

### 2.2 Why the packages can't be published (the blocker)

Two rules chain together:

| Rule | Where | Effect |
| --- | --- | --- |
| A product can only be **Available** with a price, **at least one published Design Library design**, and its order questions | `productProblems()` in `src/data/products.ts`, checked again by the server in `setProductStatus` / `saveProduct` (`cloudflare/products.ts`) | RSVP, Thank You, Menu… with no samples stay "Coming Soon" (or "Shown as Coming Soon") |
| A package can only be **Available** when **every product inside is Available** | `bundleProblems()` in `src/data/packages.ts`, checked in `setBundleStatus` / `saveBundle` (`cloudflare/bundles.ts`) and `publicBundles()` | One product without samples blocks the whole package |

On top of that, the public catalogue only sends Design Library designs for Available products
(`expansionData()`), and the cart treats a product as orderable only when it has ≥1 design.

### 2.3 Why customers are forced to pick a template for each item

* **Package step** (`StepBundle` in `src/order/CartSteps.tsx`): one `DesignPicker` per product inside the package
  ("Choose its design"). `o.picks[i]` must hold a design code.
* **Extras step** (`StepExtras`): every added product shows a `DesignPicker`; only products with designs can be added
  (`buyableProducts()`, `suggestions()` both require `cartDesigns(p).length > 0`).
* **Pricing and validation** (`src/order/shared.ts`): `lineOf()` marks a line `ok` only when a design is picked;
  `validateOrder()` says "Please choose a design for …"; `priceOrder()` returns nothing while a line isn't ok. The server
  re-prices with the same code (`cloudflare/orders.ts`), so it enforces the same rule.

### 2.4 Today's customer journey

* `/order` step 2 offers: **Existing catalogue design** / **Custom design** / **Other products only**.
* A package can only be started from a package page (`/packages/:slug` → `/order?bundle=…`). After picking a design
  there is **no package choice**: the customer goes to Static / Video / Combo, then an optional Extras step.
* So the journey today is "package first, then design" or "design, then single invitation + extras". The brief wants
  "design first, then package **or** build your own".

### 2.5 What already fits and stays

* Invitation designs, prices, promotions (Combo RM10), add-ons (RSVP +RM15, PDF +RM2, Express +RM5), colour themes.
* Package prices are one price for every design; the server always re-prices an order.
* Extras step already hides products that are inside the chosen package (no double charging in the form).
* Running total and the review page's price lines (`priceOrder` → lines, promotions, total).
* Payment (DuitNow QR + receipt upload, studio confirms), Track Order, receipts, order_items stages, Checklist,
  Finance best sellers, notifications.
* Admin pages: Products & Divisions, Design Library, All-in-One Packages, Prices, Orders (with per-product items).

## 3. The plan

### 3.1 Readiness rules (fixes the blocker)

* **Made-by-studio products** (`fulfilment: 'made'`, i.e. all stationery, essentials and videos): Available needs
  **a price and its order questions only**. Design Library samples become optional.
  Change: `productProblems()` (shared, so admin + server + website all follow), the warnings in
  `saveLibraryDesign` / `setLibraryStatus` ("has no published designs now, so the website shows it as Coming Soon")
  are removed for made products, and the admin texts in `Products.tsx` that say "Add designs in the Design Library,
  then set it to Available".
* **Canva template products** (`fulfilment: 'canva'`): unchanged. The design *is* the product (the customer gets
  that design's Canva link), so they still need a published design with its Canva link.
* **Packages**: rule stays "every product inside must be ready", but readiness no longer depends on samples, so
  packages can be published as soon as their products have prices. See decision **D1** for whether each product must
  also be set to Available on its own.
* The public catalogue sends sample designs (if any) for made products as inspiration only.

### 3.2 New customer journey (steps of `/order`)

| # | Step | What the customer sees |
| --- | --- | --- |
| 1 | Your details | unchanged |
| 2 | **Choose your invitation design** | the existing design picker + colour theme (unchanged look). Custom Design stays as the second option. |
| 3 | **How would you like to order?** | Two cards: **All-in-One Package** and **Build Your Own Collection**. |
| 3A | All-in-One Package | The owner's Available packages **that contain this design's invitation category** (e.g. W01 → wedding packages, E01 → engagement packages), each with its price, what's inside, and the saving when it can be worked out (existing `bundleValue`). No template picking. The invitation part is fixed by the package (e.g. Static + Video); invitation add-ons (RSVP add-on, PDF, Express) stay as today. |
| 3B | Build Your Own | Invitation part: Static / Video / Combo (existing prices and promo) plus add-ons, then tick any individual products (RSVP Card, Thank You, Menu…) at their own prices. Total updates as they tick. See **D2** for an "invitation not needed" choice. |
| 4 | Add more (optional) | For packages: products **not already in the package**, each at its own price. For Build Your Own this is merged into 3B. No design pickers: each line says "Custom-designed to match W01 · Colour theme". |
| 5 | Details | Invitation details (unchanged) + the questions the chosen products need (existing `ProductQuestions`), plus one optional **"Notes for your stationery"** box (customisation requests). |
| 6 | Review & pay | Price breakdown: package or invitation line, each extra product, add-ons, promotions, total. Then the existing payment step. |

The note shown on steps 3–4 and on product pages:

> All additional stationery will be custom-designed to complement your selected invitation theme. Sample designs are
> for visual reference only.

Entry points keep working:

* Design modal / design page "Order" → `/order?code=W01` → starts at step 3 with W01 chosen.
* Package page "Order online" → `/order?bundle=…` → step 2 shows only that package's invitation category, then
  step 3A with the package already chosen (today's behaviour, minus the template picks).
* Product page "Order online" → `/order?product=rsvp-card` → step 2 asks "Which invitation design should it match?",
  then 3B with the product already ticked.

### 3.3 Optional sample gallery

* Product pages (`/products/:division/:product`): with samples, a small gallery titled "Sample designs · for
  inspiration only" (watermarked as today); without samples, the existing branded placeholder (ribbon bow, never a
  fake preview) plus the note above. Available products show their price and "Order online" either way.
* In the order form, a product with samples can show a "See samples" link that opens them view-only. Nothing to pick.
* Design Library in the admin is relabelled "Sample designs (optional)" for made products. No data changes.

### 3.4 Pricing and no double charging

* Prices are read exactly as today: package price from `bundles`, product prices from `products` (+ product promo),
  invitation prices from the live catalogue (+ promotions).
* A Design Library sample's own price (`library_designs.price`) only applies when a customer buys that design, i.e.
  Canva templates. For made products the product's price is used (none of them have samples today, so nothing changes).
* Server check added in `validateOrder`: an extra product that is already inside the chosen package is refused (today
  only the form hides it). Extras inside a package order are charged at their own prices, package items at RM0 inside
  the package price (as today in `cartRecord`).

### 3.5 What the studio sees on an order

* `order_items` rows as today; `design_code` empty for made products, and the item line reads
  "Matches W01 · Wedding Floral Elegance · Colour theme" (from the order's invitation design).
* For orders without an invitation (D2), the order keeps the chosen design as **style reference** and the admin and
  Track Order say "Style reference: W01", never "Invitation".
* The new "Notes for your stationery" appears in the order's product answers and in "Copy all details".

### 3.6 Admin dashboard (point 5 of the brief)

| Need | Where | Change |
| --- | --- | --- |
| Packages and publication status | All-in-One Packages | Can publish without samples (3.1). No other change. |
| Product availability and prices | Products & Divisions | Same page; the "To sell it" line no longer asks for designs on made products. |
| Package inclusions | All-in-One Packages → Edit | unchanged |
| Optional sample images | Design Library | relabelled "optional"; publishing a sample never changes a product's status (already true) |
| Product categories | Products & Divisions → divisions | unchanged |
| Customisation notes and requests | Orders → order → Products card | shows "Notes for your stationery" and the matched design |

Reminder: packages and products only reach customers when the **expansion switch** (Products & Divisions, top) is ON.
It is OFF today. Turning it on stays the owner's step.

### 3.7 Files that change

| File | Change |
| --- | --- |
| `src/data/products.ts` | `productProblems`: samples only required for Canva products |
| `src/data/packages.ts` | `bundleProblems` per D1; helper "packages for a design" (by the invitation product's category/sub) |
| `cloudflare/products.ts` | public catalogue: samples of made products sent as inspiration; drop the "last design unpublished" warning for made products |
| `cloudflare/bundles.ts` | follows the shared rule (D1); no data changes, no reseeding |
| `src/order/shared.ts` | `lineOf`: no design needed for made products; `picks` ignored for made products; style-reference design for D2; double-charge check; `cartRecord` stores the matched invitation |
| `src/order/OrderPage.tsx` | step order (design → how to order); entry links |
| `src/order/CartSteps.tsx` | new `StepHowToOrder` (package cards / build your own), `StepBundle` without pickers, `StepExtras` without pickers, notes box, inspiration note |
| `src/pages/Shop.tsx`, `src/pages/Packages.tsx` | gallery labelled as inspiration, note, order buttons for products without samples |
| `src/admin/Products.tsx`, `Library.tsx`, `Packages.tsx`, `Orders.tsx` | texts; "Matches W01" on items |
| `cloudflare/items.ts`, `src/order/TrackExtras.tsx` | show "Matches W01" instead of an empty design |
| `scripts/e2e-products.mjs`, `scripts/e2e-cart.mjs` | update the readiness and cart checks; add the new journey, no-sample publishing, double-charge refusal, phone layout |
| `CLAUDE.md`, `docs/STUDIO-MANAGER.md` | rules updated |

No change to: invitation designs, `designs.json`, prices, promotions, packages data, payment, receipts, Track Order
steps, Checklist, notifications, existing orders.

### 3.8 Testing and release

1. Build on this branch; run every suite (`test:e2e`, `test:orders`, `test:studio`, `test:products`, `test:cart`,
   `test:cardfill`, `test:push`) on a fresh local database **and** on a copy seeded like production (packages with
   products that have no samples).
2. Phone screenshots of the new steps for the owner.
3. Ask the owner, then merge into `claude/stoic-knuth-26awbu` (live ~2 min later). The switch stays OFF until the
   owner turns it on. Rollback = revert the merge commit; no data was changed.

## 4. Decisions for the owner

* **D1. Publishing a package whose products are still "Coming Soon".**
  *Recommended:* a package can be made Available when every product inside has a price and its questions, even if
  that product is still Coming Soon on its own. Then RSVP, Menu… can be sold **inside packages only** until you make
  them Available individually. *Strict alternative:* set each product to Available first (one tap each), then the
  package.
* **D2. Stationery without buying the invitation.** In Build Your Own, should customers be able to pick
  "I don't need the invitation, only stationery matching W01" (e.g. they bought the invitation earlier)?
  *Recommended:* yes, the design is kept as the style reference and only the products are charged.
* **D3. "Other products only" on step 2.** *Recommended:* keep it only for Canva templates (they are designs
  themselves); made products always go through an invitation design first, so the studio always has a visual reference.
* **D4. Packages with no invitation inside** (none exist today). *Recommended:* not shown in the design-first step;
  still reachable from the Packages page.

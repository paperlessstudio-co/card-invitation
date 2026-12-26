# Studio Manager: how to use it

Open **/admin** on your phone or computer and sign in with your admin password. Everything you change here
shows on the website by itself within a few seconds. You don't need to touch any code.

On a phone: the bar at the bottom has Home, Orders, Designs and Promos. **More** opens the full menu.

### Put it on your phone as an app

The Studio Manager can sit on your home screen like an app (brown icon with your ribbon bow, named **Studio**).
It opens full screen, straight on the dashboard.

* **iPhone:** open `/admin` in **Safari** → tap **Share** (square with an arrow) → **Add to Home Screen** → **Add**.
* **Android:** open `/admin` in **Chrome** → tap **⋮** → **Install app** (or **Add to Home screen**).

Sign in once inside the app (it stays signed in for 30 days). The app always shows the live data; there is
nothing to update. Links to the website (like "Preview on website") open in a small browser window on top.

## The menu (since 19 Dec 2026)
- **Dashboard Overview**, **My Checklist**
- **Orders:** Order Management, Customers, Calendar
- **Production:** **AI Studio** (standard catalogue orders by stage), **Custom Orders** (made by you; requests and
  orders in production; **+ Record custom order** for customers who ordered by DM), **Delivery Management** (final
  files → paste Google Drive link → Mark delivered)
- **Payments:** Payment Management, Finance
- **Design Management:** **Products & Divisions**, **All-in-One Packages**, **Design Library**, Catalogue & Designs, Prices, Promotions & Discounts, Reviews
- **Settings:** Message Templates, Notifications & Activity, Website Stats

### Workflow on each order
Each order has a **Workflow** card with its 12 steps (standard and custom orders have different steps) and the time
each step was reached. It moves by itself when you approve the payment, upload a draft, mark the draft sent, record a
revision or the approval, upload final files, save the Drive link and deliver. **Set the stage by hand** if you need
to (e.g. *Awaiting Customer Information* on a custom order); it stays until the next of those changes. Customers
don't see it. Automatic AI drafts are not switched on yet: see docs/AI-STUDIO-PLAN.md.

### Card production (designs with a template: W04 for now)
On the order page, **Card production** shows the card filled from the order form (no AI) and a live preview of the
card and video. Lines marked **Missing** or **Check** need your eye (e.g. bin/binti, no contact numbers, only the
groom's parents). Edit the text, **Save as new revision** (every version is kept), upload the customer's song if they
chose one, then **Generate draft**. When it says *Ready to review*, open the card and video, then **Approve & send
draft**: the draft appears on the customer's Track Order and is recorded as sent. The customer checks it there;
no need to send it by chat. After they approve, **Generate final** (no watermark) and **Approve final**.
The renderer is connected once on the AI Studio page (see docs/AI-STUDIO-PLAN.md → Connect the renderer).

### Approve or reject a payment
**Approve payment** only after the money is in your account. **Reject payment** asks why (wrong amount, not
received, unreadable receipt) and lets the customer upload a new receipt on Track Order.

## Products, divisions and the Design Library (new, 19 Dec 2026)

Everything you sell is in **Products & Divisions**, in 5 divisions: Digital Invitations, Digital Stationery,
Wedding & Event Essentials, Editable Digital Templates, Video & Animation. **Customers don't see any of this until
you switch it on** (the switch at the top of Products & Divisions):

* **Preview on website ↗** opens the new pages for you only (signed in), even while the switch is OFF. Check them
  first.
* **Show the new products on the website** ON: customers get **Products** in the menu, the divisions on the home
  page, a page per division and per product. Coming Soon products show a placeholder and can't be ordered;
  Available ones show their designs, price and an **Order via Threads** button (it copies a message with the
  product, design and price); Custom Order ones ask for a quotation. Hidden products never show. OFF hides it all
  again; the invitations are not affected either way.

* **Status** (only you change it, with the box next to each product):
  **Coming Soon** (placeholder picture, can't be bought) · **Available** (designs, price, ordering) ·
  **Custom Order** (enquiry only) · **Hidden** (not on the website, kept here).
* A product made by you (RSVP card, Thank You, Menu, Save the Date…) can be **Available** as soon as it has a price
  and the order details it asks for. **No sample designs are needed**: everything is custom-designed after payment
  to match the invitation the customer chose. A **Canva template** product also needs at least one **published**
  design with its Canva link; if it loses its last one, the website shows it as Coming Soon again (marked **Shown as
  Coming Soon** here). The orange line under a product says what it still needs.
* **Edit** a product: name, description, *what the customer receives* (only promise what you deliver), price,
  "from" price, options at different prices (e.g. 30 s / 60 s), a promotion with start and end dates (normal price
  crossed out), how it's made (by you, or an editable Canva template), the order details customers fill in,
  products suggested with it, New / Best Seller / Featured, and an optional card picture.
* Invitation products (Wedding, Engagement…) are your existing categories: their designs and prices stay in
  **Catalogue & Designs** and **Prices**, unchanged.
* **Design Library** → **+ Add design**: choose the product, the code is suggested (RSVP01, STD01…), add the name,
  pictures, preview video, its own price if it differs (Canva templates only; made products always use the
  product's price), labels. For made products these are **optional samples, for inspiration only**: customers see
  "All additional stationery will be custom-designed to complement your selected invitation theme. Sample designs
  are for visual reference only." **Save as draft** to check it, **Save & publish** when
  ready. Publishing a design never makes the product Available: you do that in Products & Divisions.
* **Canva templates:** each design needs its **Canva template link** before it can be published. Customers only see
  the link after you approve their payment; it is never shown on the website.
* **QR Guestbook Design** is the QR code design only (it links to the customer's own guestbook form).

### All-in-One Packages

**All-in-One Packages** (Design Management) holds your matching sets: A Engagement Essentials RM49, B Wedding
Essentials RM69, C Complete Wedding Kit RM99, D Premium Wedding Experience RM149, E Birthday Celebration Kit RM49.
They start **Hidden**. They appear on the website with the other products (same switch).

* **Status:** Hidden (not on the website) · Coming Soon (shown with a placeholder, no price, can't be ordered) ·
  Available (price, what's inside, Order via Threads). A package can be **Available when every product inside it is
  ready**: made products need a price and their order details (they may still be Coming Soon on their own, then
  customers can only get them inside packages); Canva templates and invitations must be Available; a Hidden product
  blocks it. No sample designs needed. The orange line says what's missing. If a product inside stops being Available, the website shows
  the package as Coming Soon (marked **Shown as Coming Soon** here).
* **Edit:** letter (Package A…), name, short line, description, price (the same for every design), a promotion with
  start and end dates, picture, what's inside (+ Add a product; for invitations choose Digital E-Card, Animated Video
  Invitation or Digital Invitation Bundle; ✕ removes), extras suggested with it, labels. The box under the price shows what the items are worth
  bought separately and the saving as you type.
* **Saving:** worked out from today's prices (each item's cheapest design or option, promotions included). Customers
  only see "you save RMx" when every item has a price and the package really costs less; otherwise nothing is said.
* **Preview on website ↗** opens `/packages` for you only. Delete works only when the package isn't Available
  (to take it off the website but keep it, set it to Hidden).


### Product orders (online)

While the website switch is ON, customers order **design first**: they choose an invitation design, then
**All-in-One Package** (your Available packages that include that invitation; everything inside is custom-designed
to match it, nothing else to pick) or **Build Your Own Collection** (the invitation and only the items they want,
total updating as they go; they can also choose "No invitation, stationery only", then the design is kept as the
style to match). Extras can be added to a package, but never an item already inside it. **Editable Canva templates
only** is a separate choice. Prices are always worked out by the server.

* On the order page, a stationery-only order shows **Style reference (no invitation in this order)** with the design
  to match, and each product says **Custom-designed to match** it.

* On the order page, the **Products** card lists each product with its design. For each one choose the stage (To do,
  In progress, Draft sent, Revision, Approved, Delivered), add a private note and the link for the customer, and tap
  **Save**. The customer sees the stage on Track Order and the link once it is **Delivered**. Nothing is messaged.
* **Canva templates** need no work: once you **Approve payment**, Track Order shows the customer the template link
  and the after-purchase steps (not before, and not for cancelled orders).
* **Finance → Best sellers** now also shows invitation categories, divisions, products, product designs and
  packages, with a Division filter.

### Full backup
**Finance → Backups → Download full backup** saves everything in the Studio Manager (orders, customers, money,
designs, prices, promotions, products, settings, history) as one file. Download one before any big change and keep
it in your Google Drive. Pictures, videos and receipts are stored separately and are not in that file.

## Quick guide

### My Checklist (your daily to-do list)
It's at the top of **Overview**, and on its own page under **My Checklist** in the menu.
- When you **confirm a payment**, **Draft · PS-XXXXXX** is added for today by itself.
- Tick **Draft** → **Finalize** comes next. Tick **Finalize** → **Deliver Google Drive link to customer** comes next
  (with **Copy Drive link** and **Threads ↗** if the order has them).
- Anything you don't tick stays on the list the next day (it says "Carried over from …"), until you tick it.
- Ticked by mistake? Tap the tick again to untick it.
- **Add a task for myself…**: type it, pick the day (today is already chosen), tap **Add**. Your own tasks have
  **Next day →** and **Delete**.
- **Delete files from Google Drive · PS-XXXXXX** comes by itself on the order's **"save files by" day** (day 7
  after delivery, from the order's Delivery section). You also get a phone notification that morning (about 8.30 am)
  and it shows in **Notifications**. It has **Open Drive folder ↗**. Delete the files in Drive, then tick it: the
  order's delivery becomes **Files removed**. (Change the "save files by" day in the order and the task moves too.)
- Ticking only marks your list. It doesn't change the order's status or message the customer (only the
  Delete files tick sets the delivery to "Files removed").

### Add a new design
1. **Catalogue Management → + Add New Design**.
2. Choose the **Category**. The **design code** is filled in for you (e.g. W07). You can change it until the
   design is published for the first time. A code that's already used is refused.
   Then choose its **Sub-category** (e.g. Wedding → Fairy Tale). "None" puts it under **More designs**.
3. Fill in the name, event type, short and full description, theme, colour palette and tags.
4. **Pictures & video:**
   - **Upload cover** is the main picture and the thumbnail on cards.
   - **+ Add pictures** adds more pages.
   - **+ Upload MP4 video** adds the video (up to 25 MB).
   - Use ← → to change the page order and **Cover** to make a page the cover. ✕ removes a page.
   - Pictures are resized for the web automatically and keep their shape (never cropped). iPhone photos work too.
5. **Prices:** keep **Standard prices**, or choose **Custom prices for this design** and type its prices. You can
   untick packages it doesn't offer, switch the RSVP add-on off, or set a starting price. The box underneath
   shows exactly what customers will pay today, promotions included.
6. Tap **Save as draft** to check it first, or **Save & publish** to put it on the website straight away.

### Colour options (other colours customers can choose)
1. **Catalogue Management → Edit** on the design → **2. Colours**.
2. Under **Colour options customers can choose**, tap **+ Add colour option**.
3. Type the **colour name customers see** (e.g. Soft Pink & Cream) and add its **swatches**.
4. **+ Upload main picture**: the same design in that colour. **+ Add pages** for its other pages.
5. Tap **Save changes**. On the website the customer can pick it, and the big preview switches to its pictures.
- **Replace** changes a picture, ✕ removes it, ← → change the page order, ↑ ↓ change the order of the colours.
- **Remove** takes the colour off (customers can't choose it any more). Orders already placed keep their colour.
- Without a picture, customers see the original pictures with that colour's swatches.

### Sub-categories (Wedding → Floral, Fairy Tale…)
Each category can be split into sub-categories. On the website the category page has buttons at the top
(All Wedding · Floral · Fairy Tale…) and shows the designs grouped under each sub-category, and every
sub-category has its own page, e.g. `/collections/wedding/fairy-tale`.
1. **Catalogue Management → Categories → Sub-categories** on the category.
2. **+ Add sub-category**, type the name (and a short description if you like), then **Save sub-categories**.
   ↑ ↓ change the order, **Hide** takes it off the website for now, **Delete** removes it (its designs stay on the
   website, under "More designs").
3. Under **Which designs go where**, pick the sub-category for each design. This saves straight away.
   You can also choose it in the design's own editor (**Sub-category**, under Category).
Renaming a sub-category keeps its web address, so links you shared keep working.

### Check before publishing
Open the draft and tap **Preview on website ↗**. You'll see the real website with your draft in it (a "Preview"
bar shows at the top). Only you can see this, because you're signed in.

### Publish or unpublish
- In the design list, or inside the design, tap **Publish** or **Unpublish**.
- An unpublished design disappears from the website and can't be ordered.
- **Archive** files a design away. **Restore** brings it back as a draft.
- Orders already placed are never changed.

### Change prices
- **Prices** holds the standard price list (Digital E-Card, Animated Video Invitation, Digital Invitation Bundle), the add-ons (RSVP, PDF) and the custom
  design starting prices.
- Before anything changes, the system lists every price change and asks you to confirm.
- A design's own prices are changed inside the design (Catalogue Management → Edit → Prices).

### Turn ON the RM10 Digital Invitation Bundle promotion
**Promotions & Discounts → Bundle Special (was Combo Special) → tap the switch to ON.**
- The website shows the normal Digital Invitation Bundle price crossed out next to **RM10**, with a "Promo" badge.
- The order form charges RM10.
- To use a different promo price, type it in **Bundle promo price** and tap **Save price**.

### Turn a promotion OFF
Tap the same switch to **OFF**. Normal prices come back on the website straight away. The normal prices were
never deleted, so there's nothing to restore.

### Create another promotion
**Promotions & Discounts → + New promotion.** Choose:
- the discount: a fixed promo price, a % off, or an RM amount off;
- which packages, and whether it's for all designs or only some categories or designs;
- optional start and end dates (Malaysia time), a banner line and a picture.

The preview at the bottom shows which designs change, and how. A promotion with an end date stops at that exact
time by itself.

Promotions don't add up unless you tick **Can combine**. Otherwise only the best one applies.

### Check that it worked on the website
Tap **View website** in the menu, or open the design's page.
- Promotions show on the cards, in the design details and in the order form.
- New designs show in their category.

## Running the business

### Orders
- Search by order number, name, phone or design.
- Filter with the buttons (New, Payment to verify…) or **More filters** (status, category, dates).
- Sort by newest, oldest or deadline.

Tap an order to see everything:
- **Order & price:** the original price, any promotion and the **final agreed price**. This was saved when the
  customer ordered, and later price or promotion changes never change it.
- **Payment:** see the receipt, compare the amount, then **Confirm payment**, **Partially paid**,
  **Payment issue** or **Refund**. Record the amount, date and method. A receipt alone never counts as payment.
- **Receipt (PDF):** when you tap **Confirm payment**, the order gets a receipt number (RC-2026-0001, RC-2026-0002…)
  and the customer can download the receipt on **Track Order** straight away. Nothing is sent by itself: the
  *Payment confirmed* message tells them where to find it. If they can't find it, tap **Open receipt (PDF)** or
  **Download** under Payment and send the file to them on Threads. A cancelled or refunded order has no receipt.
- **Quotation (PDF, custom requests):** after **Set quotation**, the customer can download the quotation on Track
  Order. You can also **Open quotation (PDF)** under Quotation and send it yourself.
- **Progress:** New Order → … → Completed / Delivered / Cancelled.
- **Draft, approval & revisions:**
  - paste the **Draft link** (Google Drive, Canva…; in Drive share it as "Anyone with the link → Viewer") and tap
    **Send draft**. The customer gets an **Open your draft** button on **Track Order**. You can also upload the
    draft picture, video or PDF (up to 25 MB) under **Files → Drafts**; it shows there with a DRAFT mark. The customer taps **Approve draft** or **Request changes** (what they
    write appears under Revisions as "from Track Order", and you get a phone notification). Approving there marks
    the order Approved / Completed. They have 3 days; no answer = approved;
  - add each revision the customer asks for (2 minor revisions are included);
  - record the customer's approval.
  - Extra revisions are only shown, never charged automatically.
- **Delivery:** Google Drive and file links, the delivery date, and "save files by" (7 days later). Once you save
  it as Delivered, the links and the save-by date are on the customer's **Track Order** too, with a review form.
- **Files:** upload drafts and final files. They are private.
- **Message the customer (optional;** customers follow everything on Track Order**):** pick a template, **Copy message**, paste it in Threads and send it yourself. Then
  tap **I sent it** to keep a record. The system never sends messages by itself.
- **Edit details** fixes a name, phone or event detail. The change is written into the history.

### Other pages
- **Payments:** receipts waiting to be checked, payment issues, part-payments and the full payment history.
- **Custom Requests:** each request by stage. Set the quotation inside the order. When the customer approves it
  and you confirm the payment, it becomes an order by itself (nothing to type again).
- **Customers:** one profile per phone number, with their orders, total confirmed spending and your notes.
- **Calendar:** event days, delivery deadlines, draft deadlines, approvals waiting and overdue orders. Tap one to
  open the order.
- **Finance:**
  - money received (confirmed only), refunds and the estimated net;
  - expenses (you add them by hand), month by month;
  - how much customers saved with promotions.
- **Notifications & Activity:**
  - what needs attention now;
  - a log of every change to designs, prices, promotions, orders and payments.
- **Message Templates:** edit the wording of the copy-and-paste messages.
- **Reviews** (menu → Website): customers write a review on Track Order after delivery (stars, a few words, the name
  to show, and a tick that lets you show it). It waits under **Waiting for you** until you tap **Publish**; then it
  is on the home page ("From our customers", the 6 newest). **Hide** takes it off, **Edit** fixes a typo, **Add a
  review** puts in one a customer sent you on Threads. The menu badge counts reviews waiting.
- **Website Stats** (menu → Insights): visits per day, pages, which designs people open, and the steps to an
  order (opened the form → reached "Review & pay" → submitted → paid), for 7, 30 or 90 days. No cookies and nothing
  about the visitor is kept. Your own phone/computer is not counted once you've signed in to /admin on it.
  Counting started on 17 Dec 2026.
- **Overview → Started but not submitted:** customers who filled in the order form up to "Review & pay" in the
  last 3 days but didn't send it (not shown if the same phone number ordered afterwards). **Copy message**, send it
  on Threads, then **I sent it**; **Dismiss** takes it off the list.
- **⚡ Express (+RM5):** an add-on: first draft within 24 hours of your payment confirmation. Express orders have a
  ⚡ mark in Orders and in the phone notification, and confirming the payment sets the draft due to tomorrow with
  "⚡ Express" on the Draft checklist task.
- **Monthly backup:** on the 1st of each month a CSV backup is made and "Save this month’s backup to Google Drive"
  is added to My Checklist. Download it from Finance → Backups and keep it in your own Google Drive.

## Where everything is stored
Everything stays in the same Cloudflare resources the order system already uses. Nothing new was created.

| What | Where |
|---|---|
| Designs, categories, prices, promotions, payments, expenses, customer notes, activity log | D1 database `paperless-orders` |
| Uploaded design pictures and videos (public, on the website) | Workers KV (`FILES`), under `media/`, served at `/media/…` |
| Receipts, reference pictures, drafts and final files (private) | Workers KV (`FILES`), only through the signed-in admin |

- The first time the new version runs, it copies the current catalogue into the database once: 17 designs, 4
  categories, the price list and the Combo Special RM10 promotion (ON, as it is now). Nothing is deleted.
- The database update only adds new tables and columns. Existing orders are kept.
- Orders that were already Payment Confirmed are recorded as payments, so they count as money received.
- A check runs every hour. It switches off promotions that have ended and writes that in the activity log.
  Prices go back to normal at the exact end time anyway.

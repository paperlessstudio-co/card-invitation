# Online orders: setup and daily use

The website takes orders at **/order**. Customers track them at **/order/track**, and you manage everything at **/admin**.

## How it works

**Catalogue order:**
1. The customer fills in the form.
2. They see the exact amount and your DuitNow QR.
3. They pay and upload the receipt. Or they submit without a receipt: the order is saved as **Awaiting Payment**, and they pay and upload the receipt later on Track Order. The **Copy payment reminder** button in /admin helps you follow up.
4. You check that the money arrived, then tap **Confirm payment**.

**Custom request:**
1. The customer sends a free request.
2. You set a quotation in /admin and send it to them on Threads (there's a copy button). The quotation is valid for 3 days.
3. The customer approves it on Track Order, pays by QR and uploads the receipt.
4. You confirm the payment.

**What the website never does:**
- It never confirms a payment by itself. A receipt only means **Pending Verification**. You can also confirm an order with no receipt in the system (for example, one sent on Threads) after checking your account.
- It never shows receipts or customer details to anyone but you, signed in at /admin.
- It never sends messages to customers. You send updates on Threads with the **Copy … message** buttons.

## Where the data lives (all in your Cloudflare account)

| What | Cloudflare product | Name |
|---|---|---|
| Orders, history, sign-in sessions | D1 database | `paperless-orders` |
| Receipts and reference pictures (private) | Workers KV namespace | created automatically (named after the Worker and the `FILES` binding) |

Both are created automatically the first time the site deploys with the order system. KV is used for files because it is free without a card (1 GB storage, 1,000 uploads a day on the free plan; R2 needed a card that the bank refused). Nothing in them is public. Files are only served through the signed-in admin page.

Daily clean-up (3:23 am Malaysia time):
- removes unfinished orders older than 3 days;
- removes uploads that were never attached to an order (after 1 day).

Submitted orders are kept.

## One-time setup (before the order system goes live)

1. **Add the secrets.** Open **Workers & Pages → card-invitation → Settings → Variables and Secrets**. Add each of these with the type **Secret**. Plain-text variables are wiped by every deploy.

   | Name | Value |
   |---|---|
   | `ADMIN_PASSWORD` | A long password only you know (at least 12 characters). This is your /admin login. |
   | `ADMIN_EMAIL` | The email address that should get "new order" alerts. |
   | `RESEND_API_KEY` | Optional. A key from resend.com, for the email alerts (see below). |

2. **Email alerts (optional).**
   1. Sign up free at resend.com with the **same email** as `ADMIN_EMAIL`. Without your own domain, Resend can only send to the address you signed up with.
   2. Create an API key and paste it as the `RESEND_API_KEY` secret.
   3. Each order's History in /admin shows whether the alert was sent. Without a key there are simply no emails; orders still arrive in /admin.
3. **Publish.** Once step 1 is done, the order-system branch is merged into the live branch. Workers Builds deploys it in about 2 minutes, and the database and file storage are created then.

   If the build log says it couldn't create them, create the D1 database yourself (**D1 → Create database**, named `paperless-orders`) and a KV namespace (**Workers KV → Create**), then put their IDs in `wrangler.jsonc` (`database_id`, and `id` on the KV binding).
4. **Test once.**
   1. Place a small real order yourself.
   2. Sign in at /admin.
   3. Confirm the payment.
   4. Check Track Order with your order number and phone number.
   5. Then set it to **Cancelled**.

Until the database and storage exist, every /api request answers "Online ordering isn't switched on yet". The rest of the site works as before.

## Daily use (/admin)

The full guide to the Studio Manager (catalogue, prices, promotions, payments, revisions, delivery, customers, calendar, finance) is in **docs/STUDIO-MANAGER.md**. The basics:

- **New orders** have a **New** mark. Opening an order clears the mark.
- **Payment to verify:**
  1. Open the receipt (tap the picture, or **Download**).
  2. Check that the exact amount arrived in your account.
  3. Tap **Confirm payment**. If something is wrong, tap **Payment issue** and write what's wrong. The customer can then upload a new receipt on Track Order.
- **Progress:** pick the new status and tap **Update progress**. Every change is saved in History. The customer sees a simpler name for it on Track Order.
- **Custom requests:**
  1. Enter the amount and what's included, then tap **Set quotation**.
  2. Tap **Copy quotation message** and send it on Threads.
  3. If the customer approves on Threads instead of on the website, tap **Customer approved on Threads**.
- **Private notes** are never shown to customers.
- **Export CSV** downloads every order, to keep your own records.
- **Menu → Sign out everywhere** if you think someone else knows your password, then change `ADMIN_PASSWORD`.

## Changing things

- **Prices, promotions, designs and categories:** change them in /admin (Prices, Promotions & Discounts, Catalogue Management). They are stored in the D1 database. The website, the order form and the server all read them from there, so a change shows everywhere within seconds. The files `src/data/designs.json` and `src/config/site.ts` were only the starting data.
- **Custom starting prices:** /admin → Prices → Custom design.
- **Payment QR:** replace `public/payment/duitnow-qr.jpg` with the new image, using the same file name.
- **Password:** change the `ADMIN_PASSWORD` secret. Existing sign-ins stay valid until you use **Sign out everywhere**.

## Later, when you connect your own domain

Put /admin behind Cloudflare Access (free for up to 50 users): **Zero Trust → Access → Applications**, with a path rule for `/admin` and `/api/admin/*` and your email as the only allowed user. This adds a second lock in front of the password.

## For developers

- Server code: `cloudflare/worker.ts`, plus `orders.ts`, `admin.ts` and `lib.ts`. Code shared with the pages is in `src/order/shared.ts`, including validation, prices and statuses.
- Local run: `npm run build`, then `npx wrangler dev --var ADMIN_PASSWORD:anything` (uses a local database and local storage).
- Tests: `npm run test:studio` checks the Studio Manager (catalogue, uploads, publishing, promotions, expiry, security, phone layout). `npm run test:orders` starts the Worker locally with an empty database. It goes through a catalogue order, a custom request, Track Order and the admin, in a real browser.

# Hosting guide: paperless.co catalogue on Cloudflare (Workers)

Written for the owner. Everything here can be done on an iPhone in Safari.
Tip: if a Cloudflare menu looks cut off on the phone, tap **aA** in the address bar → **Request Desktop Website**.

## Where things are

| What | Where |
|---|---|
| Website host | **Cloudflare Workers** (free plan, business use allowed, website files served with no traffic limit) |
| Worker name | `card-invitation` (must match `"name"` in `wrangler.jsonc`) |
| Website code | GitHub repo `paperlessstudio-co/card-invitation`, branch **`claude/stoic-knuth-26awbu`** |
| Free web address | **https://card-invitation.paperlessstudioco.workers.dev** (Worker → **Domains** tab) |
| Your own domain | `paperlessstudio.co` (not bought yet; see section 3) |
| Old copy (backup) | `https://paperlessstudio-co.github.io/card-invitation/catalogue/`, which still works and is unchanged |
| Arien & Amir e-card | stays on GitHub Pages: `https://paperlessstudio-co.github.io/card-invitation/` |

Cloudflare watches the branch above. Every time a change is pushed to it, Cloudflare rebuilds the site and
publishes it automatically in about 2 minutes. You never upload files by hand.

## 1. First-time setup (one time only)

The Worker `card-invitation` is already created and connected to GitHub. Its build settings must say:

Open the Worker → **Settings** → **Build**:

| Setting | Value |
|---|---|
| Branch control → Production branch | `claude/stoic-knuth-26awbu` |
| Branch control → Non-production branch builds | **off** (so your client-work branches are not built) |
| Build configuration → Build command | `npm run build` |
| Build configuration → Deploy command | `npx wrangler deploy` |
| Build configuration → Root directory | `/` |

The site's public address (for link previews and Google) is in the file **`.env.production`**, not in Cloudflare.
When the domain is connected, Claude changes that one line to `https://paperlessstudio.co`.

**Video helper:** `cloudflare/worker.js` runs only for the preview videos, so iPhones can play them (it answers
Safari's "send me part of the video" requests). It uses the free Workers allowance of 100,000 requests a day;
only video plays count.

To rebuild by hand: **Deployments** → newest → **⋯** → **Retry build**, or ask Claude to push a change.

> **Online orders** need R2 turned on and the admin secrets added before they go live. See [ORDERS.md](ORDERS.md).

## 2. Publishing future changes

* Ask Claude for the change as usual. Claude makes it, tests it, and (after asking you) pushes it to the branch
  `claude/stoic-knuth-26awbu`. Cloudflare publishes it about 2 minutes later.
* To check: Cloudflare → **Workers & Pages** → `card-invitation` → **Deployments**. The newest one should say **Success**.
* Prices, Threads link, terms and steps all live in one file: `src/config/site.ts`.

## 3. Connecting your own domain (paperlessstudio.co)

**Buying it (needs your permission and payment, so you do this step):**
The easiest place is Cloudflare itself: **Domain Registration** → **Register Domains** → search `paperlessstudio.co`
→ buy. Cloudflare charges the wholesale price with no markup, and the DNS is then set up automatically.
(Buying at another shop also works, but you would then have to change the domain's "nameservers" to Cloudflare.)

**Adding it to the website:**
1. Cloudflare → **Workers & Pages** → `card-invitation` → **Settings** → **Domains & Routes** → **Add** → **Custom domain**.
2. Type `paperlessstudio.co` → **Add domain**. Because the domain is in the same Cloudflare account, Cloudflare
   creates the DNS record and the certificate for you.
3. Repeat for `www.paperlessstudio.co`, so both addresses work.

**DNS records:** Cloudflare creates them itself for a Worker custom domain (they show in your domain's **DNS** page
as type "Worker"). Nothing to type by hand. Don't add your own A/CNAME records for these two names.

**HTTPS / SSL:** automatic and free. The padlock can take from a few minutes up to 24 hours to appear the first time.

**Optional, send www to the main address:** Cloudflare → your domain → **Rules** → **Redirect Rules** → **Create rule**
→ template **"Redirect from WWW to root"** → Deploy.

**After the domain shows "Active":**
1. Ask Claude to change `.env.production` to `https://paperlessstudio.co` (this republishes the site, so link
   previews use the new address).
2. Update the link in your Threads, Instagram and TikTok bios.

**Checking it works:** open `https://paperlessstudio.co` and `https://www.paperlessstudio.co` in Safari. Both should
show the site with a padlock, and in **Domains & Routes** both domains should be listed.

## 4. Troubleshooting

| Problem | What to do |
|---|---|
| Deployment says **Failed** | Open it → **View details** → copy the log → send it to Claude. The previous version stays online meanwhile. |
| Change not showing | Wait 2–3 minutes, then reload, or open the page in a Private tab. |
| Threads/Instagram preview shows the old picture | Those apps keep previews for a while; it updates by itself. |
| Domain shows an error after buying | DNS can take a few hours. Check **Custom domains** says Active. |
| "Site not available" / anything strange | Use the backup link (GitHub Pages) in your bio while Claude checks. |

## 5. Going back (rollback)

* **Undo a bad update:** Cloudflare → `card-invitation` → **Deployments** → pick an older version that worked → **⋯** →
  **Rollback**. This is instant.
* **Go back to GitHub Pages completely:** nothing to switch off. The old address
  `https://paperlessstudio-co.github.io/card-invitation/catalogue/` has kept working the whole time. Put that link
  back in your bios. (It does not get new updates unless you ask Claude to update it too.)

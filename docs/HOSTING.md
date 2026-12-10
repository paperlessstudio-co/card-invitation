# Hosting guide: paperless.co catalogue on Cloudflare Pages

Written for the owner. Everything here can be done on an iPhone in Safari.
Tip: if a Cloudflare menu looks cut off on the phone, tap **aA** in the address bar → **Request Desktop Website**.

## Where things are

| What | Where |
|---|---|
| Website host | **Cloudflare Pages** (free plan, business use allowed, no traffic limit for this site) |
| Website code | GitHub repo `paperlessstudio-co/card-invitation`, branch **`claude/stoic-knuth-26awbu`** |
| Free web address | `https://<project-name>.pages.dev` (shown in Cloudflare after the first deploy) |
| Your own domain | `paperlessstudio.co` (not bought yet; see section 3) |
| Old copy (backup) | `https://paperlessstudio-co.github.io/card-invitation/catalogue/`, which still works and is unchanged |
| Arien & Amir e-card | stays on GitHub Pages: `https://paperlessstudio-co.github.io/card-invitation/` |

Cloudflare watches the branch above. Every time a change is pushed to it, Cloudflare rebuilds the site and
publishes it automatically in about 2 minutes. You never upload files by hand.

## 1. First-time setup (one time only, about 10 minutes)

1. Go to **dash.cloudflare.com** → **Sign up** (free). Confirm your email.
2. In the left menu open **Workers & Pages** → **Create application**.
   Cloudflare may show "Workers" first; tap the **Pages** tab, or the link **"Looking to deploy Pages? Get started"**.
3. Choose **Import an existing Git repository** → **Connect GitHub**. When GitHub asks, allow access to
   **Only select repositories** → `card-invitation` → **Install & Authorize**.
4. Pick `paperlessstudio-co/card-invitation` → **Begin setup**, and fill in:

   | Field | Value |
   |---|---|
   | Project name | `paperlessstudio` (this becomes `paperlessstudio.pages.dev`; if it's taken, pick another and tell Claude) |
   | Production branch | `claude/stoic-knuth-26awbu` |
   | Framework preset | `None` |
   | Build command | `npm run build` |
   | Build output directory | `dist` |
   | Environment variables → Add | Name `VITE_SITE_URL`, value `https://paperlessstudio.pages.dev` (your project's address) |

5. Tap **Save and Deploy**. Wait for "Success" (2–3 minutes), then open the `.pages.dev` link.
6. Stop Cloudflare from building your other (client work) branches:
   project → **Settings** → **Builds** → **Branch control** → Preview branches: **None** → Save.

## 2. Publishing future changes

* Ask Claude for the change as usual. Claude makes it, tests it, and (after asking you) pushes it to the branch
  `claude/stoic-knuth-26awbu`. Cloudflare publishes it about 2 minutes later.
* To check: Cloudflare → **Workers & Pages** → your project → **Deployments**. The newest one should say **Success**.
* Prices, Threads link, terms and steps all live in one file: `src/config/site.ts`.

## 3. Connecting your own domain (paperlessstudio.co)

**Buying it (needs your permission and payment, so you do this step):**
The easiest place is Cloudflare itself: **Domain Registration** → **Register Domains** → search `paperlessstudio.co`
→ buy. Cloudflare charges the wholesale price with no markup, and the DNS is then set up automatically.
(Buying at another shop also works, but you would then have to change the domain's "nameservers" to Cloudflare.)

**Adding it to the website:**
1. Cloudflare → **Workers & Pages** → your project → **Custom domains** → **Set up a custom domain**.
2. Type `paperlessstudio.co` → **Continue** → **Activate domain**. If the domain is in the same Cloudflare account,
   Cloudflare adds the DNS record for you.
3. Repeat for `www.paperlessstudio.co`, so both addresses work.

**DNS records this creates** (for reference; Cloudflare does it for you):

| Type | Name | Target | Proxy |
|---|---|---|---|
| CNAME | `paperlessstudio.co` (shown as `@`) | `paperlessstudio.pages.dev` | Proxied (orange cloud) |
| CNAME | `www` | `paperlessstudio.pages.dev` | Proxied (orange cloud) |

**HTTPS / SSL:** automatic and free. The padlock can take from a few minutes up to 24 hours to appear the first time.

**Optional, send www to the main address:** Cloudflare → your domain → **Rules** → **Redirect Rules** → **Create rule**
→ template **"Redirect from WWW to root"** → Deploy.

**After the domain shows "Active":**
1. Project → **Settings** → **Variables and Secrets**: change `VITE_SITE_URL` to `https://paperlessstudio.co`.
2. **Deployments** → newest deployment → **⋯** → **Retry deployment** (so link previews use the new address).
3. Update the link in your Threads, Instagram and TikTok bios.

**Checking it works:** open `https://paperlessstudio.co` and `https://www.paperlessstudio.co` in Safari. Both should
show the site with a padlock, and in Cloudflare the custom domains should say **Active**.

## 4. Troubleshooting

| Problem | What to do |
|---|---|
| Deployment says **Failed** | Open it → **View details** → copy the log → send it to Claude. The previous version stays online meanwhile. |
| Change not showing | Wait 2–3 minutes, then reload, or open the page in a Private tab. |
| Threads/Instagram preview shows the old picture | Those apps keep previews for a while; it updates by itself. |
| Domain shows an error after buying | DNS can take a few hours. Check **Custom domains** says Active. |
| "Site not available" / anything strange | Use the backup link (GitHub Pages) in your bio while Claude checks. |

## 5. Going back (rollback)

* **Undo a bad update:** Cloudflare → project → **Deployments** → pick an older one that worked → **⋯** →
  **Rollback to this deployment**. This is instant.
* **Go back to GitHub Pages completely:** nothing to switch off. The old address
  `https://paperlessstudio-co.github.io/card-invitation/catalogue/` has kept working the whole time. Put that link
  back in your bios. (It does not get new updates unless you ask Claude to update it too.)

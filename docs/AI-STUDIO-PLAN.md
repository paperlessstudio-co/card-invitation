# AI Studio: plan, costs and decisions (2026-12-19)

**Owner's decisions (2026-12-19):** no paid services; no AI: the order's details go straight into the design's
template (rules), the studio checks them; renderer on GitHub Actions in a separate private repository; W04 first,
then W05, W06, E06, E03; Google Drive automatic upload later.

The owner asked for automatic draft generation for **standard catalogue orders**, an editing studio, final rendering
without watermark and Google Drive delivery. Custom orders stay manual. This file explains what is built, what is
proposed, what it costs, and what needs the owner's decision before the bigger changes start.

## 1. Built and tested now (Stage 1, no new services, no cost)

| Part | What changed |
|---|---|
| 1 Watermark | Website watermark is now **PREVIEW • paperlessstudio.co** (same pill, size, opacity, position). It is drawn over the picture when the page shows it, so every design uploaded in the admin gets it with no extra step. The files themselves are never changed, and the watermark is never in the admin, in order files or in final files. |
| 2 Dashboard | Menu in 8 sections: Dashboard Overview · Orders · Production (AI Studio, Custom Orders, Delivery Management) · Payments · Design Management · Settings. Phone bar: Home, Orders, Payments, Studio, More. New badges for Studio and Delivery. Every existing page and old link still works. |
| 3 Payments | **Approve payment** / **Reject payment** (reject asks for the reason and sets Payment Issue, so the customer can upload a new receipt). A receipt alone is still never approval. Event dates show the day of the week. |
| 4B Custom orders | **Custom Orders** page: *In production* (by stage) and *Requests & quotations*. **+ Record custom order** for customers who ordered by direct message: only name and phone needed, the rest later. Every custom order carries a CUSTOM label. AI generation never applies to them. |
| 10 Tracking | Two separate 12-step tracks (standard / custom) on every order (**Workflow** card) with the time each step was reached. The stage moves by itself from real events (payment approved, draft file uploaded, draft sent, revision, approval, final files, Drive link, delivered) and can be set by hand; a hand-set stage holds until the next real change. Customers still see the simpler Track Order status. |
| 11 AI Studio | Production board for standard orders by stage (waiting for draft, drafts to review, revisions, with the customer, finals waiting, ready to deliver). It says plainly that automatic generation is not connected yet. |
| 9 Delivery | **Delivery Management**: approved orders → final files → paste Drive link → Mark delivered, for standard and custom orders. Same rules as before (7-day save-by date, "Delete files from Google Drive" on My Checklist). |

Tests: `npm run test:orders` (181 checks, incl. every stage of both tracks, hand-set stages, recording a custom order,
the new pages), `npm run test:studio`, `npm run test:e2e`, `npm run check`.

## 1b. Built and tested: drafts and finals from the W04 template (Stage 2, no AI, no cost)

* **Card production** card on every standard order whose design has a template (now W04): the card text is filled
  from the order form by rules (`src/order/cardfill.ts`: bin/binti, short names, monogram, Malay day/month, time in
  Malay, venue lines, contact numbers found in the wording), with **flags** for anything missing or doubtful (never
  guessed). Live preview of the real template (card + video) while typing. Every save is a new **revision**; nothing
  is overwritten. Music: upload the customer's song (MP3/M4A/WAV) or the design's own music is used.
* **Generate draft** (paid orders only, nothing missing) → render job (one at a time per order) → the renderer makes
  `DRAFT_<ref>_Card Invitation.png` / `DRAFT_<ref>_Video.mp4` with the small `DRAFT • paperlessstudio.co` mark →
  **only you** see them (Files → Generated drafts) → **Approve & send draft** shows them on Track Order and records the
  draft as sent (you still send the Threads message yourself).
* After the customer approves: **Generate final** (same revision the customer approved, no watermark) →
  `<ref>_Card Invitation_FINAL.png` / `<ref>_Video_FINAL.mp4` → **Approve final** → the order's final files.
* Renderer: `production/render.mjs` (Chrome + ffmpeg). Tested here: the full 41.9 s W04 video renders in about
  2 minutes, 10 MB, 1080×1920 with music. Draft and final cards are identical except the DRAFT mark.
* Tests: `npm run test:cardfill`, and the "Production from templates" section of `npm run test:orders` (fill, flags,
  revisions, duplicate protection, signed links, the real renderer, Approve & send, customer approval, final).

## Connect the renderer (one-time, free)

Until this is done, generated drafts wait in the queue (the order page says so), and a job can be run by hand with
`node production/render.mjs "<job link>"` (Card production → Run it on a computer → Copy job link).

1. **Private repository:** create `studio-renderer` (private) under the same GitHub account/organisation.
2. Add the file `.github/workflows/render.yml` with the content of `production/github-workflow.yml`.
3. **Token:** GitHub → Settings → Developer settings → Fine-grained tokens → Generate new token. Repository access:
   only `studio-renderer`. Permissions: **Contents: Read and write** (needed to start a workflow by
   repository_dispatch). Expiry: up to one year (put a reminder to renew it).
4. Studio Manager → **AI Studio** → "Connect it" → repository `owner/studio-renderer` + the token → **Connect** (it
   checks the token before saving; the token is stored in the database, never in the code).
5. Test with one order: Generate draft → about 3–5 minutes on GitHub → "Ready to review".

## 2. Why "AI" here must not mean an image generator

An AI image/video generator would redraw the design and change it: flowers, fonts and layout would drift, and text
would often be misspelled. The owner's rule is the opposite ("must not randomly change the original catalogue
design"). The safe way, already proven on real orders (PS-SRTW7Q, PS-X76WAQ), is:

1. **A production template per catalogue design**: the original artwork with the sample text removed ("plates"),
   plus a layout (`static.html`) and a video timeline (`video.html`) that put text in exactly the design's fonts,
   sizes, colours and animation. W04 already has one (branch `claude/ecstatic-hypatia-ofqc3j`, `templates/W04/`).
2. **AI reads the order and fills the template** (Claude API): names, parents, date and day (in Malay), time, venue,
   wording; it checks things like *bin/binti*, the weekday of the date, phone formats, and **flags anything missing or
   unclear instead of guessing**. The result is a small JSON of the card's text, shown to the owner before rendering.
3. **A renderer** turns template + text into the PNG and MP4 (headless Chrome + ffmpeg), only for the products in the
   package (Static → card, Video → video, Combo → both).

## 3. Proposed architecture (Stages 2–5)

```
Approve payment ─► job queued (D1 table gen_jobs, one per order+revision: double clicks can't start two)
                   │
                   ▼
   Cloudflare Worker ── repository_dispatch ──► GitHub Actions runner (Playwright + ffmpeg)
                   ▲                               │ 1. fetch job (signed, 15-min link): template code + card JSON
                   │                               │ 2. render clean original + DRAFT copy (watermark
                   └──── upload results (signed) ◄─┘    "DRAFT • paperlessstudio.co", small, semi-transparent)
   KV: orders/<ref>/gen/<rev>/clean.png|mp4 (kept), DRAFT_<ref>_Card Invitation.png, DRAFT_<ref>_Video.mp4
```

* **Stage 2 — generation:** `gen_jobs` (queued / generating / done / failed + error + retry), AI field filling with
  flags, renderer workflow, results in the order's Files and the AI Studio lanes *Generating* and *Failed*.
  Starts with the designs that already have templates (W04 first), others show "no template yet → make by hand".
* **Stage 3 — Editing Studio:** the order's card JSON edited in the admin with a live preview of the same
  template (text, names, fonts, sizes, position nudges, colours, background/decoration swaps from the design's
  plates, music upload, scene timings). Every save is a new revision (never overwritten); re-render only what changed
  (card or video). The catalogue design stays visible as reference.
* **Stage 4 — Final:** "Approve final" re-renders the approved revision without any watermark at full quality:
  `<ref>_Card Invitation_FINAL.png`, `<ref>_Video_FINAL.mp4`; preview before download/delivery.
* **Stage 5 — Google Drive:** connect the owner's Google account once (OAuth, refresh token stored as a Cloudflare
  secret), create a folder named after the Order ID, upload the FINAL files only, share as "anyone with the link →
  viewer", save the link on the order. The manual paste stays as a fallback. Never automatic sending to customers.
* **Templates for the other 16 designs** (and every future upload): one Claude Code session per design builds its
  plates, layout and timeline and checks the render against the original side by side. New designs uploaded in the
  admin show "template needed" until that is done.

## 4. Costs

| Item | Cost | Notes |
|---|---|---|
| Rendering on GitHub Actions | **Free** while the repository is public; on a private repository the free plan includes 2,000 minutes/month (≈ 3–5 min per combo render → roughly 400+ renders/month) | Check github.com/pricing for current limits. |
| Claude API (reading the order, flags) | about **US$0.04 per order** with Claude Opus 5.5 (US$4 / US$20 per million input/output tokens; ~3k in, ~1.5k out). Cheaper models: Sonnet 5.5 ~US$0.02, Haiku 5.5 ~US$0.001 | Needs an Anthropic Console account with billing (a card). Without it, a rule-based filler (free) can do the plain fields and flag the rest. |
| Google Drive API | **Free** | Needs a Google Cloud project + OAuth consent (free, ~15 minutes, no card). Files use the owner's own Drive space. |
| Cloudflare | **Free plan stays enough** | KV value limit 25 MB per file: videos are encoded to fit (1080×1920, ~45–60 s fits). |
| Templates | No money; one session per design | 17 designs now; each new design needs one before AI generation. |

Paid alternative to GitHub Actions: Cloudflare Containers / Browser Rendering on the Workers Paid plan (from US$5/month,
needs a card; the owner's card was refused for R2 before), so it is not proposed.

## 5. Privacy warning (action needed regardless of the AI plan)

The repository `paperlessstudio-co/card-invitation` is **public**. Several per-order branches contain customers'
details and finished cards (for example `claude/ecstatic-hypatia-ofqc3j` → `orders/PS-SRTW7Q/order.json` with names
and phone numbers; `claude/relaxed-planck-q9cmmi` → PS-X76WAQ). Anyone can read them. Options:

1. Make the repository **private** (Settings → General → Danger Zone → Change visibility). Cloudflare Workers Builds
   keeps working. The GitHub Pages backup copy stops (free GitHub Pages needs a public repository); Actions then has
   2,000 free minutes a month.
2. Or keep it public and delete the per-order branches after saving the files elsewhere.

Either way, the Stage 2 renderer will **never** commit order data or print it in workflow logs; it fetches it with a
short-lived signed link and sends results straight back to Cloudflare.

## 6. Decisions needed before Stage 2

1. Rendering on GitHub Actions (free) — and private or public repository?
2. Claude API account with billing for the order-reading step, or rule-based only for now?
3. Which designs first (proposal: W04 → W06 → E06 → E03, the best sellers next)?
4. Google Drive automatic upload now, or after generation works?
5. Draft watermark wording: the earlier order drafts used "PREVIEW • paperlessstudio.co"; new drafts will use
   **"DRAFT • paperlessstudio.co"** as asked.

Nothing in Stages 2–5 is switched on until the owner says yes.

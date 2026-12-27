# PS-NRY3VB · E04 Engagement Satin Bow Romance · Soft Pink, Sage & Champagne

Digital Invitation Bundle + Express. Tunang, Sabtu 20 Mac 2027. Needed by 1 Jan 2027.

| Draft (watermark "PREVIEW • paperlessstudio.co") | |
|---|---|
| Digital E-Card, front and back (A4, 2480×3508, 300 dpi) | `draft/DRAFT_PS-NRY3VB_Card Invitation_A4_Front.png`, `..._A4_Back.png` |
| Animated Video Invitation (1080×1920, 30 fps, 56 s) | `draft/DRAFT_PS-NRY3VB_Video.mp4` |

Video: opening names → envelope opens → front page → invitation wording → March 2027 calendar → time, venue, contacts →
Terima Kasih → back into the envelope.

## To confirm
1. **Music (done, 2026-12-27):** *Young and Beautiful* (Lana Del Rey), from the TikTok video the owner sent: its first 56 s,
   straight through with no loop, faded out over the last 3 s.
2. **Parents:** the two names in brackets after the groom's name are taken as the groom's parents, so they are the hosts
   ("majlis pertunangan putera kami Putera Nuries dengan pasangannya Nurin Syukriah"). No bride's parents were given.
3. **Short names:** "Nurin & Putera" (owner, rev 1); full names on the wording page and the back.
4. Wording was left empty, so it is the studio's usual wording plus the design's own lines.
5. Time in 24-hour style, 11:00 – 16:00 (owner, rev 1; given as "1100 AM - 16:00 PM"). 20 March 2027 is a Saturday.

## Revisions
- **Rev 1 (owner, 2026-12-27):** Nurin & Nuries → **Nurin & Putera**; 24-hour time; the card is now **A4**, front and back
  (it was 9:16).

## Source
`source/invite.html` (video), `source/a4.html` (card), `source/render.mjs`:

    node source/render.mjs card final front "final/PS-NRY3VB_Card Invitation_A4_Front_FINAL.png"
    node source/render.mjs card final back  "final/PS-NRY3VB_Card Invitation_A4_Back_FINAL.png"
    python3 source/prep/a4_finish.py final/*.png
    node source/render.mjs final "final/PS-NRY3VB_Video_FINAL.mp4"

`source/prep/`: how the plates were made from the website's E04 pictures (sample text removed, mocha satin and leaves
turned sage).

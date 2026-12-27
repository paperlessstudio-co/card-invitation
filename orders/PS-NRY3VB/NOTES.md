# PS-NRY3VB · E04 Engagement Satin Bow Romance · Soft Pink, Sage & Champagne

Digital Invitation Bundle + Express. Tunang, Sabtu 20 Mac 2027. Needed by 1 Jan 2027.

| Draft (watermark "PREVIEW • paperlessstudio.co") | |
|---|---|
| Digital E-Card, front and back (2160×3840) | `draft/DRAFT_PS-NRY3VB_Card Invitation_Front.png`, `..._Back.png` |
| Animated Video Invitation (1080×1920, 30 fps, 56 s) | `draft/DRAFT_PS-NRY3VB_Video.mp4` |

Video: opening names → envelope opens → front page → invitation wording → March 2027 calendar → time, venue, contacts →
Terima Kasih → back into the envelope.

## To confirm
1. **Music:** the draft has the E04 sample music, looped to 56 s (join at 0:30). The customer asked for *Young and Beautiful*
   (Lana Del Rey); the audio file is still needed. Put it at `source/work/music.m4a` (56 s) and render again.
2. **Parents:** the two names in brackets after the groom's name are taken as the groom's parents, so they are the hosts
   ("majlis pertunangan putera kami Putera Nuries dengan pasangannya Nurin Syukriah"). No bride's parents were given.
3. **Short names** "Nurin & Nuries" on the front, bride first; full names on the wording page and the back.
4. Wording was left empty, so it is the studio's usual wording plus the design's own lines.
5. "1100 AM - 16:00 PM" is written 11.00 pagi – 4.00 petang. 20 March 2027 is a Saturday.

## Source
`source/invite.html` (card and video), `source/render.mjs`:

    node source/render.mjs card final front "final/PS-NRY3VB_Card Invitation_Front_FINAL.png"
    node source/render.mjs card final back  "final/PS-NRY3VB_Card Invitation_Back_FINAL.png"
    node source/render.mjs final "final/PS-NRY3VB_Video_FINAL.mp4"

`source/prep/`: how the plates were made from the website's E04 pictures (sample text removed, mocha satin and leaves
turned sage) and how the music was looped.

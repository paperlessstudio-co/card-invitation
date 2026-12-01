# Card invitation project: notes for Claude

The owner makes Malay wedding/engagement invitations (video + images + e-card website).
They speak Malay/Manglish; reply in the same casual Malay. They work from a phone,
so give step-by-step instructions for the browser (the GitHub mobile app has no Settings).

## Current client: Arien & Amir, Majlis Pertunangan

| Item | Value |
|---|---|
| Event | Majlis Pertunangan Arien & Amir |
| Date | Sabtu, 5 Disember 2026 (changed from 20/9/2026, which is on the original card art) |
| Time | 10.00 pagi – 3.00 petang |
| Location | Kampung Sungai Lanchang, Bagan Datuk, Perak |
| RSVP deadline | 3 Disember 2026 |
| Contact | Wahida, 018-909 4773 (WhatsApp 60189094773) |
| Card quote | "Dari hati, menuju bahagia" |
| Live website | https://paperlessstudio-co.github.io/card-invitation/ |
| Repo | paperlessstudio-co/card-invitation (public; moved from wahida752004-bot/card-invitation) |
| GitHub Pages source | branch `claude/trusting-maxwell-etfksw`, folder `/ (root)` |

The look is fixed: brown satin, cream torn paper, dusty-rose roses and bows, wax seal with a bow.
Fonts are Great Vibes (script), Cinzel (small caps labels), Cormorant Garamond (text) and Parisienne (quotes).
Colours: ink `#5e2c22` / (112,54,44), rose `#c98580` / (203,133,128), satin `#3e211b`.

## Layout

```
index.html                    live e-card website (built file; GitHub Pages serves it)
.nojekyll
deliverables/
  Arien_Amir_Invitation.mp4   44.8 s, 1080x1920, 30 fps, with the client's TikTok sound
  images/1_Kad_Utama.png ... 5_Terima_Kasih.png   1080x1920 stills
source/video/
  render.py      whole video: python3 render.py video OUT.mp4   |   python3 render.py stills 12.0,30.5
  inpaint.py     python3 inpaint.py assets  -> blank.png (card with text removed), textmask.png, boxes.json
  make_date.py   python3 make_date.py "5 / 12 / 2026"  -> assets/card.png (new date on original art)
  assets/        card_orig.png (client's original), card.png, blank.png, textmask.png, boxes.json, sound.mp3
  fonts/         TTFs used by render.py
source/website/
  template.html  website source with {{CARD}} {{SILK}} {{BLANK}} {{SEAL}} {{MUSIC}} placeholders
  build.py       python3 source/website/build.py  -> writes repo-root index.html
  assets/        card.jpg, silk.jpg, blank.jpg, seal.png, music.mp3
```

Python deps: numpy, opencv-python-headless, pillow, qrcode[pil]; plus ffmpeg on PATH.
Fonts came from jsDelivr `@fontsource/*` (GitHub raw is blocked in the sandbox); they are already in `fonts/`.

### How the video works
`card_face(t)` composites `blank.png` with each text element of `card.png` revealed by masks
(`REVEAL` list: wipe / centre / up / pop). Scenes in `frame(t)`:
0–2.5 silk intro text → 2.5–8 envelope, seal pops, flap opens, card rises to full screen →
8–17.6 card text reveal + light sweep → Simpan Tarikh calendar → Butiran Majlis → RSVP (QR to WhatsApp) →
Terima Kasih → card back into envelope, "Jumpa di sana". Thanks/closing use `u = t - SHIFT`.
Page items are built in `build_save_date`, `build_details`, `build_rsvp`, `build_thanks`.
Dates/strings to change for a new date: intro `I_ITEMS`, `END_ITEMS`, calendar in `build_save_date`,
`build_details`, `build_rsvp`, `build_thanks`, `WA_TEXT`, and the card itself via `make_date.py` + `inpaint.py`.
Full render takes about 1.5 min on 4 cores.

### How the website works
Cover "BUKA JEMPUTAN" (plays music, falling petals) → card, invitation text + doa, countdown to
2026-12-05 10:00 +08:00, Butiran Majlis. Bottom nav opens `<dialog>` sheets: Lokasi (Google Maps, Waze),
Kalendar (countdown, Google Calendar link), Hubungi (Call / WhatsApp), Kehadiran (RSVP), Ucapan.
**Right now Kehadiran and Ucapan open WhatsApp with a prefilled message to Wahida.** Nothing is stored.

## Pending task: send RSVP and Ucapan to Google Form / Sheet instead of WhatsApp

The owner asked for this. They will create a Google Form (fields in this order:
Nama, No. telefon, Kehadiran [Hadir / Tidak hadir], Jumlah, Ucapan; nothing Required, no email collection),
link it to a Google Sheet, and share the Sheet "Anyone with the link: Viewer" for their customer.
When they send the form link:
1. Get the `entry.NNNN` ids (fetch the public form and read `FB_PUBLIC_LOAD_DATA_`, or ask for a pre-filled link).
2. In `source/website/template.html`, make the Kehadiran and Ucapan HANTAR buttons `<button>`s that
   `fetch("https://docs.google.com/forms/d/e/<FORM_ID>/formResponse", {method:"POST", mode:"no-cors", body: URLSearchParams})`,
   then show "Terima kasih! Kehadiran anda telah direkodkan." No WhatsApp. Keep validation (nama + kehadiran).
   Ucapan can post to the same form with Kehadiran left empty.
3. Rebuild with `build.py`, submit one test answer yourself, and tell the owner to delete that test row in the Sheet.
4. Optional, offered to the owner: show an ucapan wall on the site from the Sheet published as CSV (File → Share → Publish to web).
`no-cors` means the page cannot confirm the submit; say so.

## Deploying changes
GitHub Pages serves branch `claude/trusting-maxwell-etfksw`. A new Claude session usually gets a different
working branch. Ask the owner before pushing to the Pages branch or `main`, or ask them to switch the
Pages source branch (Settings → Pages). Changes go live about 1 minute after push; check with
`curl -s -o /dev/null -w "%{http_code}" https://paperlessstudio-co.github.io/card-invitation/`.

## Reference material (not stored here)
- Style reference video: https://vt.tiktok.com/ZSs9FWhSa/ (envelope opens, card slides out, details page, back into envelope)
- Sound: https://vt.tiktok.com/ZSs9Fdg6h/ (saved as source/video/assets/sound.mp3, 150 s)
- E-card website reference: https://go.e-card.my/sharina-aliff/ (cover + 5 popup menu: Lokasi, Kalendar, Hubungi, Kehadiran, Ucapan)

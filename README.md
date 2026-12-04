# Amarra Sofea's 3rd Birthday — Invitation

Two deliverables built from the reference illustration (`assets/reference.png`):

| File | What |
|---|---|
| `output/invitation_card_1080x1920.png` | Static 9:16 invitation card |
| `output/invitation_card_2160x3840.png` | Same card, 2x upscale for sharing/printing |
| `output/invitation_video.mp4` | 46 s animated 9:16 invitation, 1080x1920, 60 fps, with the full song |

## How it is made

The reference is not redrawn. `src/layers.py` lifts every element (ribbon frame,
bows, lettering, crown, sparkles, hearts, girl, cake, candle flames, bear,
date lines) off the cream paper into separate transparent layers. The ribbon
frame is lengthened only along its vertical sides so the card fills 9:16; the
extra room at the bottom holds the new **Dress Code** and **Venue** lines, set
in Cormorant Garamond to match the date typography.

`src/render_video.py` animates those layers. The ribbon frame stays on screen
the whole time and the content inside changes scene by scene with soft,
staggered fades and a little shower of glints (no hard cuts):

1. **Intro (0–5 s)** warm cream fade-in, the drawn sparkles twinkle in, the ribbons draw themselves on with glowing tips.
2. **Main card (5–19 s)** the invitation exactly as designed: text fades up, the name writes itself, "3", hearts, girl, cake and bear rise in, the candles light, then date and time. Slow parallax camera moves.
3. **Save the Date (19–28 s)** November 2026 calendar; the numbers cascade in and a hand-drawn rose circle wraps the 28th, with a heart and a sparkle burst; Saturday · 28 November 2026 · 8pm – 11pm; the teddy bear sits below.
4. **Dress Code & Venue (28–37 s)** Nude, Champagne and White colour swatches pop in, then the venue with a location pin and the cake with flickering candles.
5. **See you there! (37–46.5 s)** crown, closing line and the illustration; sparkles gather around the card, the camera zooms out to show the whole card, ribbons settle, soft glow to cream.

Throughout: bows and ribbons sway, gold sparkles twinkle, light motes float upward.

## Re-render

```bash
pip install opencv-python-headless numpy pillow scipy yt-dlp
# music (TikTok sound from the brief)
yt-dlp -x --audio-format m4a -o "assets/music.%(ext)s" "https://vt.tiktok.com/ZSsqvdTB7/"
python3 src/static_card.py               # PNG cards
python3 src/render_video.py --fps 60     # video (about 10 min on 4 cores)
python3 src/render_video.py --still 12,20  # preview frames into output/stills/
```

To change the venue or dress code, edit `VENUE` / `DRESS_CODE` at the top of
`src/layers.py` (and the swatch colours in `Scene._details` of
`src/render_video.py`), then re-run both commands.

---

# Megat Arrash Turns 4 — Invitation

Built the same way from `assets/megat/reference.png` (already 9:16, so nothing is stretched).

| File | What |
|---|---|
| `output/megat/invitation_card_1080x1920.png` | Static card, exactly as designed |
| `output/megat/invitation_card_2160x3840.png` | 2x version for sharing/printing |
| `output/megat/page_save_the_date.png` | Calendar page from the video, as a still |
| `output/megat/page_dress_code_venue.png` | Dress code + venue page, as a still |
| `output/megat/invitation_video.mp4` | 46.5 s animated invitation, 1080x1920, 60 fps, with music |

Because this card's paper is textured, `src/megat_layers.py` rebuilds a clean
paper plate (drawings removed, paper grain re-synthesised) and lifts every
element off it, so the toys can move without leaving holes.

Extra motion compared with the first card: the frame draws itself, clouds drift
in and float, the crown drops in, the rocket flies in along its trail with a
flickering flame (and blasts off at the end), both cars drive in with a little
suspension bounce, the "4" pops, the blocks drop, the ball rolls in, shooting
stars cross the sky, blue and gold sparkles twinkle throughout.

Scenes: main card → Save the Date (November 2026, the 28th circled, car drives
in) → Dress Code (Grey, White, Dark Blue swatches) & Venue (blocks and ball) →
See you there! (illustration, rocket lift-off, sparkles gather, zoom out, glow).

```bash
python3 src/megat_static.py
python3 src/megat_video.py --fps 60
python3 src/megat_video.py --pages        # calendar + details PNGs
```

Venue and dress code live at the top of `src/megat_layers.py`.

---

# Majlis Aqiqah & Cukur Jambul — Muhammad Rayyan

Built the same way from `assets/rayyan/reference.png`. Music: the TikTok sound
from the brief (`yt-dlp -x --audio-format m4a -o "assets/rayyan/music.%(ext)s" "https://vt.tiktok.com/ZSsbBPfaa/"`).

| File | What |
|---|---|
| `output/rayyan/invitation_card_1080x1920.png` | Static card, exactly as designed |
| `output/rayyan/invitation_card_2160x3840.png` | 2x version for sharing/printing |
| `output/rayyan/page_simpan_tarikh.png` | Calendar page from the video, as a still |
| `output/rayyan/page_lokasi.png` | Location page from the video, as a still |
| `output/rayyan/invitation_video.mp4` | 47 s animated invitation, 1080x1920, 60 fps, with music |

`src/rayyan_layers.py` splits the card into the green watercolour backdrop, the
cream arch card (with its white rim and gold line), and every drawing/line of
text as its own layer on a rebuilt clean paper plate.

Scenes:
1. **Pembukaan (0–5 s)** the arch card rises onto the green, a glint runs down the gold line, the moon and stars are lowered on their strings and swing, bismillah is written in right to left.
2. **Kad utama (5–19 s)** the card as designed: "Aqiqah" and "Cukur Jambul" written in with a gold glint, "&" pops, the mosque divider rises, the illustration settles in (baby breathing, lantern glowing, leaves swaying, mosque drifting), the name is written and shimmers, then the details. The camera moves top → illustration → name.
3. **Simpan Tarikh (20–28 s)** February 2027 calendar (A I S R K J S); the 6th is circled; Sabtu · 6 Februari 2027 · 11.00 pagi – 3.00 petang; two glowing lanterns are lowered in.
4. **Lokasi (29–36 s)** pin with ripples, "Kediaman kami, Bangi", date and time, the closing line, and the mosque rising in large between swaying leaves.
5. **Penutup (37–47 s)** "Terima Kasih", the name, the illustration returns, sparkles gather along the gold line, zoom out over the green, soft glow to cream.

Throughout: the hanging moon and stars sway, star dust falls from the moon, sparkles twinkle, light motes float.

```bash
python3 src/rayyan_static.py
python3 src/rayyan_video.py --fps 60
python3 src/rayyan_video.py --pages       # calendar + location PNGs
```

---

# Gender Reveal — Nabil & Qistina

Built the same way from `assets/reveal/reference.png`. Music: the TikTok sound
from the brief (`yt-dlp -x --audio-format m4a -o "assets/reveal/music.%(ext)s" "https://vt.tiktok.com/ZSsgYXLy1/"`).
The sound is 30 s long, so it plays once and crossfades back to its start to cover the 44 s video.

| File | What |
|---|---|
| `output/reveal/invitation_card_1080x1920.png` | Static card, exactly as designed |
| `output/reveal/invitation_card_2160x3840.png` | 2x version for sharing/printing |
| `output/reveal/page_save_the_date.png` | Calendar page from the video, as a still |
| `output/reveal/page_venue.png` | Venue page from the video, as a still |
| `output/reveal/invitation_video.mp4` | 44 s animated invitation, 1080x1920, 60 fps, with music |

`src/reveal_layers.py` rebuilds the clean pink/blue paper (the diagonal is fitted
and re-joined where drawings crossed it), lifts the frame line and every element
onto its own layer, and splits the paper into its pink and blue halves.

Scenes:
1. **Intro (0–4 s)** the pink and blue halves slide in from opposite corners and meet on the diagonal, the frame draws itself, stars twinkle in, both balloons float up on their strings.
2. **Main card (4–17 s)** the card as designed: "Gender Reveal" written in with a confetti puff from the balloons, the heart beats, the calendar icon pops and the pin drops, the leaves grow, the shoes hop in and keep tapping. The balloons sway, then drift up and away.
3. **Save the Date (18–25 s)** February 2027 calendar, the 20th circled with a beating heart, Saturday · 20 February 2027 · 4 pm, the shoes hop back in.
4. **The Venue (26–33 s)** the pin drops with ripples, Taman Tasik Titiwangsa, Kuala Lumpur, date and hosts; the balloons float up from below.
5. **Closing (34–44 s)** "See you there!", the balloons return, a pink, blue and gold confetti shower, sparkles gather on the frame, zoom out, soft fade.

```bash
python3 src/reveal_static.py
python3 src/reveal_video.py --fps 60
python3 src/reveal_video.py --pages       # calendar + venue PNGs
```

---

# "oh baby" Baby Shower — Hannah

Built the same way from `assets/shower/reference.png`. Music: the TikTok sound
from the brief (`yt-dlp -x --audio-format m4a -o "assets/shower/music.%(ext)s" "https://vt.tiktok.com/ZSsgyaf2y/"`).
The sound is 26 s long, so it plays once and crossfades back to its start to cover the 44 s video.

| File | What |
|---|---|
| `output/shower/invitation_card_1080x1920.png` | Static card, exactly as designed |
| `output/shower/invitation_card_2160x3840.png` | 2x version for sharing/printing |
| `output/shower/page_save_the_date.png` | Calendar page from the video, as a still |
| `output/shower/page_venue.png` | Venue page from the video, as a still |
| `output/shower/invitation_video.mp4` | 44 s animated invitation, 1080x1920, 60 fps, with music |

`src/shower_layers.py` rebuilds the clean sky, lifts the clouds (with their soft
watercolour edges), the sleepy moon (separated from its cloud by colour), the
rays, stars and every line of lettering.

Scenes:
1. **Intro (0–4 s)** clouds drift in from the sides and rise from below, stars twinkle in, the moon rises from behind its cloud and its rays glint; little "z"s float up from the sleeping moon.
2. **Main card (4–17 s)** the card as designed: "oh baby" is written with a glint, "A Baby Shower" rises, "for Hannah" is written and shimmers, the heart beats, the invitation words and details appear; a gentle shower of tiny hearts and stars starts falling.
3. **Save the Date (18–25 s)** March 2027 calendar, the 14th circled with a heart, Sunday · 14 March 2027 · 2 pm.
4. **The Venue (26–33 s)** the pin drops with ripples, The Nest Café, Subang, date line and the invitation words.
5. **Closing (34–44 s)** "oh baby" and "See you there!", Hannah's Baby Shower · 14.03.2027, a burst of hearts, sparkles gather, zoom out, soft fade.

Throughout: clouds float, the moon rocks gently and sleeps, shooting stars cross the sky, drawn stars twinkle (and step aside under page text).

```bash
python3 src/shower_static.py
python3 src/shower_video.py --fps 60
python3 src/shower_video.py --pages       # calendar + venue PNGs
```

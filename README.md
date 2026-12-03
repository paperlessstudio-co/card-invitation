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

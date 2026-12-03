# Amarra Sofea's 3rd Birthday — Invitation

Two deliverables built from the reference illustration (`assets/reference.png`):

| File | What |
|---|---|
| `output/invitation_card_1080x1920.png` | Static 9:16 invitation card |
| `output/invitation_card_2160x3840.png` | Same card, 2x upscale for sharing/printing |
| `output/invitation_video.mp4` | 30 s animated 9:16 invitation, 1080x1920, 60 fps, with music |

## How it is made

The reference is not redrawn. `src/layers.py` lifts every element (ribbon frame,
bows, lettering, crown, sparkles, hearts, girl, cake, candle flames, bear,
date lines) off the cream paper into separate transparent layers. The ribbon
frame is lengthened only along its vertical sides so the card fills 9:16; the
extra room at the bottom holds the new **Dress Code** and **Venue** lines, set
in Cormorant Garamond to match the date typography.

`src/render_video.py` animates those layers:

- **Intro (0–5 s)** warm cream fade-in, the drawn sparkles twinkle in, the ribbons draw themselves on from the top bow with glowing tips.
- **Main (5–24 s)** text fades up, the name writes itself left to right, the "3", hearts, girl, cake and bear rise in, candles light and flicker, then date, time, dress code and venue. Slow parallax camera moves; bows sway, sparkles twinkle, light motes float.
- **Closing (24–30 s)** sparkles gather around the card, the camera zooms out to show the whole card, ribbons settle, then a soft glow fades to cream.

## Re-render

```bash
pip install opencv-python-headless numpy pillow scipy yt-dlp
# music (TikTok sound from the brief)
yt-dlp -x --audio-format m4a -o "assets/music.%(ext)s" "https://vt.tiktok.com/ZSsqvdTB7/"
python3 src/static_card.py               # PNG cards
python3 src/render_video.py --fps 60     # video (about 5 min on 4 cores)
python3 src/render_video.py --still 12,20  # preview frames into output/stills/
```

To change the venue or dress code, edit `VENUE` / `DRESS_CODE` at the top of
`src/layers.py` and re-run both commands.

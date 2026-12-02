# Sha & Harris — digital wedding invitation (source)

Deliverables are in [`/final_output`](../final_output):

| File | Spec |
|---|---|
| `01_Wedding_Invitation_Video.mp4` | 1080×1920 (9:16), 30 fps, 27.5 s, H.264 High + AAC 192k, BT.709 |
| `02_Wedding_Invitation_Card.png` | 2160×3840 portrait key visual |

## Design source
* `reference/master_card_sha_harris.png` — the client's master card; the whole identity derives from it.
* `assets/layers/` — layers separated from that card after a 4× Real-ESRGAN upscale: six floral clusters,
  the Bismillah calligraphy, the rings, and the couple's own name lettering (Latin + Jawi).
* `assets/fonts/` — Cormorant Garamond (serif caps, dates, details), Great Vibes (script accents), Amiri.
  All SIL Open Font License (Google Fonts).
* Palette: paper `#FBF3E9`, ink `#663621`, caps `#62341F`, ornament bronze `#A37450`, blush `#E0B09E`.

## Storyboard (synced to the 96 BPM soundtrack)
| Time | Scene | Motion |
|---|---|---|
| 0–5.2 s | Opening | fade from clean paper; florals drift in from the corners with focus-pull; frame rules draw; Bismillah + translation; header with self-drawing rules |
| 4.5–5.6 s | Transition | Bismillah & header glide up into the crown position under a soft light wash |
| 5.8–10.6 s | Couple | Sha / شا, ampersand with rules extending, Harris / هارِيس; slow scale; push-in + blur dissolve out (florals ease outward) |
| 10.3–15.7 s | Simpan tarikh | “Oktober”, year tracking settle, calendar rows cascade, circle draws round the 10th, letter-spaced date line |
| 15.2–21 s | Venue & time | top-to-bottom soft mask reveal; venue, date, time and rings revealed group by group as the music lifts |
| 20.9–24.4 s | Closing | doa-restu message, couple's names; gentle camera push |
| 23.6–27.5 s | Key visual | dissolve into the full card while the camera pulls back; hold; fade to paper |

## Re-rendering
```bash
pip install pillow numpy scipy
project/src/build_audio.sh                 # optional: needs yt-dlp + ffmpeg (audio is not committed)
python3 project/src/render.py all          # writes both files to final_output/
python3 project/src/render.py video --no-audio
```
All wording (venue, time, RSVP, address lines, closing text…) lives in `config.json`.
Leave `rsvp` / `address` empty to omit them; fill them in and they are laid out automatically.

Rebuilding the layers from scratch (needs `torch`): `src/esrgan.py` (4× upscale) then `src/extract.py`.

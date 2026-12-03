# Aria & Akif: Princess Royal digital invitation (source)

Deliverables are in `../final_output/`:

| File | Spec |
|---|---|
| `01_Wedding_Invitation_Video.mp4` | 1080×1920, 9:16, 30 fps, H.264 + AAC, 30 s |
| `02_Wedding_Invitation_Card.png` | 2160×3840 portrait PNG |

## Creative references
* **Illustration**: the client's own "Jemputan Majlis Raja Sehari – Aria & Akif" artwork (`assets/master_artwork_original.png`): pastel sky, crowned gold arch, fairytale castle, fountain garden, pink roses.
* **Motion**: TikTok @undangan.website (7598375704295722248). It uses a layered 2.5D painting: the camera pulls back as a foreground arch slides in, flowers rise from the bottom, a frosted cartouche fades in, a monogram line-draws, the names write on, and butterflies drift past.
* **Studio portfolio** (Google Drive "reference" folder): Malay invitation conventions such as the Bismillah, the "Majlis…" heading, script names, date bars, sectioned info pages and write-on reveals.

## Pipeline
1. `tools/clean_text.py`: masks the baked-in lettering by colour difference, then inpaints it with LaMa to give a text-free plate (`assets/work/clean_lowres.png`).
2. `tools/segment.py`: builds parallax masks. The gold arch, crown and rods are separated by Lab colour. The rose clusters are hand-traced silhouettes.
3. `tools/make_back.py`: inpaints the arch and the roses out of the clean plate (LaMa) to give the BACK layer.
4. `tools/upscale.py`: Real-ESRGAN x4plus (CPU, tiled) upscales the master and the BACK plate.
5. `tools/export_layers.py`: exports 2160×3840 layers (`assets/layers/`). It also cuts the artwork's own small crown and sparkle as ornaments.
6. `tools/extend_song.py`: extends the 20 s TikTok song to 30 s. It repeats one 16-beat phrase at the most similar beat-synchronous splice (12.04 s → 2.10 s), which falls on the song's own phrase boundary.
7. `video/index.html`: the animation. `renderAt(t)` is deterministic. `render/render_video.js` captures every frame with Playwright and pipes them to ffmpeg.
8. `card/card.html`: the static key visual. It uses the same layers, CSS (`style/invitation.css`) and ornaments (`style/ornaments.js`), and is rendered at 2× with `render/snap.js`. The card shows the names, the date, the venue and the time. The parents and the Atur Cara appear in the video only.

```bash
cd source/render
node render_video.js ../../final_output/01_Wedding_Invitation_Video.mp4 ../audio/song_extended.wav
SCALE=2 node snap.js ../card/card.html /tmp/card 0   # → /tmp/card_0.png
```

## Storyboard (seconds)
| Time | Scene | Motion |
|---|---|---|
| 0–3.9 | Opening | The garden fades in from cream, blurred to sharp. The camera pulls back and the crowned gold arch sweeps in from the foreground (parallax). The roses rise from the bottom corners. |
| 3.1–5.4 | Bismillah, *Jemputan Majlis Raja Sehari* | Soft fade-up. The divider draws itself. The title tracks in. |
| 5.4–8.6 | Frosted panel, AA monogram | The panel and its border draw in, and the crown settles. The monogram line-draws, then fills with gold. |
| 8.4–11.8 | *Walimatulurus*: Aria & Akif | Hand-lettered wipe reveal on each name, with the date tracking in. |
| 11.7–12.9 | Transition | Camera push-in on the music's phrase change, with a light sweep across the panel. |
| 12.8–16.9 | Invitation and both sets of parents | Lines reveal in sequence. The couple's full names write on. |
| 17.2–20.9 | Saturday 28 November 2026, venue, time | Date layers, drawn divider, then the venue and time. |
| 21.1–24.9 | Atur Cara Majlis | The rows slide in one after another. |
| 25.0–30.0 | Closing | The panel dissolves and the camera eases back to the full composition. The names write on over the sky, followed by the date and the closing message. Hold, then fade to cream. |

Fonts (OFL): Great Vibes (names), Cinzel (headings), Cormorant Garamond (body), Amiri (Arabic).

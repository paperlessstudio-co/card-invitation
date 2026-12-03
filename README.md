# card-invitation

Premium digital wedding invitation — **Mohd Zaid bin Mohd Zubir & Nur Alisa binti Zainudin**
(Walimatulurus · Ahad, 6 Disember 2026 · 11.00 pagi – 4.00 petang · xxxxx).

Fairytale royal theme (pastel sky, castle, roses / hydrangea / wisteria, butterflies, jewelled tiara),
built from the approved key-art illustration.

## Deliverables — `final_output/`

| File | Spec |
|---|---|
| `01_Wedding_Invitation_Video.mp4` | 1080×1920, 9:16, 30 fps, 30 s, H.264 + AAC, ~15 MB (WhatsApp / IG Stories / TikTok) |
| `02_Wedding_Invitation_Card.png` | 2160×3840 portrait PNG — key visual: Bismillah, Walimatulurus, names, date, time, venue (atur cara & parents only in the video) |

## Video storyboard

| Time | Scene | Motion |
|---|---|---|
| 0.0 – 4.4 | Opening — بسم الله, *Dengan izin & rahmat Allah S.W.T.*, WALIMATULURUS | fade-in from cream, pastel clouds part past the lens (fly-through), florals sweep in from the corners, panel rises, tiara settles, butterflies arrive |
| 4.4 – 9.4 | Couple — *The Wedding of* **Zaid & Alisa**, 06.12.2026 | names written on with a soft left-to-right wipe, ampersand blooms, dividers draw from the centre, slow push-in |
| 9.4 – 15.9 | Invitation — Salam, parents of both families, *Dato' / Datin / Tuan / Puan / Encik / Cik*, full names | panel pulse + florals ease to the edges, lines rise in sequence |
| 15.9 – 20.9 | Tarikh · Masa · Tempat | blur-to-focus on the background, butterfly crosses the panel, labels track in |
| 20.9 – 25.8 | Atur Cara Majlis (6 items) | light wash, rows slide in one by one |
| 25.8 – 30.0 | Closing — بارك الله لكما, *Kehadiran serta doa restu anda amatlah kami hargai*, Zaid & Alisa, Terima Kasih | camera pulls back to the full composition, butterflies return, hold, fade to cream |

Typography: Great Vibes (names), Cormorant Garamond (headings / details), Amiri (Arabic). Palette: periwinkle navy `#3d5b91`, rose `#dc9db0`, antique gold `#b8915f`, pastel sky.

Audio: the TikTok sound supplied by the client, extended from 20 s to 30 s with a musically matched loop and loudness-normalised (−16 LUFS).

## Rebuilding

```
cd source
python3 upscale.py EDSR_x2.pb          # 2x super-resolution of the key art (model: Saafke/EDSR_Tensorflow)
python3 build_assets.py                # cut the key art into layers (florals, castle, landscape, tiara, sky plate)
node make_sprites.js                   # typography / plaque / butterfly / cloud sprites from design/sprites.html
python3 audio.py <tiktok_sound.wav> build/audio_30s.m4a
python3 render.py video --audio build/audio_30s.m4a
python3 render.py card
```

Requires Python 3 (opencv-contrib-python-headless < 5, numpy, librosa, soundfile), Node + Playwright (Chromium), ffmpeg.
To change any wording, edit `source/design/sprites.html` and re-run the last three steps.

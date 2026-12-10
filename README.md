# Coquette Princess – Pink Champagne
Engagement invitation for **Aien Farhanah & Ahmad Faisal** (Majlis Pertunangan, Sabtu 12.12.2026).

All artwork (satin bows, flowers, pearls, lace, cards, envelope, wax seal, monogram) is original SVG drawn in code — see `src/assets.js`.

| File | What it is |
|---|---|
| `src/static.html` | Static TikTok card, 1080×1920 |
| `src/video.html` | Video invitation, timeline-driven (`render(t)`), 1080×1920 |
| `src/details.js` | All wording (placeholders marked `PLACEHOLDER`) |
| `src/assets.js` | Art library |
| `src/type.css`, `src/fonts.css`, `fonts/` | Typography (Pinyon Script, Cormorant Garamond, Montserrat, Amiri) |
| `drafts/` | Rendered drafts |

## Render
```
node scripts/shot.js src/static.html drafts/static.png 1080 1920 1   # static card
node scripts/render.js drafts/video.mp4 30 audio/music.m4a          # video (needs ffmpeg + playwright)
node scripts/stills.js <dir> 5 10 15                                 # preview video frames at given seconds
```
`audio/music.m4a` (from the client's reference post) is not committed.

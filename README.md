# The Champagne Royale — Wedding Stationery & Motion Invite

Siti Kamarina & Muhammad Fariz · Sabtu, 5 Disember 2026 (sample)

## Deliverables (`output/`)
- `champagne_royale_invitation.mp4` — 1080×1920, 30 fps, 41.6 s, H.264 + AAC
- `stills/` — key frames at full resolution
- `cards/` — each stationery piece as a transparent PNG (2× resolution)

## Source
- `src/lib.js` — design library: paper, gold foil, filigree, frames, monogram (K·F), wax seal
- `src/cards.js` — stationery cards
- `src/layers.js` — renders every card as a transparent layer → `build/layers/`
- `src/stage.html`, `src/timeline.js` — the motion timeline (scenes, camera, transitions)
- `src/video.js` — renders stills or the full video: `node src/video.js video output/x.mp4`
- `src/boards.js` — the creative-direction draft boards in `draft/`
- `tools/rembg_cut.py`, `tools/rembg_tiles.py`, `tools/matte.py` — floral cut-out experiments
- `assets/florals_plate.png` — photoreal floral arrangement generated in Canva

## Rebuild
1. `node src/layers.js`
2. Floral foreground and plaster plate (see the inline script history; outputs `build/fg_roses.png`, `build/fg_cluster.png`, `build/plaster_clean.jpg`)
3. `node src/video.js video output/champagne_royale_invitation.mp4`

The soundtrack is cut from the client's reference video (0:00–0:41.6, TikTok outro removed) and kept out of git in `assets/audio/`.

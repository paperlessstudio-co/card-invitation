# Invitation design studio (Designs 1–17 and 20–22)

All artwork is original and drawn in code. Every output has the `@paperlessstudio.co` watermark built into the page.

- `lib/art3.js`: rabbits, balloons, letter blocks and polka-dot bow
- `lib/designs.js`: the designs (artwork, colours, type, motion, music and length)
- `lib/stage.js`: layout, video scenes and watermark; `lib/content.js`: shared wording
- `lib/art.js`, `lib/art2.js`: flowers, frames, birds and other artwork
- `node render.mjs <n> front|back`: 2480 × 3508 PNG in `../output`
- `node render.mjs <n> still --t 3,10`: check video frames
- `WORK=folder python3 music.py`: trims, fades and levels the songs
- `MUSIC=folder bash build.sh [n …]`: 1080 × 1920 videos with music
- `python3 info.py`: writes `../output/Design_Information.md`

The songs and the finished PNG/MP4 files are not kept in the repository.

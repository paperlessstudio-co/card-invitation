# Paperless Studio — invitation generator

Code that draws the invitation designs (flowers, lace, frames, text) and renders them to final files.
All artwork is drawn from code; no stock images are used.

## Files
- `lib/art.js` — artwork library (flowers, leaves, lace, frames, butterflies, gold line art, textures)
- `lib/core.js` — page setup and the animation timeline used for the videos
- `lib/content.js` — shared Bahasa Melayu wording and labelled placeholders
- `lib/ui.js` — layout helpers and the watermark layer
- `designs/dN.html` — one file per design (front, back, video and watermark layers)
- `render.mjs` — renders one design with Chromium (Playwright)
- `build.sh N` — builds all six files for design N into `output/DesignN/`
- `queue.sh "1" "2 video" …` — runs several builds one after another

## Build
```
export NODE_PATH=$(npm root -g)
./build.sh 1            # all six files for Design 1
./build.sh 1 static     # PNGs only
./build.sh 1 video      # videos only
node render.mjs 1 front --scale 0.3   # quick low-res preview
```
Music goes in `music/mN.wav` (not committed). `window.MUSIC` in each design picks the file and start time.

## Output specs
- Front/back: 2480 × 3508 px PNG, 300 DPI (A4)
- Video: 1080 × 1920 MP4 (H.264 + AAC), 30 fps
- The watermarked files are the clean files with `@paperlessstudio.co` composited on top, so nothing else changes.

# Engagement invitation art (2 designs)

Hand-painted look drawn in code (canvas 2D in headless Chromium), so the same artwork
renders the A4 front, A4 back and the animated video.

- Design 1 — painted garden waterfall, cream scalloped plaque, gouache florals with ink lines (`web/d1.js`)
- Design 2 — cream page, gold serif type and monogram, purple script, watercolour wildflower meadow (`web/d2.js`)

Event details live in `web/data.js` (currently SAMPLE details). The Google Maps link for the QR is in `render.mjs`.

```
npm install
node render.mjs d1 front     # out/Design1_Front.png  (2480x3508, A4 @300dpi)
node render.mjs d1 back      # out/Design1_Back.png
node render.mjs d1 video     # out/Design1_Video.mp4  (1080x1920, 30fps, needs ffmpeg)
node render.mjs d2 front|back|video
```

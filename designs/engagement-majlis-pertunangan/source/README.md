# Majlis Pertunangan — A4 invitation (front + back)

Output: `../Design1_Front.png`, `../Design1_Back.png` (A4, 2480 x 3508 px, 300 DPI) and
`../Design1_Video.mp4` (1080 x 1528, 30 fps, 36 s, no audio).

All names, dates, venue, programme and phone numbers are SAMPLE details. Edit the `D` dictionary
at the top of `build.py`, then re-render:

    python3 paper.py            # once: makes paper.jpg (procedural watercolour paper)
    python3 build.py            # writes front.html and back.html
    node shot.js "$PWD/front.html" "$PWD/front.png" 1240 1754 2
    node shot.js "$PWD/back.html"  "$PWD/back.png"  1240 1754 2

Video (uses the same artwork and details):

    python3 video.py           # writes video.html (timeline is in its JS)
    node render.js video.html frames 30 36
    ffmpeg -framerate 30 -i frames/%05d.jpg -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart ../Design1_Video.mp4

Needs Python 3 with Pillow + numpy, and Node with Playwright (Chromium).
All ornaments (damask, lace border, dividers, corner flourishes, monogram) are drawn in `orn.py`.
Fonts are from Google Fonts (SIL Open Font License).

The QR area on the back is an empty "SCAN ME" frame: add the real Google Maps QR there.
The monogram is drawn for the initials H and A; redraw `monogram()` in `orn.py` for other couples.

# Majlis Pertunangan — A4 invitation (front + back)

Two colour sets, each with an A4 front + back (2480 x 3508 px, 300 DPI) and a TikTok video
(1080 x 1920, 9:16, 30 fps, 55.5 s, with the customer's sound):

    ../brown/   Design1_Front.png  Design1_Back.png  Design1_Video_TikTok.mp4
    ../maroon/  Design1_Front.png  Design1_Back.png  Design1_Video_TikTok.mp4

Rebuild a whole set in one go (colours are in THEMES at the top of build.py):

    ./make_set.sh brown  sound.wav
    ./make_set.sh maroon sound.wav

All names, dates, venue, programme and phone numbers are SAMPLE details. Edit the `D` dictionary
at the top of `build.py`, then re-render:

    python3 paper.py            # once: makes paper.jpg (procedural watercolour paper)
    THEME=brown python3 build.py   # writes front.html and back.html
    node shot.js "$PWD/front.html" "$PWD/front.png" 1240 1754 2
    node shot.js "$PWD/back.html"  "$PWD/back.png"  1240 1754 2

A4-ratio video without sound (optional):

    python3 video.py           # writes video.html (timeline is in its JS)
    node render.js video.html frames 30 36
    ffmpeg -framerate 30 -i frames/%05d.jpg -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart ../Design1_Video.mp4

TikTok version (timeline is stretched to the 55 s sound; change REMAP in video.py for other sounds):

    python3 paper.py 4410 paper_tall.jpg
    python3 video.py tiktok    # writes video_tiktok.html
    node render.js video_tiktok.html frames_tt 30 55.5 "" 1080 1920
    ffmpeg -framerate 30 -i frames_tt/%05d.jpg -i sound.wav -map 0:v -map 1:a -c:v libx264 -crf 18 -pix_fmt yuv420p \
      -c:a aac -b:a 192k -af afade=t=out:st=54.8:d=0.7 -t 55.5 -movflags +faststart ../Design1_Video_TikTok.mp4

Needs Python 3 with Pillow + numpy, and Node with Playwright (Chromium).
All ornaments (damask, lace border, dividers, corner flourishes, monogram) are drawn in `orn.py`.
Fonts are from Google Fonts (SIL Open Font License).

The QR area on the back is an empty "SCAN ME" frame: add the real Google Maps QR there.
The monogram is the couple's Jawi initials in Noto Nastaliq Urdu: set `mono_top` / `mono_bottom` in `D`
(and nudge `MONO_POS` in `build.py` if a letter needs more room).

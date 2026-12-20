#!/bin/bash
# Usage: ./make_set.sh <brown|maroon> <sound.wav>
# Renders A4 front + back (300 DPI) and the TikTok video into ../<theme>/
set -e
cd "$(dirname "$0")"
TH=$1; SND=$2; OUT=../$TH; TMP=$(mktemp -d)
mkdir -p "$OUT"
[ -f paper.jpg ] || python3 paper.py
[ -f paper_tall.jpg ] || python3 paper.py 4410 paper_tall.jpg
THEME=$TH python3 build.py
node shot.js "$PWD/front.html" "$TMP/f.png" 1240 1754 2
node shot.js "$PWD/back.html" "$TMP/b.png" 1240 1754 2
python3 -c "
from PIL import Image
Image.open('$TMP/f.png').convert('RGB').save('$OUT/Design1_Front.png', dpi=(300,300), optimize=True)
Image.open('$TMP/b.png').convert('RGB').save('$OUT/Design1_Back.png', dpi=(300,300), optimize=True)"
THEME=$TH python3 video.py tiktok
node render.js video_tiktok.html "$TMP/frames" 30 55.5 "" 1080 1920
ffmpeg -y -loglevel error -framerate 30 -i "$TMP/frames/%05d.jpg" -i "$SND" -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k \
  -af "afade=t=out:st=54.8:d=0.7" -t 55.5 -movflags +faststart "$OUT/Design1_Video_TikTok.mp4"
rm -rf "$TMP"
echo "done $TH"

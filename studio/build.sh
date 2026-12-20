#!/bin/bash
# Build all six files for one design: ./build.sh <n> [static|video|all]
set -e
cd "$(dirname "$0")"
export NODE_PATH=$(npm root -g)
N=$1; WHAT=${2:-all}
D=../output/Design$N
if [ "$WHAT" != video ]; then
  node render.mjs $N front
  node render.mjs $N back
  node render.mjs $N wm
  python3 - "$D" "$N" <<'PY'
import sys
from PIL import Image
d,n=sys.argv[1],sys.argv[2]
for side in ('Front','Back'):
    base=Image.open(f'{d}/Design{n}_{side}.png').convert('RGBA')
    wm=Image.open(f'{d}/_wm-{side.lower()}.png').convert('RGBA')
    out=Image.alpha_composite(base,wm).convert('RGB')
    out.save(f'{d}/Design{n}_{side}_Watermark.png',dpi=(300,300),optimize=True)
    base.convert('RGB').save(f'{d}/Design{n}_{side}.png',dpi=(300,300),optimize=True)
print('static done',n)
PY
fi
if [ "$WHAT" != static ]; then
  [ -f $D/_wm-video.png ] || node render.mjs $N wm
  node render.mjs $N video
  ffmpeg -y -v error -i $D/Design${N}_Video.mp4 -i $D/_wm-video.png -filter_complex "[0:v][1:v]overlay=0:0:format=auto,format=yuv420p" \
    -c:v libx264 -preset medium -crf 17 -c:a copy -movflags +faststart $D/Design${N}_Video_Watermark.mp4
  echo "video done $N"
fi

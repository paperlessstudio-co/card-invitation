#!/bin/bash
# build.sh [design numbers] — renders videos (4 at a time), then adds the edited music. MUSIC=folder holding m1.wav, m2.wav …
cd "$(dirname "$0")"; OUT=${OUT:-$PWD/../output}; TMP=${TMP_DIR:-$OUT/.parts}; MUSIC=${MUSIC:?folder with the edited music}; mkdir -p "$OUT" "$TMP"; export OUT TMP MUSIC
one(){ n=$1; node render.mjs $n video --out "$TMP" || exit 1
  m=$(awk "/^  D\\[$n\\] =/{f=1} f" lib/designs.js | grep -o "file: '[^']*'" | head -1 | cut -d"'" -f2)
  ffmpeg -y -v error -i "$TMP/d${n}_part_0.mp4" -i "$MUSIC/$m.wav" -map 0:v -map 1:a -c:v libx264 -preset medium -crf 18 -maxrate 14M -bufsize 20M -pix_fmt yuv420p -profile:v high -r 30 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$OUT/Design${n}_Video_Watermark.mp4" && echo "done $n music $m"; }
export -f one
[ $# = 0 ] && set -- $(seq 17); printf '%s\n' "$@" | xargs -P${JOBS:-4} -I{} bash -c 'one {}'

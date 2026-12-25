#!/bin/bash
# build.sh [design numbers] — video: render silent, then add the edited music. WORK = folder with music/mN.wav (see music.py). OUT = where finished files go.
cd "$(dirname "$0")"; OUT=${OUT:-$PWD/../output}; TMP=${TMP_DIR:-$WORK/parts}; mkdir -p "$OUT" "$TMP"; export OUT TMP WORK
one(){ n=$1; node render.mjs $n video --out "$TMP" || { echo "FAIL $n"; return 1; }
  ffmpeg -y -v error -i "$TMP/d${n}_part_0.mp4" -i "$WORK/music/m$n.wav" -map 0:v -map 1:a -c:v libx264 -preset medium -crf 18 -maxrate 14M -bufsize 20M -pix_fmt yuv420p -profile:v high -r 30 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$OUT/Design${n}_Video_Watermark.mp4" && rm "$TMP/d${n}_part_0.mp4" && echo "done $n"; }
export -f one
[ $# = 0 ] && set -- $(seq 28) $(seq 30 35); printf '%s\n' "$@" | xargs -P${JOBS:-4} -I{} bash -c 'one {}'

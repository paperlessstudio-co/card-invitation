#!/usr/bin/env bash
# Full silent video in 4 parts rendered at the same time, then joined without re-encoding.
# Usage: render/render_all.sh [output/video-only.mp4]
set -euo pipefail
cd "$(dirname "$0")/.."; out=${1:-output/video-only.mp4}; mkdir -p output/parts; rm -f output/parts/*
node render/render.js --stills 0 --outdir output/parts --scale .1 >/dev/null
read -r a b c < <(python3 -c "d=float(open('output/duration.txt').read()); print(*[round(d*i/4*30)/30 for i in (1,2,3)])")
pids=(); i=0
for r in "0 $a" "$a $b" "$b $c" "$c 9999"; do set -- $r; node render/render.js --from $1 --to $2 --threads 1 --crf 20 --out output/parts/p$i.mp4 > output/parts/p$i.log 2>&1 & pids+=($!); i=$((i+1)); done
for p in "${pids[@]}"; do wait "$p"; done
printf "file 'p%d.mp4'\n" 0 1 2 3 > output/parts/list.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i output/parts/list.txt -c copy -movflags +faststart "$out"; echo "wrote $out"

#!/usr/bin/env bash
# Encode rendered frames + music into an MP4.
# usage: src/encode.sh <frames_dir> <out.mp4> [crf] [width]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FR="$1"; OUT="$2"; CRF="${3:-18}"; WIDTH="${4:-}"
DUR=39
VF="format=yuv420p"
[ -n "$WIDTH" ] && VF="scale=${WIDTH}:-2:flags=lanczos,${VF}"
ffmpeg -y -v error -framerate 30 -i "$FR/f_%05d.jpg" -i "$ROOT/assets/music/music.m4a" \
  -filter_complex "[1:a]atrim=0:${DUR},afade=t=in:st=0:d=0.4,afade=t=out:st=$((DUR-3)):d=3[a]" \
  -map 0:v -map "[a]" -vf "$VF" -c:v libx264 -preset slow -crf "$CRF" -profile:v high -pix_fmt yuv420p \
  -c:a aac -b:a 160k -movflags +faststart -t "$DUR" "$OUT"
ffprobe -v error -show_entries format=duration,size:stream=width,height,codec_name -of compact "$OUT"

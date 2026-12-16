#!/usr/bin/env bash
# Mux video + soundtrack, normalising loudness for social platforms (-14 LUFS, -1.5 dBTP).
# Usage: render/mux.sh video-only.mp4 audio.wav final.mp4
set -euo pipefail
ffmpeg -y -loglevel error -i "$1" -i "$2" -map 0:v -map 1:a -c:v copy \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart "$3"
echo "wrote $3"

#!/usr/bin/env bash
# Rebuilds project/audio/soundtrack_extended.wav from the client-supplied TikTok sound.
# The 20 s sound is extended to 27.5 s by repeating its opening phrase at a
# B -> E cadence (cut at 7.73 s back to 0.26 s, 150 ms equal-power crossfade).
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
yt-dlp -q -o "$TMP/sound.%(ext)s" "https://vt.tiktok.com/ZSsQWCMpd/"
ffmpeg -v error -y -i "$TMP"/sound.* -vn -ac 2 -ar 48000 "$TMP/sound.wav"
mkdir -p "$HERE/audio"
ffmpeg -v error -y -i "$TMP/sound.wav" -filter_complex \
  "[0:a]atrim=0:7.805,asetpts=PTS-STARTPTS[a];[0:a]atrim=start=0.185,asetpts=PTS-STARTPTS[b];[a][b]acrossfade=d=0.15:c1=qsin:c2=qsin[o]" \
  -map "[o]" -ar 48000 "$HERE/audio/soundtrack_extended.wav"
echo "-> $HERE/audio/soundtrack_extended.wav"

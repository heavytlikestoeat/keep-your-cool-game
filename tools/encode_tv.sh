#!/usr/bin/env bash
# Encode a clip for the Costmore TV department: 720p widescreen, H.264 (plays everywhere: Safari, Chrome,
# iPhone, Android, an app wrapper), no audio, moov at the front so it starts playing while it downloads.
# Usage: tools/encode_tv.sh <input video> <name> [start seconds] [length seconds]
#   writes public/tv/<name>.mp4 (served beside the game; TV.base in tuning.ts says where they load from)
set -euo pipefail
in="$1"; name="$2"; ss="${3:-0}"; len="${4:-20}"
mkdir -p public/tv
ffmpeg -loglevel error -y -ss "$ss" -t "$len" -i "$in" \
  -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=30" \
  -c:v libx264 -preset slow -crf 26 -profile:v high -pix_fmt yuv420p -movflags +faststart -an \
  "public/tv/$name.mp4"
ls -la "public/tv/$name.mp4"

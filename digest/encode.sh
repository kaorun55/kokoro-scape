#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/frames" docs
cp src/web/index.html "$work/"
node_modules/.bin/esbuild digest/film.js --bundle --outfile="$work/world.js"
swiftc digest/render.swift -o "$work/render"
"$work/render" "$work" {0..1139}
python3 digest/music.py "$work/music.wav"
ffmpeg -v error -y -framerate 30 -i "$work/frames/%04d.jpg" -i "$work/music.wav" \
  -vf 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p' \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:v libx264 -preset medium -crf 21 -c:a aac -b:a 160k -movflags +faststart \
  "$work/KokoroScape.mp4"
mv "$work/KokoroScape.mp4" docs/

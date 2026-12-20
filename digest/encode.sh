#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/frames" docs
# Keep the export canvas origin-clean in WKWebView's file URL context.
node -e 'const fs = require("node:fs");
const html = fs.readFileSync("src/web/index.html", "utf8");
const png = fs.readFileSync("assets/AppIcon.png").toString("base64");
process.stdout.write(html.replace("AppIcon.png", "data:image/png;base64," + png))' > "$work/index.html"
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
ffmpeg -v error -y -i docs/KokoroScape.mp4 \
  -vf "select='eq(n,275)+eq(n,565)+eq(n,824)',scale=512:288,tile=3x1" \
  -frames:v 1 -q:v 2 docs/preview.jpg

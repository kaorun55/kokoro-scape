#!/bin/bash
set -eu
cd "$(dirname "$0")"
dest=KokoroScape.app/Contents
mkdir -p "$dest"/{MacOS,Resources}
test -x node_modules/.bin/esbuild || npm ci
node_modules/.bin/esbuild src/web/app.js --bundle --minify --outfile="$dest/Resources/world.js"
cp src/web/index.html node_modules/three/LICENSE "$dest/Resources/"
cp LICENSE "$dest/Resources/KokoroScape-LICENSE"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
icons="$work/AppIcon.iconset"
mkdir "$icons"
for size in 16 32 128 256 512; do
  for scale in 1 2; do
    pixels=$((size * scale))
    suffix=""
    if [ "$scale" = 2 ]; then suffix="@2x"; fi
    sips -z "$pixels" "$pixels" assets/AppIcon.png \
      --out "$icons/icon_${size}x${size}${suffix}.png" >/dev/null
  done
done
iconutil -c icns "$icons" -o "$dest/Resources/AppIcon.icns"
cp "$icons/icon_128x128.png" "$dest/Resources/AppIcon.png"
cat > "$dest/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleName</key><string>KokoroScape</string>
<key>CFBundleExecutable</key><string>KokoroScape</string>
<key>CFBundleIdentifier</key><string>io.github.kaorun55.kokoroscape.worlds</string>
<key>CFBundleIconFile</key><string>AppIcon.icns</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
swiftc src/mac/main.swift src/mac/Generator.swift -o "$dest/MacOS/KokoroScape"
codesign -fs - KokoroScape.app

#!/bin/bash
set -eu
cd "$(dirname "$0")"
dest=KokoroScape.app/Contents
mkdir -p "$dest"/{MacOS,Resources}
test -x node_modules/.bin/esbuild || npm ci
node_modules/.bin/esbuild src/web/app.js --bundle --minify --outfile="$dest/Resources/world.js"
cp src/web/index.html node_modules/three/LICENSE "$dest/Resources/"
cat > "$dest/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleName</key><string>KokoroScape</string>
<key>CFBundleExecutable</key><string>KokoroScape</string>
<key>CFBundleIdentifier</key><string>io.github.kaorun55.kokoroscape.worlds</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
swiftc src/mac/main.swift src/mac/Generator.swift -o "$dest/MacOS/KokoroScape"
codesign -fs - KokoroScape.app

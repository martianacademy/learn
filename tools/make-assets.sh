#!/bin/sh
# Render the brand images into assets/ with the installed Google Chrome (headless) + macOS sips.
# Sources: assets/favicon.svg (icon) and tools/assets/og.html (1200×630 social card). Re-run after changing them.
set -e
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
TMP="$(mktemp -d)"
shot() { "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 \
  --user-data-dir="$TMP/profile" --screenshot="$2" --window-size="$3" "file://$PWD/$1" >/dev/null 2>&1; }
shot tools/assets/og.html "$PWD/assets/og.png" 1200,630
shot tools/assets/icon.html "$TMP/icon.png" 512,512
cp "$TMP/icon.png" assets/logo-512.png
sips -z 180 180 "$TMP/icon.png" --out assets/apple-touch-icon.png >/dev/null
sips -z 32 32 "$TMP/icon.png" --out assets/favicon-32.png >/dev/null
rm -rf "$TMP"
sips -g pixelWidth -g pixelHeight assets/og.png assets/logo-512.png assets/apple-touch-icon.png assets/favicon-32.png

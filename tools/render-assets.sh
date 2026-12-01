#!/bin/sh
# Renders the PNG icons and the social preview image from the SVG/HTML sources
# in tools/brand, using headless Chrome. Run from the repo root after editing art.
set -eu
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
BRAND="$(cd "$(dirname "$0")/brand" && pwd)"
OUT="$(cd "$(dirname "$0")/../web" && pwd)"
shot() { "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --window-size="$2,$3" --screenshot="$4" "file://$BRAND/$1" >/dev/null 2>&1; }
cp "$BRAND/icon.svg" "$OUT/icons/icon.svg"
shot icon.html 512 512 "$OUT/icons/icon-512.png"
# Chrome won't open a window much under 500px wide, so scale the small ones down.
sips -z 192 192 "$OUT/icons/icon-512.png" --out "$OUT/icons/icon-192.png" >/dev/null
sips -z 180 180 "$OUT/icons/icon-512.png" --out "$OUT/icons/apple-touch-icon.png" >/dev/null
shot og.html 1200 630 "$OUT/og-image.png"
echo "rendered: $(ls "$OUT/icons" | tr '\n' ' ') og-image.png"

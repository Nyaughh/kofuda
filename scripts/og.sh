#!/bin/sh
# Renders scripts/og.html, the link-preview image, with a headless Chrome or
# Edge. The film grain makes the PNG about 1 MB, so public/og.jpg is that
# screenshot saved as a JPEG at quality 88 with any image tool.
# Usage: BROWSER="/path/to/chrome" sh scripts/og.sh out.png
set -e
cd "$(dirname "$0")/.."
: "${BROWSER:=chrome}"
"$BROWSER" --headless=new --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=1200,630 --virtual-time-budget=10000 \
  --screenshot="${1:-og.png}" "file://$(pwd)/scripts/og.html"

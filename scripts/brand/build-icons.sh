#!/usr/bin/env bash
# Rebuilds the browser-tab and home-screen icons from the CAMP mountain
# (macOS only: needs swiftc). The outline is read from src/components/Logo.tsx,
# so the icons always match the logo in the sidebar.
#
#   npm run icons
#
# Writes:
#   public/favicon.svg             tab icon for current browsers: the green mountain on a dark rounded square
#   public/favicon.png             64px tab icon, same design (PNG fallback)
#   public/favicon.ico             32px tab icon for /favicon.ico, which Safari and older browsers ask for first
#   public/apple-touch-icon.png    180px home-screen icon, same design
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
LOGO="$ROOT/src/components/Logo.tsx"
PUBLIC="$ROOT/public"

command -v swiftc >/dev/null || { echo "Missing swiftc (macOS with Xcode command line tools)" >&2; exit 1; }

VIEWBOX="$(sed -n "s/.*viewBox: '\([^']*\)'.*/\1/p" "$LOGO")"
POINTS="$(sed -n "s/.*points: '\([^']*\)'.*/\1/p" "$LOGO")"
if [[ -z "$VIEWBOX" || -z "$POINTS" ]]; then
  echo "Could not read the mountain's viewBox and points from $LOGO" >&2
  exit 1
fi

BUILD="$(mktemp -d)"
trap 'rm -rf "$BUILD"' EXIT
swiftc -O "$ROOT/scripts/brand/mountain.swift" -o "$BUILD/mountain"

"$BUILD/mountain" "$PUBLIC/favicon.png" 64 "$VIEWBOX" "$POINTS"
"$BUILD/mountain" "$PUBLIC/apple-touch-icon.png" 180 "$VIEWBOX" "$POINTS"

# 32px .ico for the browsers that request /favicon.ico before reading the page's links
sips -z 32 32 "$PUBLIC/favicon.png" --out "$BUILD/favicon-32.png" >/dev/null
sips -s format ico "$BUILD/favicon-32.png" --out "$PUBLIC/favicon.ico" >/dev/null

# Vector tab icon: same proportions as mountain.swift (CORNER 0.22, MARK_WIDTH 0.7, centred)
read -r _ _ BOX_W BOX_H <<<"$VIEWBOX"
MARK_H="$(awk -v w="$BOX_W" -v h="$BOX_H" 'BEGIN { printf "%.2f", 70 * h / w }')"
MARK_Y="$(awk -v mh="$MARK_H" 'BEGIN { printf "%.2f", (100 - mh) / 2 }')"
cat >"$PUBLIC/favicon.svg" <<SVG
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="22" fill="#1b1b1b"/>
  <svg x="15" y="$MARK_Y" width="70" height="$MARK_H" viewBox="$VIEWBOX">
    <polygon points="$POINTS" fill="#39e75a"/>
  </svg>
</svg>
SVG

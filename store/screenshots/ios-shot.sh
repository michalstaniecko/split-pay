#!/bin/sh
# Usage: ios-shot.sh <udid> <out.png>  — captures the simulator screen and strips alpha.
set -e
tmp="${TMPDIR:-/tmp}/tabwick-shot-$$.png"
xcrun simctl io "$1" screenshot --type=png "$tmp" >/dev/null 2>&1
# PNG -> JPEG -> PNG drops the alpha channel.
sips -s format jpeg -s formatOptions best "$tmp" --out "$tmp.jpg" >/dev/null
sips -s format png "$tmp.jpg" --out "$2" >/dev/null
rm -f "$tmp" "$tmp.jpg"
sips -g pixelWidth -g pixelHeight -g hasAlpha "$2" | tail -3 | tr '\n' ' '; echo

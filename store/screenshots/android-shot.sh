#!/bin/sh
# Usage: android-shot.sh <out.png>  — captures the emulator screen (adb) and strips alpha.
set -e
ADB="${ADB:-$HOME/Library/Android/sdk/platform-tools/adb}"
tmp="${TMPDIR:-/tmp}/tabwick-ashot-$$.png"
"$ADB" exec-out screencap -p > "$tmp"
# PNG -> JPEG -> PNG drops the alpha channel.
sips -s format jpeg -s formatOptions best "$tmp" --out "$tmp.jpg" >/dev/null
sips -s format png "$tmp.jpg" --out "$1" >/dev/null
rm -f "$tmp" "$tmp.jpg"
sips -g pixelWidth -g pixelHeight -g hasAlpha "$1" | tail -3 | tr '\n' ' '; echo

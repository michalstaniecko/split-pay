#!/bin/sh
# Store screenshots through screenshot-mode deep links (store/README.md).
#
#   capture.sh prepare-ios <udid>         English (APP_LANG=pl: Polish), no "Open in Tabwick?" prompt; reboots the sim
#   capture.sh ios <udid> <outdir> [detent]
#   capture.sh android <serial> <outdir>
#
# <outdir> is relative to store/screenshots/. Env: SHOTS="01-inbox 04-balances" takes only those,
# APP_LANG=en|pl, LAUNCH_WAIT / LINK_WAIT / SHOT_WAIT (seconds; raise them on a cold emulator).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
. "$HERE/env.sh"
PLATFORM=$1 DEV=$2 OUT="$HERE/$3" DETENT=$4
APP=app.tabwick
APP_LANG=${APP_LANG:-en}
LAUNCH_WAIT=${LAUNCH_WAIT:-6} LINK_WAIT=${LINK_WAIT:-3} SHOT_WAIT=${SHOT_WAIT:-2}
ADB="${ADB:-$HOME/Library/Android/sdk/platform-tools/adb}"

if [ "$PLATFORM" = prepare-ios ]; then
  locale=$([ "$APP_LANG" = pl ] && echo pl_PL || echo en_US)
  xcrun simctl boot "$DEV" 2>/dev/null || true
  xcrun simctl spawn "$DEV" defaults write -g AppleLanguages -array "$(echo $locale | tr _ -)"
  xcrun simctl spawn "$DEV" defaults write -g AppleLocale -string "$locale"
  xcrun simctl spawn "$DEV" defaults write com.apple.launchservices.schemeapproval \
    "com.apple.CoreSimulator.CoreSimulatorBridge-->tabwick" -string "$APP"
  xcrun simctl shutdown "$DEV"; xcrun simctl boot "$DEV"
  echo "prepared $DEV ($locale)"; exit 0
fi

[ -n "$3" ] || { sed -n 4,6p "$0"; exit 1; }
IDS="$HERE/demo-ids.json"
[ -f "$IDS" ] || { echo "$IDS missing: run the seed first" >&2; exit 1; }
id() { node -p "require('$IDS').$1"; }
L=$(id lisbon) F=$(id flatmates) AIRBNB=$(id lisbonAirbnb) SAM=$(id lisbonSam)

case $PLATFORM in
  ios)
    SCROLL=365
    open_url() { xcrun simctl openurl "$DEV" "$1"; }
    relaunch() { xcrun simctl terminate "$DEV" $APP 2>/dev/null || true; xcrun simctl launch "$DEV" $APP >/dev/null; }
    grab() { xcrun simctl io "$DEV" screenshot --type=png "$1" >/dev/null 2>&1; }
    appearance() { xcrun simctl ui "$DEV" appearance "$1"; }
    expand() { :; }
    xcrun simctl status_bar "$DEV" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
    ;;
  android)
    SCROLL=340
    a() { "$ADB" -s "$DEV" "$@"; }
    # Inner quotes keep `&` away from the device shell.
    open_url() { a shell am start -a android.intent.action.VIEW -d "\"$1\"" $APP >/dev/null; }
    relaunch() { a shell am force-stop $APP; a shell monkey -p $APP -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; }
    grab() { a exec-out screencap -p > "$1"; }
    appearance() { a shell cmd uimode night "$([ "$1" = dark ] && echo yes || echo no)" >/dev/null; }
    # Swipe the sheet up to full height, so the whole settle form / entry shows.
    expand() { a shell input swipe 540 1900 540 1650 800; sleep 1; }
    d() { a shell am broadcast -a com.android.systemui.demo -e command "$@" >/dev/null; }
    a shell settings put global sysui_demo_allowed 1
    d enter; d clock -e hhmm 0941; d battery -e level 100 -e plugged false
    d network -e wifi show -e level 4 -e fully true; d network -e mobile hide; d notifications -e visible false
    ;;
  *) sed -n 4,6p "$0"; exit 1 ;;
esac

# nav <url>...: relaunch (sheets would stack otherwise), then open each link in turn.
nav() { relaunch; sleep "$LAUNCH_WAIT"; for url in "$@"; do open_url "$url"; sleep "$LINK_WAIT"; done; sleep "$SHOT_WAIT"; }
# shot <name>: unless SHOTS excludes it; PNG -> JPEG -> PNG drops the alpha channel.
wanted() { [ -z "$SHOTS" ] || case " $SHOTS " in *" $1 "*) true ;; *) false ;; esac; }
shot() {
  tmp="${TMPDIR:-/tmp}/tabwick-shot-$$.png"; grab "$tmp"
  sips -s format jpeg -s formatOptions best "$tmp" --out "$tmp.jpg" >/dev/null
  sips -s format png "$tmp.jpg" --out "$OUT/$1.png" >/dev/null; rm -f "$tmp" "$tmp.jpg"
  echo "$1: $(sips -g pixelWidth -g pixelHeight -g hasAlpha "$OUT/$1.png" | tail -3 | awk '{printf "%s ", $2}')"
}
DT=${DETENT:+detent=$DETENT}
mkdir -p "$OUT"

nav "tabwick://sign-in?email=alex%40example.com&otp=$REVIEW_ACCOUNT_OTP&theme=fresh-light&lang=$APP_LANG"
if wanted 01-inbox; then nav tabwick://; shot 01-inbox; fi
if wanted 02-conversation; then nav "tabwick://groups/$L"; shot 02-conversation; fi
if wanted 03-expense-form; then
  nav "tabwick://groups/$L" "tabwick://groups/$L/expense-form?amount=86.40&title=Seafood%20lunch%20in%20Cascais&scroll=$SCROLL"
  shot 03-expense-form
fi
if wanted 04-balances; then nav "tabwick://groups/$L" "tabwick://groups/$L/balances"; shot 04-balances; fi
if wanted 05-settle; then
  nav "tabwick://groups/$L" "tabwick://groups/$L/settle?expenseId=$AIRBNB&from=$SAM&$DT"; expand; shot 05-settle
fi
if wanted 06-entry-detail; then nav "tabwick://groups/$L" "tabwick://groups/$L/entries/$AIRBNB?$DT"; expand; shot 06-entry-detail; fi
if wanted 07-stats; then nav "tabwick://groups/$L" "tabwick://groups/$L/stats"; shot 07-stats; fi
if wanted 08-conversation-dark; then
  # The status bar follows the system appearance; relaunch twice so the stored theme applies from the start.
  appearance dark; nav "tabwick://groups/$F?theme=fresh-dark"; nav "tabwick://groups/$F"; shot 08-conversation-dark
  appearance light; open_url "tabwick://?theme=fresh-light"; sleep "$LINK_WAIT"
fi

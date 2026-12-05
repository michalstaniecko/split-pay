# Store screenshots — how they were made

iOS: `ios-6.9/` (iPhone 18 Pro Max sim, 1320×2868) and `ios-6.3/` (iPhone 18 Pro sim, 1206×2622).
PNG, no alpha, English UI, Fresh theme, seeded demo data. Everything is driven by **deep links** — no UI
automation — so the same steps work on Android (`adb shell am start -a android.intent.action.VIEW -d '<url>' app.kwitz`).

## Temporary code (branch `chore/store-screenshots` only — never merge)

- `apps/mobile/src/features/screenshots/screenshot-link.ts` — called from `src/app/+native-intent.tsx` for every
  incoming link. Query params:
  - `theme=fresh-light|fresh-dark|classic-light|classic-dark` — saves the theme preference (kv `theme`).
  - `lang=en|pl` — saves the app language (kv `language`; takes effect on next launch).
  - `amount=…&title=…` on a `/groups/<id>/…` link — prefills that group's composer draft, so the expense form
    opens filled in.
  - `scroll=<dp>` — the next expense form scrolls to that offset (shows the split section and its preview).
  - `detent=<fraction>` — first detent of the next entry-detail / settle sheet (default 0.6); used on the 6.3"
    shots (`detent=0.7`) so the selected Airbnb row isn't cut off.
- `apps/mobile/src/app/(auth)/sign-in.tsx` — `kwitz://sign-in?email=<e>` sends the OTP;
  `kwitz://sign-in?email=<e>&otp=<code>` signs in.
- `apps/mobile/src/app/(app)/groups/[groupId]/expense-form.tsx` — reads `scroll` (above).
- `apps/mobile/src/app/(app)/_layout.tsx` — entry / settle sheets read `detent` (above).
- `apps/mobile/.env` (gitignored): `EXPO_PUBLIC_WEB_URL=https://kwitz.app` (Release bundles require https),
  `EXPO_PUBLIC_API_URL=http://localhost:3000` (Android emulator: `http://10.0.2.2:3000`). No ATS change was needed
  (`NSAllowsLocalNetworking` already allows localhost).

## Setup

1. API running on :3000 against the seeded DB (`splitpay_screenshots`), log in `apps/api/api.log` (OTP codes are
   logged there: `[otp] sign-in code (en) for alex@example.com: 123456`).
2. Simulators in English: `xcrun simctl spawn <udid> defaults write -g AppleLanguages -array en-US` (+ `AppleLocale en_US`), reboot sim.
3. Release build (no dev menu / LogBox): `cd apps/mobile && npx expo run:ios --configuration Release --device <udid>`;
   install the same `.app` on the other sim with `xcrun simctl install <udid> Kwitz.app`.
4. Skip the "Open in Kwitz?" prompt for `simctl openurl`:
   `xcrun simctl spawn <udid> defaults write com.apple.launchservices.schemeapproval "com.apple.CoreSimulator.CoreSimulatorBridge-->kwitz" -string app.kwitz`, then reboot the sim.
5. Clean status bar: `xcrun simctl status_bar <udid> override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3`.

## Sign-in

```sh
xcrun simctl openurl $U "kwitz://sign-in?email=alex%40example.com&theme=fresh-light&lang=en"
OTP=$(grep "\[otp\].*alex@example.com" apps/api/api.log | tail -1 | grep -oE '[0-9]{6}$')
xcrun simctl openurl $U "kwitz://sign-in?email=alex%40example.com&otp=$OTP"
```

## Shots

`ios-all.sh <udid> <outdir> [detent]` runs the whole list below (helpers: `nav.sh`, `ios-shot.sh`), e.g.
`ios-all.sh <6.9 udid> ios-6.9` and `ios-all.sh <6.3 udid> ios-6.3 0.7`.

Before each shot the app is relaunched (sheets otherwise stack), then the URLs are opened in order ~3 s apart,
then ~2 s wait and `ios-shot.sh <udid> <file>` (`simctl io screenshot` + PNG→JPEG→PNG via `sips` to drop alpha).

```sh
nav() { u=$1; shift; xcrun simctl terminate $u app.kwitz; xcrun simctl launch $u app.kwitz; sleep 3
        for url in "$@"; do xcrun simctl openurl $u "$url"; sleep 3; done; sleep 2; }
L=838d9150-a41a-47ed-9ef6-73bcd47d4e2e   # Lisbon Trip 🇵🇹 (group ids come from the seeded DB)
F=17c3b859-5c89-4065-bf71-b59c404e9896   # Flatmates
AIRBNB=e315f97d-a4fd-4a57-981e-37a0d55f91df; SAM=908c1a35-0d85-43f6-a848-fcbf73f6bc55   # Lisbon entry / member
```

| File | Navigation |
|---|---|
| 01-inbox | `nav $U kwitz://` |
| 02-conversation | `nav $U kwitz://groups/$L` |
| 03-expense-form | `nav $U kwitz://groups/$L "kwitz://groups/$L/expense-form?amount=86.40&title=Seafood%20lunch%20in%20Cascais&scroll=365"` |
| 04-balances | `nav $U kwitz://groups/$L kwitz://groups/$L/balances` |
| 05-settle | `nav $U kwitz://groups/$L "kwitz://groups/$L/settle?expenseId=$AIRBNB&from=$SAM"` (6.3": `&detent=0.7`) ("Mark as paid back": Sam → Alex for the Airbnb, €60 left) |
| 06-entry-detail | `nav $U kwitz://groups/$L kwitz://groups/$L/entries/$AIRBNB` (6.3": `?detent=0.7`) |
| 07-stats | `nav $U kwitz://groups/$L kwitz://groups/$L/stats` |
| 08-conversation-dark | `xcrun simctl ui $U appearance dark`; `nav $U "kwitz://groups/$F?theme=fresh-dark"`; `nav $U kwitz://groups/$F` (relaunch so the stored theme applies from start); afterwards `appearance light` + `?theme=fresh-light` |

Dark mode note: the status bar follows the *system* appearance, so the simulator itself must be in dark mode
(Android: `adb shell cmd uimode night yes`).

Known quirks seen in the app (not caused by the screenshot setup): the balances sheet's first row sits slightly
under the sheet title; the conversation opens scrolled to the bottom with the topmost bubble under a date pill.

## Android (Google Play phone)

`android-phone/` — emulator AVD `Medium_Phone_API_36.0` (Pixel-class, 1080×2400, 420 dpi, gesture navigation,
`en-US`). PNG, no alpha, same deep links as iOS.

### Build

- `apps/mobile/.env` is left untouched; the emulator URL is passed on the command line (process env wins over
  `.env`). From `apps/mobile/android`:
  `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000 EXPO_PUBLIC_WEB_URL=https://kwitz.app SENTRY_DISABLE_AUTO_UPLOAD=true NODE_ENV=production ./gradlew app:assembleRelease -PreactNativeArchitectures=arm64-v8a`
  (first build ~13 min), then `adb install -r app/build/outputs/apk/release/app-release.apk`. Release is signed with
  the debug keystore from the prebuilt `android/`.
- Native tweak (in gitignored `android/`, temporary): `android:usesCleartextTraffic="true"` on `<application>` in
  `app/src/main/AndroidManifest.xml`, so the release build may call `http://10.0.2.2:3000`.

### Emulator

```sh
emulator -avd Medium_Phone_API_36.0 -no-snapshot-save &
adb shell settings put global sysui_demo_allowed 1
d() { adb shell am broadcast -a com.android.systemui.demo -e command "$@"; }
d enter; d clock -e hhmm 0941; d battery -e level 100 -e plugged false
d network -e wifi show -e level 4 -e fully true; d network -e mobile hide
d notifications -e visible false
```

### Sign-in and shots

Deep links: `adb shell am start -a android.intent.action.VIEW -d '"<url>"' app.kwitz` (the inner double quotes keep
`&` away from the device shell). Sign-in is the same two links as on iOS. Before each shot the app is force-stopped
and relaunched, then the links are opened ~3 s apart; capture with `android-shot.sh <file>` (`adb exec-out screencap`
+ PNG→JPEG→PNG via `sips` to drop alpha).

```sh
nav() { adb shell am force-stop app.kwitz; adb shell monkey -p app.kwitz -c android.intent.category.LAUNCHER 1; sleep 4
        for url in "$@"; do adb shell am start -a android.intent.action.VIEW -d "\"$url\"" app.kwitz; sleep 3; done; sleep 2; }
```

Same table as iOS, with these differences:

- 03-expense-form: `scroll=340` (Title at the top, split preview and "Add photo" visible).
- 05-settle and 06-entry-detail: after the links, `adb shell input swipe 540 1900 540 1650 800` expands the sheet to
  full height, so the whole form (Airbnb row, €60.00 amount, Save) / the whole entry (Paid back rows, Edit) is visible.
- 08-conversation-dark: `adb shell cmd uimode night yes` instead of `simctl ui … appearance dark`; afterwards
  `night no` + `nav "kwitz://?theme=fresh-light"`.

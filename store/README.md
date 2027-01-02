# Store screenshots and promo video

Tooling to retake the App Store / Google Play screenshots and render the promo video. English demo data, Fresh theme, no UI automation: a Release build with **screenshot mode** follows deep links that set the theme, language, composer draft, form scroll and sheet height, and sign the demo user in.

> [!WARNING]
> Screenshot mode (`EXPO_PUBLIC_SCREENSHOT_MODE=1`) signs in from a link (`tabwick://sign-in?email=…&otp=…`). Never ship or upload a build made with it, and never build a store release from a shell that sourced `store/screenshots/env.sh`. Without the flag, Metro strips the code (`apps/mobile/src/features/screenshots/`).

## Prerequisites

- Docker (Postgres from `compose.yaml`), Xcode with an iPhone 18 Pro Max and an iPhone 18 Pro simulator, Android Studio with a 1080×2400 phone AVD (e.g. `Medium_Phone_API_36.0`, gesture navigation), `ffmpeg` on `PATH`.
- Once: `pnpm --filter @split-pay/store exec playwright-core install chromium`.
- `store/screenshots/env.sh` holds the screenshot-only environment: database `splitpay_screenshots`, API on port `STORE_API_PORT` (default 3101; set it before sourcing if that is taken), demo user `alex@example.com` with the fixed code `424242`.

## Flow

From the repo root, each block in a fresh shell:

```sh
# 1. Database (Docker says the name is in use? `docker start split-pay-postgres-1`)
pnpm db:up && docker exec split-pay-postgres-1 createdb -U splitpay splitpay_screenshots

# 2. Migrate and seed (wipes that database; writes store/screenshots/demo-ids.json), then keep the API running
. store/screenshots/env.sh && pnpm db:migrate && pnpm --filter @split-pay/api seed:demo && pnpm api

# 3. iOS: prepare each simulator once (English, no "Open in Tabwick?" prompt; reboots it), build, copy the app over
. store/screenshots/env.sh && store/screenshots/capture.sh prepare-ios <udid>
cd apps/mobile && npx expo prebuild --clean && npx expo run:ios --configuration Release --device <udid> --no-bundler
xcrun simctl install <other-udid> "$(find ~/Library/Developer/Xcode/DerivedData/Tabwick-*/Build/Products/Release-iphonesimulator -maxdepth 1 -name Tabwick.app)"

# 3a. Android: emulator running, then build and install (first build ~15 min)
. store/screenshots/env.sh android && cd apps/mobile && npx expo prebuild --clean --platform android
(cd android && ./gradlew app:assembleRelease -PreactNativeArchitectures=arm64-v8a) && adb install -r android/app/build/outputs/apk/release/app-release.apk

# 4. Capture (each run signs in, relaunches the app before every shot and resets the status bar)
store/screenshots/capture.sh ios <6.9-udid> ios-6.9
store/screenshots/capture.sh ios <6.3-udid> ios-6.3 0.7
store/screenshots/capture.sh android emulator-5554 android-phone

# 5. Video (reads ios-6.3/ and android-phone/; writes store/video/*.mp4)
pnpm --filter @split-pay/store video
```

Look at every PNG. If a sheet opened over the inbox instead of the Conversation, or a spinner shows (cold emulator), retake with longer waits: `LAUNCH_WAIT=8 LINK_WAIT=4 SHOT_WAIT=6 SHOTS="02-conversation 03-expense-form" store/screenshots/capture.sh …`.

## Deep-link params (screenshot mode only)

| Param | Effect |
|---|---|
| `theme=fresh-light\|fresh-dark\|classic-…` | Saves the theme preference. |
| `lang=en\|pl` | Saves the app language; applies from the next launch. |
| `amount=…&title=…` on `/groups/<id>/…` | Prefills that group's composer, so the expense form opens filled in. |
| `scroll=<dp>` | The next expense form scrolls there. Not needed since the form fits one screen; `capture.sh` passes 0. |
| `detent=<0..1>` | First detent of the next entry-detail / settle sheet (default 0.6; `0.7` on 6.3" keeps the Airbnb row whole). |
| `sign-in?email=…&otp=…` | Requests a code and signs in. |

Shots 01–08: inbox, Conversation, expense form, balances, settle (Sam pays back part of the Airbnb), entry detail, stats, dark Conversation. The dark shot switches the simulator / emulator to dark mode, since the status bar follows the system. Expected: the Conversation opens scrolled to the bottom, and the stats table runs off the edge (it scrolls horizontally).

Polish: `APP_LANG=pl` for both `prepare-ios` and `capture.sh` (into e.g. `ios-6.9-pl`), Android emulator set to Polish. The demo data stays English.

## Store sizes

| Store | Asset | Size |
|---|---|---|
| App Store (iPhone only) | 6.9" screenshots, required | 1320×2868 (iPhone 18 Pro Max sim) |
| App Store | 6.3" screenshots, required | 1206×2622 (iPhone 18 Pro sim) |
| Google Play | Phone screenshots, 2–8 | 1080×2400 |
| Google Play | Feature graphic | 1024×500 (`brand/final/export/`) |
| Google Play | Promo video | YouTube URL of `tabwick-promo-1920x1080.mp4` |

PNG without alpha (`capture.sh` strips it). `tabwick-app-preview-886x1920.mp4` is a draft App Preview.

## Where the results go

Screenshots, videos and frames are gitignored. Upload them to App Store Connect and Play Console, the promo video to YouTube, and attach the set to a GitHub Release (e.g. `store-media-YYYY-MM-DD`) as the archive. Not to git, except the small WebP copies on the website (`apps/website/src/assets/screens/`).

The storyboard (`video/storyboard/index.html`, captions, timing and the upload checklist) opens in a browser straight from disk; `render.mjs` serves it with `?render` and draws it frame by frame.

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- A `formSheet` screen's `ScrollView` needs `nestedScrollEnabled`: the Android sheet (Material `BottomSheetBehavior`) only yields drags to a nested-scrolling child, so without it a downward drag collapses the sheet instead of scrolling content back up. No-op on iOS and web. `FormScrollView` sets it already. On iOS the sheet's first `ScrollView` is stretched over the whole sheet, so a bar above it gets covered: make the bar the scroll view's sticky first child (`FormSheetHeader`). The `ScrollView` must not be nested in a `View` there, or the sheet can open blank: render it as the screen's root or first in a root fragment.
- Docs: https://docs.expo.dev/router/introduction.md

## Web

The web export is not the whole app (ADR-0021, ADR-0024, ADR-0028): it serves the group preview (`/g/*`) plus the admin panel (`/sign-in`, `/admin`, `/blocked`). `isWebRoute` (`src/features/web-view/web-routes.ts`) and the website's Caddy allowlist decide which routes exist there. Signed in on the web, home is `/admin`. The session is Better Auth's cookie on the API host (`lib/auth-client.web.ts`, `lib/api.web.ts`), never SecureStore or `localStorage`.

- `(app)/_layout.web.tsx` must stay free of native-only code: no SQLite/local databases, offline sync, push, pending joins or SecureStore.
- Ask for confirmation with `confirmAction` (`src/lib/confirm.ts`), never `Alert.alert`: it does nothing on react-native-web.

## Styling

Unistyles 3. On web, Unistyles compiles theme values inside `StyleSheet.create` into CSS variables, so a stylesheet cannot branch on them. Put theme-dependent choices (e.g. `theme.family === 'fresh'`) in the component, or express them as a theme token; keep stylesheets to plain token reads.

## Icons

Interface icons are [Lucide](https://lucide.dev) via the `Icon` component (`src/components/icon.tsx`), which applies the theme's colour and size and mirrors forward-pointing icons in RTL. Never import `lucide-react-native` directly: add the icon to `ICON_NAMES` (`src/components/icon-name.ts`) and to `Icon`'s map. Category icons go through `CategoryIcon` (emoji in Fresh, a Lucide glyph in Classic). Don't draw controls with emoji or Unicode characters.

## Translations

Lingui, Polish source language, catalogs in `src/locales/{pl,en}/messages.po`. Write UI copy in Polish with the macros (`const { t } = useLingui()` from `@lingui/react/macro`, `plural` from `@lingui/core/macro`), then run `pnpm i18n:extract` from the repo root and fill in the English `msgstr`s. `pnpm test` fails while any message is untranslated. Format amounts and dates with `useFormatters()` (`src/i18n/use-formatters.ts`), never by hand.

## Building and releases

Per `docs/adr/0015-local-mobile-builds-linux-only-ci.md`, native builds run **locally** on the developer's Mac, never in EAS cloud builds or GitHub Actions. EAS Update (OTA) is fine. Use `pnpm`, not npm/bun (`nodeLinker: hoisted` in `pnpm-workspace.yaml`). For a local device build: load the env file as the release scripts do (`set -a; . ./.env.production.local; set +a; export NODE_ENV=production` — `expo prebuild` does **not** read `.env*` files), then `npx expo prebuild --clean` and `npx expo run:ios --device --configuration Release` in the same shell.

**Ads (AdMob, #131).** `EXPO_PUBLIC_ADS_ENABLED=true` in the build shell builds the app with ads: `app.config.ts` adds the `react-native-google-mobile-ads` config plugin with the app IDs from `ad-config.ts`, and `react-native.config.js` lets autolinking link the native module. Unset (the default, also in `.env.example`) builds it without: no plugin, no native module, no `AD_ID` permission, exactly as before. Prebuild and the JS bundle must see the same value, and changing it needs `npx expo prebuild --clean`. Without the four `ADMOB_*` / `EXPO_PUBLIC_ADMOB_BANNER_*` IDs the build uses Google's test IDs (a production build only warns, so staging can run test ads); real IDs go in `.env.production.local`, never in the repo. Ads need a dev build; Expo Go cannot load the module. After prebuild, check the build matches the switch (prints the AdMob app ID with ads on, nothing with ads off):

```sh
grep -o 'com.google.android.gms.ads.APPLICATION_ID[^/]*' android/app/src/main/AndroidManifest.xml
grep -c Google-Mobile-Ads-SDK ios/Podfile.lock   # 0 with ads off
```

The `AD_ID` permission comes from the SDK's own manifest, so it shows only in the merged manifest (`./gradlew :app:processReleaseMainManifest`, then `app/build/intermediates/merged_manifest/release/processReleaseMainManifest/AndroidManifest.xml`). `react-native-google-mobile-ads` is on v17 with the default Android SDK; v18 makes `androidSdk: "nextgen"` the default, so review that option when upgrading.

**To release to testers (TestFlight / Play internal track) run `pnpm release:ios` and/or `pnpm release:android` from the repo root. Do not run the manual prebuild/archive/gradle/upload steps and do not improvise around a failing script: report the error.** Start with `--dry-run` to check prerequisites and see the plan.

Test builds of a new version come from its release branch (`release/X.Y.Z`, see *Release branches* in `CLAUDE.md`): check the branch out, pull, and pass `--allow-branch` to both scripts. Push the build number commits they make to the release branch; they need no PR of their own, the release PR carries them. When the release branch changes the API, production has to run it before the build: see *Testing a release branch on production* in `docs/runbook.md`.

Once a version is released in a store, record its API contract from the commit the build was made from, and commit the result: `pnpm --filter @split-pay/api contract:record 1.1.0 <commit>` (needs `pnpm db:up`). From then on CI checks that the API still serves that version (ADR-0033). Requests the app has started to send belong in `apps/api/test/contract/scenario.ts`; the recording fails when the scenario leaves a route out.

Each script: checks the tree is clean and on `main`, loads `.env.<env>.local` and `.env.release.local`, asks the store for the highest build number it already has (read-only: App Store Connect builds / every Play track; `scripts/lib/store-build-number.mjs`), sets the build number in `app.json` to max(`app.json`, store) + 1, runs `pnpm install` and `expo prebuild --clean`, checks the associated domain (iOS `applinks:` entitlement / Android auto-verified intent filter for `EXPO_PUBLIC_WEB_URL`'s host), builds, uploads, and after a successful upload commits only `app.json` (`chore(mobile): bump iOS build number to N` / `chore(mobile): bump Android versionCode to N`). iOS archives and uploads with `xcodebuild` using the App Store Connect API key; Android builds `:app:bundleRelease`, aborts unless the AAB signer matches `ANDROID_UPLOAD_CERT_SHA256`, and uploads the AAB only (no metadata) with `fastlane run upload_to_play_store` to the **internal** track. Tool output goes to `apps/mobile/build-logs/release-<platform>-<timestamp>.log` (gitignored); on failure the last 40 lines are printed. The scripts print the artifact path and build number at the end. The plan (also in `--dry-run`) shows the `app.json` value, the store maximum and the chosen number, and warns prominently when the store already has a higher version than `expo.version` and no `--version` was given. It also asks the API at `EXPO_PUBLIC_API_URL` which commit it runs (`GET /version`) and shows an **API WARNING** listing the `apps/api` / `packages/shared` commits between that commit and `HEAD`, or saying the deployed version cannot be verified (unreachable, 404, no commit). Production is deployed by hand and can lag behind `main`; a build that uses API fields production lacks crashes. Like the version warning it only warns and never stops or prompts, so non-interactive runs keep working.

| Flag | Effect |
|---|---|
| `--dry-run` | Preflight only, print the plan, change nothing (dirty tree / non-main branch only warn) |
| `--env production\|staging` | Build env file `.env.<env>.local` (default `production`). A build with the staging API shows a STAGING badge on every screen and a line in *About* (`src/lib/api-environment.ts`) |
| `--build-number N` | Set the build number to N instead of max(`app.json`, store) + 1; aborts if N is not above the store maximum |
| `--no-bump` | Keep the build number in `app.json`; aborts if it is not above the store maximum (unless `--no-upload`) |
| `--offline` | Skip the store lookup and use `app.json` + 1 (warns: the store may already have that number) |
| `--version X.Y.Z` | Also set `expo.version` |
| `--no-upload` | Build only; no upload, no commit |
| `--allow-branch` | Build from a branch other than `main` |
| `--draft` | Android only: release status `draft` (required while the Play app itself is a draft) |

Prerequisites:

- `apps/mobile/.env.production.local` (or `.env.staging.local`): `EXPO_PUBLIC_WEB_URL` (https), `EXPO_PUBLIC_API_URL`, Sentry variables (`SENTRY_AUTH_TOKEN` for source map upload). The associated domains are generated from `EXPO_PUBLIC_WEB_URL` at prebuild time.
- `apps/mobile/.env.release.local`, from `.env.release.example`: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_PATH` (App Store Connect API key `.p8`), `PLAY_SERVICE_ACCOUNT_JSON` (Google service account with release access), `ANDROID_UPLOAD_CERT_SHA256` (upload certificate fingerprint, `keytool -list -v -keystore <upload.jks>`).
- Env files are looked up in this checkout's `apps/mobile` first, then in the main checkout's (first entry of `git worktree list`), so worktrees need no copies.
- Android: the Play **upload key** in `~/.gradle/gradle.properties` (absolute paths, no `~`); `withUploadKeySigning` in `app.config.ts` makes the generated `build.gradle` read it, and without it release builds silently fall back to the debug key:

  ```properties
  TABWICK_UPLOAD_STORE_FILE=/Users/<you>/keys/tabwick-upload.jks
  TABWICK_UPLOAD_STORE_PASSWORD=…
  TABWICK_UPLOAD_KEY_ALIAS=upload
  TABWICK_UPLOAD_KEY_PASSWORD=…   # same as the store password for a PKCS12 keystore
  ```

- Tools: Xcode (`xcodebuild`), Java 17, `fastlane`, Node and pnpm. iOS signing is automatic for team `8A9ZJPAGY8`; `ITSAppUsesNonExemptEncryption: false` in `app.json` skips the export compliance question.

Troubleshooting:

- *working tree is not clean* / *not main*: commit or discard first, so the build matches a commit. Use `--allow-branch` for a release branch, or when asked to ship another branch.
- *not found in … or …*: an env file is missing from both checkouts; create it from the example or ask the user.
- *no applinks:* / *no auto-verified intent filter*: `EXPO_PUBLIC_WEB_URL` in the build env file is wrong; group links would open in the browser.
- *bundle is signed by …, not the upload key*: the Gradle properties are missing or point to another keystore (debug key fallback). Play would reject it.
- *Unicode Normalization not appropriate for ASCII-8BIT* from CocoaPods, then *`ios/Tabwick.xcworkspace` does not exist*: the shell has no UTF-8 locale (typical for an agent's shell). Run the same script with `LANG=C.UTF-8`.
- *not above the store's highest build*: the store already has that number; omit `--build-number` / `--no-bump` and let the script pick the next one.
- *could not read the highest build number from the store*: check `ASC_*` / `PLAY_SERVICE_ACCOUNT_JSON` (the Play service account needs access to the app). `--offline` skips the lookup, but only use it when the stores are unreachable and you know the next free number.
- *VERSION WARNING*: the store has a higher version than `expo.version`; pass `--version` unless the user wants the lower one.
- *API WARNING*: the production API is behind this build on API code, or its commit cannot be verified. Stop and tell the user before building: the production API has to be deployed first (`docs/runbook.md`, *Deploys*) unless they confirm the app does not need the listed changes.
- A failure after a successful upload but before the commit: commit `apps/mobile/app.json` yourself with the message above, so the number is never reused.
- Builds show up in TestFlight after Apple processes them (5-30 minutes). With `--draft`, roll the release out to internal testers in Play Console.

Upload to Google Play's internal track with fastlane and a Play service account key. Keep the JSON key outside the repo (e.g. in `~/.private_keys/`); the service account is invited in Play Console → Users and permissions with "Release apps to testing tracks" and "Manage store presence".

```sh
fastlane supply --json_key ~/.private_keys/<service-account>.json --package_name app.tabwick \
  --aab android/app/build/outputs/bundle/release/app-release.aab --track internal --release_status completed \
  --skip_upload_metadata --skip_upload_images --skip_upload_screenshots --skip_upload_changelogs
```

Play rejects a `versionCode` it has already seen, so bump it for every upload. The Play Developer API cannot create the app or upload its very first bundle (do that in Play Console), and App content (Data safety, content rating, target audience, app access, ads) is set only in Play Console. Store listings: `store/README.md`.

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

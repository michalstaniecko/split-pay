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
- Docs: https://docs.expo.dev/router/introduction.md

## Styling

Unistyles 3. On web, Unistyles compiles theme values inside `StyleSheet.create` into CSS variables, so a stylesheet cannot branch on them. Put theme-dependent choices (e.g. `theme.family === 'fresh'`) in the component, or express them as a theme token; keep stylesheets to plain token reads.

## Icons

Interface icons are [Lucide](https://lucide.dev) via the `Icon` component (`src/components/icon.tsx`), which applies the theme's colour and size and mirrors forward-pointing icons in RTL. Never import `lucide-react-native` directly: add the icon to `ICON_NAMES` (`src/components/icon-name.ts`) and to `Icon`'s map. Category icons go through `CategoryIcon` (emoji in Fresh, a Lucide glyph in Classic). Don't draw controls with emoji or Unicode characters.

## Translations

Lingui, Polish source language, catalogs in `src/locales/{pl,en}/messages.po`. Write UI copy in Polish with the macros (`const { t } = useLingui()` from `@lingui/react/macro`, `plural` from `@lingui/core/macro`), then run `pnpm i18n:extract` from the repo root and fill in the English `msgstr`s. `pnpm test` fails while any message is untranslated. Format amounts and dates with `useFormatters()` (`src/i18n/use-formatters.ts`), never by hand.

## Building

Per `docs/adr/0015-local-mobile-builds-linux-only-ci.md`, native builds run **locally** on the developer's Mac (`npx expo run:ios|android`, or `npx eas-cli@latest build --local`), never in EAS cloud builds or GitHub Actions. EAS Update (OTA) is fine. Use `pnpm`, not npm/bun — this app lives in a pnpm monorepo (`nodeLinker: hoisted` in `pnpm-workspace.yaml`).

Release builds take their environment from the gitignored `.env.production.local` (production, `tabwick.app`; keep staging values in `.env.staging.local` and copy them over to build for staging). `expo prebuild` does **not** read `.env*` files, even with `NODE_ENV=production`, and the associated domains are generated from `EXPO_PUBLIC_WEB_URL` at prebuild time. Load the file into the shell first and check the result:

```sh
cd apps/mobile
set -a; . ./.env.production.local; set +a; export NODE_ENV=production
npx expo prebuild --clean
grep -A3 associated-domains ios/Tabwick/Tabwick.entitlements                  # applinks:tabwick.app
grep -A6 'autoVerify' android/app/src/main/AndroidManifest.xml | grep host # tabwick.app
npx expo run:ios --device --configuration Release                         # same shell
```

Without this the build still succeeds, but has no `applinks:` entitlement and no verified `/g/*` intent filter, so group links open in the browser instead of the app.

To ship to TestFlight, bump `ios.buildNumber` in `app.json` first (App Store Connect rejects a build number it has already seen for the version), prebuild as above, then archive and upload with Xcode's signed-in account (team `8A9ZJPAGY8`) from the same shell:

```sh
xcodebuild -workspace ios/Tabwick.xcworkspace -scheme Tabwick -configuration Release \
  -destination 'generic/platform=iOS' -archivePath /tmp/Tabwick.xcarchive -allowProvisioningUpdates archive
xcodebuild -exportArchive -archivePath /tmp/Tabwick.xcarchive -exportOptionsPlist ExportOptions.plist \
  -exportPath /tmp/tabwick-export -allowProvisioningUpdates   # "Upload succeeded" = in App Store Connect
```

`ExportOptions.plist` (keep it outside the repo): `method` `app-store-connect`, `destination` `upload`, `teamID` `8A9ZJPAGY8`, `signingStyle` `automatic`. `ITSAppUsesNonExemptEncryption: false` in `app.json` skips the export compliance question.

Android release builds are signed with the Play **upload key** (Play App Signing holds the app signing key). `app.config.ts` (`withUploadKeySigning`) makes the generated `build.gradle` read it from Gradle properties, so the keystore and passwords never enter the repo. Put them in `~/.gradle/gradle.properties` (absolute path, no `~`):

```properties
TABWICK_UPLOAD_STORE_FILE=/Users/<you>/keys/tabwick-upload.jks
TABWICK_UPLOAD_STORE_PASSWORD=…
TABWICK_UPLOAD_KEY_ALIAS=upload
TABWICK_UPLOAD_KEY_PASSWORD=…   # same as the store password for a PKCS12 keystore
```

Without `TABWICK_UPLOAD_STORE_FILE` release builds fall back to the debug key, which Play rejects. Prebuild as above, bump `android.versionCode` for every upload after the first, then build the bundle and check its signer:

```sh
(cd android && ./gradlew :app:bundleRelease)          # android/app/build/outputs/bundle/release/app-release.aab
keytool -printcert -jarfile android/app/build/outputs/bundle/release/app-release.aab | grep SHA256   # the upload key
```

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

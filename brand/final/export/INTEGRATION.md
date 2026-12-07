# Wiring the Tabwick export into the apps

This maps each file in `brand/final/export/` to the place where `apps/mobile` and `apps/website` use it. Paths on the left are relative to `brand/final/export/`; paths on the right are relative to the app folder. Nothing in `apps/` has been changed yet. The current files there are the Expo template placeholders, so overwriting them is safe.

Native icon and splash changes need a new native build (`expo prebuild` / EAS build). An OTA/JS update won't pick them up.

## apps/mobile (Expo, `app.json`)

| Export file | Copy to | `app.json` key → value |
|---|---|---|
| `ios/icon-light-1024.png` | `assets/images/icon.png` | `expo.icon` → `./assets/images/icon.png` (unchanged path; 1024, opaque) |
| `ios/Tabwick.icon/` (whole folder) | `assets/tabwick.icon/` (then delete `assets/expo.icon/`) | `expo.ios.icon` → `./assets/tabwick.icon` |
| `android/adaptive-foreground.png` | `assets/images/android-icon-foreground.png` | `expo.android.adaptiveIcon.foregroundImage` (unchanged path) |
| `android/adaptive-background.png` | `assets/images/android-icon-background.png` | `expo.android.adaptiveIcon.backgroundImage` (unchanged path) |
| — | — | `expo.android.adaptiveIcon.backgroundColor` → `#7C3AED` (replaces template `#E6F4FE`) |
| `android/adaptive-monochrome.png` | `assets/images/android-icon-monochrome.png` | `expo.android.adaptiveIcon.monochromeImage` (unchanged path) |
| `android/legacy-icon-1024.png` | `assets/images/android-icon-legacy.png` | optional: add `expo.android.icon` → `./assets/images/android-icon-legacy.png` (otherwise Expo falls back to `expo.icon`, a square) |
| `splash/splash-lockup.png` | `assets/images/splash-lockup.png` | `expo-splash-screen` plugin: `image` and `dark.image` → `./assets/images/splash-lockup.png`, `imageWidth: 188` (at most 192 so Android 12+'s 192 dp circular mask keeps the whole lockup), `backgroundColor` → `#7C3AED`, `dark.backgroundColor` → `#110A22`. Symbol over the name, so the splash says which app is opening. (`splash/splash-icon.png`, the symbol alone at `imageWidth: 76`, was the first splash.) |
| `logo/png/tabwick-horizontal-{colour,reversed}{,@2x,@3x}.png` | `assets/images/logo-{colour,reversed}{,@2x,@3x}.png` | In-app logo on the sign-in screen (`src/components/app-logo.tsx`): colour on light themes, reversed on dark |
| `web/favicon-48.png` | `assets/images/favicon.png` | `expo.web.favicon` (unchanged path) |

Notes:

- **iOS icon, alternative to `Tabwick.icon`.** If the Icon Composer document causes problems in the build, use the flat set instead: copy `ios/icon-{light,dark,tinted}-1024.png` to `assets/images/ios-icon-{light,dark,tinted}.png` and set `expo.ios.icon` → `{ "light": "./assets/images/ios-icon-light.png", "dark": "./assets/images/ios-icon-dark.png", "tinted": "./assets/images/ios-icon-tinted.png" }`. `Tabwick.icon` was validated with Xcode's `ictool` (renditions in `../proof/export/ios-icon-composer-renditions.png`). Open it once in Icon Composer to confirm before release.
- **Android adaptive.** All three layers are 1024 px on the 108 dp canvas. The glyph is 48 dp wide and stays inside the 66 dp safe circle (max 32.93 dp from the centre). `android/res/` holds the same layers as vector drawables plus `mipmap-anydpi-v26/ic_launcher*.xml`. You only need them if the native `android/` project is ever committed (no CNG). Expo generates its own from the PNGs.
- **Expo web.** `expo.web.favicon` takes one PNG. For the full favicon set in the web export (`tabwick.app/g/*`; `tabwick.app` is a placeholder until the domain is registered), copy everything in `web/` (no `src/`) into `apps/mobile/public/` and add the `<link>` tags below to `app/+html.tsx`.

## apps/website (Astro)

| Export file | Copy to | Used by |
|---|---|---|
| `web/favicon.ico` | `public/favicon.ico` | `<link rel="icon" href="/favicon.ico" sizes="32x32">` |
| `web/favicon.svg` | `public/favicon.svg` | `<link rel="icon" href="/favicon.svg" type="image/svg+xml">` |
| `web/favicon-32.png` | `public/favicon.png` (replaces the placeholder) | Only if `/favicon.png` must keep working. Otherwise delete it and the current `<link rel="icon" type="image/png" href="/favicon.png">` in `src/layouts/Base.astro` |
| `web/apple-touch-icon.png` | `public/apple-touch-icon.png` | `<link rel="apple-touch-icon" href="/apple-touch-icon.png">` |
| `web/icon-192.png`, `web/icon-512.png`, `web/icon-maskable-512.png`, `web/icon-monochrome-512.png` | `public/` (same names) | listed in `site.webmanifest` |
| `web/site.webmanifest` | `public/site.webmanifest` | `<link rel="manifest" href="/site.webmanifest">` |
| `website/og-en.png` | `public/og.png` (replaces the placeholder) | `ogImage` in `src/layouts/Base.astro` (EN pages). Both OG images carry the domain line `tabwick.app`, a placeholder: rerun `export.py --domain <real domain>` before shipping them |
| `website/og-pl.png` | `public/og-pl.png` | PL pages. Needs a change in `Base.astro`: `new URL(locale === 'pl' ? '/og-pl.png' : '/og.png', site)` |
| `website/logo-colour.svg` | `public/logo.svg` (or `src/assets/`) | Header: replace the text link `<a class="brand">…</a>` with `<img src="/logo.svg" alt="Tabwick" height="32">` inside the link. Minimum 20 px tall; below that use the symbol (`../guidelines.md`, Minimum sizes) |
| `website/logo-reversed.svg` | `public/logo-dark.svg` | Only if the site gets a dark theme (`<picture>` with `prefers-color-scheme: dark`) |

Head tags for `src/layouts/Base.astro`, replacing the current icon link:

```html
<link rel="icon" href="/favicon.ico" sizes="32x32" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />
<meta name="theme-color" content="#7C3AED" />
```

`favicon.svg` holds three drawings and picks one by its rendered size, using media queries inside the SVG: the 16 px pixel drawing below 24 px, the 32 px drawing up to 39 px, and the master symbol from 40 px. Dark browser themes get the pale frame and lime block. This was checked in headless Chrome at 16/20/32/48/64 px, light and dark, at 1× and 2×. `favicon.ico` has no dark variant, so dark tabs that use it show violet.

## Store listings and social (manual uploads)

| File | Where |
|---|---|
| `android/play-store-512.png` | Play Console → Store listing → App icon (512, opaque, Play adds the mask) |
| `android/play-feature-graphic-1024x500.png` | Play Console → Store listing → Feature graphic |
| `ios/icon-light-1024.png` | App Store Connect takes it from the build; no separate upload |
| `social/avatar-1024.png` / `avatar-400.png` | Profile pictures (safe for circular crops) |

## Not in the export

- **Print:** out of scope. Use `logo/tabwick-*-black.svg` for one-colour reproduction.
- **Logo SVGs for in-app use** (for example an About screen): `logo/tabwick-horizontal-colour.svg` (light theme) and `logo/tabwick-horizontal-reversed.svg` (dark theme). Below 20 px tall (tab bars, list rows, notification icons) use `logo/tabwick-symbol-*.svg` instead: the lockups have a minimum size (`../guidelines.md`). Render them with `react-native-svg`, or use the `logo/png/` 1×/2×/3× set as `@2x`/`@3x` image assets.

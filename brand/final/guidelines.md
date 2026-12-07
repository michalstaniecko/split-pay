# Tabwick logo guidelines

Masters are in `master/` and come from `source/kwitz.py` (symbol, app icon, favicon) followed by `source/tabwick.py` (wordmark and lockups). Ready-to-use files for every platform are in `export/` and come from `source/export.py` (see [Exported files](#exported-files)). Each file's viewBox is its **trim box**: the artwork's ink bounds, with no padding. Set the size you want, then add the clear space below in your layout.

## Variants

| Variant | Files | Use |
|---|---|---|
| L1 horizontal lockup (primary) | `lockup-horizontal{,-colour,-reversed,-white}.svg` | Default: site header, documents, store listing |
| L3 stacked lockup | `lockup-stacked{...}.svg` | Square or tall spaces (splash, social cards) |
| L4 badge lockup | `lockup-badge{...}.svg` | Next to app-store badges and app UI, where the app icon should appear |
| Wordmark | `wordmark{...}.svg` | When the symbol is already on screen, and the space allows its minimum size |
| Symbol | `symbol{...}.svg` | Avatars, social, in-app marks, and every place below the lockups' minimum sizes |
| App icon | `app-icon.svg` | Base for the platform icons (exported separately) |
| Favicon / app-icon glyph | `favicon.svg`; pixel drawings in `export/logo/tabwick-favicon-{16,32}-*.svg` | Browser tabs, tiny UI and anything under 24 px. The 16 and 32 px versions are separate pixel-grid drawings, not the symbol scaled down |

Colourways:

- `-colour`: violet symbol and i-dot with ink text, for light backgrounds.
- `-reversed`: white frame and text with a lime block and i-dot, for dark and violet backgrounds.
- No suffix: one colour, `currentColor` (black by default; set the CSS `color` to recolour it).
- `-white`: one colour, `currentColor` with `color="#FFFFFF"` on the root.

In `export/logo/` the same four colourways are named `colour`, `black` (the one-colour file), `white` and `reversed` (the dark-mode version). In the badge's one-colour files (`black`, `white`) the glyph is knocked out of the tile.

The white shapes in `-reversed` and `-white` are 0.75 units thinner per side, to offset irradiation on dark backgrounds. Do not use them on light backgrounds.

## Clear space

**G = the width of the symbol's top opening, as drawn in that file** (0.41 × the symbol's height). Keep G free on all four sides of the trim box. See `clear-space.png`.

- Symbol: G = 0.41 × symbol height.
- L1: G = 0.45 × cap height (the L1 symbol is 1.1 × cap height).
- L3: G = 0.61 × cap height.
- L4 and the app icon: G = 0.22 × the tile side.

The i-dot is part of the trim box. Align lockups to neighbours by the cap band (the T's top, which is also the block-dot's top, and the baseline), not by the trim box.

## Minimum sizes

The block-dot on the i is the wordmark's signature, and it is the first detail to go at small sizes. **Below the size where the dot still reads, a lockup or the wordmark gives way to the symbol alone.** Favicons and tiny UI (tab bars, list rows, notification icons) always use the symbol or the pixel favicons, never a lockup.

Heights are trim-box heights in CSS px, read from `proof/tabwick-sizes.png` (native renders on white and on `#110A22`). At 16 px the dot shrinks to a faint speck and the i reads as a dotless stem; from 20 px it is a distinct accent dot.

| Variant | Minimum | Below that |
|---|---|---|
| Wordmark | 20 px tall | Use the symbol |
| L1 horizontal | 20 px tall (cap ≈ 18 px) | Use the symbol |
| L4 badge | 24 px tall (same word height as L1 at 20 px) | Use the symbol or the app icon |
| L3 stacked | 56 px tall (the word is about a third of the height) | Use the symbol |
| Symbol | 24 px | Use the pixel favicons (16 / 32 px) |
| Favicon 16 / 32 | exactly 16 / 32 px (or whole multiples) | They are pixel drawings; at other sizes use the symbol |

Use the SVGs on the web; where a PNG is needed, ship the 1×/2×/3× set from `export/logo/png/` (every 1× height there is above these minimums).

## Colours

| Name | HEX | RGB | Approved backgrounds (WCAG 2 contrast) |
|---|---|---|---|
| Violet | `#7C3AED` | 124 58 237 | white 5.70:1, `#FAF8FF` 5.4:1 |
| Lime | `#C6F432` | 198 244 50 | `#110A22` 15.0:1, violet 4.45:1 (app icon). Never on white (1.3:1) |
| Ink | `#1A1033` | 26 16 51 | white 18.0:1 |
| White | `#FFFFFF` | 255 255 255 | `#110A22` 19.3:1, violet 5.70:1 |
| Pale (favicon, dark tabs) | `#F4F0FF` | 244 240 255 | dark tab `#35363A` 10.8:1 (the lime block there: 9.4:1) |
| Night (dark icon, dark splash) | `#110A22` | 17 10 34 | Background only: pale frame 17.2:1, lime block 15.0:1 |

## Typeface and licence

The wordmark is set in **Saira** (Omnibus-Type; "Copyright 2020 The Saira Project Authors"), SIL Open Font License 1.1, no Reserved Font Name, from `github.com/google/fonts` commit `4662aa00aa3cbe69de11428b65ead922c2ab9683`, `ofl/saira/` (`source/fetch_fonts.py` downloads it and checks its SHA-256). Setting: wdth 100, wght 480, plus the optical kerning and the block-dot in `source/tabwick.py`. The delivered files hold outlines only; no font file is in the repo or in any export. The Open Graph taglines and the domain line are set in the same family (wdth 100, wght 500 and 560), also outlined. Supporting UI and web text uses the system font stack; Saira is not a brand text face.

## Misuse

1. Don't stretch, squash or rotate the logo. The only tilt belongs to the block and the i-dot.
2. Don't recolour it outside the colourways above. In particular, never put lime on white, and never use a gradient.
3. Don't add effects: shadows, outlines, glows or blur.
4. Don't place the colour version on a busy photo or on a mid-tone. Use `-reversed` or `-white` on a calm area.
5. Don't re-typeset "Tabwick" in a font, even Saira. The wordmark is kerned and has a custom i-dot; always use the outlined files.
6. Don't change the space between the symbol and the wordmark, or rearrange the lockups.

## Exported files

All from `python source/export.py <fonts-dir> . --strings <apps/website/src/i18n/strings.ts> [--domain tabwick.app] --svgo "npx svgo" --proof <proof_sheet.py> --ictool <ictool>` (see `../provenance.md`; step-by-step rebuild, pinned Python deps and the font download: `../README.md`). Wiring into the apps: `export/INTEGRATION.md`.

| Folder | Contents |
|---|---|
| `export/logo/` | `tabwick-{horizontal,stacked,badge,wordmark,symbol,favicon-16,favicon-32}-{colour,black,white,reversed}.svg`, and `png/` with 1×, `@2x`, `@3x` of each (1× heights: horizontal 40, stacked 128, badge 48, wordmark 32, symbol 48, favicons 16 / 32 px) |
| `export/ios/` | `icon-{light,dark,tinted}-1024.png` (opaque) and their SVGs; `Tabwick.icon` (Icon Composer: violet fill, frame and block layers, dark appearance) |
| `export/android/` | `adaptive-{foreground,background,monochrome}.png` (1024, 108 dp canvas, glyph 48 dp inside the 66 dp safe circle), `res/` vector drawables, `legacy-icon-1024.png`, `play-store-512.png`, `play-feature-graphic-1024x500.png`; SVG sources in `src/` |
| `export/splash/` | `splash-lockup.svg/.png` (the app's splash): reversed L3 stacked lockup centred on a 1024 square, its trim box inside the inscribed circle so Android 12+'s circular splash mask keeps it whole (`source/splash.py`); `splash-icon.svg/.png`: reversed symbol alone. Both for violet (light) and `#110A22` (dark) splash backgrounds |
| `export/web/` | `favicon.ico` (16/32/48, the 16 and 32 are the pixel drawings), `favicon.svg` (16 / 32 / master drawing chosen by size, dark-scheme colours), `favicon-{16,32,48}.png`, `apple-touch-icon.png`, `icon-{192,512}.png`, `icon-maskable-512.png`, `icon-monochrome-512.png`, `site.webmanifest`; sources in `src/` |
| `export/website/` | `og-en.png`, `og-pl.png` (1200×630: reversed L1 on violet, the website's EN / PL pitch from `apps/website/src/i18n/strings.ts`, and the domain `tabwick.app`, a placeholder until the real domain is registered), `logo-{colour,reversed}.svg` (header lockups) |
| `export/social/` | `avatar-{400,1024}.png` (safe for circular crops) |
| `proof/export/` | Proof sheets of every exported icon, and the Icon Composer renditions |

Print is out of scope: use the `black` or `white` SVGs for one-colour reproduction; ask for a vector PDF if print comes up.

## File index

- `master/`: the current masters (this document).
- `export/`: the delivered files (above). `export/INTEGRATION.md` maps them to the app and website.
- `proof/`: proof sheets and native PNGs; `proof/export/` for the exported icons.
- `mockups/tabwick-mockups.png`: header, home screen, browser tab and avatar (`tabwick.app` and `@tabwickapp` are placeholders).
- `clear-space.png`: the clear-space diagram.
- `archive/`: superseded versions (`-v1` … `-v6`, and the Kwitz and Rimbli wordmarks in `archive/kwitz/` and `archive/rimbli/`). Do not export from it.
- `variations/`, `wordmark-options/`, `colourways/`: explorations, not for use.
- `source/kwitz.py` then `source/tabwick.py`: generators. Rebuild with `python source/kwitz.py <fonts-dir> master && python source/tabwick.py <fonts-dir> master`; `source/sizes.py` writes `proof/tabwick-sizes.png`. (`kwitz.py` keeps its historical name: it holds the shared symbol geometry.)

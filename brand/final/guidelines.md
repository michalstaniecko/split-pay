# Kwitz logo guidelines (v7)

All files are in `master/` and come from `source/kwitz.py`. Each file's viewBox is its **trim box**: the artwork's ink bounds, with no padding. Set the size you want, then add the clear space below in your layout.

## Variants

| Variant | Files | Use |
|---|---|---|
| L1 horizontal lockup (primary) | `lockup-horizontal{,-colour,-reversed,-white}.svg` | Default: site header, documents, store listing |
| L3 stacked lockup | `lockup-stacked{...}.svg` | Square or tall spaces (splash, social cards) |
| L4 badge lockup | `lockup-badge-{colour,reversed}.svg` | Next to app-store badges and app UI, where the app icon should appear |
| Wordmark | `wordmark{...}.svg` | When the symbol is already on screen |
| Symbol | `symbol{...}.svg` | Avatars, social, in-app marks |
| App icon | `app-icon.svg` | Base for the platform icons (exported separately) |
| Favicon | `favicon.svg` | Browser tabs, ≥ 48 px and high-DPI. Pixel-drawn 16/32 px versions come with the export step |

Colourways:

- `-colour`: violet symbol and i-dot with ink text, for light backgrounds.
- `-reversed`: white frame and text with a lime block and i-dot, for dark and violet backgrounds.
- No suffix: one colour, `currentColor` (black by default; set the CSS `color` to recolour it).
- `-white`: one colour, `currentColor` with `color="#FFFFFF"` on the root.

The white shapes in `-reversed` and `-white` are 0.75 units thinner per side, to offset irradiation on dark backgrounds. Do not use them on light backgrounds.

## Clear space

**G = the width of the symbol's top opening, as drawn in that file** (0.41 × the symbol's height). Keep G free on all four sides of the trim box. See `clear-space.png`.

- Symbol: G = 0.41 × symbol height.
- L1: G = 0.45 × cap height (the L1 symbol is 1.1 × cap height).
- L3: G = 0.61 × cap height.
- L4 and the app icon: G = 0.22 × the tile side.

The i-dot is part of the trim box. Align lockups to neighbours by the cap band (the K's top and the baseline), not by the trim box.

## Minimum sizes

Heights are trim-box heights in CSS px. They were tested on the v7 masters, on white and on `#110A22`.

| Variant | Minimum | Below that |
|---|---|---|
| L1 | 24 px tall (cap ≈ 22 px) | Use the symbol |
| L3 | 64 px tall | Use L1 |
| L4 | 32 px tall | Use L1 |
| Symbol | 24 px | Use the pixel favicons (16 / 32 px) |

## Colours

| Name | HEX | RGB | Approved backgrounds (WCAG 2 contrast) |
|---|---|---|---|
| Violet | `#7C3AED` | 124 58 237 | white 5.70:1, `#FAF8FF` 5.4:1 |
| Lime | `#C6F432` | 198 244 50 | `#110A22` 15.0:1, violet 4.45:1 (app icon). Never on white (1.3:1) |
| Ink | `#1A1033` | 26 16 51 | white 18.0:1 |
| White | `#FFFFFF` | 255 255 255 | `#110A22` 19.3:1, violet 5.70:1 |
| Pale (favicon, dark tabs) | `#F4F0FF` | 244 240 255 | dark tab `#35363A` 10.8:1 (the lime block there: 9.4:1) |

## Misuse

1. Don't stretch, squash or rotate the logo. The only tilt belongs to the block and the i-dot.
2. Don't recolour it outside the colourways above. In particular, never put lime on white, and never use a gradient.
3. Don't add effects: shadows, outlines, glows or blur.
4. Don't place the colour version on a busy photo or on a mid-tone. Use `-reversed` or `-white` on a calm area.
5. Don't re-typeset "Kwitz" in a font, even Bricolage Grotesque. The wordmark is kerned and has a custom i-dot; always use the outlined files.
6. Don't change the space between the symbol and the wordmark, or rearrange the lockups.

## File index

- `master/`: the current masters (this document).
- `proof/`: proof sheets and native PNGs.
- `mockups/kwitz-mockups.png`: header, home screen, browser tab and avatar.
- `clear-space.png`: the clear-space diagram.
- `archive/`: superseded versions (`-v1` … `-v6`). Do not export from it.
- `variations/`, `wordmark-options/`, `colourways/`: explorations, not for use.
- `source/kwitz.py`: generator. Rebuild with `python source/kwitz.py <fonts-dir> master`.

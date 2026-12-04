# Kwitz logo provenance

Steps 4–5 of the logo-design process: construction and proof loop. Input: `brief.md`, and the human's pick from the gallery: symbol `concepts/b-05-last-link.svg` + wordmark `concepts/a-07-wordmark-w-cross.svg`, combined into a combination mark (symbol = app icon, symbol + wordmark = lockup).

## Route

Hand-coded SVG. No image model, no font file. Geometry is written as integer construction points in Python (`final/source/*.py`) and turned into filled outlines with skia-pathops (stroke → outline, boolean union/difference), so every master is plain `<path fill>` with no strokes, no `<text>` and no font dependency. Rendered with `resvg`; judged only from the renders.

Rebuild: `python final/source/final.py final/master` (needs `skia-pathops`). `build.py <dir> -vN '<json params>'` regenerates any numbered version.

## Construction

One grid for everything: the 240-unit symbol box. The lockup puts symbol and wordmark on that grid at the same scale, so they share the pen without any scaling.

- **Pen:** stroke 32 for verticals and diagonals, 30 for horizontals (optical correction: horizontals look heavier at equal width). Round caps and joins, so the only stroke radius is 16 (half the pen).
- **Radii:** 16 (loop outer corners = the wordmark's round joins and caps) and 8 (block corners). Inner loop corners are sharp, as in the concept.
- **Symbol:** loop outer box 32..208 (176 square), verticals 32 thick, horizontals 30 thick; bottom gap 64 wide, centred, flat ends. Block 60 × 60, rotated −15°, centred at (120, 136), so it hangs just above the gap it fits (60 < 64).
- **Wordmark:** custom monoline lettering. Cap height 32..208 (visual, = symbol height), x-height top 79/80, baseline 208/209 (round caps overshoot the flat bars by 1). K stem + arm meeting the stem at 138 + leg branching from the arm. **w** = two v's whose inner arms cross at mid x-height: outer arms 56 wide, central X 80 wide, so the X's counters stay open. i dot r = 18 (slightly larger than the pen, optical), 15 clear of the stem. t ascender 14 below cap height, crossbar 28 left / 40 right. z is one polyline at 30 (horizontal-dominant letter), bottom bar 4 longer than the top.
- **Spacing (sidebearings between outlines):** K–w 12 (diagonal against diagonal), w–i 30, i–t 30, t–z 24. Lockup gap symbol → K: 64 (2 pens). Stacked: symbol centred, 48 above the i dot.
- **Spelling:** checked in every render: K-w-i-t-z, capital K, lowercase witz.

## Colour

Violet `#7C3AED`, lime `#C6F432`, ink `#1A1033` (Fresh theme tokens). Violet + lime is what the brand already uses and is absent from a category dominated by money-green and fintech blue. Flat only; no gradient anywhere (none was needed).

| Colourway | Loop | Block | Wordmark | Use |
|---|---|---|---|---|
| `*-colour` | violet | violet | ink | light backgrounds (violet on white 5.7:1) |
| `*-reversed` | white | lime | white | dark and violet backgrounds (lime on violet 4.4:1) |
| `*` (no suffix) | black | black | black | one-colour |
| `*-white` | white | white | white | one-colour reversed |
| `app-icon.svg` | white | lime | — | full-bleed violet, glyph 54 % of canvas |
| `favicon.svg` | violet / `#A78BFA` | same | — | tight crop, dark-mode colour via `prefers-color-scheme` |

Lime is never used on white (≈1.3:1); the light colourway is violet-only.

## Versions

Earlier versions are kept as `final/master/*-vN.svg` with proof sheets in `final/proof/`.

| Version | Edit | Fixed |
|---|---|---|
| explore (scratch) | round vs flat gap ends; block size/angle | Round caps on the gap read as little feet; flat ends kept, as in the concept. Block 60 / gap 64 chosen. |
| v1 | Rebuild of b-05 + a-07 on one grid, pen 32/30, block r 16, block dipping into the gap; w with equal 64 spacing | — (baseline) |
| v2 | Block corner radius 16 → 8 | At 32 px the block read as a round dot (the concept's old failure). |
| v3 | Block raised from y 154 to 136, clear of the gap ends | At 32 px the block merged with the gap ends and the gap closed. |
| v4 | w: outer arms 56, central X 80 (was 64/64); K–w kerning 18 → 12 | The w-cross was faint at lockup sizes; a wider X keeps its counters open. Symbol unchanged (v4 symbol = v3). |
| app-icon v1 → final | Glyph 62 % → 54 % of the canvas | In the round avatar mockup the loop corners nearly touched the circle. |

Final masters (`symbol.svg`, `wordmark.svg`, `lockup-horizontal.svg`, `lockup-stacked.svg` and colourways) are byte-identical to the v4 geometry.

## Proof results (final)

Sheets: `final/proof/symbol-proof.png`, `lockup-horizontal-proof.png`, `lockup-stacked-proof.png`, `app-icon-proof.png`, `favicon-proof.png`, `lineup-mono.png`. Mockups: `final/mockups/kwitz-mockups.png`.

| Test | Result | Notes |
|---|---|---|
| Sizes | Pass | Symbol: gap and block separate at 32 px; 16 px is a square with a notch and a dot, recognisable. Favicon (tight crop) keeps loop, gap and block at 16 px. Lockup: w-cross reads from about 32 px lockup height; at 20–24 px the w reads as a plain w (legible, the cross is lost). Below ~28 px height, or for square slots, use the symbol. |
| Contexts | Pass | Black master on white/grey/violet; on black use `-white`/`-reversed` (checked in the mono row and the dark site header mockup). Colour lockup on `#FAF8FF`, reversed on `#110A22`. |
| Mono | Pass | Black and white silhouettes are the same mark; block and loop never touch, nothing merges. |
| Blur | Pass | At σ 6 the loop, its bottom gap and the block are still separate; at σ 10 a square ring with a centre dot. |
| Masks | Pass | Symbol sits well inside the red 66 dp and yellow 40 % circles. App icon (54 %) clears the iOS rounded square and the round avatar. Note for step 6: an Android adaptive foreground needs the glyph at ≤ ~44 % of the 108 dp canvas, because the square's corners must stay inside the 66 dp circle. |
| Line-up | Provisional pass | Against hand-drawn stand-in silhouettes (`final/proof/lineup-stand-ins/`, drawn from memory: Splitwise, Tricount, Cash App, Venmo, Settle Up, Splid, PayPal, Revolut), the open square with a tilted block is the only non-letter, non-triangle, non-tile shape. Re-run with the real competitor marks before the trademark step. |
| Memory | Pass | "A thick rounded square with a gap at the bottom and a tilted square block hanging above it" — drawable after a glance. |
| Culture | Pass, one watch item | No currency, receipt, tick, arrow or question-mark cues; nothing offensive in PL/EN/DE. Watch item: the block could be read as falling *out* through the gap (leaving / "quitting") rather than dropping in to close the loop; the brief wants "even/settled". Its position above the gap and the "last link" story make the closing read the primary one, but a human should judge. |

## Typeface and licence

No typeface was used. The wordmark is custom lettering drawn for Kwitz from stroked line segments (`final/source/word.py`), owned with the rest of the project. No font licence applies; there is nothing to embed.

## Open issues

- Human sign-off on the direction and on the falling-out/dropping-in reading of the block.
- Line-up with real competitor marks (stand-ins only so far).
- Step 6: Android adaptive foreground (glyph ≤ ~44 %), monochrome layer, iOS layered icon, OG image, PNG/ICO exports.
- Minimum sizes to put in the guidelines: lockup ≥ 28 px tall, favicon crop for ≤ 32 px.

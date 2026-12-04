# Kwitz logo provenance

Steps 4–5 of the logo-design process: construction and proof loop. Input: `brief.md`, and the human's pick from the gallery: symbol `concepts/b-05-last-link.svg` + wordmark `concepts/a-07-wordmark-w-cross.svg`, combined into a combination mark (symbol = app icon, symbol + wordmark = lockup).

## Route

Hand-coded SVG. No image model, no font file. Geometry is written as integer construction points in Python (`final/source/*.py`) and turned into filled outlines with skia-pathops (stroke → outline, boolean union/difference), so every master is plain `<path fill>` with no strokes, no `<text>` and no font dependency. Rendered with `resvg`; judged only from the renders.

Rebuild: `python final/source/final.py final/master` (needs `skia-pathops`). `build.py <dir> -vN '<json params>'` regenerates any numbered version. Wordmark round 2: `python final/source/opts.py final/wordmark-options` (also needs Pillow and `resvg`).

## Construction

One grid for everything: the 240-unit symbol box. The lockup puts symbol and wordmark on that grid at the same scale, so they share the pen without any scaling.

- **Pen:** stroke 32 for verticals and diagonals, 30 for horizontals (optical correction: horizontals look heavier at equal width). Round caps and joins, so the only stroke radius is 16 (half the pen).
- **Radii:** 16 (loop outer corners = the wordmark's round joins and caps) and 8 (block corners). Inner loop corners are sharp, as in the concept.
- **Symbol (v5):** loop outer box 32..208 (176 square), verticals 32 thick, horizontals 30 thick; **top** gap 64 wide, centred, flat ends. Block 60 × 60, rotated −15°, centred at (120, 104), so it sits just below the gap it fits through (60 < 64): the last piece dropping in. (v1–v4: gap at the bottom, block at (120, 136).)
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

Earlier versions are kept as `final/master/*-vN.svg` with proof sheets in `final/proof/` (`*-v4-proof.png` = gap-at-bottom set; unsuffixed = current).

| Version | Edit | Fixed |
|---|---|---|
| explore (scratch) | round vs flat gap ends; block size/angle | Round caps on the gap read as little feet; flat ends kept, as in the concept. Block 60 / gap 64 chosen. |
| v1 | Rebuild of b-05 + a-07 on one grid, pen 32/30, block r 16, block dipping into the gap; w with equal 64 spacing | — (baseline) |
| v2 | Block corner radius 16 → 8 | At 32 px the block read as a round dot (the concept's old failure). |
| v3 | Block raised from y 154 to 136, clear of the gap ends | At 32 px the block merged with the gap ends and the gap closed. |
| v4 | w: outer arms 56, central X 80 (was 64/64); K–w kerning 18 → 12 | The w-cross was faint at lockup sizes; a wider X keeps its counters open. Symbol unchanged (v4 symbol = v3). |
| app-icon v1 → v4 | Glyph 62 % → 54 % of the canvas | In the round avatar mockup the loop corners nearly touched the circle. |
| v5 | Symbol flipped: gap in the top bar, block mirrored to (120, 104), same −15° tilt and clearances as v3/v4 | Human feedback: with the gap at the bottom the block read as falling *out* (the culture watch item). With the gap on top it drops *in* and closes the loop. Block positions 96–130 were compared: lower (120–130) reads as already resting in a cup, 96 crowds the gap ends at 32 px; 104 keeps the v3 clearance and still reads as arriving. Wordmark unchanged (v4). |

Current masters: symbol, app icon, favicon and the symbol in every lockup are v5 (gap on top); `wordmark*.svg` is still the v4 wordmark (byte-identical to `wordmark-v4.svg`) until the human picks a round-2 option.

## Proof results (final)

Sheets: `final/proof/symbol-proof.png`, `lockup-horizontal-proof.png`, `lockup-stacked-proof.png`, `app-icon-proof.png`, `favicon-proof.png`, `lineup-mono.png`. Mockups: `final/mockups/kwitz-mockups.png`.

| Test | Result | Notes |
|---|---|---|
| Sizes | Pass (re-run on v5) | Symbol: gap and block separate at 32 px; 16 px is a square with a notch and a dot, recognisable. Favicon (tight crop) keeps loop, gap and block at 16 px. Lockup: w-cross reads from about 32 px lockup height; at 20–24 px the w reads as a plain w (legible, the cross is lost). Below ~28 px height, or for square slots, use the symbol. |
| Contexts | Pass | Black master on white/grey/violet; on black use `-white`/`-reversed` (checked in the mono row and the dark site header mockup). Colour lockup on `#FAF8FF`, reversed on `#110A22`. |
| Mono | Pass | Black and white silhouettes are the same mark; block and loop never touch, nothing merges. |
| Blur | Pass | At σ 6 the loop, its bottom gap and the block are still separate; at σ 10 a square ring with a centre dot. |
| Masks | Pass | Symbol sits well inside the red 66 dp and yellow 40 % circles. App icon (54 %) clears the iOS rounded square and the round avatar. Note for step 6: an Android adaptive foreground needs the glyph at ≤ ~44 % of the 108 dp canvas, because the square's corners must stay inside the 66 dp circle. |
| Line-up | Provisional pass | Against hand-drawn stand-in silhouettes (`final/proof/lineup-stand-ins/`, drawn from memory: Splitwise, Tricount, Cash App, Venmo, Settle Up, Splid, PayPal, Revolut), the open square with a tilted block is the only non-letter, non-triangle, non-tile shape. Re-run with the real competitor marks before the trademark step. |
| Memory | Pass | "A thick rounded square with a gap at the bottom and a tilted square block hanging above it" — drawable after a glance. |
| Culture | Pass, one watch item | No currency, receipt, tick, arrow or question-mark cues; nothing offensive in PL/EN/DE. The v4 falling-out reading is fixed in v5 (gap on top, block drops in). New watch item: an open-top square with a block inside can also read as a container (box, bin, cup) or a `[ ]` bracket; the tilt keeps the motion read, but a human should judge. |

### v5 symbol re-run

Sheets: `final/proof/symbol-proof.png`, `app-icon-proof.png`, `favicon-proof.png`, `lockup-horizontal-proof.png`, `lockup-stacked-proof.png` (v4 sheets kept as `*-v4-*`). Sizes, contexts, mono, blur and masks pass as for v4: the top gap and the block stay separate at 32 px, 16 px is a notched square with a dot, at blur σ 6 the gap and block survive. As before, the favicon's brand-bg and mask tiles are violet on violet (the favicon is for browser tabs only) and the app icon's mono tiles are solid because the icon is full-bleed.

## Wordmark round 2 (options, not yet master)

Human feedback on v4: the wordmark is too heavy and the crossed w reads as scribbles. `final/source/word2.py` re-draws the same letters with a parametric pen (cap 32, x-height 80, baseline 208 stay fixed; horizontals = pen − 2; i dot r = pen/2 + 2; sidebearings +2 at pen 26 and +4 at pen 22, so the lighter weights do not look cramped) and two w constructions without a crossing: **A, plain** — one polyline, four strokes of equal slope, middle apex at x-height; **B, low-middle** — same slope, middle apex lowered to ~40 % of the x-height, so the inner strokes are shorter and the w is compact and calm. Round joins and caps throughout, as in the K. `word2.py` with `w='cross'` reproduces the v4 wordmark byte for byte.

Files in `final/wordmark-options/`: `<id>-wordmark.svg`, `<id>-lockup-colour.svg`, `<id>-lockup-reversed.svg` for `a-32`, `a-26`, `a-22`, `b-32`, `b-26`, `b-22` (plus `ref-v4` for reference), and `symbol-26.svg` (loop 26/24, block 56) with `b-22-sym26-lockup-*` to show a lighter symbol next to the lightest wordmark. `compare.png` shows each as a lockup with the v5 symbol, large and at native 32 / 24 px glyph height, on white and on ink `#1A1033`. All spell `Kwitz` in every render; all stay legible at 24 px.

| Option | Pen | w | Verdict |
|---|---|---|---|
| A-32 | 32 | plain | Fixes the w, not the weight. |
| A-26 | 26 | plain | Calm and neutral; balances the heavy symbol well; least ownable. |
| A-22 | 22 | plain | Lightest and most elegant; the symbol starts to look heavy beside it. |
| B-32 | 32 | low-middle | Ownable w, but as heavy as v4. |
| B-26 | 26 | low-middle | Recommended: lighter, the w has one quiet detail of its own, holds at 24 px on white and ink, pairs with the master symbol without a symbol change. |
| B-22 | 22 | low-middle | Good if the human wants clearly light; then pair with `symbol-26`. |

## Wordmark round 3: typeface candidates (options, not yet master)

Human feedback on round 2: the custom geometric lettering "somehow looks bad"; look for a real typeface. Symbol unchanged (v5). `final/source/fonts_compare.py <fonts-dir> final/wordmark-options` (needs uharfbuzz, skia-pathops, fontTools, Pillow, resvg) sets `Kwitz` with HarfBuzz (the font's own GPOS kerning), outlines it with skia-pathops (overlaps removed, plain `<path>` only, no `<text>`, no font dependency) and writes `final/wordmark-options/fonts/<id>-wordmark.svg`, `-lockup-colour.svg` (violet symbol, ink text) and `-lockup-reversed.svg` (white + lime symbol, white text, for `#1A1033`), plus `final/wordmark-options/fonts-compare.png` (large, native 32 px and 24 px cap height, white and ink).

- **Scale:** K cap height = symbol height (176 units: cap line 32, baseline 208 on the 240 grid); symbol → K gap 64, as in the existing lockup.
- **Weight:** the `wght` axis is bisected per family so the `l` stem measures 26 grid units (symbol pen 32; round 2's preferred B-26 weight). This lands between Regular and SemiBold depending on the family.
- **Optical kerning** on top of the font's kerning, in grid units: Bricolage t–z −4; Red Hat K–w −2, t–z −6; Gabarito t–z −4; Instrument K–w −6, t–z −4; Nunito K–w −6, t–z −6; Fraunces none.
- **Customisation ideas** (extra rows): Bricolage with the i dot replaced by a miniature of the symbol's block (rounded square, −15°, 0.9 × dot width); Red Hat Display with the t crossbar run on into the z's top bar (t–z linked).

Sources: all fonts from `github.com/google/fonts` at commit `4662aa00aa3cbe69de11428b65ead922c2ab9683`, `ofl/<family>/`, with each family's `OFL.txt` saved next to the font file. Licence: SIL Open Font License 1.1 for all; none declares a Reserved Font Name. The OFL permits use in a logo; the master would contain only outlines, so no font file is embedded or distributed. Font files are not in the repo.

| Id | Family (upstream, copyright) | Axes used | Character | Verdict |
|---|---|---|---|---|
| `bricolage-26` | Bricolage Grotesque (ateliertriay/bricolage, 2022) | wght 435, opsz 96, wdth 100 | Grotesque with a curved, calligraphic K leg and ink-trapped w | Most ownable; friendly and confident, the curved K softens the hard symbol. Recommended. |
| `redhat-26` | Red Hat Display (RedHatOfficial/RedHatFont, 2024) | wght 615 | Open humanist-geometric | Clearest and calmest; strong runner-up. |
| `gabarito-26` | Gabarito (naipefoundry/gabarito, 2023) | wght 415 | Friendly geometric | Pairs well with the square symbol; less distinctive. |
| `instrument-26` | Instrument Sans (Instrument/instrument-sans, 2022) | wght 515, wdth 100 | Crisp neo-grotesque | Precise, slightly cool for "friendly". |
| `nunito-26` | Nunito (googlefonts/nunito, 2014) | wght 620 | Rounded terminals | Echoes the symbol's rounded corners; borders on soft/childish and is widely used. |
| `fraunces-26` | Fraunces (undercasetype/Fraunces, 2018) | wght 425, opsz 72, SOFT 100, WONK 0 | Soft serif | Most different from the category; contrasts with the monoline symbol. |

Shortlisted but dropped after the first render: Sora, Figtree, Commissioner (close to Gabarito / Red Hat, less character) and Unbounded (wide and techy, too loud).

## Typeface and licence

Until a round-3 option is chosen, no typeface is used in the master. The wordmark is custom lettering drawn for Kwitz from stroked line segments (`final/source/word.py`), owned with the rest of the project. No font licence applies; there is nothing to embed.

## Open issues

- Human choice of the round-2 wordmark option (then rebuild `wordmark*` and lockups from `word2.py`, re-run the lockup proofs and mockups).
- Human judgement on the container/bracket reading of the v5 symbol.
- `final/mockups/kwitz-mockups.png` still shows v4 (gap at the bottom); regenerate after the wordmark is chosen.
- Line-up with real competitor marks (stand-ins only so far).
- Step 6: Android adaptive foreground (glyph ≤ ~44 %), monochrome layer, iOS layered icon, OG image, PNG/ICO exports.
- Minimum sizes to put in the guidelines: lockup ≥ 28 px tall, favicon crop for ≤ 32 px.

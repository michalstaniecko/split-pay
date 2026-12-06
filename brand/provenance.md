# Kwitz logo provenance

Steps 4–5 of the logo-design process: construction and proof loop. Input: `brief.md`, and the human's pick from the gallery: symbol `concepts/b-05-last-link.svg` + wordmark `concepts/a-07-wordmark-w-cross.svg`, combined into a combination mark (symbol = app icon, symbol + wordmark = lockup).

## Route

Hand-coded SVG. No image model, no font file. Geometry is written as integer construction points in Python (`final/source/*.py`) and turned into filled outlines with skia-pathops (stroke → outline, boolean union/difference), so every master is plain `<path fill>` with no strokes, no `<text>` and no font dependency. Rendered with `resvg`; judged only from the renders.

Rebuild (v1–v5, historical): `final.py` and `build.py <dir> -vN '<json params>'`; their outputs now live in `final/archive/master/`. Wordmark round 2: `python final/source/opts.py final/wordmark-options` (also needs Pillow and `resvg`).

**Current set (v7):** `python final/source/kwitz.py <fonts-dir> final/master` is the single generator for every master: symbol, wordmark, lockups L1/L3/L4, app icon and favicon. `master_v6.py` (v6) is kept only because the study scripts import it. Also: `clearspace.py final/master final/clear-space.png`; `w_alt.py <fonts-dir> final` (alternative w option and `final/review/w-compare.png`); `colourways.py <fonts-dir> final/colourways` writes the two-tone study; `mockups.py final/master final/mockups/kwitz-mockups.png` the mockups. Variation sets: `final/variations/tuning/tuning.py`, `final/source/glyphs_variations.py`, `final/source/lockups_variations.py`. Needs uharfbuzz, skia-pathops, fontTools, Pillow, resvg; `<fonts-dir>` is the google/fonts download described under round 3 (font files are not in the repo).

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

v6 wordmark colours: the i-dot block is a separate layer in the accent (G1): violet on white next to ink text (3.16:1 against the ink letters), lime on dark; black/white only in the one-colour files. The L4 badge (`lockup-badge-*`) keeps the app-icon tile (violet, white loop, lime block) and uses the same text/dot colours as `-colour` / `-reversed`.

## Versions

Earlier versions are kept in `final/archive/`: masters `archive/master/*-vN.svg`, proof sheets `archive/proof/*-vN-*.png` (`*-v4-*` = gap-at-bottom set), mockups `archive/mockups/kwitz-mockups-v4.png` / `-v6.png`. The v6 set (v5 symbol + v6 wordmark, the masters before v7) is archived as `*-v6.svg`. `final/master/` holds only the current, unsuffixed files.

| Version | Edit | Fixed |
|---|---|---|
| explore (scratch) | round vs flat gap ends; block size/angle | Round caps on the gap read as little feet; flat ends kept, as in the concept. Block 60 / gap 64 chosen. |
| v1 | Rebuild of b-05 + a-07 on one grid, pen 32/30, block r 16, block dipping into the gap; w with equal 64 spacing | — (baseline) |
| v2 | Block corner radius 16 → 8 | At 32 px the block read as a round dot (the concept's old failure). |
| v3 | Block raised from y 154 to 136, clear of the gap ends | At 32 px the block merged with the gap ends and the gap closed. |
| v4 | w: outer arms 56, central X 80 (was 64/64); K–w kerning 18 → 12 | The w-cross was faint at lockup sizes; a wider X keeps its counters open. Symbol unchanged (v4 symbol = v3). |
| app-icon v1 → v4 | Glyph 62 % → 54 % of the canvas | In the round avatar mockup the loop corners nearly touched the circle. |
| v5 | Symbol flipped: gap in the top bar, block mirrored to (120, 104), same −15° tilt and clearances as v3/v4 | Human feedback: with the gap at the bottom the block read as falling *out* (the culture watch item). With the gap on top it drops *in* and closes the loop. Block positions 96–130 were compared: lower (120–130) reads as already resting in a cup, 96 crowds the gap ends at 32 px; 104 keeps the v3 clearance and still reads as arriving. Wordmark unchanged (v4). |
| v6 | Wordmark = Bricolage Grotesque, tuning T1 + glyph option G1 (human pick), with t–z kerning −7 → −5. Lockups rebuilt: L1 horizontal, L3 stacked, new L4 badge. Symbol unchanged (v5). | At 28 px cap height the t's foot touched the z's bottom bar (minimum outline distance 8.2 units against 14–17 for the other pairs); −5 gives 10.2 units and a clean pixel gap, and the large-size t–z relation is unchanged. |

| v7 | Execution review (`final/review/review.md`) P2 + P3 applied, one generator (`kwitz.py`); see "v7: execution polish" below | All P2/P3 findings; P1 (pixel favicons, platform icon set) left for the export step. |

Current masters: all v7 (`final/master/`, from `kwitz.py`). Archived: the v4 wordmark (`archive/master/wordmark*-v4.svg`), the v5-symbol + v4-wordmark lockups (`archive/master/lockup-*-v5.svg`, proofs `archive/proof/lockup-*-v5-*.png`), the v6 set (`archive/master/*-v6.svg`), the old mockups (`archive/mockups/`); the unrefined T1 stays in `variations/tuning/T1-*`.

## v7: execution polish

Input: `final/review/review.md` (independent execution review of v6). Every master is now written by `final/source/kwitz.py` from one parameter table. Per review item:

| Item | Change | Result |
|---|---|---|
| P2-1 t–z | Kern −5 → **−1** | Minimum outline distances K–w 15.4, w–i 14.3, i–t 17.0, t–z **14.2** (was 10.2): the crossbar and the z top bar no longer read as one bar at 28–40 px. |
| P2-2 top gap | Gap 64 → **72** (stubs end at 84 / 156, return 20) in every file built from the symbol: symbol, L1, L3 (×1.5 → 108), L4 badge and app icon (×0.736 → 53), favicon | The −15° block spans 69.9, so it now visibly fits through the opening. It still separates at 32 px. |
| P2-3 lockup gap | L1 symbol → K 48 → **56** | Reads as symbol + name, not as `[▪]Kwitz`. |
| P2-4 irradiation | White shapes in `-reversed` / `-white` (symbol, wordmark, L1, L3; the badge's text) inset **0.75** per side, as pathops outline − miter stroke 1.5 | Lime block, lime i-dot, the app icon and the badge's white-on-violet glyph are unchanged. In the dark header mockup the weight now matches the light one. |
| P2-5 clear space | **Trim-box approach**: every viewBox = the artwork's ink bounds (no padding); clear space G = the width of the symbol's opening (0.41 × symbol height) on all sides, documented in `final/guidelines.md` with `final/clear-space.png` | Why not bake the margin in: the right margin depends on the context (header padding, store artwork, print). Padding inside the file makes CSS/Figma sizing and baseline alignment off by an invisible amount (a "32 px" logo would be 20 px of ink). A trim box sizes exactly, and G is shown in the diagram. The app icon (full bleed) and the favicon (4-unit crop for tabs) keep their own boxes. |
| P2-5 archive + guidelines | 47 `-vN` masters + their proofs moved to `final/archive/`, current v6 set archived as `-v6`; `final/guidelines.md` written (variants, clear space, minimum sizes, colours with contrast, misuse, file index) | Minimum sizes re-tested on v7 (trim-box heights): L1 ≥ 24 px (cap ≈ 22 px; at 22 px it still reads, but the i-dot and the gap between the t and the z are down to 1–2 px), L3 ≥ 64, L4 ≥ 32, symbol ≥ 24. |
| P3-1 symbol scale in L1 | L1 symbol **1.1 × cap height** (193.6), centred on the cap band (y 23.2..216.8), pens kept at 32/30 (frame radius 16), block 66 r 8.8, gap 79.2 | The two halves balance better (the review's lockup-gap-scale row 3). |
| P3-2 i-dot | Corner radius 3.81 → **5.0** (0.175 × side); top aligned to the L1 symbol top (y **23.2**, was 21.9), stem clearance 14.1 | The dot now reads as the same rounded block as the symbol's, and the dot top and the symbol top share one line. |
| P3-3 app-icon centring | Glyph lifted **3** units on the 240 tile (frame 52.2..181.8); same for the L4 tile | Measured mass centroid of the glyph: (119.95, 120.03), was y 122.9. |
| P3-4 stacked gap | Symbol base → cap line 60 → **80** | i-dot clearance under the symbol: 70 (was 49.9). |
| P3-5 dark favicon | Dark branch: frame `#F4F0FF` + block `#C6F432` (was all `#A78BFA`) | Matches the dark header and the planned app-icon-dark. On a `#35363A` tab: 10.8:1 frame, 9.4:1 block. |
| P3-6 SVG hygiene | `role="img"` + `<title>Kwitz</title>` + `aria-labelledby` (unique id per file); one-colour files use `fill="currentColor"` (`-white` sets `color="#FFFFFF"` on the root); app icon background is a plain `<rect>`; badge tile a `<rect rx>`; one generator, so the app icon and badge block coordinates can no longer drift | Verified with resvg: `currentColor` + root `color` renders white. |

No P3 item looked worse when rendered, so none was skipped. P1-1 (pixel-drawn 16/32 px favicons) and P1-2 (Android adaptive/monochrome, iOS dark/tinted, web manifest icons) are for the export step.

Proofs (v7): `final/proof/symbol-proof.png`, `lockup-horizontal-proof.png`, `lockup-stacked-proof.png`, `lockup-badge-proof.png`, `app-icon-proof.png`, `favicon-proof.png`, run with `--bg "#7C3AED"` on the `-colour` files. Sizes, mono and blur pass as in v6. The block now visibly fits through the opening, and the 16 px renders are unchanged in kind (pixel favicons are P1). As before, the colour files vanish on black/violet (use `-reversed`). The brand-bg and mask tiles of the violet symbol and favicon are violet on violet, and the masks row applies only to the app icon, which passes. Because of the trim box, the symbol and favicon fill their 256 px proof tile edge to edge. Mockups: `final/mockups/kwitz-mockups.png` (L1 at cap 35 px, as in the approved v6 mockup).

## Alternative w (option, not master)

At about 30 px cap height the master w's diagonals step visibly. This is not an outline defect. Its stroke centrelines are 13–15° off vertical (14.4 / 13.7 / 13.1 / 15.0), so each edge moves only about 0.25 px per pixel row. `final/source/w_alt.py` builds an option with less steep diagonals. It uses Bricolage's own w at a lighter weight (wght **288**), stretched horizontally ×**1.35**. The stretch opens the angles (tan a' = 1.35 tan a), and the lighter weight is bisected so the mean perpendicular stroke thickness stays the master's (22.7 against 22.6 units). The terminals, the ink traps and the lowered middle apex are the font's own. K–w is re-kerned −2 → −2.7 and w–i stays −1, so the minimum outline distances equal the master's (15.4 / 14.3).

Files: `final/variations/w-wide/{wordmark-colour,lockup-horizontal-colour,lockup-horizontal-reversed}.svg`, comparison `final/review/w-compare.png` (L1 at cap 30 px with 8× nearest-neighbour crops on light and dark, at cap 60 px, and large).

| | Stroke angles | Edge shift at cap 30 px (measured, 8 edges) | 1 px step every | w width | Word width |
|---|---|---|---|---|---|
| Master | 13.1–15.0° | 0.236–0.285 px/row, mean **0.253** | 4.0 rows | 199 u | 591 u |
| Alternative | 19.1–21.6° | 0.341–0.406 px/row, mean **0.370** | 2.7 rows | 263 u | 655 u (+11 %) |

Verdict: the alternative steps more finely (about 1.5× the shift per row). At 1× it looks somewhat smoother, but the difference is small once antialiased. The costs are visible at 2× and large: the w becomes the widest letter by far, so the word's rhythm turns uneven (K-**w**-i-t-z), and with the font's lowered middle apex the wide w starts to read as "vv". The lighter master also opens the ink traps. Recommendation: keep the master w; the stepping is the normal behaviour of a near-vertical diagonal at that size.

## Proof results (final)

Sheets: `final/proof/symbol-proof.png`, `lockup-horizontal-proof.png`, `lockup-stacked-proof.png`, `app-icon-proof.png`, `favicon-proof.png`, `lineup-mono.png`. Mockups: `final/mockups/kwitz-mockups.png` (v6 wordmark, v5 symbol, one-colour violet on light; v4 kept as `kwitz-mockups-v4.png`).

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

## Wordmark round 4: master v6 (T1 + G1)

Human pick: Bricolage Grotesque, tuning **T1** (`final/variations/tuning/notes.md`) + glyph option **G1** accent dot (`final/variations/glyphs/notes.md`); lockup **L1** as the main horizontal lockup, **L3** stacked and **L4** badge as secondary (`final/variations/lockups/notes.md`). Source: `final/source/wordmark_t1.py` (T1 setting, copied from `tuning.py`) and `master_v6.py`.

- **Setting:** opsz 96, wdth 100, wght 435 (stem 26), track 0; kerning on top of GPOS: K–w −2, w–i −1, i–t +2, t–z **−5** (T1 had −7). The i dot is the symbol's block: side 1.1 × stem (28.6), corner radius side × 8/60, tilt −15°, centred on the stem axis, 14 clear of the stem top (block top at y 21.9, ~10 above the cap line).
- **Optical check:** at 500 px and at 28/32 px cap height (native, 6× zoom), white and ink. Minimum outline distances K–w 15.5, w–i 14.3, i–t 17.0, t–z 8.2 → 10.2 after the fix. Block centring, size (same mass as the font's round dot) and gap were checked and left as T1: the block stays a separate 3–4 px mark at 28 px.
- **Lockups:** L1 symbol height = cap height on the baseline, gap 1.5 S (48); L3 symbol 1.5 × cap height centred on the word, 1.25 S′ (60) to the cap line; L4 app-icon tile 240 centred on the cap band, gap 2 S of the glyph. Master viewBoxes carry a 16-unit margin; the clear-space rule stays 2 S. Align by the cap band, not by the dot block.
- **Proof:** `final/proof/lockup-horizontal-proof.png`, `lockup-stacked-proof.png`, `lockup-badge-proof.png`. Sizes: the sheet's square tiles shrink the lockup to its width, so legibility was judged on separate 28/32/40 px-tall renders: legible, i-dot block separate, from 28 px tall; contexts: `-colour` is for light backgrounds only (ink text vanishes on black and violet; use `-reversed`/`-white`, checked); mono and blur σ 3 pass; masks do not apply to lockups. Spelling K-w-i-t-z checked in every render.

## Two-tone symbol on white (study, not adopted)

Question: on white, can the block differ from the frame, as on dark (white frame + lime block)? Files in `final/colourways/`: `<id>-symbol.svg`, `<id>-lockup.svg` (L1, ink text, i-dot = block colour), `compare.png` (symbol 256/64/32/16 px, greyscale, lockup 112/40 px; dark reference row). Contrast is the WCAG 2 ratio; non-text graphics need ≥ 3:1 (WCAG 1.4.11).

| Id | Frame | Block | Block vs white | Block vs frame | Verdict |
|---|---|---|---|---|---|
| ref | violet `#7C3AED` (5.70) | violet | 5.70 | 1.00 | Current master; calm, the block reads only by shape. |
| a | ink `#1A1033` (18.0) | violet | 5.70 | 3.16 | Best two-tone: block clearly separate at every size and in greyscale, i-dot matches the block, frame matches the text. Costs: the mark turns dark and serious, violet shrinks to an accent, and it needs the reversed version on dark/violet (proof: `colourways/a-symbol-proof.png`, frame vanishes on black, block lost on violet). |
| b | violet (5.70) | ink | 18.0 | 3.16 | Holds as a symbol, but the ink i-dot is the same colour as the text (1.00:1), so G1's accent dot is lost; the heavy dark block looks like a hole. |
| c | violet (5.70) | lime `#C6F432` | **1.28** | 4.45 | Fails: the block is visible only because the violet frame surrounds it; at 16–32 px and as the i-dot it almost disappears into white. |
| d | violet (5.70) | chartreuse `#7EA10D` | 3.00 | 1.90 | Derived: OKLCH hue of the brand lime (123°), lightness lowered at max chroma until 3.0:1 on white; stays yellow-green, clear of money-green (~145°+). Holds on white, but reads olive/khaki rather than lime, is a second "lime" to manage, and merges with the frame in greyscale (1.90). |

Recommendation: keep one-colour violet on white as the default; if the human wants the dark-mode two-tone feel on white, (a) is the only option that holds. Mockups use the one-colour violet.

## Typeface and licence

The v6 wordmark is set in **Bricolage Grotesque** (ateliertriay/bricolage, 2022, SIL Open Font License 1.1, no Reserved Font Name), from `github.com/google/fonts` commit `4662aa00aa3cbe69de11428b65ead922c2ab9683`, `ofl/bricolagegrotesque/`. The master contains only outlines (no `<text>`, no embedded font), and the i dot is replaced by the symbol's block. The earlier custom lettering (`word.py`, `word2.py`; masters `*-v1`–`*-v4`) needs no licence.

## Export (step 6, v7 signed off)

Human sign-off on master v7 with the current (narrower) w. `final/source/export.py` writes everything in `final/export/` from `kwitz.py`'s geometry. It calls `kwitz.build()` into a temp folder, and the output is byte-identical to `final/master` (checked).

Rebuild: `python final/source/export.py <fonts-dir> final --strings apps/website/src/i18n/strings.ts --svgo "npx svgo" --proof ~/.claude/skills/logo-design/scripts/proof_sheet.py --ictool "/Applications/Xcode.app/Contents/Applications/Icon Composer.app/Contents/Executables/ictool"`. Tools: SVGO 4.1.0 (preset-default with `cleanupIds` off and `keepRoleAttr`, so `role="img"` and the `<title>` id stay), resvg, Pillow, Xcode's `ictool` 27.2. `INTEGRATION.md` is hand-written, and the script keeps it.

- **Pixel favicons (review P1-1):** drawn on the pixel grid in code (`frame_cells()`).
  - **16 px:** frame 1..15, walls and bars 3, gap 6 (5..11; the v7 gap is 0.41 of the frame, so 6 rather than the review's 4, which was sized for the v5 gap of 64), 1-px corner cuts, and an axis-aligned 4 px block.
  - **32 px:** frame 2..30, walls and bars 5, gap 12, a 3-px corner stair, and a 9.5 px block at −15° (spans 11.6 px, so it fits through the 12 px gap).
  - **Other formats:** `favicon.ico` carries the exact 16/32 drawings (checked frame by frame) plus a 48 from the master. `favicon.svg` switches between the 16 drawing, the 32 drawing and the master by rendered size, using media queries inside the SVG. Verified in headless Chrome at 16–64 px, light/dark, 1×/2×.
- **Android (P1-2):** the glyph is 48 dp on the 108 dp canvas, lifted to the optical centre in the same proportion as the app icon. Its outline reaches 32.93 dp from the centre, against a 33 dp safe radius (the script asserts this). Monochrome is the same geometry in white. Vector drawables are emitted too.
- **iOS:** the app icon's glyph is 54 % of the tile, lifted 3/240.
  - **Flat PNGs:** light (violet), dark (`#110A22`, pale frame, lime block) and tinted (black, white frame, grey block). All three are opaque RGB.
  - **`Kwitz.icon`:** one group with frame and block layers, plus a dark specialisation (night fill, pale frame). Translucency is left to the system: with the template's 0.5 translucency, the frame's lower half faded into the violet. Renditions are in `final/proof/export/ios-icon-composer-renditions.png`.
- **Web:**
  - **Maskable:** the glyph reaches 37.0 % of the canvas, inside the 40 % limit.
  - **Other icons:** `any` icons use the rounded tile; apple-touch is the opaque full-bleed icon; the monochrome icon is alpha-only.
- **Other images:**
  - **OG 1200×630 (EN, PL):** the taglines are the `pitch` strings from `apps/website/src/i18n/strings.ts`, set in Bricolage Grotesque (opsz 36, wght 520) and outlined.
  - **Play feature graphic 1024×500:** the reversed L1 lockup on violet, with no text.
  - **Splash:** the reversed symbol, which works on both the violet and the night background.
- **Proof** (`final/proof/export/*-proof.png`): every exported icon source was run through `proof_sheet.py` and viewed. All pass. The expected non-passes are as before: full-bleed icons give solid mono tiles; transparent white layers (adaptive foreground/monochrome, splash) vanish on the white context tile; lime is never shown on white in a deliverable.
- **Deviations:**
  - The Android glyph is 48 dp, the bottom of the 48–66 dp range. It can't be larger because the square's corners would leave the 66 dp circle.
  - No vector PDF: print is out of scope.
  - The iOS dark/tinted PNGs are opaque, not transparent-background. The `.icon` document is the primary iOS path.

## Similarity screen (step 7)

Full record: [`legal/screen.md`](legal/screen.md) (2026-12-05). **Not legal advice**, and not a clearance.

- **Sources:** all five were addressed, but only the web and app-store search (5) ran directly. TMview/EUIPO (covers UPRP), USPTO and the WIPO Global Brand Database are JavaScript apps or behind a CAPTCHA, so they were covered **indirectly** through indexed mirror and gazette pages (Justia, Markinton, Trademarkdir, Trademark Elite, UK Trade Mark Journal, CIPO, INPI). Reverse image search needs an upload, so the agent did not run it; look-alike marks were searched by description instead.
- **Classes and jurisdictions:** Nice 9, 36, 42; EU, PL, US, international.
- **Notable hits:**
  - **High (use, same category, no registration found):** Quitt – shared expenses (Tomorrow GmbH, DE), Quitts: Split Bills & Settle (Google Play), Kwitsy (Kramatics LLC). All are expense-splitting apps whose names sound like or contain "kwits".
  - **Medium (registered, class 9):** KWIT word and logo marks of KWIT SAS (quit-smoking app; US 6298202 and 88821232, EUIPO and FR per the owner). One letter from KWITZ, and `kwit.app` against `kwitz.app`.
  - **Medium (figurative):** Square's "Jewel" (Block, Inc.), a famous payments mark: a square inside a rounded square. Kwitz differs by the open top, the tilted off-centre block and the colours.
  - Everything else is low (dead, different class or a different word). No mark or app named Kwitz was found.
- **IP position:** trademark is the protection that matters; expect little or no copyright for a simple geometric mark and an outlined public typeface (Bricolage Grotesque, OFL 1.1, no Reserved Font Name). The geometry was written as code by an agent from the human's choices, with no image model; a US filing must disclose AI-generated content. The agent does not call the mark clear or safe.
- **Manual steps for the owner** (M1–M7 in `screen.md`): reverse image search with the symbol PNG; word and figurative searches in TMview/EUIPO, USPTO and WIPO for KWITZ and its variants (especially QUITT, KWIT, KWITSY) in classes 9/36/42; record first-use evidence for Kwitz; a launch-day store check in PL/EN/DE; and a trademark attorney before the first public store release, since `app.kwitz` and `kwitz.app` are hard to change afterwards (ADR-0022). A human designer pass is also recommended.

## Name search (step 7b)

The similarity screen above led to dropping the name Kwitz. The search for a replacement (three longlist rounds, quick screens A–G, deep screens of Rondli, Lindy and Rimbli) is summarised for the owner in [`legal/name-candidates.md`](legal/name-candidates.md) (2026-12-05): comparison, reserve list, lessons learned and consolidated manual steps. **Not legal advice**; no name is cleared.

**Addendum (2026-12-06): the name is Tabwick (`tabwick.app`).** Rounds H–O ([`legal/quick-screen-H.md`](legal/quick-screen-H.md) … [`legal/quick-screen-O.md`](legal/quick-screen-O.md)) and nine further deep screens (`legal/deep-screen-{tabwick,heisan,sumkin,klossi,flotsy,tolsy,squarsies,chipino,pibon}.md`) followed. The owner chose **Tabwick**: the lowest conflict risk of all candidates ([`legal/deep-screen-tabwick.md`](legal/deep-screen-tabwick.md)), a meaningful name (*tab* = the shared bill, *-wick* = an English place-name ending) and an `i` for the block i-dot. **Rimbli is superseded**, including the Rimbli wordmark below. No own trademark filing; iHumbak is the publisher only; store subtitle "Tabwick – Bill Splitter". Decision, caveats and owner to-dos: [`legal/name-candidates.md`](legal/name-candidates.md#decision-2026-12-06-tabwick); round summary in its section 7.

## Rimbli wordmark (step 8)

**Superseded (2026-12-06):** the name is now Tabwick (see Name search above). The Tabwick wordmark below replaces this one; the Rimbli masters and proofs are in `final/archive/rimbli/`.

2026-12-05, issue #122. The name is Rimbli and the wordmark is Saira; the symbol is unchanged.

- **Generator:** `final/source/rimbli.py` writes the wordmark and the L1/L3/L4 lockups to `final/master/`, in four colourways each (`-colour`, one-colour, `-white`, `-reversed`; the badge now has one-colour and white versions with the glyph knocked out of the tile). It reuses `kwitz.py`'s symbol, inset, trim box and lockup parameters. Rebuild with `kwitz.py` then `rimbli.py` (the result matches `final/master/` byte for byte). The Kwitz wordmark and lockup masters and their proofs are in `final/archive/kwitz/`.
- **Font:** Saira `[wdth,wght]` from google/fonts commit `4662aa00aa3cbe69de11428b65ead922c2ab9683` (the same commit as Bricolage), fetched by `fetch_fonts.py` with a SHA-256 check. wdth 100, wght 480 (the l stem is 25.9 units against the symbol's 26).
- **Dots:** the last i has the symbol's block (side 1.1 × stem, radius 5, −15°) in the accent colour. The first i has a square, untilted dot (stem-wide, radius 1.5) in the text colour, centred on the same line. The block-dot's top sits on the b/l ascender line (17.9). Saira's ascenders rise above the L1 symbol's top (23.2), so the Kwitz rule of aligning the dot with the symbol top would have put the dot below the ascenders.
- **Optical kerning** on top of Saira's GPOS kerning: R–i −4 (the R's open leg leaves extra white), b–l +2 (Saira's flat-sided bowl reads as a stem). Ink gaps at mid x-height: 57.8 / 41.1 / 41.3 / 37.9 / 41.1. Nothing touches down to 16 px.
- **Proof:** `final/proof/{wordmark,lockup-horizontal,lockup-horizontal-reversed,lockup-stacked,lockup-badge}-proof.png` and `rimbli-sizes.png`, which shows renders 16–96 px tall. Every render spells R-i-m-b-l-i. Sizes, mono and blur σ 3 pass. `-colour` is for light backgrounds only, as before. Mockups: `final/mockups/rimbli-mockups.png` (`mockups.py`; `rimbli.app` and `@rimbliapp` are placeholders).
- **Not yet done:** `export.py`, the guidelines and the README still describe Kwitz.

## Tabwick wordmark (step 8b)

2026-12-06. The owner picked the final name **Tabwick** (capital T, the rest lowercase). The wordmark keeps Rimbli's approved direction, Saira wght 480, outlined. The symbol, app icon and favicon are unchanged.

- **Generator:** `final/source/tabwick.py` is parameterised from `rimbli.py` and imports its helpers. It writes the wordmark and the L1/L3/L4 lockups to `final/master/`, each in four colourways: `-colour`, one-colour, `-white` and `-reversed`.
  - **Rebuild order:** run `kwitz.py`, then `tabwick.py`. The output matches `final/master/` byte for byte (checked). `rimbli.py` is no longer part of the rebuild.
  - **Archive:** the Rimbli wordmark and lockup masters, their proofs and `rimbli-sizes.png` are in `final/archive/rimbli/`.
- **Font:** Saira `[wdth,wght]` from the same pinned commit (`fetch_fonts.py`, SHA-256), at wdth 100 and wght 480. The stem is 25.9 units, against the symbol's verticals of 32 and horizontals of 30. Saira holds up for Tabwick: the squarish bowls of a, b and c and the straight w and k fit the symbol's rounded square, and no glyph needed changing.
- **Dot:** the single i carries the symbol's block: side 1.1 × stem (28.5), radius 5, tilted −15°, in the accent colour. Its top sits on the b/k ascender line (y 17.9), which is the Rimbli rule. That line is 14 units above the T's cap line, and so above the L1 symbol's top (23.2). The dot clears the i stem by 27.0 units.
- **Optical kerning** on top of Saira's GPOS kerning:
  - **T–a −22:** Saira does not kern this pair. Unkerned, the a sat 19.6 units clear of the bar's end and left a hole; −22 tucks it 2.4 units under the bar. −16, −22 and −28 were compared in renders.
  - **w–i −2:** the w's open top leaves extra white.
  - **c–k −2:** the c's open side reads as a wide gap.
  - **a–b, b–w and i–c are unchanged:** they already match the stem-to-stem rhythm.
- **Gaps:** ink gaps at mid x-height for T–a / a–b / b–w / w–i / i–c / c–k, before → after: 79.6/41.4/39.7/47.5/35.9/96.8 → 57.6/41.4/39.7/45.5/35.9/94.8. T–a runs to the T's stem. c–k runs to the c's back, because the c is open towards the k; its outline distance is 32.6 → 30.6. Minimum outline distances are 23.7/41.4/37.2/25.7/35.9/30.6. Nothing touches down to 16 px.
- **Proof:** `final/proof/{wordmark,lockup-horizontal,lockup-horizontal-reversed,lockup-stacked,lockup-badge}-proof.png` and `tabwick-sizes.png`. The sizes sheet shows renders 16–96 px tall and is written by the new `final/source/sizes.py`. Every render spells T-a-b-w-i-c-k.
  - **Pass:** sizes, mono, blur σ 3, and the reversed version on black, grey and violet.
  - **Weak:** the block-dot is only a speck about 1 px across in 16 px lockups. `-colour` is for light backgrounds only, as before. In the badge's mono row the tile goes solid, because the proof script fills the whole file; the real one-colour badge knocks the glyph out of the tile.
- **Mockups:** `final/mockups/tabwick-mockups.png`, made with `mockups.py`, which now defaults to Tabwick. `tabwick.app` and `@tabwickapp` are placeholders.
- **Not yet done:** `export.py`, the guidelines, the README and `INTEGRATION.md` still describe Kwitz. The "Final state" section below has not been updated.

## Tabwick dot on the cap line (step 8c)

2026-12-06. Owner review of the step 8b wordmark, two decisions:

- **T–a kerning:** stays at −22.
- **Block-dot:** its top now sits on the T's cap line (y 32), no longer on the b/k ascender line (y 17.9). Size (28.5, 1.1 × stem), radius 5 and −15° tilt are unchanged. The dot spans y 32.0–64.6 and clears the i stem (top 77.5) by 12.9 units. That is about 2 px in a wordmark or horizontal lockup 32 px tall: two clean background rows between the dot and the stem in the native render, on white and on night. The gap reads, so neither it nor the alignment was adjusted. The trim boxes keep their heights, because the b and k ascenders still set the wordmark's top.
- **Minimum sizes:** below the size where the dot stops reading, the lockups give way to the symbol alone. `final/source/sizes.py` now renders 16/20/24/28/32/40 px for L1, 16/20/24/32 for the wordmark, 16/20/24/32/48 for the badge and 40/48/56/64/96 for L3. The dot is lost at 16 px (wordmark, L1) and at 40–48 px (L3, where the word is about a third of the height), and reads from 20 px (wordmark, L1) and 56 px (L3). The thresholds go in `final/guidelines.md` as heights of the trim box: wordmark and L1 20 px, L4 badge 24 px (same word height), L3 56 px. Below them, and for favicons and tiny UI, use the symbol (or the pixel favicon drawings).
- **Proofs re-rendered:** `final/proof/{wordmark,lockup-horizontal,lockup-horizontal-reversed,lockup-stacked,lockup-badge}-proof.png`, `final/proof/tabwick-sizes.png`, `final/mockups/tabwick-mockups.png`. Pass on the same rows as step 8b; the reversed file on white is blank by design, and the badge's mono row still fills the tile solid (proof-script artefact).
- **Rebuild:** `kwitz.py` then `tabwick.py` still reproduces `final/master/` byte for byte.

## Tabwick export and docs (step 9)

2026-12-06. The brand package now says Tabwick throughout.

- **Masters:** `tabwick.py` also renames the accessible name (`<title>` and its id) of `kwitz.py`'s name-independent masters (symbol in four colourways, app icon, favicon) from Kwitz to Tabwick; their artwork is unchanged. `tabwick.py` writes all four badge colourways, so `export.py` no longer builds the one-colour badges itself.
- **Export:** `export.py` builds the masters as the rebuild does (`kwitz.build()`, then `tabwick.build()`), names the files `tabwick-*` (`export/logo/`, `ios/Tabwick.icon`), and sets `Tabwick` in every `<title>` and in `site.webmanifest`. The OG images (EN, PL) carry the reversed L1, the website's `pitch` strings from `apps/website/src/i18n/strings.ts` and a domain line (`--domain`, default `tabwick.app`, a placeholder), all set in Saira (wdth 100, wght 500 for the pitch, 560 for the domain) instead of Bricolage Grotesque. Saira's all-off-curve contours (the o) come out of pathops as TrueType splines with implied points, which `geo.moved` and `geo.d` cannot take, so the OG text is drawn through a pen that turns each quadratic into an exact cubic.
- **Files:** 168 in `final/export/` (167 generated plus the hand-written `INTEGRATION.md`), none with `kwitz` in its name or content. Icon artwork is byte-identical to the Kwitz export (PNG renders unchanged); only titles and ids changed.
- **Reproducible:** `kwitz.py`, `tabwick.py` and `export.py` (with SVGO 4.1.0) into an empty folder reproduce `final/master/` and `final/export/` byte for byte, PNGs and `favicon.ico` included.
- **Proofs:** `final/proof/export/*-proof.png` (15 exported icons) and `ios-icon-composer-renditions.png`, re-rendered. Pass, as before: the white-only files (monochrome layers, splash, reversed icons) are blank on the white tile by design.
- **Kept:** the generator name `kwitz.py` (the exploration and variation scripts import it), the clear-space and colour rules.
- **Legal:** `legal/screen-rimbli.md`, the step-7 similarity screen for Rimbli, is committed as a superseded record. Tabwick has a deep name screen (`legal/deep-screen-tabwick.md`) but has **not** yet had the step-7 similarity screen (name, figurative mark and Saira wordmark together).

## Final state

- **Name:** Tabwick (capital T, the rest lowercase). Earlier names: Kwitz, then Rimbli (archived).
- **Symbol:** v5 geometry (rounded-square frame open at the top, block tilted −15° dropping in) with the v7 refinements: gap 72, L1 symbol at 1.1 × cap height, app-icon glyph lifted 3/240, irradiation inset on white-on-dark files, trim-box viewBoxes.
- **Wordmark:** Tabwick in **Saira** (Omnibus-Type, SIL OFL 1.1, no Reserved Font Name; `github.com/google/fonts` commit `4662aa00aa3cbe69de11428b65ead922c2ab9683`, `ofl/saira/`, SHA-256 checked by `fetch_fonts.py`), wdth 100, wght 480, outlined. Optical kerning T–a −22, w–i −2, c–k −2. The i carries the symbol's block as its dot (1.1 × stem, radius 5, −15°, accent colour), its top on the T's cap line, 12.9 units clear of the stem.
- **Lockups:** L1 horizontal (main), L3 stacked, L4 badge.
- **Minimum sizes** (trim-box height): wordmark and L1 20 px, L4 24 px, L3 56 px, symbol 24 px; below them the symbol alone, and favicons and tiny UI always use the symbol or the pixel favicons.
- **Colours:** violet `#7C3AED`, ink `#1A1033`, lime `#C6F432` (never on white). On dark: white frame + lime block (`-reversed`); the dark app icon (on night `#110A22`) and the dark favicon use a pale `#F4F0FF` frame with the lime block. One-colour violet is the default on white; the two-tone study was not adopted.
- **Where things live:** masters in `final/master/` (generators `final/source/kwitz.py`, then `final/source/tabwick.py`), usage rules in `final/guidelines.md`, platform deliverables in `final/export/` (generator `final/source/export.py`, wiring in `final/export/INTEGRATION.md`), proof sheets in `final/proof/` (small sizes: `tabwick-sizes.png` from `sizes.py`) and `final/proof/export/`, mockups in `final/mockups/tabwick-mockups.png`, earlier versions in `final/archive/`.
- **Legal:** the similarity screens on file are superseded: `legal/screen.md` (Kwitz) and `legal/screen-rimbli.md` (Rimbli). Tabwick has a deep name screen (`legal/deep-screen-tabwick.md`) but no step-7 similarity screen yet.

## Open issues

- Human decision on a two-tone symbol on white (see the colourway study; default stays one-colour violet).
- Human judgement on the container/bracket reading of the v5 symbol.
- Line-up with real competitor marks (stand-ins only so far).
- The colourway study (`final/colourways/`) and the variation sets still show the v5/v6 symbol (gap 64); they are explorations and were not rebuilt.
- The step-7 similarity screen for Tabwick (name, mark and Saira wordmark), then its manual steps (as M1–M7 in `legal/screen.md`), ending with a trademark attorney before the first public store release.
- The real domain: `tabwick.app` on the OG images and mockups is a placeholder (`tabwick.com` is held by someone else, see `legal/deep-screen-tabwick.md`).
- Wiring the export into `apps/mobile` and `apps/website` (`final/export/INTEGRATION.md`); open `Tabwick.icon` once in Icon Composer and check it on a device before release.

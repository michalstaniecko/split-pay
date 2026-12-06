# Kwitz logo: execution review (v5 symbol + v6 wordmark)

Independent read-only review of the current masters (`final/master/*` without `-vN`), proofs and mockups. The direction, typeface, i-dot block and colours are taken as decided; this covers execution only. **Out of scope:** antialiasing on the w diagonals, which is being fixed in parallel.

All numbers are in master units (240 grid, cap height 176), measured from resvg rasters at 10 px/unit unless stated. Diagnostics are in this folder:

- `favicon-pixels.png`: current favicon at 16 and 32 px next to a pixel-drawn proposal (`favicon-16-proposal.svg`, `favicon-32-proposal.svg`).
- `symbol-gap-vs-block.png`: top-gap width against the rotated block.
- `lockup-gap-scale.png`: horizontal lockup gap and symbol scale, large and at 40 px tall.
- `reversed-irradiation.png`: the colour lockup on light, the reversed lockup on dark, and the reversed lockup with a 1-unit inset.
- `app-icon-zones.png`: app-icon glyph centroid with the Android 66 dp and maskable 40 % circles.

## What already holds (no action)

- **One symbol and one wordmark in every current master.** `lockup-horizontal*` is `symbol.svg` translated by −32 in x. `lockup-stacked*` is the symbol scaled ×1.5: pen 48, top bar 45, gap 96. The badge glyph equals the app-icon glyph at ×0.736. The wordmark outlines are identical in all lockups. Only one difference turned up: app-icon and badge block coordinates differ by ≤ 0.01, because two generators produced them (P3-6).
- **i-dot rhymes with the symbol block.** Both are tilted −15.0°. The corner radius / side ratio is 8/60 = 0.133 for the block and 3.81/28.6 = 0.133 for the dot. The dot is centred on the i stem (x 361.93 against 361.93), 15.0 above it, which matches the letter gaps (14.3–17.1).
- **Frame strokes are consistent:** verticals 32, horizontals 30 (top and bottom), outer radius 16 on all four corners. Block 60, r 8, centred at (120, 104.0).
- **Block clearances:** 14.4 to the top stubs, 21.1 to the side walls and 39.1 to the bottom bar. All are above 1.5 px at 32 px glyph size.
- **Colour contrast:** violet on white 5.70, white on `#110A22` 19.3, lime on `#110A22` 15.0, lime on violet 4.45 (app icon), violet dot against ink letters 3.16. The colour lockup balances: the symbol is heavier (pen 32 against a wordmark stem of 26, 1.23×; ink coverage 62.6 % of its box against 39.4 % for the word), but violet is lighter than ink, so the mean luminance is 0.47 against 0.61. That is acceptable for a symbol.
- **Overshoot:** the symbol's flat top and bottom sit exactly on the cap line and baseline. Its r16 corners already reduce its visual extent, so no overshoot is needed. The t foot overshoots the baseline by 2.5 (font).

---

## P1: must fix before export

### P1-1. The favicon needs a dedicated pixel drawing at 16 and 32 px

**Evidence.** `favicon.svg` is the master symbol cropped to viewBox 28..212 (184 units). At 16 px that is 11.5 units per px:

- The frame edge lands at 0.35 px, so every outer edge is a half-tone column or row.
- The 30-unit top bar becomes 2.6 px and the 64-unit gap 5.6 px.
- The 14.4-unit block-to-stub clearance becomes 1.25 px, so it fills with tint.

In `favicon-pixels.png` (top left) the block fuses with the left stub and the top row into one violet mass: the mark reads as a lidded box, not as an open frame with a falling block. The same thing shows in the mockup's "Favicon 16 px, shown 4×", in both light and dark. At 32 px all four outer edges are 1 px half-tone (`favicon-pixels.png`, bottom left).

`references/deliverables.md` requires the favicon glyph to be redrawn rather than scaled down.

**Fix.** Add `favicon-16.svg` and `favicon-32.svg` on an integer pixel grid with `shape-rendering="crispEdges"` on the frame. Build `favicon.ico` (16 + 32) and the 32/48 px PNGs from them. Keep the vector `favicon.svg` for ≥ 48 px and high-DPI.

- **16 px** (`favicon-16-proposal.svg`):
  - Frame outer 1..15.
  - Walls, top and bottom bars all 3 px. The 30/32 horizontal correction cannot be expressed at this size.
  - Gap x 6..10 (4 px). Stubs are 5 px, with a 2 px return over the counter.
  - Block 4 × 4 px at x 6..10, y 5..9, **axis-aligned**: a −15° tilt cannot be drawn in 4 px and only produces mush. Clearance is 1 px to the top bar level, 2 px to the walls and 3 px to the bottom.
  - Gap width equals block width, so "the piece fits through" still reads.
- **32 px** (`favicon-32-proposal.svg`):
  - Frame outer 2..30, walls and bars 5 px, gap x 11..21 (10 px).
  - Block side 9 px, tilted −15°, r 1.2, centred at (16, 14). The frame is pixel-snapped; the block is left antialiased because it is the only element that should look soft.
- Re-run the proof sheet on both and replace the favicon row in the mockups.

### P1-2. The app icon can't be reused for Android adaptive, and the platform icon set is incomplete

**Evidence.** The glyph fills 54 % of the tile (55.2..184.8 on 240). Its farthest point is the rounded outer corner, 86.8 units from the centre: 36.1 % of the canvas. The Android adaptive guaranteed-visible circle is 33/108 = 30.6 % (`app-icon-zones.png`, red circle). Used as a 108 dp foreground, the circle and squircle masks would clip the frame corners. The maskable 40 % circle passes (36.1 < 40). iOS passes (54 % on a full-bleed square, no clipping).

The release-build work is already on `develop` (`chore(mobile): version 0.1.0 (2)`), and the Expo template icons are still in place.

**Fix.** Export these as separate masters, all from one shared glyph definition:

- **Android adaptive:**
  - `adaptive-foreground.svg` (108 canvas, transparent): glyph at **44 %** of the canvas (scale 0.815 × the app-icon glyph). The corner radius is then 29.4 % of the canvas, under 30.6 %.
  - Background colour `#7C3AED`.
  - `adaptive-monochrome.svg`: same geometry, frame and block both solid, alpha only.
- **iOS:** `app-icon-dark.svg` (Fresh dark: background `#110A22`, frame `#F4F0FF`, block `#C6F432`) and a tinted-ready single-layer glyph. Keep the core shape identical across appearances (platform-specs, Apple section).
- **Web:** 180 px apple-touch-icon (opaque), plus manifest 192/512 `any` and a separate 512 `maskable` icon (glyph ≤ 80 % diameter, so the current 54 % passes).

---

## P2: should fix

### P2-1. Open the t–z pair by 4 units

**Evidence.** The minimum outline distance is 10.3 for t–z, against 12.9 for K–w, 14.3 for w–i and 17.1 for i–t. The mean row gap in the x-height band, with each row capped at 30, is 23.4 for t–z against 26.8–29.1 for the others. That makes t–z 13–20 % tighter than every other pair.

The t crossbar (y 70.1–92.1, ends x 470.8) and the z top bar (y 70.1–92.0, starts x 482.7) are on exactly the same band with 11.9 between them. At 28–40 px they read as one bar, so "tz" becomes a ligature: see the 40 px renders in `lockup-gap-scale.png`. The −7 → −5 fix in v6 stopped them touching but did not even out the rhythm.

**Fix.** Change the t–z kern from −5 to **−1** (+4): minimum distance 14.3, capped gap 24.8. Leave K–w alone: tightening it by 3 only drops its minimum to 10.2 (the K arm against the w's top) and improves the capped gap by just 0.4.

### P2-2. Widen the top gap from 64 to 72 so the block visibly fits through it

**Evidence.** The block is 60 square, but rotated −15° it spans **69.9** units across (x 85.0–154.9), while the gap is 64 (x 88–152). Both of the block's side corners sit under the stubs (`symbol-gap-vs-block.png`, red lines). This undercuts the mark's story, "the last piece drops in through the opening": as drawn, the piece is too wide for the hole. Gap/pen is 2.0.

**Fix.** Set the gap to **72**: stubs end at x 84 and start at x 156, and their return over the counter is 20 (0.63 pen, was 0.75). The block clears the opening by 0.5–1 per side, and the 16/32 px renders stay legible (`symbol-gap-vs-block.png`, middle row). 76 also works but makes the stubs stubby. Propagate the change to:

- `symbol*`, `lockup-*`, `app-icon`, `favicon` and the stacked lockup (×1.5 → gap 108);
- the badge (×0.736 → gap 53.0, at x 93.5..146.5 in tile coordinates).

### P2-3. Widen the horizontal lockup gap from 48 to 56

**Evidence.**

- Symbol → K is 48: two parallel verticals, the symbol's 32 wall facing the K's 26 stem. The mean optical letter gap inside the word is about 29–31 (capped-40 metric: 29.9–36.8). The symbol therefore sits only about 1.5 letter-spaces from the K.
- The frame reads partly as a bracket (provenance culture note), so at 48 the lockup tends to read as "[▪]Kwitz", one string, rather than symbol + name.
- `lockup-gap-scale.png`: row 1 (48) is the tightest; 56–64 separates cleanly at both large size and 40 px.

**Fix.** Set the gap to **56** (0.32 cap, about 1.9 letter gaps). Update `lockup-horizontal*` and the minimum-gap rule ("never below 1.25 S" → "never below 1.5 S = 48"). If P3-1 is adopted, use 56 with the 1.1× symbol (row 3).

### P2-4. Reversed and white versions get no irradiation compensation

**Evidence.** `*-reversed` and `*-white` use byte-identical outlines to the dark-on-light masters. On `#110A22` the white frame and white letters look visibly bolder than the colour version on `#FAF8FF`: compare rows 1 and 2 of `reversed-irradiation.png`, at both 700 px and 40 px. The skill's construction rules and `deliverables.md` (dark-mode version: "thin reversed shapes slightly") both require compensation. Row 3 simulates a 1-unit inset: the weight then matches row 1 more closely, and nothing breaks at 40 px.

**Fix.** In `*-reversed` and `*-white` (symbol, wordmark, all lockups), inset every white outline by **0.75 unit** per side. That is −1.5 on the 32 pen (4.7 %) and −1.5 on the 26 stem (5.8 %). Build it as pathops `difference(outline, stroke(outline, 1.5))`. Keep the lime block and lime i-dot unchanged: lime glows less than white. Do not apply the inset to the app icon, which is white on violet, a mid-tone, so irradiation is mild there.

### P2-5. Write the clear-space rule into the files and ship a guidelines page; archive old versions

**Evidence.**

- Clear space is stated as "2 S", but the master viewBoxes carry only a 16-unit margin (0.5 S).
- No `guidelines.md` exists, although `deliverables.md` requires one: variants, clear space, minimum sizes, palette, misuse, file index.
- `final/master/` holds 68 files, of which 47 are superseded `-v1`…`-v5` versions sitting next to the current ones, with names like `lockup-horizontal-colour-v5.svg`. That is a real risk of someone exporting the wrong file.

**Fix.**

- Define clear space = **the gap width** (72 after P2-2; it is self-referential and easy to show), on all sides, measured from the symbol box and the cap band. The i-dot is ignored.
- Write `final/guidelines.md` with the following minimum sizes, re-verified after P2-1/P2-3:
  - L1 ≥ 28 px tall
  - L3 ≥ 64 px
  - L4 ≥ 32 px
  - the symbol ≥ 24 px; use `favicon-16/32` below that.
- Move every `*-vN.*` master and proof to `final/archive/`.

---

## P3: nice to have

1. **Symbol scale in L1.** At exactly 1.00 × cap height, the dense square looks slightly small against a five-letter word. In `lockup-gap-scale.png` row 3 (symbol **1.10 ×** cap, centred on the cap band at y 23.2..216.8, gap 56) the two halves balance better. The symbol top then also lands within 1.3 of the i-dot top (21.9), so the dot gets a reason to sit above the cap line. If you adopt this, draw the lockup symbol with pen 29/27 so that ×1.1 keeps the effective 32/30 weight.
2. **i-dot fine-tuning.**
   - **Radius.** The corner radius is 3.81 on a 28.6 side: 0.6 px at a 28 px cap height, so the dot renders as a sharp square at every UI size, while the symbol block visibly has rounded corners. Small shapes need a proportionally larger radius to look like the same shape: raise it to **5.0** (0.175 × side).
   - **Height.** The dot's top is 10.1 above the cap line (5.7 % of cap). If P3-1 is not adopted, lower the dot by 4 (top at 26, stem clearance 11.0, still 1.7 px at a 28 px cap).
3. **App-icon optical centre.** The glyph's mass centroid is at y **122.9** on the 240 tile (the open top and the full bottom bar pull it down; symbol-only centroid 124.3 against a box centre of 120). Move the glyph up **3** units (frame 52.2..181.8) so the mass sits on the tile centre. Do the same for the badge tile.
4. **Stacked lockup gap.** Symbol base → cap line is 60, but the i-dot sits right under the symbol's bottom bar (x 345–378 is inside the symbol's 161.7–425.6 span), leaving only **49.9** of air (0.19 of the 264 symbol). Increase the gap to **80** to the cap line (dot clearance 70, 0.27 symbol).
5. **Dark favicon colour.** `prefers-color-scheme: dark` swaps both shapes to `#A78BFA`: 4.43:1 on a Chrome dark tab (`#35363A`), with no accent. Every other dark-mode asset uses white frame + lime block. Use `#F4F0FF` frame + `#C6F432` block in the dark branch, matching the dark header lockup and app-icon-dark. That gives 12+:1 and one dark identity.
6. **SVG hygiene and single source.**
   - One-colour files hard-code `#000000` and `#FFFFFF`; use `fill="currentColor"`.
   - No file has `role="img"` or `<title>Kwitz</title>`.
   - `app-icon.svg` has degenerate `C240 0 240 0 240 0` corner curves; use a plain `rect`.
   - Generate symbol, app icon, favicon and lockups from one script (today `final.py` and `master_v6.py` disagree by 0.01 on the block). This prevents drift when P2-2 changes the gap.

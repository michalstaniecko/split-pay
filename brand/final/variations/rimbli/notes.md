# Rimbli wordmark: typeface preview (2026-12-05)

## Decisions (owner)

1. **The app name is now "Rimbli"**, replacing "Kwitz".
2. **Wordmark typeface: Saira** (replacing Bricolage Grotesque). Its squarish rounds match the
   symbol's rounded-square geometry.

## As previewed

- Saira, variable font, `wght` 480 (`wdth` 100). At 480 the stem relative to the symbol matches the
  previous wordmark (25.9 vs 26).
- L1 horizontal lockup with the unchanged symbol.
- Tilted block-dot in the accent colour on the **last** i; the **first** i gets a square, untilted
  dot in the text colour. No round dots.
- Default Saira kerning; the final wordmark still needs an optical kerning pass.
- Colours unchanged: violet `#7C3AED`, ink `#1A1033`, lime `#C6F432` on dark.

## Alternatives considered

- Kept in the comparison: Bricolage Grotesque (reference), Barlow, Bai Jamjuree (runner-up, softer),
  Rubik, Exo 2 (too techy).
- Dropped early: Oxanium, Tomorrow, Changa.

## Files

- `rimbli-square.png`: the Saira preview the decision was made on.
- `rimbli-preview.png`: the first round of the comparison.
- `gen.py`, `gen_square.py`: quick-preview scripts only. They import `brand/final/source/kwitz.py`
  and read fonts from a temporary scratch folder, so they do not run as-is from the repo. The final
  wordmark must be rebuilt through the regular build.

## Font (not committed)

Fonts are never committed (see `brand/provenance.md`). Saira comes from
[github.com/google/fonts](https://github.com/google/fonts), path `ofl/saira/Saira[wdth,wght].ttf`.
The google/fonts commit used for the preview was not recorded; the file used had
SHA-256 `9d050fc5a01c85f74c4257c207d50b55d1e40c37308c642f974a2c5003231dde`. Pin a commit when
extending `brand/final/source/fetch_fonts.py` for Saira.

Licence: SIL Open Font License 1.1, "Copyright 2020 The Saira Project Authors
(https://github.com/Omnibus-Type/Saira)" (`ofl/saira/OFL.txt` in google/fonts).

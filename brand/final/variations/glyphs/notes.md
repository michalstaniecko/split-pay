# Glyph customisation variations (Bricolage Grotesque, i dot = tilted block)

Base: wght 435, opsz 96, wdth 100, cap height = symbol height, t–z −4; every variant keeps the dot-block (0.9 × dot width, −15°). Sheet: `sheet.png`, red line in the close-ups = unmodified font outline.

- **G1 Accent dot**: only the dot-block's colour changes (violet on ink, lime on dark), letters untouched; the strongest symbol link, and the only one still visible at 28 px.
- **G2 Angled t**: the t stem top is cut at −15°, parallel to the dot-block beside it; a quiet rhyme at large sizes, invisible (and harmless) at 28–32 px.
- **G3 Soft corners**: every outer corner rounded with the dot-block's own radius (r 3.8), inner corners left sharp, the symbol's logic; coherent and friendly, but the effect is very subtle.
- **G4 Block angles**: G2 plus the free ends of the z bars cut parallel to the block's sides; adds a slight forward lean to the z, the most visible glyph edit, still calm.

Dropped after rendering: K arm top cut at −15° (made a sharp spur), K stem slit (looked like a stencil defect), z top bar with a gap (read as a broken z), rounded inner K corners (softened its character).
Source: `final/source/glyphs_variations.py <fonts-dir>` (with `glyphs_core.py`; reuses `fonts_compare.py`).

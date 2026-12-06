"""Historical (v5 symbol + v4 wordmark). Superseded by kwitz.py, which writes every current master;
do not point this at final/master (it would overwrite v7 with v5 files)."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import *
from sym import symbol
from word import wordmark
from build import write, VIOLET, LIME, INK, WHITE

out = sys.argv[1]
SYM = dict(caps='butt', B=60, gap=64, cy=104, br=8, top=True)   # v5: gap on top, block drops in
WORD = dict(d=56, e=80, sp={'Kw': 12})
GAP = 64
loop, block = symbol(**SYM)
word, _ = wordmark(**WORD)
wb = bounds(word); wr = int(round(wb[2]))
ways = {                       # name: (loop, block, word)
    '': ('#000', '#000', '#000'),
    '-colour': (VIOLET, VIOLET, INK),
    '-reversed': (WHITE, LIME, WHITE),
    '-white': (WHITE, WHITE, WHITE),
}
for suf, (cl, cb, cw) in ways.items():
    write(f'{out}/symbol{suf}.svg', '0 0 240 240', [(loop, cl), (block, cb)])
    write(f'{out}/wordmark{suf}.svg', f'-16 0 {wr + 32} 240', [(word, cw)])
    dx = 208 + GAP
    write(f'{out}/lockup-horizontal{suf}.svg', f'16 0 {dx + wr + 16} 240',
          [(loop, cl), (block, cb), (shifted(word, dx), cw)])
    # stacked: symbol centred over the wordmark, gap 48 (1.5 strokes)
    sx = (wr - 240) / 2
    write(f'{out}/lockup-stacked{suf}.svg', f'-16 16 {wr + 32} {176 + 48 + 181 + 16}',
          [(shifted(loop, sx), cl), (shifted(block, sx), cb), (shifted(word, 0, 176 + 48 - 28 + 4), cw)])
# app icon: full-bleed flat violet, symbol in white + lime, glyph sized to the Android safe zone
k = 0.54 * 240 / 176           # glyph = 54% of canvas
off = 120 - 120 * k
icon = [(rrect(0, 0, 240, 240, 0), VIOLET), (scaled(loop, k, off, off), WHITE), (scaled(block, k, off, off), LIME)]
write(f'{out}/app-icon.svg', '0 0 240 240', icon)
print('ok', wb)
# favicon: tight crop (glyph 32..208 in a 184 box), violet on light tabs, dark-mode violet on dark tabs
fl, fb = d(loop), d(block)
open(f'{out}/favicon.svg', 'w').write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="28 28 184 184">'
    '<style>path{fill:#7C3AED}@media (prefers-color-scheme:dark){path{fill:#A78BFA}}</style>'
    f'<path d="{fl}"/><path d="{fb}"/></svg>\n')

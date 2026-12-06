"""Historical: superseded by kwitz.py (v7), which writes every current master; do not point this at
final/master. Still imported by colourways.py and the variation scripts.

Master set v6: v5 symbol + Bricolage wordmark (T1 + G1, t-z refined), lockups L1 / L3 / L4.

  python master_v6.py <fonts-dir> ../master

Needs uharfbuzz, skia-pathops, fontTools (see wordmark_t1.py). Writes, without version suffix:
  wordmark{,-colour,-reversed,-white}.svg
  lockup-horizontal{...}.svg   L1: symbol height = cap height, on the baseline, gap 1.5 S
  lockup-stacked{...}.svg      L3: symbol 1.5 x cap height, centred, gap 1.25 S' to the cap line
  lockup-badge{-colour,-reversed}.svg   L4: app-icon tile (glyph 54 %) beside the word, gap 2 S of the glyph
Colourways: '' black one-colour, -colour ink text + violet symbol + violet i-dot (white bg),
-reversed white text + white loop + lime block + lime i-dot (dark bg), -white one-colour reversed.
"""
import sys, os, copy
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import pathops
from fontTools.svgLib.path import parse_path
from fontTools.pens.transformPen import TransformPen
from fonts_compare import LOOP, BLOCK, VIOLET, LIME, INK, WHITE
from wordmark_t1 import T1, set_word, svgd

S = 32  # symbol stroke at master scale (symbol art 176 = 5.5 S)
# v6 = T1 with one optical fix: t-z -7 -> -5 (the t foot touched the z bottom bar at 28 px cap)
V6 = copy.deepcopy(T1); V6['kern'][3] = -5

WAYS = {  # suffix: (loop, block, text, i-dot)
    '': ('#000000', '#000000', '#000000', '#000000'),
    '-colour': (VIOLET, VIOLET, INK, VIOLET),
    '-reversed': (WHITE, LIME, WHITE, LIME),
    '-white': (WHITE, WHITE, WHITE, WHITE),
}


def tf(d, k=1, dx=0, dy=0):
    p = pathops.Path(); parse_path(d, TransformPen(p.getPen(), (k, 0, 0, k, dx, dy)))
    return svgd(p)


def sym(k, x, y):
    """Symbol art (176 box at 32,32 on the 240 grid) scaled by k, top-left at x,y."""
    return tf(LOOP, k, x - 32 * k, y - 32 * k), tf(BLOCK, k, x - 32 * k, y - 32 * k)


def rr(x, y, w, h, r):
    return (f'M{x+r:g} {y:g}H{x+w-r:g}A{r:g} {r:g} 0 0 1 {x+w:g} {y+r:g}V{y+h-r:g}A{r:g} {r:g} 0 0 1 {x+w-r:g} {y+h:g}'
            f'H{x+r:g}A{r:g} {r:g} 0 0 1 {x:g} {y+h-r:g}V{y+r:g}A{r:g} {r:g} 0 0 1 {x+r:g} {y:g}Z')


def write(path, box, layers, pad=16):
    x0, y0, x1, y1 = box
    vb = f'{x0-pad:.2f} {y0-pad:.2f} {x1-x0+2*pad:.2f} {y1-y0+2*pad:.2f}'.replace('.00', '')
    body = ''.join(f'<path fill="{c}" d="{d}"/>' for d, c in layers)
    open(path, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>\n')


def word_parts(fonts_dir):
    word, block, info = set_word(fonts_dir, V6)
    return svgd(word), svgd(block), info


def layouts(wd, bd, info):
    """Geometry of each lockup: dict name -> (box, [(role, d)]) with roles loop/block/text/dot/tile."""
    l, t, r, b = info['bounds']; top = info['block'][1]
    W = r
    out = {}
    # L1
    k = 1.0; sx = 176 + 1.5 * S
    lp, bk = sym(k, 0, 32)
    out['horizontal'] = ((0, top, sx + W, b), [('loop', lp), ('block', bk), ('text', tf(wd, 1, sx)), ('dot', tf(bd, 1, sx))])
    # L3
    k = 1.5; h = 176 * k; g = 1.25 * S * k; y = 32 - g - h
    lp, bk = sym(k, W / 2 - h / 2, y)
    out['stacked'] = ((0, y, W, b), [('loop', lp), ('block', bk), ('text', wd), ('dot', bd)])
    # L4
    T = 240; k = 0.54 * T / 176; g = 2 * S * k; gl = 176 * k; ty = 120 - T / 2
    lp, bk = sym(k, (T - gl) / 2, ty + (T - gl) / 2)
    out['badge'] = ((0, ty, T + g + W, ty + T), [('tile', rr(0, ty, T, T, 0.225 * T)), ('loop', lp), ('block', bk),
                                                  ('text', tf(wd, 1, T + g)), ('dot', tf(bd, 1, T + g))])
    return out


def paint(parts, loop, block, text, dot, tile=VIOLET):
    col = dict(loop=loop, block=block, text=text, dot=dot, tile=tile)
    return [(d, col[role]) for role, d in parts]


def build(fonts_dir, out):
    wd, bd, info = word_parts(fonts_dir)
    l, t, r, b = info['bounds']
    for suf, (cl, cb, ct, cd) in WAYS.items():
        write(f'{out}/wordmark{suf}.svg', (0, info['block'][1], r, b), [(wd, ct), (bd, cd)])
    for name, (box, parts) in layouts(wd, bd, info).items():
        if name == 'badge':
            write(f'{out}/lockup-badge-colour.svg', box, paint(parts, WHITE, LIME, INK, VIOLET))
            write(f'{out}/lockup-badge-reversed.svg', box, paint(parts, WHITE, LIME, WHITE, LIME))
            continue
        for suf, cols in WAYS.items():
            write(f'{out}/lockup-{name}{suf}.svg', box, paint(parts, *cols))
    return wd, bd, info


if __name__ == '__main__':
    wd, bd, info = build(sys.argv[1], sys.argv[2])
    print(info)

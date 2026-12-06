"""Lockup layout variations L1-L4: v5 symbol + Bricolage i-dot-block wordmark (as is).

  python lockups_variations.py   (writes ../variations/lockups/; the sheet.png was made with a scratch script)
"""
import sys, re, os, subprocess, tempfile
import pathops
from fontTools.svgLib.path import parse_path
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.svgPathPen import SVGPathPen

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else f'{ROOT}/variations/lockups'
VIOLET, LIME, INK, WHITE = '#7C3AED', '#C6F432', '#1A1033', '#FFFFFF'
S = 32  # symbol stroke at master scale (symbol art 176 = 5.5 S)

def getd(f):
    return re.findall(r' d="([^"]+)"', open(f).read())

LOOP, BLOCK = getd(f'{ROOT}/master/symbol-colour.svg')
WORD = getd(f'{ROOT}/wordmark-options/fonts/bricolage-26-idot-wordmark.svg')[0]
# word: K left 0, cap line 32, x-height 70, baseline 208, i-dot block top 22.6, right 589.3

def tf(d, k, dx, dy):
    p = pathops.Path(); parse_path(d, TransformPen(p.getPen(), (k, 0, 0, k, dx, dy)))
    sp = SVGPathPen(None, ntos=lambda v: ('%.2f' % v).rstrip('0').rstrip('.')); p.draw(sp)
    return sp.getCommands(), p.bounds

def sym(k, x, y):
    """Symbol art (176 box, origin 32,32) scaled by k with top-left at x,y."""
    return tf(LOOP, k, x - 32 * k, y - 32 * k)[0], tf(BLOCK, k, x - 32 * k, y - 32 * k)[0]

def rr(x, y, w, h, r):
    return (f'M{x+r} {y}H{x+w-r}A{r} {r} 0 0 1 {x+w} {y+r}V{y+h-r}A{r} {r} 0 0 1 {x+w-r} {y+h}'
            f'H{x+r}A{r} {r} 0 0 1 {x} {y+h-r}V{y+r}A{r} {r} 0 0 1 {x+r} {y}Z')

def svg(path, box, layers, pad):
    x0, y0, x1, y1 = box
    vb = f'{x0-pad:.2f} {y0-pad:.2f} {x1-x0+2*pad:.2f} {y1-y0+2*pad:.2f}'
    body = ''.join(f'<path fill="{c}" d="{d}"/>' for d, c in layers)
    open(path, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>\n')

WB = (0, 22.56, 589.29, 210.55)  # word bounds

def variants():
    V = {}
    # L1: symbol height = cap height (k 1), bottoms on the baseline, gap 1.5 S
    k = 1.0; g = 1.5 * S * k; sx = 176 * k + g
    V['L1'] = dict(k=k, parts=(sym(k, 0, 32), tf(WORD, 1, sx, 0)[0]), box=(0, 22.56, sx + 589.29, 210.55),
                   pad=2 * S * k)
    # L2: symbol 1.25x cap height, centred on the cap band (overhangs cap line and baseline by 22), gap 1.5 S'
    k = 1.25; h = 176 * k; g = 1.5 * S * k; sx = h + g; y = 120 - h / 2
    V['L2'] = dict(k=k, parts=(sym(k, 0, y), tf(WORD, 1, sx, 0)[0]), box=(0, y, sx + 589.29, y + h), pad=2 * S * k)
    # L3: stacked, symbol 1.5x cap height (45 % of the word width), centred on the word, gap symbol -> cap line 1.25 S'
    k = 1.5; h = 176 * k; g = 1.25 * S * k; cx = 589.29 / 2; y = 32 - g - h
    V['L3'] = dict(k=k, parts=(sym(k, cx - h / 2, y), tf(WORD, 1, 0, 0)[0]), box=(0, y, 589.29, 210.55),
                   pad=2 * S * k)
    # L4: badge lockup: app-icon tile (glyph 54 %) beside the word; tile = 240 centred on the cap band
    T = 240; k = 0.54 * T / 176; g = 2 * S * k; r = 0.225 * T
    gl = 176 * k; ty = 120 - T / 2
    V['L4'] = dict(k=k, tile=(rr(0, ty, T, T, r)), parts=(sym(k, (T - gl) / 2, ty + (T - gl) / 2), tf(WORD, 1, T + g, 0)[0]),
                   box=(0, ty, T + g + 589.29, ty + T), pad=2 * S * k)
    return V

def write_all():
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    for vid, v in variants().items():
        (loop, block), word = v['parts']
        tile = v.get('tile')
        for way, bg in (('colour', None), ('reversed', None)):
            if tile:
                cl = [(tile, VIOLET), (loop, WHITE), (block, LIME), (word, INK if way == 'colour' else WHITE)]
            elif way == 'colour':
                cl = [(loop, VIOLET), (block, VIOLET), (word, INK)]
            else:
                cl = [(loop, WHITE), (block, LIME), (word, WHITE)]
            svg(f'{OUT}/{vid}-lockup-{way}.svg', v['box'], cl, v['pad'])
        b = v['box']; meta[vid] = (b[3] - b[1], b[3] - b[1] + 2 * v['pad'])
    # L4b: square social avatar, wordmark inside the tile below the symbol
    T = 240; ws = 168 / 589.29; k = 0.42 * T / 176; gl = 176 * k; g = 1.0 * S * k
    wh = (210.55 - 22.56) * ws; tot = gl + g + (208 - 32) * ws + (32 - 22.56) * ws
    y0 = (T - tot) / 2
    loop, block = sym(k, (T - gl) / 2, y0)
    wd = tf(WORD, ws, (T - 589.29 * ws) / 2, y0 + gl + g + (32 - 22.56) * ws - 22.56 * ws + 0)[0]
    if True:
        svg(f'{OUT}/L4b-avatar.svg', (0, 0, T, T), [(rr(0, 0, T, T, T * .225), VIOLET), (loop, WHITE), (block, LIME), (wd, WHITE)], 0)
    meta['L4b'] = (T, T)
    return meta

if __name__ == '__main__':
    print(write_all())

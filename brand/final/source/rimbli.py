"""Rimbli wordmark and lockups (archived: the name is now Tabwick, see tabwick.py, which imports
helpers from here; the Rimbli masters are in ../archive/rimbli/).

  python rimbli.py [<fonts-dir>] ../master

Writes wordmark, lockup-horizontal (L1, main), lockup-stacked (L3) and lockup-badge (L4), each
as '' (one colour, currentColor = black), -colour, -reversed and -white. The symbol, app icon
and favicon do not depend on the name and still come from kwitz.py (same SYM parameters).
<fonts-dir> holds saira/Saira[wdth,wght].ttf from google/fonts (fetch_fonts.py, gitignored);
it defaults to $BRAND_FONTS_DIR, else ./fonts. Needs uharfbuzz, skia-pathops and fontTools.

Wordmark: Saira (SIL OFL 1.1), wdth 100, wght found so that the l stem is 26 grid units at the
176-unit cap height (480); outlined, Saira's GPOS kerning plus the optical KERN below.
The last i carries the symbol's block in miniature as its dot (tilted -15, accent colour, top
on the b/l ascender line, which Saira sets 14 units above the cap line and so above the L1
symbol's top, the Kwitz reference); the first i gets a square, untilted dot in the text colour, centred on
the block-dot's centre line. Geometry, insets, trim boxes and lockup proportions are
kwitz.py's (L1 gap 56 at symbol 1.1 x cap, L3 symbol 1.5 x with gap 80, L4 tile 240).
"""
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import pathops
import uharfbuzz as hb
from fonts_compare import FONTS_DIR, load, make_font, cap_top, x_height, find_wght, rect, CAP, BASE
from geo import rrect, d as svgd
from kwitz import (VIOLET, LIME, INK, WHITE, CUR, SYM, L1, L3, L4, symbol, rounded_square, moved,
                   hslice, inset, glyph, min_dist, bbox, icon_glyph, paint)

TEXT = 'Rimbli'
# kern: pair 0 = R-i, 1 = i-m, 2 = m-b, 3 = b-l, 4 = l-i; grid units on top of Saira's GPOS.
# Optical pass (mid-x-height ink gaps before -> after: 61.8/41.1/41.3/35.9/41.1 ->
# 57.8/41.1/41.3/37.9/41.1): R-i tightened, the R's open leg leaves extra white at the i;
# b-l opened, Saira's flat-sided bowl reads as a stem, so it gets near stem-to-stem spacing.
WORD = dict(font='saira', wdth=100, stem=26, kern={0: -4, 3: 2},
            dot=dict(scale=1.1, radius=5.0, tilt=-15),      # block-dot, last i (as Kwitz G1)
            plain=dict(scale=1.0, radius=1.5))               # square dot, first i
BLOCK_I, PLAIN_I = 5, 1


def stem_slice(p, xh):
    return hslice(p, (xh + BASE) / 2 - .5, (xh + BASE) / 2 + .5).bounds


def drop_dot(g):
    """The i without its font dot (the topmost contour)."""
    cs = sorted(g.contours, key=lambda c: c.bounds[1])
    out = pathops.Path()
    for c in cs[1:]:
        out.addPath(c)
    return out


def set_word(fonts_dir, v=WORD, dot_top=None):
    """'Rimbli' in grid units, R's left edge at 0. Returns (text path incl. the plain dot,
    block-dot path, info, glyph paths)."""
    _, face, tt = load(v['font'], fonts_dir)
    axes = {'wdth': v['wdth']}
    wght = find_wght(face, tt, axes, v['stem'])
    f = make_font(face, axes, wght)
    s = CAP / cap_top(f, tt)
    buf = hb.Buffer(); buf.add_str(TEXT); buf.guess_segment_properties()
    hb.shape(f, buf, {'kern': True, 'liga': False})
    x = -f.get_glyph_extents(buf.glyph_infos[0].codepoint).x_bearing * s
    glyphs, gpos = [], []
    for i, (inf, pos) in enumerate(zip(buf.glyph_infos, buf.glyph_positions)):
        glyphs.append(glyph(f, inf.codepoint, s, x + pos.x_offset * s))
        x += pos.x_advance * s + v['kern'].get(i, 0)
    xh = BASE - x_height(f, tt) * s
    font_dot = sorted(glyphs[PLAIN_I].contours, key=lambda c: c.bounds[1])[0].bounds
    for gi in (BLOCK_I, PLAIN_I):
        glyphs[gi] = drop_dot(glyphs[gi])
    # block-dot: the symbol's block in miniature, top on dot_top (the L1 symbol top)
    sb = stem_slice(glyphs[BLOCK_I], xh); sw = sb[2] - sb[0]
    dv = v['dot']; side = sw * dv['scale']
    dot = rounded_square((sb[0] + sb[2]) / 2, 0, side, dv['radius'], dv['tilt'])
    top = dot_top if dot_top is not None else glyphs[4].bounds[1]   # the l's ascender line
    dot = moved(dot, 0, top - dot.bounds[1])
    cy = (dot.bounds[1] + dot.bounds[3]) / 2
    # plain dot: square, untilted, stem-wide, same centre line as the block-dot
    pb = stem_slice(glyphs[PLAIN_I], xh); pw = (pb[2] - pb[0]) * v['plain']['scale']
    plain = rounded_square((pb[0] + pb[2]) / 2, cy, pw, v['plain']['radius'], 0)
    word = pathops.Path()
    for g in glyphs:
        word.addPath(g)
    word.addPath(plain)
    word.simplify()
    mid = (xh + BASE) / 2
    gaps = []   # ink gap between neighbours on the x-height middle line (stem-to-stem spacing)
    for a, b in zip(glyphs, glyphs[1:]):
        gaps.append(round(hslice(b, mid - .5, mid + .5).bounds[0] - hslice(a, mid - .5, mid + .5).bounds[2], 1))
    info = dict(wght=wght, stem=round(sw, 2), side=round(side, 2), plain=round(pw, 2), xh=round(xh, 2),
                dot=[round(t, 2) for t in dot.bounds], plain_dot=[round(t, 2) for t in plain.bounds],
                font_dot=[round(t, 2) for t in font_dot],
                stem_top=round(glyphs[BLOCK_I].bounds[1], 2),
                dot_clear=round(glyphs[BLOCK_I].bounds[1] - dot.bounds[3], 2),
                plain_clear=round(glyphs[PLAIN_I].bounds[1] - plain.bounds[3], 2),
                bounds=[round(t, 2) for t in word.bounds],
                glyphs=[[round(t, 2) for t in g.bounds] for g in glyphs],
                mid_gaps=gaps,
                min_dist=[round(min_dist(a, b), 1) for a, b in zip(glyphs, glyphs[1:])])
    return word, dot, info, glyphs


# ---- layouts -------------------------------------------------------------------------------
def layouts(word, dot, info):
    """name -> list of (role, path). Roles: loop, block, text, dot."""
    W = info['bounds'][2]
    out = {'wordmark': [('text', word), ('dot', dot)]}
    n = SYM['box'] * L1['k']; y = 120 - n / 2
    lp, bk = symbol(0, y, L1['k'], keep_pen=True)
    sx = n + L1['gap']
    out['lockup-horizontal'] = [('loop', lp), ('block', bk), ('text', moved(word, sx)), ('dot', moved(dot, sx))]
    n = SYM['box'] * L3['k']
    lp, bk = symbol(W / 2 - n / 2, 32 - L3['gap'] - n, L3['k'])
    out['lockup-stacked'] = [('loop', lp), ('block', bk), ('text', word), ('dot', dot)]
    return out


def svg_doc(name, box, body, root=''):
    x0, y0, x1, y1 = box
    vb = ' '.join(f'{v:.2f}'.rstrip('0').rstrip('.') for v in (x0, y0, x1 - x0, y1 - y0))
    tid = f'rimbli-{name}-title'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-labelledby="{tid}"{root}>'
            f'<title id="{tid}">Rimbli</title>{body}</svg>\n')


WAYS = {  # suffix: role -> fill; root attributes
    '': (dict(loop=CUR, block=CUR, text=CUR, dot=CUR), ''),
    '-colour': (dict(loop=VIOLET, block=VIOLET, text=INK, dot=VIOLET), ''),
    '-reversed': (dict(loop=WHITE, block=LIME, text=WHITE, dot=LIME), ''),
    '-white': (dict(loop=CUR, block=CUR, text=CUR, dot=CUR), ' color="#FFFFFF"'),
}


def write(out, name, text):
    open(os.path.join(out, name + '.svg'), 'w').write(text)


def build(fonts_dir, out, v=WORD):
    word, dot, info, _ = set_word(fonts_dir, v)   # block-dot top on the ascender line
    for name, parts in layouts(word, dot, info).items():
        box = bbox([p for _, p in parts])     # trim box from the full-weight artwork
        for suf, (fills, root) in WAYS.items():
            thin = suf in ('-reversed', '-white')
            write(out, name + suf, svg_doc(name + suf, box, paint(parts, fills, thin), root))
    # L4 badge: app-icon tile beside the word, tile centred on the cap band
    T = L4['tile']; ty = 120 - T / 2; k = L4['glyph'] * T / SYM['box']
    lp, bk = icon_glyph(T, L4['glyph'], L4['lift'], 0, ty)
    gx = T + L4['gap_pens'] * SYM['sv'] * k
    box = (0, ty, gx + info['bounds'][2], ty + T)
    tile = rrect(0, ty, T, ty + T, 0.225 * T)
    tw, dw = moved(word, gx), moved(dot, gx)
    for suf, tc, text, dc, gl, gb, thin, root in (
            ('-colour', VIOLET, INK, VIOLET, WHITE, LIME, False, ''),
            ('-reversed', VIOLET, WHITE, LIME, WHITE, LIME, True, ''),
            # one-colour: tile with the glyph knocked out, text and dot in the same colour
            ('', CUR, CUR, CUR, None, None, False, ''),
            ('-white', CUR, CUR, CUR, None, None, True, ' color="#FFFFFF"')):
        t = inset(tw) if thin else tw
        if gl:
            body = (f'<rect y="{ty:g}" width="{T}" height="{T}" rx="{0.225 * T:g}" fill="{tc}"/>'
                    f'<path fill="{gl}" d="{svgd(lp)}"/>'
                    f'<path fill="{gb}" d="{svgd(bk)}"/>')
        else:
            knocked = pathops.op(tile, pathops.op(lp, bk, pathops.PathOp.UNION), pathops.PathOp.DIFFERENCE)
            body = f'<path fill="{tc}" d="{svgd(knocked)}"/>'
        body += f'<path fill="{text}" d="{svgd(t)}"/><path fill="{dc}" d="{svgd(dw)}"/>'
        write(out, 'lockup-badge' + suf, svg_doc('lockup-badge' + suf, box, body, root))
    return info


if __name__ == '__main__':
    args = sys.argv[1:]
    info = build(args[0], args[1]) if len(args) > 1 else build(FONTS_DIR, args[0])
    for k, v in info.items():
        print(k, v)

"""Tabwick wordmark and lockups: the name-dependent masters in final/master.

  python kwitz.py [<fonts-dir>] ../master && python tabwick.py [<fonts-dir>] ../master

Run order: kwitz.py first (symbol, app icon, favicon; it also writes the archived Kwitz
wordmark and lockups), then tabwick.py, which overwrites the wordmark and lockups and renames
the accessible name (<title>, its id) of kwitz.py's symbol, app-icon and favicon masters to
Tabwick (their artwork is name-independent and unchanged). rimbli.py
(the previous name, archived in ../archive/rimbli/) is no longer part of the rebuild.

Writes wordmark, lockup-horizontal (L1, main), lockup-stacked (L3) and lockup-badge (L4), each
as '' (one colour, currentColor = black), -colour, -reversed and -white. Parameterised from
rimbli.py: same font, weight rule, dot, colourways, insets, trim boxes and lockup proportions.
<fonts-dir> holds saira/Saira[wdth,wght].ttf from google/fonts (fetch_fonts.py, gitignored);
it defaults to $BRAND_FONTS_DIR, else ./fonts. Needs uharfbuzz, skia-pathops and fontTools.

Wordmark: Saira (SIL OFL 1.1), wdth 100, wght found so that the stem is 26 grid units at the
176-unit cap height (480); outlined, Saira's GPOS kerning plus the optical KERN below.
The single i carries the symbol's block in miniature as its dot (tilted -15, accent colour),
its top on the T's cap line (owner decision, step 8b review; Rimbli used the b/l ascender
line, 14 units higher).
"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import pathops
import uharfbuzz as hb
from fonts_compare import FONTS_DIR, load, make_font, cap_top, x_height, find_wght, CAP, BASE
from geo import rrect, d as svgd
from kwitz import (VIOLET, LIME, INK, WHITE, CUR, SYM, L1, L3, L4, symbol, rounded_square, moved,
                   hslice, inset, glyph, min_dist, bbox, icon_glyph, paint)
from rimbli import stem_slice, drop_dot, WAYS, write

TEXT = 'Tabwick'
# kern: pair 0 = T-a, 1 = a-b, 2 = b-w, 3 = w-i, 4 = i-c, 5 = c-k; grid units on top of Saira's GPOS.
# Optical pass, judged from renders (-16 / -22 / -28 for T-a compared). Mid-x-height ink gaps
# before -> after: 79.6/41.4/39.7/47.5/35.9/96.8 -> 57.6/41.4/39.7/45.5/35.9/94.8 (the c's open
# side faces the k, so its mid-line gap runs to the c's back; the outline distance c-k is
# 32.6 -> 30.6). T-a: Saira does not kern the pair, so the a sat 19.6 clear of the bar's end and
# left a hole; -22 tucks it 2.4 under the bar. w-i: the w's open top leaves extra white. c-k:
# the c's open side reads as a wide gap. a-b, b-w and i-c already match the stem-to-stem rhythm.
WORD = dict(font='saira', wdth=100, stem=26, kern={0: -22, 3: -2, 5: -2},
            dot=dict(scale=1.1, radius=5.0, tilt=-15))      # block-dot on the i (as Kwitz G1)
BLOCK_I, CAP_I = 4, 0                                        # the i; the T, whose cap line sets the dot top


def set_word(fonts_dir, v=WORD, dot_top=None):
    """'Tabwick' in grid units, T's left edge at 0. Returns (text path, block-dot path, info,
    glyph paths)."""
    _, face, tt = load(v['font'], fonts_dir)
    axes = {'wdth': v['wdth']}
    wght = find_wght(face, tt, axes, v['stem'])
    f = make_font(face, axes, wght)
    s = CAP / cap_top(f, tt)
    buf = hb.Buffer(); buf.add_str(TEXT); buf.guess_segment_properties()
    hb.shape(f, buf, {'kern': True, 'liga': False})
    x = -f.get_glyph_extents(buf.glyph_infos[0].codepoint).x_bearing * s
    glyphs = []
    for i, (inf, pos) in enumerate(zip(buf.glyph_infos, buf.glyph_positions)):
        glyphs.append(glyph(f, inf.codepoint, s, x + pos.x_offset * s))
        x += pos.x_advance * s + v['kern'].get(i, 0)
    xh = BASE - x_height(f, tt) * s
    font_dot = sorted(glyphs[BLOCK_I].contours, key=lambda c: c.bounds[1])[0].bounds
    glyphs[BLOCK_I] = drop_dot(glyphs[BLOCK_I])
    sb = stem_slice(glyphs[BLOCK_I], xh); sw = sb[2] - sb[0]
    dv = v['dot']; side = sw * dv['scale']
    dot = rounded_square((sb[0] + sb[2]) / 2, 0, side, dv['radius'], dv['tilt'])
    top = dot_top if dot_top is not None else glyphs[CAP_I].bounds[1]   # the T's cap line
    dot = moved(dot, 0, top - dot.bounds[1])
    word = pathops.Path()
    for g in glyphs:
        word.addPath(g)
    word.simplify()
    mid = (xh + BASE) / 2
    gaps = []   # ink gap between neighbours on the x-height middle line (stem-to-stem spacing)
    for a, b in zip(glyphs, glyphs[1:]):
        gaps.append(round(hslice(b, mid - .5, mid + .5).bounds[0] - hslice(a, mid - .5, mid + .5).bounds[2], 1))
    info = dict(wght=wght, stem=round(sw, 2), side=round(side, 2), xh=round(xh, 2),
                dot=[round(t, 2) for t in dot.bounds], font_dot=[round(t, 2) for t in font_dot],
                stem_top=round(glyphs[BLOCK_I].bounds[1], 2),
                dot_clear=round(glyphs[BLOCK_I].bounds[1] - dot.bounds[3], 2),
                bounds=[round(t, 2) for t in word.bounds],
                glyphs=[[round(t, 2) for t in g.bounds] for g in glyphs],
                mid_gaps=gaps,
                # T-a: the a's ink edge against the end of the T's bar (negative = tucked under)
                t_bar_overhang=round(glyphs[0].bounds[2] - glyphs[1].bounds[0], 1),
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
    tid = f'tabwick-{name}-title'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-labelledby="{tid}"{root}>'
            f'<title id="{tid}">{TEXT}</title>{body}</svg>\n')


NAME_FREE = [f'symbol{s}' for s in ('', '-colour', '-reversed', '-white')] + ['app-icon', 'favicon']


def retitle(out):
    """kwitz.py's name-independent masters, accessible name Kwitz -> Tabwick."""
    for name in NAME_FREE:
        p = os.path.join(out, name + '.svg')
        t = open(p).read()
        if f'>{TEXT}</title>' in t:   # already done (tabwick.py run twice)
            continue
        assert t.count(f'kwitz-{name}-title') == 2 and t.count('>Kwitz</title>') == 1, p
        t = t.replace(f'kwitz-{name}-title', f'tabwick-{name}-title').replace('>Kwitz</title>', f'>{TEXT}</title>')
        open(p, 'w').write(t)


def build(fonts_dir, out, v=WORD):
    retitle(out)
    word, dot, info, _ = set_word(fonts_dir, v)   # block-dot top on the cap line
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

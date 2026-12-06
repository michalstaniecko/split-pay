"""Kwitz master set v7: the single generator for every master in final/master.

  python kwitz.py [<fonts-dir>] ../master && python tabwick.py [<fonts-dir>] ../master

Since the renames (Kwitz -> Rimbli -> Tabwick), only this script's symbol, app-icon and favicon
files are current masters; tabwick.py then overwrites the wordmark and lockups (the Kwitz and
Rimbli ones are archived in ../archive/kwitz/ and ../archive/rimbli/). Run both, in this
order, to rebuild final/master.

One parameter table (below) drives the symbol, wordmark, lockups L1 / L3 / L4, app icon and
favicon, so a change to the symbol (for example its gap) reaches every file. Needs uharfbuzz,
skia-pathops and fontTools; <fonts-dir> is the google/fonts download described in
provenance.md (font files are not in the repo); it defaults to $BRAND_FONTS_DIR, else ./fonts
as filled by fetch_fonts.py. Outputs are plain <path>/<rect> SVGs.

Grid: the 240-unit symbol box, symbol art 176 (cap height), cap line 32, baseline 208.
Every master's viewBox is its trim box (the artwork's ink bounds, no padding); clear space
(the symbol's gap width, on all sides) is a layout rule, see ../guidelines.md.

Colourways ('' one-colour, -colour, -reversed, -white): white shapes in -reversed and -white
are inset by INSET per side against irradiation; lime parts, the app icon and the badge tile
are not.
"""
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import pathops
from pathops import LineCap, LineJoin
from fontTools.pens.transformPen import TransformPen
from fonts_compare import FONTS_DIR, hb, load, make_font, cap_top, x_height, find_wght, rect, CAP, BASE
from geo import rrect, poly, diff, rotated, rotated_t, d as svgd

VIOLET, LIME, INK, WHITE, PALE = '#7C3AED', '#C6F432', '#1A1033', '#FFFFFF', '#F4F0FF'
CUR = 'currentColor'

# ---- v7 parameters ------------------------------------------------------------------------
SYM = dict(box=176, sv=32, sh=30, gap=72, block=60, br=8, block_cy=72, tilt=-15)
# kern: pair 0 = K-w, 1 = w-i, 2 = i-t, 3 = t-z, grid units on top of the font's GPOS kerning
WORD = dict(opsz=96, wdth=100, stem=26, kern={0: -2, 1: -1, 2: 2, 3: -1},
            dot=dict(scale=1.1, radius=5.0, tilt=-15), w=None)
L1 = dict(k=1.1, gap=56)          # symbol 1.1 x cap height, pen kept at 32/30, centred on the cap band
L3 = dict(k=1.5, gap=80)          # symbol 1.5 x (plain scale), gap symbol base -> cap line
L4 = dict(tile=240, glyph=0.54, gap_pens=2, lift=3)
ICON = dict(glyph=0.54, lift=3)   # glyph 54 % of the tile, lifted to the optical centre
INSET = 0.75                      # per side, white shapes on dark only
TEXT = 'Kwitz'


# ---- geometry ------------------------------------------------------------------------------
def symbol(x, y, k=1.0, keep_pen=False):
    """Loop + block with the symbol box (176 k) at top-left x, y. keep_pen: pens stay 32/30
    instead of scaling with k (the L1 lockup draws a bigger symbol at the same weight)."""
    P = SYM; n = P['box'] * k
    sv, sh = (P['sv'], P['sh']) if keep_pen else (P['sv'] * k, P['sh'] * k)
    cx, g = x + n / 2, P['gap'] * k
    loop = diff(rrect(x, y, x + n, y + n, sv / 2),
                poly([(x + sv, y + sh), (x + n - sv, y + sh), (x + n - sv, y + n - sh), (x + sv, y + n - sh)]))
    loop = diff(loop, rect(cx - g / 2, y - 1, cx + g / 2, y + sh + 1))
    B, cy = P['block'] * k, y + P['block_cy'] * k
    block = rotated(rrect(cx - B / 2, cy - B / 2, cx + B / 2, cy + B / 2, P['br'] * k), P['tilt'], cx, cy)
    return pathops.simplify(loop), pathops.simplify(block)


def rounded_square(cx, cy, side, radius, tilt):
    return rotated(rrect(cx - side / 2, cy - side / 2, cx + side / 2, cy + side / 2, radius), tilt, cx, cy)


def moved(p, dx, dy=0):
    return rotated_t(p, lambda q: (q[0] + dx, q[1] + dy))


def scaled(p, kx, ky=None, ox=0, oy=0):
    ky = kx if ky is None else ky
    return rotated_t(p, lambda q: (ox + q[0] * kx, oy + q[1] * ky))


def hslice(p, y0, y1):
    return pathops.op(p, rect(-1e4, y0, 1e5, y1), pathops.PathOp.INTERSECTION)


def inset(p, by=INSET):
    """Erode the outline by `by` per side: outline minus a 2*by band around its edge."""
    band = pathops.Path(); p.draw(band.getPen())
    band.stroke(2 * by, LineCap.BUTT_CAP, LineJoin.MITER_JOIN, 10)
    band.convertConicsToQuads()
    return pathops.op(p, band, pathops.PathOp.DIFFERENCE)


# ---- wordmark ------------------------------------------------------------------------------
def glyph(f, gid, s, x, wscale=1.0):
    p = pathops.Path()
    f.draw_glyph_with_pen(gid, TransformPen(p.getPen(), (s * wscale, 0, 0, -s, x, BASE)))
    p.simplify()
    return p


def set_word(fonts_dir, v=WORD, dot_top=None):
    """'Kwitz' in grid units, K's left edge at 0. Returns (word path, dot path, info).
    v['w'] = None keeps the font's w; dict(f=..., wght=...) swaps in a wider w: Bricolage's
    own w at a lighter weight, stretched horizontally by f (see w_alt.py)."""
    _, face, tt = load('bricolagegrotesque', fonts_dir)
    axes = {'opsz': v['opsz'], 'wdth': v['wdth']}
    wght = find_wght(face, tt, axes, v['stem'])
    f = make_font(face, axes, wght)
    s = CAP / cap_top(f, tt)
    buf = hb.Buffer(); buf.add_str(TEXT); buf.guess_segment_properties()
    hb.shape(f, buf, {'kern': True, 'liga': False})
    kx = f.get_glyph_extents(buf.glyph_infos[0].codepoint).x_bearing * s
    glyphs, x = [], -kx
    for i, (inf, pos) in enumerate(zip(buf.glyph_infos, buf.glyph_positions)):
        g = glyph(f, inf.codepoint, s, x)
        adv = pos.x_advance * s
        if i == 1 and v.get('w'):
            fl = make_font(face, axes, v['w']['wght'])
            alt = glyph(fl, inf.codepoint, s, 0, v['w']['f'])
            # same left ink edge as the font's w; the advance grows by the extra ink width
            alt = moved(alt, g.bounds[0] - alt.bounds[0])
            adv += (alt.bounds[2] - alt.bounds[0]) - (g.bounds[2] - g.bounds[0])
            g = alt
        glyphs.append(g)
        x += adv + v['kern'].get(i, 0)
    # i: drop the font's dot, keep the stem; the dot becomes the symbol's block in miniature
    cs = sorted(glyphs[2].contours, key=lambda c: c.bounds[1])
    stem_p = pathops.Path()
    for c in cs[1:]:
        stem_p.addPath(c)
    glyphs[2] = stem_p
    xh = BASE - x_height(f, tt) * s
    sb = hslice(stem_p, (xh + BASE) / 2 - .5, (xh + BASE) / 2 + .5).bounds
    sw = sb[2] - sb[0]
    dv = v['dot']; side = sw * dv['scale']
    dot = rounded_square((sb[0] + sb[2]) / 2, 0, side, dv['radius'], dv['tilt'])
    top = dot_top if dot_top is not None else stem_p.bounds[1] - 14 - (dot.bounds[3] - dot.bounds[1])
    dot = moved(dot, 0, top - dot.bounds[1])
    word = pathops.Path()
    for g in glyphs:
        word.addPath(g)
    word.simplify()
    info = dict(wght=wght, stem=round(sw, 2), side=round(side, 2), xh=round(xh, 2),
                dot=[round(t, 2) for t in dot.bounds], stem_top=round(stem_p.bounds[1], 2),
                dot_clear=round(stem_p.bounds[1] - dot.bounds[3], 2),
                bounds=[round(t, 2) for t in word.bounds],
                glyphs=[[round(t, 2) for t in g.bounds] for g in glyphs],
                min_dist=[round(min_dist(a, b), 1) for a, b in zip(glyphs, glyphs[1:])])
    return word, dot, info, glyphs


def outline_points(p, step=0.5):
    pts = []
    for verb, seg in p.segments:
        if verb == 'moveTo':
            cur = seg[0]; pts.append(cur)
        elif verb in ('lineTo', 'qCurveTo', 'curveTo'):
            end = seg[-1]; n = max(2, int(math.dist(cur, end) / step))
            if verb == 'lineTo':
                pts += [(cur[0] + (end[0] - cur[0]) * t / n, cur[1] + (end[1] - cur[1]) * t / n) for t in range(1, n + 1)]
            else:   # control polygon is close enough for a distance check at 0.5 unit steps
                ctrl = [cur] + list(seg)
                for t in range(1, n + 1):
                    u = t / n; q = ctrl
                    while len(q) > 1:
                        q = [(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u) for a, b in zip(q, q[1:])]
                    pts.append(q[0])
            cur = end
    return pts


def min_dist(a, b):
    pa, pb = outline_points(a), outline_points(b)
    xa = a.bounds[2]; xb = b.bounds[0]
    pa = [p for p in pa if p[0] > xb - 60]; pb = [p for p in pb if p[0] < xa + 60]
    return min(math.dist(p, q) for p in pa for q in pb) if pa and pb else float('inf')


# ---- layouts -------------------------------------------------------------------------------
def layouts(word, dot, info):
    """name -> list of (role, path). Roles: loop, block, text, dot (tile handled separately)."""
    W = info['bounds'][2]
    out = {}
    # symbol alone (master scale) and wordmark alone
    lp, bk = symbol(32, 32)
    out['symbol'] = [('loop', lp), ('block', bk)]
    out['wordmark'] = [('text', word), ('dot', dot)]
    # L1: symbol 1.1 x cap, centred on the cap band, pen kept; gap to the K
    n = SYM['box'] * L1['k']; y = 120 - n / 2
    lp, bk = symbol(0, y, L1['k'], keep_pen=True)
    sx = n + L1['gap']
    out['lockup-horizontal'] = [('loop', lp), ('block', bk), ('text', moved(word, sx)), ('dot', moved(dot, sx))]
    # L3: symbol 1.5 x, centred over the word, gap to the cap line
    n = SYM['box'] * L3['k']
    lp, bk = symbol(W / 2 - n / 2, 32 - L3['gap'] - n, L3['k'])
    out['lockup-stacked'] = [('loop', lp), ('block', bk), ('text', word), ('dot', dot)]
    return out


def icon_glyph(T, glyph, lift, x0=0, y0=0):
    k = glyph * T / SYM['box']; n = SYM['box'] * k
    return symbol(x0 + (T - n) / 2, y0 + (T - n) / 2 - lift * T / 240, k)


# ---- writing -------------------------------------------------------------------------------
def svg_doc(name, box, body, root=''):
    x0, y0, x1, y1 = box
    vb = ' '.join(f'{v:.2f}'.rstrip('0').rstrip('.') for v in (x0, y0, x1 - x0, y1 - y0))
    tid = f'kwitz-{name}-title'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-labelledby="{tid}"{root}>'
            f'<title id="{tid}">Kwitz</title>{body}</svg>\n')


def bbox(paths):
    bs = [p.bounds for p in paths]
    return (min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs))


WAYS = {  # suffix: role -> fill; (root attributes)
    '': (dict(loop=CUR, block=CUR, text=CUR, dot=CUR), ''),
    '-colour': (dict(loop=VIOLET, block=VIOLET, text=INK, dot=VIOLET), ''),
    '-reversed': (dict(loop=WHITE, block=LIME, text=WHITE, dot=LIME), ''),
    '-white': (dict(loop=CUR, block=CUR, text=CUR, dot=CUR), ' color="#FFFFFF"'),
}


def paint(parts, fills, thin):
    """thin: inset the white shapes (reversed / white files)."""
    out = []
    for role, p in parts:
        c = fills[role]
        if thin and c != LIME:
            p = inset(p)
        out.append(f'<path fill="{c}" d="{svgd(p)}"/>')
    return ''.join(out)


def write(out, name, text):
    open(os.path.join(out, name + '.svg'), 'w').write(text)


def build(fonts_dir, out, v=WORD, sym_only=False):
    n1 = SYM['box'] * L1['k']
    word, dot, info, glyphs = set_word(fonts_dir, v, dot_top=120 - n1 / 2)  # dot top = L1 symbol top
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
    tile = f'<rect y="{ty:g}" width="{T}" height="{T}" rx="{0.225 * T:g}" fill="{VIOLET}"/>'
    glyph_ = f'<path fill="{WHITE}" d="{svgd(lp)}"/><path fill="{LIME}" d="{svgd(bk)}"/>'
    for suf, text, dc, thin in (('-colour', INK, VIOLET, False), ('-reversed', WHITE, LIME, True)):
        tw = inset(moved(word, gx)) if thin else moved(word, gx)
        body = tile + glyph_ + f'<path fill="{text}" d="{svgd(tw)}"/><path fill="{dc}" d="{svgd(moved(dot, gx))}"/>'
        write(out, 'lockup-badge' + suf, svg_doc('lockup-badge' + suf, box, body))
    # app icon: full-bleed violet square, white frame + lime block (no inset: violet is a mid-tone)
    lp, bk = icon_glyph(240, ICON['glyph'], ICON['lift'])
    write(out, 'app-icon', svg_doc('app-icon', (0, 0, 240, 240),
          f'<rect width="240" height="240" fill="{VIOLET}"/><path fill="{WHITE}" d="{svgd(lp)}"/>'
          f'<path fill="{LIME}" d="{svgd(bk)}"/>'))
    # favicon: master symbol, 4-unit crop; light tabs violet, dark tabs pale frame + lime block
    lp, bk = symbol(32, 32)
    style = (f'<style>.f,.b{{fill:{VIOLET}}}@media (prefers-color-scheme:dark){{.f{{fill:{PALE}}}.b{{fill:{LIME}}}}}</style>')
    write(out, 'favicon', svg_doc('favicon', (28, 28, 212, 212),
          style + f'<path class="f" d="{svgd(lp)}"/><path class="b" d="{svgd(bk)}"/>'))
    return info


if __name__ == '__main__':
    args = sys.argv[1:]
    info = build(args[0], args[1]) if len(args) > 1 else build(FONTS_DIR, args[0])
    for k, v in info.items():
        print(k, v)

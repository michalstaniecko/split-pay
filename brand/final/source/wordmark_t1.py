"""Master wordmark (round 4): "Kwitz" in Bricolage Grotesque, tuning T1, glyph option G1.

T1 = opsz 96, wdth 100, wght found for a 26-unit stem (435), track 0, optical kerning on top of
the font's GPOS kerning; the i dot is replaced by the symbol's block (rounded square, corner
radius side*8/60) tilted -15 deg. G1 = the block is a separate layer coloured with the accent.
Grid as in the symbol: cap line 32, baseline 208, cap height 176.

Copied from ../variations/tuning/tuning.py (set_word, tilted_square, pair_gaps) so that the
masters do not depend on the variations folder. Font files are not in the repo; pass the
google/fonts checkout (see provenance.md) as <fonts-dir>.
"""
import math
from fonts_compare import (hb, pathops, TransformPen, SVGPathPen, load, make_font, cap_top,
                           x_height, find_wght, rect, CAP, BASE)

TEXT = 'Kwitz'
# pair index 0 = K-w, 1 = w-i, 2 = i-t, 3 = t-z (grid units on top of GPOS kerning)
T1 = dict(opsz=96, wdth=100, stem=26, track=0, kern={0: -2, 1: -1, 2: 2, 3: -7},
          dot=dict(scale=1.1, tilt=-15, gap=14, x=0))


def tilted_square(cx, cy, side, tilt):
    h, r, k = side / 2, side * 8 / 60, 0.5523
    a = math.radians(tilt)
    rot = lambda x, y: (cx + x * math.cos(a) - y * math.sin(a), cy + x * math.sin(a) + y * math.cos(a))
    corners = [((h, -h), (h - r, -h), (h, -h + r)), ((h, h), (h, h - r), (h - r, h)),
               ((-h, h), (-h + r, h), (-h, h - r)), ((-h, -h), (-h, -h + r), (-h + r, -h))]
    p = pathops.Path(); pn = p.getPen()
    pn.moveTo(rot(-h + r, -h))
    for (cx0, cy0), a0, a1 in corners:
        pn.lineTo(rot(*a0))
        c0 = (a0[0] + (cx0 - a0[0]) * k, a0[1] + (cy0 - a0[1]) * k)
        c1 = (a1[0] + (cx0 - a1[0]) * k, a1[1] + (cy0 - a1[1]) * k)
        pn.curveTo(rot(*c0), rot(*c1), rot(*a1))
    pn.closePath()
    return p


def hslice(p, y0, y1):
    return pathops.op(p, rect(-1e4, y0, 1e5, y1), pathops.PathOp.INTERSECTION)


def svgd(p):
    sp = SVGPathPen(None, ntos=lambda v: ('%.2f' % v).rstrip('0').rstrip('.'))
    p.draw(sp)
    return sp.getCommands()


def pair_gaps(glyphs, xh, depth=30, n=40):
    """Mean white between neighbours over the x-height zone, each row capped at `depth` per side."""
    out = []
    for a, b in zip(glyphs, glyphs[1:]):
        tot = 0
        ra, lb = a.bounds[2], b.bounds[0]
        for k in range(n):
            y = xh + (BASE - xh) * (k + .5) / n
            sa, sb_ = hslice(a, y - .5, y + .5).bounds, hslice(b, y - .5, y + .5).bounds
            r = sa[2] if sa[2] > sa[0] else ra - depth
            l = sb_[0] if sb_[2] > sb_[0] else lb + depth
            tot += min(l, lb + depth) - max(r, ra - depth)
        out.append(round(tot / n, 1))
    return out


def set_word(fonts_dir, v=T1):
    """Return (word path, block path, info) in grid units, K's left edge at x=0."""
    _, face, tt = load('bricolagegrotesque', fonts_dir)
    axes = {'opsz': v['opsz'], 'wdth': v['wdth']}
    wght = find_wght(face, tt, axes, v['stem'])
    f = make_font(face, axes, wght)
    s = CAP / cap_top(f, tt)
    buf = hb.Buffer(); buf.add_str(TEXT); buf.guess_segment_properties()
    hb.shape(f, buf, {'kern': True, 'liga': False})
    kx = f.get_glyph_extents(buf.glyph_infos[0].codepoint).x_bearing * s
    glyphs, x = [], 0.0
    for i, (inf, pos) in enumerate(zip(buf.glyph_infos, buf.glyph_positions)):
        p = pathops.Path()
        f.draw_glyph_with_pen(inf.codepoint, TransformPen(p.getPen(), (s, 0, 0, -s, x - kx, BASE)))
        p.simplify()
        glyphs.append(p)
        x += pos.x_advance * s + v['kern'].get(i, 0) + v['track']
    cs = sorted(glyphs[2].contours, key=lambda c: c.bounds[1])
    stem_p = pathops.Path()
    for c in cs[1:]:
        stem_p.addPath(c)
    xh = BASE - x_height(f, tt) * s
    sb = hslice(stem_p, (xh + BASE) / 2 - .5, (xh + BASE) / 2 + .5).bounds
    sw = sb[2] - sb[0]
    d = v['dot']
    side = sw * d['scale']
    ext = side * (abs(math.cos(math.radians(d['tilt']))) + abs(math.sin(math.radians(d['tilt'])))) / 2
    cx, cy = (sb[0] + sb[2]) / 2 + d['x'], stem_p.bounds[1] - d['gap'] - ext
    block = tilted_square(cx, cy, side, d['tilt'])
    glyphs[2] = stem_p
    word = pathops.Path()
    for g in glyphs:
        word.addPath(g)
    word.simplify()
    info = dict(wght=wght, stem=round(sw, 1), side=round(side, 1), block=[round(t, 2) for t in block.bounds],
                stem_top=round(stem_p.bounds[1], 2), xh=round(xh, 2), gaps=pair_gaps(glyphs, xh),
                bounds=[round(t, 2) for t in word.bounds],
                glyphs=[[round(t, 1) for t in g.bounds] for g in glyphs])
    return word, block, info

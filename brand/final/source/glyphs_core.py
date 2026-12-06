"""Shared helpers for glyphs_variations.py (Bricolage glyphs, i dot = tilted block, path ops)."""
import sys, math
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import fonts_compare as fc
import pathops
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import uharfbuzz as hb

FONTS = sys.argv[1]  # google/fonts checkout (see provenance.md)
AX = {'opsz': 96, 'wdth': 100}
WGHT = 435
KERN = {3: -4}
T15 = math.tan(math.radians(15))

def glyphs():
    _, face, tt = fc.load('bricolagegrotesque', FONTS)
    f = fc.make_font(face, AX, WGHT)
    s = fc.CAP / fc.cap_top(f, tt)
    buf = hb.Buffer(); buf.add_str('Kwitz'); buf.guess_segment_properties()
    hb.shape(f, buf, {'kern': True, 'liga': False})
    kx = f.get_glyph_extents(buf.glyph_infos[0].codepoint).x_bearing * s
    gs, x = [], 0.0
    for i, (inf, pos) in enumerate(zip(buf.glyph_infos, buf.glyph_positions)):
        gx = x - kx + pos.x_offset * s
        p = pathops.Path()
        f.draw_glyph_with_pen(inf.codepoint, TransformPen(p.getPen(), (s, 0, 0, -s, gx, fc.BASE)))
        p.simplify(); gs.append(p)
        x += pos.x_advance * s + KERN.get(i, 0)
    cs = list(gs[2].contours)
    dot = min(cs, key=lambda c: c.bounds[1])
    l, t, r, b = dot.bounds
    q = pathops.Path()
    for c in cs:
        if c is not dot: q.addPath(c)
    gs[2] = q
    blk = fc.tilted_square((l + r) / 2, (t + b) / 2, (r - l) * 0.9)
    return gs, blk

def poly(pts):
    p = pathops.Path(); pn = p.getPen(); pn.moveTo(pts[0])
    for q in pts[1:]: pn.lineTo(q)
    pn.closePath(); return p

def op(a, b, o): return pathops.op(a, b, o)
U, D, I = pathops.PathOp.UNION, pathops.PathOp.DIFFERENCE, pathops.PathOp.INTERSECTION

def below_line(x0, y0, slope):
    """half-plane y >= y0 + slope*(x - x0) (SVG y down): keep what is below the line."""
    X0, X1 = -1e4, 1e4
    return poly([(X0, y0 + slope * (X0 - x0)), (X1, y0 + slope * (X1 - x0)), (X1, 1e4), (X0, 1e4)])

def stroke(p, w):
    q = pathops.Path(); q.addPath(p)
    q.stroke(w, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4); q.convertConicsToQuads()
    return q

def round_convex(p, r):
    """Morphological opening: rounds convex corners with radius r."""
    er = op(p, stroke(p, 2 * r), D)
    return op(er, stroke(er, 2 * r), U)

def round_concave(p, r):
    """Morphological closing: rounds concave corners with radius r."""
    di = op(p, stroke(p, 2 * r), U)
    return op(di, stroke(di, 2 * r), D)

def d_of(p):
    sp = SVGPathPen(None, ntos=lambda v: ('%.2f' % v).rstrip('0').rstrip('.'))
    p.draw(sp); return sp.getCommands()

def union_all(ps):
    w = pathops.Path()
    for g in ps: w.addPath(g)
    w.simplify(); return w

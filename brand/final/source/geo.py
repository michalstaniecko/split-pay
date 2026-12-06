"""Kwitz master geometry. One grid (240-unit symbol box), one pen:
S = 32 (verticals/diagonals), H = 30 (horizontals, optically thinner),
round caps and joins (radius = half stroke)."""
import math, pathops
from pathops import LineCap, LineJoin

S, H = 32, 30

def stroke(pts, w=S, closed=False):
    p = pathops.Path()
    p.moveTo(*pts[0])
    for q in pts[1:]:
        p.lineTo(*q)
    if closed:
        p.close()
    p.stroke(w, LineCap.ROUND_CAP, LineJoin.ROUND_JOIN, 4)
    p.convertConicsToQuads()
    return p

def poly(pts):
    p = pathops.Path(); p.moveTo(*pts[0])
    for q in pts[1:]: p.lineTo(*q)
    p.close(); return p

def circle(cx, cy, r):
    p = pathops.Path(); k = 0.5522847498 * r
    p.moveTo(cx + r, cy)
    p.cubicTo(cx + r, cy + k, cx + k, cy + r, cx, cy + r)
    p.cubicTo(cx - k, cy + r, cx - r, cy + k, cx - r, cy)
    p.cubicTo(cx - r, cy - k, cx - k, cy - r, cx, cy - r)
    p.cubicTo(cx + k, cy - r, cx + r, cy - k, cx + r, cy)
    p.close(); return p

def rrect(x0, y0, x1, y1, r):
    p = pathops.Path(); k = 0.5522847498 * r
    p.moveTo(x0 + r, y0); p.lineTo(x1 - r, y0)
    p.cubicTo(x1 - r + k, y0, x1, y0 + r - k, x1, y0 + r); p.lineTo(x1, y1 - r)
    p.cubicTo(x1, y1 - r + k, x1 - r + k, y1, x1 - r, y1); p.lineTo(x0 + r, y1)
    p.cubicTo(x0 + r - k, y1, x0, y1 - r + k, x0, y1 - r); p.lineTo(x0, y0 + r)
    p.cubicTo(x0, y0 + r - k, x0 + r - k, y0, x0 + r, y0); p.close(); return p

def union(*ps):
    acc = ps[0]
    for p in ps[1:]:
        acc = pathops.op(acc, p, pathops.PathOp.UNION)
    return acc

def diff(a, b):
    return pathops.op(a, b, pathops.PathOp.DIFFERENCE)

def rotated(path, deg, cx, cy):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    q = pathops.Path(); path.draw(q.getPen()) if False else None
    out = pathops.Path(); pen = out.getPen()
    def t(pt): x, y = pt[0] - cx, pt[1] - cy; return (cx + c * x - s * y, cy + s * x + c * y)
    for verb, pts in path.segments:
        pts = [t(p) for p in pts]
        if verb == 'moveTo': pen.moveTo(pts[0])
        elif verb == 'lineTo': pen.lineTo(pts[0])
        elif verb == 'qCurveTo': pen.qCurveTo(*pts)
        elif verb == 'curveTo': pen.curveTo(*pts)
        elif verb == 'closePath': pen.closePath()
        elif verb == 'endPath': pen.endPath()
    return out

def shifted(path, dx, dy=0):
    return rotated_t(path, lambda p: (p[0] + dx, p[1] + dy))

def rotated_t(path, f):
    out = pathops.Path(); pen = out.getPen()
    for verb, pts in path.segments:
        pts = [f(p) for p in pts]
        if verb == 'moveTo': pen.moveTo(pts[0])
        elif verb == 'lineTo': pen.lineTo(pts[0])
        elif verb == 'qCurveTo': pen.qCurveTo(*pts)
        elif verb == 'curveTo': pen.curveTo(*pts)
        elif verb == 'closePath': pen.closePath()
        elif verb == 'endPath': pen.endPath()
    return out

def scaled(path, k, dx=0, dy=0):
    return rotated_t(path, lambda p: (p[0] * k + dx, p[1] * k + dy))

def fmt(v):
    v = round(v, 2)
    return str(int(v)) if v == int(v) else f"{v:.2f}".rstrip('0')

def d(path):
    path = pathops.simplify(path)
    out = []
    for verb, pts in path.segments:
        if verb == 'moveTo': out.append('M' + ' '.join(f"{fmt(x)} {fmt(y)}" for x, y in pts))
        elif verb == 'lineTo': out.append('L' + ' '.join(f"{fmt(x)} {fmt(y)}" for x, y in pts))
        elif verb == 'qCurveTo':
            # pathops yields quadratic splines; expand implied on-curve points
            if len(pts) == 2:
                out.append('Q' + ' '.join(f"{fmt(x)} {fmt(y)}" for x, y in pts))
            else:
                offs, end = pts[:-1], pts[-1]
                for i, c in enumerate(offs):
                    nxt = end if i == len(offs) - 1 else ((c[0] + offs[i+1][0]) / 2, (c[1] + offs[i+1][1]) / 2)
                    out.append(f"Q{fmt(c[0])} {fmt(c[1])} {fmt(nxt[0])} {fmt(nxt[1])}")
        elif verb == 'curveTo': out.append('C' + ' '.join(f"{fmt(x)} {fmt(y)}" for x, y in pts))
        elif verb == 'closePath': out.append('Z')
    return ''.join(out)

def bounds(path):
    return pathops.simplify(path).bounds

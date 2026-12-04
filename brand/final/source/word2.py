"""Kwitz wordmark, round 2: parametric pen weight and w construction.

Visual metrics are fixed and shared with the symbol grid, whatever the pen:
cap line 32, x-height 80, baseline 208 (round caps overshoot flat bars by 1).
Centre lines are derived from the pen, so a lighter pen keeps the same
outer heights and the letters only get lighter, not smaller.

w styles:
  'cross' - the v4 w (two overlapping v's), for reference only
  'geo'   - one polyline, four strokes of equal slope, middle apex at x-height
  'low'   - same slope, middle apex lowered to `mid` of the x-height, so the
            inner strokes are shorter and the two bottom vertices sit closer
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import *

CAP_V, XH_V, BASE_V = 32, 80, 208


def letters(S=32, w='geo', d=46, mid=0.45, sp=None, dot_add=2, dot_gap=16,
            t_drop=14, t_l=28, t_r=40, z_w=86, k_arm=96, k_leg=100,
            k_join=138, k_branch=(38, 102)):
    H = S - 2                                  # horizontals optically thinner
    h = S / 2
    CAP, XH, BASE = CAP_V + h, XH_V + h - 1, BASE_V - h + 1   # round caps overshoot by 1
    XHB = XH_V + H / 2                         # crossbar / z top centre
    ZB = BASE_V - H / 2                        # z bottom bar centre
    sp = {'Kw': 12, 'wi': 30, 'it': 30, 'tz': 24, **(sp or {})}
    parts = []

    # K: stem, arm meeting the stem, leg branching from the arm
    x = h
    bx, by = k_branch
    K = union(stroke([(x, CAP), (x, BASE)], S),
              stroke([(x + k_arm, CAP), (x, k_join)], S),
              stroke([(x + bx, by), (x + k_leg, BASE)], S))
    parts.append(K)
    right = x + max(k_arm, k_leg) + h

    # w
    a = right + sp['Kw'] + h
    if w == 'cross':
        e = 80
        dd = 56
        W = union(stroke([(a, XH), (a + dd, BASE), (a + dd + e, XH)], S),
                  stroke([(a + dd, XH), (a + dd + e, BASE), (a + 2 * dd + e, XH)], S))
        wr = a + 2 * dd + e
    else:
        m = 0 if w == 'geo' else mid           # fraction of x-height removed from the middle apex
        ym = XH + m * (BASE - XH)
        di = d * (1 - m)                       # same slope for every stroke
        pts = [(a, XH), (a + d, BASE), (a + d + di, ym), (a + d + 2 * di, BASE), (a + 2 * d + 2 * di, XH)]
        W = stroke(pts, S)
        wr = pts[-1][0]
    parts.append(W)
    right = wr + h

    # i with a dot slightly larger than the pen (optical)
    ix = right + sp['wi'] + h
    r = h + dot_add
    parts.append(union(stroke([(ix, XH), (ix, BASE)], S), circle(ix, XH_V - dot_gap - r, r)))
    right = ix + h

    # t: ascender below cap height, crossbar asymmetric
    tx = right + sp['it'] + H / 2 + t_l
    parts.append(union(stroke([(tx, CAP_V + t_drop + h), (tx, BASE)], S),
                       stroke([(tx - t_l, XHB), (tx + t_r, XHB)], H)))
    right = tx + t_r + H / 2

    # z: one polyline in the horizontal pen, bottom bar 4 longer
    zx = right + sp['tz'] + H / 2
    parts.append(stroke([(zx, XHB), (zx + z_w, XHB), (zx, ZB), (zx + z_w + 4, ZB)], H))
    right = zx + z_w + 4 + H / 2
    return parts, right


def wordmark(**kw):
    parts, right = letters(**kw)
    return union(*parts), right

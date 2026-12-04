import sys; sys.path.insert(0, '.')
from geo import *

# Vertical metrics (centre lines of the pen; caps add 16, horizontals 15)
CAP, XH, BASE = 48, 95, 193       # visual: cap 32, x-height 79/80, baseline 208/209
XHB = 95                          # horizontal bar centre at x-height (top edge 80)

def letters(d=54, e=None, sp=None, dot_r=18, dot_cy=46, t_top=62, t_l=28, t_r=40, z_w=86):
    sp = sp or {}
    parts = []
    x = 16                                   # K stem centre (left edge 0)
    K = union(stroke([(x, CAP), (x, BASE)]),
              stroke([(x + 96, CAP), (x, 138)]),
              stroke([(x + 38, 102), (x + 100, BASE)]))
    parts.append(K)
    # w: two v's offset by d, inner arms cross at mid x-height
    a = x + 100 + 16 + sp.get('Kw', 18) + 16
    e = e or d                               # e: width of the central X, d: outer arms
    v1 = stroke([(a, XH), (a + d, BASE), (a + d + e, XH)])
    v2 = stroke([(a + d, XH), (a + d + e, BASE), (a + 2*d + e, XH)])
    parts.append(union(v1, v2))
    ix = a + 2*d + e + 16 + sp.get('wi', 30) + 16
    parts.append(union(stroke([(ix, XH), (ix, BASE)]), circle(ix, dot_cy, dot_r)))
    tx = ix + 16 + sp.get('it', 30) + 15 + t_l
    parts.append(union(stroke([(tx, t_top), (tx, BASE)]), stroke([(tx - t_l, XHB), (tx + t_r, XHB)], H)))
    zx = tx + t_r + 15 + sp.get('tz', 24) + 15
    parts.append(stroke([(zx, XHB), (zx + z_w, XHB), (zx, BASE), (zx + z_w + 4, BASE)], H))
    right = zx + z_w + 4 + 15
    return parts, right

def wordmark(**kw):
    parts, right = letters(**kw)
    p = parts[0]
    for q in parts[1:]:
        p = union(p, q)
    return p, right

if __name__ == '__main__':
    import os
    os.makedirs('explore', exist_ok=True)
    for name, kw in {'w4-d62': dict(d=62), 'w5-d68': dict(d=68)}.items():
        p, right = wordmark(**kw)
        b = bounds(p)
        open(f'explore/{name}.svg', 'w').write(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 0 {int(b[2]) + 32} 240"><path d="{d(p)}"/></svg>\n')
        print(name, b)

import sys; sys.path.insert(0, '.')
from geo import *

def symbol(gap=64, B=56, br=14, ang=-15, cx=120, cy=150, caps='round'):
    outer = rrect(32, 32, 208, 208, 16)
    inner = poly([(64, 62), (176, 62), (176, 178), (64, 178)])
    loop = diff(outer, inner)
    if caps == 'round':
        cut = poly([(120 - gap/2 - 15, 170), (120 + gap/2 + 15, 170), (120 + gap/2 + 15, 220), (120 - gap/2 - 15, 220)])
        loop = union(diff(loop, cut), circle(120 - gap/2 - 15, 193, 15), circle(120 + gap/2 + 15, 193, 15))
    else:
        cut = poly([(120 - gap/2, 170), (120 + gap/2, 170), (120 + gap/2, 220), (120 - gap/2, 220)])
        loop = diff(loop, cut)
    block = rotated(rrect(cx - B/2, cy - B/2, cx + B/2, cy + B/2, br), ang, cx, cy)
    return loop, block

def svg(paths, vb='0 0 240 240', fills=('#000', '#000')):
    body = ''.join(f'<path fill="{f}" d="{d(p)}"/>' for p, f in zip(paths, fills))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>\n'

if __name__ == '__main__':
    import os
    os.makedirs('explore', exist_ok=True)
    V = {
      'e1-round': dict(),
      'e2-butt': dict(caps='butt'),
      'e3-round-low': dict(cy=158),
      'e4-round-big': dict(B=60, gap=68, cy=152, br=16),
      'e5-ang20': dict(ang=-20, cy=152),
      'e6-butt-big': dict(caps='butt', B=60, gap=64, cy=154),
    }
    for k, v in V.items():
        open(f'explore/{k}.svg', 'w').write(svg(symbol(**v)))

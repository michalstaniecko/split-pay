import sys; sys.path.insert(0, '.')
from geo import *

def symbol(gap=64, B=56, br=14, ang=-15, cx=120, cy=150, caps='round', top=False, sv=32, sh=30):
    """Open square loop + tilted block. top=True puts the gap in the top bar
    (the block drops in from above). sv/sh: loop thickness of the verticals /
    horizontals (32/30 = master pen)."""
    if top:
        loop, block = symbol(gap, B, br, -ang, cx, 240 - cy, caps, False, sv, sh)
        return flipped(loop), flipped(block)
    outer = rrect(32, 32, 208, 208, 16)
    inner = poly([(32 + sv, 32 + sh), (208 - sv, 32 + sh), (208 - sv, 208 - sh), (32 + sv, 208 - sh)])
    loop = diff(outer, inner)
    if caps == 'round':
        cut = poly([(120 - gap/2 - 15, 170), (120 + gap/2 + 15, 170), (120 + gap/2 + 15, 220), (120 - gap/2 - 15, 220)])
        loop = union(diff(loop, cut), circle(120 - gap/2 - 15, 193, 15), circle(120 + gap/2 + 15, 193, 15))
    else:
        cut = poly([(120 - gap/2, 170), (120 + gap/2, 170), (120 + gap/2, 220), (120 - gap/2, 220)])
        loop = diff(loop, cut)
    block = rotated(rrect(cx - B/2, cy - B/2, cx + B/2, cy + B/2, br), ang, cx, cy)
    return loop, block

def flipped(path):
    """Mirror top-to-bottom inside the 240 box."""
    return rotated_t(path, lambda p: (p[0], 240 - p[1]))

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

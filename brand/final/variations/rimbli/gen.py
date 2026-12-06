import sys
SRC = '/Volumes/Dev/Projects/Ihumbak/split-pay/split-pay_logo/brand/final/source'
sys.path.insert(0, SRC)
import pathops
import kwitz as K
from kwitz import *
FD = '/private/tmp/claude-501/s/570667535422/scratchpad/fonts'

def set_text(text, block_idx, kern, dot_top):
    v = K.WORD
    _, face, tt = load('bricolagegrotesque', FD)
    axes = {'opsz': v['opsz'], 'wdth': v['wdth']}
    f = make_font(face, axes, find_wght(face, tt, axes, v['stem']))
    s = CAP / cap_top(f, tt)
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    hb.shape(f, buf, {'kern': True, 'liga': False})
    x = -f.get_glyph_extents(buf.glyph_infos[0].codepoint).x_bearing * s
    glyphs = []
    for i, (inf, pos) in enumerate(zip(buf.glyph_infos, buf.glyph_positions)):
        glyphs.append(K.glyph(f, inf.codepoint, s, x))
        x += pos.x_advance * s + kern.get(i, 0)
    xh = BASE - x_height(f, tt) * s
    dots = pathops.Path()
    for gi in block_idx:
        cs = sorted(glyphs[gi].contours, key=lambda c: c.bounds[1])
        stem = pathops.Path()
        for c in cs[1:]: stem.addPath(c)
        glyphs[gi] = stem
        sb = hslice(stem, (xh + BASE) / 2 - .5, (xh + BASE) / 2 + .5).bounds
        dv = v['dot']; side = (sb[2] - sb[0]) * dv['scale']
        d = rounded_square((sb[0] + sb[2]) / 2, 0, side, dv['radius'], dv['tilt'])
        d = moved(d, 0, dot_top - d.bounds[1])
        dots.addPath(d)
    word = pathops.Path()
    for g in glyphs: word.addPath(g)
    word.simplify()
    return word, dots

n1 = SYM['box'] * L1['k']; dt = 120 - n1 / 2
rows = [('Kwitz (reference)', 'Kwitz', [2], WORD['kern']),
        ('Rimbli - block on first i', 'Rimbli', [1], {}),
        ('Rimbli - block on last i', 'Rimbli', [5], {}),
        ('Rimbli - block on both i', 'Rimbli', [1, 5], {})]

def lockup(word, dot):
    lp, bk = symbol(0, 120 - n1 / 2, L1['k'], keep_pen=True)
    sx = n1 + L1['gap']
    return [('loop', lp), ('block', bk), ('text', moved(word, sx)), ('dot', moved(dot, sx))]

out = []; Y = 20; W = 0
for label, text, idx, kern in rows:
    word, dot = set_text(text, idx, kern, dt)
    parts = lockup(word, dot)
    b = bbox([p for _, p in parts])
    out.append(f'<text x="20" y="{Y+22}" font-family="Helvetica" font-size="22" fill="#333">{label}</text>')
    Y += 40; x = 20
    for cap in (100, 32):
        k = cap / CAP; pad = 0.35 * cap
        w = (b[2] - b[0]) * k + 2 * pad; h = (b[3] - b[1]) * k + 2 * pad
        for suf, bg in (('-colour', '#FFFFFF'), ('-reversed', '#1A1033')):
            fills, _ = WAYS[suf]
            out.append(f'<rect x="{x}" y="{Y}" width="{w:.1f}" height="{h:.1f}" fill="{bg}" stroke="#ccc"/>')
            out.append(f'<g transform="translate({x+pad-b[0]*k:.2f},{Y+pad-b[1]*k:.2f}) scale({k:.5f})">{paint(parts, fills, suf=="-reversed")}</g>')
            x += w + 20
        if cap == 100: rowh = h
    W = max(W, x); Y += rowh + 30
open('/private/tmp/claude-501/s/570667535422/scratchpad/rimbli/sheet.svg', 'w').write(
    f'<svg xmlns="http://www.w3.org/2000/svg" width="{W:.0f}" height="{Y:.0f}"><rect width="100%" height="100%" fill="#EEE"/>{"".join(out)}</svg>')

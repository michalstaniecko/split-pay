import sys, glob, os
SRC = '/Volumes/Dev/Projects/Ihumbak/split-pay/split-pay_logo/brand/final/source'
sys.path.insert(0, SRC)
import pathops
import kwitz as K
from kwitz import *
from fonts_compare import stem
from fontTools.ttLib import TTFont
S = '/private/tmp/claude-501/s/570667535422/scratchpad'
FD, FQ = S + '/fonts', S + '/fonts-square'

def pick_font(folder, base, axes):
    files = sorted(glob.glob(f'{base}/{folder}/*.ttf'))
    best = None
    for p in files:
        face = hb.Face(hb.Blob.from_file_path(p)); tt = TTFont(p)
        if 'fvar' in tt:
            w = find_wght(face, tt, axes, K.WORD['stem'])
            f = make_font(face, axes, w); name = f'wght {w}'
        else:
            f = hb.Font(face); name = os.path.basename(p)[:-4].split('-')[-1]
        st = stem(f, tt, x_height(f, tt)) * CAP / cap_top(f, tt)
        if best is None or abs(st - K.WORD['stem']) < abs(best[2] - K.WORD['stem']):
            best = (f, tt, st, name)
    return best

def set_text(f, tt, text, block_i, plain_i, dot_top):
    v = K.WORD
    s = CAP / cap_top(f, tt)
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    hb.shape(f, buf, {'kern': True, 'liga': False})
    x = -f.get_glyph_extents(buf.glyph_infos[0].codepoint).x_bearing * s
    glyphs = []
    for inf, pos in zip(buf.glyph_infos, buf.glyph_positions):
        glyphs.append(K.glyph(f, inf.codepoint, s, x)); x += pos.x_advance * s
    xh = BASE - x_height(f, tt) * s
    dv = v['dot']; dots = pathops.Path(); plain = pathops.Path()
    side0 = None
    for gi in [block_i] + plain_i:
        cs = sorted(glyphs[gi].contours, key=lambda c: c.bounds[1])
        st = pathops.Path()
        for c in cs[1:]: st.addPath(c)
        glyphs[gi] = st
        sb = hslice(st, (xh + BASE) / 2 - .5, (xh + BASE) / 2 + .5).bounds
        cx, w = (sb[0] + sb[2]) / 2, sb[2] - sb[0]
        if gi == block_i:
            d = rounded_square(cx, 0, w * dv['scale'], dv['radius'], dv['tilt'])
            d = moved(d, 0, dot_top - d.bounds[1]); dots.addPath(d)
            cy = (d.bounds[1] + d.bounds[3]) / 2
        else:
            d = rounded_square(cx, 0, w, 1.5, 0); plain.addPath(d); pending = d
    if plain_i:
        b = pending.bounds; plain = moved(plain, 0, cy - (b[1] + b[3]) / 2)
    word = pathops.Path()
    for g in glyphs: word.addPath(g)
    word.addPath(plain); word.simplify()
    return word, dots

n1 = SYM['box'] * L1['k']; dt = 120 - n1 / 2
rows = [('Bricolage Grotesque (reference)', 'bricolagegrotesque', FD, {'opsz': 96, 'wdth': 100})]
for lab, d, ax in [('Rubik', 'rubik', {}), ('Saira', 'saira', {'wdth': 100}), ('Exo 2', 'exo2', {}),
                   ('Changa', 'changa', {}), ('Oxanium', 'oxanium', {}), ('Bai Jamjuree', 'baijamjuree', {}),
                   ('Barlow', 'barlow', {}), ('Tomorrow', 'tomorrow', {})]:
    rows.append((lab, d, FQ, ax))
only = sys.argv[1].split(',') if len(sys.argv) > 1 else None
if only: rows = [r for o in only for r in rows if r[1] == o]

def lockup(word, dot):
    lp, bk = symbol(0, 120 - n1 / 2, L1['k'], keep_pen=True)
    sx = n1 + L1['gap']
    return [('loop', lp), ('block', bk), ('text', moved(word, sx)), ('dot', moved(dot, sx))]

out = []; Y = 20; W = 0
for lab, folder, base, ax in rows:
    f, tt, st, wn = pick_font(folder, base, ax)
    word, dot = set_text(f, tt, 'Rimbli', 5, [1], dt)
    parts = lockup(word, dot); b = bbox([p for _, p in parts])
    out.append(f'<text x="20" y="{Y+24}" font-family="Helvetica" font-size="24" fill="#333">{lab} - {wn} (stem {st:.1f}/26)</text>')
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
name = sys.argv[2] if len(sys.argv) > 2 else 'sheet-square'
open(f'{S}/rimbli/{name}.svg', 'w').write(
    f'<svg xmlns="http://www.w3.org/2000/svg" width="{W:.0f}" height="{Y:.0f}"><rect width="100%" height="100%" fill="#EEE"/>{"".join(out)}</svg>')

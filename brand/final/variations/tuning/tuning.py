"""Wordmark tuning: "Kwitz" in Bricolage Grotesque with the i dot replaced by the symbol's block.

  python -I tuning.py <fonts-dir>

Reuses ../../source/fonts_compare.py (HarfBuzz shaping, skia-pathops outlines, the v5 symbol).
Tuning axis only: weight / optical size / width, spacing and kerning, and the dot-block's
size, tilt and position. Writes, per variant, <id>-wordmark.svg (ink text, accent dot),
<id>-lockup-colour.svg and <id>-lockup-reversed.svg, and sheet.png.
Grid units as in the symbol: cap line 32, baseline 208, cap height 176, symbol pen 32.
"""
import sys, os, math, tempfile, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'source'))
from fonts_compare import (hb, pathops, TransformPen, SVGPathPen, load, gid_of, make_font, cap_top,
                           x_height, find_wght, rect, shift, LOOP, BLOCK, CAP, BASE, GAP,
                           VIOLET, LIME, INK, WHITE)

TEXT = 'Kwitz'
# pair index 0 = K-w, 1 = w-i, 2 = i-t, 3 = t-z; grid units on top of the font's GPOS kerning.
# dot: side = scale x i-stem width; tilt in degrees (symbol block = -15);
#      gap = white between the block's lowest corner and the stem top; x = offset from the stem axis.
VARIANTS = {
    'T1': dict(label='T1 baseline, cleaned', opsz=96, wdth=100, stem=26, track=0,
               kern={0: -2, 1: -1, 2: 2, 3: -7},
               dot=dict(scale=1.1, tilt=-15, gap=14, x=0)),
    'T2': dict(label='T2 heavier, text-ish optical size', opsz=60, wdth=100, stem=29, track=-2,
               kern={0: -2, 1: -1, 2: 2, 3: -7},
               dot=dict(scale=1.05, tilt=-15, gap=15, x=0)),
    'T3': dict(label='T3 lighter and narrower', opsz=72, wdth=88, stem=23, track=0,
               kern={0: -2, 1: -1, 2: 2, 3: -6},
               dot=dict(scale=1.25, tilt=-15, gap=15, x=0)),
    'T4': dict(label='T4 big block, raised', opsz=96, wdth=100, stem=26, track=0,
               kern={0: -2, 1: -1, 2: 2, 3: -7},
               dot=dict(scale=1.4, tilt=-15, gap=14, x=0)),
}


def tilted_square(cx, cy, side, tilt):
    """Rounded square (corner radius side*8/60, as the symbol's block), rotated by tilt degrees."""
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


def set_word(face, tt, v):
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
    # i: drop the round dot, add the tilted block centred on the stem axis
    cs = sorted(glyphs[2].contours, key=lambda c: c.bounds[1])
    dot0, stem_c = cs[0], cs[1:]
    stem_p = pathops.Path()
    for c in stem_c:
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
    info = dict(wght=wght, stem=round(sw, 1), side=round(side, 1), top=round(cy - ext, 1),
                xh=round(BASE - xh, 1), dot0=[round(t, 1) for t in dot0.bounds], gaps=pair_gaps(glyphs, xh))
    return word, block, info


def pair_gaps(glyphs, xh, depth=30, n=40):
    """Mean white between neighbours over the x-height zone, each row capped at `depth` per side
    (a letterspacer-style area measure). Used to balance the pairs optically."""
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


def write(path, vb, layers):
    body = ''.join(f'<path fill="{c}" d="{d}"/>' for d, c in layers)
    open(path, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>\n')


def build(fonts_dir, out):
    _, face, tt = load('bricolagegrotesque', fonts_dir)
    rows = []
    for vid, v in VARIANTS.items():
        word, block, info = set_word(face, tt, v)
        l, t, r, b = word.bounds
        t = min(t, block.bounds[1])
        top, bot = min(24, int(t) - 4), max(216, int(b) + 4)
        dw, db = svgd(word), svgd(block)
        write(f'{out}/{vid}-wordmark.svg', f'{int(l) - 16} {top} {int(r - l) + 32} {bot - top}',
              [(dw, INK), (db, VIOLET)])
        dx = 208 + GAP
        vb = f'24 {top} {int(dx + r) + 16 - 24} {bot - top}'
        for name, sym, blk, txt, dot in (('colour', VIOLET, VIOLET, INK, VIOLET),
                                         ('reversed', WHITE, LIME, WHITE, LIME),
                                         ('colour-mono', VIOLET, VIOLET, INK, INK),
                                         ('reversed-mono', WHITE, LIME, WHITE, WHITE)):
            path = f'{out}/{vid}-lockup-{name}.svg' if 'mono' not in name else os.path.join(TMP, f'{vid}-{name}.svg')
            write(path, vb, [(LOOP, sym), (BLOCK, blk), (shift(dw, dx), txt), (shift(db, dx), dot)])
        print(vid, info)
        rows.append((vid, v, info, bot - top))
    return rows


TMP = tempfile.mkdtemp()


def render(svg, cap_px, vbh):
    h = round(vbh * cap_px / CAP)
    png = os.path.join(TMP, f'{os.path.basename(svg)}-{h}.png')
    subprocess.run(['resvg', '-h', str(h), svg, png], check=True, capture_output=True)
    from PIL import Image
    return Image.open(png).convert('RGBA')


def sheet(out, rows):
    from PIL import Image, ImageDraw, ImageFont
    font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 22)
    small = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 15)
    PAD, BIG, ZOOM = 24, 110, 2
    bgs = (('#FFFFFF', 'colour', 'colour-mono'), (INK, 'reversed', 'reversed-mono'))
    data = []
    for vid, v, info, vbh in rows:
        a = v['dot']
        label = (f"{v['label']}:  opsz {v['opsz']}, wdth {v['wdth']}, wght {info['wght']} (stem {v['stem']}), "
                 f"track {v['track']}, kern {[v['kern'].get(i, 0) for i in range(4)]};  "
                 f"block {a['scale']}x stem = {info['side']}, tilt {a['tilt']}, gap {a['gap']}, top {info['top']}")
        big = [render(f'{out}/{vid}-lockup-{b[1]}.svg', BIG, vbh) for b in bgs]
        sm = [[render(f'{out}/{vid}-lockup-{b[1]}.svg', px, vbh) for px in (32, 28)] +
              [render(os.path.join(TMP, f'{vid}-{b[2]}.svg'), 28, vbh)] for b in bgs]
        data.append((label, big, sm))
    cell_w = max(max(d[1][0].width for d in data),
                 max(sum(im.width for im in d[2][0]) * ZOOM + 2 * PAD for d in data)) + 2 * PAD
    W = 2 * cell_w + 3 * PAD
    hs = [34 + d[1][0].height + 2 * PAD + d[2][0][0].height * ZOOM + 22 + PAD for d in data]
    H = 64 + sum(h + PAD for h in hs)
    img = Image.new('RGB', (W, H), '#EEEEEE')
    dr = ImageDraw.Draw(img)
    dr.text((PAD, 14), 'Kwitz tuning: Bricolage Grotesque, i dot = the symbol block. Large: 110 px cap. '
            'Small: 32 px and 28 px cap height (native, shown 2x pixelated), then 28 px with a mono dot '
            '(ink / white) for comparison.', fill='#333', font=small)
    y = 64
    for (label, big, sm), row_h in zip(data, hs):
        dr.text((PAD, y), label, fill='#000', font=small if len(label) > 120 else font)
        for i, (bg, *_r) in enumerate(bgs):
            x0 = PAD + i * (cell_w + PAD)
            dr.rectangle([x0, y + 34, x0 + cell_w, y + row_h], fill=bg)
            img.paste(big[i], (x0 + PAD, y + 34 + PAD), big[i])
            sy = y + 34 + PAD + big[i].height + PAD
            sx = x0 + PAD
            for j, im in enumerate(sm[i]):
                z = im.resize((im.width * ZOOM, im.height * ZOOM), Image.NEAREST)
                img.paste(z, (sx, sy), z)
                dr.text((sx, sy + z.height + 2), ('32 px', '28 px', '28 px mono dot')[j], fill='#888', font=small)
                sx += z.width + PAD
        y += row_h + PAD
    img.save(f'{out}/sheet.png')


if __name__ == '__main__':
    rows = build(sys.argv[1], HERE)
    sheet(HERE, rows)
    print('ok')

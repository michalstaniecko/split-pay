"""Alternative w (option, not master): less steep diagonals, compared with the v7 master.

  python w_alt.py <fonts-dir> ../

The master w (Bricolage at wght 435) has stroke centrelines 13-15 deg off vertical, so at a
~30 px cap height its edges step only every ~4 pixel rows. The alternative is Bricolage's own w
drawn at a lighter weight and stretched horizontally by F: the stretch opens the angle
(tan a' = F tan a), the lighter weight cancels the extra stroke thickness, so terminals, ink
traps and the lowered middle apex stay the font's. Weight is bisected so the mean
perpendicular stroke thickness equals the master's; K-w and w-i are re-kerned so their minimum
outline distances equal the master's.

Writes variations/w-wide/{wordmark-colour,lockup-horizontal-colour,lockup-horizontal-reversed}.svg
and review/w-compare.png (L1 at cap 30 px native with 8x nearest-neighbour crops of the w, at
cap 60 px, and large), and prints the measured per-row edge shift of both w's at cap 30 px.
Needs Pillow, numpy and resvg besides kwitz.py's dependencies.
"""
import sys, os, math, copy, subprocess, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.pens.transformPen import TransformPen
import kwitz
from kwitz import pathops, load, make_font, rect, WORD, SYM, L1, layouts, paint, svg_doc, bbox, WAYS, write

F = 1.35          # horizontal stretch of the w
CAP_PX = 30       # cap height for the 1x comparison


def strokes(face, tt, wght, fx):
    """(centreline angle deg, perpendicular thickness) of the w's four strokes, grid units."""
    f = make_font(face, {'opsz': WORD['opsz'], 'wdth': WORD['wdth']}, wght)
    gid = tt.getGlyphID(tt.getBestCmap()[ord('w')])
    s = 176 / 660
    q = pathops.Path(); f.draw_glyph_with_pen(gid, TransformPen(q.getPen(), (fx * s, 0, 0, s, 0, 0)))
    H = 517 * s
    def runs(y):
        c = pathops.op(q, rect(-1e4, y - .5, 1e5, y + .5), pathops.PathOp.INTERSECTION)
        return sorted([k.bounds[0], k.bounds[2]] for k in c.contours)
    a, b = runs(H * .35), runs(H * .6)
    out = []
    for (a0, a1), (b0, b1) in zip(a, b):
        th = math.degrees(math.atan2(abs((b0 + b1) - (a0 + a1)) / 2, H * .25))
        out.append((th, ((a1 - a0) + (b1 - b0)) / 2 * math.cos(math.radians(th))))
    return out


def light_weight(face, tt, base):
    target = np.mean([t for _, t in strokes(face, tt, base, 1)])
    lo, hi = 200, base
    for _ in range(25):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if np.mean([t for _, t in strokes(face, tt, mid, F)]) < target else (lo, mid)
    return round((lo + hi) / 2)


def alt_word(fonts_dir, ref_min):
    _, face, tt = load('bricolagegrotesque', fonts_dir)
    wl = light_weight(face, tt, 435)
    v = copy.deepcopy(WORD); v['w'] = dict(f=F, wght=wl)
    top = 120 - SYM['box'] * L1['k'] / 2
    for _ in range(4):   # re-kern K-w and w-i to the master's minimum outline distances
        word, dot, info, glyphs = kwitz.set_word(fonts_dir, v, dot_top=top)
        for i in (0, 1):
            v['kern'][i] = round(v['kern'][i] + (ref_min[i] - info['min_dist'][i]), 1)
    word, dot, info, glyphs = kwitz.set_word(fonts_dir, v, dot_top=top)
    return word, dot, info, v, wl, strokes(face, tt, 435, 1), strokes(face, tt, wl, F)


def render(svg, h, tmp, bg=None):
    png = os.path.join(tmp, f'{abs(hash((svg, h)))}.png')
    args = ['resvg', '-h', str(h), svg, png] + (['--background', bg] if bg else [])
    subprocess.run(args, check=True, capture_output=True)
    return Image.open(png)


def edge_shift(svg, h, xr, xh, tmp):
    """Per-row shift (px/row) of each w stroke's left and right edge, fitted over the rows where
    the four strokes are separate. xr: w x-range in px; xh: (top, bottom) rows of the x-height."""
    a = np.asarray(render(svg, h, tmp).getchannel('A'), float) / 255
    rows = range(int(xh[0] + (xh[1] - xh[0]) * .12), int(xh[0] + (xh[1] - xh[0]) * .7))
    edges = {}
    for r in rows:
        row = a[r, xr[0]:xr[1]]
        inside = row >= .5
        ls = [i for i in range(1, len(row)) if inside[i] and not inside[i - 1]]
        rs = [i for i in range(1, len(row)) if inside[i - 1] and not inside[i]]
        if len(ls) != 4 or len(rs) != 4:
            continue
        for k, i in enumerate(ls):
            edges.setdefault(('L', k), []).append((r, i - 1 + (.5 - row[i - 1]) / (row[i] - row[i - 1])))
        for k, i in enumerate(rs):
            edges.setdefault(('R', k), []).append((r, i - 1 + (row[i - 1] - .5) / (row[i - 1] - row[i])))
    return {k: abs(np.polyfit([p[0] for p in v], [p[1] for p in v], 1)[0]) for k, v in edges.items() if len(v) > 4}


def main(fonts_dir, final):
    word, dot, info, glyphs = kwitz.set_word(fonts_dir, WORD, dot_top=120 - SYM['box'] * L1['k'] / 2)
    aword, adot, ainfo, av, wl, s0, s1 = alt_word(fonts_dir, info['min_dist'])
    out = os.path.join(final, 'variations', 'w-wide'); os.makedirs(out, exist_ok=True)
    tmp = tempfile.mkdtemp()
    files = {}
    for tag, (wd, dt, inf) in (('master', (word, dot, info)), ('alt', (aword, adot, ainfo))):
        L = layouts(wd, dt, inf)
        for name, suf in (('wordmark', '-colour'), ('lockup-horizontal', '-colour'), ('lockup-horizontal', '-reversed')):
            parts = L[name]; box = bbox([p for _, p in parts]); fills, root = WAYS[suf]
            doc = svg_doc(name + suf, box, paint(parts, fills, suf == '-reversed'), root)
            path = os.path.join(out if tag == 'alt' else tmp, name + suf + '.svg')
            open(path, 'w').write(doc)
        files[tag] = (os.path.join(out if tag == 'alt' else tmp, 'lockup-horizontal-colour.svg'), inf)
    # measurements at cap 30 px
    sx = SYM['box'] * L1['k'] + L1['gap']; top = 120 - SYM['box'] * L1['k'] / 2
    h1 = round(CAP_PX * SYM['box'] * L1['k'] / 176)
    k1 = h1 / (SYM['box'] * L1['k'])
    meas = {}
    for tag, (svg, inf) in files.items():
        g = inf['glyphs'][1]
        xr = (int((sx + g[0]) * k1) - 1, int((sx + g[2]) * k1) + 2)
        xh = ((g[1] - top) * k1, (g[3] - top) * k1)
        meas[tag] = (edge_shift(svg, h1, xr, xh, tmp), xr, xh)
    # comparison sheet
    HV = '/System/Library/Fonts/Helvetica.ttc'
    fnt = lambda s, i=0: ImageFont.truetype(HV, s, index=i)
    col_w, pad = 860, 40
    img = Image.new('RGB', (pad * 3 + col_w * 2, 1060), '#E8E6EE'); d = ImageDraw.Draw(img)
    for c, tag in enumerate(('master', 'alt')):
        x0 = pad + c * (col_w + pad); svg, inf = files[tag]; sh, xr, xh = meas[tag]
        ang = s0 if tag == 'master' else s1
        mean_shift = np.mean(list(sh.values()))
        title = ('Current master w (Bricolage wght 435)' if tag == 'master'
                 else f'Alternative w (wght {wl} stretched x{F}, K-w {av["kern"][0]:+g}, w-i {av["kern"][1]:+g})')
        d.text((x0, 20), title, fill='#111', font=fnt(18, 1))
        d.text((x0, 46), 'stroke centrelines ' + ' / '.join(f'{a:.1f}' for a, _ in ang) + ' deg off vertical; '
               f'thickness {np.mean([t for _, t in ang]):.1f} u; w width {inf["glyphs"][1][2] - inf["glyphs"][1][0]:.0f} u',
               fill='#333', font=fnt(13))
        d.text((x0, 66), f'cap 30 px: edges shift {mean_shift:.3f} px/row = a 1 px step every {1 / mean_shift:.1f} rows',
               fill='#333', font=fnt(13))
        y = 100
        d.text((x0, y), 'L1 at cap 30 px (1x), and the w at 8x nearest neighbour', fill='#555', font=fnt(13)); y += 22
        for bg, s in (('#FAF8FF', svg), ('#110A22', svg.replace('-colour', '-reversed'))):
            im = render(s, h1, tmp, bg).convert('RGB')
            img.paste(im, (x0, y))
            crop = im.crop((xr[0] - 2, 0, xr[1] + 2, im.height))
            img.paste(crop.resize((crop.width * 8, crop.height * 8), Image.NEAREST), (x0 + im.width + 20, y))
            y += max(im.height, crop.height * 8) + 14
        d.text((x0, y), 'L1 at cap 60 px (2x)', fill='#555', font=fnt(13)); y += 22
        im = render(svg, h1 * 2, tmp, '#FAF8FF').convert('RGB'); img.paste(im, (x0, y)); y += im.height + 20
        d.text((x0, y), 'Large (cap 150 px)', fill='#555', font=fnt(13)); y += 22
        im = render(svg, round(150 * SYM['box'] * L1['k'] / 176), tmp, '#FAF8FF').convert('RGB')
        img.paste(im, (x0, y)); y += im.height + 20
    img = img.crop((0, 0, img.width, y + 10))
    img.save(os.path.join(final, 'review', 'w-compare.png'))
    for tag in ('master', 'alt'):
        sh = meas[tag][0]
        print(tag, 'angles', [round(a, 1) for a, _ in (s0 if tag == 'master' else s1)],
              'thickness', [round(t, 1) for _, t in (s0 if tag == 'master' else s1)],
              'shift px/row', {f'{k[0]}{k[1]}': round(v, 3) for k, v in sorted(sh.items())},
              'mean', round(float(np.mean(list(sh.values()))), 3))
    print('alt wght', wl, 'kern', av['kern'], 'min_dist', ainfo['min_dist'], 'master min_dist', info['min_dist'],
          'width', info['bounds'][2], '->', ainfo['bounds'][2])


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])

"""Wordmark round 3: "Kwitz" set in SIL OFL typefaces, outlined, next to the v5 symbol.

  python fonts_compare.py <fonts-dir> ../wordmark-options [--draft]

<fonts-dir> holds one folder per family with the variable TTF and its OFL.txt, downloaded
from github.com/google/fonts (see provenance.md). Font files are not in the repo; the
outputs are plain <path> SVGs with no font dependency.
Needs uharfbuzz, skia-pathops, fontTools, Pillow and resvg.

Per candidate: cap height of K = symbol height (176 units, cap line 32, baseline 208, the
240-unit symbol grid), weight found by bisection on the wght axis so that the vertical stem
of "l" at half x-height is a target width in grid units (the symbol pen is 32), the font's
own GPOS kerning plus optical corrections per pair in grid units.
"""
import sys, os, re, glob, subprocess, tempfile
import uharfbuzz as hb
import pathops
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

VIOLET, LIME, INK, WHITE = '#7C3AED', '#C6F432', '#1A1033', '#FFFFFF'
LOOP = ('M48 208C39.16 208 32 200.84 32 192L32 48C32 39.16 39.16 32 48 32L88 32L88 62L64 62'
        'L64 178L176 178L176 62L152 62L152 32L192 32C200.84 32 208 39.16 208 48L208 192'
        'C208 200.84 200.84 208 192 208Z')
BLOCK = ('M106.51 138.67C102.25 139.82 97.86 137.28 96.72 133.01L85.33 90.51C84.18 86.25 86.72 '
         '81.86 90.99 80.72L133.49 69.33C137.75 68.18 142.14 70.72 143.28 74.99L154.67 117.49'
         'C155.82 121.75 153.28 126.14 149.01 127.28Z')   # v5 master, archive/master/symbol-colour-v5.svg
CAP, BASE, GAP = 176, 208, 64
TEXT = 'Kwitz'
# Default <fonts-dir> for kwitz.py / export.py: $BRAND_FONTS_DIR, else ./fonts next to this file
# (filled by fetch_fonts.py, gitignored).
FONTS_DIR = os.environ.get('BRAND_FONTS_DIR') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts')

# id: (family, folder, fixed axes, stem target in grid units, kerning tweaks {pair index: units})
# pair index 0 = K-w, 1 = w-i, 2 = i-t, 3 = t-z; positive opens, negative tightens.
BRIC = ('Bricolage Grotesque', 'bricolagegrotesque', {'opsz': 96, 'wdth': 100})
RHD = ('Red Hat Display', 'redhatdisplay', {})
GAB = ('Gabarito', 'gabarito', {})
CANDIDATES = {
    'bricolage-26': (*BRIC, 26, {3: -4}, 'grotesque with a curved K leg'),
    'redhat-26': (*RHD, 26, {0: -2, 3: -6}, 'open humanist-geometric'),
    'gabarito-26': (*GAB, 26, {3: -4}, 'friendly geometric'),
    'instrument-26': ('Instrument Sans', 'instrumentsans', {'wdth': 100}, 26, {0: -6, 3: -4}, 'crisp neo-grotesque'),
    'nunito-26': ('Nunito', 'nunito', {}, 26, {0: -6, 3: -6}, 'rounded terminals'),
    'fraunces-26': ('Fraunces', 'fraunces', {'opsz': 72, 'SOFT': 100, 'WONK': 0}, 26, {}, 'soft serif'),
    'bricolage-26-idot': (*BRIC, 26, {3: -4}, 'custom: i dot = tilted block', ('idot',)),
    'redhat-26-tz': (*RHD, 26, {0: -2, 3: -6}, 'custom: t-z linked', ('tz',)),
}


def load(folder, fonts_dir):
    path = glob.glob(os.path.join(fonts_dir, folder, '*.ttf'))[0]
    return path, hb.Face(hb.Blob.from_file_path(path)), TTFont(path)


def gid_of(tt, ch):
    return tt.getGlyphID(tt.getBestCmap()[ord(ch)])


def glyph_path(font, gid):
    p = pathops.Path()
    font.draw_glyph_with_pen(gid, p.getPen())
    return p


def stem(font, tt, xh):
    """Width of the l stem at half x-height, font units."""
    p = glyph_path(font, gid_of(tt, 'l'))
    r = pathops.Path(); pn = r.getPen()
    y0, y1 = xh * .45, xh * .55
    pn.moveTo((-2000, y0)); pn.lineTo((4000, y0)); pn.lineTo((4000, y1)); pn.lineTo((-2000, y1)); pn.closePath()
    b = pathops.op(p, r, pathops.PathOp.INTERSECTION).bounds
    return b[2] - b[0]


def make_font(face, axes, wght):
    f = hb.Font(face)
    f.set_variations({**axes, 'wght': wght})
    return f


def cap_top(font, tt):
    e = font.get_glyph_extents(gid_of(tt, 'K'))
    return e.y_bearing


def x_height(font, tt):
    e = font.get_glyph_extents(gid_of(tt, 'x'))
    return e.y_bearing


def find_wght(face, tt, axes, target):
    lo, hi = [(a.minValue, a.maxValue) for a in tt['fvar'].axes if a.axisTag == 'wght'][0]
    for _ in range(30):
        mid = (lo + hi) / 2
        f = make_font(face, axes, mid)
        s = stem(f, tt, x_height(f, tt)) * CAP / cap_top(f, tt)
        lo, hi = (mid, hi) if s < target else (lo, mid)
    return round((lo + hi) / 2 / 5) * 5


def rect(x0, y0, x1, y1):
    p = pathops.Path(); pn = p.getPen()
    pn.moveTo((x0, y0)); pn.lineTo((x1, y0)); pn.lineTo((x1, y1)); pn.lineTo((x0, y1)); pn.closePath()
    return p


def tilted_square(cx, cy, side):
    """The symbol's block in miniature: square, corner radius side*8/60, rotated -15 deg (as the v5 block)."""
    import math
    h, r, k = side / 2, side * 8 / 60, 0.5523
    a = math.radians(-15)
    rot = lambda x, y: (cx + x * math.cos(a) - y * math.sin(a), cy + x * math.sin(a) + y * math.cos(a))
    p = pathops.Path(); pn = p.getPen()
    pn.moveTo(rot(-h + r, -h))
    for (x0, y0), (dx, dy) in (((h, -h), (1, 1)), ((h, h), (-1, 1)), ((-h, h), (-1, -1)), ((-h, -h), (1, -1))):
        # straight edge to the corner, then a quarter-circle cubic around it
        if dx == 1 and dy == 1:
            a0, a1 = (x0 - r, y0), (x0, y0 + r)
        elif dx == -1 and dy == 1:
            a0, a1 = (x0, y0 - r), (x0 - r, y0)
        elif dx == -1 and dy == -1:
            a0, a1 = (x0 + r, y0), (x0, y0 - r)
        else:
            a0, a1 = (x0, y0 + r), (x0 + r, y0)
        pn.lineTo(rot(*a0))
        c0 = (a0[0] + (x0 - a0[0]) * k, a0[1] + (y0 - a0[1]) * k)
        c1 = (a1[0] + (x0 - a1[0]) * k, a1[1] + (y0 - a1[1]) * k)
        pn.curveTo(rot(*c0), rot(*c1), rot(*a1))
    pn.closePath()
    return p


def set_word(face, tt, axes, wght, kern, custom=()):
    """Return (svg path d, (left, top, right, bottom)) in grid units, K's left edge at x=0.

    custom: 'idot'  - the i dot becomes a small tilted square (the symbol's block, same -15 deg);
            'tz'    - the t crossbar runs on into the top bar of the z (one linked stroke).
    """
    f = make_font(face, axes, wght)
    s = CAP / cap_top(f, tt)
    buf = hb.Buffer(); buf.add_str(TEXT); buf.guess_segment_properties()
    hb.shape(f, buf, {'kern': True, 'liga': False})
    kx = f.get_glyph_extents(buf.glyph_infos[0].codepoint).x_bearing * s
    glyphs, x = [], 0.0
    for i, (inf, pos) in enumerate(zip(buf.glyph_infos, buf.glyph_positions)):
        gx = x - kx + pos.x_offset * s
        p = pathops.Path()
        f.draw_glyph_with_pen(inf.codepoint, TransformPen(p.getPen(), (s, 0, 0, -s, gx, BASE)))
        p.simplify()
        glyphs.append(p)
        x += pos.x_advance * s + kern.get(i, 0)
    if 'idot' in custom:
        cs = list(glyphs[2].contours)
        dot = min(cs, key=lambda c: c.bounds[1])
        l, t, r, b = dot.bounds
        side = (r - l) * 0.9
        q = pathops.Path()
        for c in cs:
            if c is not dot:
                q.addPath(c)
        q.addPath(tilted_square((l + r) / 2, (t + b) / 2, side))
        glyphs[2] = q
    if 'tz' in custom:
        t, z = glyphs[3], glyphs[4]
        zl, zt, zr, _ = z.bounds
        zc = (zl + zr) / 2
        bar = pathops.op(z, rect(zc - .5, zt, zc + .5, zt + (BASE - zt) * .3), pathops.PathOp.INTERSECTION).bounds
        y0, y1 = bar[1], bar[3]
        tr = pathops.op(t, rect(-1e4, (y0 + y1) / 2 - .5, 1e5, (y0 + y1) / 2 + .5), pathops.PathOp.INTERSECTION).bounds[2]
        zx = pathops.op(z, rect(-1e4, (y0 + y1) / 2 - .5, 1e5, (y0 + y1) / 2 + .5), pathops.PathOp.INTERSECTION).bounds[0]
        glyphs[3] = pathops.op(t, rect(tr - 4, y0, zx + 4, y1), pathops.PathOp.UNION)
    word = pathops.Path()
    for g in glyphs:
        word.addPath(g)
    word.simplify()
    sp = SVGPathPen(None, ntos=lambda v: ('%.2f' % v).rstrip('0').rstrip('.'))
    word.draw(sp)
    return sp.getCommands(), word.bounds


def write(path, vb, layers):
    body = ''.join(f'<path fill="{c}" d="{d}"/>' for d, c in layers)
    open(path, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>\n')


def shift(d, dx):
    """Translate an absolute-coordinate SVG path (as written by SVGPathPen / the master)."""
    out, toks = [], re.findall(r'[A-Za-z]|-?[\d.]+', d)
    cmd, n = None, 0
    for t in toks:
        if t.isalpha():
            cmd, n = t, 0; out.append(t); continue
        v = float(t)
        if cmd in 'H':
            v += dx
        elif cmd not in 'V' and n % 2 == 0:
            v += dx
        n += 1
        out.append(('%.2f' % v).rstrip('0').rstrip('.'))
    return ' '.join(out)


def build(fonts_dir, out, cands):
    os.makedirs(f'{out}/fonts', exist_ok=True)
    rows = []
    for oid, (fam, folder, axes, target, kern, note, *custom) in cands.items():
        _, face, tt = load(folder, fonts_dir)
        wght = find_wght(face, tt, axes, target)
        d, (l, t, r, b) = set_word(face, tt, axes, wght, kern, custom[0] if custom else ())
        top, bot = min(24, int(t) - 4), max(216, int(b) + 4)
        write(f'{out}/fonts/{oid}-wordmark.svg', f'{int(l) - 16} {top} {int(r - l) + 32} {bot - top}', [(d, '#000')])
        dx = 208 + GAP
        d2 = shift(d, dx)
        vb = f'24 {top} {int(dx + r) + 16 - 24} {bot - top}'
        write(f'{out}/fonts/{oid}-lockup-colour.svg', vb, [(LOOP, VIOLET), (BLOCK, VIOLET), (d2, INK)])
        write(f'{out}/fonts/{oid}-lockup-reversed.svg', vb, [(LOOP, WHITE), (BLOCK, LIME), (d2, WHITE)])
        ax = ', '.join(f'{k} {v}' for k, v in axes.items())
        label = f'{fam}  wght {wght}' + (f' ({ax})' if ax else '') + f'  stem {target}' + (f'  -  {note}' if note else '')
        rows.append((oid, label, bot - top))
        print(oid, wght)
    return rows


def sheet(out, rows, name, title):
    from PIL import Image, ImageDraw, ImageFont
    tmp = tempfile.mkdtemp()

    def render(svg, glyph_px, vbh):
        h = round(vbh * glyph_px / CAP)
        png = os.path.join(tmp, f'{os.path.basename(svg)}-{h}.png')
        subprocess.run(['resvg', '-h', str(h), svg, png], check=True, capture_output=True)
        return Image.open(png).convert('RGBA')

    font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 22)
    small = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 15)
    PAD, BIG, ZOOM = 24, 96, 2
    bgs = (('#FFFFFF', 'colour'), (INK, 'reversed'))
    data = []
    for oid, label, vbh in rows:
        big = [render(f'{out}/fonts/{oid}-lockup-{v}.svg', BIG, vbh) for _, v in bgs]
        sm = [[render(f'{out}/fonts/{oid}-lockup-{v}.svg', px, vbh) for px in (32, 24)] for _, v in bgs]
        data.append((label, big, sm))
    bw = max(r[1][0].width for r in data)
    sw = max(r[2][0][0].width + r[2][0][1].width for r in data) * ZOOM + PAD
    cell_w = max(bw, sw) + 2 * PAD
    W = 2 * cell_w + 3 * PAD
    hs = [34 + r[1][0].height + 2 * PAD + r[2][0][0].height * ZOOM + 22 + PAD for r in data]
    H = 60 + sum(h + PAD for h in hs)
    img = Image.new('RGB', (W, H), '#EEEEEE')
    dr = ImageDraw.Draw(img)
    dr.text((PAD, 18), title, fill='#333', font=small)
    y = 60
    for (label, big, sm), row_h in zip(data, hs):
        dr.text((PAD, y), label, fill='#000', font=font)
        for i, (bg, _) in enumerate(bgs):
            x0 = PAD + i * (cell_w + PAD)
            dr.rectangle([x0, y + 34, x0 + cell_w, y + row_h], fill=bg)
            img.paste(big[i], (x0 + PAD, y + 34 + PAD), big[i])
            sy = y + 34 + PAD + big[i].height + PAD
            sx = x0 + PAD
            for j, im in enumerate(sm[i]):
                z = im.resize((im.width * ZOOM, im.height * ZOOM), Image.NEAREST)
                img.paste(z, (sx, sy), z)
                dr.text((sx, sy + z.height + 2), ('32 px', '24 px')[j], fill='#888', font=small)
                sx += z.width + PAD
        y += row_h + PAD
    img.save(f'{out}/{name}')


if __name__ == '__main__':
    fonts_dir, out = sys.argv[1], sys.argv[2]
    rows = build(fonts_dir, out, CANDIDATES)
    sheet(out, rows, 'fonts-compare.png',
          'Kwitz set in SIL OFL typefaces (outlined) with the v5 symbol. Cap height = symbol height. '
          'Large: 96 px cap. Small: native 32 px and 24 px cap height, shown 2x pixelated.')
    print('ok')

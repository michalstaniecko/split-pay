"""Preview (not final artwork): round-2 name candidates in the Rimbli wordmark face.

  python round2.py <fonts-dir> <out-dir> <scratch-dir>

Same face, weight and colours as ../o-names/o_names.py (Saira wdth 100, stem 26, symbol from
kwitz.py). Variants:
  o    the symbol replaces the o (o_names.py construction: o's ink height, o's pens)
  dot  Rimbli i-dots: the last i gets the symbol's block (1.1 x stem, r 5, -15 deg, accent),
       other i's a square untilted stem-wide dot (r 1.5, text colour) on the same centre line;
       block top on the font's l ascender line (as Rimbli)
  q    (Squarsies) the q's bowl is the symbol loop at o height, the right side runs down
       to the q's descender; block inside in the accent; i-dots as in `dot`
  sym  (Squarsies) the symbol standing beside the word at x-height (o height), one o-sidebearing
       pair of space, then the word with Rimbli i-dots
Writes <name>-<variant>.svg (colour, title case) and sheet.png (Rimbli reference row on top).
"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.abspath(os.path.join(HERE, '..', '..', 'final', 'source'))
sys.path.insert(0, SRC)
sys.path.insert(0, os.path.join(HERE, '..', 'o-names'))
import pathops
import uharfbuzz as hb
from fontTools.pens.basePen import BasePen
from fonts_compare import x_height, BASE, rect
import kwitz
from kwitz import SYM, symbol, glyph as _glyph, hslice, rounded_square, moved, bbox
import o_names
from o_names import font, body, doc, render
from fontTools.pens.svgPathPen import SVGPathPen


def _svgd(p):
    pen = SVGPathPen(None, ntos=lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
    p.draw(pen)
    return pen.getCommands()


o_names.svgd = _svgd   # geo.d cannot write closed all-off-curve quadratic contours (Saira's o)
from PIL import Image, ImageDraw, ImageFont

VARIANTS = [('Chipino', 'o'), ('Chipino', 'dot'), ('Pibon', 'o'), ('Pibon', 'dot'),
            ('Squarsies', 'dot'), ('Squarsies', 'q'), ('Squarsies', 'sym')]


class _Fwd(BasePen):
    """Re-draw resolving implied on-curve points (Saira's o has an all-off-curve contour)."""
    def __init__(self, out):
        super().__init__(None); self.o = out.getPen()
    def _moveTo(self, p): self.o.moveTo(p)
    def _lineTo(self, p): self.o.lineTo(p)
    def _qCurveToOne(self, a, b): self.o.qCurveTo(a, b)
    def _curveToOne(self, a, b, c): self.o.curveTo(a, b, c)
    def _closePath(self): self.o.closePath()


def glyph(f, g, s, x):
    p = _glyph(f, g, s, x); out = pathops.Path(); p.draw(_Fwd(out)); return out


def gid(f, ch):
    return f.get_nominal_glyph(ord(ch))


def o_metrics(f, tt, s):
    """Ink box of the font's o and its vertical / horizontal stroke widths."""
    g = glyph(f, gid(f, 'o'), s, 0)
    b = g.bounds
    xh = BASE - x_height(f, tt) * s
    mid = (xh + BASE) / 2
    left = hslice(pathops.op(g, rect(b[0] - 1, -400, (b[0] + b[2]) / 2, 400), pathops.PathOp.INTERSECTION),
                  mid - .5, mid + .5).bounds
    cx = (b[0] + b[2]) / 2
    col = pathops.op(g, rect(cx - .5, -400, cx + .5, 400), pathops.PathOp.INTERSECTION)
    top = sorted(col.contours, key=lambda c: c.bounds[1])[0].bounds
    return b, left[2] - left[0], top[3] - top[1], xh


def sym_at(x, y, h, sv, sh):
    old = SYM['sv'], SYM['sh']
    SYM['sv'], SYM['sh'] = sv, sh
    lp, bk = symbol(x, y, h / SYM['box'], keep_pen=True)
    SYM['sv'], SYM['sh'] = old
    return lp, bk


def drop_dot(g):
    cs = sorted(g.contours, key=lambda c: c.bounds[1])
    out = pathops.Path()
    for c in cs[1:]:
        out.addPath(c)
    return out


def set_name(f, tt, s, text, mode):
    ob, osv, osh, xh = o_metrics(f, tt, s)
    oh, ow = ob[3] - ob[1], ob[2] - ob[0]
    mid = (xh + BASE) / 2
    asc = glyph(f, gid(f, 'l'), s, 0).bounds[1]          # l ascender line (Rimbli dot top)
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    hb.shape(f, buf, {'kern': True, 'liga': False})
    x = -f.get_glyph_extents(buf.glyph_infos[0].codepoint).x_bearing * s
    text_p, loops, blocks = pathops.Path(), pathops.Path(), pathops.Path()
    if mode == 'sym':                                     # symbol beside the word, x-height size
        lp, bk = sym_at(x, ob[1], oh, osv, osh)
        loops.addPath(lp); blocks.addPath(bk)
        x += oh + 2 * ob[0] + 2 * (glyph(f, gid(f, 'n'), s, 0).bounds[0])   # ~ o+n sidebearings
    i_pos = [k for k, ch in enumerate(text) if ch == 'i']
    stems = []
    for k, (ch, inf, pos) in enumerate(zip(text, buf.glyph_infos, buf.glyph_positions)):
        gx = x + pos.x_offset * s
        g = glyph(f, inf.codepoint, s, gx)
        if ch == 'o' and mode == 'o':
            b = g.bounds
            lp, bk = sym_at(b[0], b[1], oh, osv, osh)
            loops.addPath(lp); blocks.addPath(bk)
            x += oh - ow
        elif ch == 'q' and mode == 'q':
            b = g.bounds
            lp, bk = sym_at(b[0], ob[1], oh, osv, osh)
            stem = rect(b[0] + oh - osv, ob[1] + oh / 2, b[0] + oh, b[3])
            loops.addPath(pathops.op(lp, stem, pathops.PathOp.UNION)); blocks.addPath(bk)
            x += oh - (b[2] - b[0])
        elif ch == 'i' and mode in ('dot', 'q', 'sym'):
            g = drop_dot(g)
            sb = hslice(g, mid - .5, mid + .5).bounds
            stems.append((k, sb))
            text_p.addPath(g)
        else:
            text_p.addPath(g)
        x += pos.x_advance * s
    if stems:
        k, sb = stems[-1]                                 # last i: the block
        side = (sb[2] - sb[0]) * 1.1
        dot = rounded_square((sb[0] + sb[2]) / 2, 0, side, 5.0, -15)
        dot = moved(dot, 0, asc - dot.bounds[1])
        blocks.addPath(dot)
        cy = (dot.bounds[1] + dot.bounds[3]) / 2
        for _, pb in stems[:-1]:
            text_p.addPath(rounded_square((pb[0] + pb[2]) / 2, cy, pb[2] - pb[0], 1.5, 0))
    for p in (text_p, loops, blocks):
        p.simplify()
    return text_p, loops, blocks


def main(fonts_dir, out, tmp):
    f, tt, s, wght = font(fonts_dir)
    print('wght', wght)
    os.makedirs(tmp, exist_ok=True)
    rows = []
    for name, mode in VARIANTS:
        parts = set_name(f, tt, s, name, mode)
        live = [p for p in parts if p.bounds != (0, 0, 0, 0)]
        b = bbox(live)
        box = (b[0] - 16, b[1] - 16, b[2] + 16, b[3] + 16)
        key = f'{name.lower()}-{mode}'
        open(os.path.join(out, key + '.svg'), 'w').write(doc(box, body(parts, False), name))
        rows.append((key, parts))
    # sheet: per row light | dark; each: large (96 px band) and 24 px native + 3x zoom
    BG = {False: (255, 255, 255, 255), True: (26, 16, 51, 255)}
    BIG, SMALL, pad = 96, 24, 24
    lbl = ImageFont.load_default()

    def tile(parts, dark, key, height):
        bx = bbox([p for p in parts if p.bounds != (0, 0, 0, 0)])
        box = (bx[0] - 2, 18, bx[2] + 2, 262)     # fixed band: ascender line .. descender
        p = os.path.join(tmp, f'{key}-{int(dark)}.svg')
        open(p, 'w').write(doc(box, body(parts, dark), key))
        return render(p, p[:-4] + f'-{height}.png', height)

    def ref(dark, height):
        src = os.path.join(SRC, '..', 'master', 'wordmark-reversed.svg' if dark else 'wordmark-colour.svg')
        return render(src, os.path.join(tmp, f'rimbli-{int(dark)}-{height}.png'), round(height * (208 - 17.9) / (262 - 18)))   # same cap size as the tiles

    entries = []
    for key, parts in [('Rimbli (current)', None)] + rows:
        halves = []
        for dark in (False, True):
            if parts is None:
                big, small = ref(dark, BIG), ref(dark, SMALL)
            else:
                big, small = tile(parts, dark, key, BIG), tile(parts, dark, key, SMALL)
            zoom = small.resize((small.width * 3, small.height * 3), Image.NEAREST)
            halves.append((dark, big, small, zoom))
        entries.append((key, halves))
    colw = max(max(b.width, s.width + z.width + pad) for _, hs in entries for _, b, s, z in hs) + 3 * pad
    rowh = BIG + pad + SMALL * 3 + 40
    sheet = Image.new('RGBA', (colw * 2, len(entries) * (rowh + 16) + pad), (240, 240, 240, 255))
    d = ImageDraw.Draw(sheet)
    y = pad
    for key, hs in entries:
        for ci, (dark, big, small, zoom) in enumerate(hs):
            x0 = ci * colw
            d.rectangle([x0, y - 8, x0 + colw - 4, y + rowh], fill=BG[dark])
            d.text((x0 + 8, y - 4), key + (' / dark' if dark else ' / light'), fill=(128, 128, 128, 255), font=lbl)
            sheet.alpha_composite(big, (x0 + pad, y + 12))
            yy = y + 12 + BIG + pad
            sheet.alpha_composite(small, (x0 + pad, yy + SMALL))
            sheet.alpha_composite(zoom, (x0 + 2 * pad + small.width, yy))
        y += rowh + 16
    sheet.convert('RGB').save(os.path.join(out, 'sheet.png'))


if __name__ == '__main__':
    main(*sys.argv[1:4])

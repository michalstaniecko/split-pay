"""Preview (not final artwork): candidate names in the Rimbli wordmark face (Saira wdth 100,
stem 26, wght from find_wght) with the "o" replaced by the symbol (kwitz.py symbol()).

  python o_names.py <fonts-dir> <out-dir> <scratch-dir>

The symbol replaces the font's o: its box takes the o's ink height (x-height + overshoots),
left edge on the o's and the advance widened by the extra width, so the font's o sidebearings are kept. Pens match the o's own
vertical/horizontal stroke widths (keep_pen with SYM sv/sh set to the measured values); gap,
block size and block position scale with the symbol as in the master. Loop = text colour,
block = accent (as the Rimbli i-dot block). Writes <name>.svg (lowercase above title case,
colour) and sheet.png.
"""
import sys, os, subprocess
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'final', 'source')
sys.path.insert(0, os.path.abspath(SRC))
import pathops
import uharfbuzz as hb
from fonts_compare import load, make_font, cap_top, x_height, find_wght, CAP, BASE
from geo import d as svgd
import kwitz
from kwitz import VIOLET, LIME, INK, WHITE, SYM, symbol, glyph, hslice, inset, bbox, moved
from PIL import Image, ImageDraw, ImageFont

NAMES = ['Klossi', 'Flotsy', 'Tolsy', 'Torgi', 'Kroa']


def font(fonts_dir):
    _, face, tt = load('saira', fonts_dir)
    axes = {'wdth': 100}
    wght = find_wght(face, tt, axes, 26)
    f = make_font(face, axes, wght)
    return f, tt, CAP / cap_top(f, tt), wght


def set_name(f, tt, s, text):
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    hb.shape(f, buf, {'kern': True, 'liga': False})
    x = -f.get_glyph_extents(buf.glyph_infos[0].codepoint).x_bearing * s
    text_p, loops, blocks = pathops.Path(), pathops.Path(), pathops.Path()
    xh = BASE - x_height(f, tt) * s
    for ch, inf, pos in zip(text, buf.glyph_infos, buf.glyph_positions):
        g = glyph(f, inf.codepoint, s, x + pos.x_offset * s)
        if ch == 'o':
            b = g.bounds
            h = b[3] - b[1]
            mid = (xh + BASE) / 2
            sl = hslice(g, mid - .5, mid + .5).bounds          # left stroke starts at b[0]
            # vertical stroke: width of the left side at mid height
            left = hslice(pathops.op(g, kwitz.rect(b[0] - 1, 0, (b[0] + b[2]) / 2, 400), pathops.PathOp.INTERSECTION), mid - .5, mid + .5).bounds
            sv = left[2] - left[0]
            cx = (b[0] + b[2]) / 2
            col = pathops.op(g, kwitz.rect(cx - .5, -400, cx + .5, 400), pathops.PathOp.INTERSECTION)
            cs = sorted(col.contours, key=lambda c: c.bounds[1])
            sh = cs[0].bounds[3] - cs[0].bounds[1]
            k = h / SYM['box']
            old = SYM['sv'], SYM['sh']
            SYM['sv'], SYM['sh'] = sv, sh
            lp, bk = symbol(b[0], b[1], k, keep_pen=True)   # left edge on the o's, advance grows
            SYM['sv'], SYM['sh'] = old
            loops.addPath(lp); blocks.addPath(bk)
            info = dict(o_w=round(b[2] - b[0], 1), o_h=round(h, 1), sv=round(sv, 1), sh=round(sh, 1), k=round(k, 3))
            x += h - (b[2] - b[0])   # keep the o's right sidebearing too
        else:
            text_p.addPath(g)
        x += pos.x_advance * s
    text_p.simplify()
    return text_p, loops, blocks, info


def body(parts, dark):
    t, l, b = parts
    if dark:
        return (f'<path fill="{WHITE}" d="{svgd(inset(t))}"/><path fill="{WHITE}" d="{svgd(inset(l))}"/>'
                f'<path fill="{LIME}" d="{svgd(b)}"/>')
    return f'<path fill="{INK}" d="{svgd(t)}"/><path fill="{INK}" d="{svgd(l)}"/><path fill="{VIOLET}" d="{svgd(b)}"/>'


def doc(box, inner, title, bg=None):
    x0, y0, x1, y1 = box
    r = f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="{bg}"/>' if bg else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.2f} {y0:.2f} {x1-x0:.2f} {y1-y0:.2f}">'
            f'<title>{title} (preview)</title>{r}{inner}</svg>\n')


def render(svg, png, height):
    subprocess.run(['resvg', '-h', str(height), svg, png], check=True)
    return Image.open(png).convert('RGBA')


def main(fonts_dir, out, tmp):
    f, tt, s, wght = font(fonts_dir)
    print('wght', wght)
    os.makedirs(tmp, exist_ok=True)
    rows = []   # (label, {variant: svg path for light/dark})
    for name in NAMES:
        lo = set_name(f, tt, s, name.lower())
        ti = set_name(f, tt, s, name)
        print(name, lo[3])
        # per-name SVG: lowercase above title case, colour
        b1 = bbox([p for p in lo[:3] if p.bounds != (0, 0, 0, 0)])
        b2 = bbox([p for p in ti[:3] if p.bounds != (0, 0, 0, 0)])
        dy = 240
        box = (min(b1[0], b2[0]) - 16, min(b1[1], b2[1]) - 16, max(b1[2], b2[2]) + 16, b2[3] + dy + 16)
        tim = tuple(moved(p, 0, dy) for p in ti[:3])
        open(os.path.join(out, name.lower() + '.svg'), 'w').write(doc(box, body(lo[:3], False) + body(tim, False), name))
        rows.append((name, lo[:3], ti[:3]))
    # contact sheet
    BG = {False: (255, 255, 255, 255), True: (26, 16, 51, 255)}
    BIG, SMALL = 96, 24
    tiles = []
    def tile(parts, dark, key, height):
        bx = bbox([p for p in parts if p.bounds != (0, 0, 0, 0)])
        # crop to cap line .. baseline band + descender room: use fixed band so heights compare
        box = (bx[0], 18, bx[2], 260)
        p = os.path.join(tmp, f'{key}-{int(dark)}.svg')
        open(p, 'w').write(doc(box, body(parts, dark), key))
        return render(p, p[:-4] + f'-{height}.png', height)
    ref = os.path.join(SRC, '..', 'master')
    lines = []
    def ref_tile(dark, height):
        src = os.path.join(ref, 'wordmark-reversed.svg' if dark else 'wordmark-colour.svg')
        return render(src, os.path.join(tmp, f'rimbli-{int(dark)}-{height}.png'), int(height * 0.95))
    entries = [('Rimbli (current)', None, None)] + rows
    font_lbl = ImageFont.load_default()
    pad, W = 24, 0
    blocks = []
    for label, lo, ti in entries:
        row = []
        for dark in (False, True):
            if lo is None:
                imgs = [ref_tile(dark, BIG), ref_tile(dark, SMALL)]
            else:
                imgs = [tile(lo, dark, label + '-lo', BIG), tile(ti, dark, label + '-ti', BIG),
                        tile(lo, dark, label + '-lo', SMALL), tile(ti, dark, label + '-ti', SMALL)]
            row.append((dark, imgs))
        blocks.append((label, row))
    # layout: per name a block; left half light, right half dark; big lower+title, then small native + 3x zoom
    colw = 0; blk_h = []
    def layout_half(imgs):
        big = imgs[:-2] if len(imgs) == 4 else imgs[:1]
        small = imgs[-2:] if len(imgs) == 4 else imgs[1:]
        w = sum(i.width for i in big) + pad * len(big)
        zoom = [i.resize((i.width * 3, i.height * 3), Image.NEAREST) for i in small]
        w2 = sum(i.width for i in small) + pad * len(small) + sum(z.width for z in zoom) + pad * len(zoom)
        return big, small, zoom, max(w, w2), BIG + pad + SMALL * 3 + pad
    halves = [[layout_half(imgs) for _, imgs in row] for _, row in blocks]
    colw = max(h[3] for hs in halves for h in hs) + pad
    H = sum(max(h[4] for h in hs) + 40 for hs in halves) + pad
    sheet = Image.new('RGBA', (colw * 2, H), (240, 240, 240, 255))
    d = ImageDraw.Draw(sheet)
    y = pad
    for (label, row), hs in zip(blocks, halves):
        hh = max(h[4] for h in hs)
        for ci, ((dark, _), (big, small, zoom, w, _h)) in enumerate(zip(row, hs)):
            x0 = ci * colw
            d.rectangle([x0, y - 8, x0 + colw - 4, y + hh + 24], fill=BG[dark])
            d.text((x0 + 8, y - 4), label + (' / dark' if dark else ' / light'), fill=(128, 128, 128, 255), font=font_lbl)
            x = x0 + pad; yy = y + 12
            for im in big:
                sheet.alpha_composite(im, (x, yy)); x += im.width + pad
            x = x0 + pad; yy = y + 12 + BIG + pad
            for im in small:
                sheet.alpha_composite(im, (x, yy + SMALL)); x += im.width + pad
            for im in zoom:
                sheet.alpha_composite(im, (x, yy)); x += im.width + pad
        y += hh + 40
    sheet.convert('RGB').save(os.path.join(out, 'sheet.png'))


if __name__ == '__main__':
    main(*sys.argv[1:4])

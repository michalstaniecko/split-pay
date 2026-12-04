"""Wordmark round 2: write the option SVGs and the comparison sheet.

  python opts.py ../wordmark-options     (needs skia-pathops, Pillow, resvg)

Each option gets <id>-wordmark.svg (black), <id>-lockup-colour.svg and
<id>-lockup-reversed.svg (with the v5 symbol, gap on top). compare.png shows
every option large and at 32 / 24 px glyph height on white and on ink.
"""
import sys, os, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import *
from sym import symbol
import word2
from build import VIOLET, LIME, INK, WHITE

SYM = dict(caps='butt', B=60, gap=64, cy=104, br=8, top=True)       # v5 master
SYM_26 = dict(caps='butt', B=56, gap=64, cy=104, br=8, top=True, sv=26, sh=24)

# id: (label, word2 kwargs, symbol kwargs)
OPTIONS = {
    'ref-v4':  ('v4 current: pen 32, crossed w', dict(S=32, w='cross'), SYM),
    'a-32':    ('A-32: pen 32, plain w', dict(S=32, w='geo', d=46), SYM),
    'a-26':    ('A-26: pen 26, plain w', dict(S=26, w='geo', d=47, sp={'Kw': 14, 'wi': 32, 'it': 32, 'tz': 26}), SYM),
    'a-22':    ('A-22: pen 22, plain w', dict(S=22, w='geo', d=48, sp={'Kw': 16, 'wi': 34, 'it': 34, 'tz': 28}), SYM),
    'b-32':    ('B-32: pen 32, low-middle w', dict(S=32, w='low', d=52, mid=.38), SYM),
    'b-26':    ('B-26: pen 26, low-middle w', dict(S=26, w='low', d=51, mid=.42, sp={'Kw': 14, 'wi': 32, 'it': 32, 'tz': 26}), SYM),
    'b-22':    ('B-22: pen 22, low-middle w', dict(S=22, w='low', d=50, mid=.45, sp={'Kw': 16, 'wi': 34, 'it': 34, 'tz': 28}), SYM),
}
GAP = 64          # symbol glyph -> K
VB_Y0, VB_H = 24, 192   # tight vertical box: i dot top 28 .. baseline 209
GLYPH = 176             # visual glyph height (cap line 32 .. baseline 208)


def write(path, vb, layers):
    body = ''.join(f'<path fill="{f}" d="{d(p)}"/>' for p, f in layers)
    open(path, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>\n')


def build(out):
    os.makedirs(out, exist_ok=True)
    files = {}
    for oid, (label, wkw, skw) in OPTIONS.items():
        word, right = word2.wordmark(**wkw)
        loop, block = symbol(**skw)
        wr = int(round(bounds(word)[2]))
        write(f'{out}/{oid}-wordmark.svg', f'-16 {VB_Y0} {wr + 32} {VB_H}', [(word, '#000')])
        dx = 208 + GAP
        vb = f'24 {VB_Y0} {dx + wr - 16} {VB_H}'
        w2 = shifted(word, dx)
        write(f'{out}/{oid}-lockup-colour.svg', vb, [(loop, VIOLET), (block, VIOLET), (w2, INK)])
        write(f'{out}/{oid}-lockup-reversed.svg', vb, [(loop, WHITE), (block, LIME), (w2, WHITE)])
        files[oid] = label
    # symbol variant for the light wordmarks: loop 26/24 instead of 32/30
    loop, block = symbol(**SYM_26)
    write(f'{out}/symbol-26.svg', '0 0 240 240', [(loop, '#000'), (block, '#000')])
    word, _ = word2.wordmark(**OPTIONS['b-22'][1])
    wr = int(round(bounds(word)[2]))
    vb = f'24 {VB_Y0} {208 + GAP + wr - 16} {VB_H}'
    w2 = shifted(word, 208 + GAP)
    write(f'{out}/b-22-sym26-lockup-colour.svg', vb, [(loop, VIOLET), (block, VIOLET), (w2, INK)])
    write(f'{out}/b-22-sym26-lockup-reversed.svg', vb, [(loop, WHITE), (block, LIME), (w2, WHITE)])
    files['b-22-sym26'] = 'B-22 + symbol-26: lighter loop (26/24) to match'
    return files


def sheet(out, files):
    from PIL import Image, ImageDraw, ImageFont
    tmp = tempfile.mkdtemp()

    def render(svg, glyph_px):
        h = round(VB_H * glyph_px / GLYPH)
        png = os.path.join(tmp, f'{os.path.basename(svg)}-{h}.png')
        subprocess.run(['resvg', '-h', str(h), svg, png], check=True, capture_output=True)
        return Image.open(png).convert('RGBA')

    try:
        font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 22)
        small = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 15)
    except OSError:
        font = small = ImageFont.load_default()

    PAD, BIG, ZOOM = 24, 96, 2
    bgs = (('#FFFFFF', 'colour'), (INK, 'reversed'))
    rows = []
    for oid, label in files.items():
        big = [render(f'{out}/{oid}-lockup-{v}.svg', BIG) for _, v in bgs]
        small_ = [[render(f'{out}/{oid}-lockup-{v}.svg', px) for px in (32, 24)] for _, v in bgs]
        rows.append((label, big, small_))
    bw = max(r[1][0].width for r in rows)
    sw = max(r[2][0][0].width for r in rows) * ZOOM
    sw2 = max(r[2][0][1].width for r in rows) * ZOOM
    cell_w = max(bw, sw + sw2 + PAD) + 2 * PAD
    W = 2 * cell_w + 3 * PAD
    row_h = 34 + BIG * VB_H // GLYPH + 2 * PAD + 32 * VB_H // GLYPH * ZOOM + 22 + PAD
    H = 60 + len(rows) * (row_h + PAD)
    img = Image.new('RGB', (W, H), '#EEEEEE')
    dr = ImageDraw.Draw(img)
    dr.text((PAD, 18), 'Kwitz wordmark options with the v5 symbol (gap on top). Large: 96 px glyph. Small: native 32 px and 24 px glyph height, shown 2x pixelated.', fill='#333', font=small)
    y = 60
    for label, big, small_ in rows:
        dr.text((PAD, y), label, fill='#000', font=font)
        for i, (bg, _) in enumerate(bgs):
            x0 = PAD + i * (cell_w + PAD)
            dr.rectangle([x0, y + 34, x0 + cell_w, y + row_h], fill=bg)
            img.paste(big[i], (x0 + PAD, y + 34 + PAD), big[i])
            sy = y + 34 + PAD + big[i].height + PAD
            sx = x0 + PAD
            for j, im in enumerate(small_[i]):
                z = im.resize((im.width * ZOOM, im.height * ZOOM), Image.NEAREST)
                img.paste(z, (sx, sy), z)
                dr.text((sx, sy + z.height + 2), ('32 px', '24 px')[j], fill='#888', font=small)
                sx += z.width + PAD
        y += row_h + PAD
    img.save(f'{out}/compare.png')


if __name__ == '__main__':
    out = sys.argv[1]
    sheet(out, build(out))
    print('ok', out)

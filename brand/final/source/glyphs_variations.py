"""Glyph-customisation variations G1-G4 of the Bricolage 'Kwitz' wordmark (i dot = tilted block).

  python glyphs_variations.py <fonts-dir>   (writes ../variations/glyphs/)
"""
import sys, os, subprocess, tempfile; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glyphs_core import *
from PIL import Image, ImageDraw, ImageFont

SCR = tempfile.mkdtemp()
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'variations', 'glyphs')
os.makedirs(OUT, exist_ok=True)
VIOLET, LIME, INK, WHITE = fc.VIOLET, fc.LIME, fc.INK, fc.WHITE

gs, blk = glyphs()
bl, bt, br, bb = blk.bounds
R_DOT = 0.9 * 0  # placeholder
# corner radius of the dot-block: side * 8/60 (as in fc.tilted_square), side = 0.9 * round-dot width
import math
side = (br - bl) / (math.cos(math.radians(15)) + math.sin(math.radians(15)))
R = side * 8 / 60

def region(pts): return poly(pts)

def t_top(t):   # stem top cut at -15 deg, pivot on its right corner (parallel to the dot-block's top edge)
    cut = op(region([(405, 0), (445, 0), (445, 62), (405, 62)]), below_line(435.81, 40.29, -T15), D)
    return op(t, cut, D)

def z_ends(z):  # free ends of the z bars cut parallel to the block's steep sides (75 deg)
    z = op(z, region([(470, 69), (484.66, 69), (484.66 + 23 * T15, 92.5), (470, 92.5)]), D)
    return op(z, region([(589.29 - 22.5 * T15, 185.5), (600, 185.5), (600, 209), (589.29, 209)]), D)

V = [
    ('G1', 'Accent dot', 'dot-block in the accent colour (violet on ink text, lime on dark); letters untouched',
     list(gs), True, (340, 14, 480, 216)),
    ('G2', 'Angled t', 't stem top cut at -15 deg, parallel to the dot-block beside it',
     [*gs[:3], t_top(gs[3]), gs[4]], False, (335, 14, 480, 120)),
    ('G3', 'Soft corners', f'every outer corner rounded with the dot-block radius (r {R:.1f}); inner corners stay sharp, like the symbol',
     [round_convex(g, R) for g in gs], False, (380, 50, 600, 216)),
    ('G4', 'Block angles', 't top at -15 deg + free ends of the z bars cut parallel to the block sides',
     [*gs[:3], t_top(gs[3]), z_ends(gs[4])], False, (380, 14, 600, 216)),
]

def write(path, vb, layers):
    body = ''.join(f'<path fill="{c}" d="{d}"/>' for d, c in layers)
    open(path, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>\n')

base_d = d_of(union_all(gs))
rows = []
for vid, name, note, g, accent, crop in V:
    word = union_all(g)
    d, bd = d_of(word), d_of(blk)
    l, t, r, b = word.bounds
    top, bot = 14, 216
    write(f'{OUT}/{vid}-wordmark.svg', f'{int(l) - 16} {top} {int(r - l) + 32} {bot - top}',
          [(d, INK), (bd, VIOLET if accent else INK)])
    dx = 208 + fc.GAP
    vb = f'24 {top} {int(dx + r) + 16 - 24} {bot - top}'
    write(f'{OUT}/{vid}-lockup-colour.svg', vb,
          [(fc.LOOP, VIOLET), (fc.BLOCK, VIOLET), (fc.shift(d, dx), INK), (fc.shift(bd, dx), VIOLET if accent else INK)])
    write(f'{OUT}/{vid}-lockup-reversed.svg', vb,
          [(fc.LOOP, WHITE), (fc.BLOCK, LIME), (fc.shift(d, dx), WHITE), (fc.shift(bd, dx), LIME if accent else WHITE)])
    # close-up: variant filled, baseline outline in red
    x0, y0, x1, y1 = crop
    open(f'{SCR}/{vid}-close.svg', 'w').write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {x1 - x0} {y1 - y0}">'
        f'<rect x="{x0}" y="{y0}" width="{x1 - x0}" height="{y1 - y0}" fill="#fff"/>'
        f'<path fill="{INK}" d="{d}"/><path fill="{VIOLET if accent else INK}" d="{bd}"/>'
        f'<path fill="none" stroke="#F04438" stroke-width="0.6" d="{base_d}"/></svg>')
    rows.append((vid, name, note, int(dx + r) + 16 - 24, bot - top))

# ---- sheet
TMP = SCR
def render(svg, h):
    png = f'{TMP}/r-{os.path.basename(svg)}-{h}.png'
    subprocess.run(['resvg', '-h', str(h), svg, png], check=True, capture_output=True)
    return Image.open(png).convert('RGBA')

H1 = '/System/Library/Fonts/Helvetica.ttc'
f_t, f_l, f_s = ImageFont.truetype(H1, 26), ImageFont.truetype(H1, 22), ImageFont.truetype(H1, 15)
PAD, BIG = 24, 96
bgs = (('#FFFFFF', 'colour', '#888'), (INK, 'reversed', '#9C92B8'))
cells = []
for vid, name, note, vbw, vbh in rows:
    big = [render(f'{OUT}/{vid}-lockup-{v}.svg', round(vbh * BIG / fc.CAP)) for _, v, _ in bgs]
    sm = [[render(f'{OUT}/{vid}-lockup-{v}.svg', round(vbh * px / fc.CAP)) for px in (32, 28)] for _, v, _ in bgs]
    close = render(f'{SCR}/{vid}-close.svg', 420)
    cells.append((vid, name, note, big, sm, close))
cw = max(max(c[3][0].width, c[4][0][0].width * 3 + PAD) for c in cells) + 2 * PAD
clw = max(c[5].width for c in cells)
W = 2 * cw + clw + 4 * PAD
def row_h(c):
    big, sm = c[3][0], c[4][0]
    inner = big.height + PAD + (sm[0].height * 2 + 22) + (sm[1].height * 2 + 22) + PAD
    return 64 + max(inner + 2 * PAD, c[5].height + 22)
H = 80 + sum(row_h(c) + PAD for c in cells)
img = Image.new('RGB', (W, H), '#EEEEEE'); dr = ImageDraw.Draw(img)
dr.text((PAD, 16), 'Kwitz - glyph customisation (Bricolage Grotesque wght 435 opsz 96, i dot = tilted block, cap = symbol height)', fill='#222', font=f_l)
dr.text((PAD, 44), 'Per row: lockup at 96 px cap on white / ink; below it 32 px and 28 px cap height, each at 1x and 2x pixelated. Right: close-up, red line = unmodified Bricolage outline.', fill='#555', font=f_s)
y = 80
for c in cells:
    vid, name, note, big, sm, close = c
    rh = row_h(c)
    dr.text((PAD, y), f'{vid}  {name}', fill='#000', font=f_t)
    dr.text((PAD, y + 34), note, fill='#444', font=f_s)
    for i, (bg, _, lab) in enumerate(bgs):
        x0 = PAD + i * (cw + PAD)
        dr.rectangle([x0, y + 64, x0 + cw, y + rh], fill=bg)
        img.paste(big[i], (x0 + PAD, y + 64 + PAD), big[i])
        sy = y + 64 + PAD + big[i].height + PAD
        for j, im in enumerate(sm[i]):
            sx = x0 + PAD
            img.paste(im, (sx, sy), im)
            z = im.resize((im.width * 2, im.height * 2), Image.NEAREST)
            img.paste(z, (sx + im.width + PAD, sy), z)
            dr.text((sx, sy + z.height + 2), ('32 px cap', '28 px cap')[j] + '  (1x, 2x)', fill=lab, font=f_s)
            sy += z.height + 22
    x0 = PAD + 2 * (cw + PAD)
    img.paste(close, (x0, y + 64), close)
    dr.text((x0, y + 64 + close.height + 2), 'close-up of the modified letters', fill='#888', font=f_s)
    y += rh + PAD
img.save(f'{OUT}/sheet.png')
print('R', R, img.size)

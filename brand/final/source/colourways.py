"""Two-tone symbol colourways on white (frame and block in different colours), with compare sheet.

  python colourways.py <fonts-dir> ../colourways

Writes <id>-symbol.svg (240 grid, as symbol-colour.svg) and <id>-lockup.svg (L1, ink text, i-dot =
block colour) per colourway, and compare.png: symbol at 256 / 64 / 32 / 16 px native (16 also 4x),
greyscale symbol at 64 px, L1 lockup at 112 and 40 px; white rows plus the dark reference row.
Contrast = WCAG 2 relative-luminance ratio. Needs Pillow and resvg besides master_v6's deps.
"""
import sys, os, subprocess, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from fonts_compare import LOOP, BLOCK, VIOLET, LIME, INK, WHITE
from master_v6 import word_parts, layouts, paint, write

# (d) derived: OKLCH hue of the brand lime (123), lightness lowered at max in-gamut chroma (x 0.98)
# until the contrast with white reaches 3.0:1 (WCAG 1.4.11 non-text minimum).
CHARTREUSE = '#7EA10D'
DARK = '#1A1033'
WAYS = [  # id, label, frame, block, background
    ('ref', 'Reference: one-colour violet (current master)', VIOLET, VIOLET, WHITE),
    ('a', '(a) ink frame + violet block', INK, VIOLET, WHITE),
    ('b', '(b) violet frame + ink block', VIOLET, INK, WHITE),
    ('c', '(c) violet frame + brand lime block', VIOLET, LIME, WHITE),
    ('d', '(d) violet frame + deep chartreuse block', VIOLET, CHARTREUSE, WHITE),
    ('dark', 'Dark reference: white frame + lime block (current reversed)', WHITE, LIME, DARK),
]


def lum(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def cr(a, b):
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + 0.05) / (y + 0.05)


def build(fonts_dir, out):
    wd, bd, info = word_parts(fonts_dir)
    box, parts = layouts(wd, bd, info)['horizontal']
    for wid, _, frame, block, bg in WAYS:
        text = WHITE if bg == DARK else INK
        open(f'{out}/{wid}-symbol.svg', 'w').write(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><path fill="{frame}" d="{LOOP}"/>'
            f'<path fill="{block}" d="{BLOCK}"/></svg>\n')
        write(f'{out}/{wid}-lockup.svg', box, paint(parts, frame, block, text, block))


def sheet(out):
    from PIL import Image, ImageDraw, ImageFont, ImageOps
    tmp = tempfile.mkdtemp()
    def r(svg, **kw):
        k, v = next(iter(kw.items()))
        png = os.path.join(tmp, f'{os.path.basename(svg)}-{k}{v}.png')
        subprocess.run(['resvg', f'-{k}', str(v), svg, png], check=True, capture_output=True)
        return Image.open(png).convert('RGBA')
    HV = '/System/Library/Fonts/Helvetica.ttc'
    ft, fs = ImageFont.truetype(HV, 22), ImageFont.truetype(HV, 15)
    PAD, ROWH = 24, 256 + 2 * 24 + 56
    W = 1500
    img = Image.new('RGB', (W, 80 + len(WAYS) * (ROWH + PAD)), '#E9E7EE')
    dr = ImageDraw.Draw(img)
    dr.text((PAD, 18), 'Kwitz two-tone symbol colourways (v5 symbol, master wordmark v6, L1 lockup). '
            'Symbol 256 / 64 / 32 / 16 px native, 16 px at 4x, greyscale at 64 px; lockup 112 px and 40 px tall.',
            fill='#222', font=fs)
    dr.text((PAD, 42), 'Contrast = WCAG 2 ratio. Non-text graphics need >= 3:1 against the adjacent colour (WCAG 1.4.11). '
            'The i-dot always takes the block colour.', fill='#555', font=fs)
    y = 80
    for wid, label, frame, block, bg in WAYS:
        sym, lock = f'{out}/{wid}-symbol.svg', f'{out}/{wid}-lockup.svg'
        dr.rectangle([PAD, y, W - PAD, y + ROWH], fill=bg)
        fg = '#FFFFFF' if bg == DARK else '#111111'
        sub = '#B9B0D6' if bg == DARK else '#555555'
        dr.text((PAD + 16, y + 12), label, fill=fg, font=ft)
        txt = INK if bg != DARK else WHITE
        meta = (f'frame {frame} ({cr(frame, bg):.2f}:1 vs bg)   block {block} ({cr(block, bg):.2f}:1 vs bg, '
                f'{cr(block, frame):.2f}:1 vs frame)   i-dot vs text {cr(block, txt):.2f}:1')
        dr.text((PAD + 16, y + 40), meta, fill=sub, font=fs)
        x = PAD + 16; top = y + 72
        for s in (256, 64, 32, 16):
            im = r(sym, w=s); img.paste(im, (x, top), im); x += s + 20
        im = r(sym, w=16).resize((64, 64), Image.NEAREST); img.paste(im, (x, top), im); x += 64 + 20
        g = r(sym, w=64); grey = ImageOps.grayscale(Image.alpha_composite(Image.new('RGBA', g.size, bg), g))
        img.paste(grey, (x, top)); x += 64 + 36
        for h in (112, 40):
            im = r(lock, h=h); img.paste(im, (x, top + (0 if h == 112 else 136)), im)
        dr.text((x, top + 196), 'L1 lockup, 112 px and 40 px tall', fill=sub, font=fs)
        y += ROWH + PAD
    img.save(f'{out}/compare.png')


if __name__ == '__main__':
    build(sys.argv[1], sys.argv[2])
    sheet(sys.argv[2])
    for wid, label, frame, block, bg in WAYS:
        print(f'{wid:5} frame {frame} {cr(frame, bg):.2f}  block {block} {cr(block, bg):.2f}  block/frame {cr(block, frame):.2f}')

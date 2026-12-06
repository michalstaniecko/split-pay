"""Small-size sheet for the name-dependent masters: native renders at 16-96 px trim-box height,
shown 3x (nearest neighbour), on white (colour files) and night #110A22 (reversed).

  python sizes.py ../master ../proof/tabwick-sizes.png

Needs Pillow and resvg. Label text is Helvetica (proof only).
"""
import sys, os, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFont

M, OUT = sys.argv[1], sys.argv[2]
TMP = tempfile.mkdtemp()
ROWS = [('lockup-horizontal-colour', (16, 20, 24, 28, 32, 40), '#FFFFFF'),
        ('lockup-horizontal-reversed', (16, 20, 24, 28, 32, 40), '#110A22'),
        ('wordmark-colour', (16, 20, 24, 32), '#FFFFFF'),
        ('lockup-badge-colour', (16, 20, 24, 32, 48), '#FFFFFF'),
        ('lockup-stacked-colour', (40, 48, 56, 64, 96), '#FFFFFF')]
Z, PAD, X0 = 3, 4, 16
font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 14)


def render(name, h, bg):
    png = os.path.join(TMP, f'{name}-{h}.png')
    subprocess.run(['resvg', '-h', str(h), '--background', bg, os.path.join(M, name + '.svg'), png],
                   check=True, capture_output=True)
    im = Image.open(png).convert('RGB')
    tile = Image.new('RGB', (im.width + 2 * PAD, im.height + 2 * PAD), bg)
    tile.paste(im, (PAD, PAD))
    return tile.resize((tile.width * Z, tile.height * Z), Image.NEAREST)


rows = []
for name, hs, bg in ROWS:
    rows.append((f'{name}.svg: trim-box height {" / ".join(map(str, hs))} px, native render shown {Z}x',
                 [render(name, h, bg) for h in hs]))
W = max(X0 + sum(t.width + 16 for t in ts) for _, ts in rows)
H = sum(28 + max(t.height for t in ts) + 28 for _, ts in rows)
img = Image.new('RGB', (W, H), '#F3F3F3'); d = ImageDraw.Draw(img); y = 10
for label, ts in rows:
    d.text((X0, y), label, fill='#333', font=font); y += 24
    x = X0
    for t in ts:
        img.paste(t, (x, y)); x += t.width + 16
    y += max(t.height for t in ts) + 32
img.save(OUT)

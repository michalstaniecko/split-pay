"""Clear-space diagram for guidelines.md: symbol, L1 and L3 with the trim box and the clear-space box.

  python clearspace.py ../master ../clear-space.png

Clear space G = the width of the symbol's top opening as drawn in that artwork
(72/176 = 0.409 x the symbol's height), on all four sides of the trim box (= the viewBox).
Needs Pillow and resvg.
"""
import sys, os, re, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFont

M, OUT = sys.argv[1], sys.argv[2]
TMP = tempfile.mkdtemp()
R = 72 / 176
ITEMS = [  # file, symbol height in viewBox units, render scale px/unit
    ('symbol-colour.svg', 176, 1.0),
    ('lockup-horizontal-colour.svg', 176 * 1.1, 0.9),
    ('lockup-stacked-colour.svg', 176 * 1.5, 0.55),
]
font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 14)
tiles = []
for f, sym_h, k in ITEMS:
    vb = [float(v) for v in re.search(r'viewBox="([^"]+)"', open(os.path.join(M, f)).read()).group(1).split()]
    w, h = round(vb[2] * k), round(vb[3] * k)
    png = os.path.join(TMP, f + '.png')
    subprocess.run(['resvg', '-w', str(w), os.path.join(M, f), png], check=True, capture_output=True)
    art = Image.open(png).convert('RGBA')
    g = round(R * sym_h * k)
    t = Image.new('RGB', (w + 2 * g + 2, h + 2 * g + 2), '#FFFFFF'); d = ImageDraw.Draw(t)
    d.rectangle([0, 0, t.width - 1, t.height - 1], fill='#EDE7FB')            # clear-space zone
    d.rectangle([g, g, g + w, g + h], fill='#FFFFFF', outline='#7C3AED')      # trim box (viewBox)
    t.paste(art, (g + 1, g + 1), art)
    d.line([g, g // 2, g + round(R * 176 * (sym_h / 176) * k), g // 2], fill='#7C3AED', width=1)
    d.text((4, 4), 'G', fill='#7C3AED', font=font)
    tiles.append((f, t, g))
W = sum(t.width for _, t, _ in tiles) + 40 * (len(tiles) + 1)
H = max(t.height for _, t, _ in tiles) + 90
img = Image.new('RGB', (W, H), '#F6F5F9'); d = ImageDraw.Draw(img)
d.text((40, 14), 'Clear space G = the width of the symbol\'s top opening (0.41 x symbol height), on every side '
       'of the trim box (outlined; = the file\'s viewBox). Shaded: keep free.', fill='#222', font=font)
x = 40
for f, t, g in tiles:
    img.paste(t, (x, 50)); d.text((x, 56 + t.height), f, fill='#555', font=font); x += t.width + 40
img.save(OUT)

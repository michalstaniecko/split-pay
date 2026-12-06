"""Straight-on mockups of the current masters: site header (light / dark), home-screen icon,
browser-tab favicon (light / dark), round avatar.

  python mockups.py ../master ../mockups/tabwick-mockups.png [<name> <domain>]

<name> and <domain> default to Tabwick / tabwick.app (the domain and handle are placeholders).
Uses lockup-horizontal-colour / -reversed (L1, from tabwick.py), app-icon.svg and favicon.svg (from kwitz.py;
the favicon is violet on light tabs and uses its prefers-color-scheme:dark branch on dark tabs). Needs Pillow and resvg. UI chrome text is Helvetica (mockup only).
"""
import sys, os, re, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFont

M, OUT = sys.argv[1], sys.argv[2]
NAME, DOMAIN = (sys.argv[3], sys.argv[4]) if len(sys.argv) > 4 else ('Tabwick', 'tabwick.app')
TMP = tempfile.mkdtemp()
VIOLET, LIME, INK = '#7C3AED', '#C6F432', '#1A1033'
HV = '/System/Library/Fonts/Helvetica.ttc'
f = lambda s, i=0: ImageFont.truetype(HV, s, index=i)


def svg(path, **kw):
    k, v = next(iter(kw.items()))
    png = os.path.join(TMP, f'{os.path.basename(path)}-{k}{v}.png')
    subprocess.run(['resvg', f'-{k}', str(v), path, png], check=True, capture_output=True)
    return Image.open(png).convert('RGBA')


def masked(im, radius):
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius, fill=255)
    im = im.copy(); im.putalpha(m); return im


def circle(im):
    m = Image.new('L', (im.width * 4, im.height * 4), 0)
    ImageDraw.Draw(m).ellipse([0, 0, m.width - 1, m.height - 1], fill=255)
    im = im.copy(); im.putalpha(m.resize(im.size, Image.LANCZOS)); return im


img = Image.new('RGB', (1400, 900), '#E8E6EE')
d = ImageDraw.Draw(img)
lab = lambda x, y, t: d.text((x, y), t, fill='#555', font=f(15))

# site header, light and dark
lab(40, 28, f'Site header ({DOMAIN}), light and dark')
# L1 at cap height 35 px (as in the approved v6 mockup): trim-box height in px for a 176-unit cap
_vb = re.search(r'viewBox="([^"]+)"', open(f'{M}/lockup-horizontal-colour.svg').read()).group(1).split()
LOCK_H = round(35 * float(_vb[3]) / 176)
for y0, bg, way, nav, pill, ptxt in ((56, '#FAF8FF', 'colour', INK, VIOLET, '#FFFFFF'),
                                     (270, '#110A22', 'reversed', '#FFFFFF', LIME, INK)):
    d.rectangle([40, y0, 880, y0 + 72], fill=bg)
    if bg == '#FAF8FF':
        d.line([40, y0 + 72, 880, y0 + 72], fill='#E4DEF5')
    lk = svg(f'{M}/lockup-horizontal-{way}.svg', h=LOCK_H)
    img.paste(lk, (56, y0 + 36 - LOCK_H // 2), lk)
    for x, t in ((560, 'Features'), (646, 'Privacy'), (726, 'Polski')):
        d.text((x, y0 + 28), t, fill=nav, font=f(15))
    d.rounded_rectangle([790, y0 + 20, 860, y0 + 52], 16, fill=pill)
    d.text((808, y0 + 28), 'Get it', fill=ptxt, font=f(15))
d.text((68, 168), 'Split expenses with friends,\nfrom one dinner to a two-week trip.', fill=INK, font=f(30, 1), spacing=8)

# home screen
lab(940, 28, 'Home-screen app icon (60 px, iOS mask)')
hs = Image.new('RGB', (420, 300)); hd = ImageDraw.Draw(hs)
for yy in range(300):
    t = yy / 299
    hd.line([0, yy, 420, yy], fill=tuple(int(a + (b - a) * t) for a, b in ((0x2B, 0x5A), (0x2E, 0x5E), (0x3A, 0x6E))))
m = Image.new('L', hs.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, 419, 299], 36, fill=255)
img.paste(hs, (940, 56), m)
apps = [('Notes', '#D9B44A'), ('Settings', '#C9CBD1'), ('Phone', '#34B356'), ('Music', '#E5645A'),
        ('Weather', '#53B5E0'), (NAME, None), ('Wallet', '#222226'), ('Podcasts', '#9C4FC9')]
icon = masked(svg(f'{M}/app-icon.svg', w=60), 14)
for i, (name, c) in enumerate(apps):
    x, y = 974 + (i % 4) * 98, 86 + (i // 4) * 100
    if c:
        d.rounded_rectangle([x, y, x + 59, y + 59], 14, fill=c)
    else:
        img.paste(icon, (x, y), icon)
    w = d.textlength(name, font=f(12)); d.text((x + 30 - w / 2, y + 70), name, fill='#FFFFFF', font=f(12))

# browser tabs
lab(40, 408, 'Browser tab favicon (16 px native), light and dark')
fav = open(f'{M}/favicon.svg').read()
open(f'{TMP}/fav-dark.svg', 'w').write(fav.replace('.f,.b{fill:#7C3AED}', '.f{fill:#F4F0FF}.b{fill:#C6F432}'))
fl, fdk = svg(f'{M}/favicon.svg', w=16), svg(f'{TMP}/fav-dark.svg', w=16)
for y0, bar, tab, txt, url, sub, fv, addr in ((436, '#DEE1E6', '#FFFFFF', '#222', '#FFFFFF', '#555', fl, DOMAIN),
                                              (536, '#202124', '#35363A', '#E8EAED', '#35363A', '#9AA0A6', fdk, f'{DOMAIN}/g/...')):
    d.rectangle([40, y0, 880, y0 + 44], fill=bar)
    d.rounded_rectangle([50, y0 + 6, 298, y0 + 50], 8, fill=tab)
    img.paste(fv, (62, y0 + 18), fv)
    d.text((88, y0 + 18), f'{NAME} · Split expenses with friends', fill=txt, font=f(13))
    d.text((322, y0 + 18), 'Inbox', fill='#777' if bar == '#DEE1E6' else '#9AA0A6', font=f(13))
    d.rectangle([40, y0 + 44, 880, y0 + 80], fill=url)
    d.text((60, y0 + 55), addr, fill=sub, font=f(13))
lab(40, 628, 'Favicon 16 px, shown 4x')
for i, (fv, bg) in enumerate(((fl, '#FFFFFF'), (fdk, '#35363A'))):
    tile = Image.new('RGBA', (16, 16), bg); tile = Image.alpha_composite(tile, fv)
    img.paste(tile.resize((64, 64), Image.NEAREST), (40 + i * 80, 652))

# avatar
lab(940, 408, 'Round avatar (96 px), social profile')
d.rounded_rectangle([940, 436, 1360, 596], 12, fill='#FFFFFF')
av = circle(svg(f'{M}/app-icon.svg', w=96)); img.paste(av, (964, 468), av)
d.text((1080, 490), NAME, fill='#111', font=f(20, 1))
d.text((1080, 520), f'@{NAME.lower()}app', fill='#888', font=f(14))
d.text((1080, 548), 'Fewest transfers until everyone is even.', fill='#222', font=f(14))
lab(964, 624, 'Small avatar (32 px)')
sa = circle(svg(f'{M}/app-icon.svg', w=32)); img.paste(sa, (964, 646), sa)
img.save(OUT)

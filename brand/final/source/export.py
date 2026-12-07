"""Tabwick export: every delivered file in final/export, from the master geometry.

  python export.py [<fonts-dir>] <final-dir> [--strings <strings.ts>] [--domain tabwick.app]
                   [--svgo "<svgo command>"] [--proof <proof_sheet.py>] [--ictool <ictool>]

<fonts-dir> defaults to $BRAND_FONTS_DIR, else ./fonts as filled by fetch_fonts.py.

<final-dir> is brand/final. The script rebuilds the masters into a temp folder exactly as
final/master is built (kwitz.build() for the symbol, app icon and favicon, then
tabwick.build() for the Tabwick wordmark and lockups), then writes final/export/:

  logo/      every variant x colourway as SVG (tabwick-<variant>-<colourway>.svg), plus PNG
             1x/2x/3x in logo/png/
  ios/       1024 icons (light / dark / tinted) and the Icon Composer document Tabwick.icon
  android/   adaptive layers (108 dp: foreground, background, monochrome) as SVG, PNG and
             vector drawables, legacy icon, Play icon 512, Play feature graphic 1024x500
  splash/    splash images for expo-splash-screen: the symbol, and the stacked lockup (splash.py)
  web/       favicon.ico / .svg / PNGs, apple-touch-icon, manifest icons, site.webmanifest
  website/   Open Graph images (EN, PL: lockup, the website's pitch as tagline, the domain,
             set in Saira like the wordmark) and the header lockups
  social/    square avatars

The domain on the OG images is a placeholder (default tabwick.app) until the real one is
registered. Needs uharfbuzz, skia-pathops, fontTools, Pillow and resvg (as kwitz.py), and optionally
SVGO 4 (`--svgo "npx svgo"`); SVGO runs on the vector deliverables, with cleanupIds off so
the <title> id that aria-labelledby points at survives. Everything is plain <path>/<rect>.
"""
import sys, os, re, math, json, shutil, subprocess, tempfile, argparse
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import pathops
import uharfbuzz as hb
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.basePen import BasePen
from PIL import Image
import kwitz as K
import tabwick
import splash
from kwitz import VIOLET, LIME, INK, WHITE, PALE, SYM, L4, ICON
from geo import rrect, d as svgd
from fonts_compare import FONTS_DIR, load, make_font, rect

NIGHT = '#110A22'      # Fresh dark background (dark icon, dark splash)
CANVAS = '#FAF8FF'     # Fresh light background (manifest background_color)
TINT_BLOCK = '#C8C8C8'  # tinted icon: grey block under a white frame (luminance only)
XMLNS = 'xmlns="http://www.w3.org/2000/svg"'
NAME = tabwick.TEXT   # 'Tabwick'
SLUG = NAME.lower()   # file-name prefix

# master name -> export name; master suffix -> colourway
VARIANTS = {'lockup-horizontal': 'horizontal', 'lockup-stacked': 'stacked', 'lockup-badge': 'badge',
            'wordmark': 'wordmark', 'symbol': 'symbol'}
WAYS = {'-colour': 'colour', '': 'black', '-white': 'white', '-reversed': 'reversed'}
# 1x heights in CSS px for the PNG fallbacks (all above the minimum sizes in guidelines.md)
PNG_1X = {'horizontal': 40, 'stacked': 128, 'badge': 48, 'wordmark': 32, 'symbol': 48,
          'favicon-16': 16, 'favicon-32': 32}


# every exported icon source and the background its proof sheet tests it on
PROOFS = [
    ('web/src/favicon-16.svg', '#FFFFFF'), ('web/src/favicon-16-dark.svg', '#35363A'),
    ('web/src/favicon-32.svg', '#FFFFFF'), ('web/src/favicon-32-dark.svg', '#35363A'),
    ('web/src/favicon-48.svg', '#FFFFFF'), ('web/src/app-icon.svg', VIOLET),
    ('web/src/icon-any.svg', VIOLET), ('web/src/icon-monochrome.svg', '#808080'),
    ('ios/icon-light.svg', VIOLET), ('ios/icon-dark.svg', NIGHT), ('ios/icon-tinted.svg', '#000000'),
    ('android/src/adaptive-foreground.svg', VIOLET), ('android/src/adaptive-monochrome.svg', '#3C3C3C'),
    ('android/src/legacy.svg', VIOLET), ('splash/splash-icon.svg', VIOLET),
]


# ---- small helpers -------------------------------------------------------------------------
def mkdir(*p):
    path = os.path.join(*p); os.makedirs(path, exist_ok=True); return path


def put(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w').write(text)


def doc(name, vb, body, root=''):
    tid = f'tabwick-{name}-title'
    return (f'<svg {XMLNS} viewBox="{vb}" role="img" aria-labelledby="{tid}"{root}>'
            f'<title id="{tid}">{NAME}</title>{body}</svg>\n')


def render(svg, png, w=None, h=None, opaque=False, mode=None):
    """resvg at an exact pixel size; opaque: flatten to RGB (no alpha channel)."""
    args = ['resvg']
    if w: args += ['-w', str(w)]
    if h: args += ['-h', str(h)]
    os.makedirs(os.path.dirname(png), exist_ok=True)
    subprocess.run(args + [svg, png], check=True, stderr=subprocess.DEVNULL)
    im = Image.open(png)
    if opaque:
        assert im.getchannel('A').getextrema() == (255, 255), f'{png} has transparency'
        im.convert('RGB').save(png, optimize=True)
    elif mode:
        im.convert(mode).save(png, optimize=True)


def inner(svg_text):
    """(viewBox numbers, body without <title>) of a generated SVG."""
    vb = [float(v) for v in re.search(r'viewBox="([^"]+)"', svg_text).group(1).split()]
    body = re.sub(r'<title[^>]*>.*?</title>', '', svg_text.split('>', 1)[1].rsplit('</svg>', 1)[0])
    return vb, body


def place(svg_text, x, y, w=None, h=None):
    """Nest an SVG at x, y scaled to width w or height h (keeps its aspect)."""
    vb, body = inner(svg_text)
    root = re.search(r'<svg[^>]*>', svg_text).group(0)
    color = re.search(r' color="[^"]+"', root)
    if w is None: w = h * vb[2] / vb[3]
    if h is None: h = w * vb[3] / vb[2]
    return (f'<svg x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" '
            f'viewBox="{" ".join(f"{v:g}" for v in vb)}"{color.group(0) if color else ""}>{body}</svg>'), w, h


def union_rects(cells):
    """Integer pixel cells -> one clean outline (crisp favicon drawings)."""
    p = pathops.Path()
    for x, y in cells:
        p.addPath(rect(x, y, x + 1, y + 1))
    return pathops.simplify(p)


# ---- pixel favicons (review P1-1) ----------------------------------------------------------
def frame_cells(n):
    """Hand-tuned pixel frame. 16: outer 1..15, walls and bars 3, gap 6 (x 5..11), 1-pixel
    stub returns, corners cut by 1 pixel. 32: outer 2..30, walls and bars 5, gap 12
    (x 10..22), 3-pixel stub returns, corners cut by a 3-pixel stair (radius ~2.5 px)."""
    a, b, wall, gap, cut = {16: (1, 15, 3, 6, [(0, 0)]), 32: (2, 30, 5, 12, [(0, 0), (1, 0), (0, 1)])}[n]
    g0, g1 = n // 2 - gap // 2, n // 2 + gap // 2
    cells = set()
    for y in range(a, b):
        for x in range(a, b):
            inside = a + wall <= x < b - wall and a + wall <= y < b - wall
            in_gap = g0 <= x < g1 and y < a + wall
            if not inside and not in_gap:
                cells.add((x, y))
    for dx, dy in cut:   # round the four outer corners
        for cx, sx in ((a, 1), (b - 1, -1)):
            for cy, sy in ((a, 1), (b - 1, -1)):
                cells.discard((cx + sx * dx, cy + sy * dy))
    return cells


def favicon_parts(n, scale=1.0):
    """(frame path d, block element factory) for the 16 or 32 px drawing."""
    frame = K.scaled(union_rects(frame_cells(n)), scale) if scale != 1 else union_rects(frame_cells(n))
    if n == 16:   # axis-aligned 4 px block: a -15 deg tilt cannot be drawn in 4 px
        block = union_rects({(x, y) for x in range(6, 10) for y in range(5, 9)})
    else:         # 9.5 px block, -15 deg, r 1.2, centred under the opening; left antialiased
        block = K.rounded_square(16, 13.5, 9.5, 1.2, SYM['tilt'])
    if scale != 1:
        block = K.scaled(block, scale)
    return svgd(frame), svgd(block)


def favicon_svg(n, frame_fill, block_fill, root=''):
    f, b = favicon_parts(n)
    return doc(f'favicon-{n}', f'0 0 {n} {n}',
               f'<path fill="{frame_fill}" shape-rendering="crispEdges" d="{f}"/>'
               f'<path fill="{block_fill}"{" shape-rendering=\"crispEdges\"" if n == 16 else ""} d="{b}"/>', root)


def favicon_tiered():
    """favicon.svg: three drawings in one 32-unit file, picked by the rendered size with
    media queries inside the SVG (16 px drawing below 24 px, 32 px drawing up to 39 px,
    the master symbol from 40 px), light violet / dark pale frame + lime block."""
    f16, b16 = favicon_parts(16, 2)
    f32, b32 = favicon_parts(32)
    lp, bk = K.symbol(0, 0)   # master symbol, frame scaled onto the 2..30 box like the pixel tiers
    k = 28 / SYM['box']
    fm, bm = svgd(K.scaled(lp, k, None, 2, 2)), svgd(K.scaled(bk, k, None, 2, 2))
    style = ('<style>.m,.s{display:none}.f{fill:%s}.b{fill:%s}'
             '@media (max-width:23.9px){.l{display:none}.s{display:inline}}'
             '@media (min-width:40px){.l{display:none}.m{display:inline}}'
             '@media (prefers-color-scheme:dark){.f{fill:%s}.b{fill:%s}}</style>') % (VIOLET, VIOLET, PALE, LIME)
    body = (style +
            f'<g class="s" shape-rendering="crispEdges"><path class="f" d="{f16}"/><path class="b" d="{b16}"/></g>'
            f'<g class="l"><path class="f" shape-rendering="crispEdges" d="{f32}"/><path class="b" d="{b32}"/></g>'
            f'<g class="m"><path class="f" d="{fm}"/><path class="b" d="{bm}"/></g>')
    return doc('favicon', '0 0 32 32', body)


# ---- icon glyphs ---------------------------------------------------------------------------
def glyph(T, size, lift_frac=ICON['lift'] / 240 / ICON['glyph']):
    """App-icon glyph (loop, block) with its frame `size` wide, centred on a T canvas and
    lifted by the same fraction of the glyph as in the app icon (optical centre)."""
    k = size / SYM['box']
    x = (T - size) / 2
    return K.symbol(x, x - lift_frac * size, k)


def max_radius(paths, c):
    pts = [q for p in paths for q in K.outline_points(p, 0.25)]
    return max(math.dist(q, c) for q in pts)


def icon_svg(name, T, bg, frame_fill, block_fill, size_frac=ICON['glyph'], tile_rx=None, bg_shape=True):
    lp, bk = glyph(T, size_frac * T)
    if not bg_shape:
        bgx = ''
    elif tile_rx:
        bgx = f'<rect width="{T}" height="{T}" rx="{tile_rx:g}" fill="{bg}"/>'
    else:
        bgx = f'<rect width="{T}" height="{T}" fill="{bg}"/>'
    return doc(name, f'0 0 {T} {T}', bgx + f'<path fill="{frame_fill}" d="{svgd(lp)}"/>'
                                         f'<path fill="{block_fill}" d="{svgd(bk)}"/>')


# ---- type for the OG image -----------------------------------------------------------------
class Explicit(BasePen):
    """Relays to another pen with every quadratic as an exact cubic. pathops would merge
    quadratics back into TrueType splines with implied on-curve points (None for an
    all-off-curve contour, as in Saira's o), which geo.moved and geo.d cannot take."""
    def __init__(self, out):
        super().__init__(None); self.out = out
    def _moveTo(self, p): self.out.moveTo(p)
    def _lineTo(self, p): self.out.lineTo(p)
    def _curveToOne(self, a, b, c): self.out.curveTo(a, b, c)
    def _qCurveToOne(self, a, b):
        p = self._getCurrentPoint()
        self.out.curveTo((p[0] + 2 / 3 * (a[0] - p[0]), p[1] + 2 / 3 * (a[1] - p[1])),
                         (b[0] + 2 / 3 * (a[0] - b[0]), b[1] + 2 / 3 * (a[1] - b[1])), b)
    def _closePath(self): self.out.closePath()
    def _endPath(self): self.out.endPath()


def tagline_paths(fonts_dir, text, size, max_w, wght=500):
    """Text set in Saira (the wordmark's typeface, wdth 100), outlined, greedy-wrapped;
    [(path, width)] per line."""
    _, face, tt = load('saira', fonts_dir)
    f = make_font(face, {'wdth': 100}, wght)
    s = size / face.upem

    def shape(t):
        buf = hb.Buffer(); buf.add_str(t); buf.guess_segment_properties()
        hb.shape(f, buf, {'kern': True})
        return buf

    def width(t):
        return sum(p.x_advance for p in shape(t).glyph_positions) * s

    words, lines = text.split(), ['']
    for w in words:
        cand = (lines[-1] + ' ' + w).strip()
        if width(cand) <= max_w or not lines[-1]:
            lines[-1] = cand
        else:
            lines.append(w)
    out = []
    for t in lines:
        buf, x, p = shape(t), 0, pathops.Path()
        for inf, pos in zip(buf.glyph_infos, buf.glyph_positions):
            f.draw_glyph_with_pen(inf.codepoint, TransformPen(Explicit(p.getPen()), (s, 0, 0, -s, x + pos.x_offset * s, 0)))
            x += pos.x_advance * s
        out.append((pathops.simplify(p), x))
    return out


def tagline(website_strings):
    """{'en': pitch, 'pl': pitch} from the website's strings.ts (EN block first, then PL)."""
    pitches = re.findall(r"pitch:\s*'([^']+)'", open(website_strings).read())
    return dict(zip(('en', 'pl'), pitches))


# ---- main ----------------------------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('dirs', nargs='+', metavar='[fonts] final', help='[<fonts-dir>] <final-dir>')
    ap.add_argument('--svgo', default=None, help='SVGO 4 command, e.g. "npx svgo"')
    ap.add_argument('--strings', default=None, help='apps/website/src/i18n/strings.ts (taglines)')
    ap.add_argument('--proof', default=None, help="the logo-design skill's proof_sheet.py")
    ap.add_argument('--domain', default='tabwick.app', help='domain on the OG images (placeholder)')
    ap.add_argument('--ictool', default=None, help="Icon Composer's ictool (renders Tabwick.icon previews)")
    a = ap.parse_args()
    if len(a.dirs) > 2:
        ap.error('expected [<fonts-dir>] <final-dir>')
    a.fonts, a.final = a.dirs if len(a.dirs) == 2 else (FONTS_DIR, a.dirs[0])
    final = os.path.abspath(a.final)
    X = os.path.join(final, 'export')
    if os.path.isdir(X):   # regenerate everything; INTEGRATION.md is hand-written, keep it
        for e in os.listdir(X):
            if e != 'INTEGRATION.md':
                q = os.path.join(X, e); shutil.rmtree(q) if os.path.isdir(q) else os.remove(q)
    tmp = tempfile.mkdtemp()
    K.build(a.fonts, tmp)          # symbol, app icon, favicon (and the archived Kwitz word files)
    tabwick.build(a.fonts, tmp)    # overwrites the wordmark and lockups with Tabwick's
    m = {f[:-4]: open(os.path.join(tmp, f)).read() for f in os.listdir(tmp)}
    svgs = []   # vector deliverables for SVGO

    # -- logo: every variant x colourway -----------------------------------------------------
    L = mkdir(X, 'logo')
    for mname, ename in VARIANTS.items():
        for suf, way in WAYS.items():
            key = mname + suf
            p = os.path.join(L, f'{SLUG}-{ename}-{way}.svg'); put(p, m[key]); svgs.append(p)
    # favicon / app-icon glyph: the pixel drawings, in every colourway
    for n in (16, 32):
        for way, (fr, bl, root) in {'colour': (VIOLET, VIOLET, ''), 'black': ('currentColor', 'currentColor', ''),
                                   'white': ('currentColor', 'currentColor', ' color="#FFFFFF"'),
                                   'reversed': (PALE, LIME, '')}.items():
            put(os.path.join(L, f'{SLUG}-favicon-{n}-{way}.svg'), favicon_svg(n, fr, bl, root))

    # -- web (Expo web export and the website share this set) ---------------------------------
    W = mkdir(X, 'web')
    src = mkdir(X, 'web', 'src')
    put(os.path.join(W, 'favicon.svg'), favicon_tiered())
    for n in (16, 32):
        put(os.path.join(src, f'favicon-{n}.svg'), favicon_svg(n, VIOLET, VIOLET))
        put(os.path.join(src, f'favicon-{n}-dark.svg'), favicon_svg(n, PALE, LIME))
        render(os.path.join(src, f'favicon-{n}.svg'), os.path.join(W, f'favicon-{n}.png'), n, n)
    lpm, bkm = K.symbol(0, 0)    # 48 px and up: the master symbol on the same 6.25 % margin
    k48 = 28 / SYM['box']
    put(os.path.join(src, 'favicon-48.svg'), doc('favicon-48', '0 0 32 32',
        f'<path fill="{VIOLET}" d="{svgd(K.scaled(lpm, k48, None, 2, 2))}"/>'
        f'<path fill="{VIOLET}" d="{svgd(K.scaled(bkm, k48, None, 2, 2))}"/>'))
    render(os.path.join(src, 'favicon-48.svg'), os.path.join(W, 'favicon-48.png'), 48, 48)
    ims = [Image.open(os.path.join(W, f'favicon-{n}.png')).convert('RGBA') for n in (16, 32, 48)]
    ims[2].save(os.path.join(W, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)], append_images=ims[:2])
    # apple-touch-icon: opaque, own padding (the app icon: glyph 54 % on full-bleed violet)
    put(os.path.join(src, 'app-icon.svg'), icon_svg('app-icon', 1024, VIOLET, WHITE, LIME))
    render(os.path.join(src, 'app-icon.svg'), os.path.join(W, 'apple-touch-icon.png'), 180, 180, opaque=True)
    # manifest "any": rounded tile on transparent; "maskable": full bleed, glyph inside the 40 % circle
    put(os.path.join(src, 'icon-any.svg'), icon_svg('icon-any', 1024, VIOLET, WHITE, LIME, tile_rx=0.225 * 1024))
    for n in (192, 512):
        render(os.path.join(src, 'icon-any.svg'), os.path.join(W, f'icon-{n}.png'), n, n)
    render(os.path.join(src, 'app-icon.svg'), os.path.join(W, 'icon-maskable-512.png'), 512, 512, opaque=True)
    put(os.path.join(src, 'icon-monochrome.svg'), icon_svg('icon-monochrome', 1024, None, '#000000', '#000000', bg_shape=False))
    render(os.path.join(src, 'icon-monochrome.svg'), os.path.join(W, 'icon-monochrome-512.png'), 512, 512)
    lpw, bkw = glyph(1024, ICON['glyph'] * 1024)
    rmask = max_radius([lpw, bkw], (512, 512)) / 1024
    assert rmask < 0.40, f'maskable: glyph reaches {rmask:.3f} of the canvas'
    manifest = {
        'name': NAME, 'short_name': NAME, 'start_url': '/', 'display': 'standalone',
        'theme_color': VIOLET, 'background_color': CANVAS,
        'icons': [
            {'src': '/favicon.svg', 'sizes': 'any', 'type': 'image/svg+xml', 'purpose': 'any'},
            {'src': '/icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
            {'src': '/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
            {'src': '/icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
            {'src': '/icon-monochrome-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'monochrome'},
        ]}
    put(os.path.join(W, 'site.webmanifest'), json.dumps(manifest, indent=2) + '\n')

    # -- iOS -----------------------------------------------------------------------------------
    I = mkdir(X, 'ios')
    ios = {'light': (VIOLET, WHITE, LIME), 'dark': (NIGHT, PALE, LIME), 'tinted': ('#000000', WHITE, TINT_BLOCK)}
    for name, (bg, fr, bl) in ios.items():
        p = os.path.join(I, f'icon-{name}.svg'); put(p, icon_svg(f'icon-{name}', 1024, bg, fr, bl))
        render(p, os.path.join(I, f'icon-{name}-1024.png'), 1024, 1024, opaque=True)
    # Icon Composer document: full-bleed fill + one group with two layers (frame, block), each
    # layer an SVG on the 1024 canvas; dark appearance: night fill, pale frame.
    IC = mkdir(I, f'{NAME}.icon', 'Assets')
    lpi, bki = glyph(1024, ICON['glyph'] * 1024)
    put(os.path.join(IC, 'frame.svg'), f'<svg {XMLNS} viewBox="0 0 1024 1024"><path fill="{WHITE}" d="{svgd(lpi)}"/></svg>\n')
    put(os.path.join(IC, 'block.svg'), f'<svg {XMLNS} viewBox="0 0 1024 1024"><path fill="{LIME}" d="{svgd(bki)}"/></svg>\n')

    def srgb(h):
        return 'srgb:' + ','.join(f'{int(h[i:i + 2], 16) / 255:.5f}' for i in (1, 3, 5)) + ',1.00000'
    icon_json = {
        'fill-specializations': [{'value': {'solid': srgb(VIOLET)}},
                                 {'appearance': 'dark', 'value': {'solid': srgb(NIGHT)}}],
        'groups': [{
            'layers': [
                {'image-name': 'block.svg', 'name': 'block', 'glass': True},
                {'image-name': 'frame.svg', 'name': 'frame', 'glass': True,
                 'fill-specializations': [{'appearance': 'dark', 'value': {'solid': srgb(PALE)}}]},
            ],
            'shadow': {'kind': 'neutral', 'opacity': 0.5},   # translucency left to the system
        }],
        'supported-platforms': {'circles': ['watchOS'], 'squares': 'shared'},
    }
    put(os.path.join(I, f'{NAME}.icon', 'icon.json'), json.dumps(icon_json, indent=2) + '\n')

    # -- Android -------------------------------------------------------------------------------
    A = mkdir(X, 'android')
    AS = mkdir(A, 'src')
    size = 48 / 108                      # glyph frame 48 dp on the 108 dp canvas
    lpa, bka = glyph(108, size * 108)
    ra = max_radius([lpa, bka], (54, 54))
    assert ra <= 33, f'adaptive foreground reaches {ra:.2f} dp (safe zone 33)'
    fg = f'<path fill="{WHITE}" d="{svgd(lpa)}"/><path fill="{LIME}" d="{svgd(bka)}"/>'
    mono = f'<path fill="#FFFFFF" d="{svgd(lpa)}"/><path fill="#FFFFFF" d="{svgd(bka)}"/>'
    put(os.path.join(AS, 'adaptive-foreground.svg'), doc('adaptive-foreground', '0 0 108 108', fg))
    put(os.path.join(AS, 'adaptive-background.svg'), doc('adaptive-background', '0 0 108 108',
                                                         f'<rect width="108" height="108" fill="{VIOLET}"/>'))
    put(os.path.join(AS, 'adaptive-monochrome.svg'), doc('adaptive-monochrome', '0 0 108 108', mono))
    for nm in ('foreground', 'background', 'monochrome'):
        render(os.path.join(AS, f'adaptive-{nm}.svg'), os.path.join(A, f'adaptive-{nm}.png'), 1024, 1024)
    # vector drawables (native res/, if the project is ever prebuilt and committed)
    vd = ('<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" '
          'android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">{}</vector>\n')
    pth = '<path android:fillColor="{}" android:pathData="{}"/>'
    put(os.path.join(A, 'res', 'drawable', 'ic_launcher_foreground.xml'),
        vd.format(pth.format(WHITE, svgd(lpa)) + pth.format(LIME, svgd(bka))))
    put(os.path.join(A, 'res', 'drawable', 'ic_launcher_monochrome.xml'),
        vd.format(pth.format('#FFFFFFFF', svgd(lpa)) + pth.format('#FFFFFFFF', svgd(bka))))
    put(os.path.join(A, 'res', 'values', 'ic_launcher_background.xml'),
        f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{VIOLET}</color>\n</resources>\n')
    ai = ('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
          '    <background android:drawable="@color/ic_launcher_background"/>\n'
          '    <foreground android:drawable="@drawable/ic_launcher_foreground"/>\n'
          '    <monochrome android:drawable="@drawable/ic_launcher_monochrome"/>\n</adaptive-icon>\n')
    for nm in ('ic_launcher.xml', 'ic_launcher_round.xml'):
        put(os.path.join(A, 'res', 'mipmap-anydpi-v26', nm), ai)
    # legacy launcher icon (pre-Android 8): rounded tile, transparent corners
    put(os.path.join(AS, 'legacy.svg'), icon_svg('legacy', 1024, VIOLET, WHITE, LIME, tile_rx=0.225 * 1024))
    render(os.path.join(AS, 'legacy.svg'), os.path.join(A, 'legacy-icon-1024.png'), 1024, 1024)
    # Play listing icon: full square, opaque, 32-bit PNG; Play applies the mask and shadow
    render(os.path.join(src, 'app-icon.svg'), os.path.join(A, 'play-store-512.png'), 512, 512, mode='RGBA')
    assert Image.open(os.path.join(A, 'play-store-512.png')).getchannel('A').getextrema() == (255, 255)
    # Play feature graphic 1024x500: reversed horizontal lockup on violet, no text
    nest, w, h = place(m['lockup-horizontal-reversed'], 0, 0, h=150)
    nest, w, h = place(m['lockup-horizontal-reversed'], (1024 - w) / 2, (500 - 150) / 2, h=150)
    put(os.path.join(AS, 'feature-graphic.svg'), doc('feature-graphic', '0 0 1024 500',
        f'<rect width="1024" height="500" fill="{VIOLET}"/>' + nest))
    render(os.path.join(AS, 'feature-graphic.svg'), os.path.join(A, 'play-feature-graphic-1024x500.png'), 1024, 500, opaque=True)

    # -- splash ------------------------------------------------------------------------------
    S = mkdir(X, 'splash')
    p = os.path.join(S, 'splash-icon.svg'); put(p, m['symbol-reversed']); svgs.append(p)
    render(p, os.path.join(S, 'splash-icon.png'), 1024, 1024)
    svgs.append(splash.write(m['lockup-stacked-reversed'], S))   # symbol over the name (app splash)

    # -- website: Open Graph (EN / PL) and header lockups ------------------------------------
    WS = mkdir(X, 'website')
    tags = tagline(a.strings) if a.strings else {}
    for lang, text in tags.items():
        lock, w, h = place(m['lockup-horizontal-reversed'], 0, 0, h=132)
        lock, w, h = place(m['lockup-horizontal-reversed'], (1200 - w) / 2, 170, h=132)
        lines = tagline_paths(a.fonts, text, 48, 960)
        body = f'<rect width="1200" height="630" fill="{VIOLET}"/>' + lock
        y = 405
        for pth_, lw in lines:
            body += f'<path fill="{WHITE}" d="{svgd(K.moved(pth_, (1200 - lw) / 2, y))}"/>'
            y += 62
        (dom, dw), = tagline_paths(a.fonts, a.domain, 30, 1200, wght=560)
        body += f'<path fill="{LIME}" d="{svgd(K.moved(dom, (1200 - dw) / 2, 572))}"/>'
        put(os.path.join(WS, 'src', f'og-{lang}.svg'), doc(f'og-{lang}', '0 0 1200 630', body))
        render(os.path.join(WS, 'src', f'og-{lang}.svg'), os.path.join(WS, f'og-{lang}.png'), 1200, 630, opaque=True)

    # -- social avatars -------------------------------------------------------------------------
    SO = mkdir(X, 'social')
    p = os.path.join(SO, 'avatar.svg'); shutil.copy(os.path.join(src, 'app-icon.svg'), p)
    for n in (400, 1024):
        render(p, os.path.join(SO, f'avatar-{n}.png'), n, n, opaque=True)

    # -- SVGO, then PNG fallbacks of the logo set ------------------------------------------------
    svgs += [os.path.join(L, f) for f in os.listdir(L) if f.endswith('.svg') and os.path.join(L, f) not in svgs]
    if a.svgo:
        cfg = os.path.join(tmp, 'svgo.config.mjs')
        put(cfg, "export default { multipass: true, plugins: [{ name: 'preset-default', params: "
                 "{ overrides: { cleanupIds: false, convertShapeToPath: false, "
                 "removeUnknownsAndDefaults: { keepRoleAttr: true } } } }] };\n")
        subprocess.run(a.svgo.split() + ['--config', cfg, '--quiet'] + sorted(set(svgs)), check=True)
    for way in ('colour', 'reversed'):   # header lockups, after SVGO
        shutil.copy(os.path.join(L, f'{SLUG}-horizontal-{way}.svg'), os.path.join(WS, f'logo-{way}.svg'))
    P = mkdir(L, 'png')
    for f in sorted(os.listdir(L)):
        if not f.endswith('.svg'):
            continue
        base = f[:-4]; var = re.match(rf'{SLUG}-(favicon-\d+|[a-z]+)-', base).group(1)
        for s in (1, 2, 3):
            render(os.path.join(L, f), os.path.join(P, f'{base}{"" if s == 1 else f"@{s}x"}.png'), h=PNG_1X[var] * s)
    # no embedded rasters in any delivered vector
    for root, _, files in os.walk(X):
        for f in files:
            if f.endswith(('.svg', '.xml')):
                t = open(os.path.join(root, f)).read()
                assert '<image' not in t and 'base64' not in t and 'filter' not in t, f
    shutil.rmtree(tmp)

    # -- proof sheets of every exported icon, and Icon Composer previews -----------------------
    PR = os.path.join(final, 'proof', 'export')
    if a.proof or a.ictool:
        if os.path.isdir(PR):
            shutil.rmtree(PR)
        os.makedirs(PR)
    if a.proof:
        for svg, bg in PROOFS:
            out = os.path.join(PR, os.path.basename(svg)[:-4] + '-proof.png')
            subprocess.run([sys.executable, '-I', a.proof, os.path.join(X, svg), '--bg', bg, '--out', out],
                           check=True, stdout=subprocess.DEVNULL)
        for f in os.listdir(PR):   # keep the sheets; the sheets already show the native renders
            if re.search(r'-(16|32|64|256)\.png$', f):
                os.remove(os.path.join(PR, f))
    if a.ictool:
        ims = []
        for r in ('Default', 'Dark', 'ClearLight', 'ClearDark', 'TintedLight', 'TintedDark'):
            o = os.path.join(tempfile.gettempdir(), f'{SLUG}-icon-{r}.png')
            subprocess.run([a.ictool, os.path.join(I, f'{NAME}.icon'), '--export-image', '--output-file', o,
                            '--platform', 'iOS', '--rendition', r, '--width', '256', '--height', '256',
                            '--scale', '1', '--tint-color', '0.6', '--tint-strength', '0.75'],
                           check=True, stdout=subprocess.DEVNULL)
            ims.append(Image.open(o).convert('RGBA'))
        sheet = Image.new('RGBA', (20 + 276 * len(ims), 296), '#808080')
        for i, im in enumerate(ims):
            sheet.alpha_composite(im, (20 + 276 * i, 20))
        sheet.save(os.path.join(PR, 'ios-icon-composer-renditions.png'))
    print(f'adaptive foreground max radius {ra:.2f} dp (<= 33); maskable {rmask:.3f} (< 0.40)')


if __name__ == '__main__':
    main()

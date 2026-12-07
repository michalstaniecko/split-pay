"""Splash lockup for expo-splash-screen: the reversed stacked lockup (symbol over the word
Tabwick) centred on a square transparent canvas.

  python splash.py <lockup-stacked-reversed.svg> <out-dir>

export.py calls write() with the freshly built master and then runs SVGO over the result;
run this file on its own to rebuild only the splash from the committed master (stdlib and
resvg only, no SVGO: the SVG comes out unoptimised):

  python source/splash.py master/lockup-stacked-reversed.svg export/splash

The plugin scales the image into an `imageWidth` square on both platforms. On Android 12+
the splash icon is masked to a circle of 192 dp in a 288 dp canvas, so the lockup's trim box
must fit inside the canvas's inscribed circle (with `imageWidth` <= 192 the whole circle
survives the mask). The lockup's diagonal is therefore DIAMETER of the canvas side.
"""
import math, os, re, subprocess, sys

SIZE = 1024        # canvas side in px
DIAMETER = 0.96    # lockup trim-box diagonal as a fraction of the side (inscribed circle)


def splash_svg(lockup):
    """Square SVG with the lockup centred, its trim box inside the inscribed circle."""
    vb = [float(v) for v in re.search(r'viewBox="([^"]+)"', lockup).group(1).split()]
    body = re.sub(r'<title[^>]*>.*?</title>', '', lockup.split('>', 1)[1].rsplit('</svg>', 1)[0])
    name = re.search(r'<title[^>]*>(.*?)</title>', lockup).group(1)   # the lockup's own title
    s = DIAMETER * SIZE / math.hypot(vb[2], vb[3])
    w, h = vb[2] * s, vb[3] * s
    x, y = (SIZE - w) / 2, (SIZE - h) / 2
    tid = 'tabwick-splash-lockup-title'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}" role="img" '
            f'aria-labelledby="{tid}"><title id="{tid}">{name}</title>'
            f'<svg x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" '
            f'viewBox="{" ".join(f"{v:g}" for v in vb)}">{body}</svg></svg>\n')


def write(lockup, out_dir):
    """splash-lockup.svg and its SIZE px PNG (resvg) in out_dir; returns the SVG path."""
    os.makedirs(out_dir, exist_ok=True)
    svg = os.path.join(out_dir, 'splash-lockup.svg')
    with open(svg, 'w') as f:
        f.write(splash_svg(lockup))
    subprocess.run(['resvg', '-w', str(SIZE), '-h', str(SIZE), svg, os.path.join(out_dir, 'splash-lockup.png')],
                   check=True, stderr=subprocess.DEVNULL)
    return svg


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    write(open(sys.argv[1]).read(), sys.argv[2])

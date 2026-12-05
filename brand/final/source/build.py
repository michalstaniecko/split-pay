"""Historical: built the numbered v1-v4 masters (now in final/archive/master). Current masters: kwitz.py."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import *
from sym import symbol
from word import wordmark

VIOLET, LIME, INK, WHITE = '#7C3AED', '#C6F432', '#1A1033', '#FFFFFF'

def write(path, vb, layers):
    body = ''.join(f'<path fill="{f}" d="{d(p)}"/>' for p, f in layers)
    open(path, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>\n')

def build(out, tag, sym_kw, word_kw, gap):
    os.makedirs(out, exist_ok=True)
    loop, block = symbol(**sym_kw)
    word, right = wordmark(**word_kw)
    wb = bounds(word)
    # symbol: 240 box, glyph 32..208
    write(f'{out}/symbol{tag}.svg', '0 0 240 240', [(loop, '#000'), (block, '#000')])
    write(f'{out}/symbol-colour{tag}.svg', '0 0 240 240', [(loop, VIOLET), (block, VIOLET)])
    # wordmark: tight box with 16-unit margin, same vertical box as symbol
    ww = int(round(wb[2])) + 32
    write(f'{out}/wordmark{tag}.svg', f'-16 0 {ww} 240', [(word, '#000')])
    write(f'{out}/wordmark-colour{tag}.svg', f'-16 0 {ww} 240', [(word, INK)])
    # horizontal lockup: symbol glyph (32..208) then gap then wordmark
    dx = 208 + gap
    w2 = shifted(word, dx)
    W = dx + int(round(wb[2])) + 32
    write(f'{out}/lockup-horizontal{tag}.svg', f'16 0 {W - 16} 240', [(loop, '#000'), (block, '#000'), (w2, '#000')])
    write(f'{out}/lockup-horizontal-colour{tag}.svg', f'16 0 {W - 16} 240', [(loop, VIOLET), (block, VIOLET), (w2, INK)])
    return dict(word_bounds=wb, lockup_width=W)

if __name__ == '__main__':
    out, tag = sys.argv[1], sys.argv[2]
    cfg = json.loads(sys.argv[3])
    print(build(out, tag, cfg['sym'], cfg['word'], cfg['gap']))

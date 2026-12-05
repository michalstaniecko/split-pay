"""Download the brand fonts from github.com/google/fonts at the pinned commit.

  python fetch_fonts.py [<fonts-dir>]

Writes <fonts-dir>/bricolagegrotesque/BricolageGrotesque[opsz,wdth,wght].ttf and OFL.txt
(default <fonts-dir>: ./fonts next to this script, gitignored) and checks their SHA-256.
Font files are never committed (provenance.md, legal/screen.md). Only Bricolage Grotesque is
needed for the v7 set; the round-3 font comparison used other families from the same commit.
"""
import sys, os, hashlib, urllib.request, urllib.parse

COMMIT = '4662aa00aa3cbe69de11428b65ead922c2ab9683'
FILES = {   # path in google/fonts -> SHA-256
    'ofl/bricolagegrotesque/BricolageGrotesque[opsz,wdth,wght].ttf':
        '413e7357809ddd12fd80a96a8a396de0e401638d4acd3cb3e37532f0472ac682',
    'ofl/bricolagegrotesque/OFL.txt':
        '4b5a7d8f37f5602621c8a8d7358a6a2e71317e6c231c661e15aef0275d3e07ba',
}
DEFAULT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts')


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else DEFAULT
    for path, sha in FILES.items():
        dest = os.path.join(out, *path.split('/')[1:])
        if os.path.exists(dest) and hashlib.sha256(open(dest, 'rb').read()).hexdigest() == sha:
            print('ok', dest); continue
        url = f'https://raw.githubusercontent.com/google/fonts/{COMMIT}/{urllib.parse.quote(path)}'
        data = urllib.request.urlopen(url).read()
        got = hashlib.sha256(data).hexdigest()
        if got != sha:
            sys.exit(f'SHA-256 mismatch for {path}: {got}')
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        open(dest, 'wb').write(data)
        print('fetched', dest)


if __name__ == '__main__':
    main()

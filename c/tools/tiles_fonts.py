#!/usr/bin/env python3
"""Subsets of the script fonts for the tiles of side C's front page (c/index.html).

    python3 c/tools/tiles_fonts.py        (from the repository root; needs fonttools and brotli)

The front page shows a few glyphs of each script, so it loads c/fonts/tiles-*.woff2 (a few KB each)
instead of the whole fonts. The glyphs are read from the tiles themselves: run this again after
changing a tile's face. All four fonts are SIL OFL 1.1 with no Reserved Font Name (c/fonts/OFL-*.txt).
"""
import os, re
from fontTools import subset
from fontTools.ttLib import TTFont

C = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = {'bo': 'noto-serif-tibetan-tibetan-400-normal.woff2', 'mnc': 'noto-sans-mongolian-mongolian-400-normal.woff2',
       'kss': 'noto-serif-khitan-small-script-400.woff2', 'jur': 'alari-xuwasun-jurchen-400.woff2'}
html = open(os.path.join(C, 'index.html'), encoding='utf-8').read()
text = {k: '' for k in SRC}
for cls, lang, s in re.findall(r'<span class="g([^"]*)" lang="([^"]+)">([^<]+)</span>', html):
    k = 'bo' if lang == 'bo' else next((x for x in ('mnc', 'kss', 'jur') if x + '-t' in cls), None)
    if k: text[k] += s
for k, f in SRC.items():
    font = TTFont(os.path.join(C, 'fonts', f))
    opt = subset.Options(layout_features=['*'], flavor='woff2', name_IDs=['*'], notdef_outline=True)
    sub = subset.Subsetter(opt); sub.populate(text=text[k]); sub.subset(font)
    out = os.path.join(C, 'fonts', 'tiles-%s.woff2' % k)
    font.flavor = 'woff2'; font.save(out)
    print(k, repr(text[k]), os.path.getsize(out), 'bytes')

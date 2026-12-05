#!/usr/bin/env python3
"""Compare the year grid of the 年號 sheet (src/user_sheet.json) with data/eras.json; print rows for the sheet's check tab."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(HERE, '..', '..', 'data', 'eras.json'), encoding='utf-8'))
us = json.load(open(os.path.join(HERE, 'src', 'user_sheet.json'), encoding='utf-8'))
P = d['polities']
import opencc
JP2T = opencc.OpenCC('jp2t').convert
def runs(s, row2year):
    it = [(int(a), b) for a, b in (x.split(':', 1) for x in s.split('|') if x)]
    return [(row, row2year(row), v) for row, v in it if v]
def fmt_y(y):
    return f'{1 - y} BCE' if y <= 0 else str(y)
out = []
V = d['vmap']
norm = lambda s: ''.join(V.get(c, c) for c in JP2T(s))
def check(col, sheet, colname, row2year, regions, polset=None):
    seen = set()
    for row, y, val in runs(us[col], row2year):
      for first in val.split('/'):
        first = first.rstrip('?')
        if first in seen:
            continue
        seen.add(first)
        names = {first, JP2T(first), norm(first), '（' + first + '）'}
        cands = [e for e in d['eras'] if (e['n'] in names or norm(e['n']) in names or set(e.get('alt', [])) & names) and P[e['p']][1] in regions and (polset is None or P[e['p']][0] in polset)]
        if not cands:
            out.append([sheet, f'{colname}{row}', fmt_y(y), val, 'not found in the era table', ''])
            continue
        best = min(cands, key=lambda e: abs((e.get('y0') or 0) - y))
        if best.get('y0') != y:
            out.append([sheet, f'{colname}{row}', fmt_y(y), val,
                        f'era table: 元年 = {fmt_y(best["y0"])} ({P[best["p"]][0]}, {best["r"]})', ''])
check('central_E', 'central', 'E', lambda r: r - 1261, {'cn'},
      {'西漢', '新', '東漢', '西漢', '蜀漢', '西晉', '東晉', '隋', '唐', '武周', '北宋', '南宋', '明', '清'})
check('jp_C', 'JP main', 'C', lambda r: r - 669, {'jp'})
check('jp_G', 'JP main', 'G', lambda r: r - 669, {'jp'})
for r in out:
    print('\t'.join(map(str, r)))
print(len(out), 'rows')

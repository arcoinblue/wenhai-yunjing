#!/usr/bin/env python3
"""Build data/syllabary.json for syllabary.html (provisional): one character for each Tangut syllable.

A syllable is the 小韻 of the rhyme tables (data/wenhai.json) that share a GHC final, 等 and initial column once
tone and vowel length are set aside (so 平 and 上, and a 長 chart and its 本 chart, fall together). Wenhai 小韻 and
the homophone groups not in the Wenhai both count. The tables' charts follow Miyake's rhymes; where GHC does not
mark a 緊 or 捲 chart's 小韻 tense or rhotic, it goes with the plain syllable it sounds like. For each syllable the character chosen is the one that is commonest
in the texts (data/freq.json); ties, and syllables none of whose characters occur in the texts, go to a Wenhai
character first, then to the lowest code point. A character is chosen for one syllable only where it can be:
syllables whose best character is commonest choose first.

Rows are finals (the GHC final of the chosen 小韻, without length) by 等, in four sections: plain, tense (dot
below), rhotic (-r) and nasal (tilde). Columns are the initial columns of the rhyme tables.

Usage: python3 tools/build_syllabary.py   (from the repository root)
"""
import collections
import json
import re
import unicodedata as u

D = json.load(open('data/wenhai.json', encoding='utf-8'))
F = json.load(open('data/freq.json', encoding='utf-8'))['c']
G = D['groups']
CH = {c['n']: c for c in D['charts']}

COLS = [  # key, class, GHC-style label
    ('p', 'I', 'p'), ('ph', 'I', 'pʰ'), ('b', 'I', 'b'), ('m', 'I', 'm'), ('v', 'II', 'w'),
    ('t', 'III', 't'), ('th', 'III', 'tʰ'), ('d', 'III', 'd'), ('n', 'III', 'n'), ('nr', 'IV', 'n'),
    ('k', 'V', 'k'), ('kh', 'V', 'kʰ'), ('g', 'V', 'g'), ('ng', 'V', 'ŋ'),
    ('ts', 'VI', 'ts'), ('tsh', 'VI', 'tsʰ'), ('dz', 'VI', 'dz'), ('s', 'VI', 's'),
    ('ch', 'VII', 'tś'), ('chh', 'VII', 'tśʰ'), ('j', 'VII', 'dź'), ('sh', 'VII', 'ś'),
    ('O', 'VIII', 'ꞏ'), ('h', 'VIII', 'x'), ('gh', 'VIII', 'ɣ'),
    ('l', 'IX', 'l'), ('lh', 'IX', 'lʰ'), ('r', 'IX', 'r'), ('z', 'IX', 'z'), ('zh', 'IX', 'ź'),
]
COLIDX = {c[0]: i for i, c in enumerate(COLS)}
LONG = {'long', 'longr'}
SECTIONS = ['plain', 'tense', 'rhotic', 'nasal']


def nolen(s):
    return u.normalize('NFC', ''.join(ch for ch in u.normalize('NFD', s) if ch != '̱'))


def final_of(g):
    gf = nolen(g['gf'])
    if g['col'] == 'v' and gf.startswith('w'):   # the w column: the w is the initial
        gf = gf[1:]
    return gf


def section_of(fin):
    d = u.normalize('NFD', fin)
    if '̃' in d:
        return 'nasal'
    if '̣' in d:
        return 'tense'
    if d.endswith('r'):
        return 'rhotic'
    return 'plain'


# ---- syllables: each 小韻 by its GHC final (without tone and length), 等 and initial column
def group_key(g, fin):
    c = CH[g['chart']]
    sec = section_of(fin)
    return (sec, c['she'], fin, g['deng'], g['col'])


syl = collections.OrderedDict()
square_keys = collections.defaultdict(list)
noghc = []
for k, g in G.items():
    if not g.get('chart'):
        continue
    sqk = (g['chart'], g['sec'] in (1, 2), g['deng'], g['col'])
    fin = final_of(g)
    if not fin:
        noghc.append((k, sqk))
        continue
    key = group_key(g, fin)
    syl.setdefault(key, []).append(k)
    square_keys[sqk].append(key)
for k, sqk in noghc:    # no GHC reading: with the other 小韻 of its cell, or by the row's final
    if square_keys[sqk]:
        key = square_keys[sqk][0]
    else:
        g = G[k]
        c = CH[g['chart']]
        rk = f"{g['sec']}-{g['deng']}"
        fin = nolen(((c['rows'].get(rk) or c.get('rowsX', {}).get(rk) or {}).get('gf') or '-').lstrip('-'))
        key = group_key(g, fin)
    syl.setdefault(key, []).append(k)

cand = {}
for key, ids in syl.items():
    cs = {}
    for i in ids:
        g = G[i]
        for m in g['m']:
            cs.setdefault(m['c'], (m, g))
    cand[key] = sorted(cs.items(), key=lambda kv: (-F.get(kv[0], 0), bool(kv[1][1].get('nw')), kv[0]))

used, pick = set(), {}
for key in sorted(cand, key=lambda k: -F.get(cand[k][0][0], 0)):
    for ch, (m, g) in cand[key]:
        if ch not in used:
            used.add(ch)
            pick[key] = ch
            break
    else:
        pick[key] = cand[key][0][0]

# ---- rows
rows = collections.OrderedDict()
out = []
for key in sorted(syl, key=lambda k: (k[1], k[3], COLIDX[k[4]])):
    sec, she, fin, deng, col = key
    ch = pick[key]
    m, g = dict(cand[key])[ch]
    rk = (sec, she, fin, deng)
    tones, lens, sq = set(), set(), []
    for i in syl[key]:
        gi = G[i]
        ci = CH[gi['chart']]
        tones.add(1 if gi['sec'] in (1, 3) else 2)
        lens.add('L' if ci['block'] in LONG else 'S')
        s = [gi['chart'], f"{gi['sec']}-{gi['deng']}-{gi['col']}"]
        if s not in sq:
            sq.append(s)
    alts = []
    for c2, (m2, g2) in cand[key]:
        alts.append([c2, F.get(c2, 0), m2['ghc'], m2['en'], m2.get('zh', ''), m2['pos'] if not g2.get('nw') else ''])
    idx = len(out)
    out.append({
        'c': ch, 'r': rk, 'col': col,
        'syl': nolen(re.sub('[¹²]', '', m['ghc'])),
        't': sorted(tones),
        'l': 'SL' if lens == {'S', 'L'} else ('L' if lens == {'L'} else 'S'),
        'sq': sq,
        'a': alts,
    })
    rows.setdefault(rk, {})
    assert col not in rows[rk], (rk, col)
    rows[rk][col] = idx

secord = SECTIONS
first = {}
for i, rk in enumerate(rows):
    first.setdefault(rk[:3], i)
rowlist = sorted(rows, key=lambda rk: (secord.index(rk[0]), rk[1], first[rk[:3]], rk[3]))
R = []
for rk in rowlist:
    R.append({'s': rk[0], 'she': rk[1], 'f': rk[2], 'd': rk[3], 'c': {k: v for k, v in sorted(rows[rk].items(), key=lambda kv: COLIDX[kv[0]])}})
for s in out:
    del s['r']

res = {
    'note': 'Built by tools/build_syllabary.py from data/wenhai.json and data/freq.json. Provisional.',
    'cols': [[k, cl, lab] for k, cl, lab in COLS],
    'rows': R,
    'syl': out,
}
open('data/syllabary.json', 'w', encoding='utf-8').write(json.dumps(res, ensure_ascii=False, separators=(',', ':')))
cnt = collections.Counter(r['s'] for r in R)
print(f"{len(out)} syllables, {len(R)} rows", dict(cnt),
      'zero-count picks', sum(1 for s in out if F.get(s['c'], 0) == 0),
      'both tones', sum(1 for s in out if len(s['t']) == 2),
      'short+long', sum(1 for s in out if s['l'] == 'SL'), 'long only', sum(1 for s in out if s['l'] == 'L'))

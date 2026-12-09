#!/usr/bin/env python3
"""data/ids.json: the structure of every Tangut character as an ideographic description sequence (IDS).

Source: Andrew West, BabelStone Tangut IDS (https://www.babelstone.co.uk/Tangut/TangutIDS.txt), which its author
released into the public domain; read here from the copy filtered to Tangut in mkpoli/tangut-input
(data/tangut-ids.tsv.gz: character <tab> IDS).

    python3 -I tools/build_ids.py <tangut-ids.tsv.gz> data/tangut.json data/ids.json

Each description should be one well-formed tree (⿲ ⿳ take three parts, the other operators two) whose leaves are
Tangut components (U+18800-18AFF, U+18D80-18DF2) or characters. The few where an operator has too few or too
many parts in the source are kept as they stand and listed under 'irregular'; the pages read them leniently.
"""
import gzip, json, sys

src, tangut, out = sys.argv[1:4]
T = json.load(open(tangut, encoding='utf-8'))['ch']
ARITY = {c: 3 if c in '⿲⿳' else 2 for c in '⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻'}

def parse(s, i=0):
    c = s[i]
    if c in ARITY:
        kids, j = [], i + 1
        for _ in range(ARITY[c]):
            k, j = parse(s, j); kids.append(k)
        return (c, kids), j
    return c, i + 1

ids, irregular, bad = {}, [], []
op = gzip.open if src.endswith('.gz') else open
for line in op(src, 'rt', encoding='utf-8'):
    if line.startswith('#') or not line.strip(): continue
    ch, d = line.rstrip('\n').split('\t')[:2]
    if not (0x17000 <= ord(ch) <= 0x187FF or 0x18D00 <= ord(ch) <= 0x18D7F): continue   # Tangut, Tangut Supplement
    if not all(c in ARITY or 0x17000 <= ord(c) <= 0x18DFF for c in d):
        bad.append((ch, d)); continue
    try:
        tree, j = parse(d)
        assert j == len(d) and isinstance(tree, tuple)
    except Exception:
        irregular.append(ch)      # an operator with too few or too many parts in the source: kept as it stands
    ids[ch] = d
print(len(ids), 'descriptions;', len(irregular), 'irregular (kept):', ''.join(irregular), '|', len(bad), 'left out', bad[:5])
print('dictionary characters without one:', ''.join(c for c in T if c not in ids) or 'none',
      '| described but not in the dictionary:', sum(c not in T for c in ids))
json.dump({'src': {'name': 'BabelStone Tangut IDS', 'author': 'Andrew West',
                   'url': 'https://www.babelstone.co.uk/Tangut/TangutIDS.txt', 'licence': 'public domain'},
           'irregular': ''.join(irregular), 'ids': ids}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

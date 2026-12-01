#!/usr/bin/env python3
"""Build c/data/kss.json for the Khitan Small Script page (c/khitan.html).

Input
  kss_sheet.tsv            the "Khitan" Google Sheet (Sheet1, rows 2 onward), exported as TSV: groups of four columns
                           number | character | romanization | category; a second (third…) group on a row is the
                           dotted / undotted counterpart of the first. Numbers are the accumulative numbers of
                           Wu Yingzhe & Juha Janhunen, New Materials on the Khitan Small Script (2010), 001-459.
  kss_babelstone_wj.json   code point -> Wu & Janhunen number (or null), from BabelStone's "Source Mappings for
                           Khitan Small Script in Unicode"; used for the code points the sheet does not list.

Sheet conventions kept: romanization after Wu & Janhunen (Kane's system, modified); ' = dotted (°), '' = two dots,
* = undotted counterpart of a dotted character (ˣ), a final digit = allograph number (subscript), "uˆ" = û.
"""
import json, re, unicodedata, os
HERE = os.path.dirname(os.path.abspath(__file__))
SUB = str.maketrans('0123456789', '₀₁₂₃₄₅₆₇₈₉')

def disp(r):
    """Sheet romanization -> display form."""
    r = r.strip()
    r = r.replace("''", '°°').replace("'", '°').replace('*', 'ˣ')
    r = re.sub(r'(\w)ˆ', lambda m: m[1] + '̂', r)
    r = re.sub(r'(?<=\D)(\d+)$', lambda m: m[1].translate(SUB), r)
    return unicodedata.normalize('NFC', r)

CATS = {  # sheet category -> [short label, description] (Wu & Janhunen's categories 1-11, pp. 40-47)
    'C': ['C', 'a single consonant'],
    'CV/VC': ['CV', 'consonant + vowel (some also stand for a lone consonant)'],
    'V': ['V', 'a single vowel (or glottal onset + vowel)'],
    'VC': ['VC', 'vowel + consonant'],
    'VV': ['VG', 'vowel with a glide (medial or final)'],
    'S': ['S', 'a more complex syllable'],
    'SS': ['SS', 'possibly two syllables'],
    'M': ['M', 'identified by meaning (numerals, directions, titles…)'],
    'ALL': ['ALL', 'allograph of another character'],
    'ALT': ['ALL', 'allograph of another character'],
    'COMP': ['COMP', 'composite of two characters'],
    'U': ['U', 'tentative: read from its dotted or undotted counterpart'],
    'UN': ['UN', 'undeciphered'],
}

rows = [l.rstrip('\n').split('\t') for l in open(os.path.join(HERE, 'kss_sheet.tsv'), encoding='utf-8')]
chars, order = {}, []
for ri, row in enumerate(rows):
    if not any(x.strip() for x in row):
        continue
    group = []
    for k in range(0, len(row), 4):
        cell = row[k:k + 4] + [''] * 4
        if not cell[0].strip():
            continue
        n, ch, rom, cat = int(cell[0]), cell[1].strip(), cell[2].strip(), cell[3].strip()
        note, same = '', None
        m = re.match(r'^(.*?)\s*\(=(\d+)\)$', rom)
        if m:
            rom, same = m[1], int(m[2])
        if n in chars:                       # a second listing of the same character: another meaning
            if rom and disp(rom) != chars[n]['r']:
                chars[n].setdefault('also', []).append(disp(rom))
            group.append(n)
            continue
        e = {'n': n, 'c': ch, 'cp': '%X' % ord(ch), 'r': disp(rom) if rom else '', 'cat': CATS[cat][0], 'sc': cat}
        if "'" in rom:
            e['dot'] = 1
        if same:
            e['same'] = same
        chars[n] = e
        order.append(n)
        group.append(n)
    for n in group:                         # dotted / undotted counterparts share a sheet row
        others = [m for m in group if m != n]
        if others:
            chars[n]['pair'] = sorted(set(chars[n].get('pair', []) + others))

# allographs: zhi₃ -> zhi, LUCK₂ -> LUCK
byr = {}
for n in order:
    byr.setdefault(chars[n]['r'], n)
for n in order:
    e = chars[n]
    m = re.match(r'^(.*?)[₀-₉]+$', e['r'])
    if m and m[1] in byr and byr[m[1]] != n:
        e['base'] = byr[m[1]]
    if e.get('same'):
        e['base'] = e.pop('same')

# code points the sheet leaves out (in Unicode, not in Wu & Janhunen's list)
bs = json.load(open(os.path.join(HERE, 'kss_babelstone_wj.json')))
have = {e['cp'] for e in chars.values()}
extra = [{'n': None, 'c': chr(int(cp, 16)), 'cp': cp, 'r': '', 'cat': 'X', 'sc': ''}
         for cp, wj in sorted(bs.items()) if cp not in have and wj is None]
missing = sorted(wj for cp, wj in bs.items() if wj and wj not in chars)
assert not missing, missing
cps = [e['cp'] for e in chars.values()]
assert len(cps) == len(set(cps)), 'a code point is used twice'

out = {
    'source': 'Google Sheet "Khitan" (categories after Wu & Janhunen 2010, pp. 40-47); code points checked against '
              'BabelStone, Source Mappings for Khitan Small Script in Unicode',
    'cats': {v[0]: v[1] for v in CATS.values()} | {'X': 'in Unicode, not in Wu & Janhunen\'s list'},
    'chars': [chars[n] for n in order] + extra,
}
for e in out['chars']:
    e.pop('sc', None)
dst = os.path.join(HERE, '..', 'data', 'kss.json')
json.dump(out, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(order), 'characters,', len(extra), 'extra code points ->', os.path.relpath(dst))

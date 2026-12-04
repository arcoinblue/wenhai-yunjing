#!/usr/bin/env python3
"""Build c/data/jurchen.json for the Jurchen page (c/jurchen.html).

Input:  c/tools/jurchen_sheet.tsv   export of Sheet2 of the site author's "Khitan" Google Sheet (one row per character
                                    of the Unicode 18.0 Jurchen block: reading, sources, Manchu / English / Chinese /
                                    Korean, variant links, label)
        c/jurchen/glyph/index.json  where each glyph image comes from (a scan of a Ming copy, or the Unicode chart)
Run from the repository root:  python3 c/tools/jurchen_build.py
"""
import csv, json, re, collections

rows = list(csv.DictReader(open('c/tools/jurchen_sheet.tsv', encoding='utf-8'), delimiter='\t'))
img = json.load(open('c/jurchen/glyph/index.json', encoding='utf-8'))
bycp = {r['cp'][2:]: r for r in rows}
out = []
for r in rows:
    cp = r['cp'][2:]; J = r['manchu'].strip(); lab = r['label'].strip()
    m = re.match(r'>\s*U\+([0-9A-F]+)', J) or (J == 'VAR' and re.match(r'U\+([0-9A-F]+)', r['variant_of']))
    e = {'cp': cp, 'l': lab}
    sure = m and '?' not in r['variant_of'].split('(')[0]
    if re.match(r'[JX]\d', lab) and not sure:
        e['t'] = 'U'                                  # no reading
    elif sure:
        e['t'] = 'V'; e['of'] = m[1]                  # variant of another character
    elif J == 'CONS':
        e['t'] = 'C'
    elif lab[:1].isupper():
        e['t'] = 'W'                                  # word-sign
    else:
        e['t'] = 'S'                                  # syllable sign
    if e['t'] == 'U' and r['variant_of'].strip():
        e['maybe'] = r['variant_of'].strip()          # an uncertain link, as text
    rd = r['reading'].strip()
    if rd and rd not in ('unclear', 'variant?'): e['r'] = rd
    al = [a.strip() for a in r['aliases'].split(',') if a.strip()]
    if al: e['a'] = al
    if J and J not in ('SYL', 'CONS', 'VAR', '-', '—', '?') and not J.startswith('>'): e['mn'] = J
    for k, c in (('en', 'en'), ('cn', 'cn'), ('kr', 'kr')):
        if r[c].strip(): e[k] = r[c].strip()
    if r['jin'].strip(): e['jin'] = r['jin'].strip()
    e['src'] = r['source'].strip(); e['rs'] = r['rs'].strip()
    if r['gloss_source'].strip(): e['gs'] = r['gloss_source'].strip()
    if r['note2'].strip(): e['n'] = r['note2'].strip()
    e['img'] = 'chart' if img.get(cp) == 'Unicode chart' else 'scan'
    if e['img'] == 'scan': e['copy'] = img.get(cp, '')
    out.append(e)
labs = collections.Counter(e['l'] for e in out)
assert len(out) == 914 and max(labs.values()) == 1, labs.most_common(3)
assert all(e['of'] in bycp for e in out if 'of' in e)
out.sort(key=lambda e: int(e['cp'], 16))
doc = {'source': 'Sheet2 of the Google Sheet "Khitan": Unicode 18.0 Jurchen block; readings after N5207 (Jin Qizong 1984); '
                 'Chinese and Korean glosses from a Korean translation of Jin & Jin 1980 or from Jin 1984; English by the site author',
       'chars': out}
json.dump(doc, open('c/data/jurchen.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), collections.Counter(e['t'] for e in out), collections.Counter(e['img'] for e in out))

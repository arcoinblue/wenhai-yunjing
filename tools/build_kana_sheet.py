"""xoj mjun (b/kana/): data for the sheet view (b/kana/sheet.html) and the keyboard (b/kana/keyboard.html).

Reads the page data embedded in the consonant pages b/kana/NN.html and writes b/kana/sheet.json: every mora with its
onset, glide and vowel codes and its word count, and the values of each criterion in chart order.
Page 99 (syllabic consonants, codas, special morae) does not follow glide x vowel: its morae go under 'other'.

  python3 -I tools/build_kana_sheet.py b/kana
"""
import sys, re, json, glob, os, collections, html
d = sys.argv[1]
SERIES = [('0', 'Vowel onset', '母音'), ('12', 'Plosives', '破裂音'), ('3', 'Affricates', '破擦音'), ('5', 'Fricatives', '摩擦音'),
          ('7', 'Nasals', '鼻音'), ('9', 'Glides and liquids', '接近音・流音')]
def series(cc): return 'X' if cc == '99' else next(k for k, _, _ in SERIES if cc[0] in k)
onsets, glides, vlab, vgrp, slots, ver, vgroups = [], {}, collections.defaultdict(collections.Counter), {}, [], '', {}
own, seen = {}, collections.defaultdict(collections.Counter)      # other spellings of a mora in the sampled words
for f in sorted(glob.glob(os.path.join(d, '[0-9][0-9].html'))):
    s = open(f, encoding='utf-8').read()
    P = json.loads(re.search(r'<script[^>]*id="page-data"[^>]*>(.*?)</script>', s, re.S)[1])
    cc = P['cc']; ver = P['ver']; vgroups = P['vgroups']
    big = re.search(r'<div class="big">(.*?)</div>', s, re.S)
    onsets.append({'k': cc, 'l': html.unescape(re.sub(r'<[^>]+>', '', big[1])) if big else cc, 's': series(cc)})
    other = bool(P.get('flow'))
    if not other:
        for r in P['rows']: glides.setdefault(r['g'], r['label'])
        for c in P['cols']: vlab[c['vv']][c['v']] += 1; vgrp[c['vv']] = c['grp']
    for es in P['ex'].values():
        for e in es:
            for t in e['t']:
                if t[0]: seen[t[0]][(t[1], t[2])] += 1
    for i, x in sorted(P['slots'].items()):
        own[i] = (x['kana'], x['roma'])
        n = sum((P['cnt'].get(i) or {}).values())
        slots.append([i, x['kana'], x['roma'], x['ipa'], n, 'Z' if other else x['g'], 'ZZ' if other else x['vv'], x['alt']])
vowels = [{'k': vv, 'l': vlab[vv].most_common(1)[0][0], 'g': vgrp[vv]} for vv in sorted(vlab)] + [{'k': 'ZZ', 'l': 'other', 'g': 'Z'}]
SKIP = ('99090', '99991', '99992')                 # ン as m, ッ as the next consonant, ー as the vowel: rules of the keyboard
var = {i: [list(k) for k, n in c.most_common() if k != own[i]] for i, c in seen.items() if i not in SKIP and i[:2] != '02'}
out = {'ver': ver, 'slots': slots, 'var': {i: v for i, v in sorted(var.items()) if v},
       'onset': onsets,
       'series': [{'k': k, 'l': a, 'jp': b} for k, a, b in SERIES] + [{'k': 'X', 'l': 'Other', 'jp': 'その他'}],
       'glide': [{'k': g, 'l': glides[g]} for g in sorted(glides)] + [{'k': 'Z', 'l': 'other'}],
       'vowel': vowels,
       'vtype': [{'k': k, 'l': v} for k, v in sorted(vgroups.items()) if any(x['g'] == k for x in vowels)] + [{'k': 'Z', 'l': 'other'}]}
json.dump(out, open(os.path.join(d, 'sheet.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(slots), 'morae,', len(onsets), 'onsets,', len(out['glide']), 'glides,', len(vowels), 'vowels ->', os.path.join(d, 'sheet.json'))

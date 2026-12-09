#!/usr/bin/env python3
"""One-off corrections from the 2026-12-09 cross-check against Unicode TangutSources.txt and STEDT (LFW1997).

    python3 -I tools/fix_crosscheck.py <TangutSources.txt> <LFW.xlsx>

1. Characters disunified in Unicode 13.0: the Wenhai entries L1667, L3435 and L1735 move from U+175F6, U+17F0D
   and U+18147 to U+18D01, U+18D02 and U+18D06 (data/wenhai.json, data/groups.json, data/tangut.json).
2. Readings of data/tangut.json (GHC) that differ from the Wenhai page's GHC reading of the same Li Fanwen number,
   where STEDT's LFW1997 reading agrees with the Wenhai page: the dictionary reading takes the Wenhai page's, in the
   character entry, the words and data/transcription.json. Characters with more than one dictionary reading, and
   readings whose tone would change, are left alone and listed.
"""
import sys, re, json, collections, unicodedata as ud
import openpyxl
usrc, xlsx = sys.argv[1:3]
load = lambda f: json.load(open(f, encoding='utf-8'))
def save(f, d): json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
TJ, W, TR = load('data/tangut.json'), load('data/wenhai.json'), load('data/transcription.json')
G = {'chars': []}      # data/groups.json went with the character groups page (2026-12-09)
T = TJ['ch']

# ---- 1. disunified characters ---------------------------------------------------------------------------------
MOVE = {('𗗶', 'L1667'): '𘴁', ('𗼍', 'L3435'): '𘴂', ('𘅇', 'L1735'): '𘴆'}
for g in W['groups'].values():
    for m in g['m']:
        new = MOVE.get((m['c'], m['lfw']))
        if new:
            print('wenhai.json', m['lfw'], m['c'], '->', new)
            m['c'] = new; T[new][1], T[new][2] = m['pos'], m['mb']
for r in G['chars']:
    new = MOVE.get((r[0], r[7]))
    if new: print('groups.json', r[7], r[0], '->', new); r[0], r[8] = new, T[new][0]
keep = collections.defaultdict(list)                       # what stays on the old code points
for g in W['groups'].values():
    for m in g['m']:
        if m['c'] in '𗗶𗼍𘅇': keep[m['c']].append(m)
for c in '𗗶𗼍𘅇':
    ms = keep[c]
    T[c][1], T[c][2] = (ms[0]['pos'], ms[0]['mb']) if ms else ('', '')
    print('tangut.json', c, 'now', T[c][1] or '(not in the Wenhai)', T[c][2])

# ---- 2. dictionary readings ------------------------------------------------------------------------------------
inv = collections.defaultdict(list)
for l in open(usrc, encoding='utf-8'):
    if l.startswith('#') or not l.strip(): continue
    cp, k, v = l.rstrip('\n').split('\t')
    if k == 'kTGT_MergedSrc' and v.startswith('L2008-'):
        for n in re.findall(r'\d{4}', v[6:]): inv[int(n)].append(chr(int(cp[2:], 16)))
def norm(s): return re.sub('[¹²]', '', ud.normalize('NFC', s)).replace('ꞏ', '·').replace('ˑ', '·').lower()
wg = collections.defaultdict(set)
for g in W['groups'].values():
    for m in g['m']:
        for n in re.findall(r'\d{4}', m['lfw']): wg[int(n)].add((m['c'], m['ghc']))
changes, skipped = {}, []
for r in openpyxl.load_workbook(xlsx, read_only=True).active.iter_rows(values_only=True):
    if r[3] is None: continue
    n = int(r[3]); st = {norm(p) for p in re.split(r'[()\s]+', str(r[0] or '')) if p}
    for c in inv.get(n, []):
        ent = T[c][3]
        if not ent or st & {norm(e[0]) for e in ent}: continue
        cand = {g for cc, g in wg.get(n, ()) if cc == c and norm(g) in st}
        if len(cand) != 1: continue
        if len(ent) != 1: skipped.append((n, c, [e[0] for e in ent], cand)); continue
        new = cand.pop().replace('ˑ', 'ꞏ').replace('·', 'ꞏ')      # the dictionary writes the glottal stop ꞏ
        tone = lambda x: x[-1] if x[-1] in '¹²' else ''
        if tone(ent[0][0]) and tone(ent[0][0]) != tone(new): skipped.append((n, c, [ent[0][0]], {new})); continue
        changes[c] = (ent[0][0], new, n)
nw = ntr = 0
for c, (old, new, n) in sorted(changes.items(), key=lambda x: x[1][2]):
    T[c][3][0][0] = new; print(f'L{n:04d} {c} {old} -> {new}')
for w, v in TJ['w'].items():
    syl = v[0].split('.')
    for i, c in enumerate(w):
        if c in changes and syl[i] == changes[c][0]: syl[i] = changes[c][1]; nw += 1
    v[0] = '.'.join(syl)
for x in TR['tg']:
    if x['c'] in changes and x['ghc'] == changes[x['c']][0]: x['ghc'] = changes[x['c']][1]; ntr += 1
for x in TR['words']:
    syl = x['ghc'].split('.')
    if len(syl) != len(x['w']): continue
    for i, c in enumerate(x['w']):
        if c in changes and syl[i] == changes[c][0]: syl[i] = changes[c][1]; ntr += 1
    x['ghc'] = '.'.join(syl)
print(len(changes), 'readings;', nw, 'word syllables;', ntr, 'in transcription.json; left alone:', skipped)
save('data/tangut.json', TJ); save('data/wenhai.json', W); save('data/transcription.json', TR)

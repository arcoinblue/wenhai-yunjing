#!/usr/bin/env python3
"""data/cognates.json: Tangut forms of two CLDF cognate datasets matched to the characters of data/tangut.json.

    python3 -I tools/build_cognates.py data/tangut.json <lexibank/lairgyalrong> <lexibank/sagartst> data/cognates.json <review.csv>

Sources (both CC BY 4.0): https://github.com/lexibank/lairgyalrong (Lai & List 2023) and
https://github.com/lexibank/sagartst (Sagart, Jacques, Lai & List 2019).

Neither dataset names characters: a form is matched by its reading (their older Gong notation folded to the
dictionary's) and then by the gloss. status: 'one' (one character by reading and gloss), 'several' (homophones with
the gloss), 'gloss?' (reading found, gloss worded differently: every character with the reading, same tone first),
'none' (reading not in the dictionary).
"""
import sys, csv, json, re, collections, unicodedata as ud
tj, d1, d2, out, review = sys.argv[1:6]
T = json.load(open(tj, encoding='utf-8'))['ch']
tone = lambda s: (re.findall('[¹²]', s) or [''])[-1]
def nsite(s):
    s = re.sub('[¹²]', '', ud.normalize('NFD', s)); s = re.sub(r'([aeiouəɨ])̱', r'\1\1', s)
    return ud.normalize('NFC', re.sub('[ꞏˑ·]', '', s)).lower()
def ndata(s):
    s = re.sub(r'[¹²]|\s*\d\.\d+$', '', s).replace('.', '').strip()
    for a, b in [('dʑ', 'dź'), ('tɕ', 'tś'), ('ɕ', 'ś'), ('ʑ', 'ź'), ('ʰ', 'h')]: s = s.replace(a, b)
    return ud.normalize('NFC', s).lower()
idx = collections.defaultdict(list)
for c, t in T.items():
    for e in t[3]: idx[nsite(e[0])].append((c, e[0], e[3], e[4]))
STOP = {'the', 'to', 'a', 'an', 'of', 'be', 'also', 'transcribes', 'chinese', 'or', 'and', 'in', 'person', 'first', 'second'}
def stem(w):
    for suf in ('ing', 'es', 's', 'ed', 'ly'):
        if w.endswith(suf) and len(w) - len(suf) >= 3: return w[:-len(suf)]
    return w
words = lambda s: {stem(w) for w in re.findall(r'[a-z]+', s.lower())} - STOP
GROUP1 = {'Japhug': 'East Rgyalrongic', 'Tshobdun': 'East Rgyalrongic', 'NgyaltsuZbu': 'East Rgyalrongic',
          'MbarkhamsSitu': 'East Rgyalrongic', 'BragbarSitu': 'East Rgyalrongic', 'KyomkyoSitu': 'East Rgyalrongic'}
def load(d, key, tag):
    L = {l['ID']: l for l in csv.DictReader(open(d + '/cldf/languages.csv', encoding='utf-8'))}
    P = {p['ID']: p for p in csv.DictReader(open(d + '/cldf/parameters.csv', encoding='utf-8'))}
    F = list(csv.DictReader(open(d + '/cldf/forms.csv', encoding='utf-8')))
    sets = collections.defaultdict(list)
    for f in F:
        for cid in f[key].split():
            if cid != '0': sets[cid].append(f)
    def grp(l):
        if tag == 'R':
            if l['ID'] in GROUP1: return GROUP1[l['ID']]
            n = l['Name']
            if any(k in n for k in ('Khroskyabs', 'Stau', 'Geshiza')): return 'West Rgyalrongic'
            return 'Other Qiangic' if l['SubGroup'] not in ('Kiranti', 'Burmish', 'Lolo-Burmese') and 'Burmese' not in n and n != 'Bantawa' else 'Outside'
        return l['SubGroup'] or l['Name'].split('_')[0]
    res = []
    for f in F:
        if f['Language_ID'] != 'Tangut': continue
        p = P[f['Parameter_ID']]; cw = words(p['Name']) | words(p['Concepticon_Gloss'].replace('_', ' '))
        cands = idx.get(ndata(f['Value']), [])
        hit = [x for x in cands if cw & words(x[2])]
        if len(hit) == 1: st, ch = 'one', hit
        elif hit: st, ch = 'several', hit
        elif cands:
            t = tone(f['Value']); same = [x for x in cands if t and tone(x[1]) == t]
            st, ch = 'gloss?', (same or cands)
        else: st, ch = 'none', []
        mem = []; seen = set()
        for cid in f[key].split():
            if cid == '0': continue
            for g in sets[cid]:
                if g['Language_ID'] == 'Tangut' or g['ID'] in seen: continue
                seen.add(g['ID']); l = L[g['Language_ID']]
                mem.append([l['Name'].replace('_', ' '), g['Value'], grp(l), P[g['Parameter_ID']]['Name'] if g['Parameter_ID'] != f['Parameter_ID'] else ''])
        res.append({'d': tag, 'concept': p['Name'], 'form': f['Value'], 'st': st, 'loan': f.get('Loan') == 'true',
                    'ch': [list(x) for x in ch], 'm': mem})
    return res
R = load(d1, 'Partial_Cognacy', 'R') + load(d2, 'Cognacy', 'S')
json.dump({'src': {'R': 'Lai & List 2023, Lexical data for the historical comparison of Rgyalrongic languages (CC BY 4.0)',
                   'S': 'Sagart, Jacques, Lai & List 2019, Sino-Tibetan Database of Lexical Cognates (CC BY 4.0)'},
           'forms': R}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
w = csv.writer(open(review, 'w', encoding='utf-8-sig', newline=''))
w.writerow(['dataset', 'concept', 'their Tangut form', 'status', 'cognates elsewhere', 'candidate characters (char reading gloss)', 'your choice'])
for r in R:
    if r['st'] != 'one': w.writerow([{'R': 'Rgyalrongic', 'S': 'Sino-Tibetan'}[r['d']], r['concept'], r['form'], r['st'], len(r['m']),
                                     ' | '.join(f'{x[0]} {x[1]} {x[2]}' for x in r['ch']), ''])
c = collections.Counter((r['d'], r['st']) for r in R); print(dict(c))
print('with cognates:', sum(bool(r['m']) for r in R), 'of', len(R), '| gloss? candidate counts:', sorted(collections.Counter(len(r['ch']) for r in R if r['st'] == 'gloss?').items()))

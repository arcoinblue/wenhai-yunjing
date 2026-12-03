"""Tibetan verbs (side C): Coblin's appendix as keyed by hand, and a conjugation class for every verb.

  python3 c/tools/verb_classes.py        (rewrites c/data/index.json and c/data/l/*.json in place; safe to run again)

1. The Coblin 1976 records are replaced by coblin1976.tsv (266 verbs keyed from the printed table).
2. Each verb gets a class from the stems of one source (Hill's lexicon first): the set of Coblin's paradigms
   its stems fit (coblin_class.py), or, outside his eight, one of a few named patterns.
"""
import json, glob, os, re, sys, hashlib, collections
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from coblin_class import classify, classify_all, parse, ORDER as PORDER
from lhasa import lhasa
import pyewts
W = pyewts.pyewts()
DATA = os.path.join(HERE, '..', 'data')
NAMES = ['pres', 'past', 'fut', 'imp']
SRC_ORDER = ['verbinator', 'hopkins', 'btc', 'dagyig', 'negi', 'bialek', 'cdtd', 'coblin', 'jacques', 'lim']

idx_all = json.load(open(os.path.join(DATA, 'index.json')))
NS = idx_all['ns']
shards = {}
for f in sorted(glob.glob(os.path.join(DATA, 'l', '*.json'))):
    shards[int(os.path.basename(f)[:2])] = json.load(open(f))
lem = {}                                   # id -> lemma
for s, o in shards.items():
    for lid, L in o['L'].items(): lem[lid] = L
index = {k: {l: set(v) for l, v in m.items()} for k, m in idx_all['index'].items()}
meta = {l[0]: l for l in idx_all['lemmas']}
shard_of = lambda k: int(hashlib.md5(k.encode()).hexdigest(), 16) % NS

# ------------------------------------------------------------------ 1. Coblin's appendix
old_home = {}
for lid, L in lem.items():
    for r in L['recs']:
        if r['src'] == 'coblin':
            for x in r['stems'].get('pres', []): old_home.setdefault(x['f'], lid)
    L['recs'] = [r for r in L['recs'] if r['src'] != 'coblin']
for k in list(index):
    for l in list(index[k]):
        index[k][l] = {x for x in index[k][l] if not x.endswith('|coblin')}
        if not index[k][l]: del index[k][l]
    if not index[k]: del index[k]
rows = [l.rstrip('\n').split('\t') for l in open(os.path.join(HERE, 'coblin1976.tsv'), encoding='utf8') if l.strip() and not l.startswith('#')]
made = 0
for para, reg, pres, past, fut, imp, stem, gloss, note in rows:
    st = {n: [{'f': f} for f in c.split('|') if f] for n, c in zip(NAMES, (pres, past, fut, imp))}
    rec = {'src': 'coblin', 'para': para, 'reg': reg, 'stems': st, 'stem': stem, 'gloss': gloss, 'note': note}
    tgt = None
    for x in st['pres']:
        f = x['f']
        if f in lem: tgt = f; break
        c = {l: len(v) for l, v in index.get(f, {}).items() if l in lem}
        if c: tgt = max(c, key=c.get); break
        if old_home.get(f) in lem: tgt = old_home[f]; break
    if tgt is None:
        tgt = st['pres'][0]['f']; made += 1
        lem[tgt] = {'id': tgt, 'recs': [], 'xrefs': [], 'srcs': []}
        shards[shard_of(tgt)]['L'][tgt] = lem[tgt]
        meta[tgt] = [tgt, gloss, '', shard_of(tgt), 99]
    lem[tgt]['recs'].append(rec)
    index.setdefault(st['pres'][0]['f'], {}).setdefault(tgt, set()).add('hw|coblin')
    for n in NAMES:
        for x in st[n]: index.setdefault(x['f'], {}).setdefault(tgt, set()).add(n + '|coblin')
# lemmas that only held a misread Coblin row
gone = [l for l, L in lem.items() if not L['recs'] and not L.get('xrefs')]
for l in gone:
    del lem[l]; meta.pop(l, None)
    for o in shards.values(): o['L'].pop(l, None)
for k in list(index):
    for l in gone: index[k].pop(l, None)
    if not index[k]: del index[k]
for lid, L in lem.items():
    L['recs'].sort(key=lambda r: SRC_ORDER.index(r['src']))
    L['srcs'] = sorted({r['src'] for r in L['recs']} | {x['src'] for x in L.get('xrefs', [])}, key=SRC_ORDER.index)
    meta[lid][2] = ','.join(L['srcs'])
    if not meta[lid][1]:
        meta[lid][1] = next((r['gloss'] for r in L['recs'] if r['src'] == 'coblin' and r.get('gloss')), '')
print('coblin rows', len(rows), '· new lemmas', made, '· emptied lemmas removed', len(gone), gone)

# ------------------------------------------------------------------ 2. classes
# id, group, label, formula (present / perfect / future), description
EXTRA = [
    ("'bd", 'd', "'- present, d- future, no -d, no -s", "'--- · b--- · d---", "Like VI and VII but with neither the present -d nor the perfect -s ('gug bkug dgug). Coblin has no number for it; Bialek's type 3a ('gum bkum dgum)."),
    ("'o", 'x', "o-present with '-", "'-o- · b--- · …", "A present with -o- for stem -a- and the prefix '-, where g- could have been written ('jog bzhag, 'dogs btags). Coblin lists these as irregular; Hill (2019, §13c) takes them as showing that o-ablaut does not depend on g-."),
    ('inv', 'x', 'One stem', '--- · --- · ---', 'Present, perfect and future are the same form. Mostly intransitive (Bialek, types 1a and 2a).'),
    ('s', 'x', 'Two stems: perfect in -s', '--- · ---s · ---', 'The perfect adds -s (or -d after n, r, l) to an otherwise unchanged stem (Bialek, types 1b1 and 2b).'),
    ("'", 'x', "Two stems: present in '-", "'--- · --- · '---", "Present and future have '-, the perfect is the bare stem; a voiced initial throughout (Bialek, type 1b2, and the intransitive members of type 3)."),
    ("'s", 'x', "'- and -s", "'--- · ---s · …", "A present in '- and a perfect in -s, without the b- of the transitive paradigms."),
    ('other', 'x', 'Other', '', 'Three or four different stems that fit none of the patterns here; the notes on the verb page say where they depart.'),
    ('few', 'x', 'Too few stems', '', 'No source gives a present, a perfect and a future.'),
]
FORM = {'I': "'--- · b---s · b---", 'II': "'---d · b---s · b---", 'III': "---d · b---s · b---", 'IV': "g--- (a > o) · b---s · b---",
        'V': "g--- (a > o) · b--- · d---", 'VI': "'---d · b--- · d---", 'VII': "'--- · b---s · d---", 'VIII': "'---d · b---s · d---"}
WHY = {'I/IV': "'- and g- cannot be written before this initial, and the vowel does not say which was there.",
       'I/II': 'After this final a present -d leaves no trace.', 'II/III': "'- cannot be written before this initial.",
       'VI/VII/VIII': 'After this final neither the present -d nor the perfect -s leaves a trace.',
       'VI/VIII': 'The perfect is found with and without -s.', 'IV/V': 'The future is found with b- and with g-.',
       'I/VII': 'Before dr- and br- both future prefixes are lost, or the future is found with b- and with d-.'}
def clean(f): return re.sub(r'[()\[\]]', '', f).split(' ')[0]
def weight(x):
    """how many of Hill's sources give this form; a bracketed siglum (a form inferred, not printed) counts half"""
    s = x.get('s') or ''
    return sum(0.5 if '[' in t or '(' in t else 1 for t in re.split(r'[,.]\s*|\s+-\s+', s) if t.strip()) or 0.1
def order(v):
    v = sorted(enumerate(v), key=lambda t: (-weight(t[1]), t[0]))
    out = []
    for _, x in v:
        f = clean(x['f'])
        if f and f not in out: out.append(f)
    return out
def klass(r):
    """the class of one source's record: its best-attested form of each stem; the other spellings only if that fits nothing"""
    st = r.get('stems', {})
    if not all(st.get(n) for n in NAMES[:3]): return None
    V = [order(st[n])[:4] for n in NAMES[:3]] + [order(st.get('imp', []))[:3] or None]
    if not all(V[:3]): return None
    try: c = classify_all(*V)
    except Exception: c = {'para': [], 'any': [], 'why': 'unparsed'}
    out = {'forms': [v[0] if v else '' for v in V]}
    if c.get('why'): out['id'] = 'other'; out['notes'] = ['a stem is not a simple Wylie syllable']; return out
    out['notes'] = c.get('notes') or []
    if c.get('two'): out['two'] = True
    p, a, f = V[0][0], V[1][0], V[2][0]
    base = p[1:] if p.startswith("'") else p
    if p == a == f: out['id'] = 'inv'                              # before the paradigms: pher pher pher has nothing to show
    elif p == f and a in (p + 's', p + 'd'): out['id'] = 's'
    elif c['para']: out['id'] = '/'.join(c['para'])
    elif p.startswith("'") and a == base and f in (p, base): out['id'] = "'"
    elif p.startswith("'") and a in (base + 's', base + 'd', base): out['id'] = "'s"
    elif c['pres'] == ["'"] and c['perf'] == ['0'] and c['fut'] == ['d']: out['id'] = "'bd"
    elif any("-o- present with '-" in n for n in c['notes']): out['id'] = "'o"
    elif c['any']: out['id'] = '/'.join(c['any']); out['variant'] = True
    else: out['id'] = 'other'
    return out
cls = {}; count = collections.Counter()
for lid, L in lem.items():
    by = collections.defaultdict(list)
    for r in L['recs']:
        r.pop('cls', None)
        k = klass(r)
        if k: r['cls'] = k; by[r['src']].append(k['id'])
    # the verb's classes: those of Hill's lexicon (one per homonym), else of the first source that has three stems
    ids = next((by[s] for s in ['verbinator', 'coblin', 'btc', 'dagyig', 'hopkins', 'negi', 'bialek', 'jacques'] if by.get(s)), ['few'])
    ids = list(dict.fromkeys(ids))
    L['cls'] = ids; cls[lid] = ids
    for i in ids: count[i] += 1
def group(i):
    ps = i.split('/')
    if any(p not in PORDER for p in ps): return None
    lo = [p for p in ps if p in ('I', 'II', 'III', 'IV')]; hi = [p for p in ps if p not in lo]
    return 'b' if not hi else 'd' if not lo else 'bd'
classes = []
sets = sorted([i for i in count if group(i)], key=lambda i: ({'b': 0, 'd': 1, 'bd': 2}[group(i)], [PORDER.index(p) for p in i.split('/')]))
for i in sets:
    ps = i.split('/')
    label = ('Coblin ' + i) if len(ps) == 1 else ('Coblin ' + ' or '.join([', '.join(ps[:-1]), ps[-1]]) if len(ps) > 2 else 'Coblin ' + ' or '.join(ps))
    classes.append([i, group(i), label, FORM[i] if len(ps) == 1 else '', WHY.get(i, '') if len(ps) > 1 else '', count[i]])
for i, g, label, form, desc in EXTRA:
    if count[i]: classes.append([i, g, label, form, desc, count[i]])
    if i == "'bd":       # sits with the d- futures
        classes.sort(key=lambda c: 0)
order = {'b': 0, 'd': 1, 'bd': 2, 'x': 3}
classes.sort(key=lambda c: order[c[1]])
print('classes', [(c[0], c[5]) for c in classes])

# ------------------------------------------------------------------ write
def root_key(w): return w
uni_new = {}
def bo(w):
    if w in uni_new: return uni_new[w]
    u = None
    if re.match(r"^[a-z'.+\- ]+$", w):
        try:
            u = W.toUnicode(w)
            if re.search(r'[a-zA-Z]', u): u = None
        except Exception: u = None
    uni_new[w] = u; return u
for s, o in shards.items():
    for lid, L in o['L'].items():
        for r in L['recs']:
            if r['src'] != 'coblin': continue
            for n in NAMES:
                for x in r['stems'].get(n, []):
                    if x['f'] not in o['uni'] and bo(x['f']): o['uni'][x['f']] = bo(x['f'])
    json.dump(o, open(os.path.join(DATA, 'l', f'{s:02d}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
out_index = {k: {l: sorted(v) for l, v in m.items()} for k, m in index.items() if m}
bomap = {b: w for b, w in idx_all['bo'].items() if w in out_index}
have = set(bomap.values())
ph = {k: v for k, v in idx_all['ph'].items() if k in out_index}
for k in out_index:
    if k not in have and bo(k): bomap[bo(k).replace('་', ' ').strip().replace(' ', '་')] = k
    if k not in ph and ' ' not in k:
        r_ = lhasa(k)
        if r_: ph[k] = '/'.join(r_[0]) + '|' + r_[1] + '|' + r_[2] + '|' + r_[3]
lemmas = [meta[l[0]] for l in idx_all['lemmas'] if l[0] in lem] + [meta[l] for l in lem if l not in {x[0] for x in idx_all['lemmas']}]
json.dump({'lemmas': lemmas, 'index': out_index, 'bo': bomap, 'ns': NS, 'ph': ph, 'cls': cls, 'classes': classes},
          open(os.path.join(DATA, 'index.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('lemmas', len(lemmas), 'keys', len(out_index))

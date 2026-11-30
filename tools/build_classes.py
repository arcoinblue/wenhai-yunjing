"""xoj mjun (b/): data for the accent classes page (b/classes.html), from Martin's word list.

Reads an .xlsx download of the MartinCorrected_final Google Sheet and writes
  <out>/index.json   the class grid (Myōgi-shō, Tōkyō, Kyōto, Kagoshima), the regular reflexes,
                     the mergers they imply, and the 2+2 compound statistics
  <out>/words.json   every word of '1-4 filtered' and '1-4 compounds 2+2' with its reflexes

Tabs used:
  '1-4 filtered', '1-4 compounds 2+2'  the words (3 header rows; Tk and Kt already in pitch notation)
  '1-4'                                the full list, to find the two nouns of a 2+2 compound
  'Class reflexes'                     the marks: a green Tk / Kt / Kg reflex cell is a regular reflex,
                                       a yellow one belongs to a class whose regular reflex is unknown

  python3 -I tools/build_classes.py MartinCorrected_final.xlsx b/data/classes
Needs openpyxl (pip install openpyxl).
"""
import sys, json, re, argparse, collections, datetime
from openpyxl import load_workbook

ap = argparse.ArgumentParser()
ap.add_argument('xlsx'); ap.add_argument('out')
a = ap.parse_args()
wb = load_workbook(a.xlsx, data_only=True)

def sval(v):
    if v is None: return ''
    if isinstance(v, float) and v.is_integer(): v = int(v)
    return str(v).strip()

def rows_of(name, first=4):
    ws = wb[name]
    out = []
    for r in ws.iter_rows(min_row=first, values_only=True):
        r = [sval(x) for x in r]
        if any(r): out.append(r)
    return out

g = lambda r, i: r[i] if len(r) > i else ''
COL = dict(id=0, cls=2, kanji=3, kana=4, kvar=5, w=6, gloss=7, Mg=13, Tk=14, Kt=15, Kg=16)
LECTS = ['Mg', 'Tk', 'Kt', 'Kg']
MARKED = ['Tk', 'Kt', 'Kg']

# ---------- word class ----------
MERGE = re.compile(r'(^|[^0-9.])([23]\.2)[abx](\\/[ab]|/[ab])?([^a-z]|$)')
FOLD = re.compile(r'(^|[^0-9.])(2\.1|3\.1|2\.5)a([^a-z]|$)')
def norm_class(s):
    """Martin's class formula -> one class ('2.3', '3.7b', '3.5x') or (None, reason)."""
    s = MERGE.sub(r'\1\2\4', s.strip())           # 2.2 and 3.2 are not split into a, b and x
    s = FOLD.sub(r'\1\2\3', s)                    # 2.1a, 3.1a and 2.5a count as 2.1, 3.1 and 2.5
    if not s: return None, 'empty'
    if '?' in s: return None, 'question mark'
    if re.search(r'\(\\?/', s): return None, 'alternative classes'
    t = s
    while re.search(r'\([^()]*\)', t): t = re.sub(r'\([^()]*\)', '', t)
    t = re.split(r'\s*[<>=]', t)[0].strip().lstrip('*').replace('\\/', '/').replace('4,1', '4.1')
    t = re.sub(r'^(\d\.\d+)a/b$', r'\1x', t)
    if re.fullmatch(r'\d\.x', t): return None, 'N.x'
    if re.fullmatch(r'\d\.\d+[abx]?', t): return t, None
    if t in ('-', ''): return None, 'unclassified'
    return None, 'compound formula or several classes'

def ckey(c):
    m = re.match(r'(\d)\.(\d+)([abx]?)', c)
    return (int(m[1]), int(m[2]), m[3])

# ---------- reflexes ----------
TOK = {'Tk': re.compile(r'^[HL]+-[HL]$'), 'Kt': re.compile(r'^(?:[HLRF]+(?:-L)?|HL-HL)$'),
       'Kg': re.compile(r'^[AB]$'), 'Mg': re.compile(r'^[HLRF]+$')}
def vsort(out): return ' / '.join(sorted(out, key=lambda s: (len(s), s))) if out else None
def norm_reflex(v, lect):
    """A reflex cell -> its pattern(s) ('LH-L', 'HH / HL', 'A'), or None if x, queried or unreadable.
    Underlines, source tags and comments are ignored."""
    if not v: return None
    t = v
    if lect == 'Mg':
        t = re.sub(r'\(\|\)|\[\|\]|\|', '', t)                     # junctures
        t = re.sub(r'\[[^\]]*\]', '', t)
        t = re.sub(r'\s*\([^()]*[a-z=<>?,;/][^()]*\)', '', t)      # comments
        t = re.sub(r'\s*\((?:Kn|Ck|Ir|IR|Zs|Kz|KN|CK|KZ)[^)]*\)', '', t)  # which text
        t = t.replace('_', '')
        if '?' in t or '...' in t or '…' in t or '-' in t: return None
        t = t.replace('(', '').replace(')', '')
        out = []
        for x in (x.strip() for x in re.split(r'\\/|/|,', t)):
            if not x or 'x' in x: continue                          # x = syllable without a tone mark
            if not TOK['Mg'].match(x): return None
            if x not in out: out.append(x)
        return vsort(out)
    t = re.sub(r'\s*\((?:\?|=|<|>|-)[^()]*\)', '', t)
    t = re.sub(r'\s*\(\?\s*[<>][^)]*\)', '', t)
    t = re.sub(r'\[[^\]]*\]', '', t)
    t = re.sub(r'"[^"]*"', '', t)
    t = re.sub(r'\s*\(KENKYUSHA\)', '', t)
    t = t.replace('_', '')
    t = re.sub(r'\(\d\)\s*', '', t).replace(';', '\\/')
    t = re.sub(r'\s+\(([HLRF]+-?[HL]?)\)', r'\\/\1', t)
    t = t.replace('(', '').replace(')', '')
    if '?' in t: return None
    out = []
    for x in (x.strip() for x in re.split(r'\\/|/', t)):
        if x in ('', 'x'): continue
        if not TOK[lect].match(x): return None
        if x not in out: out.append(x)
    return vsort(out)

# ---------- kana ----------
SMALL = 'ゃゅょぁぃぅぇぉゎ'
def morae(k):
    out = []
    for ch in k:
        if ch in SMALL and out: out[-1] += ch
        else: out.append(ch)
    return out
DEV = dict(zip('がぎぐげござじずぜぞだぢづでどばびぶべぼ', 'かきくけこさしすせそたちつてとはひふへほ'))

# ---------- read ----------
F = rows_of('1-4 filtered'); C = rows_of('1-4 compounds 2+2'); FULL = rows_of('1-4')
words, excl = [], collections.Counter()
for tab, rows in (('f', F), ('c', C)):
    for r in rows:
        c, why = norm_class(g(r, COL['cls']))
        if why: excl[why] += 1
        words.append(dict(r=r, tab=tab, cls=c, n={l: norm_reflex(g(r, COL[l]), l) for l in LECTS}))

# marks from the colours of 'Class reflexes'
ws = wb['Class reflexes']
def colour(cell):
    f = cell.fill
    if not f or f.fill_type != 'solid': return None
    rgb = str(f.fgColor.rgb or '')[-6:].upper()
    return {'00FF00': 'reg', 'FFFF00': 'unk'}.get(rgb)
marks = {l: collections.defaultdict(lambda: {'reg': [], 'unk': False}) for l in MARKED}
for row in ws.iter_rows(min_row=5):
    for bi, l in enumerate(MARKED):
        c0 = bi * 5
        if len(row) <= c0 + 1: continue
        cl, pat = sval(row[c0].value), sval(row[c0 + 1].value)
        if not cl or not pat: continue
        m = colour(row[c0 + 1])
        if m == 'reg': marks[l][cl]['reg'].append(pat)
        elif m == 'unk': marks[l][cl]['unk'] = True

# ---------- class grid ----------
by = collections.defaultdict(lambda: {l: collections.Counter() for l in LECTS})
ncls = collections.Counter()
for w in words:
    if not w['cls']: continue
    ncls[w['cls']] += 1
    for l in LECTS:
        if w['n'][l]: by[w['cls']][l][w['n'][l]] += 1
classes = []
for c in sorted(ncls, key=ckey):
    cells = {}
    for l in LECTS:
        cnt = by[c][l]
        cell = {'n': sum(cnt.values()), 'pats': sorted(cnt.items(), key=lambda x: (-x[1], x[0]))}
        if l in MARKED and ckey(c)[0] < 4:       # 4-mora classes: counts only, no expected reflex
            mk = marks[l].get(c)
            if mk and mk['reg']: cell['reg'] = mk['reg']
            elif mk and mk['unk']: cell['unk'] = True
        cells[l] = cell
    classes.append({'c': c, 'len': ckey(c)[0], 'n': ncls[c], 'cells': cells})

# mergers: classes of one length that share their main regular reflex
merge = {}
for L in (1, 2, 3):
    merge[L] = {}
    for l in MARKED:
        grp, unk = collections.OrderedDict(), []
        for k in classes:
            if k['len'] != L: continue
            cell = k['cells'][l]
            if cell.get('reg'):
                cnt = dict(cell['pats'])
                main = max(cell['reg'], key=lambda p: cnt.get(p, 0))
                grp.setdefault(main, []).append(k['c'])
            elif cell.get('unk'): unk.append(k['c'])
        merge[L][l] = [[p, cs] for p, cs in grp.items()] + ([['?', unk]] if unk else [])

# ---------- 2+2 compounds: the classes of the two nouns ----------
idx = collections.defaultdict(list)
for r in FULL:
    for f in [g(r, COL['kana'])] + [x.strip() for x in g(r, COL['kvar']).split('/') if x.strip()]:
        if f: idx[f].append(r)
def part(rows):
    cs = {norm_class(g(r, COL['cls']))[0] for r in rows}; cs.discard(None)
    cl = cs.pop() if len(cs) == 1 else ('several' if cs else 'none')
    return cl, g(rows[0], COL['gloss']) if rows else ''
OK = lambda c: c not in ('several', 'none')
for w in words:
    if w['tab'] != 'c': continue
    r = w['r']; m = morae(g(r, COL['kana'])); ka, kb = ''.join(m[:2]), ''.join(m[2:])
    A = [x for x in idx.get(ka, []) if x[0] != r[0]]; B = [x for x in idx.get(kb, []) if x[0] != r[0]]
    kd = (DEV[kb[0]] + kb[1:]) if kb and kb[0] in DEV else None
    Br = [x for x in idx.get(kd, []) if x[0] != r[0]] if kd else []
    c1, g1 = part(A); c2, g2 = part(B or Br)
    w['parts'] = [ka, c1, g1, kb, c2, g2, int(not B and bool(Br))]
cw = [w for w in words if w['tab'] == 'c']
cmp = {'n': len(cw), 'left': {'first': collections.Counter(w['parts'][1] for w in cw if not OK(w['parts'][1])),
                               'second': collections.Counter(w['parts'][4] for w in cw if not OK(w['parts'][4]))}}
M = collections.Counter((w['parts'][1], w['parts'][4]) for w in cw if OK(w['parts'][1]) and OK(w['parts'][4]))
mc = sorted({k for p in M for k in p}, key=ckey)
cmp['matrix'] = {'cls': mc, 'm': [[M[(x, y)] for y in mc] for x in mc]}
for side, i in (('first', 1), ('second', 4)):
    t = {}
    for l in MARKED:
        d = collections.defaultdict(collections.Counter)
        for w in cw:
            if OK(w['parts'][i]) and w['n'][l]: d[w['parts'][i]][w['n'][l]] += 1
        t[l] = {c: sorted(d[c].items(), key=lambda x: (-x[1], x[0])) for c in sorted(d, key=ckey)}
    cmp[side] = t

# ---------- write ----------
index = {'built': datetime.date.today().isoformat(),
         'lects': [{'k': 'Mg', 'name': 'Myōgi-shō', 'jp': '名義抄'}, {'k': 'Tk', 'name': 'Tōkyō', 'jp': '東京'},
                   {'k': 'Kt', 'name': 'Kyōto', 'jp': '京都'}, {'k': 'Kg', 'name': 'Kagoshima', 'jp': '鹿児島'}],
         'counts': {'filtered': len(F), 'compounds': len(C), 'classified': sum(ncls.values()), 'left': excl},
         'classes': classes, 'merge': merge, 'cmp': cmp}
WCOLS = ['id', 'kanji', 'kana', 'martin', 'gloss', 'class_raw', 'class', 'tab', 'Mg', 'Tk', 'Kt', 'Kg',
         'Mg_n', 'Tk_n', 'Kt_n', 'Kg_n', 'parts']
W = []
for w in words:
    r = w['r']
    W.append([g(r, COL['id']), g(r, COL['kanji']), g(r, COL['kana']), g(r, COL['w']), g(r, COL['gloss']),
              g(r, COL['cls']), w['cls'] or '', w['tab']] + [g(r, COL[l]) for l in LECTS]
             + [w['n'][l] or '' for l in LECTS] + [w.get('parts', 0)])
import os
os.makedirs(a.out, exist_ok=True)
json.dump(index, open(os.path.join(a.out, 'index.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump({'cols': WCOLS, 'w': W}, open(os.path.join(a.out, 'words.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(f"{len(W)} words, {len(classes)} classes, {cmp['n']} compounds -> {a.out}")

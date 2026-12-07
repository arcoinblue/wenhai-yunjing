"""xoj mjun (b/): data for the accent classes page (b/classes.html), from Martin's word list.

Reads an .xlsx download of the MartinCorrected_final Google Sheet and writes
  <out>/index.json   the class grid (Myōgi-shō, Tōkyō, Kyōto, Kōchi, Kagoshima), the regular reflexes,
                     the mergers they imply, and the 2+2 compound statistics
  <out>/words.json   every word of '1-4 filtered' and '1-4 compounds 2+2' with its reflexes

Tabs used:
  '1-4 filtered', '1-4 compounds 2+2'  the words (3 header rows; Tk and Kt already in pitch notation)
  '1-4'                                the full list, to find the two nouns of a 2+2 compound
  'Class reflexes'                     the marks: a green Tk / Kt / Kg reflex cell is a regular reflex,
                                       a yellow one belongs to a class whose regular reflex is unknown

Shape of the word. A regular reflex can be impossible, or optional, for the shape a word has now
(de Boer 2010, The historical development of Japanese tone, 0.6.1.4-0.6.1.5). Such words are not
counted as exceptions: see RULES below. A reflex that has another length than the class (kugo 3.1)
is set apart as well.

  python3 -I tools/build_classes.py MartinCorrected_final.xlsx b/data/classes
  python3 -I tools/build_classes.py --from-json b/data/classes b/data/classes
The second form redoes the analysis from the built words.json and index.json (same words, same marks,
same 2+2 statistics) when the sheet has not changed; with --full <rows of the '1-4' tab as JSON> the 2+2 nouns
are matched again. The first needs openpyxl (pip install openpyxl).
"""
import sys, json, re, os, argparse, collections, datetime

ap = argparse.ArgumentParser()
ap.add_argument('--from-json', action='store_true', help='read a built data folder instead of the .xlsx')
ap.add_argument('--full', help="with --from-json: the rows of the '1-4' tab (JSON list of rows, data rows only), to redo the 2+2 matching")
ap.add_argument('--kochi', help='tools/kochi_classes.tsv (from tools/build_kochi.py): the Kōchi reflexes; with --from-json and no --kochi the built ones are kept')
ap.add_argument('xlsx'); ap.add_argument('out')
a = ap.parse_args()
if a.from_json:
    OLD = json.load(open(os.path.join(a.xlsx, 'index.json')))
    OLDW = json.load(open(os.path.join(a.xlsx, 'words.json')))
else:
    from openpyxl import load_workbook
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
LECTS = ['Mg', 'Tk', 'Kt', 'Kc', 'Kg']
MARKED = ['Tk', 'Kt', 'Kg']           # marked in the sheet; also the lects of the shape screen and the 2+2 statistics
REGL = ['Tk', 'Kt', 'Kc', 'Kg']       # lects with regular reflexes
# Kōchi (Hirayama & Ueno 2020) is not in the sheet: its reflexes come from tools/kochi_classes.tsv and its regular
# reflexes are set here. 1-mora classes are counts only (too few words); None = regular reflex unknown.
KC_REG = {'2.1': 'HH', '2.2': 'HL', '2.3': 'HL', '2.4': 'LH', '2.5': 'LF',
          '3.1': 'HHH', '3.2': None, '3.3': None, '3.4': 'HHL', '3.5a': None, '3.5b': 'HLL', '3.5x': 'HLL',
          '3.6': 'LHH', '3.7a': 'LHL', '3.7b': 'LHL', '3.7x': 'LHL'}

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
    if t in ('3.5', '3.7'): return None, 'no a / b subclass'    # 3.5 and 3.7 without a, b or a/b: left out
    if re.fullmatch(r'\d\.\d+[abx]?', t): return t, None
    if t in ('-', ''): return None, 'unclassified'
    return None, 'compound formula or several classes'

def ckey(c):
    m = re.match(r'(\d)\.(\d+)([abx]?)', c)
    return (int(m[1]), int(m[2]), m[3])

# ---------- reflexes ----------
TOK = {'Tk': re.compile(r'^[HL]+-[HL]$'), 'Kt': re.compile(r'^(?:[HLRF]+(?:-L)?|HL-HL)$'),
       'Kg': re.compile(r'^[AB]$'), 'Mg': re.compile(r'^[HLRF]+$'), 'Kc': re.compile(r'^[HLRF]+$')}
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
MKEYS = ['Tk', 'Kt', 'Kg']
if a.from_json:
    oc = {c: i for i, c in enumerate(OLDW['cols'])}
    def row_of(o):
        r = [''] * 17
        for k, src in (('id', 'id'), ('cls', 'class_raw'), ('kanji', 'kanji'), ('kana', 'kana'), ('w', 'martin'),
                       ('gloss', 'gloss'), ('Mg', 'Mg'), ('Tk', 'Tk'), ('Kt', 'Kt'), ('Kg', 'Kg')):
            r[COL[k]] = o[oc[src]]
        return r
    SRC = [(o[oc['tab']], row_of(o), o[oc['parts']]) for o in OLDW['w']]
    F = [x for x in SRC if x[0] == 'f']; C = [x for x in SRC if x[0] == 'c']
else:
    F = [('f', r, 0) for r in rows_of('1-4 filtered')]; C = [('c', r, 0) for r in rows_of('1-4 compounds 2+2')]
    FULL = rows_of('1-4')
KC = {}                                   # id -> (accent-marked kana, pattern)
if a.kochi:
    for ln in open(a.kochi).read().splitlines()[1:]:
        f = ln.split('\t')
        if len(f) >= 5: KC[f[0]] = (f[3], f[4])
elif a.from_json and 'Kc' in oc:
    KC = {o[oc['id']]: (o[oc['Kc']], o[oc['Kc_n']]) for o in OLDW['w'] if o[oc['Kc_n']]}
words, excl = [], collections.Counter()
for tab, r, parts in F + C:
    c, why = norm_class(g(r, COL['cls']))
    if why: excl[why] += 1
    kc = KC.get(g(r, COL['id']), ('', ''))
    w = dict(r=r, tab=tab, cls=c, kc=kc[0], n={l: (kc[1] or None) if l == 'Kc' else norm_reflex(g(r, COL[l]), l) for l in LECTS})
    if parts: w['parts'] = parts
    words.append(w)

# marks: a green Tk / Kt / Kg reflex cell of 'Class reflexes' is a regular reflex, a yellow one an unknown
marks = {l: collections.defaultdict(lambda: {'reg': [], 'unk': False}) for l in REGL}
for c, p in KC_REG.items():
    if p: marks['Kc'][c]['reg'] = [p]
    else: marks['Kc'][c]['unk'] = True
if a.from_json:
    for k in OLD['classes']:
        for l in MARKED:
            cell = k['cells'][l]
            if cell.get('reg'): marks[l][k['c']]['reg'] = list(cell['reg'])
            elif cell.get('unk'): marks[l][k['c']]['unk'] = True
else:
    ws = wb['Class reflexes']
    def colour(cell):
        f = cell.fill
        if not f or f.fill_type != 'solid': return None
        rgb = str(f.fgColor.rgb or '')[-6:].upper()
        return {'00FF00': 'reg', 'FFFF00': 'unk'}.get(rgb)
    for row in ws.iter_rows(min_row=5):
        for bi, l in enumerate(MARKED):
            c0 = bi * 5
            if len(row) <= c0 + 1: continue
            cl, pat = sval(row[c0].value), sval(row[c0 + 1].value)
            if not cl or not pat: continue
            m = colour(row[c0 + 1])
            if m == 'reg': marks[l][cl]['reg'].append(pat)
            elif m == 'unk': marks[l][cl]['unk'] = True

# ---------- shape of the word ----------
# Kana -> morae, and for each mora whether it is dependent (the second half of a long syllable) or devoiceable.
ROWS = {'a': 'あかさたなはまやらわがざだばぱゃぁ', 'i': 'いきしちにひみりぎじぢびぴぃゐ', 'u': 'うくすつぬふむゆるぐずづぶぷゅぅ',
        'e': 'えけせてねへめれげぜでべぺぇゑ', 'o': 'おこそとのほもよろをごぞどぼぽょぉ'}
VOW = {ch: v for v, s in ROWS.items() for ch in s}
VOICELESS = set('かきくけこさしすせそたちつてとはひふへほぱぴぷぺぽ')
def dependent(ms, i):
    """'N' moraic nasal, 'Q' first half of a geminate, 'long' second half of a long vowel,
    'Vi' i closing a diphthong (ai oi ui ei); '' a mora that is a syllable of its own (also the e of ie, the o of sao)."""
    if i == 0: return ''
    m, p = ms[i], VOW.get(ms[i - 1][-1])
    if m == 'ん': return 'N'
    if m == 'っ': return 'Q'
    if m == 'ー': return 'long'
    if m == 'い': return 'long' if p == 'i' else 'Vi' if p else ''
    if m == 'う' and p in ('o', 'u'): return 'long'
    if m in 'あえお' and p == VOW[m]: return 'long'
    return ''
def devoiced(ms, i):
    """A close vowel between voiceless consonants (ti of titi, hi of hitotu)."""
    m = ms[i]
    return i + 1 < len(ms) and m[0] in VOICELESS and VOW.get(m[-1]) in ('i', 'u') and (ms[i + 1][0] in VOICELESS or ms[i + 1] == 'っ')
def hiatus(ms, i):
    """An open vowel after another vowel (the e of ie, the o of sao): not a diphthong, the control of the dependent morae."""
    return i > 0 and ms[i] in 'あえお' and not dependent(ms, i) and ms[i - 1] != 'ん' and ms[i - 1] != 'っ'

# Tōkyō patterns <-> the mora that carries the accent (0 = unaccented)
def tk_kernel(p):
    w, t = p.split('-')
    return 0 if t == 'H' else len(w) - w[::-1].index('H')
def tk_pattern(n, k):
    if not k: return 'L' + 'H' * (n - 1) + '-H'
    return ('H' if k == 1 else 'L' + 'H' * (k - 1)) + 'L' * (n - k) + '-L'

# A rule gives, for a word and one regular pattern, the pattern(s) that the shape of the word turns it into.
def rule_dep(ms, p):
    k, out = tk_kernel(p), []
    while k >= 2 and dependent(ms, k - 1):       # the accent falls back to the head of the syllable
        k -= 1; out.append(tk_pattern(len(ms), k))
    return out
def rule_dev(ms, p):
    if tk_kernel(p) == 1 and len(ms) > 1 and devoiced(ms, 0) and not dependent(ms, 1): return [tk_pattern(len(ms), 2)]
    return []
RULES = [
    dict(id='dep', lect='Tk', fn=rule_dep, title='Accent on the second half of a long syllable',
         text='In Tōkyō the second half of a long syllable (the i of ai, oi, ui and ei, the second half of a long vowel, '
              'the moraic nasal, the first half of a geminate) cannot carry the accent. Where the regular reflex of the class '
              'puts the accent on such a mora, it is found one mora earlier: kai (< kafi, 2.3) is HL-L, not LH-L, and '
              'sakai (3.4) is LHL-L, not LHH-L. Vowel sequences that end in an open vowel (ie, sao, sio) '
              'are two syllables and are not covered by the rule; they are counted beside it for comparison.',
         src='De Boer 2010, 0.6.1.4 (pp. 25-26) and 0.6.1.5; Kindaichi 1943: 24.'),
    dict(id='dev', lect='Tk', fn=rule_dev, title='Accent on a devoiced first mora',
         text='In Tōkyō a close vowel between voiceless consonants is devoiced. Where the regular reflex of the class puts '
              'the accent on a devoiced first mora, the accent is found on the second mora instead: titi (2.4) is LH-L beside '
              'HL-L, hitotu (3.7b) is LHL-L, not HLL-L. The shift is not obligatory, so both patterns count as expected.',
         src='De Boer 2010, 0.6.1.5 (p. 28); Martin 1952: 14.'),
]
def rule_hhl(ms, p): return ['HHL'] if p == 'HLL' else []
RULES.append(dict(id='hhl', lect='Kt', fn=rule_hhl, plain=True, title='Older HHL for HLL',
     text='After the 17th century Kyōto moved the accent of three-mora words with a high beginning from the second mora to '
          'the first: HHL became HLL, and 3.3, 3.4 and 3.5 fell together. HHL is the older form of the regular HLL, still '
          'given for some words, often by one of the two sources only. This rule does not depend on the shape of the word.',
     src='De Boer 2010, 1.3 (pp. 41-42) and 4.5 (pp. 118-119); Bumō-ki (1687) has the older stage.'))
RULE = {r['id']: r for r in RULES}

# Classes that are defined by the reflex they are scored on: the share of regular words is partly true by construction.
BYDEF = {'Tk': {c: 'The a / b subclasses are set up from the Tōkyō reflex itself (unaccented or accented), so this share is partly true by construction (de Boer 2010, 1.3.3 and 8.1).'
                for c in ('3.5a', '3.5b', '3.7a', '3.7b')},
         'Kt': {'2.5': 'Most words are put in 2.5 because of their Kyōto reflex, so this share is partly true by construction (de Boer 2010, 1.3.2).'}}

def plen(p, l):
    """Morae of a pattern; None for Kagoshima A / B."""
    if l == 'Kg': return None
    if l == 'Kt' and p == 'HL-HL': return 4
    return len(p.split('-')[0])
def singles(reg): return [p for p in reg if ' / ' not in p]
def judge(w, l, v=None):
    """-> (state, rule id). v: judge this pattern instead of the cell (one source of a Kyōto cell). States: reg, cond (the regular reflex as the shape of the word allows it), var (variants,
    one of them regular or cond), irr, unk (no regular reflex set), odd (the reflex has another length than the class)."""
    v, c = v or w['n'][l], w['cls']
    if not v or not c: return ('', '')
    L = ckey(c)[0]
    vs = v.split(' / ')
    if any(plen(p, l) not in (None, L) for p in vs): return ('odd', '')
    mk = marks[l].get(c) if l in REGL and L < 4 else None
    reg = mk['reg'] if mk and mk['reg'] else None
    if not reg: return ('unk', '')
    if v in reg: return ('reg', '')
    r1 = set(singles(reg)); cond = {}
    if len(w['ms']) == L:
        for r in RULES:
            if r['lect'] != l: continue
            for p in r1:
                for q in r['fn'](w['ms'], p):
                    if q not in r1: cond.setdefault(q, r['id'])
    hit = [p for p in vs if p in cond]
    if all(p in r1 or p in cond for p in vs): return ('cond', cond[hit[0]]) if hit else ('reg', '')
    if hit: return ('var', cond[hit[0]])
    if any(p in r1 for p in vs): return ('var', '')
    return ('irr', '')
# Kyōto cells where the two sources are given apart: [U] Umegaki (NKD), [H] Hirayama 1960
SRCN = {'U': 'Umegaki', 'H': 'Hirayama'}
def kt_sources(raw):
    """'_HHH_[H]\\/HLL[U]' -> {'H': 'HHH', 'U': 'HLL'}; None unless every variant has one of the two tags and both occur."""
    out = {}
    for part in re.split(r'\\/', raw):
        m = re.findall(r'\[(U|H)\]', part)
        v = norm_reflex(part, 'Kt')
        if len(m) != 1 or not v or ' / ' in v or m[0] in out: return None
        out[m[0]] = v
    return out if len(out) == 2 else None
for w in words:
    w['ms'] = morae(g(w['r'], COL['kana']))
    w['st'] = {}; w['why'] = {}
    for l in LECTS: w['st'][l], w['why'][l] = judge(w, l)
    w['src'] = kt_sources(g(w['r'], COL['Kt'])) if w['cls'] else None
    if w['src']: w['srcst'] = {k: judge(w, 'Kt', v)[0] for k, v in w['src'].items()}

# ---------- class grid ----------
by = collections.defaultdict(lambda: {l: collections.Counter() for l in LECTS})
tally = collections.defaultdict(lambda: {l: collections.Counter() for l in LECTS})
condp = collections.defaultdict(lambda: {l: collections.Counter() for l in LECTS})
ncls = collections.Counter()
for w in words:
    if not w['cls']: continue
    ncls[w['cls']] += 1
    for l in LECTS:
        st = w['st'][l]
        if not st: continue
        tally[w['cls']][l][st] += 1
        if st == 'odd': continue                  # another length than the class: kept out of the patterns
        by[w['cls']][l][w['n'][l]] += 1
        if st == 'cond': condp[w['cls']][l][w['n'][l]] += 1
classes = []
for c in sorted(ncls, key=ckey):
    cells = {}
    for l in LECTS:
        cnt = by[c][l]
        cell = {'n': sum(cnt.values()), 'pats': sorted(cnt.items(), key=lambda x: (-x[1], x[0]))}
        if l in REGL and ckey(c)[0] < 4:       # 4-mora classes: counts only, no expected reflex
            mk = marks[l].get(c)
            if mk and mk['reg']:
                cell['reg'] = mk['reg']
                cell['s'] = [tally[c][l][k] for k in ('reg', 'cond', 'var', 'irr')]
                if condp[c][l]: cell['cp'] = dict(condp[c][l])
            elif mk and mk['unk']: cell['unk'] = True
        if tally[c][l]['odd']: cell['odd'] = tally[c][l]['odd']
        if l == 'Kt' and cell.get('reg'):
            # by source: a cell without tags counts for both; d = [cells where they differ, U regular only, H regular only]
            ok = lambda s: s in ('reg', 'cond')
            ws_ = [w for w in words if w['cls'] == c and w['st'][l] not in ('', 'odd')]
            both = [w for w in ws_ if w.get('src') and w['src']['U'] != w['src']['H']]
            if both:
                cell['src'] = {k: sum(ok(w['srcst'][k]) if w in both else ok(w['st'][l]) for w in ws_) for k in 'UH'}
                cell['src']['d'] = [len(both), sum(ok(w['srcst']['U']) and not ok(w['srcst']['H']) for w in both),
                                    sum(ok(w['srcst']['H']) and not ok(w['srcst']['U']) for w in both)]
        if c in BYDEF.get(l, {}) and cell.get('reg'): cell['bydef'] = BYDEF[l][c]
        cells[l] = cell
    classes.append({'c': c, 'len': ckey(c)[0], 'n': ncls[c], 'cells': cells})

# mergers: classes of one length that share their main regular reflex
merge = {}
for L in (1, 2, 3):
    merge[L] = {}
    for l in REGL:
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

# ---------- shape effects: what each rule explains, and a screen of the other environments ----------
def share(cnt): n = sum(cnt.values()); return [cnt['reg'], cnt['cond'], cnt['var'], cnt['irr'], n]
shape = []
for r in RULES:
    l = r['lect']; rows = []; ids = []
    if r.get('plain'):
        ids = [g(w['r'], COL['id']) for w in words if w['tab'] == 'f' and w['why'][l] == r['id']]
        shape.append({'id': r['id'], 'lect': l, 'title': r['title'], 'text': r['text'], 'src': r['src'], 'rows': [], 'ids': ids, 'plain': 1})
        continue
    for k in classes:
        c = k['c']; reg = k['cells'][l].get('reg')
        if not reg: continue
        env, rest, ctrl = collections.Counter(), collections.Counter(), collections.Counter()
        for w in words:
            if w['cls'] != c or w['tab'] != 'f' or w['st'][l] in ('', 'odd', 'unk'): continue
            inenv = len(w['ms']) == k['len'] and any(r['fn'](w['ms'], p) for p in singles(reg))
            if inenv:
                # reg / cond as judged; a variant counts as var only if it has the shifted pattern
                st = w['st'][l]
                env['cond' if st == 'cond' else 'var' if st == 'var' and w['why'][l] == r['id'] else 'reg' if st == 'reg' else 'irr'] += 1
                ids.append(g(w['r'], COL['id']))
            else:
                rest[w['st'][l]] += 1
                if r['id'] == 'dep' and len(w['ms']) == k['len'] and any(
                        tk_kernel(p) >= 2 and hiatus(w['ms'], tk_kernel(p) - 1) for p in singles(reg)):
                    ctrl[w['st'][l]] += 1
        if env:
            rows.append({'c': c, 'env': share(env), 'rest': share(rest)})
            if ctrl: rows[-1]['ctrl'] = share(ctrl)
    shape.append({'id': r['id'], 'lect': l, 'title': r['title'], 'text': r['text'], 'src': r['src'], 'rows': rows, 'ids': ids})

# Screen: for each environment and lect, the words that are not regular against the number expected from the
# other words of the same classes. A count far from the expected one is a shape effect that is not explained yet.
ENVS = [('dep-last', 'last mora is the second half of a long syllable', lambda ms: len(ms) > 1 and bool(dependent(ms, len(ms) - 1))),
        ('dep-mid', 'a middle mora is the second half of a long syllable', lambda ms: any(dependent(ms, i) for i in range(1, len(ms) - 1))),
        ('dev-first', 'first mora devoiced', lambda ms: devoiced(ms, 0)),
        ('dev-last', 'last mora: close vowel after a voiceless consonant', lambda ms: len(ms) > 1 and ms[-1][0] in VOICELESS and VOW.get(ms[-1][-1]) in ('i', 'u')),
        ('close-last', 'last mora has a close vowel (i, u)', lambda ms: len(ms) > 1 and VOW.get(ms[-1][-1]) in ('i', 'u') and not dependent(ms, len(ms) - 1)),
        ('v-init', 'word begins with a vowel', lambda ms: ms[0] in 'あいうえお')]
screen = []
for eid, etitle, efn in ENVS:
    row = {'id': eid, 't': etitle, 'l': {}}
    for l in MARKED:
        n = obs = raw = 0; exp = 0.0
        for k in classes:
            if not k['cells'][l].get('reg'): continue
            ins = outs = iirr = oirr = icond = 0
            for w in words:
                if w['cls'] != k['c'] or w['tab'] != 'f' or w['st'][l] in ('', 'odd', 'unk') or len(w['ms']) != k['len']: continue
                bad = w['st'][l] in ('irr', 'var')
                if efn(w['ms']): ins += 1; iirr += bad; icond += w['st'][l] == 'cond'
                else: outs += 1; oirr += bad
            if ins and outs: n += ins; obs += iirr; raw += iirr + icond; exp += ins * oirr / outs
        row['l'][l] = [n, obs, round(exp, 1), raw]   # words, not regular, expected, not regular before the rules
    screen.append(row)

# ---------- 2+2 compounds: the classes of the two nouns ----------
# A noun of the compound is a headword of the full list with the same kana (the second may match with rendaku).
# Kana alone finds homophones (harusame: same 'shark'), so a headword counts only when it is checked:
#   k  its kanji is the first / last kanji of the compound (variant characters folded), or
#   g  a word of its gloss is in the compound's gloss, when no kanji agrees.
# Headwords found but not checked give 'unverified'; these compounds are left out of the statistics.
ITAI = {'娵': '嫁', '蟬': '蝉', '舟': '船', '鉾': '矛', '頰': '頬', '壷': '壺', '鷄': '鶏', '嶋': '島', '嶌': '島', '邊': '辺', '邉': '辺', '濱': '浜', '澤': '沢',
        '櫻': '桜', '龜': '亀', '稻': '稲', '國': '国', '眞': '真', '黑': '黒', '靑': '青', '餠': '餅', '繩': '縄', '麥': '麦', '髮': '髪', '齒': '歯', '莖': '茎',
        '蟲': '虫', '聲': '声', '鹽': '塩', '藏': '蔵', '瀧': '滝', '燈': '灯', '嶽': '岳', '峯': '峰', '嶺': '峰', '菓': '果', '杜': '森', '苧': '麻', '羽根': '羽'}
KJ = r'㐀-鿿豈-﫿々'
def nk(s): return ''.join(ITAI.get(c, c) for c in s)
def cores(kanji):
    """the kanji spellings of a headword, without okurigana: '合い' -> '合', '泡・淡' -> '泡', '淡'"""
    out = []
    for v in re.split(r'[・／/,、\s]+', kanji or ''):
        m = re.match(f'[{KJ}]+', v)
        if m: out.append(nk(m.group(0)))
    return out
STOP = set('''with from that this than then when where which what kind sort some other also used made like such into over under very much many more most only just being have make makes thing things something someone person people place time times small little large great part parts piece one\'s ones'''.split())
def toks(gl):
    gl = re.sub(r'\([^)]*=[^)]*\)|/[^/]*/', ' ', gl.lower())
    return {t for t in re.findall(r'[a-z]{4,}', gl) if t not in STOP}
def gl_ok(part_gloss, word_gloss):
    wt = re.findall(r'[a-z]+', word_gloss.lower())
    for t in toks(part_gloss):
        stem = t[:-1] if t.endswith('s') and len(t) > 4 else t
        if any(x == t or x.startswith(stem) and len(x) - len(stem) <= 3 for x in wt): return True
    return False

def match(word, idx):
    """word: dict(id, kanji, kana4 as [ka, kb], gloss); idx: kana -> [dict(id, kanji, gloss, cls_raw)]
    -> [ka, c1, g1, kb, c2, g2, rendaku, how1, how2]; how: k kanji, g gloss, '' not checked"""
    ka, kb = word['ka'], word['kb']; K = nk(word['kanji'] or ''); Kc = re.sub(f'[^{KJ}]+$', '', K)
    has_kj = bool(re.search(f'[{KJ}]', K))
    A = [x for x in idx.get(ka, []) if x['id'] != word['id']]
    B = [x for x in idx.get(kb, []) if x['id'] != word['id']]
    kd = (DEV[kb[0]] + kb[1:]) if kb and kb[0] in DEV else None
    rd = 0
    if not B and kd:
        B = [x for x in idx.get(kd, []) if x['id'] != word['id']]; rd = int(bool(B))
    def pick(C, side):
        if not C: return 'none', '', ''
        kv = []
        if has_kj:
            for x in C:
                for c in cores(x['kanji']):
                    if side == 0 and K.startswith(c) and len(K) > len(c): kv.append(x); break
                    if side == 1 and (Kc.endswith(c) and len(Kc) > len(c) or Kc.endswith('々') and Kc[:-1] == c): kv.append(x); break
        how = 'k'
        S = kv
        if not S:
            S = [x for x in C if x['gloss'] and gl_ok(x['gloss'], word['gloss'])]; how = 'g'
        if not S: return 'unverified', C[0]['gloss'], ''
        cs = {norm_class(x['cls_raw'])[0] for x in S}; cs.discard(None)
        cl = cs.pop() if len(cs) == 1 else ('several' if cs else 'none')
        best = next((x for x in S if norm_class(x['cls_raw'])[0] == cl), S[0])
        return cl, (best['kanji'] + ' ' if best['kanji'] else '') + best['gloss'], how
    c1, g1, h1 = pick(A, 0); c2, g2, h2 = pick(B, 1)
    return [ka, c1, g1, kb, c2, g2, rd, h1, h2]

FULLROWS = None
if not a.from_json: FULLROWS = FULL
elif a.full: FULLROWS = [[sval(x) for x in r] for r in json.load(open(a.full)) if r]
if FULLROWS is None:
    cmp = OLD['cmp']
else:
    idx = collections.defaultdict(list)
    for r in FULLROWS:
        e = dict(id=g(r, COL['id']), kanji=g(r, COL['kanji']), gloss=g(r, COL['gloss']), cls_raw=g(r, COL['cls']))
        for f in [g(r, COL['kana'])] + [x.strip() for x in g(r, COL['kvar']).split('/') if x.strip()]:
            if f: idx[f].append(e)
    OK = lambda c: c not in ('several', 'none', 'unverified')
    for w in words:
        if w['tab'] != 'c': continue
        r = w['r']; m = morae(g(r, COL['kana']))
        w['parts'] = match(dict(id=r[0], kanji=g(r, COL['kanji']), gloss=g(r, COL['gloss']), ka=''.join(m[:2]), kb=''.join(m[2:])), idx)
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
                   {'k': 'Kt', 'name': 'Kyōto', 'jp': '京都'}, {'k': 'Kc', 'name': 'Kōchi', 'jp': '高知'},
                   {'k': 'Kg', 'name': 'Kagoshima', 'jp': '鹿児島'}],
         'regl': REGL, 'kochi': sum(1 for w in words if w['n']['Kc']),
         'counts': {'filtered': len(F), 'compounds': len(C), 'classified': sum(ncls.values()), 'left': excl},
         'classes': classes, 'merge': merge, 'shape': shape, 'screen': screen, 'sources': SRCN, 'cmp': cmp}
WCOLS = ['id', 'kanji', 'kana', 'martin', 'gloss', 'class_raw', 'class', 'tab'] + LECTS + [l + '_n' for l in LECTS] + ['parts'] + [l + '_s' for l in LECTS] + ['why', 'Kt_src']
W = []
for w in words:
    r = w['r']
    W.append([g(r, COL['id']), g(r, COL['kanji']), g(r, COL['kana']), g(r, COL['w']), g(r, COL['gloss']),
              g(r, COL['cls']), w['cls'] or '', w['tab']] + [w['kc'] if l == 'Kc' else g(r, COL[l]) for l in LECTS]
             + [w['n'][l] or '' for l in LECTS] + [w.get('parts', 0)] + [w['st'][l] for l in LECTS]
             + [' '.join(f'{l}:{w["why"][l]}' for l in LECTS if w['why'][l]),
                ' '.join(f'{k}:{w["src"][k]}:{w["srcst"][k]}' for k in 'UH') if w.get('src') else ''])
os.makedirs(a.out, exist_ok=True)
json.dump(index, open(os.path.join(a.out, 'index.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump({'cols': WCOLS, 'w': W}, open(os.path.join(a.out, 'words.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(f"{len(W)} words, {len(classes)} classes, {cmp['n']} compounds -> {a.out}")

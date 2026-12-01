#!/usr/bin/env python3
"""Build the Manchu data of side C (c/data/mnc/) for the Manchu writer / parser (c/manchu.html).

Sources (not in the repository; give their paths):
  --stardict  manju.idx + manju.dict   a Manchu-Korean dictionary in StarDict form (headwords in v/x romanization:
                                       v = ū, x = š, Z = ž), ~40,600 entries
  --qwj       清文鑑合集.mdx            the 清文鑑 collection (MDict; needs `pip install readmdict python-lzo`):
                                       大清全書 1683, 満蒙文鑑 1717, 増訂清文鑑 1771, 三合切音 1780,
                                       五體清文鑑 ~1796, 蒙文倒綱 1851, 蒙文總彙 1891

What is taken from 清文鑑合集 (only the Manchu side; Mongolian and Tibetan are left out):
  - each book's Chinese equivalent of a headword (and the Japanese gloss of 五體清文鑑),
  - the monolingual Manchu definition of 増訂清文鑑 (the 満蒙文鑑 Manchu definitions in this mdx are one repeated
    string, so they are skipped),
  - the page reference of each book.
Corrections in square brackets (word[š:original], [!], [?]) are dropped: the corrected reading is kept.

Output (c/data/mnc/):
  lex.json     every headword with a short Korean gloss, a short Chinese equivalent, and the morphology notes
               the Korean dictionary gives (perfect in -ka/-ke/-ngka…, imperfect participle in -ndere…, irregular
               imperatives, inflected forms and plurals that are headwords of their own)
  ent/<x>.json the full entries, by first letter, loaded when an entry is opened
"""
import argparse, json, os, re, struct, collections

def mol(s):
    """v/x romanization of the Korean dictionary -> Möllendorff"""
    return s.replace('v', 'ū').replace('x', 'š').replace('Z', 'ž')

def mol_text(t):
    """v/x romanization inside the Korean text -> Möllendorff, leaving (mong. …), (lat. …), (chin. …) alone"""
    keep = []
    def hold(m): keep.append(m.group(0)); return '\x00%d\x00' % (len(keep) - 1)
    t = re.sub(r'\((?:mong|lat|chin|skt|tib|sans|uig|pers|arab|turk|kor|jap|eng|russ?)\.[^)]*\)', hold, t)
    t = re.sub(r"(?<![A-Za-z])[a-zvx'][a-zvxZ']*(?![A-Za-z])", lambda m: mol(m.group(0)), t)
    return re.sub(r'\x00(\d+)\x00', lambda m: keep[int(m.group(1))], t)

def read_stardict(idx, dct):
    d = open(idx, 'rb').read(); body = open(dct, 'rb').read()
    out, i = [], 0
    while i < len(d):
        j = d.index(b'\0', i); w = d[i:j].decode()
        off, sz = struct.unpack('>II', d[j + 1:j + 9]); i = j + 9
        html = body[off:off + sz].decode()
        t = html.split('<br>\n', 1)[-1]
        t = re.sub(r'<br\s*/?>', ' ', t); t = re.sub(r'<[^>]+>', '', t)
        t = re.sub(r'\s+', ' ', t).strip()
        # an example sentence cut at its first comma: the key holds the first words, the body the rest
        m = re.match(r"^([a-zvxZ'][a-zvxZ' ,.!?:;]*?)\s*(?=[^\x00-\x7F]|\[|\(|$)", t)
        if m and m.group(1).strip(' ,'):
            w = w + ', ' + m.group(1).strip(' ,')
            t = t[m.end():].strip()
        out.append((w, mol_text(t)))
    return out

def glosses_only(t):
    """the Korean entry without its explanations: every (…) that opens a sense or follows a space goes
    (encyclopedic notes, usage notes, inflection notes, etymologies); a (…) written onto a word stays: 정과(正果)"""
    out, i, n = [], 0, len(t)
    while i < n:
        ch = t[i]
        if ch in '(（' and (i == 0 or t[i - 1].isspace() or t[i - 1] in '.,;'):
            d = 0
            while i < n:
                if t[i] in '(（': d += 1
                elif t[i] in ')）':
                    d -= 1
                    if d == 0: break
                i += 1
            i += 1
            continue
        out.append(ch); i += 1
    g = re.sub(r'\s+([,.;])', r'\1', re.sub(r'[ \t]+', ' ', ''.join(out))).strip(' ,;')
    return g if re.search(r'[^\s\d.❶-❿\[\]]', g) else t

def ko_short(t):
    s = re.sub(r'^[❶-❿]\s*', '', t)
    while True:                                  # leading notes: (giyan+akv), (mong. …), [아문] …, 1.
        m = re.match(r'^\s*(\([^)]*\)|\[[^\]]*\]|1\.)\s*', s)
        if not m or re.match(r'^\[(의성어|의태어)\]', m.group(1)): break
        s = s[m.end():]
    s = re.split(r'\s\d+\.\s', s)[0]
    s = re.split(r'\s[❶-❿]', s)[0].strip(' ,.;')
    if len(s) > 42:
        acc = ''
        for p in re.split(r'(?<=[,.])\s', s):
            if len(acc) + len(p) > 42 and acc: break
            acc += (' ' if acc else '') + p
        s = acc.strip(' ,.;')
    s = re.sub(r'\s*\((?:[^()]*?(?:명령형|완료형|불완료|어근|어간|-[a-z]+)[^()]*)\)', '', s).strip(' ,.;')
    s = re.sub(r'^→\s*([a-zūšvx]+)\s*하부항목$', r'→ \1', s)
    if not s:                                    # only a note: show the note
        m = re.match(r'^\s*\(([^)]*)\)', t)
        s = m.group(1) if m else t[:42]
    return s

LABELS = [  # Korean names of forms in the dictionary -> labels of the parser
    ('완료부정형', 'NEG.PERF'), ('완료종지 가정형', 'PAST.COND'), ('완료종지형', 'PAST'), ('완료연용형', 'PERF.CONV'),
    ('완료의문형', 'PERF.INT'), ('완료형', 'PERF'), ('불완료 동사형', 'IMPF.PART'), ('불완료 관형', 'IMPF.PART'),
    ('불완료관형', 'IMPF.PART'), ('불완료형', 'IMPF.PART'), ('미완료형', 'IMPF.PART'), ('관형', 'IMPF.PART'),
    ('명령형', 'IMP'), ('명형', 'IMP'), ('부정형', 'NEG'), ('희망형', 'OPT'), ('조건형', 'COND'), ('가정형', 'COND'),
    ('의문형', 'INT'), ('연결형', 'IMPF.CONV'), ('과거형', 'PAST'), ('청유형', 'IMP'), ('의지형', 'OPT'),
    ('감탄형', 'EXCL'), ('복수형', 'PL'), ('피·사동형', 'PASS/CAUS'), ('사동형', 'CAUS'), ('사역형', 'CAUS'),
    ('피동형', 'PASS'), ('수동형', 'PASS'), ('여성형', 'FEM'), ('변형', 'VAR'),
]

def morph_notes(w, t):
    """What the Korean dictionary says of a word's inflection."""
    m = {}
    head = t[:160]
    for par in re.findall(r'\(([^)]*)\)', head):
        if '사동' in par or '피동' in par: continue
        for suf in re.findall(r'-\s*([a-zūšvx]+)', par):
            suf = mol(suf)
            if suf in ('ha', 'he', 'ho', 'ka', 'ke', 'ko', 'ngka', 'ngke', 'ngko'): m.setdefault('perf', []).append(suf)
            elif suf in ('pi', 'mpi'): m.setdefault('pconv', []).append(suf)
            elif re.fullmatch(r'n?d[aeo]r[aeo]|tere|re|ra|ro', suf): m.setdefault('impf', []).append(suf)
        for k, rx in (('imp', r'명령형(?:은|:)?\s*([a-zvx, ]+)'), ('ipart', r'불완료(?: 동사)?형:?\s*([a-zūšvx]+)'),
                      ('pform', r'(?<!불)완료형:?\s*([a-zūšvx]+)'), ('stem', r'(?:어근|어간):?\s*([a-zūšvx]+)')):
            r = re.search(rx, par)
            if r: m[k] = [mol(x.strip()) for x in r.group(1).split(',') if x.strip()]
    for k in list(m):
        if isinstance(m[k], list): m[k] = list(dict.fromkeys(m[k]))
    of = []   # "(arambi의 완료형)": this headword is a form of another
    for r in re.finditer(r'\(([a-zūšžvxZ\' ]+?)\s*(?:❶|❷|❸)?\s*의\s*([가-힣·\s]+?형)', head):
        lab = next((l for k, l in LABELS if r.group(2).strip().endswith(k)), None)
        if lab: of.append([mol(r.group(1).strip()), lab])
    if of: m['of'] = of
    seg = re.match(r'^\s*(?:[❶-❿]\s*)?(?:\d\.\s*)?\(([a-zūšvx]+(?:\s*\+\s*[a-zūšvx]+)+)\)', t)
    if seg: m['seg'] = mol(re.sub(r'\s+', '', seg.group(1)))
    return m

def read_qwj(path):
    from readmdict import MDX
    BOOK = {'大清全書': 'dq', '満蒙文鑑': 'mm', '増訂清文鑑': 'zd', '三合切音': 'sh', '五體清文鑑': 'wt', '蒙文倒綱': 'dg', '蒙文總彙': 'zh'}
    clean = lambda s: re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', '', re.sub(r'<[^>]+>', '', s))).strip()
    out = collections.defaultdict(lambda: collections.defaultdict(lambda: {'cn': [], 'jp': [], 'def': [], 'pg': []}))
    seen = set()
    for k, v in MDX(path).items():
        h = v.decode()
        if 'mncQwjTablinks' not in h or h in seen: continue
        seen.add(h)
        btn = dict(re.findall(r"qwjOpenBook\(event, '([^']+)'\)\"[^>]*>([^<（]+)", h))
        parts = re.split(r'<div id="(mnc-[A-Za-z0-9]{3}-Content)" class="mncQwjTabContent">', h)
        for i in range(1, len(parts), 2):
            book = BOOK.get(btn.get(parts[i], '').strip())
            if not book: continue
            blocks = re.split(r'<div (?:id="mnc-[a-z]+-([^"]+)" )?class="(?:mncTextContent )?gloss">', parts[i + 1])
            for j in range(1, len(blocks), 2):
                pg, g = blocks[j], blocks[j + 1]
                lats = [clean(x) for x in re.findall(r'<div class="mnclat">(.*?)</div>', g)]
                if not lats: continue
                cns = [clean(x).strip('｡。') for x in re.findall(r'<span class="cn">(.*?)</span></div>', g)]
                jps = [clean(x) for x in re.findall(r'<span class="jp">(.*?)</span></div>', g)]
                hw = re.sub(r'-(?=i\b)', ' ', lats[0]).replace('ž', 'ž').strip()
                hw = re.sub(r'\s+', ' ', hw.lower())
                if ',' in hw or not re.fullmatch(r"[a-zūšž' ]+", hw): continue     # lists of words, sentences
                rec = out[hw][book]
                rec['cn'] += [c for c in cns if c and c not in rec['cn']]
                rec['jp'] += [c for c in jps if c and c not in rec['jp']]
                if book == 'zd':          # headword, definition, headword, definition…
                    for d in lats[1::2]:
                        if d and d not in rec['def']: rec['def'].append(d)
                if pg and book != 'zd':
                    p = re.sub(r'^[a-z]+-', '', pg)
                    if p not in rec['pg']: rec['pg'].append(p)
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--idx', required=True); ap.add_argument('--dict', required=True)
    ap.add_argument('--qwj', required=True); ap.add_argument('--out', default=os.path.join(os.path.dirname(__file__), '..', 'data', 'mnc'))
    a = ap.parse_args()
    ko = collections.defaultdict(list); notes = {}
    for w, t in read_stardict(a.idx, a.dict):
        hw = mol(w).lower() if not re.search(r'[A-Z]', w.replace('Z', '')) else mol(w)
        ko[hw].append(glosses_only(t))
        n = morph_notes(w, t)
        if n:
            old = notes.setdefault(hw, {})
            for k, v in n.items():
                if isinstance(v, list): old[k] = old.get(k, []) + [x for x in v if x not in old.get(k, [])]
                else: old.setdefault(k, v)
    q = read_qwj(a.qwj)
    ORDER = ['zd', 'wt', 'sh', 'dq', 'zh', 'dg', 'mm']
    words = sorted(set(ko) | set(q))
    lex = []
    ent = collections.defaultdict(dict)
    for w in words:
        kos = ko.get(w, [])
        k1 = ko_short(kos[0]) if kos else ''
        qq = q.get(w, {})
        cn = next((qq[b]['cn'][0] for b in ORDER if b in qq and qq[b]['cn']), '')
        row = [w, k1, cn]
        if w in notes: row.append(notes[w])
        lex.append(row)
        e = {}
        if kos: e['ko'] = kos
        if qq: e['q'] = {b: {k: v for k, v in qq[b].items() if v} for b in ORDER if b in qq}
        letter = re.sub(r'[^a-z]', '', w[:1].replace('ū', 'u').replace('š', 's').replace('ž', 'z')) or '_'
        ent[letter][w] = e
    os.makedirs(os.path.join(a.out, 'ent'), exist_ok=True)
    json.dump({'v': 1, 'w': lex}, open(os.path.join(a.out, 'lex.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    for l, d in ent.items():
        json.dump(d, open(os.path.join(a.out, 'ent', l + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(lex), 'headwords;', sum(1 for r in lex if r[1]), 'with Korean;', sum(1 for r in lex if r[2]), 'with Chinese')

if __name__ == '__main__':
    main()

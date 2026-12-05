#!/usr/bin/env python3
"""Build c/data/jurchen-words.json, the word and grammar data of the Jurchen parser (c/jurchen.html).

Input:  c/tools/jurchen_grammar.tsv  export of Sheet3 of the site author's "Khitan" Google Sheet: the table of grammatical
                                     characters in the appendix of Jin Qizong, Nüzhenwen cidian (1984), pp. 392-400,
                                     each row with its code points
        c/tools/jurchen_index.tsv    export of Sheet4: the word index of Jin 1984 (pp. 325-391): romanization, Chinese
                                     meaning, the body pages where the word is cited, and the English meaning (column G)
        c/data/jurchen.json          the characters (built by jurchen_build.py from Sheet2)
Run from the repository root:  python3 c/tools/jurchen_words_build.py

The index gives no characters, only a romanization and the pages of the dictionary where the word is cited. Jin 1984
is ordered by character, and a word is cited under the entries of its characters, so the spelling of an index word is
recovered here by cutting its romanization into the readings of characters that have an entry on one of its pages.
Where more than one spelling fits equally well, none is taken.
"""
import csv, json, re, unicodedata, itertools, collections

chars = json.load(open('c/data/jurchen.json', encoding='utf-8'))['chars']
BYCP = {e['cp']: e for e in chars}

# ------------------------------------------------------------------ readings --------
def norm(s):
    """romanization -> comparison key: no separators, lenient on vowel marks"""
    s = unicodedata.normalize('NFC', s.lower())
    s = s.replace('ï', 'i').replace('ɛ', 'e').replace('ʼ', '').replace("'", '').replace('ˈ', '')
    s = s.replace('ɕ', 'ç').replace('ʑ', 'ʒ').replace('ŋg', 'ŋ').replace('ŋ', 'ng')
    return re.sub(r'[\s\-.·,()?]', '', s)

def variants(r):
    """'(g)an' -> {'gan', 'an'}; 'a / b' -> both"""
    out = set()
    for alt in re.split(r'\s*[/,]\s*', r):
        alt = alt.strip()
        if not alt: continue
        opt = re.findall(r'\(([^)]*)\)', alt)
        if len(opt) > 3: opt = opt[:3]
        for keep in itertools.product([0, 1], repeat=len(opt)):
            s, i = alt, 0
            def sub(m):
                nonlocal i
                v = m.group(1) if keep[i] else ''; i += 1; return v
            s = re.sub(r'\(([^)]*)\)', sub, s)
            k = norm(s)
            if k: out.add(k)
    return out

def pages_of(e):
    return {int(m) for m in re.findall(r'(\d{3})-\d\d', e.get('jin', ''))} | \
           {int(m) for m in re.findall(r'^J(\d{3})\.', ' '.join(e.get('a', [])), re.M)}

READ = {}       # cp -> set of keys
PAGES = {}      # cp -> set of Jin pages
VARS = collections.defaultdict(list)
for e in chars:
    PAGES[e['cp']] = pages_of(e)
    if e['t'] == 'V': VARS[e['of']].append(e['cp'])
    if e['t'] == 'U': continue
    ks = variants(e.get('r', '')) | {k for a in e.get('a', []) if not re.match(r'[JX]\d', a) for k in variants(a)}
    if ks and e['t'] != 'V': READ[e['cp']] = ks      # a variant is found through its main character

# ------------------------------------------------------------------ grammar (Sheet3) --------
gram = []
for r in csv.DictReader(open('c/tools/jurchen_grammar.tsv', encoding='utf-8'), delimiter='\t'):
    cps = re.findall(r'U\+([0-9A-F]{5})', r['cps'])
    if not cps or not all(c in BYCP for c in cps): continue
    g = {'cls': r['cls'].strip(), 'cat': r['cat'].strip(), 'r': r['rom'].strip(), 's': cps, 'g': r['gloss'].strip()}
    if r['form'].strip(): g['f'] = r['form'].strip()
    if r['notes'].strip(): g['n'] = r['notes'].strip()
    if r['check'].strip(): g['open'] = 1                 # still open in the sheet
    gram.append(g)

GRAMSIGN = {g['s'][0] for g in gram if len(g['s']) == 1}     # put first where a slot is open

# ------------------------------------------------------------------ index (Sheet4) --------
def clean_rom(r):
    r = r.split('、')[0]
    r = re.sub(r'\s*[（(][^)）]*[㐀-鿿][^)）]*[)）]', '', r)   # Chinese remarks in brackets
    r = re.sub(r'\.\.\.+|…', ' ', r)
    return r.strip()

BYKEY = collections.defaultdict(set)       # key -> characters read so (variants folded into their main character)
for cp, ks in READ.items():
    for k in ks: BYKEY[k].add(cp)
UNREAD = [e['cp'] for e in chars if e['t'] == 'U']
VOWELS = set('aeiouəy')

def near(c, pages):
    """does character c (or a variant of it) have an entry on one of the pages? An entry may run on to the next page."""
    ps = PAGES[c].union(*(PAGES[v] for v in VARS.get(c, ())))
    return any(p in pages or p + 1 in pages for p in ps)

def spell(rom, pages):
    """cut a romanization into characters. Returns (words, status): each word is a list of slots, each slot the list of
    characters that may stand there, best first: one where the dictionary pages leave a single choice, several where
    they do not (the text being parsed then decides), unread characters cited on the pages where no reading fits."""
    out, worst = [], 0
    for w in (w for w in re.split(r'\s+', rom) if w):
        parts = [norm(p) for p in re.split(r'[-.]', re.sub(r'[()]', '', w)) if norm(p)]
        T = ''.join(parts)
        if not T: continue
        hard = set(itertools.accumulate(len(p) for p in parts))     # a character does not run across a hyphen
        unread = [c for c in UNREAD if near(c, pages)]
        beam = {0: [((0, 0), [])]}
        def push(j, score, seq, slot, pen):
            beam.setdefault(j, []).append(((score[0] + pen, score[1] + 1), seq + [slot]))
        def slot_for(k):
            on = sorted((c for c in BYKEY[k] if near(c, pages)), key=lambda c: (c not in GRAMSIGN, c))
            if len(on) == 1: return on, 0
            if on: return on, 2
            if len(BYKEY[k]) == 1: return sorted(BYKEY[k]), 2
            return sorted(BYKEY[k], key=lambda c: (c not in GRAMSIGN, c)), 4
        for i in range(len(T)):
            for score, seq in beam.get(i, []):
                for j in range(i + 1, min(len(T), i + 8) + 1):
                    if any(i < c < j for c in hard): break
                    k = T[i:j]
                    if k in BYKEY: push(j, score, seq, *slot_for(k))
                    # the romanization writes a vowel once where two characters share it: amba-an 'amban', ali-in 'alin'
                    if i and i not in hard and T[i - 1] in VOWELS:
                        k2 = T[i - 1] + k
                        if k2 in BYKEY:
                            sl, pen = slot_for(k2); push(j, score, seq, sl, pen + 1)
                    if unread and j - i <= 4 and re.search('[aeiouəy]', k) and not seq[-1:] == [unread]:
                        push(j, score, seq, unread, 12)                  # a syllable that no read character has
            if i + 1 in beam: beam[i + 1] = sorted(beam[i + 1], key=lambda x: x[0])[:24]
        res = sorted(beam.get(len(T), []), key=lambda x: x[0])
        if not res: return None, 'none'
        (pen, n), seq = res[0]
        worst = max(worst, pen)
        out.append(seq)
    st = 'sure' if all(len(s) == 1 for w in out for s in w) else 'open'
    return out, st

words, stat, spelt = [], collections.Counter(), []
for r in csv.DictReader(open('c/tools/jurchen_index.tsv', encoding='utf-8'), delimiter='\t'):
    rom = r['rom'].strip()
    if not rom: continue
    pages = {int(p) for p in re.findall(r'\d+', r['pages'])}
    e = {'r': rom, 'cn': r['cn'].strip(), 'en': r['en'].strip(), 'p': r['pages'].strip().replace('. ', ', ')}
    if r['star'].strip(): e['star'] = 1
    sp, st = spell(clean_rom(rom), pages) if pages else (None, 'nopage')
    stat[st] += 1
    words.append(e); spelt.append(sp)
# where a slot is open, put first the character that the sure spellings use most
used = collections.Counter(w[0] for sp in spelt if sp for word in sp for w in word if len(w) == 1)
for e, sp in zip(words, spelt):
    if not sp: continue
    sp = [[sorted(sl, key=lambda c: (-used[c], c not in GRAMSIGN, c)) for sl in word] for word in sp]
    e['s'] = ' '.join('-'.join('|'.join(sl) for sl in word) for word in sp)   # words, characters, choices

doc = {'source': 'Sheets 3 and 4 of the Google Sheet "Khitan": the table of grammatical characters (pp. 392-400) and the '
                 'word index (pp. 325-391) of Jin Qizong, Nüzhenwen cidian (1984); English meanings of the index by the '
                 'site author. Spellings of index words worked out from the pages they are cited on.',
       'gram': gram, 'words': words}
json.dump(doc, open('c/data/jurchen-words.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(gram), 'grammar rows;', len(words), 'index words;', dict(stat))

"""xoj mjun (b/): the Kōchi reflexes of the accent classes page (b/classes.html).

Reads the Kōchi word list (.xlsx: Word, Accent, IPA, Word category, Meaning; from 平山輝男 (編集委員代表)・上野智子 (編)
2020『高知県のことば』日本のことばシリーズ 39, 明治書院) and the built b/data/classes/words.json, and writes
tools/kochi_classes.tsv: one line per word of Martin's list that has an exact match in the Kōchi list.

  python3 -I tools/build_kochi.py kochi_accent.xlsx b/data/classes/words.json tools/kochi_classes.tsv
  python3 -I tools/build_classes.py --from-json --kochi tools/kochi_classes.tsv b/data/classes b/data/classes

Notation of the list. A ⌝ at the beginning marks a low beginning, a ⌝ inside or at the end the fall after that mora.
Prenasalised voiced stops are written with ン (アンガル = aᵑgaru): this ン is not a mora and is left out, with the
IPA column deciding (a superscript nasal). トゥ is tu (つ), ドゥ du (づ).

Patterns (one letter per mora, as for Kyōto):
  high beginning  HHH, with a fall after mora k: HHL, HLL; on the only or last mora F (エ⌝ F)
  low beginning   LHH (the rise is after the first mora), LHL; the fall at the end LF (⌝アキ⌝); one mora R

Exact match. The Kōchi word (without prenasal ン, in hiragana) is the kana of Martin's word, and the kanji agree:
one of the kanji spellings of Martin's word is a headword of the Kōchi meaning, or all its kanji are found in the
headwords. Verbs and adjectives of the Kōchi list are left out. Several Kōchi words for one word are variants.
"""
import sys, json, re, collections
from openpyxl import load_workbook

SM = 'ャュョァィゥェォヮ'
VOICED = 'ガギグゲゴザジズゼゾダヂヅデドバビブベボ'
def read(acc, ipa):
    """accent-marked kana -> (morae, low beginning, mora before the fall or 0, doubtful)"""
    npre = len(re.findall('[ⁿᵑᵐ]', ipa or ''))
    cand = [m.start() for m in re.finditer('ン(?=⌝?[' + VOICED + '])', acc)]
    doubt = bool(npre) and len(cand) != npre
    drop = set(cand[:npre]) if npre else set()
    s = ''.join(ch for i, ch in enumerate(acc) if i not in drop)
    low = s.startswith('⌝')
    if low: s = s[1:]
    mor, k = [], 0
    for ch in s:
        if ch == '⌝': k = len(mor)
        elif ch in SM and mor: mor[-1] += ch
        elif ch in '()（）': pass
        else: mor.append(ch)
    return mor, low, k, doubt
def pattern(n, low, k):
    if n == 1: return 'R' if low else 'F' if k else 'H'
    p = ['L'] + ['H'] * (n - 1) if low else ['H'] * n
    if k == n: p[-1] = 'F'
    elif k: p[k:] = ['L'] * (n - k)
    return ''.join(p)
def hira(s): return ''.join(chr(ord(c) - 96) if 'ァ' <= c <= 'ヶ' else c for c in s)
def kj(s): return set(re.findall(r'[一-鿿々]', s or ''))

if __name__ == '__main__':
    xlsx, words, out = sys.argv[1:4]
    rows = list(load_workbook(xlsx, data_only=True).active.iter_rows(values_only=True))[1:]
    d = json.load(open(words)); ci = {c: i for i, c in enumerate(d['cols'])}
    bykana = collections.defaultdict(list)
    for w in d['w']: bykana[w[ci['kana']]].append(w)
    hit = collections.OrderedDict(); nd = 0
    for word, acc, ipa, cat, mean in rows:
        if not acc or cat in ('動', '形'): continue
        mor, low, k, doubt = read(acc, ipa)
        if doubt or not mor: nd += doubt; continue
        kana = hira(''.join(mor)).replace('とぅ', 'つ').replace('どぅ', 'づ')
        heads = [h for h in (re.sub(r'（.*?）|[①-⑳].*', '', x).strip() for x in re.split('[;・]', mean or '')) if h]
        hk = set().union(*[kj(h) for h in heads]) if heads else set()
        for w in bykana.get(kana, []):
            vs = [v for v in re.split(r'[|・／/,、\s]+', w[ci['kanji']] or '') if v]
            if any(v in heads for v in vs) or any(kj(v) and kj(v) <= hk for v in vs):
                e = hit.setdefault(w[ci['id']], {'acc': [], 'pat': [], 'kana': w[ci['kana']], 'kanji': w[ci['kanji']]})
                p = pattern(len(mor), low, k)
                if acc not in e['acc']: e['acc'].append(acc)
                if p not in e['pat']: e['pat'].append(p)
    with open(out, 'w') as f:
        f.write('id\tkanji\tkana\tkochi\tpattern\n')
        for i in sorted(hit):
            e = hit[i]
            f.write('\t'.join([i, e['kanji'], e['kana'], ' / '.join(e['acc']), ' / '.join(sorted(e['pat'], key=lambda s: (len(s), s)))]) + '\n')
    print(f'{len(hit)} words of the list matched; {nd} Kōchi words left out (prenasal ン not clear) -> {out}')

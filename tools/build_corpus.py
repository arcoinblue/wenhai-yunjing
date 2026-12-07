#!/usr/bin/env python3
"""Tangut texts under free licences, and character and word frequencies counted from them.

    python3 -I tools/build_corpus.py <tangut-attestation.json.gz> data/tangut.json data/corpus.json data/freq.json

Input: the corpus that mkpoli/tangut-input assembles (app/data/tangut-attestation.json.gz, built by its
scripts/build_tangut_attestation.py, MIT). Only the sources whose licence allows redistribution are kept:

  Wikisource, Category:𗼇𗟲, twelve texts          CC BY-SA 4.0   Wikisource contributors
  Mi Corpus Annotation Group (wjhuah/LRMT), two texts   CC BY 4.0
  Solonin & Arakawa 2024, Bodhicaryāvatāra ch. 2          CC BY 4.0

The Lausanne Corpus (LCDTT) is left out: its repository states no licence, and the permission mkpoli obtained
is not ours. Because the Wikisource texts are share-alike, data/corpus.json as a whole is CC BY-SA 4.0.

data/corpus.json   src: the texts; lines: [source index, label, text, English translation or ''] in reading order
data/freq.json     n: characters counted; c: character -> count; w: dictionary word -> count (every occurrence of
                   the word as a run of characters inside a line, so words inside longer words count too)
"""
import gzip, json, sys, collections

src, tangut, out_corpus, out_freq = sys.argv[1:5]
A = json.load(gzip.open(src))
T = json.load(open(tangut, encoding='utf-8'))
FREE = ('CC BY 4.0', 'CC BY-SA 4.0')
is_tg = lambda c: 0x17000 <= ord(c) <= 0x187FF or 0x18D00 <= ord(c) <= 0x18D7F

keep = [s for s in A['sources'] if s.get('licence') in FREE]
left = [s['id'] + ' (' + str(s.get('licence')) + ')' for s in A['sources'] if s.get('licence') not in FREE]
assert left == ['lcdtt (Used with permission)'], left
six = {s['id']: i for i, s in enumerate(keep)}
lines, per = [], collections.Counter()
for key, v in A['lines'].items():
    sid = key.split(':', 1)[0]
    if sid not in six: continue
    text = v['text'].strip()
    n = sum(map(is_tg, text))
    if not n: continue
    label = ' · '.join(x for x in (v.get('section'), v.get('label')) if x)
    lines.append([six[sid], label, text, v.get('english') or ''])
    per[sid] += n

cnt = collections.Counter(c for _, _, t, _ in lines for c in t if is_tg(c))
words = [w for w in T['w'] if len(w) > 1]
wset, maxlen = set(words), max(map(len, words))
wcnt = collections.Counter()
for _, _, t, _ in lines:
    for i in range(len(t)):
        for L in range(2, maxlen + 1):
            if t[i:i + L] in wset: wcnt[t[i:i + L]] += 1

srcs = [{'id': s['id'], 'title': s['title'], 'short': s.get('shortTitle') or s['title'], 'tg': s.get('titleTangut', ''),
         'by': s['author'], 'licence': s['licence'], 'url': s['url'],
         **({'rev': s['revision']} if s.get('revision') else {}), **({'commit': s['commit']} if s.get('commit') else {}),
         'lines': sum(1 for l in lines if l[0] == i), 'chars': per[s['id']]} for i, s in enumerate(keep)]
total = sum(cnt.values())
note = ('Tangut texts under free licences, as assembled by mkpoli/tangut-input (retrieved 2026-11): Wikisource '
        '(CC BY-SA 4.0, Wikisource contributors), the Mi Corpus Annotation Group corpus (CC BY 4.0) and Solonin & '
        'Arakawa 2024 (CC BY 4.0). This file as a whole: CC BY-SA 4.0.')
json.dump({'note': note, 'licence': 'CC BY-SA 4.0', 'src': srcs, 'lines': lines},
          open(out_corpus, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump({'note': 'Counts from data/corpus.json (tools/build_corpus.py). ' + note,
           'src': [[s['short'], s['licence'], s['chars']] for s in srcs],
           'n': total, 'c': dict(cnt.most_common()), 'w': dict(wcnt.most_common())},
          open(out_freq, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
indict = sum(1 for c in cnt if c in T['ch'])
print(len(srcs), 'texts,', len(lines), 'lines,', total, 'characters,', len(cnt), 'distinct (', indict, 'in the dictionary of', len(T['ch']), ')')
print('words found:', len(wcnt), 'of', len(words), '| top characters', ''.join(c for c, _ in cnt.most_common(20)))
cov = 0
for k, (c, n) in enumerate(cnt.most_common(), 1):
    cov += n
    if k in (100, 300, 500, 1000, 2000): print(f'  the {k} commonest cover {cov / total:.1%}')

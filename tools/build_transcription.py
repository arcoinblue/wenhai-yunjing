#!/usr/bin/env python3
"""Build data/transcription.json (transcription.html): the Tangut characters that the dictionary says
transcribe Chinese, set against the Menggu Ziyun (蒙古字韻) readings of the characters they transcribe.

    python3 tools/build_transcription.py            # uses tools/transcription_mc.json
    python3 tools/build_transcription.py --chars    # only writes tools/transcription_chars.txt

The Chinese side is the Menggu Ziyun (tools/menggu-ziyun: nk2028/menggu-ziyun-data, MIT). A character with several
entries takes the one whose Qieyun position is that of its Guangyun reading chosen below; otherwise the pair is uncertain.

Guangyun readings (used only to choose between entries) come from tools/transcription_mc.mjs (TshetUinh.js; npm i tshet-uinh tshet-uinh-examples opencc-js):
    node tools/transcription_mc.mjs tools/transcription_chars.txt > tools/transcription_mc.json

Sources of the pairs: data/tangut.json glosses: "transcribes Chinese pao, bao" with the Chinese characters in 【】.
The Tangut class (initial column, rhyme, tone, 等) is that of the rhyme tables (data/wenhai.json).
非敷奉微 are told from 幫滂並明 by rule (三等 C finals).
Modern readings are pypinyin's; a pair takes the one the gloss names (uncertain if it names none or several).
A Chinese character with several Guangyun readings takes the one whose regular Mandarin reflex is among the
pinyin of the gloss; if that does not decide between readings of different initial or final, the pair is marked q.
"""
import json, re, sys, os, collections, unicodedata
from pypinyin import pinyin, Style   # pip install pypinyin: the modern readings
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
J = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf8'))
T, W, R = J('data/tangut.json'), J('data/wenhai.json'), J('data/rhymes.json')

BAX = dict(zip('幫滂並明端透定泥知徹澄孃精清從心邪莊初崇生俟章昌常書船日見溪羣疑影曉匣云以來',
               "p ph b m t th d n tr trh dr nr ts tsh dz s z tsr tsrh dzr sr zr tsy tsyh dzy sy zy ny k kh g ng ' x h h y l".split()))
INI_LAB = {'v': 'w', 'ng': 'ŋ', 'ch': 'tś', 'chh': 'tśh', 'j': 'dź', 'sh': 'ś', 'O': '∅', 'h': 'x', 'gh': 'ɣ', 'zh': 'ź', 'nr': 'n²'}
COLS = 'p ph b m v t th d n nr k kh g ng ts tsh dz s ch chh j sh O h gh l lh r z zh'.split()
CLS = dict(zip(COLS, 'I I I I II III III III III IV V V V V VI VI VI VI VII VII VII VII VIII VIII VIII IX IX IX IX IX'.split()))

def plain(s):
    s = ''.join(ch for ch in unicodedata.normalize('NFD', s.replace('ü', 'v')) if unicodedata.category(ch) != 'Mn')
    return s.lower()

def han(zh):
    return list(''.join(re.findall(r'【([^】]*)】', zh)))

# ---- the Tangut characters and their Chinese characters
ent = []
for c, (code, pos, mb, reads) in T['ch'].items():
    for ri, r in enumerate(reads):
        ghc, gx, key, en, zh = r[:5]
        m = re.search(r'transcribes Chinese ([^;)]*)', en)
        if not m: continue
        zi = han(zh)
        if not zi and re.fullmatch(r'\w+ \(transcribes Chinese \w+\)', en): zi = list(zh)   # 𘕘
        rest = re.sub(r'\(?(also )?transcribes Chinese [^;)]*\)?', '', en)
        rest = re.sub(r'used in transcription', '', rest).strip(' ;')
        kind = 't' if not rest else 's' if rest in ('surname', 'family name') else 'a'
        ent.append(dict(c=c, ghc=ghc, gx=gx, mb=mb, pos=pos, code=code, en=en, zh=zh, k=kind,
                        py=[s.strip() for s in m.group(1).split(',') if s.strip()], zi=zi))
if '--chars' in sys.argv:
    open(os.path.join(ROOT, 'tools/transcription_chars.txt'), 'w', encoding='utf8').write(''.join(sorted({z for e in ent for z in e['zi']})))
    sys.exit()
MC = J('tools/transcription_mc.json')

# ---- Tangut class from the rhyme tables
place = collections.defaultdict(list)
for g in W['groups'].values():
    for m in g['m']:
        place[m['c']].append(dict(col=g['col'], rh=g['mrhyme'], tone=1 if g['sec'] in (1, 3) else 2, w=1 if g['sec'] in (3, 4) else 0,
                                  deng=g['deng'], ghc=m['ghc'], miy=m['miyake']))
for e in ent:
    pl = place.get(e['c'], [])
    hit = [p for p in pl if p['ghc'] == e['ghc']] or pl
    if hit and hit[0]['col']:
        p = hit[0]; e.update(col=p['col'], rh=p['rh'], tone=p['tone'], w=p['w'], deng=p['deng'], miy=p['miy'])

# ---- Chinese characters: readings, and the reading of each pair
zis, zidx = [], {}
def modern(z):   # [[pinyin without tone (ü as v), tone 1-5], ...], commonest first
    return [[x[:-1], int(x[-1])] for x in pinyin(z, style=Style.TONE3, heteronym=True, neutral_tone_with_five=True)[0] if x[-1:].isdigit()]
def pick_modern(ms, py):   # the modern reading the gloss names; uncertain if it names none or more than one
    hit = [i for i, m in enumerate(ms) if m[0] in py]
    if not ms: return [-1, 0]
    return [hit[0] if hit else 0, 0 if len({ms[i][0] for i in hit}) == 1 else 1]
LIGHT = dict(zip('幫滂並明', '非敷奉微'))
def ini(r):   # 輕脣: 幫組 before the 三等 C finals (not 明 in 尤 and 東)
    if r['i'] in LIGHT and '三C' in r['d'] and not (r['i'] == '明' and r['y'] in '尤東'): return LIGHT[r['i']]
    return r['i']
def final(r):
    b = r['b']; i = BAX.get(r['i'], '')
    f = b[len(i):] if b.startswith(i) else b
    return '-' + re.sub(r'[XH]$', '', f)
for e in ent:
    pairs = []
    for z in e['zi']:
        if z not in zidx:
            rs = [dict(t=r['t'], mc=r['b'], i=ini(r), ib=BAX.get(r['i'], '') + '-', s=r['s'], f=final(r), tn=r['tn'], y=r['y'], g=r['g'], h=r['h'],
                       p=plain(r['p']), **({'via': 1} if r.get('via') else {})) for r in MC.get(z, [])]
            zidx[z] = len(zis); zis.append(dict(z=z, r=rs, m=modern(z)))
        rs = zis[zidx[z]]['r']; mm = pick_modern(zis[zidx[z]]['m'], e['py'])
        if not rs: pairs.append([zidx[z], -1, 0] + mm); continue
        cand = [i for i, r in enumerate(rs) if r['p'] in e['py']] or list(range(len(rs)))
        q = 1 if len({(rs[i]['i'], rs[i]['f']) for i in cand}) > 1 else 0
        pairs.append([zidx[z], cand[0], q] + mm)
    e['z'] = pairs; del e['zi']

# ---- Menggu Ziyun (tools/menggu-ziyun, nk2028/menggu-ziyun-data): the reading of each pair
import csv
MGD = os.path.join(ROOT, 'tools/menggu-ziyun')
INI_ORDER = ['k', 'kʰ', 'ɡ', 'ŋ', 't', 'tʰ', 'd', 'n', 'tʂ', 'tʂʰ', 'dʐ', 'ɲ', 'p', 'pʰ', 'b', 'm', 'v', 'f', 'w', 'ts', 'tsʰ', 'dz', 's', 'z', 'ʂ', 'ʐ',
             'ħ', 'ʁ', 'ʝ', 'ʔ', 'ʔ͡j', 'ɦ', 'j', '', 'l', 'ɻ']
INI_BRK = ['t', 'tʂ', 'p', 'v', 'ts', 'ʂ', 'ħ', 'l']
sr = list(csv.DictReader(open(os.path.join(MGD, 'small_rhymes.tsv'), encoding='utf8'), delimiter='\t'))
byini = collections.defaultdict(list)
for r in sr: byini[r['八思巴字聲母']].append(r['unt轉寫'])
ini_tr = {k: (os.path.commonprefix(v) if k else '') for k, v in byini.items()}
assert sorted(ini_tr.values()) == sorted(INI_ORDER), sorted(ini_tr.values())
SR, bus, fins = {}, [], collections.OrderedDict()
for r in sr:
    it = ini_tr[r['八思巴字聲母']]; ft = r['unt轉寫'][len(it):]
    SR[r['小韻號']] = dict(il=r['八思巴字聲母'], it=it, fl=r['八思巴字韻母'], ft=ft, bu=r['韻部'])
    if r['韻部'] not in bus: bus.append(r['韻部'])
    fins.setdefault(r['韻部'], [])
    if [ft, r['八思巴字韻母']] not in fins[r['韻部']]: fins[r['韻部']].append([ft, r['八思巴字韻母']])
mgz = collections.defaultdict(list)
for r in csv.DictReader(open(os.path.join(MGD, 'data.tsv'), encoding='utf8'), delimiter='\t'):
    s_ = SR[r['小韻號']]
    g = dict(pp=r['八思巴字'], tr=r['unt轉寫'], ipa=r['unt擬音'], tn=r['聲調'], pos=r['對應切韻音系音韻地位'], it=s_['it'], ft=s_['ft'], bu=s_['bu'])
    for c in [r['字頭']] + list(r['備選異體'] or ''):
        if c.strip() and not any(x['pp'] == g['pp'] and x['tn'] == g['tn'] and x['pos'] == g['pos'] for x in mgz[c]): mgz[c].append(g)
npos = lambda p: re.sub('[開合ABC]', '', p)
for z in zis:
    forms = [z['z']] + [r['t'] for r in z['r']]; gs = []
    for f in dict.fromkeys(forms):
        for g in mgz.get(f, []):
            if not any(x['pp'] == g['pp'] and x['tn'] == g['tn'] and x['pos'] == g['pos'] for x in gs): gs.append(dict(g, t=f))
    z['g'] = gs
for e in ent:
    for p in e['z']:
        z = zis[p[0]]; gs = z['g']
        if not gs: p += [-1, 0]; continue
        many = len({(g['it'], g['ft']) for g in gs}) > 1
        desc = None
        if p[1] >= 0:
            r = z['r'][p[1]]
            desc = next((x['d'] for x in MC.get(z['z'], []) if x['t'] == r['t'] and x['b'] == r['mc']), None)
        hit = [i for i, g in enumerate(gs) if desc and npos(g['pos']) == npos(desc)]
        if hit: p += [hit[0], 1 if (p[2] and many) or len({(gs[i]['it'], gs[i]['ft']) for i in hit}) > 1 else 0]
        else: p += [0, 1 if many else 0]
print('Menggu Ziyun: pairs with a reading %d, uncertain %d; Chinese characters not in it %d' % (
    sum(p[5] >= 0 for e in ent for p in e['z']), sum(p[6] for e in ent for p in e['z']), sum(not z['g'] for z in zis)))
mgmeta = dict(bu=bus, ini=[[next(k for k, v in ini_tr.items() if v == t), t, 1 if t in INI_BRK else 0] for t in INI_ORDER], fin=fins)

# ---- rhymes: order of the rhyme tables, 攝, GHC final
rh = {}
for ch in W['charts']:
    for n in ch['rows'] if False else ch['rhymes']:
        rh[n] = dict(n=n, she=ch['she'], sheName=ch['sheName'], block=ch['blockLabel'], ghc=R['rhymes'][str(n)]['v']['ghc'], chart=ch['n'])
rhymes = list(rh.values())

# ---- dictionary words spelled syllable by syllable with these characters
byc = collections.defaultdict(set)
for e in ent:
    for zi, *_ in e['z']: byc[e['c']].add(zis[zi]['z'])
words = []
for w, (ghc, gx, en, zh) in T['w'].items():
    tg = list(w); core = re.sub(r'[（(].*?[)）]|[《》〈〉“”]', '', zh)
    for alt in re.split(r'[、，,；;/]', core):
        hz = [x for x in alt if '㐀' <= x <= '鿿']
        if len(hz) == len(tg) and len(tg) > 1 and all(hz[i] in byc.get(tg[i], ()) for i in range(len(tg))):
            words.append(dict(w=w, ghc=ghc, zh=''.join(hz), en=en, full=zh)); break

for e in ent: e['z'] = [[p[0], p[5], p[6], p[3]] for p in e['z']]
for z in zis: del z['r']
out = dict(note='Built by tools/build_transcription.py', mg=mgmeta, cols=[[c, CLS[c], INI_LAB.get(c, c)] for c in COLS], rhymes=rhymes, tg=ent, zi=zis, words=words)
json.dump(out, open(os.path.join(ROOT, 'data/transcription.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
n = sum(len(e['z']) for e in ent)
print('Tangut readings %d (%d characters), placed %d; Chinese characters %d; pairs %d; words %d' % (
    len(ent), len({e['c'] for e in ent}), sum('col' in e for e in ent), len(zis), n, len(words)))

"""Traditional characters for c/sinitic.html -> ../../data/sinitic/s2t.json, made with OpenCC (pip install opencc), s2tw:
Taiwan-standard character forms (為, 裡, 線, 眾), with no change of vocabulary, so place and language names stay as they are.

The page swaps each run of Han characters it shows. c is the single-character table; p holds the runs (county,
dialect and language names, the atlas wording, the page's own labels) whose phrase-level conversion differs from
character by character (穀城, 乾安, 後旗), after the corrections in OVR. A run that is not in p is converted character by character.
Run from this folder after the data or the page changes:  python3 s2t.py
"""
import json, re, opencc

D = '../../data/sinitic/'
cc = opencc.OpenCC('s2tw')
HAN = re.compile(r'[㐀-鿿豈-﫿\U00020000-\U0002ffff]+')

runs = set()
def walk(x):
    if isinstance(x, str): runs.update(HAN.findall(x))
    elif isinstance(x, dict): [walk(k) or walk(v) for k, v in x.items()]
    elif isinstance(x, list): [walk(v) for v in x]
for f in ('cn.topo.json', 'meta.json', 'minority.json'): walk(json.load(open(D + f)))
for f in ('../../sinitic.js', '../../sinitic.html'): runs.update(HAN.findall(open(f).read()))

# where OpenCC's choice is wrong for a place or lect name: the simplified string and its traditional form, same length,
# applied wherever the string occurs in a run. 台 is kept as 台 throughout (煙台, 邢台; both forms are in use).
OVR = {'台': '台', '于信': '于信', '于花': '于花', '岳塘': '岳塘', '岳普湖': '岳普湖', '岳池': '岳池', '岳西': '岳西', '怀岳': '懷岳',
       '库尔干': '庫爾干', '占大': '占大', '旌占': '旌占', '新干': '新干', '江干': '江干', '郁南': '郁南', '钟山': '鍾山',
       '竹里': '竹里', '湖里': '湖里', '湾里': '灣里', '源里': '源里', '岭里': '嶺里', '个旧': '個舊', '凌河': '凌河', '并州': '并州',
       '兰溪': '蘭溪', '慈溪': '慈溪', '竹溪': '竹溪', '资溪': '資溪', '辰溪': '辰溪', '澄江': '澄江', '石拐': '石拐', '巨野': '巨野', '巨鹿': '巨鹿'}
assert all(len(a) == len(b) for a, b in OVR.items())
def conv(r):
    t = cc.convert(r)
    if len(t) != len(r): return t
    t = list(t)
    for a, b in OVR.items():
        i = r.find(a)
        while i >= 0: t[i:i + len(a)] = b; i = r.find(a, i + 1)
    return ''.join(t)

chars = sorted({ch for r in runs for ch in r})
c = {ch: t for ch in chars if (t := conv(ch)) != ch}
by_char = lambda r: ''.join(c.get(ch, ch) for ch in r)
p = {r: t for r in sorted(runs) if (t := conv(r)) != by_char(r) and len(t) == len(r)}
json.dump({'cfg': 's2tw', 'c': c, 'p': p}, open(D + 's2t.json', 'w'), ensure_ascii=False, separators=(',', ':'), sort_keys=True)
print(len(runs), 'runs,', len(chars), 'characters,', len(c), 'converted;', len(p), 'phrase runs')
if '-v' in __import__('sys').argv:
    for r, t in p.items(): print(' ', r, by_char(r), '->', t)

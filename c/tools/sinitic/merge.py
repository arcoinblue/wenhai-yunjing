"""Merge all plate lists into per-county dialect assignments with multi-lect resolution.
Output: mandarin.geojson (features with props) + meta.json (片 colours, plates, points)."""
import os as _os
HERE = _os.path.dirname(_os.path.abspath(__file__))
WORK = _os.path.join(HERE, 'work')   # untracked: downloaded boundaries and intermediate files
import json, re, sys
from collections import defaultdict, Counter
sys.argv = ['x', 'none']
exec(open(_os.path.join(HERE, 'parse.py')).read().split("if __name__ == '__main__' and sys.argv[1] == 'draft'")[0])
exec(open(_os.path.join(HERE, 'parse.py')).read().split("if __name__ == '__main__' and sys.argv[1] == 'draft'")[1].split('\n', 3)[3].split("if __name__ == '__main__' and sys.argv[1] == 'report'")[0])
from shapely.geometry import shape
from shapely.strtree import STRtree

FILES = [('B1-1', '东北官话'), ('B1-2', '北京官话'), ('B1-3', '冀鲁官话'), ('B1-4', '胶辽官话'), ('B1-5', '中原官话'),
         ('B1-6', '中原官话'), ('B1-7', '中原官话'), ('B1-8', '兰银官话'), ('B1-9', '江淮官话'), ('B1-10', '西南官话'),
         ('B1-13', '晋语'), ('B1-14', '吴语'), ('B1-15', '闽语'), ('B1-17', '客家话'), ('B1-18', '粤语'), ('B1-19', '湘语'),
         ('B1-20', '赣语'), ('B1-21', '徽语'), ('B1-22', '平话和土话')]
ORDER = [f[0] for f in FILES]
SW_PLATE = {'湖北省': 'B1-10', '湖南省': 'B1-10', '江西省': 'B1-10', '四川省': 'B1-11', '重庆市': 'B1-11', '陕西省': 'B1-11',
            '云南省': 'B1-12', '贵州省': 'B1-12', '广西壮族自治区': 'B1-12'}
ENCL = re.compile(r'少量|少数|岛|村庄|一带|移民村|也有|部分居民|一些村镇|零散')
def acls(a):
    if not a or re.search(r'老天津话|^标\*$', a): return 'whole'
    if re.search(r'含县城|县城|城关|城区也通行', a) and not re.search(r'以东|以西|以南|以北', a): return 'seat'
    if re.search(r'除外|以外', a): return 'mostly'
    if ENCL.search(a): return 'enclave'
    if re.search(r'大部|绝大多数|大多数', a) and len(a) <= 9: return 'major'
    return 'partial'
WHOLEISH = re.compile(r'老天津话')
SEAT = re.compile(r'县城|城关|限县城')

ent = defaultdict(list)  # unit id -> entries
for plate, region in FILES:
    rows, _ = read_list(_os.path.join(HERE, 'lists', f'{plate}.txt'), region)
    for r in rows:
        kind, units, note = match(r['prov'], r['tok'])
        pian = r['pian']; role = 'normal'
        if '(' in pian:
            pian = pian.split('(')[0]; role = 'enclave'
        for u in units:
            pl = SW_PLATE.get(u['pv'], plate) if plate == 'B1-10' else plate
            if plate == 'B1-15' and (pian in ('琼文片', '雷州片') or u['pv'] == '广西壮族自治区'): pl = 'B1-16'
            ann = r['ann']
            if role == 'normal' and ann and acls(ann) == 'enclave': role = 'enclave'
            ent[u['id']].append(dict(r=region, p=pian, s=r['sub'] or '', pl=pl, a=ann, k=kind, role=role, tok=r['tok']))

# map-only observations on B1-1 (coloured on the plate, absent from the text)
PLATE_OBS = {'220422': ('长锦小片', '哈阜片'), '232701': None}
nat = {f['properties']['id']: f for f in NAT}
for f in NAT:
    p = f['properties']
    if p['n'] == '东辽县':
        ent[p['id']].append(dict(r='东北官话', p='哈阜片', s='长锦小片', pl='B1-1', a='', k='plate', role='normal', tok='(地图着色)'))
    if p['n'] == '加格达奇区':
        ent[p['id']].append(dict(r='东北官话', p='黑松片', s='嫩克小片', pl='B1-1', a='', k='plate', role='normal', tok='(地图着色)'))

# explicit county entries beat whole-city expansions
for uid, es in ent.items():
    expl = {e['pl'] if e['pl'] not in ('B1-10','B1-11','B1-12') else 'SW' for e in es if e['k'] in ('county', 'plate')}
    ent[uid] = [e for e in es if not (e['k'] == 'city' and (e['pl'] if e['pl'] not in ('B1-10','B1-11','B1-12') else 'SW') in expl)] or es
    # dedupe identical (region, 片, 小片)
    seen = set(); out = []
    for e in ent[uid]:
        key = (e['r'], e['p'], e['s'], e['a'])
        if key not in seen: seen.add(key); out.append(e)
    ent[uid] = out

def resolve(es):
    norm = [e for e in es if e['role'] != 'enclave']
    encl = [e for e in es if e['role'] == 'enclave']
    if not norm:
        return 'enclave', None, encl
    rank = {'seat': 0, 'major': 1, 'mostly': 1, 'whole': 1.5, 'partial': 3}
    def score(e):
        c = acls(e['a']); r = rank.get(c, 3)
        if c == 'partial' and re.search(r'东部|西部|南部|北部|东片|南片|西片|北片|河西|河东|中部', e['a']): r = 2.5
        if e['k'] == 'city': r += 0.6
        return (r, ORDER.index(e['pl']) if e['pl'] in ORDER else 9)
    norm.sort(key=score)
    keys = {(e['r'], e['p'], e['s']) for e in norm}
    if len(keys) == 1:
        st = 'whole' if all(acls(e['a']) in ('whole', 'mostly') for e in norm) else 'partial'
        return st, norm[0], encl
    tie = score(norm[0])[0] == score(norm[1])[0] and (norm[0]['r'], norm[0]['p'], norm[0]['s']) != (norm[1]['r'], norm[1]['p'], norm[1]['s'])
    return ('split-tie' if tie else 'split'), norm[0], norm[1:] + encl

# adjacency for inference + colouring
geoms = [shape(f['geometry']).buffer(0) for f in NAT]
tree = STRtree(geoms)
nbrs = defaultdict(set)
for i, g in enumerate(geoms):
    for j in tree.query(g.buffer(0.01)):
        if j != i and geoms[j].intersects(g.buffer(0.01)): nbrs[i].add(int(j))

out = []
for i, f in enumerate(NAT):
    p = dict(f['properties']); es = ent.get(p['id'], []) if p['pv'] != '台湾省' else []
    if es:
        st, prim, sec = resolve(es)
    else:
        st, prim, sec = 'none', None, []
    p['t'] = 1 if st == 'split-tie' else 0
    p['st'] = 'split' if st == 'split-tie' else st
    pack = lambda e: [e['r'], e['p'], e['s'], e['pl'], e['a']]
    p['m'] = pack(prim) if prim else None
    p['o'] = [pack(e) for e in sec]
    out.append(p)

# ties: order the tied lects by what the surrounding counties are (still flagged as listed equally)
for i, p in enumerate(out):
    if not p.get('t'): continue
    cands = [p['m']] + [o for o in p['o'] if not ENCL.search(o[4] or '')]
    cnt = Counter((out[j]['m'][0], out[j]['m'][1]) for j in nbrs[i] if out[j]['m'] and not out[j].get('t'))
    best = max(cands, key=lambda e: (cnt[(e[0], e[1])], -cands.index(e)))
    if best is not p['m']:
        p['o'] = [p['m']] + [o for o in p['o'] if o is not best]; p['m'] = best

# infer unlisted counties fully enclosed by one 片
for i, p in enumerate(out):
    if p['st'] != 'none' or p['n'] in ('塔什库尔干塔吉克自治县',) or p['pv'] in ('台湾省', '西藏自治区'): continue
    ns = [out[j] for j in nbrs[i]]
    if len(ns) < 2 or any(q['st'] in ('none', 'enclave') or q['m'] is None for q in ns): continue
    ps = {(q['m'][0], q['m'][1]) for q in ns}
    if len(ps) == 1:
        subs = {q['m'][2] for q in ns}
        r, pn = ps.pop(); pl = Counter(q['m'][3] for q in ns).most_common(1)[0][0]
        p['st'] = 'inferred'; p['m'] = [r, pn, subs.pop() if len(subs) == 1 else '', pl, '']
        p['o'] = []

# 片 adjacency within each region → shade variant index (neighbouring 片 of one region differ)
pk = lambda p: f"{p['m'][0]}|{p['m'][1]}" if p['m'] else None
adj = defaultdict(set)
for i, p in enumerate(out):
    a = pk(p)
    if not a: continue
    for j in nbrs[i]:
        b = pk(out[j])
        if b and b != a and b.split('|')[0] == a.split('|')[0]: adj[a].add(b); adj[b].add(a)
allp = sorted({pk(p) for p in out if pk(p)}, key=lambda k: -len(adj[k]))
NCOL = 5; col = {}
for k in allp:
    used = Counter(col[n] for n in adj[k] if n in col)
    col[k] = min(range(NCOL), key=lambda c: (used[c], c))
for p in out:
    p['k'] = col.get(pk(p), -1) if p['m'] else -1
fc = {'type': 'FeatureCollection', 'features': [{'type': 'Feature', 'geometry': f['geometry'], 'properties': p} for f, p in zip(NAT, out) if p['pv'] != '台湾省']}
json.dump(fc, open(_os.path.join(WORK, 'sinitic.geojson'), 'w'), ensure_ascii=False)
json.dump({'col': col}, open(_os.path.join(WORK, 'colours.json'), 'w'), ensure_ascii=False)
print(Counter(p['st'] for p in out))
print('片 count', len(allp), 'colours used', Counter(col.values()))
for p in out:
    if p['st'] in ('split',): print('SPLIT', p['pv'], p['n'], p['m'][1], p['m'][2], p['m'][4], '|', [(o[1], o[2], o[4]) for o in p['o']])
for p in out:
    if p['st'] == 'inferred': print('INFER', p['pv'], p['n'], p['m'][1], p['m'][2])

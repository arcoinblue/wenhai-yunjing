import os as _os
HERE = _os.path.dirname(_os.path.abspath(__file__))
WORK = _os.path.join(HERE, 'work')   # untracked: downloaded boundaries and intermediate files
import json, subprocess
from collections import defaultdict
from shapely.geometry import shape, mapping
from shapely.ops import unary_union

fc = json.load(open(_os.path.join(WORK, 'sinitic.geojson')))
F = fc['features']
REG = ['东北官话', '北京官话', '冀鲁官话', '胶辽官话', '中原官话', '兰银官话', '江淮官话', '西南官话', '晋语', '吴语', '徽语', '赣语', '湘语', '闽语', '粤语', '平话和土话', '客家话']
PLATES = {'B1-1': '东北官话', 'B1-2': '北京官话', 'B1-3': '冀鲁官话', 'B1-4': '胶辽官话', 'B1-5': '中原官话 A', 'B1-6': '中原官话 B',
          'B1-7': '中原官话 C', 'B1-8': '兰银官话', 'B1-9': '江淮官话', 'B1-10': '西南官话 A', 'B1-11': '西南官话 B', 'B1-12': '西南官话 C',
          'B1-13': '晋语', 'B1-14': '吴语', 'B1-15': '闽语 A', 'B1-16': '闽语 B', 'B1-17': '客家话', 'B1-18': '粤语', 'B1-19': '湘语', 'B1-20': '赣语', 'B1-21': '徽语', 'B1-22': '平话和土话'}

by_p = defaultdict(list); by_r = defaultdict(list); by_pl = defaultdict(list); subs = defaultdict(lambda: defaultdict(int))
pian_reg = {}; pian_k = {}
for f in F:
    p = f['properties']
    if not p['m']: continue
    g = shape(f['geometry']).buffer(0)
    by_p[(p['m'][0], p['m'][1])].append(g); by_r[p['m'][0]].append(g)
    pian_reg[p['m'][1]] = p['m'][0]; pian_k[(p['m'][0], p['m'][1])] = p['k']
    for e in [p['m']] + p['o']:
        by_pl[e[3]].append(g)
        if e[2]: subs[(e[0], e[1])][e[2]] += 1

def lab(gs):
    u = unary_union(gs)
    big = max(u.geoms, key=lambda x: x.area) if u.geom_type == 'MultiPolygon' else u
    pt = big.representative_point(); return [round(pt.x, 3), round(pt.y, 3)], round(big.area, 2)

pian = []
for (r, pn), gs in by_p.items():
    pt, ar = lab(gs)
    n = sum(1 for f in F if f['properties']['m'] and f['properties']['m'][1] == pn and f['properties']['m'][0] == r)
    pian.append(dict(r=r, p=pn, k=pian_k[(r, pn)], pt=pt, a=ar, n=n, subs=sorted(subs[(r, pn)].items(), key=lambda x: -x[1])))
pian.sort(key=lambda x: (REG.index(x['r']), -x['n']))
regs = []
for r in REG:
    pt, ar = lab(by_r[r]); regs.append(dict(r=r, pt=pt))
plates = []
for k, v in PLATES.items():
    b = unary_union(by_pl[k]).bounds
    plates.append(dict(id=k, t=v, b=[round(x, 2) for x in b]))

# pocket markers: entries whose wording marks scattered pockets (migrant villages, dialect islands, minority residents)
import re
ENCL = re.compile(r'少量|少数|岛|村庄|一带|移民村|也有|部分居民|一些村镇|零散|城区也通行')
pts = []
for f in F:
    p = f['properties']
    es = ([p['m']] if p['m'] and p['st'] == 'enclave' else []) + p['o']
    for e in es:
        if e and e[4] and ENCL.search(e[4]) and not re.search(r'除外|以外', e[4]):
            pts.append(dict(c=p['c'], id=p['id'], r=e[0], p=e[1], s=e[2], pl=e[3], a=e[4], n=p['n'], kind='county'))
ZH = [[124.283, 52.506], [123.065, 52.514], [126.215, 51.219], [126.749, 49.842], [126.183, 49.386], [124.782, 48.192], [124.606, 47.607], [123.955, 47.198], [125.038, 47.009], [125.236, 45.889], [124.26, 45.764]]
for c in ZH:
    pts.append(dict(c=c, id='', r='东北官话', p='黑松片', s='站话小片', pl='B1-1', a='零散分布；位置据 B1-1 图', n='', kind='plate'))

json.dump(dict(regs=regs, pian=pian, plates=plates, pts=pts), open(_os.path.join(HERE, '..', '..', 'data', 'sinitic', 'meta.json'), 'w'), ensure_ascii=False)
print(len(pian), 'pian;', len(pts), 'points')
for x in pian: print(x['r'], x['p'], x['k'], x['n'], x['subs'][:3])

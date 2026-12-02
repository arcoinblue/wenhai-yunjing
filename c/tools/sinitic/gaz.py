"""Assemble all county-level units of China into one GeoJSON + a gazetteer table."""
import os as _os
HERE = _os.path.dirname(_os.path.abspath(__file__))
WORK = _os.path.join(HERE, 'work')   # untracked: downloaded boundaries and intermediate files
import json, glob, os
G = _os.path.join(WORK, 'geo')
provs = {}
for f in json.load(open(f'{G}/china.json'))['features']:
    p = f['properties']
    if p.get('adcode'): provs[str(p['adcode'])] = p['name']
feats = []
def cc(p):
    v = p.get('centroid') or p.get('center')
    try: return [round(float(x), 3) for x in v]
    except Exception: return None
for pc, pname in provs.items():
    fp = f'{G}/p{pc}.json'
    if not os.path.exists(fp): continue
    for f in json.load(open(fp))['features']:
        p = f['properties']; ac = str(p['adcode'])
        cf = f'{G}/c{ac}.json'
        if p.get('level') == 'city' and os.path.exists(cf) and p.get('childrenNum', 0) > 0:
            for g in json.load(open(cf))['features']:
                q = g['properties']
                g['properties'] = {'id': str(q['adcode']), 'n': q['name'], 'pf': p['name'], 'pfc': ac, 'pv': pname,
                                   'c': cc(q)}
                feats.append(g)
        else:  # province-level district/county or leaf city
            f['properties'] = {'id': ac, 'n': p['name'], 'pf': pname if p.get('level') == 'district' else p['name'],
                               'pfc': pc if p.get('level') == 'district' else ac, 'pv': pname,
                               'c': cc(p)}
            feats.append(f)
json.dump({'type': 'FeatureCollection', 'features': feats}, open(_os.path.join(WORK, 'national.json'), 'w'), ensure_ascii=False)
from collections import Counter
print(len(feats)); print(Counter(f['properties']['pv'] for f in feats).most_common(40))

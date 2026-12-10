"""Ainu layer of the Languages of Japan* map (b/data/dialects/ainu.json).

Inputs
  sheet6.tsv   the site author's Ainu bibliography (Google sheet, tab Sheet6), exported as TSV:
               著者 | 略称 | 年 | 題 | 種類 | 収録・巻号 | 出版 | 方言 (comma-separated places) | 備考
  places.json  where each place of the 方言 column is drawn (present-day municipality, island or region)
  land         Natural Earth 1:10m land as GeoJSON, for the Sakhalin and Kuril insets:
                 npm pack world-atlas && tar xzf world-atlas-*.tgz
                 node -e "const t=require('./package/land-10m.json'),tc=require('topojson-client');
                   require('fs').writeFileSync('land10.geojson',JSON.stringify(tc.feature(t,t.objects.land)))"
Run
  python3 -I tools/dialects/ainu/build.py tools/dialects/ainu land10.geojson b/data/dialects/areas.topo.json b/data/dialects/ainu.json
Needs shapely. Bump DV in b/dialects.js afterwards.
"""
import sys, csv, json, re
from shapely.geometry import shape, box, mapping, Point
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

src, landf, topof, outf = sys.argv[1:5]
cfg = json.load(open(f'{src}/places.json'))
rows = list(csv.reader(open(f'{src}/sheet6.tsv'), delimiter='\t'))[1:]
munis = {g['properties']['n'] for g in json.load(open(topof))['objects']['munis']['geometries']}

KIND = {'논문': 'article', '단행본': 'book', '사전': 'dictionary', '자료집': 'texts', '보고서': 'report', '학위논문': 'thesis',
        '학술지': 'journal', '시리즈': 'series', '음성·영상': 'audio / video', '교재': 'textbook', '문법서': 'grammar', '웹': 'website'}
E, bad = [], set()
for r in rows:
    r = (r + [''] * 9)[:9]
    if not r[0] and not r[3]: continue
    pl = [p.strip() for p in r[7].split(',') if p.strip()]
    for p in pl:
        if p not in cfg['places'] and p not in cfg['regions']: bad.add(p)
    E.append([r[0], r[1], r[2], r[3], KIND.get(r[4], r[4]), r[5], r[6], pl, r[8]])
if bad: sys.exit(f'places not in places.json: {sorted(bad)}')
for k, p in cfg['places'].items():
    if 'muni' in p and p['muni'] not in munis: sys.exit(f'{k}: no municipality {p["muni"]}')
for k, g in cfg['regions'].items():
    for m in g.get('munis', []):
        if m not in munis: sys.exit(f'{k}: no municipality {m}')

# insets: land clipped to two frames, simplified (degrees)
BOX = {'sakhalin': (141.0, 45.8, 144.9, 50.6), 'kurils': (145.0, 43.2, 157.0, 51.0)}
land = [shape(f['geometry']).buffer(0) for f in json.load(open(landf))['features']]
ins = {}
def rnd(o):
    if isinstance(o, (list, tuple)):
        return [rnd(x) for x in o] if o and isinstance(o[0], (list, tuple)) else [round(o[0], 3), round(o[1], 3)]
    return o
for k, b in BOX.items():
    bb = box(*b)
    g = unary_union([x.intersection(bb) for x in land if x.intersects(bb)]).simplify(0.004, preserve_topology=True)
    polys = [orient(p, -1.0) for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > 2e-5]
    # d3 wants exterior rings clockwise (orient -1). Each piece of land is the inset's region ('r'), a place on an island
    # ('i:<place>'), or land outside the region drawn for context ('x': the Nemuro peninsula, the tip of Kamchatka).
    isl = {n: Point(*p['island']) for n, p in cfg['places'].items() if 'island' in p}
    def kind(p):
        for n, pt in isl.items():
            if p.contains(pt) or p.distance(pt) < 0.05: return 'i:' + n
        x0, y0, x1, y1 = p.bounds
        if k == 'kurils' and (y1 >= 50.95 or (x1 < 145.9 and y1 < 43.5)): return 'x'
        return 'r'
    ins[k] = {'box': b, 'land': [{'k': kind(p), 'c': rnd(mapping(p)['coordinates'])} for p in polys]}

json.dump({'E': E, 'places': cfg['places'], 'regions': cfg['regions'], 'insets': ins,
           'source': 'Insets: Natural Earth 1:10m land (public domain), via world-atlas.'},
          open(outf, 'w'), ensure_ascii=False, separators=(',', ':'))
n = sum(1 for e in E if not e[7])
print(f'{len(E)} works, {len(E) - n} placed, {n} without a place; insets: ' + ', '.join(f'{k} {len(v["land"])} polygons' for k, v in ins.items()))

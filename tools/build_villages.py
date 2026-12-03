"""Ryukyuan villages for the xoj mjun map (b/villages.html): b/data/villages.json.

Inputs
  tools/villages_sheet7.tsv   Sheet7 of the Google sheet "index": 間切, number, class, kanji, kana, Shuri form
                              (沖縄語辞典), 備考, and lat/lng/match/check added to the sheet. Rows marked
                              "leave out" in check, and rows without a position, are not drawn.
  tools/villages_islands.tsv  the sheet's 有人島 index (island ids and names).
  tools/villages_amami.tsv    Amami to Yoron: today's 大字, other settlements and newer towns, with kana
                              (Japan Post KEN_ALL), administrative unit and the 正保琉球国絵図 entry. Its
                              units are the municipalities, with 奄美市 split into 名瀬, 笠利町 and 住用町.
  N03 GeoJSON                 国土数値情報 行政区域 (N03), simplified: smartnews-smri/japan-topography
                              data/municipality/geojson/s0010/N03-21_47_210101.json (Okinawa) and
                              N03-21_46_210101.json (Kagoshima, for the Amami islands)

  python3 -I tools/build_villages.py N03-21_47_210101.json N03-21_46_210101.json b/data/villages.json

Coordinates are written in the projection of b/data/ryukyu-land.json (x = lon·cos 26°·100, y = −lat·100).
The 間切 areas are not historical boundaries: each is the union of the Voronoi cells of its villages,
clipped to the coastline; in Amami the cells are also clipped to the municipality. Needs shapely 2.
"""
import sys, json, math, re
from collections import defaultdict, Counter
from shapely.geometry import shape, box, Point, MultiPoint, Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely import transform as _tf
from shapely.ops import voronoi_diagram

N03, N03K, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
HERE = __file__.rsplit('/', 1)[0]
K = math.cos(math.radians(26))
BBOX = (122.85, 23.95, 128.4, 27.2)          # Okinawa Prefecture without the Daitō Islands
SENKAKU = box(123.3, 25.6, 124.7, 26.0)
AMAMI = (128.3, 26.95, 130.15, 28.65)          # Kagoshima: Amami Ōshima to Yoron

P = lambda lat, lng: (round(lng * K * 100, 2), round(-lat * 100, 2))
SPREAD = 0.0032                                 # ring radius (degrees, ≈ 350 m) for villages sharing one point

# ---------------------------------------------------------------- sheet rows ----
rows = []
for line in open(f'{HERE}/villages_sheet7.tsv', encoding='utf-8'):
    if line.startswith('#') or line.startswith('row\t'): continue
    f = (line.rstrip('\n').split('\t') + [''] * 12)[:12]
    rows.append(dict(zip(['row', 'A', 'no', 'cls', 'kanji', 'kana', 'shuri', 'note', 'lat', 'lng', 'match', 'check'], f)))

MAGIRI_ALIAS = {'下時': '下地'}                   # typo in the sheet
ISLAND_MAGIRI = {'伊平屋島', '伊是名島', '仲里', '座間味', '渡嘉敷', '渡名喜島', '粟国島'}
REGION_OF_NOTE = {'国頭': '国頭方', '中頭': '中頭方', '島尻': '島尻方', '首里': '首里・那覇', '現那覇市首里区': '首里・那覇'}
REGION_FIX = {'与那城': '中頭方'}                 # the sheet's 備考 says 島尻; 与那城 was a 中頭方 間切
REGIONS = ['奄美大島', '喜界島', '徳之島', '沖永良部島', '与論島', '国頭方', '中頭方', '島尻方', '首里・那覇', '島尻方の島々', '宮古', '八重山']

def accent(s):
    """the name's accent in 沖縄語辞典: '0', '1', 'var' (0/1, or forms that differ), 'cmp' (a compound marked
    word by word), 'x' (form not known) or '' (unmarked)"""
    s = s.strip()
    if not s: return ''
    if s == 'x': return 'x'
    vals, cmp = set(), False
    for part in re.split(r',\s*', s):
        t = re.findall(r'(?:(?<=\s)|^)(0/1|1/0|0|1|x)(?=$|[\s(,])', part)
        if len(t) > 1: cmp = True
        vals.update(t)
    if cmp: return 'cmp'
    if not vals: return ''
    if vals & {'0/1', '1/0'} or vals >= {'0', '1'}: return 'var'
    return next(iter(vals)) if len(vals) == 1 else 'var'

headers, magiri, vil = [], {}, []
section, last_m = 'okinawa', None
for r in rows:
    A = r['A']
    if A == '*':
        if r['kanji'] == '宮古': section = 'miyako'
        if r['kanji'] == '八重山': section = 'yaeyama'
        headers.append({**r, 'section': section}); continue
    if not (r['kanji'] or r['kana']): continue
    A = MAGIRI_ALIAS.get(A, A) or (last_m['name'] if last_m else '')
    # the 間切's header: the nearest '*' row above with the same name (± 島)
    h = next((h for h in reversed(headers) if h['kanji'] in (A, A + '島', A.removesuffix('島'))), None)
    key = (A, h['row'] if h else None)
    if key not in magiri:
        dup = sum(1 for m in magiri.values() if m['name'] == A)
        if section == 'miyako': reg = '宮古'
        elif section == 'yaeyama': reg = '八重山'
        elif A in ISLAND_MAGIRI or (h and '久米島' in r['note']): reg = '島尻方の島々'
        elif A == '那覇': reg = '首里・那覇'
        elif h and h['note'] in REGION_OF_NOTE: reg = REGION_OF_NOTE[h['note']]
        else: reg = last_m['region'] if last_m else '島尻方'
        reg = REGION_FIX.get(A, reg)
        mid = A if not dup else f'{A}（久米島）' if '久米島' in r['note'] else f'{A}-{dup + 1}'
        magiri[key] = last_m = {'id': mid, 'name': A if not dup else mid, 'kana': h['kana'] if h else '',
                                'shuri': h['shuri'] if h else '', 'region': reg, 'section': section, 'rows': []}
    m = last_m = magiri[key]
    m['rows'].append(r)
    if r['check'] == 'leave out' or not r['lat']: continue
    cls = r['cls'] or ('old' if section == 'okinawa' else 'na')
    vil.append({'row': int(r['row']), 'm': m['id'], 'no': r['no'], 'cls': cls, 'kanji': r['kanji'].replace('?', '').strip(),
                'kana': r['kana'], 'shuri': r['shuri'], 'acc': accent(r['shuri']), 'note': r['note'],
                'lat': float(r['lat']), 'lng': float(r['lng']), 'match': r['match']})

# ---------------------------------------------------------------- relations ----
NOTE_ALIAS = {'辺士名': '辺土名', '阿波': '安波'}   # 備考 still has the spellings corrected in the kanji column
by_name = defaultdict(dict)
for v in vil:
    if v['kanji']: by_name[v['m']].setdefault(v['kanji'], v)
for v in vil:
    tgt = v['note'].split(',')[-1].strip().replace('?', '')
    tgt = NOTE_ALIAS.get(tgt, tgt)
    p = by_name[v['m']].get(tgt)
    v['rel'] = p['row'] if p and p is not v else 0
    v['parent'] = v['rel'] if v['cls'] == 'y' else 0

# ---------------------------------------------------------------- islands ----
ISL = {}
for line in open(f'{HERE}/villages_islands.tsv', encoding='utf-8'):
    if line[0] in '#i': continue
    i, name, roma, grp = line.rstrip('\n').split('\t')
    ISL[name] = int(i)
SAKI = {'池間': '池間島', '大神': '大神島', '栗間': '栗間島', '来間': '栗間島', '伊良部': '伊良部島', '仲地': '伊良部島',
        '国仲': '伊良部島', '佐和田': '伊良部島', '長浜': '伊良部島', '佐良浜': '伊良部島', '仲筋': '多良間島',
        '塩川': '多良間島', '水納': '水納島', '竹富': '竹富島', '黒島': '黒島', '新城': '新城島（上地）',
        '南風見': '西表島', '仲間': '西表島', '上原': '西表島', '西表': '西表島', '崎山': '西表島', '古見': '西表島',
        '高那': '西表島', '鳩間': '鳩間島', '小浜': '小浜島', '波照間': '波照間島'}
MAGIRI_ISL = {'伊江島': '伊江島', '伊平屋島': '伊平屋島', '伊是名島': '伊是名島', '仲里': '久米島', '具志川（久米島）': '久米島',
              '渡名喜島': '渡名喜島', '粟国島': '粟国島'}
for v in vil:
    notes = [n.strip() for n in v['note'].split(',')]
    isl = next((n for n in reversed(notes) if n in ISL), None)
    if v['m'] == '大宜味' and isl == '宮城島': isl = '宮城島（大宜味）'     # not the 宮城島 of the index
    if not isl and v['m'] in MAGIRI_ISL: isl = MAGIRI_ISL[v['m']]
    if not isl and next((m for m in magiri.values() if m['id'] == v['m']))['section'] == 'miyako':
        isl = SAKI.get(v['kanji'], '宮古島')
    if not isl and next((m for m in magiri.values() if m['id'] == v['m']))['section'] == 'yaeyama':
        isl = SAKI.get(v['kanji'], '石垣島')
    if not isl and notes[-1].endswith('島'): isl = notes[-1]                # 前島, 瀬長島: not in the index
    v['isl'] = isl or '沖縄本島'

# ---------------------------------------------------------------- Amami ----
AREG = {'瀬戸内町': '奄美大島', '奄美市名瀬': '奄美大島', '奄美市笠利町': '奄美大島', '奄美市住用町': '奄美大島', '龍郷町': '奄美大島',
        '大和村': '奄美大島', '宇検村': '奄美大島', '喜界町': '喜界島', '徳之島町': '徳之島', '天城町': '徳之島', '伊仙町': '徳之島',
        '和泊町': '沖永良部島', '知名町': '沖永良部島', '与論町': '与論島'}
AFORMER = {'奄美市名瀬': '旧名瀬市', '奄美市笠利町': '旧笠利町', '奄美市住用町': '旧住用村'}
arows = []
for line in open(f'{HERE}/villages_amami.tsv', encoding='utf-8'):
    if line.startswith(('#', 'no\t')): continue
    arows.append(dict(zip(['no', 'isl', 'unit', 'kanji', 'kana', 'kind', 'adm', 'shoho', 'lat', 'lng', 'pos', 'src'],
                          line.rstrip('\n').split('\t'))))
arows.sort(key=lambda r: (list(AREG).index(r['unit']), int(r['no'])))
for i, r in enumerate(arows):
    u = r['unit']
    if u not in {m['id'] for m in magiri.values()}:
        magiri[('amami', u)] = {'id': u, 'name': u, 'kana': '', 'shuri': '', 'region': AREG[u], 'section': 'amami',
                                'former': AFORMER.get(u, ''), 'rows': []}
    vil.append({'row': 10001 + i, 'm': u, 'no': '', 'cls': r['kind'], 'kanji': r['kanji'], 'kana': r['kana'], 'shuri': '',
                'acc': '', 'note': '', 'adm': r['adm'], 'shoho': r['shoho'], 'isl': r['isl'], 'pos': r['pos'],
                'lat': float(r['lat']), 'lng': float(r['lng']), 'match': '', 'rel': 0, 'parent': 0})
aza = {(v['m'], v['kanji']): v for v in vil if v['cls'] == 'az'}
for v in vil:
    m = re.search(r'in 大字(\S+?)(?:\s|$)', v.get('adm', '')) if v['cls'] in ('sk', 'tw') else None
    p = aza.get((v['m'], m.group(1))) if m else None
    if p: v['rel'] = v['parent'] = p['row']

# ---------------------------------------------------------------- positions ----
def pos(v):
    m = v['match']
    if m.startswith('at 備考'): return 'at ' + m.split(':', 1)[1].strip()
    if m.startswith('guess'): return 'rough guess' if 'rough' in m else 'GSI place name'
    if m.startswith('Celik'): return 'Celik 2020 map'
    if m in ('exact',) or m.startswith(('spelling', 'kanji from kana')): return 'address point'
    return 'set by hand'
for v in vil:
    if 'adm' not in v: v['pos'] = pos(v)
groups = defaultdict(list)
for v in vil: groups[(round(v['lat'], 4), round(v['lng'], 4))].append(v)
for g in groups.values():
    if len(g) < 2: continue
    keep = next((v for v in g if v['pos'] == 'address point' and not v['parent']), None)
    ring = [v for v in g if v is not keep]
    for i, v in enumerate(ring):
        a = 2 * math.pi * i / len(ring) + math.pi / 4
        v['lat'] += SPREAD * math.sin(a); v['lng'] += SPREAD * math.cos(a) / K
        v['moved'] = 1
for v in vil: v['x'], v['y'] = P(v['lat'], v['lng'])

# ---------------------------------------------------------------- land ----
polys = []
for ft in json.load(open(N03, encoding='utf-8'))['features']:
    g = shape(ft['geometry']).buffer(0)
    if not g.intersects(box(*BBOX)): continue
    g = g.intersection(box(*BBOX)).difference(SENKAKU)
    if not g.is_empty: polys.append(g)
muni = {}
for ft in json.load(open(N03K, encoding='utf-8'))['features']:
    g = shape(ft['geometry']).buffer(0)
    if not g.intersects(box(*AMAMI)): continue
    g = g.intersection(box(*AMAMI))
    if g.is_empty: continue
    polys.append(g); muni[ft['properties']['N03_004']] = g
land_ll = unary_union(polys)
land = _tf(land_ll, lambda c: c * [K * 100, -100]).simplify(0.012, preserve_topology=True)
def path(g, nd=1):
    out = []
    for p in (g.geoms if hasattr(g, 'geoms') else [g]):
        if p.is_empty or p.geom_type != 'Polygon': continue
        for ring in [p.exterior, *p.interiors]:
            pts = [(round(x, nd), round(y, nd)) for x, y in ring.coords][:-1]
            if len(pts) < 3: continue
            out.append('M' + 'L'.join(f'{x:g},{y:g}' for x, y in pts) + 'Z')
    return ''.join(out)

# ---------------------------------------------------------------- 間切 areas ----
pts = {}
for v in vil: pts.setdefault((v['x'], v['y']), v['m'])
env = land.envelope.buffer(30)
cells = voronoi_diagram(MultiPoint([Point(p) for p in pts]), envelope=env)
owner = defaultdict(list)
for c in cells.geoms:
    for p, mid in pts.items():
        if c.contains(Point(p)):
            owner[mid].append(c.intersection(land)); break
def muni_of(mid):
    m = next(m for m in magiri.values() if m['id'] == mid)
    if m['section'] != 'amami': return None
    g = muni['奄美市' if mid.startswith('奄美市') else mid]
    return _tf(g, lambda c: c * [K * 100, -100]).buffer(0)
areas = {}
for mid, cs in owner.items():
    a, mg = unary_union(cs).buffer(0), muni_of(mid)
    areas[mid] = (a.intersection(mg) if mg is not None else a).simplify(0.02, preserve_topology=True)
# a colour for each area, different from its neighbours
ids = sorted(areas, key=lambda i: -areas[i].area)
col = {}
for i in ids:
    near = {col[j] for j in col if areas[i].buffer(0.05).intersects(areas[j])}
    col[i] = next(c for c in range(8) if c not in near)

# ---------------------------------------------------------------- output ----
mlist = []
for m in magiri.values():
    vs = [v for v in vil if v['m'] == m['id']]
    if not vs: continue
    n = Counter(v['cls'] for v in vs)
    cls_n = sum(n[c] for c in ('old', 'M', 'Y', 'y', 'N'))
    xs, ys = [v['x'] for v in vs], [v['y'] for v in vs]
    mlist.append({'id': m['id'], 'name': m['name'], 'kana': m['kana'], **({'former': m['former']} if m.get('former') else {}), 'shuri': m['shuri'], 'acc': accent(m['shuri']),
                  'region': m['region'], 'n': {c: n[c] for c in ('old', 'M', 'Y', 'y', 'N', 'na', 'az', 'sk', 'tw') if n[c]},
                  'share': round((n['Y'] + n['y']) / cls_n, 3) if cls_n else None,
                  'lab': [round(sum(xs) / len(xs), 1), round(sum(ys) / len(ys), 1)],
                  'bb': [round(min(xs), 1), round(min(ys), 1), round(max(xs), 1), round(max(ys), 1)],
                  'col': col.get(m['id'], 0), 'area': path(areas.get(m['id'], Polygon()), 1)})
mlist.sort(key=lambda m: REGIONS.index(m['region']))

def centroid(vs):
    return [round(sum(v['x'] for v in vs) / len(vs), 1), round(sum(v['y'] for v in vs) / len(vs), 1)]
hd = {h['kanji']: h for h in headers}
strip = lambda s: re.sub(r'\s*(0/1|1/0|0|1|x)(?=$|[\s,(])', '', s.split(',')[0]).strip()
reg_of = {m['id']: m['region'] for m in mlist}
LAB = [  # label, its row in the sheet, the villages it covers, level (0: whole map, 1: closer)
    ('山原', lambda v: reg_of[v['m']] == '国頭方', 0), ('中頭方', lambda v: reg_of[v['m']] == '中頭方', 0),
    ('島尻方', lambda v: reg_of[v['m']] == '島尻方', 0), ('宮古', lambda v: reg_of[v['m']] == '宮古', 0),
    ('八重山', lambda v: reg_of[v['m']] == '八重山', 0),
    ('慶良間諸島', lambda v: v['m'] in ('座間味', '渡嘉敷'), 0), ('久米島', lambda v: v['isl'] == '久米島', 0),
    ('伊平屋島', lambda v: v['m'] == '伊平屋島', 0), ('伊是名島', lambda v: v['m'] == '伊是名島', 0),
    ('首里', lambda v: v['m'].endswith('之平等'), 1), ('那覇', lambda v: v['m'] == '那覇', 1),
    ('奄美大島', lambda v: v['isl'] == '奄美大島', 0), ('加計呂麻島', lambda v: v['isl'] == '加計呂麻島', 1),
    ('喜界島', lambda v: reg_of[v['m']] == '喜界島', 0), ('徳之島', lambda v: reg_of[v['m']] == '徳之島', 0),
    ('沖永良部島', lambda v: reg_of[v['m']] == '沖永良部島', 0), ('与論島', lambda v: reg_of[v['m']] == '与論島', 0)]
labels = []
for name, f, lv in LAB:
    vs = [v for v in vil if f(v)]
    if not vs or (name not in hd and reg_of[vs[0]['m']] not in REGIONS[:5]): continue
    x, y = centroid(vs)
    labels.append({'t': name.removesuffix('諸島'), 's': strip(hd[name]['shuri']) if name in hd else '', 'x': x, 'y': y, 'lv': lv})

general = [{'t': h['kanji'], 'k': h['kana'], 's': h['shuri'], 'note': h['note']} for h in headers[:6]]
x0, y0, x1, y1 = land.bounds
out = {
    'k': K, 'view': [round(x0 - 4, 1), round(y0 - 4, 1), round(x1 - x0 + 8, 1), round(y1 - y0 + 8, 1)],
    'land': path(land, 1),
    'sources': {'land': '国土数値情報 行政区域データ (N03), simplified by SmartNews Media Research Institute (japan-topography)',
                'amami': 'Japan Post KEN_ALL (kana); geolonia japanese-addresses and GSI place names (positions); 正保琉球国絵図 (Historiographical Institute, University of Tokyo)'},
    'general': general, 'labels': labels, 'regions': REGIONS, 'magiri': mlist,
    'vil': [{k: v[k] for k in ('row', 'm', 'no', 'cls', 'kanji', 'kana', 'shuri', 'acc', 'note', 'rel', 'parent', 'isl', 'pos', 'x', 'y')}
            | ({'moved': 1} if v.get('moved') else {}) | {k: v[k] for k in ('adm', 'shoho') if v.get(k)} for v in vil],
}
json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'{len(vil)} villages, {len(mlist)} 間切, land {len(out["land"]) // 1024} KB,',
      f'areas {sum(len(m["area"]) for m in mlist) // 1024} KB, file {len(json.dumps(out, ensure_ascii=False)) // 1024} KB')
print(Counter(v['cls'] for v in vil), Counter(m['region'] for m in mlist))
print('moved', sum(1 for v in vil if v.get('moved')), 'tethers', sum(1 for v in vil if v['parent']))

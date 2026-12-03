"""Close the seams of the merged Tibetic languages map (c/data/tibetic.json).

The languages view stacks five sources drawn on one canvas: Map 4 of Tournadre & Suzuki (the Tibetic
dialects and, underneath, its own non-Tibetic areas), Map X.1 (minority languages), the Nepal and Bhutan
maps, and Asher & Moseley 2007. Each was fitted onto Map 4 separately, so their shared edges do not agree:
Map 4's dark fallback shows through in slivers and holes along the Nepal, Bhutan and Indian borders and in
the east, overlays spill over the edges of Tibetic dialect areas, and translucent areas show the outlines of
the areas beneath them.

This script turns the stack into one partition, with Map 4's Tibetic areas as the fixed frame:
  1. Map X.1 languages lose the thin strips that spill over Tibetic dialect areas; the parts that sit well
     inside them (the book's enclaves) stay.
  2. Every other region is clipped by everything drawn above it, so nothing overlaps any more.
  3. Where only Map 4's fallback is left, the nearest neighbouring language area (from Map X.1, Nepal,
     Bhutan or the atlas) is grown into it, up to GROW pixels, through the fallback only.
  4. What remains of the fallback keeps Map 4's own language codes and gets a family ('fam'), so the page
     can colour it like the other languages instead of a flat grey.
Map 4's own areas keep their shapes (the fallback stays underneath as the floor); the overlays' shares of
overlap with Map 4 and Map 7 are recomputed for every region that changed.

Usage: python3 c/tools/tibetic_seams.py [in.json] [out.json]   (default: c/data/tibetic.json in place)
Needs shapely >= 2, numpy, scipy, rasterio.
"""
import json, sys, math
import numpy as np
from scipy import ndimage
import rasterio.features
from rasterio.transform import Affine
import shapely
from shapely.geometry import Polygon, MultiPolygon, GeometryCollection, box, shape
from shapely.ops import unary_union, polylabel
from shapely.validation import make_valid

GROW = 24          # px of Map 4: how far a neighbouring language may grow into Map 4's fallback
SPILL = 6          # px: Map X.1 parts over Tibetic areas narrower than 2*SPILL are spill, wider ones enclaves
SLIVER = 1.5       # px: parts thinner than 2*SLIVER left after clipping are dropped

src = sys.argv[1] if len(sys.argv) > 1 else 'c/data/tibetic.json'
dst = sys.argv[2] if len(sys.argv) > 2 else src
D = json.load(open(src))
meta = next(r for r in D if r['t'] == 'meta'); W, H = meta['w'], meta['h']
FRAME = box(0, 0, W, H)


def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    if hasattr(g, 'geoms'): return [p for x in g.geoms for p in polys(x)]
    return []


def clean(g):
    g = make_valid(g)
    return MultiPolygon(polys(g)) if not isinstance(g, (Polygon, MultiPolygon)) else g


def geom(d):
    g = None
    for s in d.split('M'):
        s = s.replace('Z', '').strip()
        if not s: continue
        ring = [tuple(map(float, p.split(','))) for p in s.split(' ')]
        if len(ring) < 3: continue
        p = make_valid(Polygon(ring))
        g = p if g is None else g.symmetric_difference(p)
    return clean(g) if g is not None else Polygon()


def path(g):
    out = []
    for p in polys(g):
        for ring in [p.exterior, *p.interiors]:
            pts = []
            for x, y in list(ring.coords)[:-1]:
                q = (round(x), round(y))
                if not pts or pts[-1] != q: pts.append(q)
            if len(pts) > 1 and pts[0] == pts[-1]: pts.pop()
            if len(pts) >= 3: out.append('M' + ' '.join(f'{x},{y}' for x, y in pts) + 'Z')
    return ''.join(out)


def thin_out(g, r=SLIVER):
    """drop needles and hairline strips thinner than 2r, keep the rest exactly"""
    if g.is_empty: return g
    core = g.buffer(-r, join_style='mitre').buffer(r * 1.6, join_style='mitre')
    return clean(g.intersection(core))


REG = {r['id']: r for r in D if r['t'] in ('L', 'A', 'X', 'N', 'B', 'G')}
for r in REG.values(): r['g'] = geom(r['d'])
L = [r for r in REG.values() if r['t'] == 'L']
A = [r for r in REG.values() if r['t'] == 'A']
isTib = lambda r: r['kind'] in ('dialect', 'mixed', 'enclave', 'group')
Ltib = [r for r in L if isTib(r)]
Lu = [r for r in L if r['kind'] == 'uninhabited']
Lf = [r for r in L if not isTib(r) and r['kind'] != 'uninhabited']
X = [r for r in REG.values() if r['t'] == 'X']
Xn = [r for r in X if r['fam'] != 'Tibetic']; Xt = [r for r in X if r['fam'] == 'Tibetic']
N = [r for r in REG.values() if r['t'] == 'N']; B = [r for r in REG.values() if r['t'] == 'B']
G = [r for r in REG.values() if r['t'] == 'G']
asc = lambda rs: sorted(rs, key=lambda r: r['g'].area)   # smaller areas are drawn on top

# Map 4's Tibetic area, with the hairline gaps between its own areas closed
TIB = unary_union([r['g'] for r in Ltib])
TIBC = TIB.buffer(2.5, join_style='mitre').buffer(-2.5, join_style='mitre').union(TIB)

# ---- 1 + 2: one partition, top of the stack first ----
ORDER = asc(Xn) + Ltib + asc(Xt + N + B) + asc(Lu) + asc([r for r in G if r['ts']]) + asc([r for r in G if not r['ts']]) + asc(Lf)
OVER = {r['id'] for r in Xn + Xt + N + B + G}   # regions that may grow into the fallback
taken = None
for r in ORDER:
    g = r['g']
    if r in Xn:
        keep = []
        for part in polys(g.intersection(TIBC)):
            core = part.buffer(-SPILL, join_style='round')
            if not core.is_empty: keep.append(core.buffer(SPILL, join_style='round').intersection(part))
            elif part.area >= 0.5 * g.area: keep.append(part)   # a small enclave, not a spill
        g = unary_union([g.difference(TIBC)] + keep)
    if r not in Ltib:
        if r not in Xn: g = g.difference(TIBC)
        if taken is not None: g = g.difference(taken)
        g = thin_out(clean(g.intersection(FRAME)))
    r['g1'] = g
    taken = g if taken is None else taken.union(g)

# ---- 3: grow neighbouring languages into the fallback, on a 1 px raster ----
ids = [r['id'] for r in ORDER]; num = {i: n + 1 for n, i in enumerate(ids)}
tr = Affine.identity()
lab = rasterio.features.rasterize(((REG[i]['g1'], num[i]) for i in reversed(ids) if not REG[i]['g1'].is_empty),
                                  out_shape=(H, W), transform=tr, fill=0, dtype='int32')
# the fallback, plus the hairline gaps Map 4 leaves between its own areas (Tibetic ones are cut out again below)
fallback = np.isin(lab, [num[r['id']] for r in Lf]) | (lab == 0)
grow = np.where(np.isin(lab, [num[i] for i in OVER]), lab, 0)
cross = ndimage.generate_binary_structure(2, 1); square = ndimage.generate_binary_structure(2, 2)
for step in range(GROW):
    free = fallback & (grow == 0)
    if not free.any(): break
    nb = ndimage.grey_dilation(grow, footprint=square if step % 2 else cross)   # alternate: roughly round fronts
    grow = np.where(free & (nb > 0), nb, grow)
filled = fallback & (grow > 0)
print('fallback px', int(fallback.sum()), 'filled', int(filled.sum()))

add = {}
for geomd, v in rasterio.features.shapes(np.where(filled, grow, 0).astype('int32'), mask=filled, connectivity=4, transform=tr):
    add.setdefault(int(v), []).append(shape(geomd))

# merge the grown parts in, then settle the partition again in the same order
taken = None
for r in ORDER:
    g = r['g1']
    n = num[r['id']]
    if n in add:
        piece = unary_union(add[n]).simplify(1.25).buffer(1.5, join_style='mitre')
        g = g.union(piece).difference(TIBC) if r not in Xn else g.union(piece.difference(TIBC))
    if r not in Ltib:
        if taken is not None: g = g.difference(taken)
        # no thinning here: the grown parts legitimately fill hairline gaps; only drop crumbs
        g = clean(MultiPolygon([p for p in polys(clean(g.intersection(FRAME))) if p.area >= 3]))
    r['g2'] = g
    taken = g if taken is None else taken.union(g)

# ---- 4: write back what changed ----
NT = {r['code']: r for r in D if r['t'] == 'nt'}
FAMS = {r['name'] for r in D if r['t'] == 'fam'}
NTFAM = {'Turkic': 'Turkic', 'Indo-Aryan': 'Indo-Aryan', 'Iranic': 'Iranian', 'Sinitic': 'Sinitic', 'Mongolic': 'Mongolic',
         'Tai-Kadai': 'Tai-Kadai', 'Non-Tibetospheric Tibeto-Burman': 'Other Sino-Tibetan', 'Tshadam-Khoshot (P)': 'Mongolic',
         'Tamang': 'Tamangic', 'Gurung': 'Tamangic', 'Lahauli': 'West Himalayish', 'Kinnauri': 'West Himalayish',
         'Idu': 'Mishmi', 'Lepcha': 'Other Sino-Tibetan', 'Bokar': 'Tani', 'rGyalrongic': 'rGyalrongic', 'Minyag': 'Qiangic',
         'Ersu': 'Qiangic', 'Prinmi': 'Qiangic', 'Rmaic': 'Qiangic', 'Naxi': 'Naxi', 'Tshangla': 'Tshangla',
         'Bumthang-Dzala': 'East Bodish', 'Puroik': 'Kho-Bwa and Miji'}
assert set(NTFAM.values()) <= FAMS


def label_point(g):
    p = max(polys(g), key=lambda p: p.area)
    c = polylabel(p, tolerance=1.0)
    return [round(c.x), round(c.y), max(1, round(p.exterior.distance(c) if not p.interiors else min([p.exterior.distance(c)] + [i.distance(c) for i in p.interiors])))]


def shares(g, others, cut):
    a = g.area
    if not a: return []
    tree = shapely.STRtree([o['g2'] if 'g2' in o else o['g'] for o in others])
    out = []
    for i in tree.query(g):
        o = others[i]; og = o['g2'] if 'g2' in o else o['g']
        f = g.intersection(og).area / a
        if f >= cut: out.append([o['id'], round(f, 3)])
    return sorted(out, key=lambda x: -x[1])


changed, kept = [], []
for r in ORDER:
    if r in Ltib or r['t'] == 'L': continue   # Map 4 stays as it is; its fallback is the floor of the stack
    g = r['g2']
    if g.is_empty or g.area < 4:
        kept.append(r['id']); continue   # wholly under other areas, as before: left unchanged
    if g.symmetric_difference(r['g']).area < 0.5: continue
    g = clean(shapely.set_precision(g, 1.0))   # integer grid, still valid: rounding alone can twist rings
    r['d'] = path(g); r['g'] = g
    x0, y0, x1, y1 = g.bounds; r['bb'] = [math.floor(x0), math.floor(y0), math.ceil(x1), math.ceil(y1)]
    r['area'] = round(g.area); r['lp'] = label_point(g)
    changed.append(r)

for r in Lf:
    fams = {NTFAM.get(NT[c]['name']) for c in r.get('non', [])}
    if len(fams) == 1 and None not in fams: r['fam'] = fams.pop()
    else: r.pop('fam', None)

for r in REG.values(): r.pop('g2', None)
for r in changed:
    r['over'] = shares(r['g'], L, 0.03); r['overA'] = shares(r['g'], A, 0.03)

with open(dst, 'w') as f:
    f.write('[\n' + ',\n'.join(json.dumps({k: v for k, v in r.items() if k not in ('g', 'g1')}, ensure_ascii=False, separators=(',', ':')) for r in D) + '\n]\n')
print('changed', len(changed), 'left as they were (covered):', kept)

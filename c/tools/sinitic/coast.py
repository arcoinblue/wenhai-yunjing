"""Coastline for c/sinitic.html -> ../../data/sinitic/coast.json (one GeoJSON MultiLineString, lon/lat).

China's coast is taken from the county boundaries themselves (cn.topo.json), so it meets the county fills exactly:
an outer county edge counts as coast where it lies within 50 km of, and nearer to, Natural Earth's ocean edge than an
international land border (both from ctx.topo.json). Everywhere else (Taiwan, Korea, Japan, Southeast Asia) the coast is
Natural Earth's ocean edge, left out within ~15 km of China's own coast and along the frame of the clip.
Run from this folder:  python3 coast.py
"""
import json, numpy as np
from scipy.spatial import cKDTree
import math

class geo:   # the site's projection: Albers equal-area conic, parallels 25/47, 105°E (as in minority/geo.py), y down
    p1, p2, l0, phi0 = map(math.radians, (25, 47, 105, 36))
    n = (math.sin(p1) + math.sin(p2)) / 2; C = math.cos(p1) ** 2 + 2 * n * math.sin(p1); r0 = math.sqrt(C - 2 * n * math.sin(phi0)) / n
    @staticmethod
    def albers(ll):
        g = geo; ll = np.asarray(ll, float); lam = np.radians(ll[..., 0]) - g.l0; phi = np.radians(ll[..., 1])
        r = np.sqrt(g.C - 2 * g.n * np.sin(phi)) / g.n; th = g.n * lam
        return np.stack([r * np.sin(th), -(g.r0 - r * np.cos(th))], -1)

D = '../../data/sinitic/'
R = 6371.0   # km per unit of geo.albers

def decode(T):
    sc, tr = T['transform']['scale'], T['transform']['translate']
    out = []
    for a in T['arcs']:
        q = np.cumsum(np.array(a, float), 0)
        out.append(np.stack([q[:, 0] * sc[0] + tr[0], q[:, 1] * sc[1] + tr[1]], 1))
    return out

def rings(g):
    polys = [g['arcs']] if g['type'] == 'Polygon' else g['arcs'] if g['type'] == 'MultiPolygon' else []
    for p in polys:
        for r in p: yield r

def lines(T, name, arcs):
    """every line of a topojson object, arcs joined per ring / line"""
    for g in T['objects'][name]['geometries']:
        if g['type'] in ('LineString', 'MultiLineString'):
            ls = [g['arcs']] if g['type'] == 'LineString' else g['arcs']
        else:
            ls = list(rings(g))
        for l in ls:
            pts = []
            for i in l:
                a = arcs[i] if i >= 0 else arcs[~i][::-1]
                pts.extend(a[1:] if pts else a)
            yield np.array(pts)

def dense(l, step=1.5):
    """points along a line every ~step km (projected), for nearest-distance look-ups"""
    P = geo.albers(l) * R; out = [P[:1]]
    for a, b in zip(P[:-1], P[1:]):
        n = max(1, int(np.hypot(*(b - a)) / step)); t = np.arange(1, n + 1)[:, None] / n
        out.append(a + (b - a) * t)
    return np.concatenate(out)

cn = json.load(open(D + 'cn.topo.json')); ctx = json.load(open(D + 'ctx.topo.json'))
A, B = decode(cn), decode(ctx)

# Natural Earth: ocean edge (without the straight edges of the clip frame) and land borders
box = (70, 15, 138, 55.5)
def on_frame(p): return abs(p[0] - box[0]) < 1e-3 or abs(p[0] - box[2]) < 1e-3 or abs(p[1] - box[1]) < 1e-3 or abs(p[1] - box[3]) < 1e-3
def runs(l, keep):
    """split a line into the runs of points where keep is true"""
    out, cur = [], []
    for p, k in zip(l, keep):
        if k: cur.append(p)
        elif cur: out.append(cur); cur = []
    if cur: out.append(cur)
    return [np.array(r) for r in out if len(r) >= 2]
ocean = [r for l in lines(ctx, 'w_ocean', B) for r in runs(l, [not on_frame(p) for p in l])]
border = list(lines(ctx, 'w_border', B))
to_ocean = cKDTree(np.concatenate([dense(l) for l in ocean]))
to_border = cKDTree(np.concatenate([dense(l) for l in border]))

# China: outer county edges (arcs used once), each point kept as coast if nearer the ocean edge than a land border
use = {}
for g in cn['objects']['c']['geometries']:
    for r in rings(g):
        for i in r: j = i if i >= 0 else ~i; use[j] = use.get(j, 0) + 1
coast = []
for j, n in use.items():
    if n != 1: continue
    l = A[j]; P = geo.albers(l) * R
    do = to_ocean.query(P)[0]; keep = (do < to_border.query(P)[0]) & (do < 50)   # gaps between counties inland are not coast
    for r in runs(l, keep):
        if len(r) >= 3 or np.hypot(*(geo.albers(r[-1]) - geo.albers(r[0])) * R) > 3: coast.append(r)
# a raster of the county area (2 km cells), to tell holes from islands and to keep Natural Earth's lines out of China
import cv2
allP = [geo.albers(l) * R for g in cn['objects']['c']['geometries'] for l in lines({'objects': {'c': {'geometries': [g]}}}, 'c', A)]
o = np.min([p.min(0) for p in allP], 0) - 20; S = 2.0
Wd, Hd = ((np.max([p.max(0) for p in allP], 0) - o + 20) / S).astype(int)
mask = np.zeros((Hd, Wd), np.uint8)
for p in allP: cv2.fillPoly(mask, [((p - o) / S).astype(np.int32)], 1)
def inside(P, grow=0):
    m = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * grow + 1,) * 2)) if grow else mask
    q = ((P - o) / S).astype(int); ok = (q[:, 0] >= 0) & (q[:, 1] >= 0) & (q[:, 0] < Wd) & (q[:, 1] < Hd)
    r = np.zeros(len(P), bool); r[ok] = m[q[ok, 1], q[ok, 0]] > 0; return r
# a closed edge whose middle is not county land is a hole between counties, not an island's shore
coast = [l for l in coast if not (np.allclose(l[0], l[-1]) and not inside(geo.albers(l.mean(0, keepdims=True)) * R)[0])]
# short stray edges well inland (slivers between counties)
span = lambda l: np.hypot(*np.ptp(geo.albers(l) * R, 0))
coast = [l for l in coast if span(l) > 8 or to_ocean.query(geo.albers(l) * R)[0].min() < 15]
cn_pts = cKDTree(np.concatenate([dense(l) for l in coast]))

# elsewhere: Natural Earth's ocean edge, away from China's own coast
other = []
for l in ocean:
    P = geo.albers(l) * R
    other += runs(l, (cn_pts.query(P)[0] > 15) & ~inside(P, 3))   # not along China's coast, nor up its estuaries

rnd = lambda l: [[round(float(x), 3), round(float(y), 3)] for x, y in l]
def thin(l):   # drop repeated points after rounding
    out = [l[0]]
    for p in l[1:]:
        if p != out[-1]: out.append(p)
    return out
ml = [thin(rnd(l)) for l in coast + other]
ml = [l for l in ml if len(l) >= 2]
json.dump({'type': 'MultiLineString', 'coordinates': ml}, open(D + 'coast.json', 'w'), separators=(',', ':'))
print('China coast lines', len(coast), 'points', sum(len(l) for l in coast), '| other', len(other), sum(len(l) for l in other))

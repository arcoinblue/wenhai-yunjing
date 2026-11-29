"""Coastlines of the Ryukyu Islands for the xoj mjun map (b/data/ryukyu-land.json).

Global Map Japan 1:1,000,000 (地球地図日本, GSI 2016; the polbnda_jpn shapefile shipped in the npm package
jpn-atlas), clipped to the Ryukyus, merged, simplified, and written as one SVG path in an equirectangular
projection (x = lon·cos 26°, y = −lat, in degrees·100). GeoJSON inputs work too (e.g. Natural Earth).

  npm pack jpn-atlas && tar xzf jpn-atlas-*.tgz
  python3 -I tools/build_ryukyu_map.py package/build/polbnda_jpn.shp b/data/ryukyu-land.json
Needs shapely and pyshp.
"""
import sys, json, math
from shapely.geometry import shape, box, Point
from shapely.ops import unary_union
from shapely import affinity

BBOX = (122.85, 23.95, 130.3, 28.75)
K = math.cos(math.radians(26))
EXTRA = []  # (lat, lon, rx, ry): islands missing from the input, drawn as ellipses

polys = []
def features(f):
    if f.endswith('.shp'):
        import shapefile
        return [s.__geo_interface__ for s in shapefile.Reader(f).shapes()]
    return [ft['geometry'] for ft in json.load(open(f))['features']]
for f in sys.argv[1:-1]:
    for geom in features(f):
        g = shape(geom).buffer(0)
        if g.intersects(box(*BBOX)): polys.append(g.intersection(box(*BBOX)))
for lat, lon, rx, ry in EXTRA:
    polys.append(affinity.scale(Point(lon, lat).buffer(1, 12), rx, ry))
land = unary_union(polys).simplify(0.0005, preserve_topology=True)
parts = []
for g in (land.geoms if hasattr(land, 'geoms') else [land]):
    for ring in [g.exterior, *g.interiors]:
        pts = [(round(x * K * 100, 1), round(-y * 100, 1)) for x, y in ring.coords]
        parts.append('M' + 'L'.join(f'{x:g},{y:g}' for x, y in pts[:-1]) + 'Z')
x0, y0, x1, y1 = BBOX
out = {'k': K, 'view': [round(x0 * K * 100, 1), round(-y1 * 100, 1), round((x1 - x0) * K * 100, 1), round((y1 - y0) * 100, 1)],
       'd': ''.join(parts), 'source': 'Global Map Japan 1:1,000,000 (地球地図日本, GSI)'}
json.dump(out, open(sys.argv[-1], 'w'), separators=(',', ':'))
print(len(parts), 'rings,', len(out['d']), 'bytes')

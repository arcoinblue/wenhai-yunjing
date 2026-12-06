"""Remove the areas found false in the audit against the 少数民族语言卷 scans (false_areas.json), move the
patches that were drawn under the wrong language, and redraw the envelopes and areas of the languages touched.
Patch indices are those of minority.json before this step. Run from c/tools/sinitic/minority:
    python3 audit/apply.py ../../../data/sinitic/minority.json && python3 dia_env.py ../../../data/sinitic/minority.json
"""
import sys, json, numpy as np, cv2
sys.path.insert(0, '.'); import geo
f = sys.argv[1]; d = json.load(open(f)); A = json.load(open('audit/false_areas.json'))
L = {l['id']: l for l in d['langs']}
M = 600.; S = 6371000. / M; K = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); R = 45
touched = set()
moved = {}
for src, m in A.get('move', {}).items():
    for dst, idx in m.items():
        moved.setdefault(dst, []).extend(L[src]['patches'][i] for i in idx)
        A['del'].setdefault(src, []).extend(idx)
for lid, idx in A['del'].items():
    l = L[lid]; drop = set(idx); keep = [i for i in range(len(l['patches'])) if i not in drop]
    print(lid, len(l['patches']), '->', len(keep))
    l['patches'] = [l['patches'][i] for i in keep]
    if 'pd' in l: l['pd'] = [l['pd'][i] for i in keep]
    touched.add(lid)
for dst, ps in moved.items():
    l = L[dst]; l['patches'] += ps
    if 'pd' in l: l['pd'] += [0] * len(ps)
    if 'C2-2' not in l['plates']: l['plates'].append('C2-2')
    touched.add(dst); print(dst, '+', len(ps))
for lid in touched:       # envelope and area as merge.py draws them
    l = L[lid]
    P = [geo.albers(np.asarray(r, float)) * S for r in l['patches']] + [geo.albers(np.asarray([p], float)) * S for p in l['pts']]
    o = np.min([p.min(0) for p in P], 0) - 2 * R; W, H = (np.max([p.max(0) for p in P], 0) - o + 2 * R).astype(int)
    m = np.zeros((H, W), np.uint8)
    for r in l['patches']: cv2.fillPoly(m, [(geo.albers(np.asarray(r, float)) * S - o).astype(np.int32)], 1)
    l['km2'] = int(m.sum() * (M / 1000) ** 2)
    for p in l['pts']: q = geo.albers(np.asarray([p], float))[0] * S - o; cv2.circle(m, (int(q[0]), int(q[1])), 5, 1, -1)
    e = cv2.erode(cv2.dilate(m, K(2 * R + 1)), K(2 * 28 + 1))
    cs, _ = cv2.findContours(e, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    l['env'] = [[[round(float(x), 3), round(float(y), 3)] for x, y in geo.inv_albers((cv2.approxPolyDP(c, 2.0, True)[:, 0, :].astype(float) + o) / S)] for c in cs if cv2.contourArea(c) > 30]
json.dump(d, open(f, 'w'), ensure_ascii=False, separators=(',', ':'))

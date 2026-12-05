"""Dialect envelopes: for each language drawn by dialect (pd / dia in minority.json), one envelope per dialect,
drawn the same way as merge.py draws a language's envelope (a closing of ~27 km on the 600 m grid), around that
dialect's areas only. Writes them into minority.json as denv (a list of rings per dialect, in the order of dia).
Run after merge.py, from this folder:  python3 dia_env.py ../../../data/sinitic/minority.json
"""
import sys, json, numpy as np, cv2
sys.path.insert(0, '.'); import geo

f = sys.argv[1]; d = json.load(open(f))
M = 600.; S = 6371000. / M
K = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
R = 45   # as in merge.py: dilate by 45 cells, erode by 28
for l in d['langs']:
    if not l.get('dia'): l.pop('denv', None); continue
    P = [geo.albers(np.asarray(r, float)) * S for r in l['patches']]
    o = np.min([p.min(0) for p in P], 0) - 2 * R; W, H = (np.max([p.max(0) for p in P], 0) - o + 2 * R).astype(int)
    out = []
    for i in range(len(l['dia'])):
        m = np.zeros((H, W), np.uint8)
        for p, di in zip(P, l['pd']):
            if di == i: cv2.fillPoly(m, [(p - o).astype(np.int32)], 1)
        e = cv2.erode(cv2.dilate(m, K(2 * R + 1)), K(2 * 28 + 1))
        cs, _ = cv2.findContours(e, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        rings = []
        for c in cs:
            if cv2.contourArea(c) <= 30: continue
            q = cv2.approxPolyDP(c, 2.0, True)[:, 0, :].astype(float) + o
            rings.append([[round(float(x), 3), round(float(y), 3)] for x, y in geo.inv_albers(q / S)])
        out.append(rings)
    l['denv'] = out
    print(l['zh'], [f'{n}: {len(r)}' for n, r in zip(l['dia'], out)])
json.dump(d, open(f, 'w'), ensure_ascii=False, separators=(',', ':'))

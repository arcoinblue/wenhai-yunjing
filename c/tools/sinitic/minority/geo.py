import json, numpy as np, math
T=json.load(open('../../../data/sinitic/cn.topo.json'))
sc,tr=T['transform']['scale'],T['transform']['translate']
def dec(arc):
    x=y=0; out=[]
    for dx,dy in arc:
        x+=dx;y+=dy; out.append((x*sc[0]+tr[0], y*sc[1]+tr[1]))
    return np.array(out)
ARCS=[dec(a) for a in T['arcs']]
GEOMS=T['objects']['c']['geometries']
def rings(g):
    polys = [g['arcs']] if g['type']=='Polygon' else g['arcs']
    for poly in polys:
        for ring in poly: yield ring
def ring_pts(ring):
    pts=[]
    for i in ring:
        a=ARCS[i] if i>=0 else ARCS[~i][::-1]
        pts.extend(a[1:] if pts else a)
    return np.array(pts)
# Albers equal-area conic, parallels 25/47, lon0 105 (same as the site's d3 projection)
p1,p2,l0,phi0=map(math.radians,(25,47,105,36))
n=(math.sin(p1)+math.sin(p2))/2; C=math.cos(p1)**2+2*n*math.sin(p1); r0=math.sqrt(C-2*n*math.sin(phi0))/n
def albers(ll):
    ll=np.asarray(ll,float); lam=np.radians(ll[...,0])-l0; phi=np.radians(ll[...,1])
    r=np.sqrt(C-2*n*np.sin(phi))/n; th=n*lam
    return np.stack([r*np.sin(th), -(r0-r*np.cos(th))],-1)   # y down
def inv_albers(xy):
    xy=np.asarray(xy,float); x=xy[...,0]; y=-xy[...,1]
    r=np.sqrt(x*x+(r0-y)**2); th=np.arctan2(x,r0-y)
    phi=np.arcsin((C-(r*n)**2)/(2*n)); lam=th/n+l0
    return np.stack([np.degrees(lam),np.degrees(phi)],-1)
def prov_arcs():
    use={}
    for g in GEOMS:
        pv=g['properties']['pv']
        for ring in rings(g):
            for i in ring: use.setdefault(i if i>=0 else ~i,set()).add(pv)
    return [k for k,v in use.items() if len(v)>1], [k for k,v in use.items()]

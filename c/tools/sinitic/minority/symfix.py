"""Point symbols, second look. Each plate was viewed enlarged with the first-pass symbols drawn on it.
C2-3 and C2-10 were right as they stood. Others are redone here: by hand where there are few symbols
(pixel positions read off a gridded enlargement), by a tighter rule where there are many."""
import sys; sys.path.insert(0,'.')
import plate, pickle, numpy as np, cv2, json, gen, fam, sym
from yn_lib import shape
def ll(P,pts): return [[round(float(a),3),round(float(b),3)] for a,b in P.px2ll(np.array(pts,float))]
def blobs(P,m,mask,amin,amax):
    m=(m&(mask>0)).astype(np.uint8); out=[]
    for c in P.comps(m,minA=amin,eps=.5):
        r=c['ring']; w,h=r.max(0)-r.min(0)+1
        if c['area']<=amax and 0.6<w/h<1.67: c['shp']=shape(c); c['ext']=c['area']/(w*h); out.append(c)
    return out
def dedupe(pts,d=7):
    keep=[]
    for p in pts:
        if all((p[0]-q[0])**2+(p[1]-q[1])**2>d*d for q in keep): keep.append(p)
    return keep
def ykind(P,q):
    # yellow symbols told apart by where the width sits: square full, triangle wide at one end, diamond wide in the middle
    ring=q['ring']; x0,y0=np.floor(ring.min(0)).astype(int); x1,y1=np.ceil(ring.max(0)).astype(int)
    m=np.zeros((y1-y0+1,x1-x0+1),np.uint8); cv2.fillPoly(m,[np.round(ring-[x0,y0]).astype(np.int32)],1)
    w=m.sum(1).astype(float); n=len(w)
    if n<5: return None
    t,mid,bt=w[:n//3].mean(),w[n//3:n-n//3].mean(),w[n-n//3:].mean(); W=w.max()
    if min(t,bt)>0.72*W: return 'ewenke'
    if bt>1.45*t and bt>=mid*0.9: return 'elunchun'
    if t>1.45*bt and t>=mid*0.9: return 'hezhe'
    if mid>1.2*max(t,bt): return 'man'
    return 'ewenke' if q['ext']>0.7 else None
todo=sys.argv[1:]
if 'C2-11' in todo:
    P=gen.load('C2-11',3200000)
    pts=dict(geman=[(1925.5,1868),(1977.5,1881.8),(1903.8,1895),(1875.8,1919.5),(1944.3,1922.5),(1842,1952.5),(1885.5,1958.8),(1924.5,1964.5),(1885,1987.5),(1914.3,2016.3)],
      zha=[(2005,1887.5),(1980.5,1909.3),(2003,1916.3),(2023.8,1961.3)],
      darang=[(1994.8,1940),(2007.8,1992),(2050.3,2008),(2017,2018.3),(1941.8,2026),(1985,2034.5),(2051,2035.5),(2020.8,2052.8),(2001.5,2075.3)],
      bengru=[(974,1741.3),(960.3,1750.8),(985.8,1760.8),(965,1769.3),(946.8,1775.8),(993.8,1775.8),(977.5,1786.3),(948.3,1798)],
      dulong=[(2398,1940)],naxi=[(2474,1793)])
    sym.put('C2-11.json',{k:ll(P,v) for k,v in pts.items()}); print('C2-11',{k:len(v) for k,v in pts.items()})
if 'C2-1' in todo:
    c=sym.J['C2-1']; P=gen.load('C2-1',4800000); a=P.a; r,g,b=a[...,0],a[...,1],a[...,2]
    mask=cv2.erode(P.prov_mask(c['provs']),plate.K(3))*fam.frame_mask(P,c['ex']+[(0,0,2362,560)])
    out={k:[] for k in c['syms']}
    mg=np.zeros((P.H,P.W),np.uint8)       # 蒙古语 is hatched in the same green: nothing inside its areas counts as a 达斡尔语 square
    for ring in json.load(open('C2-1.json'))['langs']['mongol']['patches']: cv2.fillPoly(mg,[P.ll2px(ring).astype(np.int32)],1)
    mg=cv2.dilate(mg,plate.K(7))
    for q in blobs(P,(g>185)&(r>120)&(r<195)&(b>110)&(b<190)&(g-r>22),mask*(1-mg),18,110):
        if q['ext']>0.55: out['dawoer'].append(q['cen'])
    for q in blobs(P,(r>225)&(g>220)&(b<205)&(r-b>35),mask,25,260):          # yellow: 满 diamond, 鄂温克 square, 鄂伦春 triangle up, 赫哲 triangle down
        k=ykind(P,q)
        if k: out[k].append(q['cen'])
    for q in blobs(P,(r>150)&(g<90)&(b>70)&(b<165),mask*(1-fam.border_band(P,21)),20,170):   # 柯尔克孜语: magenta dots
        if q['ext']>0.55: out['kirgiz'].append(q['cen'])
    out={k:dedupe(v) for k,v in out.items()}
    # by eye, after enlarging each doubtful one
    def near(p,q,d=14): return (p[0]-q[0])**2+(p[1]-q[1])**2<d*d
    def take(k,q):
        hit=[p for p in out[k] if near(p,q)]; out[k]=[p for p in out[k] if not near(p,q)]; return hit
    for q in [(1323,1139),(810,1228)]: out['elunchun']+=take('man',q)
    out['hezhe']+=take('man',(1968,1222)); take('man',(572,1655))
    for q in [(688,2218),(378,2752),(600,1785)]: take('dawoer',q)
    for k in ('man','hezhe','elunchun'):
        h=take(k,(917,1345))
        if h: out['ewenke']+=h
    out['elunchun']+=take('man',(962,602)); out['ewenke']+=take('hezhe',(331,1317))
    print('man at',[tuple(int(v) for v in p) for p in out['man']],'hezhe at',[tuple(int(v) for v in p) for p in out['hezhe']])
    sym.put('C2-1.json',{k:ll(P,v) if v else [] for k,v in out.items()}); print('C2-1',{k:len(v) for k,v in out.items()})

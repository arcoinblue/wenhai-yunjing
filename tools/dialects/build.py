import sys, json, numpy as np, cv2
from scipy import ndimage
from shapely.geometry import shape, Polygon, MultiPolygon, mapping
from shapely.ops import unary_union
from shapely.validation import make_valid
sys.path.insert(0,'/home/claude/scripts')
from projlib import Proj
name=sys.argv[1]
cfg=json.load(open('/home/claude/work/buildcfg.json'))
P=Proj(name); g=P.g
D=np.load(f'/home/claude/work/{name}_D.npy').astype(np.int32)  # filled? no: we recompute
lab=np.load(f'/home/claude/work/{name}_lab.npy')
keys=json.load(open(f'/home/claude/work/{name}_keys.json'))
res=json.load(open(f'/home/claude/work/{name}_assign.json'))
muni=json.load(open('/home/claude/geo/muni.geojson'))['features']
S=json.load(open(f'/home/claude/work/seeds_{name}.json'))
# rebuild unfilled label raster from seeds (same as assign)
kid={k:i+1 for i,k in enumerate(keys)}
lut=np.zeros(lab.max()+1,np.int32); kk=lab.shape[1]/1414
for key,pts in S.items():
    for x,y in pts:
        X,Y=int(x*kk),int(y*kk); r=0
        while True:
            w=lab[max(0,Y-r):Y+r+1,max(0,X-r):X+r+1]; v=w[w>0]
            if len(v) or r>40: break
            r+=2
        if len(v): lut[np.bincount(v).argmax()]=kid[key]
D0=lut[lab]
def prefshort(n): return n if n=='北海道' else n[:-1]
def inv(px):
    # pixel -> lonlat with field correction (fixed point)
    q=np.asarray(px,float); p=q.copy()
    x0,y0=g['x0'],g['y0']
    def ip(p):
        x=(p[:,0]-x0)/1000; y=(p[:,1]-y0)/1000; cols=[]
        for i in range(4):
            for j in range(4-i): cols.append(x**i*y**j)
        A=np.stack(cols,-1); return np.stack([A@g['ilon'],A@g['ilat']],-1)
    ll=ip(p)
    for _ in range(4):
        pp=P.fwd(ll); ll=ll+ (ip(q)-ip(pp))
    return ll
traced_cache={}
def traced(pref):
    if pref in traced_cache: return traced_cache[pref]
    ks=[i+1 for i,k in enumerate(keys) if k.startswith(pref+':')]
    Dp=np.where(np.isin(D0,ks),D0,0)
    _,ind=ndimage.distance_transform_edt(Dp==0,return_indices=True)
    Dpf=Dp[ind[0],ind[1]]
    out={}
    for k in ks:
        m=(Dpf==k).astype(np.uint8)
        cs,hier=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_SIMPLE)
        polys=[]
        if hier is None: continue
        hier=hier[0]
        for i,c in enumerate(cs):
            if hier[i][3]!=-1 or len(c)<4: continue
            ext=cv2.approxPolyDP(c,1.5,True)[:,0,:]
            if len(ext)<4: continue
            holes=[]
            j=hier[i][2]
            while j!=-1:
                h=cv2.approxPolyDP(cs[j],1.5,True)[:,0,:]
                if len(h)>=4: holes.append(inv(h+0.5))
                j=hier[j][0]
            pg=make_valid(Polygon(inv(ext+0.5),holes))
            polys.append(pg)
        out[keys[k-1]]=unary_union(polys)
    traced_cache[pref]=out
    return out
feats=[]; log=[]
PAGES={'hokkaidotohoku':range(1,8),'kantochubu':range(8,24),'kinkichugokushikoku':range(24,40),'kyushuryukyu':range(40,47)}
allm={str(i):res.get(str(i)) for i,f in enumerate(muni) if f['properties']['pref'] in PAGES[name]}
for mi,v in allm.items():
    mi=int(mi); pr=muni[mi]['properties']
    if v is None:
        full0=pr['N03_001']+pr['name']
        if pr['N03_007'] in cfg['exclude']: continue
        if full0 in cfg['override']:
            v={'top':[]}
        else:
            log.append(('UNASSIGNED (not on page)',full0)); continue
    if pr['N03_007'] in cfg['exclude']: continue
    full=pr['N03_001']+pr['name']
    pref=prefshort(pr['N03_001'])
    own=[r for r in v['top'] if r[0].startswith(pref+':')]
    geom=make_valid(shape(muni[mi]['geometry']))
    ov=cfg['override'].get(full)
    mode=cfg['trace_prefs'].get(pref,'whole')
    if ov and ov!='trace':
        feats.append(dict(key=ov,muni=full,code=pr['N03_007'],mode='override',geom=geom)); continue
    tot=sum(r[1] for r in own)
    if full in cfg.get('parts',{}):
        polys=list(geom.geoms) if geom.geom_type=='MultiPolygon' else [geom]
        from shapely.geometry import Point
        rest=[]
        for pg in polys:
            hit=[k for x,y,k in cfg['parts'][full] if pg.contains(Point(x,y)) or pg.distance(Point(x,y))<0.01]
            if hit: feats.append(dict(key=hit[0],muni=full,code=pr['N03_007'],mode='part',geom=pg))
            else: rest.append(pg)
        geom=unary_union(rest)
    if full in cfg.get('parts_bbox',{}):
        polys=list(geom.geoms) if geom.geom_type=='MultiPolygon' else [geom]
        rest=[]
        for pg in polys:
            rp=pg.representative_point(); hit=[b[4] for b in cfg['parts_bbox'][full] if b[0]<=rp.x<=b[2] and b[1]<=rp.y<=b[3]]
            if hit: feats.append(dict(key=hit[0],muni=full,code=pr['N03_007'],mode='part',geom=pg))
            else: rest.append(pg)
        geom=unary_union(rest)
    if not own or tot<0.3:
        mode='trace'; log.append(('NO/LOW OWN-PREF LABEL -> trace',full,v['top']))
    if ov=='trace' or mode=='trace':
        T=traced(pref); pieces=[]
        for k,tp in T.items():
            it=geom.intersection(tp)
            if not it.is_empty and it.area>0: pieces.append((k,it))
        A=sum(p[1].area for p in pieces) or 1
        big=[(k,p) for k,p in pieces if p.area/A>0.03]
        if len(big)<=1:
            k=max(pieces,key=lambda t:t[1].area)[0] if pieces else own[0][0]
            feats.append(dict(key=k,muni=full,code=pr['N03_007'],mode='whole',geom=geom))
        else:
            # absorb small pieces + gaps into largest piece
            main=max(big,key=lambda t:t[1].area)[0]
            others=unary_union([p for k,p in big if k!=main])
            mainpart=geom.difference(others)
            feats.append(dict(key=main,muni=full,code=pr['N03_007'],mode='traced',geom=mainpart))
            for k,p in big:
                if k!=main: feats.append(dict(key=k,muni=full,code=pr['N03_007'],mode='traced',geom=p.intersection(geom)))
            log.append(('TRACED',full,[(k,round(p.area/A,3)) for k,p in big]))
    elif pref not in cfg.get('noauto_prefs',[]) and any(r[1]/tot>=0.12 and r[2]>=3.0 for r in own[1:]):
        T=traced(pref); pieces=[]
        for k,tp in T.items():
            it=geom.intersection(tp)
            if not it.is_empty and it.area>0: pieces.append((k,it))
        A=sum(p[1].area for p in pieces) or 1
        big=[(k,p) for k,p in pieces if p.area/A>0.06]
        main=max(big,key=lambda t:t[1].area)[0]
        others=unary_union([p for k,p in big if k!=main])
        feats.append(dict(key=main,muni=full,code=pr['N03_007'],mode='traced',geom=geom.difference(others)))
        for k,p in big:
            if k!=main: feats.append(dict(key=k,muni=full,code=pr['N03_007'],mode='traced',geom=p.intersection(geom)))
        log.append(('AUTO-TRACED',full,[(k,round(p.area/A,3)) for k,p in big]))
    else:
        k=own[0][0]
        feats.append(dict(key=k,muni=full,code=pr['N03_007'],mode='whole',geom=geom))
out={'type':'FeatureCollection','features':[]}
for f in feats:
    gm=f.pop('geom')
    if gm.geom_type=='GeometryCollection':
        gm=unary_union([x for x in gm.geoms if x.geom_type in('Polygon','MultiPolygon')])
    if gm.is_empty: continue
    out['features'].append({'type':'Feature','properties':f,'geometry':mapping(gm)})
json.dump(out,open(f'/home/claude/work/pieces_{name}.geojson','w'),ensure_ascii=False)
for l in log: print(l)
print(len(out['features']),'pieces')

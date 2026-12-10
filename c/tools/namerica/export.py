import numpy as np, json, cv2, csv
from scipy import ndimage as ndi
from pyproj import Proj
import shapely.geometry as sg
from skimage.color import lab2rgb
exec(open('seeds.py').read()); exec(open('gc.py').read())
names=json.load(open('names.json')); lab=np.load('out_lab.npy'); M=json.load(open('out_meta.json'))
ws=np.load('ws.npy'); Lsm=np.load('Lsm.npy')
X0,Y1,RES,OW,OH=M['X0'],M['Y1'],M['RES'],M['OW'],M['OH']; p=M['proj']
P=Proj(proj='poly',lat_0=p[0],lon_0=p[2],ellps='WGS84')
def toout(lon,lat):
    x,y=P(lon,lat); return (np.asarray(x)-X0)/RES,(Y1-np.asarray(y))/RES
# ---- glottolog
LG={r['Glottocode']:r for r in csv.DictReader(open('gl/languages.csv'))}
VAL={}
for r in csv.DictReader(open('gl/values.csv')):
    if r['Parameter_ID'] in('classification','aes','med'): VAL[(r['Language_ID'],r['Parameter_ID'])]=r
def glrec(code):
    g=LG[code]; cl=VAL.get((code,'classification')); anc=cl['Value'].split('/') if cl else []
    aes=VAL.get((code,'aes')); med=VAL.get((code,'med'))
    return {'t':'glang','code':code,'name':g['Name'],'iso':g['ISO639P3code'],'level':g['Level'],'lat':round(float(g['Latitude']),3) if g['Latitude'] else None,
      'lon':round(float(g['Longitude']),3) if g['Longitude'] else None,'countries':g['Countries'],
      'aes':aes['Code_ID'].split('-',1)[1].replace('_',' ') if aes else '','med':med['Code_ID'].split('-',1)[1].replace('_',' ') if med else '','cls':[LG[a]['Name'] for a in anc if a in LG]}, (LG[anc[0]]['Name'] if anc else None)
# ---- colours from the scan
ink_free=np.load('cedge.npy')<4
recs=[]; famcol={}
fills={}
for i,n in enumerate(names,1):
    m=(ws==i)&ink_free
    if m.sum()<5: m=ws==i
    if not m.any(): fills[n]=None; continue
    lb=Lsm[m].mean(0); rgb=(lab2rgb(lb[None,None,:])[0,0]*255).round().astype(int)
    fills[n]='#%02x%02x%02x'%tuple(rgb)
fills['Pawnee']=fills['Wichita']          # one Caddoan colour: the scan's two-tone Pawnee is a colouring slip
fills['Central Siberian Yupik']=fills["Central Alaskan Yup'ik"]
# ---- polygons
def rings_of(mask):
    cs,hier=cv2.findContours(mask.astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    out=[]
    for c in cs:
        if cv2.contourArea(c)<2.5: continue
        a=cv2.approxPolyDP(c,0.7,True)[:,0,:].astype(float)
        if len(a)<3: continue
        out.append(a)
    return out
def path(rings): return ''.join('M'+' '.join(f'{x:.1f},{y:.1f}' for x,y in r)+'Z' for r in rings)
fams={}
for i,n in enumerate(names,1):
    m=lab==i
    if n=='uninhabited' or not m.any(): continue
    # grow by half a pixel so neighbours meet without hairline gaps
    rings=[r+0.5 for r in rings_of(m)]
    cc,nc=ndi.label(m); sizes=ndi.sum(m,cc,range(1,nc+1)); big=cc==(np.argmax(sizes)+1)
    sl=ndi.find_objects(big.astype(np.uint8))[0]; dt=ndi.distance_transform_edt(np.pad(big[sl],1))[1:-1,1:-1]
    y,x=np.unravel_index(dt.argmax(),dt.shape); lp=[int(x+sl[1].start)+0.5,int(y+sl[0].start)+0.5,round(float(dt.max())*2,1)]
    ys,xs=np.nonzero(m)
    fam0=S[n][0]; code=GC.get(n) or ''
    r={'t':'R','id':'R%d'%i,'name':n,'d':path(rings),'lp':lp,'bb':[int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1],
       'area':round(float(m.sum())*RES*RES/1e6),'fill':fills[n]}
    if n in NUM: r['no']=NUM[n]
    if code:
        g,top=glrec(code); r['gl']=code
        if g['level']=='family' and not g['cls']: top=g['name']
        fam=top or 'Isolate'
        if code not in [x.get('code') for x in recs if x['t']=='glang']: recs.append(g)
    else: fam={'Algic':'Algic','Iroquoian':'Iroquoian'}[fam0]
    r['fam']=fam; fams.setdefault(fam,[]).append(r)
    recs.append(r)
# neighbours: shared border length in output pixels (~2.5 km each)
pairs={}
for a,b in ((lab[:,1:],lab[:,:-1]),(lab[1:,:],lab[:-1,:])):
    m=(a!=b)&(a>0)&(b>0); x=np.minimum(a[m],b[m]); y=np.maximum(a[m],b[m])
    for (u,v),c in zip(*np.unique(np.c_[x,y],axis=0,return_counts=True)) if False else []: pass
    k=x.astype(np.int64)*1000+y; uk,cn=np.unique(k,return_counts=True)
    for kk,c in zip(uk,cn): pairs[int(kk)]=pairs.get(int(kk),0)+int(c)
byid={r['id']:r for r in recs if r['t']=='R'}
for kk,c in pairs.items():
    u,v=kk//1000,kk%1000
    if c<3: continue
    for a,b in ((u,v),(v,u)):
        ra=byid.get('R%d'%a); rb=byid.get('R%d'%b)
        if ra and rb: ra.setdefault('nb',[]).append(['R%d'%b,round(c*RES/1000)])
for r in byid.values(): r.get('nb',[]).sort(key=lambda x:-x[1])
for f,rs in fams.items():
    big=max(rs,key=lambda r:r['area'])
    recs.append({'t':'fam','name':f,'colour':big['fill'],'n':len(rs)})
# ---- base: land, lakes, borders
def projgeom(g,tol=0.6):
    out=[]
    for pg in getattr(g,'geoms',[g]):
        if pg.geom_type!='Polygon': continue
        rs=[]
        for ring in [pg.exterior,*pg.interiors]:
            x,y=toout(*np.array(ring.coords).T); ls=sg.LineString(np.c_[x,y]).simplify(tol)
            c=np.array(ls.coords)
            if len(c)>=4: rs.append(c)
        if rs: out.append(rs)
    return out
box=sg.box(-0.05*OW,-0.05*OH,1.05*OW,1.05*OH)
def clipd(fn,minarea=0):
    ds=[]
    for f in json.load(open(fn))['features']:
        g=sg.shape(f['geometry'])
        if g.bounds[0]>-5 or g.bounds[2]<-180 or g.bounds[3]<5: continue
        for rs in projgeom(g):
            pg=sg.Polygon(rs[0],rs[1:])
            if not pg.is_valid: pg=pg.buffer(0)
            pg=pg.intersection(box)
            if pg.is_empty or pg.area<minarea: continue
            for q in getattr(pg,'geoms',[pg]):
                if q.geom_type=='Polygon': ds.append([np.array(q.exterior.coords)]+[np.array(i.coords) for i in q.interiors])
    return ''.join(path(rs) for rs in ds)
recs.append({'t':'land','d':clipd('ne/ne_50m_land.geojson',0.5)})
recs.append({'t':'lake','d':clipd('ne/ne_50m_lakes.geojson',1.5)})
bd=[]
for f in json.load(open('ne/borders.geojson'))['features']:
    g=sg.shape(f['geometry'])
    if g.bounds[0]>-50 or g.bounds[3]<10 or g.bounds[2]<-180: continue
    for ln in getattr(g,'geoms',[g]):
        x,y=toout(*np.array(ln.coords).T); c=np.array(sg.LineString(np.c_[x,y]).simplify(0.6).coords)
        if ((c[:,0]>0)&(c[:,0]<OW)&(c[:,1]>0)&(c[:,1]<OH)).any(): bd.append('M'+' '.join(f'{a:.1f},{b:.1f}' for a,b in c))
recs.append({'t':'border','d':''.join(bd)})
recs.insert(0,{'t':'meta','w':OW,'h':OH,'res_km':RES/1000,'proj':'polyconic lat0=%.2f lon0=%.2f'%(p[0],p[2])})
json.dump(recs,open('namerica.json','w'),ensure_ascii=False,separators=(',',':'))
import os; print(os.path.getsize('namerica.json')/1e6,'MB',len([r for r in recs if r['t']=='R']),'regions',sorted((f,len(v)) for f,v in fams.items()))

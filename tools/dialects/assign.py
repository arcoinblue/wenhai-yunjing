import sys, json, numpy as np, cv2
from scipy import ndimage
name=sys.argv[1]
lab=np.load(f'/home/claude/work/{name}_lab.npy'); mr=np.load(f'/home/claude/work/{name}_mr.npy')
S=json.load(open(f'/home/claude/work/seeds_{name}.json'))
keys=sorted(S); kid={k:i+1 for i,k in enumerate(keys)}
lut=np.zeros(lab.max()+1,np.int32)
kk=lab.shape[1]/1414
for key,pts in S.items():
    for x,y in pts:
        X,Y=int(x*kk),int(y*kk); r=0
        while True:
            w=lab[max(0,Y-r):Y+r+1,max(0,X-r):X+r+1]; v=w[w>0]
            if len(v) or r>40: break
            r+=2
        if not len(v): print('SEED MISS',key,x,y); continue
        c=np.bincount(v).argmax()
        if lut[c] and lut[c]!=kid[key]: print('CONFLICT',key,keys[lut[c]-1],x,y)
        lut[c]=kid[key]
D=lut[lab]
# nearest fill for unlabeled pixels
dist,ind=ndimage.distance_transform_edt(D==0,return_indices=True)
Df=D[ind[0],ind[1]]
np.save(f'/home/claude/work/{name}_D.npy',Df.astype(np.int16))
json.dump(keys,open(f'/home/claude/work/{name}_keys.json','w'),ensure_ascii=False)
muni=json.load(open('/home/claude/geo/muni.geojson'))['features']
g=json.load(open(f'/home/claude/work/georef_{name}.json'))
# px per km: use lat derivative
sys.path.insert(0,'/home/claude/scripts')
from projlib import Proj
P=Proj(name)
c0=np.array([[g['lon0'],g['lat0']],[g['lon0'],g['lat0']+0.1]]); pp=P.fwd(c0); pxkm=np.hypot(*(pp[1]-pp[0]))/11.1
print('px/km',round(pxkm,2))
objs=ndimage.find_objects(mr+1)
res={}
for i,sl in enumerate(objs):
    if sl is None: continue
    mi=i
    sub=(mr[sl]==mi)
    if sub.sum()<20: continue
    dd=cv2.distanceTransform(np.pad(sub.astype(np.uint8),1),cv2.DIST_L2,3)[1:-1,1:-1]
    lab1=D[sl]; labf=Df[sl]
    use=lab1 if (sub&(lab1>0)).sum()>=50 else labf
    tot=(sub&(use>0)).sum()
    rows=[]
    for kk_ in np.unique(use[sub]):
        if kk_==0: continue
        msk=sub&(use==kk_)
        rows.append([keys[kk_-1],round(float(msk.sum()/tot),3),round(float(dd[msk].max()/pxkm),2)])
    rows.sort(key=lambda r:-r[1])
    pr=muni[mi]['properties']
    res[mi]=dict(name=pr['N03_001']+pr['name'],px=int(sub.sum()),maxdepth=round(float(dd.max()/pxkm),2),top=rows)
json.dump(res,open(f'/home/claude/work/{name}_assign.json','w'),ensure_ascii=False,indent=0)
amb=[(v['name'],v['maxdepth'],v['top']) for v in res.values() if v['top'][0][1]<0.97 and any(r[1]>0.03 and r[2]>1.5 for r in v['top'][1:])]
print(len(res),'municipalities;',len(amb),'with deep minority')
for a in amb: print(a)

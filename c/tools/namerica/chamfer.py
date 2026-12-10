import numpy as np, json, cv2
from pyproj import Proj
from PIL import Image
from scipy import ndimage as ndi
from scipy.optimize import minimize
import shapely.geometry as sg
im=np.asarray(Image.open(__import__('os').environ.get('SCAN','americas.png')).convert('RGB')).astype(int)
bh=np.load('bh.npy'); g=im.mean(2)
ink=(bh>35)|(g<60)
white=(im.min(2)>238)&(im.max(2)-im.min(2)<10)&~ink
white=ndi.binary_opening(white,iterations=2)
near=ndi.binary_dilation(white,iterations=5)
edge=ink&near
D=ndi.distance_transform_edt(~edge)
H,W=D.shape
FR={'L':(30,1062,1195,3320),'R':(1275,1062,2320,3320)}
# sample coast points every ~5 km
pts=[]
for fn in ['ne/ne_50m_land.geojson','ne/ne_50m_lakes.geojson']:
    for f in json.load(open(fn))['features']:
        gg=sg.shape(f['geometry'])
        if gg.bounds[2]<-175 or gg.bounds[0]>-50 or gg.bounds[3]<18 or gg.bounds[1]>76: continue
        for poly in getattr(gg,'geoms',[gg]):
            if poly.area<0.05: continue
            for ring in [poly.exterior,*poly.interiors]:
                ls=sg.LineString(ring.coords)
                n=max(2,int(ls.length/0.05))
                for t in np.linspace(0,1,n,endpoint=False):
                    q=ls.interpolate(t,normalized=True); pts.append((q.x,q.y))
pts=np.array(pts); pts=pts[(pts[:,0]<-50)&(pts[:,0]>-175)&(pts[:,1]>18)]
print('pts',len(pts))
F=json.load(open('fit0.json'))
def mk(p): return Proj(proj='lcc',lat_1=p[0],lat_2=p[1],lon_0=p[2],lat_0=40,ellps='WGS84')
CLIP=25
def unpack(v): return v[:3],{'L':v[3:9].reshape(3,2),'R':v[9:15].reshape(3,2)}
def cost(v,detail=False):
    p,A=unpack(v)
    if not (0<p[0]<85 and 0<p[1]<85 and -140<p[2]<-60): return 1e6
    P=mk(p); x,y=P(pts[:,0],pts[:,1]); X=np.c_[x,y,np.ones(len(x))]
    tot=0;out={}
    for k,(x0,y0,x1,y1) in FR.items():
        q=X[SEL[k]]@A[k]; m=(q[:,0]>0)&(q[:,0]<W-1)&(q[:,1]>0)&(q[:,1]<H-1)
        d=np.full(len(q),float(CLIP)); qq=q[m].astype(int); d[m]=np.minimum(D[qq[:,1],qq[:,0]],CLIP)
        c=d.mean(); out[k]=(c,m.sum()); tot+=c
    return (tot,out) if detail else tot
SEL={}
_P=mk(F['proj']); _x,_y=_P(pts[:,0],pts[:,1]); _X=np.c_[_x,_y,np.ones(len(_x))]
for k,(x0,y0,x1,y1) in FR.items():
    q=_X@np.array(F['aff'][k]); SEL[k]=(q[:,0]>x0+15)&(q[:,0]<x1-15)&(q[:,1]>y0+15)&(q[:,1]<y1-15)
    print(k,SEL[k].sum())
v0=np.r_[F['proj'],np.array(F['aff']['L']).ravel(),np.array(F['aff']['R']).ravel()]
print(cost(v0,True))
# scale affine params for optimizer
sc=np.abs(v0)+1e-3
for it in range(3):
    r=minimize(lambda u:cost(u*sc),v0/sc,method='Powell',options={'maxiter':4000,'xtol':1e-4,'ftol':1e-5})
    v0=r.x*sc; print(it,cost(v0,True))
p,A=unpack(v0)
json.dump({'proj':list(p),'aff':{k:A[k].tolist() for k in A}},open('fit1.json','w'))

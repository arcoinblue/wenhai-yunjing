import numpy as np, json, cv2, csv
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from pyproj import Proj
import shapely.geometry as sg, shapely.ops as so
from skimage.color import lab2rgb
exec(open('seeds.py').read()); exec(open('gc.py').read())
F=json.load(open('fit_poly_seam.json')); p=F['proj']
P=Proj(proj='poly',lat_0=p[0],lon_0=p[2],ellps='WGS84')
A={k:np.array(v) for k,v in F['aff'].items()}          # [x,y,1] @ A -> source px
ws=np.load('ws.npy'); names=json.load(open('names.json')); NL=len(names)
SH,SW=ws.shape
RECT={'L':(25,1066,1187,3324),'R':(1253,1064,2330,3330)}
from matplotlib.path import Path
FRAME={'L':Path([(25,1066),(1132,1066),(1132,1770),(1187,1830),(1187,3324),(25,3324)]),
       'R':Path([(1253,1064),(2330,1064),(2330,3330),(1318,3330),(1318,1842),(1253,1775)])}
def edged(k,q):
    x,y=q[:,0],q[:,1]
    if k=='L': xr=np.where(y<1770,1132,np.where(y<1830,1132+(y-1770)*55/60,1187)); return xr-x
    xl=np.where(y<1775,1253,np.where(y<1842,1253+(y-1775)*65/67,1318)); return x-xl
def inv(k,px):  # source px -> projected
    M=A[k]; B=M[:2]; t=M[2]; return (np.asarray(px,float)-t)@np.linalg.inv(B)
# projected extent = union of panel rects
cs=[]
for k,(x0,y0,x1,y1) in RECT.items(): cs+=list(inv(k,[[x0,y0],[x1,y0],[x0,y1],[x1,y1]]))
cs=np.array(cs); X0,Y0=cs.min(0); X1,Y1=cs.max(0)
RES=2500.0  # metres per output pixel
OW=int((X1-X0)/RES)+1; OH=int((Y1-Y0)/RES)+1
print('extent km',(X1-X0)/1e3,(Y1-Y0)/1e3,'raster',OW,OH)
gx,gy=np.meshgrid(X0+(np.arange(OW)+.5)*RES, Y1-(np.arange(OH)+.5)*RES)   # row 0 = north
XY=np.c_[gx.ravel(),gy.ravel(),np.ones(gx.size)]
best=np.zeros(gx.size,np.int32); bestd=np.full(gx.size,-1.0); cover=np.zeros(gx.size,bool)
for k,(x0,y0,x1,y1) in RECT.items():
    q=XY@A[k]; inside=(q[:,0]>x0)&(q[:,0]<x1)&(q[:,1]>y0)&(q[:,1]<y1)
    inside[inside]=FRAME[k].contains_points(q[inside])
    qi=q[inside].astype(int); lab=ws[qi[:,1],qi[:,0]]
    edge=edged(k,q[inside])
    idx=np.nonzero(inside)[0]
    take=(lab>0)&(edge>14)&((best[idx]==0)|(edge>bestd[idx]))
    best[idx[take]]=lab[take]; bestd[idx[take]]=edge[take]; cover[idx]=True
best=best.reshape(OH,OW); cover=cover.reshape(OH,OW)
qL=XY@A['L']; qR=XY@A['R']
seam=((np.abs(edged('L',qL))<45)&(qL[:,1]>1060)&(qL[:,1]<3330))|((np.abs(edged('R',qR))<45)&(qR[:,1]>1060)&(qR[:,1]<3335))
seam=seam.reshape(OH,OW)
# Natural Earth land / lakes rasterised in the output grid
def toout(lon,lat):
    x,y=P(lon,lat); return (np.asarray(x)-X0)/RES, (Y1-np.asarray(y))/RES
def polys(fn,bb=(-180,10,-10,85)):
    out=[]
    for f in json.load(open(fn))['features']:
        g=sg.shape(f['geometry']); g=g.intersection(sg.box(*bb))
        if g.is_empty: continue
        for pg in getattr(g,'geoms',[g]):
            if pg.geom_type=='Polygon': out.append(pg)
    return out
land=polys('ne/ne_50m_land.geojson'); lakes=[pg for pg in polys('ne/ne_50m_lakes.geojson') if pg.area>0.02]
def rast(pgs):
    im=Image.new('L',(OW,OH),0); d=ImageDraw.Draw(im)
    for pg in pgs:
        x,y=toout(*np.array(pg.exterior.coords).T); d.polygon(list(zip(x,y)),fill=255)
        for r in pg.interiors:
            x,y=toout(*np.array(r.coords).T); d.polygon(list(zip(x,y)),fill=0)
    return np.asarray(im)>0
LAND=rast(land)&~rast(lakes)
lab=np.where(LAND,best,0)
# coast misfit: land pixels left empty next to labelled ones take the nearest label (up to ~25 km)
dist,(iy,ix)=ndi.distance_transform_edt(lab==0,return_indices=True)
fill=LAND&(lab==0)&((dist<=10)|(seam&(dist<=26)))
lab[fill]=lab[iy,ix][fill]
# St Lawrence Island = Central Siberian Yupik
csy=names.index('Central Siberian Yupik')+1
sli=[pg for pg in land if pg.contains(sg.Point(-170.0,63.4))]
if sli: lab[rast(sli)]=csy
# uninhabited is not a language area
unin=names.index('uninhabited')+1
np.save('out_lab.npy',lab); np.save('out_land.npy',LAND)
json.dump({'X0':X0,'Y1':Y1,'RES':RES,'OW':OW,'OH':OH,'proj':p},open('out_meta.json','w'))
print('done',np.unique(lab).size)

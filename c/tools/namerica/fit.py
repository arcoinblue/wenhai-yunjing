import numpy as np, json
from pyproj import Proj
from scipy import ndimage as ndi
from scipy.optimize import minimize
import shapely.geometry as sg
# control points: (px,py) -> (lon,lat)
GB=sg.shape; lakes=json.load(open('ne/ne_50m_lakes.geojson'))
def lake(name):
    for f in lakes['features']:
        if f['properties'].get('name')==name: c=sg.shape(f['geometry']).centroid; return (c.x,c.y)
    raise KeyError(name)
CP={'L':[((837.8,1558.4),lake('Great Bear Lake')),((890.2,1742.7),lake('Great Slave Lake')),((543,2172),(-124.72,48.38)),
          ((578,2712),(-120.47,34.45)),((800,3197),(-109.9,22.88)),((185,1480),(-153.5,57.5)),((205,1075),(-170.0,63.4))],
    'R':[((1636.8,2398.3),lake('Lake Michigan')),((1955,3085),(-81.1,25.15)),((1715,2085),(-80.2,51.2)),((1730,2040),(-81.3,52.9)),((1810,3235),(-84.95,21.85))]}
print(CP)
def mk(p): return Proj(proj='lcc',lat_1=p[0],lat_2=p[1],lon_0=p[2],lat_0=40,ellps='WGS84')
def affine_fit(P,pairs):
    X=np.array([P(*ll) for _,ll in pairs]); Y=np.array([px for px,_ in pairs])
    A=np.c_[X,np.ones(len(X))]; M,*_=np.linalg.lstsq(A,Y,rcond=None); res=A@M-Y
    return M,np.sqrt((res**2).sum(1)).mean(),res
def cost(p):
    P=mk(p); return sum(affine_fit(P,CP[k])[1] for k in CP)
r=minimize(cost,[30,60,-100],method='Nelder-Mead',options={'maxiter':600})
print(r.x,r.fun)
P=mk(r.x)
for k in CP:
    M,e,res=affine_fit(P,CP[k]); print(k,e,np.round(res,1).tolist())
json.dump({'proj':list(r.x),'aff':{k:affine_fit(P,CP[k])[0].tolist() for k in CP}},open('fit0.json','w'))

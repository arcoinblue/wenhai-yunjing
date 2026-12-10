import numpy as np, json, sys
exec(open('chamfer.py').read().split("CLIP=25")[0])
F1=json.load(open('fit1.json')); v1=F1['v']
SEL={}
_P=mk(F['proj']); _x,_y=_P(pts[:,0],pts[:,1]); _X=np.c_[_x,_y,np.ones(len(_x))]
for k,(x0,y0,x1,y1) in FR.items():
    q=_X@np.array(F['aff'][k]); SEL[k]=(q[:,0]>x0+15)&(q[:,0]<x1-15)&(q[:,1]>y0+15)&(q[:,1]<y1-15)
exec(open('fit.py').read().split('print(CP)')[0])
SEAM_L=np.array([(1132,1100),(1132,1770),(1187,1830),(1187,2500),(1187,3300)],float)
SEAM_R=np.array([(1253,1100),(1253,1775),(1318,1842),(1318,2505),(1318,3305)],float)
KIND=sys.argv[1]
def mkp(p):
    if KIND=='lcc': return Proj(proj='lcc',lat_1=p[0],lat_2=p[1],lon_0=p[2],lat_0=40,ellps='WGS84')
    if KIND=='aea': return Proj(proj='aea',lat_1=p[0],lat_2=p[1],lon_0=p[2],lat_0=40,ellps='WGS84')
    return Proj(proj=KIND,lat_0=p[0],lon_0=p[2],ellps='WGS84')
init={'lcc':v1[:3],'aea':v1[:3],'laea':[50,1,-100],'aeqd':[50,1,-100],'stere':[50,1,-100],'poly':[40,1,-100]}[KIND]
CLIP=int(sys.argv[2]) if len(sys.argv)>2 else 12
def aff(s,th,t): return np.array([[s*np.cos(th),s*np.sin(th)],[s*np.sin(th),-s*np.cos(th)],t])
def unpack(v): return v[:3],{'L':aff(v[3]*1e-3,v[4],v[5:7]),'R':aff(v[7]*1e-3,v[8],v[9:11])}
def cost(v,detail=False):
    p,A=unpack(v)
    if not (0<p[0]<89 and 0<p[1]<89 and -150<p[2]<-50): return 1e6
    try: P=mkp(p)
    except Exception: return 1e6
    x,y=P(pts[:,0],pts[:,1]); X=np.c_[x,y,np.ones(len(x))]
    tot=0;out={}
    for k in FR:
        q=X[SEL[k]]@A[k]; m=np.isfinite(q).all(1)&(q[:,0]>0)&(q[:,0]<W-1)&(q[:,1]>0)&(q[:,1]<H-1)
        d=np.full(len(q),float(CLIP)); qq=q[m].astype(int); d[m]=np.minimum(D[qq[:,1],qq[:,0]],CLIP)
        out[k]=d.mean(); tot+=d.mean()
    ML=A['L']; MR=A['R']
    pr=(SEAM_L-ML[2])@np.linalg.inv(ML[:2]); q=np.c_[pr,np.ones(len(pr))]@MR
    sd=np.sqrt(((q-SEAM_R)**2).sum(1)).mean(); out['seam']=sd; tot+=0.3*sd
    return (tot,out) if detail else tot
# init similarity: fit from control points under this projection
P=mkp(init); v0=list(init)
for k in ('L','R'):
    X=np.array([P(*ll) for _,ll in CP[k]]); Y=np.array([px for px,_ in CP[k]])
    # similarity with flip: px = s*R*(x,-y)+t ; solve complex lsq
    z=X[:,0]-1j*X[:,1]; w=Y[:,0]+1j*Y[:,1]
    A=np.c_[z,np.ones(len(z))]; (a,t),*_=np.linalg.lstsq(A,w,rcond=None)
    v0+= [abs(a)*1e3,np.angle(a),t.real,t.imag]
v0=np.array(v0,float)
if KIND=='poly': v0=np.array(json.load(open('fit_poly.json'))['v'])
print(KIND,'init',cost(v0,True))
step=np.array([1,1,1,0.003,0.005,5,5,0.003,0.005,5,5])
for c in (25,CLIP):
    CLIP=c
    for it in range(2):
        r=minimize(lambda u:cost(v0+u*step),np.zeros(11),method='Powell',options={'maxiter':8000,'xtol':1e-3,'ftol':1e-6})
        v0=v0+r.x*step
    print(KIND,c,cost(v0,True))
p,A=unpack(v0)
json.dump({'kind':KIND,'proj':list(p),'aff':{k:A[k].tolist() for k in A},'v':list(v0)},open(f'fit_{KIND}_seam.json','w'))

"""One plate of the 少数民族语言卷 -> areas and symbols in lon/lat.
place(): find where the scan sits (scale is printed on the plate; position and tilt by matching
province borders), then a cubic fit.  classify(): legend colours, on a blurred copy so hatching reads as a tint."""
import sys, json, math, numpy as np, cv2
from scipy import ndimage, optimize
import geo
R_EARTH=6371000.
K=lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def dens(p,step=0.02):
    out=[p[0]]
    for i in range(1,len(p)):
        n=max(1,int(np.hypot(*(p[i]-p[i-1]))/step))
        for t in range(1,n+1): out.append(p[i-1]+(p[i]-p[i-1])*t/n)
    return np.array(out)
def _edge_arcs():   # province borders plus the outer edge (national border, coast)
    use={}
    for g in geo.GEOMS:
        for ring in geo.rings(g):
            for i in ring: use.setdefault(i if i>=0 else ~i,[]).append(g['properties']['pv'])
    return [k for k,v in use.items() if len(v)==1 or len(set(v))>1]
_pa=_edge_arcs(); BPTS=np.concatenate([dens(geo.ARCS[i]) for i in _pa]); BP=geo.albers(BPTS)
def border_mask(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    m=(r>90)&(r<205)&(g<85)&(b>50)&(b<160)&(r-g>70)
    return ndimage.binary_opening(m,iterations=2)
class Plate:
    def __init__(s,img,scale,dpi=200):
        s.a=cv2.cvtColor(cv2.imread(img),cv2.COLOR_BGR2RGB).astype(np.int16); s.H,s.W=s.a.shape[:2]
        s.ppu=R_EARTH/(scale*0.0254/dpi)            # pixels per projection unit
        s.mpp=scale*0.0254/dpi
    def place(s,exclude=(),center=None,win=350e3,cps=None):
        m=border_mask(s.a)
        for x0,y0,x1,y1 in exclude: m[y0:y1,x0:x1]=False
        s.bm=m; f=6
        if cps:   # hand-read control points ((lon,lat),(x,y)) instead of the automatic search
            Pc=geo.albers(np.array([c[0] for c in cps],float)); Q=np.array([c[1] for c in cps],float); A=[];Bv=[]
            for (x,y),(u,v) in zip(Pc,Q): A+=[[x,-y,1,0],[y,x,0,1]]; Bv+=[u,v]
            sol=np.linalg.lstsq(np.array(A),np.array(Bv),rcond=None)[0]
            print('control points, residual px',np.hypot(*(np.stack([sol[0]*Pc[:,0]-sol[1]*Pc[:,1]+sol[2],sol[1]*Pc[:,0]+sol[0]*Pc[:,1]+sol[3]],1)-Q).T).round(1))
            return s._refine(m,sol)
        small=cv2.resize(cv2.GaussianBlur(m.astype(np.float32),(0,0),6),(s.W//f,s.H//f),interpolation=cv2.INTER_AREA)
        best=None
        for rot in np.arange(-10,10.01,1.0):
            th=math.radians(rot); c,sn=math.cos(th),math.sin(th); k=s.ppu/f
            q=np.stack([k*(c*BP[:,0]-sn*BP[:,1]),k*(sn*BP[:,0]+c*BP[:,1])],1); o=q.min(0)-5; q-=o
            cw,ch=int(q[:,0].max())+6,int(q[:,1].max())+6
            can=np.zeros((ch,cw),np.float32); can[q[:,1].astype(int),q[:,0].astype(int)]=1
            can=cv2.GaussianBlur(can,(0,0),1.2)
            res=cv2.matchTemplate(can,small,cv2.TM_CCORR)
            if center is not None:   # keep only positions that put the plate's middle near the hint
                h=geo.albers(np.array([center],float))[0]; hq=np.array([k*(c*h[0]-sn*h[1]),k*(sn*h[0]+c*h[1])])-o
                tx,ty=hq[0]-small.shape[1]/2,hq[1]-small.shape[0]/2; w=win/s.mpp/f
                yy,xx=np.ogrid[:res.shape[0],:res.shape[1]]; res=np.where((xx-tx)**2+(yy-ty)**2<w*w,res,0).astype(np.float32)
            _,v,_,loc=cv2.minMaxLoc(res)
            if best is None or v>best[0]: best=(v,rot,loc,o)
        v,rot,loc,o=best; th=math.radians(rot); c,sn=math.cos(th),math.sin(th); k=s.ppu
        sol=np.array([k*c,k*sn,-(o[0]+loc[0])*f,-(o[1]+loc[1])*f]); print('coarse: rot',rot,'score',round(float(v),1))
        return s._refine(m,sol)
    def _refine(s,m,sol):
        dt=ndimage.distance_transform_edt(~m)
        c0=BP.mean(0); sc=np.abs(BP-c0).max(); s.c0,s.sc=c0,sc
        def basis(p,order=3):
            x=(p[:,0]-c0[0])/sc; y=(p[:,1]-c0[1])/sc
            cols=[np.ones_like(x),x,y,x*x,x*y,y*y,x**3,x*x*y,x*y*y,y**3]
            return np.stack(cols[:{1:3,2:6,3:10}[order]],1)
        s.basis=basis
        q0=np.stack([sol[0]*BP[:,0]-sol[1]*BP[:,1]+sol[2],sol[1]*BP[:,0]+sol[0]*BP[:,1]+sol[3]],1)
        near=(q0[:,0]>-300)&(q0[:,0]<s.W+300)&(q0[:,1]>-300)&(q0[:,1]<s.H+300); P=BP[near]
        co=np.linalg.lstsq(basis(BP,1),q0,rcond=None)[0]
        def cost(v,order,cap):
            q=basis(P,order)@v.reshape(-1,2); ok=(q[:,0]>2)&(q[:,0]<s.W-3)&(q[:,1]>2)&(q[:,1]<s.H-3)
            d=ndimage.map_coordinates(dt,[q[ok,1],q[ok,0]],order=1,mode='nearest'); d=d[d<cap*3]
            return np.minimum(d,cap).mean() if len(d) else cap
        for order,cap in ((1,40),(1,20),(2,12),(3,8),(3,5)):
            n={1:3,2:6,3:10}[order]; v=np.zeros((n,2)); v[:co.shape[0]]=co
            res=optimize.minimize(cost,v.ravel(),args=(order,cap),method='Powell',options={'xtol':1e-3,'ftol':1e-6,'maxfev':20000})
            co=res.x.reshape(-1,2); print(' fit',order,cap,round(res.fun,2))
        s.co=co
        gx,gy=np.meshgrid(np.linspace(73,136,160),np.linspace(17,54,110)); G=np.stack([gx.ravel(),gy.ravel()],1)
        Gp=s.ll2px(G); ok=(Gp[:,0]>-150)&(Gp[:,0]<s.W+150)&(Gp[:,1]>-150)&(Gp[:,1]<s.H+150)
        s.ico=np.linalg.lstsq(s._pb(Gp[ok]),G[ok],rcond=None)[0]
        print(' inverse err deg',float(np.abs(s.px2ll(Gp[ok])-G[ok]).max()))
    def ll2px(s,ll): return s.basis(geo.albers(np.asarray(ll,float)))@s.co
    def _pb(s,q):
        x=q[:,0]/s.W-.5; y=q[:,1]/s.H-.5
        return np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x**3,x*x*y,x*y*y,y**3],1)
    def px2ll(s,q): return s._pb(np.asarray(q,float))@s.ico
    def prov_mask(s,provs):
        m=np.zeros((s.H,s.W),np.uint8)
        for g in geo.GEOMS:
            if g['properties']['pv'] in provs:
                for ring in geo.rings(g): cv2.fillPoly(m,[s.ll2px(geo.ring_pts(ring)).astype(np.int32)],1)
        return m
    def overlay(s,out,size=1700):
        im=cv2.cvtColor(s.a.astype(np.uint8),cv2.COLOR_RGB2BGR)
        q=s.ll2px(BPTS).astype(int); ok=(q[:,0]>1)&(q[:,0]<s.W-2)&(q[:,1]>1)&(q[:,1]<s.H-2); q=q[ok]
        for dx in (-1,0,1):
            for dy in (-1,0,1): im[q[:,1]+dy,q[:,0]+dx]=(0,200,0)
        f=size/max(s.W,s.H); cv2.imwrite(out,cv2.resize(im,None,fx=f,fy=f,interpolation=cv2.INTER_AREA))
    def swatch(s,x,y,r=5,blur=None):
        src=s.a if blur is None else blur
        return np.median(src[y-r:y+r+1,x-r:x+r+1].reshape(-1,3),0)
    def comps(s,m,minA=20,eps=1.0):
        n,lab,st,cen=cv2.connectedComponentsWithStats(m.astype(np.uint8),8); out=[]
        for i in range(1,n):
            if st[i,4]<minA: continue
            cm=(lab[st[i,1]:st[i,1]+st[i,3],st[i,0]:st[i,0]+st[i,2]]==i).astype(np.uint8)
            cs,_=cv2.findContours(cm,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=max(cs,key=cv2.contourArea)
            c=cv2.approxPolyDP(c,eps,True)[:,0,:].astype(float)+[st[i,0],st[i,1]]
            if len(c)<3: continue
            out.append(dict(area=int(st[i,4]),cen=cen[i],ring=c,ll=s.px2ll(cen[i][None])[0]))
        return out

def feat(c,wl=.12):
    c=np.asarray(c,np.float32); r,g,b=c[...,0],c[...,1],c[...,2]
    return np.stack([r-g,g-b,wl*(r+g+b)/3],-1)
def classify(P,col,paper,mask,sigma=3.0,tol=None,pale_open=7):
    """nearest legend colour in (chroma, damped lightness); returns {class: mask}"""
    B=cv2.GaussianBlur(P.a.astype(np.float32),(0,0),sigma); F=feat(B)
    names=list(col); C=np.stack([feat(col[k]) for k in names]+[feat(paper)])
    D=np.stack([np.linalg.norm(F-c,axis=-1) for c in C],0); lab=D.argmin(0); dmin=D.min(0)
    out={}
    for i,k in enumerate(names):
        dp=float(np.linalg.norm(C[i]-C[-1])); t=(tol or {}).get(k,max(2.5,min(60,dp*.45)))
        m=((lab==i)&(dmin<t)&(mask>0)).astype(np.uint8)
        pale=dp<16
        m=cv2.morphologyEx(m,cv2.MORPH_OPEN,K(pale_open if pale else 3))
        m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,K(13 if pale else 7))
        out[k]=m
    return out
def debug(P,M,out,size=1500,colors=None):
    rng=np.random.RandomState(3); im=np.full((P.H,P.W,3),255,np.uint8)
    for i,(k,m) in enumerate(M.items()):
        c=(colors or {}).get(k) or tuple(int(v) for v in cv2.cvtColor(np.uint8([[[ (i*37)%180,200,200 if i%2 else 130]]]),cv2.COLOR_HSV2BGR)[0,0])
        im[m>0]=c
    q=P.ll2px(BPTS).astype(int); ok=(q[:,0]>1)&(q[:,0]<P.W-2)&(q[:,1]>1)&(q[:,1]<P.H-2); q=q[ok]; im[q[:,1],q[:,0]]=(0,0,0)
    f=size/max(P.W,P.H); cv2.imwrite(out,cv2.resize(im,None,fx=f,fy=f,interpolation=cv2.INTER_AREA))

import json, numpy as np, os
class Proj:
    def __init__(self,name):
        g=json.load(open(f'/home/claude/work/georef_{name}.json')); self.g=g
        self.field=None
        fp=f'/home/claude/work/field_{name}.npz'
        if os.path.exists(fp):
            z=np.load(fp); self.fp=z['pts']; self.fd=z['disp']; self.sig=float(z['sig'])
    def poly(self,lon,lat):
        g=self.g; lon=lon-g['lon0']; lat=lat-g['lat0']; cols=[]
        for i in range(4):
            for j in range(4-i): cols.append(lon**i*lat**j)
        A=np.stack(cols,-1); return np.stack([A@g['cx'],A@g['cy']],-1)
    def fwd(self,c):
        c=np.asarray(c,float); p=self.poly(c[:,0],c[:,1])
        if hasattr(self,'fp'): p=p+self.disp(p)
        return p
    def disp(self,p):
        out=np.zeros_like(p)
        for s in range(0,len(p),4000):
            q=p[s:s+4000]
            d2=((q[:,None,:]-self.fp[None,:,:])**2).sum(-1)
            w=np.exp(-d2/(2*self.sig**2))
            ws=w.sum(1)
            out[s:s+4000]=(w@self.fd)/(ws[:,None]+0.3)
        return out

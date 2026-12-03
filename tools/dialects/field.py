import sys, json, numpy as np
from PIL import Image
from scipy import ndimage
Image.MAX_IMAGE_PIXELS=None
sys.path.insert(0,'/home/claude/scripts')
from projlib import Proj
import os
name=sys.argv[1]; sig=float(sys.argv[2]) if len(sys.argv)>2 else 70
THR=json.loads(sys.argv[3]) if len(sys.argv)>3 else [40,30,22,16,12,10,8,6]
fp=f'/home/claude/work/field_{name}.npz'
if os.path.exists(fp): os.remove(fp)
cfg=json.load(open('/home/claude/work/ctrl.json'))[name]
P=Proj(name)
im=np.array(Image.open(f'/home/claude/pdfimg/hi_{name}-1.png').convert('RGB')).astype(int)
H,W=im.shape[:2]
R,G,B=im[...,0],im[...,1],im[...,2]; mn=im.min(2)
red=(R>170)&(G<90)&(B<100)
if cfg.get('nored'): red=(mn<215)
gray=(mn<215)&(mn>120)&(np.abs(R-B)<40)   # coast/lines but not black text
dt_g,ind_g=ndimage.distance_transform_edt(~gray,return_indices=True)
dt_r,ind_r=ndimage.distance_transform_edt(~red,return_indices=True)
ref=np.load(cfg.get('ref','/home/claude/geo/ref_pts.npy')); bb=cfg['bbox']
m=(ref[:,0]>bb[0])&(ref[:,0]<bb[2])&(ref[:,1]>bb[1])&(ref[:,1]<bb[3]); ref=ref[m]
p0=P.poly(ref[:,0],ref[:,1])
ins=(p0[:,0]>0)&(p0[:,0]<W)&(p0[:,1]>0)&(p0[:,1]<H); ref=ref[ins]; p0=p0[ins]
isr=ref[:,2]==1
# grid nodes
cell=sig*0.6
nodes_key=(p0//cell).astype(int)
uniq,inv=np.unique(nodes_key,axis=0,return_inverse=True); inv=inv.ravel()
nodes=np.stack([np.bincount(inv,p0[:,0]),np.bincount(inv,p0[:,1])],-1)/np.bincount(inv)[:,None]
disp=np.zeros_like(nodes)
def evald(q,nodes,disp):
    out=np.zeros_like(q)
    for s in range(0,len(q),3000):
        d2=((q[s:s+3000,None,:]-nodes[None])**2).sum(-1); w=np.exp(-d2/(2*sig**2))
        out[s:s+3000]=(w@disp)/(w.sum(1)[:,None]+0.3)
    return out
for it,thr in enumerate(THR):
    p=p0+evald(p0,nodes,disp)
    xi=np.clip(p[:,0].astype(int),0,W-1); yi=np.clip(p[:,1].astype(int),0,H-1)
    d=np.where(isr,dt_r[yi,xi],dt_g[yi,xi])
    ty=np.where(isr,ind_r[0][yi,xi],ind_g[0][yi,xi]); tx=np.where(isr,ind_r[1][yi,xi],ind_g[1][yi,xi])
    sel=d<thr
    r=np.stack([tx-p[:,0],ty-p[:,1]],-1)
    wgt=np.where(isr,3.0,1.0)*sel
    # node residual = weighted mean of residuals of members
    nr=np.stack([np.bincount(inv,r[:,0]*wgt,len(nodes)),np.bincount(inv,r[:,1]*wgt,len(nodes))],-1)
    nw=np.bincount(inv,wgt,len(nodes))
    has=nw>0
    disp[has]+=0.8*nr[has]/nw[has,None]
    print(it,'matched',sel.sum(),'/',len(p),'mean d matched',d[sel].mean().round(2),'median all',np.median(d).round(2))
np.savez(fp,pts=nodes,disp=disp,sig=sig)

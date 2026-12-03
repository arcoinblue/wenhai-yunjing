import sys, json, numpy as np, cv2
from PIL import Image
from scipy import ndimage
Image.MAX_IMAGE_PIXELS=None
name=sys.argv[1]
cfg=json.load(open('/home/claude/work/ctrl.json'))[name]
im=np.array(Image.open(f'/home/claude/pdfimg/hi_{name}-1.png').convert('RGB')).astype(int)
H,W=im.shape[:2]; k=W/1414
R,G,B=im[...,0],im[...,1],im[...,2]; mn=im.min(2)
red=(R>170)&(G<90)&(B<100)
if cfg.get('nored'): red=(mn<215)
gray=(mn<215)&(np.abs(R-B)<40)
def feats(lon,lat,order=3):
    cols=[]
    for i in range(order+1):
        for j in range(order+1-i):
            cols.append(lon**i*lat**j)
    return np.stack(cols,-1)
cp=np.array(cfg['cp'],float)
lon0,lat0=cp[:,2].mean(),cp[:,3].mean()
def F(lon,lat,order): return feats(lon-lon0,lat-lat0,order)
A=F(cp[:,2],cp[:,3],1)
px=cp[:,:2]*k
cx=np.linalg.lstsq(A,px[:,0],rcond=None)[0]; cy=np.linalg.lstsq(A,px[:,1],rcond=None)[0]
prev=1
res=np.hypot(A@cx-px[:,0],A@cy-px[:,1]); print('cp resid px',res.round(1))
ref=np.load(cfg.get('ref','/home/claude/geo/ref_pts.npy'))
bb=cfg['bbox']; m=(ref[:,0]>bb[0])&(ref[:,0]<bb[2])&(ref[:,1]>bb[1])&(ref[:,1]<bb[3])
ref=ref[m]
# distance transforms with indices
dt_g,ind_g=ndimage.distance_transform_edt(~gray,return_indices=True)
dt_r,ind_r=ndimage.distance_transform_edt(~red,return_indices=True)
for it,(order,thr) in enumerate([(1,60),(1,40),(2,30),(2,20),(3,15),(3,10),(3,8),(3,8)]):
    A=F(ref[:,0],ref[:,1],order)
    if A.shape[1]!=len(cx):
        Ao=F(ref[:,0],ref[:,1],prev); xo=Ao@cx; yo=Ao@cy
        cx=np.linalg.lstsq(A,xo,rcond=None)[0]; cy=np.linalg.lstsq(A,yo,rcond=None)[0]
    prev=order
    x=A@cx; y=A@cy
    ok=(x>=0)&(x<W)&(y>=0)&(y<H)
    xi=np.clip(x.astype(int),0,W-1); yi=np.clip(y.astype(int),0,H-1)
    isr=ref[:,2]==1
    d=np.where(isr,dt_r[yi,xi],dt_g[yi,xi])
    ty=np.where(isr,ind_r[0][yi,xi],ind_g[0][yi,xi]); tx=np.where(isr,ind_r[1][yi,xi],ind_g[1][yi,xi])
    sel=ok&(d<thr)
    w=np.where(isr,3.0,1.0)[sel]
    Aw=A[sel]*np.sqrt(w)[:,None]
    cx=np.linalg.lstsq(Aw,tx[sel]*np.sqrt(w),rcond=None)[0]
    cy=np.linalg.lstsq(Aw,ty[sel]*np.sqrt(w),rcond=None)[0]
    print(it,order,thr,'used',sel.sum(),'/',ok.sum(),'mean d',d[sel].mean().round(2), 'median all',np.median(d[ok]).round(2))
# inverse fit pixel->lonlat
A=F(ref[:,0],ref[:,1],3); x=A@cx; y=A@cy
x0,y0=W/2,H/2
def P(x,y,order=3):
    cols=[]
    for i in range(order+1):
        for j in range(order+1-i): cols.append(((x-x0)/1000)**i*((y-y0)/1000)**j)
    return np.stack(cols,-1)
B_=P(x,y)
ilon=np.linalg.lstsq(B_,ref[:,0],rcond=None)[0]; ilat=np.linalg.lstsq(B_,ref[:,1],rcond=None)[0]
err=np.hypot(B_@ilon-ref[:,0],B_@ilat-ref[:,1]).max(); print('inverse max err deg',err)
json.dump(dict(lon0=lon0,lat0=lat0,order=3,cx=list(cx),cy=list(cy),x0=x0,y0=y0,ilon=list(ilon),ilat=list(ilat),W=W,H=H),open(f'/home/claude/work/georef_{name}.json','w'))
# overlay check image
ov=(np.stack([R,G,B],-1)*0.5+127).astype(np.uint8)
for (xx,yy,t) in zip(x,y,ref[:,2]):
    if 0<=xx<W and 0<=yy<H: cv2.circle(ov,(int(xx),int(yy)),3,(0,0,255) if t==0 else (0,160,0),-1)
Image.fromarray(ov).save(f'/home/claude/work/ov_{name}.png')

import sys; sys.path.insert(0,'.')
import numpy as np, cv2, json, geo
from PIL import Image
a=np.asarray(Image.open('c23.png')).astype(int); H,W=a.shape[:2]; s=3356/1900
r,g,b=a[...,0],a[...,1],a[...,2]
valid=np.ones((H,W),bool)
valid[:int(735*s),:int(684*s)]=False; valid[int(905*s):,:int(458*s)]=False; valid[:int(182*s),:int(925*s)]=False
valid[:int(48*s)]=False; valid[int(1283*s):]=False; valid[:,:int(66*s)]=False; valid[:,int(1818*s):]=False
# pixel <-> lon/lat
co=np.load('co.npy'); c0x,c0y,sc=np.load('c0sc.npy')
def basis(p):
    x=(p[:,0]-c0x)/sc; y=(p[:,1]-c0y)/sc
    return np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x**3,x*x*y,x*y*y,y**3],1)
def ll2px(ll): return basis(geo.albers(np.asarray(ll,float)))@co
gx,gy=np.meshgrid(np.linspace(88,110,60),np.linspace(30,44,60)); G=np.stack([gx.ravel(),gy.ravel()],1)
Gp=ll2px(G); ok=(Gp[:,0]>-200)&(Gp[:,0]<W+200)&(Gp[:,1]>-200)&(Gp[:,1]<H+200); G=G[ok]; Gp=Gp[ok]
def pb(q):
    x=q[:,0]/W-.5; y=q[:,1]/H-.5
    return np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x**3,x*x*y,x*y*y,y**3],1)
ico=np.linalg.lstsq(pb(Gp),G,rcond=None)[0]
def px2ll(q): return pb(np.asarray(q,float))@ico
print('inverse fit max err deg',np.abs(px2ll(Gp)-G).max())
K=lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def clean(m,close=5,open_=3):
    m=(m&valid).astype('uint8')
    if open_: m=cv2.morphologyEx(m,cv2.MORPH_OPEN,K(open_))
    if close: m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,K(close))
    return m
M={}
M['pink']=clean((r>222)&(g>85)&(g<178)&(b>140)&(b<222)&(r-g>65)&(b-g>25),7,3)
M['green']=clean((g>175)&(r>100)&(r<175)&(b>115)&(b<180)&(g-r>35),7,3)
M['yellow']=clean((r>238)&(g>232)&(b>85)&(b<205),7,3)
M['orange']=clean((r>235)&(g>175)&(g<228)&(b>70)&(b<160),5,3)
M['blue']=clean((r>95)&(r<158)&(g>178)&(g<218)&(b>212),5,3)
M['cyan']=clean((r>200)&(r<230)&(g>238)&(b>243),9,5)
M['purple']=clean((r>215)&(r<245)&(g>190)&(g<222)&(b>222)&(b-g>14)&(r-g>12),3,0)
stripe=(r>240)&(g>222)&(g<246)&(b>180)&(b<228)&(r-b>22)
m=(stripe&valid).astype('uint8'); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_RECT,(5,1)))
M['tu']=cv2.morphologyEx(cv2.morphologyEx(m,cv2.MORPH_CLOSE,K(11)),cv2.MORPH_OPEN,K(7))
def comps(m,minA=25):
    n,lab,st,cen=cv2.connectedComponentsWithStats(m,8)
    out=[]
    for i in range(1,n):
        if st[i,4]<minA: continue
        cm=(lab[st[i,1]:st[i,1]+st[i,3],st[i,0]:st[i,0]+st[i,2]]==i).astype('uint8')
        cs,_=cv2.findContours(cm,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
        c=max(cs,key=cv2.contourArea); c=cv2.approxPolyDP(c,1.0,True)[:,0,:].astype(float)+[st[i,0],st[i,1]]
        if len(c)<3: continue
        out.append(dict(area=int(st[i,4]),cen=cen[i],ring=c,ll=px2ll(cen[i][None])[0],bbox=st[i,:4]))
    return out
C={k:comps(v) for k,v in M.items()}
if __name__=='__main__':
    for k,v in C.items():
        ar=sorted(x['area'] for x in v); print(k,len(v),'areas',ar[:6],'...',ar[-6:])
    for k in ('cyan','tu','orange','blue','green','purple','yellow'):
        print(k,[(x['area'],round(x['ll'][0],2),round(x['ll'][1],2)) for x in sorted(C[k],key=lambda x:-x['area'])[:40]])
    dbg=np.full((H,W,3),255,'uint8'); col=dict(pink=(230,60,140),green=(40,150,70),yellow=(220,200,0),orange=(240,140,0),blue=(30,120,230),cyan=(120,210,230),purple=(150,80,200),tu=(170,130,60))
    for k,v in M.items(): dbg[v>0]=col[k]
    Image.fromarray(dbg).crop((int(680*s),int(40*s),W,H)).resize((1500,1594)).save('seg.jpg')

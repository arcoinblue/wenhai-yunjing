import numpy as np, cv2, json
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi
from skimage.segmentation import watershed
exec(open('seeds.py').read()); exec(open('gc.py').read())
im=np.asarray(Image.open(__import__('os').environ.get('SCAN','americas.png')).convert('RGB'))
g=cv2.cvtColor(im,cv2.COLOR_RGB2GRAY); bh=np.load('bh.npy'); chroma=np.load('chroma.npy'); G=np.load('cedge.npy'); Lsm=np.load('Lsm.npy')
ink=((bh>35)&(chroma<20))|(g<60)
Csm=np.hypot(Lsm[...,1],Lsm[...,2])
colored=~ink&((Lsm[...,0]<93.5)|(Csm>4.0))
colored=ndi.binary_opening(colored,iterations=1)
mask=ndi.binary_dilation(colored,iterations=5)
oldlab=np.load('lab0.npy') if False else None
# letters and digits are compact ink blobs: take them out of the barrier so seeds on labels sit in open water
cc,ncc=ndi.label(ink,structure=np.ones((3,3)))
objs=ndi.find_objects(cc); areas=ndi.sum(ink,cc,range(1,ncc+1))
txt=np.zeros(ncc+1,bool)
for j,sl in enumerate(objs,1):
    h=sl[0].stop-sl[0].start; w=sl[1].stop-sl[1].start
    if 11<=h<=34 and 4<=w<=34 and areas[j-1]>=35 and areas[j-1]<0.75*h*w:
        # a slanted dash of a dashed boundary also fits that box test: keep it as a barrier (short, thin, straight)
        ys,xs=np.nonzero(cc[sl]==j); (_,(rw,rh),_)=cv2.minAreaRect(np.c_[xs,ys].astype(np.float32))
        if min(rw,rh)<=6.5 and max(rw,rh)<=14 and areas[j-1]>0.6*(min(rw,rh)+1)*(max(rw,rh)+1): continue
        txt[j]=True
for (kx,ky) in [(650,2133),(672,2133),(661,2122),(661,2144)]:
    txt[cc[ky,kx]]=False
text=txt[cc]
np.save('textmask.npy',text)
ink0=ndi.binary_dilation(ink,iterations=1)
ink=ink&~text
inkc=cv2.morphologyEx(ink.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))>0
bar=inkc|ink|((G>8)&~ndi.binary_dilation(text,iterations=2))
Db=ndi.distance_transform_edt(~bar)
E=(bar*200+np.minimum(G,15)*5+(40-np.minimum(Db,40))).astype(np.float32)
SNAP={}
names=list(S); markers=np.zeros(g.shape,np.int32)
cells,_=ndi.label(~cv2.dilate(ink.astype(np.uint8),np.ones((5,5)))>0)
for i,n in enumerate(names,1):
    for p in S[n][2]:
        if p[0]=='poly':
            pm=Image.new('L',(g.shape[1],g.shape[0]),0); ImageDraw.Draw(pm).polygon(p[1],fill=1); m=(np.asarray(pm)>0)&~ink0
            markers[m]=i; mask|=m; continue
        if p[0]=='fill':
            c=cells[p[2],p[1]]; m=cells==c; mask|=ndi.binary_dilation(m,iterations=3); markers[m]=i
        else:
            x,y=p[:2]; r=int(p[2]) if len(p)>2 else (4 if n in NUM else 5 if (x<800 and y>1900) else 24)
            if r==0:
                markers[y-1:y+2,x-1:x+2]=i; mask[y-1:y+2,x-1:x+2]=True; SNAP[(n,x,y)]=(x,y,float(E[y,x])); continue
            win=Db[y-r:y+r+1,x-r:x+r+1]
            yy,xx=np.mgrid[-r:r+1,-r:r+1]; sc=-np.minimum(win,25)+np.hypot(yy,xx)*0.35
            j=np.unravel_index(sc.argmin(),sc.shape); y2,x2=y-r+j[0],x-r+j[1]
            markers[y2-1:y2+2,x2-1:x2+2]=i; mask[y2-1:y2+2,x2-1:x2+2]=True
            SNAP[(n,x,y)]=(x2,y2,float(E[y2,x2]))
lab=watershed(E,markers,mask=mask)
# unlabelled coloured comps -> nearest
un=mask&(lab==0)
if un.any():
    _,(iy,ix)=ndi.distance_transform_edt(lab==0,return_indices=True)
    lab[un]=lab[iy,ix][un]
# a small coastal cell can run away along the uncoloured water's edge: there the nearest coloured pixel decides
_,(iy,ix)=ndi.distance_transform_edt(~(colored&(lab>0)),return_indices=True)
for n in ('Esselen',):
    m=(lab==names.index(n)+1)&~colored; lab[m]=lab[iy,ix][m]
np.save('ws.npy',lab); json.dump(names,open('names.json','w'))
# check render: red boundaries over the scan, names at deepest points, seeds as blue dots
b=(lab!=np.roll(lab,1,0))|(lab!=np.roll(lab,1,1)); b=ndi.binary_dilation(b,iterations=1)
out=im.copy(); out[b]=[230,0,0]
img=Image.fromarray(out); d=ImageDraw.Draw(img); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13)
for (n,x,y),(x2,y2,e) in SNAP.items(): d.ellipse((x2-3,y2-3,x2+3,y2+3),fill=(0,0,255))
info={}
for i,n in enumerate(names,1):
    m=lab==i
    if not m.any(): print('EMPTY',n); continue
    sl=ndi.find_objects(m.astype(np.uint8))[0]; sub=m[sl]
    dt=ndi.distance_transform_edt(np.pad(sub,1))[1:-1,1:-1]; y,x=np.unravel_index(dt.argmax(),dt.shape)
    x+=sl[1].start; y+=sl[0].start
    d.text((x,y),n[:16],fill=(120,0,160),font=f,anchor='mm',stroke_width=2,stroke_fill=(255,255,255))
img.save('ws_check.png')

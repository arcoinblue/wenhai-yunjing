import numpy as np, json, sys
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi
exec(open('seeds.py').read())
ws=np.load('ws.npy'); names=json.load(open('names.json')); im=Image.open('americas.png').convert('RGB')
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',12)
def tile(x0,y0,x1,y1,z,out):
    sub=ws[y0:y1,x0:x1]; big=np.kron(sub,np.ones((z,z),int))
    b=(big!=np.roll(big,1,0))|(big!=np.roll(big,1,1))
    a=np.asarray(im.crop((x0,y0,x1,y1)).resize(((x1-x0)*z,(y1-y0)*z),Image.LANCZOS)).copy(); a[b]=[255,0,0]
    a[big==0]=(a[big==0]*0.6+np.array([255,255,0])*0.4).astype(np.uint8) if False else a[big==0]
    img=Image.fromarray(a); d=ImageDraw.Draw(img)
    for i in np.unique(sub):
        if i==0: continue
        m=sub==i; lb,n=ndi.label(m)
        for j in range(1,n+1):
            mm=lb==j
            if mm.sum()<6: continue
            dt=ndi.distance_transform_edt(np.pad(mm,1))[1:-1,1:-1]; y,x=np.unravel_index(dt.argmax(),dt.shape)
            d.text((x*z,y*z),names[i-1][:14],fill=(110,0,170),font=f,anchor='mm',stroke_width=2,stroke_fill=(255,255,255))
    for n,(fa,g,pts) in S.items():
        for p in pts:
            if p[0] in ('fill','poly'): continue
            x,y=p[:2]
            if x0<=x<x1 and y0<=y<y1: d.ellipse(((x-x0)*z-3,(y-y0)*z-3,(x-x0)*z+3,(y-y0)*z+3),outline=(0,0,255),width=2)
    img.save(out)
a=sys.argv[1:]; tile(int(a[0]),int(a[1]),int(a[2]),int(a[3]),int(a[4]),a[5])

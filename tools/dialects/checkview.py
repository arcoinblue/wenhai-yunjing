import sys, json, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS=None
name=sys.argv[1]; x0,y0,x1,y1=map(float,sys.argv[2:6]); out=sys.argv[6]
lab=np.load(f'/home/claude/work/{name}_lab.npy')
S=json.load(open(f'/home/claude/work/seeds_{name}.json')); keys=sorted(S); kid={k:i+1 for i,k in enumerate(keys)}
kk=lab.shape[1]/1414
lut=np.zeros(lab.max()+1,np.int32)
for key,pts in S.items():
    for x,y in pts:
        X,Y=int(x*kk),int(y*kk); r=0
        while True:
            w=lab[max(0,Y-r):Y+r+1,max(0,X-r):X+r+1]; v=w[w>0]
            if len(v) or r>40: break
            r+=2
        if len(v): lut[np.bincount(v).argmax()]=kid[key]
D=lut[lab]
X0,Y0,X1,Y1=int(x0*kk),int(y0*kk),int(x1*kk),int(y1*kk)
sub=D[Y0:Y1,X0:X1]
rng=np.random.default_rng(7); cols=rng.integers(90,245,(len(keys)+1,3)).astype(np.uint8); cols[0]=255
img=cols[sub]
orig=np.array(Image.open(f'/home/claude/pdfimg/hi_{name}-1.png').convert('L'))[Y0:Y1,X0:X1]
img[orig<150]=(0,0,0)
im=Image.fromarray(img); s=min(1400/im.size[0],1400/im.size[1]); im=im.resize((int(im.size[0]*s),int(im.size[1]*s)))
d=ImageDraw.Draw(im); f=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',18)
for key,pts in S.items():
    for x,y in pts:
        px=((x*kk-X0)*s,(y*kk-Y0)*s)
        if 0<px[0]<im.size[0] and 0<px[1]<im.size[1]:
            d.ellipse([px[0]-5,px[1]-5,px[0]+5,px[1]+5],fill=(255,0,0))
            d.text((px[0]+6,px[1]-10),key.split(':')[1],fill=(150,0,0),font=f,stroke_width=2,stroke_fill=(255,255,255))
im.save(out)

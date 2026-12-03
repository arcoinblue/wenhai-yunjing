import sys, json, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS=None
name=sys.argv[1]
PAGES={'hokkaidotohoku':range(1,8),'kantochubu':range(8,24),'kinkichugokushikoku':range(24,40),'kyushuryukyu':range(40,47)}
sys.path.insert(0,'/home/claude/scripts')
from projlib import Proj
_P=Proj(name)
def proj(coords): return _P.fwd(np.asarray(coords,float))
im=np.array(Image.open(f'/home/claude/pdfimg/hi_{name}-1.png').convert('RGB')).astype(int)
H,W=im.shape[:2]
R,G,B=im[...,0],im[...,1],im[...,2]; mn=im.min(2)
orange=(R>200)&(G>70)&(R-B>50)&(G<215)
barrier=(mn<215)&~orange
bar=cv2.dilate(barrier.astype(np.uint8),np.ones((3,3),np.uint8))
_cfg=json.load(open('/home/claude/work/ctrl.json'))[name]
for bx in _cfg.get('close',[]):
    kk_=bar.shape[1]/1414; X0,Y0,X1,Y1=[int(v*kk_) for v in bx[:4]]; ks=bx[4]
    sub=barrier[Y0:Y1,X0:X1].astype(np.uint8)
    bar[Y0:Y1,X0:X1]|=cv2.morphologyEx(sub,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(ks,ks)))
muni=json.load(open('/home/claude/geo/muni.geojson'))['features']
land=np.zeros((H,W),np.uint8)
mr=np.full((H,W),-1,np.int32)
prefs=set(PAGES[name])
for idx,f in enumerate(muni):
    gm=f['geometry']; polys=[gm['coordinates']] if gm['type']=='Polygon' else gm['coordinates']
    code=f['properties']['pref']
    for poly in polys:
        rings=[proj(r).round().astype(np.int32) for r in poly]
        cv2.fillPoly(land,[rings[0]],1)
        if code in prefs:
            tmp=np.zeros((H,W),np.uint8)
    # muni raster drawn after land
for idx,f in enumerate(muni):
    code=f['properties']['pref']
    if code not in prefs: continue
    gm=f['geometry']; polys=[gm['coordinates']] if gm['type']=='Polygon' else gm['coordinates']
    for poly in polys:
        cv2.fillPoly(mr,[proj(poly[0]).round().astype(np.int32)],int(idx))
# also treat image-land: pixels enclosed by image coast are land too -> union with data land (dilated slightly)
free=((1-bar)&cv2.dilate(land,np.ones((9,9),np.uint8))).astype(np.uint8)
n,lab,stats,cent=cv2.connectedComponentsWithStats(free,connectivity=4)
keep=np.zeros(n,bool)
info={}
for i in range(1,n):
    if stats[i,4]<700: continue
    x,y,w,h=stats[i,:4]
    m=(lab[y:y+h,x:x+w]==i).astype(np.uint8)
    dt=cv2.distanceTransform(np.pad(m,1),cv2.DIST_L2,3)[1:-1,1:-1]
    if dt.max()<4: continue
    keep[i]=True
    yy,xx=np.unravel_index(dt.argmax(),dt.shape)
    info[int(i)]=dict(area=int(stats[i,4]),pt=[int(x+xx),int(y+yy)])
lab[~keep[lab]]=0
np.save(f'/home/claude/work/{name}_lab.npy',lab); np.save(f'/home/claude/work/{name}_mr.npy',mr)
json.dump(info,open(f'/home/claude/work/{name}_comps.json','w'))
rng=np.random.default_rng(3); cols=rng.integers(110,250,(n,3)).astype(np.uint8); cols[0]=255
out=cols[lab]; out[barrier]=(0,0,0)
img=Image.fromarray(out); d=ImageDraw.Draw(img)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',34)
for i,v in info.items():
    d.text((v['pt'][0]-25,v['pt'][1]-18),str(i),fill=(200,0,0),font=font,stroke_width=3,stroke_fill=(255,255,255))
img.save(f'/home/claude/work/{name}_seg.png')
print(n,len(info))

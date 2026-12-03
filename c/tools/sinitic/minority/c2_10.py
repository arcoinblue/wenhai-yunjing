import sys; sys.path.insert(0,'.')
import plate, pickle, numpy as np, cv2, json
P=plate.Plate('C2-10.png',3400000)
P.co,P.ico,P.c0,P.sc=pickle.load(open('C2-10.fit','rb'))
c0,sc=P.c0,P.sc
def basis(p,order=3):
    x=(p[:,0]-c0[0])/sc; y=(p[:,1]-c0[1])/sc
    return np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x**3,x*x*y,x*y*y,y**3],1)
P.basis=basis
ox,oy=52,2508
SW={'zang':(110,185),'baima':(110,240),'qiang':(110,295),'pumi':(110,350),'jiarong':(110,405),'ergong':(110,515),'ersu':(110,570),'guiqiong':(110,625),'muya':(110,680),
    'namuyi':(415,130),'queyu':(415,185),'shixing':(415,240),'zhaba':(415,295),'yi':(415,350),'lisu':(415,405),'miao':(415,570)}
B=cv2.GaussianBlur(P.a.astype(np.float32),(0,0),3.0)
col={k:P.swatch(x+ox,y+oy,12,B) for k,(x,y) in SW.items()}
paper=np.median(B[600:640,300:340].reshape(-1,3),0)
if __name__=='__main__':
    print('paper',paper.round())
    for k,c in col.items(): print(k,c.round(), 'd_paper',round(float(np.linalg.norm(c-paper)),1))
    for n,(x,y) in {'lawurong_tri':(110,460),'naxi_sq':(415,458),'daohua_sq':(415,678)}.items():
        p=P.a[y+oy-3:y+oy+4,x+ox-3:x+ox+4].reshape(-1,3); print(n,np.median(p,0))
pm=P.prov_mask({'四川省'}); pm=cv2.erode(pm,plate.K(25))
a=P.a; riv=cv2.dilate(((a[...,2]>200)&(a[...,0]<150)&(a[...,1]<200)).astype(np.uint8),plate.K(5))
cols={k:v for k,v in col.items() if k not in('ergong','pumi','qiang')}
M=plate.classify(P,cols,paper,pm)
M['baima']=M['baima']*(1-riv); M['yi']=cv2.morphologyEx(M['yi'],cv2.MORPH_CLOSE,plate.K(25))
BOX={'qiang':(102.3,104.6,31,32.6),'namuyi':(100.8,102.7,27.6,29.5),'miao':(104.4,106.5,27.5,29),'shixing':(100,101.7,27.4,28.9),'queyu':(99.8,101.6,29.4,31.2),
     'zhaba':(100.4,101.7,29.9,31.1),'lisu':(101,103,26,28.2),'ersu':(101.4,103.2,27.9,29.9),'baima':(103.5,105,32,33.6),'jiarong':(100.8,103.6,30.6,32.6),'muya':(100.8,102.6,27.4,30.5),'yi':(100.5,104.3,26,29.8)}
MINA={'yi':400,'jiarong':300,'qiang':150,'miao':150,'namuyi':150,'shixing':120,'queyu':150,'zhaba':150,'muya':80,'ersu':60,'lisu':40,'zang':40,'baima':80}
G=P.a[...,1].astype(np.float32); sd=np.sqrt(np.maximum(cv2.blur(G*G,(9,9))-cv2.blur(G,(9,9))**2,0))
out={}
def add(k,kind,v): out.setdefault(k,dict(patches=[],pts=[]))[kind].append(v)
rll=lambda r:[[round(float(x),3),round(float(y),3)] for x,y in P.px2ll(r)]
for k,m in M.items():
    for c in P.comps(m,minA=MINA.get(k,40)):
        lo,la=c['ll']; b=BOX.get(k)
        if b and not (b[0]<=lo<=b[1] and b[2]<=la<=b[3]): continue
        kk=k
        if k=='muya':
            mm=np.zeros((P.H,P.W),np.uint8); cv2.fillPoly(mm,[c['ring'].astype(np.int32)],1); st=float(sd[mm>0].mean())
            kk='muya' if la>29.2 else 'pumi'; print(' green',round(lo,2),round(la,2),c['area'],'sd',round(st,1),kk)
        if k=='ersu' and c['area']<260 and la>30.8: continue
        add(kk,'patches',rll(c['ring']))
# 羌语: pale horizontal stripes, found as stripes rather than as a tint
r,g,b=a[...,0],a[...,1],a[...,2]
print(' stripe px', a[1255:1275,1560:1563].reshape(-1,3)[:20].tolist())
stp=((r>236)&(r-b>9)&(g-b>4)&(b<248)&(b>170)&(r-g<28)).astype(np.uint8)*pm
stp=cv2.morphologyEx(stp,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_RECT,(7,1)))
stp=cv2.morphologyEx(stp,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_RECT,(3,15)))
stp=cv2.morphologyEx(cv2.morphologyEx(stp,cv2.MORPH_OPEN,plate.K(15)),cv2.MORPH_CLOSE,plate.K(25))*(1-cv2.dilate(M['zang'],plate.K(5)))*(1-M['jiarong'])
stp=cv2.morphologyEx(stp,cv2.MORPH_OPEN,plate.K(9))
for c in P.comps(stp,minA=400):
    lo,la=c['ll']
    if 102.3<=lo<=104.6 and 31<=la<=32.7: add('qiang','patches',rll(c['ring'])); print(' qiang',round(lo,2),round(la,2),c['area'])
# symbols on the unblurred sheet
r,g,b=a[...,0],a[...,1],a[...,2]
tri=((r>235)&(g>150)&(g<200)&(b>195)&(b<235)).astype(np.uint8)*pm
for c in P.comps(cv2.morphologyEx(tri,cv2.MORPH_OPEN,plate.K(3)),minA=25,eps=.5):
    lo,la=c['ll']
    if c['area']<300 and 101<lo<103 and 31<la<32.4: add('lawurong','pts',rll(c['cen'][None])[0])
sq=((r>238)&(g>245)&(b>120)&(b<195)).astype(np.uint8)*P.prov_mask({'四川省'})
for c in P.comps(cv2.morphologyEx(sq,cv2.MORPH_OPEN,plate.K(3)),minA=12,eps=.5):
    lo,la=c['ll']
    if c['area']<200 and la<29: add('naxi','pts',rll(c['cen'][None])[0])
add('daohua','pts',rll(np.array([[954.,1620.]]))[0])
for k,v in out.items(): print(k,len(v['patches']),len(v['pts']))
json.dump(dict(plate='C2-10',langs=out),open('C2-10.json','w'),ensure_ascii=False,separators=(',',':'))
# check image: outlines over the scan
im=cv2.cvtColor(P.a.astype(np.uint8),cv2.COLOR_RGB2BGR)
for i,(k,v) in enumerate(out.items()):
    colr=tuple(int(x) for x in cv2.cvtColor(np.uint8([[[(i*29)%180,255,170]]]),cv2.COLOR_HSV2BGR)[0,0])
    for ring in v['patches']: cv2.polylines(im,[P.ll2px(ring).astype(np.int32)],True,colr,3)
    for p in v['pts']: q=P.ll2px([p])[0]; cv2.circle(im,(int(q[0]),int(q[1])),12,colr,3)
x0,y0,x1,y1=1150,850,1750,1500; cv2.imwrite('chk58.jpg',cv2.resize(im[y0:y1,x0:x1],None,fx=1.6,fy=1.6,interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,80])

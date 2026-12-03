import sys; sys.path.insert(0,'.')
import plate, pickle, numpy as np, cv2, json
def load(name,scale):
    P=plate.Plate(name+'.png',scale); P.co,P.ico,P.c0,P.sc=pickle.load(open(name+'.fit','rb')); c0,sc=P.c0,P.sc
    P.basis=lambda p,order=3:(lambda x,y:np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x**3,x*x*y,x*y*y,y**3],1))((p[:,0]-c0[0])/sc,(p[:,1]-c0[1])/sc)
    return P
A=load('C2-11',3200000); ox,oy=2834,1386
B=cv2.GaussianBlur(A.a.astype(np.float32),(0,0),3.0)
SW={'zang':185,'cangluo':237,'menba':290,'bogaer':500,'sulong':608,'yidu':662}
col={k:A.swatch(85+ox,y+oy,10,B) for k,y in SW.items()}; paper=np.array([255.,255.,255.])
SY={'zha':343,'dulong':397,'darang':449,'geman':555,'bengru':718,'naxi':770}
sym={k:np.median(A.a[y+oy-2:y+oy+3,85+ox-2:85+ox+3].reshape(-1,3),0) for k,y in SY.items()}
print('paper',paper.round()); [print(k,v.round()) for k,v in {**col,**sym}.items()]
frame=np.zeros((A.H,A.W),np.uint8); frame[105:2265,95:3205]=1; frame[95:375,1330:3215]=0; frame[1380:2285,2830:3215]=0
pm=cv2.erode(A.prov_mask({'西藏自治区'}),plate.K(11))*frame*(1-cv2.dilate(plate.border_mask(A.a).astype(np.uint8),plate.K(17)))
M=plate.classify(A,col,paper,pm)
BOX={'menba':[(91,93.6,26.7,28.6),(94.6,95.9,28.7,29.9)],'yidu':[(94.8,97.2,27.9,29.7)],'sulong':[(92.3,94.2,27.7,28.8)],'bogaer':[(92.8,95.8,28.2,29.9)],'cangluo':[(94.3,95.8,29.1,30.3)]}
MINA={'zang':40,'menba':300,'yidu':300,'sulong':120,'bogaer':150,'cangluo':60}
out={}
def add(k,kind,v): out.setdefault(k,dict(patches=[],pts=[]))[kind].append(v)
rll=lambda P,r:[[round(float(x),3),round(float(y),3)] for x,y in P.px2ll(r)]
inb=lambda k,lo,la: k not in BOX or any(b[0]<=lo<=b[1] and b[2]<=la<=b[3] for b in BOX[k])
for k,m in M.items():
    if k in('menba','yidu'): m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,plate.K(31))
    for c in A.comps(m,minA=MINA[k]):
        if inb(k,*c['ll']): add(k,'patches',rll(A,c['ring'])); 
        if k!='zang' and inb(k,*c['ll']): print(' ',k,c['ll'].round(2),c['area'])
raw=A.a.astype(np.float32); sm=cv2.erode(A.prov_mask({'西藏自治区'}),plate.K(5))*frame
GEO={'bengru':lambda lo,la:92.5<lo<93.5 and 27.9<la<28.7,'geman':lambda lo,la:96<lo<97.8 and la<29.2,'naxi':lambda lo,la:lo>98,'zha':lambda lo,la:96<lo<98 and la<29.4,'dulong':lambda lo,la:la<29.6 and lo>96,'darang':lambda lo,la:96<lo<98 and la<29.2}
for k,c in sym.items():
    m=((np.linalg.norm(raw-c,axis=-1)<55)&(sm>0)&(M['zang']==0)).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_RECT,(2,2)))
    for cc in A.comps(m,minA=14,eps=.5):
        lo,la=cc['ll']
        if 12<cc['area']<320 and GEO[k](lo,la): add(k,'pts',rll(A,cc['cen'][None])[0])
out.pop('yidu',None)   # only a scrap of its pale fill is found; left out rather than shown wrong
for v in out.values():   # one symbol can be found twice
    keep=[]
    for p in v['pts']:
        if all(abs(p[0]-q[0])>.05 or abs(p[1]-q[1])>.05 for q in keep): keep.append(p)
    v['pts']=keep
for k,v in out.items(): print(k,len(v['patches']),len(v['pts']))
json.dump(dict(plate='C2-11',langs=out),open('C2-11.json','w'),ensure_ascii=False,separators=(',',':'))
im=cv2.cvtColor(A.a.astype(np.uint8),cv2.COLOR_RGB2BGR)
for i,(k,v) in enumerate(out.items()):
    colr=tuple(int(x) for x in cv2.cvtColor(np.uint8([[[(i*23+90)%180,255,150]]]),cv2.COLOR_HSV2BGR)[0,0])
    for ring in v['patches']: cv2.polylines(im,[A.ll2px(ring).astype(np.int32)],True,colr,3)
    for p in v['pts']: q=A.ll2px([p])[0]; cv2.circle(im,(int(q[0]),int(q[1])),13,colr,3)
cv2.imwrite('chk59.jpg',cv2.resize(im[1250:2260,500:2450],None,fx=.9,fy=.9,interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,78])

# C1-18: Tibetan in the part of Tibet that C2-11 does not reach
C=load('C1-18',5500000); r,g,b=C.a[...,0],C.a[...,1],C.a[...,2]
z=((r>235)&(g>170)&(g<232)&(b<110)).astype(np.uint8)
gy,gx=np.mgrid[0:C.H:8,0:C.W:8]; q=A.ll2px(C.px2ll(np.stack([gx.ravel(),gy.ravel()],1).astype(float)))
inA=((q[:,0]>=95)&(q[:,0]<=3205)&(q[:,1]>=105)&(q[:,1]<=2265)).reshape(gy.shape).astype(np.uint8)
inA=cv2.resize(inA,(C.W,C.H),interpolation=cv2.INTER_NEAREST)
pmc=cv2.erode(C.prov_mask({'西藏自治区'}),plate.K(9)); pmc[:680]=0
z=cv2.morphologyEx(cv2.morphologyEx(z*pmc*(1-inA),cv2.MORPH_OPEN,plate.K(3)),cv2.MORPH_CLOSE,plate.K(9))
o2=dict(zang=dict(patches=[rll(C,c['ring']) for c in C.comps(z,minA=25)],pts=[]))
print('C1-18 zang',len(o2['zang']['patches']))
json.dump(dict(plate='C1-18',langs=o2),open('C1-18.json','w'),ensure_ascii=False,separators=(',',':'))
im=cv2.cvtColor(C.a.astype(np.uint8),cv2.COLOR_RGB2BGR)
for ring in o2['zang']['patches']: cv2.polylines(im,[C.ll2px(ring).astype(np.int32)],True,(160,0,160),3)
cv2.imwrite('chk39.jpg',cv2.resize(im[700:2300,80:2300],None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,75])

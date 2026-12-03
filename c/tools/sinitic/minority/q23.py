"""Plate C1-23 羌语支语言: 尔龚语 and 贵琼语 (not found on the province plate), and 羌语, 嘉戎语, 尔苏语, 木雅语 again with
their dialects. A language is found by its hue; its dialects by the direction of the hatching."""
import sys; sys.path.insert(0,'.')
import plate, pickle, numpy as np, cv2, json, gen, fam
if 'place' in sys.argv:
    P=plate.Plate('C1-23.png',2260000); P.place(exclude=[(1770,1303,2262,3228),(60,23,1150,463)],center=(101.9,30.0),win=350e3); P.overlay('ov_C1-23.jpg',1200)
    pickle.dump((P.co,P.ico,P.c0,P.sc),open('C1-23.fit','wb'))
    for n,ll in (('成都',(104.07,30.57)),('康定',(101.96,30.05)),('丽江',(100.23,26.86)),('马尔康',(102.22,31.90))): print(n,P.ll2px([ll])[0].round())
P=gen.load('C1-23',2260000)
pm=cv2.erode(P.prov_mask({'四川省'}),plate.K(17))*fam.frame_mask(P,[(1770,1303,2262,3228),(60,23,1150,463)])*(1-fam.border_band(P,23))
a_=P.a; red=cv2.dilate(((a_[...,0]>200)&(a_[...,1]<95)&(a_[...,2]<95)).astype(np.uint8),plate.K(11)); pm=pm*(1-red)
CL={'qiang':(28,47,10,255),'ergong':(48,70,10,255),'jiarong':(188,215,12,255),'ersu':(118,166,12,255),'muya':(268,312,5,62),'guiqiong':(148,186,7,90)}
BOX={'qiang':[(102.2,104.8,30.8,32.9)],'ergong':[(100.2,102.4,30.2,32.3)],'jiarong':[(100.7,103.7,30.5,32.7)],'ersu':[(101.3,103.2,27.8,29.9)],'muya':[(101,102.7,28.8,30.6)],'guiqiong':[(101.8,102.6,29.8,30.7)]}
M=fam.by_hue(P,CL,pm,close=15); M={k:fam.despur(v,11) for k,v in M.items()}
# direction of the hatching: stripes that run up and down change the brightness along x, and the other way round
g=P.a.mean(-1).astype(np.float32); gx=cv2.Sobel(g,cv2.CV_32F,1,0,ksize=3); gy=cv2.Sobel(g,cv2.CV_32F,0,1,ksize=3)
Ex=cv2.blur(gx*gx,(31,31)); Ey=cv2.blur(gy*gy,(31,31)); r=Ex/(Ex+Ey+1e-3)
ori=np.where(r>.62,0,np.where(r<.38,1,2)).astype(np.uint8)       # 0 upright stripes, 1 level stripes, 2 crossed
DIA={'qiang':(['北部方言','南部方言'],{1:0,0:1}),'jiarong':(['北部方言','西北部方言','东部方言'],{2:0,1:1,0:2}),'ergong':(['东部方言','中部方言','西部方言'],{2:0,1:1,0:2}),
     'ersu':(['东部方言','中部方言','西部方言'],{2:0,0:1,1:2}),'muya':(['东部方言','西部方言'],{1:0,0:1})}   # for the two-way ones: 1 = level stripes
out={}
for k,m in M.items():
    if k not in DIA:
        p,_=fam.rings(P,{k:m},[k],mina=80,boxes=BOX,thick=8); out[k]=dict(patches=p,pts=[]); print(k,len(p)); continue
    names,mp=DIA[k]; o2=ori if len(names)==3 else (r<=.5).astype(np.uint8)
    lab=np.zeros_like(m); 
    for code,di in mp.items(): lab[(m>0)&(o2==code)]=di+1
    lab=cv2.medianBlur(lab,21)*m
    Md={n:cv2.morphologyEx((lab==i+1).astype(np.uint8),cv2.MORPH_OPEN,plate.K(9)) for i,n in enumerate(names)}
    p,pd=fam.rings(P,Md,names,mina=120,boxes={n:BOX[k] for n in names},thick=10)
    def slim(r):   # a river picked up as hatching: long and thin
        q=np.array(r); x,y=q[:,0],q[:,1]; A=abs(np.dot(x,np.roll(y,1))-np.dot(y,np.roll(x,1)))/2; d2=(x.max()-x.min())**2+(y.max()-y.min())**2; return A/d2<0.1
    keep=[i for i,r in enumerate(p) if not slim(r)]; p=[p[i] for i in keep]; pd=[pd[i] for i in keep]
    out[k]=dict(patches=p,pts=[],pd=pd,dia=names); print(k,len(p),[pd.count(i) for i in range(len(names))])
out.pop('muya',None)   # only scraps of its pale hatching are found; the province plate's areas are kept
json.dump(dict(plate='C1-23',langs=out),open('C1-23.json','w'),ensure_ascii=False,separators=(',',':'))
im=cv2.cvtColor(P.a.astype(np.uint8),cv2.COLOR_RGB2BGR)
for j,(k,v) in enumerate(out.items()):
    for i,ring in enumerate(v['patches']):
        d=v.get('pd',[0]*len(v['patches']))[i]; colr=tuple(int(x) for x in cv2.cvtColor(np.uint8([[[(j*29+d*13)%180,255,90+d*60]]]),cv2.COLOR_HSV2BGR)[0,0]); cv2.polylines(im,[P.ll2px(ring).astype(np.int32)],True,colr,[4,7,10][d])
cv2.imwrite('chk_C1-23.jpg',cv2.resize(im[350:3000,150:2300],None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,74])

import sys; sys.path.insert(0,'.')
import plate, pickle, numpy as np, cv2, json
SEAM=25.0
def load(name,scale):
    P=plate.Plate(name+'.png',scale); P.co,P.ico,P.c0,P.sc=pickle.load(open(name+'.fit','rb')); c0,sc=P.c0,P.sc
    P.basis=lambda p,order=3:(lambda x,y:np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x**3,x*x*y,x*y*y,y**3],1))((p[:,0]-c0[0])/sc,(p[:,1]-c0[1])/sc)
    return P
def latmask(P,north):
    gy,gx=np.mgrid[0:P.H:8,0:P.W:8]; la=P.px2ll(np.stack([gx.ravel(),gy.ravel()],1).astype(float))[:,1].reshape(gy.shape)
    m=((la>=SEAM) if north else (la<SEAM)).astype(np.uint8); return cv2.resize(m,(P.W,P.H),interpolation=cv2.INTER_NEAREST)
def shape(c):
    r=c['ring']; x0,y0=r.min(0); x1,y1=r.max(0); w,h=x1-x0+1,y1-y0+1
    if not (0.6<w/h<1.7): return 'odd'
    ext=c['area']/(w*h); cy=(c['cen'][1]-y0)/h; cx=(c['cen'][0]-x0)/w
    if ext>0.86: return 'square'
    if ext>0.70: return 'circle'
    if cy>0.57: return 'up'
    if cy<0.43: return 'down'
    return 'diamond'
def run(name,scale,off_fill,fills,off_sym,syms,north,boxes,frame_ex,mina=60,tol=None):
    P=load(name,scale); Bl=cv2.GaussianBlur(P.a.astype(np.float32),(0,0),3.0)
    col={k:P.swatch(x+ox,y+oy,9,Bl) for k,(ox,oy,x,y) in fills.items()}
    paper=np.array([255.,255.,255.])
    fr=np.ones((P.H,P.W),np.uint8)
    for x0,y0,x1,y1 in frame_ex: fr[y0:y1,x0:x1]=0
    pv=P.prov_mask({'云南省'}); lm=latmask(P,north)
    bm=cv2.dilate(plate.border_mask(P.a).astype(np.uint8),plate.K(15))
    pm=cv2.erode(pv,plate.K(27))*fr*lm*(1-bm)
    for k,c in col.items(): print(' ',k,c.round(),'dpaper',round(float(np.linalg.norm(plate.feat(c)-plate.feat(paper))),1))
    M=plate.classify(P,col,paper,pm,tol=tol)
    for k in ('zhuang','wa'):
        if k in M: M[k]=cv2.morphologyEx(M[k],cv2.MORPH_CLOSE,plate.K(27))
    out={}
    def add(k,kind,v): out.setdefault(k,dict(patches=[],pts=[]))[kind].append(v)
    rll=lambda r:[[round(float(x),3),round(float(y),3)] for x,y in P.px2ll(r)]
    for k,m in M.items():
        for c in P.comps(m,minA=mina):
            lo,la=c['ll']; b=boxes.get(k)
            if b and not any(q[0]<=lo<=q[1] and q[2]<=la<=q[3] for q in b): continue
            add(k,'patches',rll(c['ring']))
    raw=P.a.astype(np.float32); sm=cv2.erode(pv,plate.K(5))*fr*lm
    for k,(ox,oy,x,y,shp,box) in syms.items():
        c=np.median(P.a[y+oy-2:y+oy+3,x+ox-2:x+ox+3].reshape(-1,3),0)
        m=((np.linalg.norm(raw-c,axis=-1)<48)&(sm>0)).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_RECT,(2,2)))
        got=[]
        for cc in P.comps(m,minA=14,eps=.5):
            lo,la=cc['ll']
            if not (14<cc['area']<340): continue
            if box and not (box[0]<=lo<=box[1] and box[2]<=la<=box[3]): continue
            if shp and shape(cc) not in shp: continue
            p=rll(cc['cen'][None])[0]
            if all(abs(p[0]-q[0])>.04 or abs(p[1]-q[1])>.04 for q in got): got.append(p)
        for p in got: add(k,'pts',p)
    for k,v in out.items(): print(k,len(v['patches']),len(v['pts']))
    json.dump(dict(plate=name,langs=out),open(name+'.json','w'),ensure_ascii=False,separators=(',',':'))
    im=cv2.cvtColor(P.a.astype(np.uint8),cv2.COLOR_RGB2BGR)
    for i,(k,v) in enumerate(out.items()):
        colr=tuple(int(x) for x in cv2.cvtColor(np.uint8([[[(i*41+100)%180,255,140]]]),cv2.COLOR_HSV2BGR)[0,0])
        for ring in v['patches']: cv2.polylines(im,[P.ll2px(ring).astype(np.int32)],True,colr,3)
        for p in v['pts']: q=P.ll2px([p])[0]; cv2.circle(im,(int(q[0]),int(q[1])),12,colr,3)
    return P,im
A1=(1400,350); A2=(2885,1435)
fa={'zang':(*A1,90,238),'jingpo':(*A1,90,358),'yi':(*A1,90,541),'hani':(*A1,90,603),'lahu':(*A1,90,665),'lisu':(*A1,90,727),'naxi':(*A1,340,115),'zaiwa':(*A1,368,358),'bai':(*A1,368,727),
    'miao':(*A2,103,535),'yao':(*A2,103,593),'dai':(*A2,103,358)}
sa={'pumi':(*A1,90,296,None,(98.8,101.3,26.2,27.9)),'dulong':(*A1,88,419,None,(98.0,98.95,27.3,28.4)),'anong':(*A1,90,480,None,(98.5,99.1,26.4,27.6)),
    'nusu':(*A1,369,174,None,(98.6,99.3,25.7,27.3)),'rouruo':(*A1,371,232,None,(99.0,99.7,25.8,26.7)),'tanglang':(*A1,371,299,None,(99.9,100.6,26.2,27.0)),
    'naxi':(*A1,392,115,('square','circle','diamond'),(98.6,101.6,26,28.6))}
ba={'zang':[(98.5,100.3,27,29.3)],'jingpo':[(97.5,99,25,26)],'lahu':[(99,101,25,25.6)],'zaiwa':[(97.5,99,25,25.6)],'dai':[(97.5,102,25,26.5)],'yao':[(102,106,25,25.6)],'hani':[(99,103.5,25,25.6)]}
P,im=run('C2-7',2200000,None,fa,None,sa,True,ba,[(1400,350,2005,1120),(2885,1435,3230,2295),(700,90,2330,370),(2700,90,3240,650)])
y1=int(P.ll2px([[101.,SEAM]])[0][1])+40
cv2.imwrite('chkA.jpg',cv2.resize(im[280:y1,180:2900],None,fx=.62,fy=.62,interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,72])

B0=(1725,1620)
fb={'jingpo':(*B0,102,198),'yi':(*B0,102,252),'hani':(*B0,102,306),'lahu':(*B0,102,361),'lisu':(*B0,102,416),'jino':(*B0,102,527),'kazhuo':(*B0,102,582),
    'moang':(*B0,369,252),'zaiwa':(*B0,369,306),'bai':(*B0,636,145),'zhuang':(*B0,636,252),'buyi':(*B0,636,306),'dai':(*B0,636,361),'buyang':(*B0,636,527),
    'miao':(*B0,903,198),'yao':(*B0,903,252),'bunu':(*B0,903,306),'wa':(*B0,903,472),'bulang':(*B0,903,527)}
DH=(97.4,99.3,23.7,25.0)
sb={'bisu':(*B0,100,472,('up',),(99.2,100.7,21.7,23.1)),'sangkong':(*B0,369,200,('square',),(100.5,101.3,21.5,22.3)),
    'achang':(*B0,369,364,('diamond','circle'),(97.6,99.0,24.0,25.0)),'bola':(*B0,369,417,('down','diamond'),DH),'langsu':(*B0,369,471,('diamond','circle'),DH),
    'leqi':(*B0,369,525,('up','diamond'),DH),'xiandao':(*B0,369,582,('square',),(97.6,98.3,24.3,25.0)),'deang':(*B0,905,582,('square','circle'),(97.5,99.7,23.3,25.0)),
    'mang':(*B0,1222,145,('square',),(102.7,103.5,22.3,23.0)),'buxing':(*B0,1222,200,('circle',),(100.9,101.9,21.1,22.2)),'hu':(*B0,1222,255,('circle',),(100.4,101.2,21.7,22.4)),
    'kemu':(*B0,1222,363,('square',),(100.7,101.9,21.1,22.3)),'lai':(*B0,1222,473,('up',),(104,106.2,23,24.8)),'bugeng':(*B0,1222,528,('square',),(104.2,105.4,23.1,24.1))}
bb={'jingpo':[(97.4,99,23.7,25)],'zaiwa':[(97.4,99,23.7,25)],'jino':[(100.7,101.4,21.8,22.4)],'kazhuo':[(102.5,103,23.9,24.4)],'moang':[(105,106.2,23.2,24)],'bai':[(99,101,24.6,25)],
    'zhuang':[(102.8,106.3,22.4,25)],'buyi':[(103.5,105,24.3,25)],'buyang':[(105,106.3,23.2,24.2)],'bunu':[(104.5,106.3,23.2,24.2)],'wa':[(98.5,100.4,22,24.2)],
    'bulang':[(99,101.3,21.3,24.6)],'lahu':[(98.8,102.8,21.5,25)],'lisu':[(97.4,100.5,23.5,25)]}
P,im=run('C2-8',2500000,None,fb,None,sb,False,bb,[(1725,1620,3230,2255),(2700,60,3240,600),(300,1980,1300,2300)],tol={'yi':10.5,'miao':8,'zhuang':22,'wa':4.2})
y0=int(P.ll2px([[101.,SEAM]])[0][1])-40
cv2.imwrite('chkB.jpg',cv2.resize(im[max(0,y0):2000,150:3050],None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,72])

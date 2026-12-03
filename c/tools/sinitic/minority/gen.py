import sys; sys.path.insert(0,'.')
import plate, pickle, numpy as np, cv2, json, geo
from yn_lib import shape
def load(name,scale,fit=None):
    P=plate.Plate(name+'.png',scale); P.co,P.ico,P.c0,P.sc=pickle.load(open((fit or name)+'.fit','rb')); c0,sc=P.c0,P.sc
    P.basis=lambda p,order=3:(lambda x,y:np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x**3,x*x*y,x*y*y,y**3],1))((p[:,0]-c0[0])/sc,(p[:,1]-c0[1])/sc)
    return P
def affine(P,cps):
    """placement from hand-read towns only (no province borders to match, e.g. an island)"""
    Pc=geo.albers(np.array([c[0] for c in cps],float)); Q=np.array([c[1] for c in cps],float)
    c0=Pc.mean(0); sc=np.abs(Pc-c0).max(); P.c0,P.sc=c0,sc
    B=np.stack([np.ones(len(Pc)),(Pc[:,0]-c0[0])/sc,(Pc[:,1]-c0[1])/sc],1); keep=np.ones(len(Pc),bool)
    for _ in range(4):   # misread towns are dropped
        co3=np.linalg.lstsq(B[keep],Q[keep],rcond=None)[0]; r=np.hypot(*(B@co3-Q).T); keep=r<max(12,2.5*np.median(r[keep]))
    print(' towns kept',int(keep.sum()),'of',len(keep),'residuals px',r[keep].round(1))
    co=np.zeros((10,2)); co[:3]=co3; P.co=co
    P.basis=lambda p,order=3:(lambda x,y:np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x**3,x*x*y,x*y*y,y**3],1))((p[:,0]-c0[0])/sc,(p[:,1]-c0[1])/sc)
    gx,gy=np.meshgrid(np.linspace(107,112,60),np.linspace(17,22,60)); G=np.stack([gx.ravel(),gy.ravel()],1); Gp=P.ll2px(G)
    P.ico=np.linalg.lstsq(P._pb(Gp),G,rcond=None)[0]
def run(P,plate_name,off,fills,syms,provs,frame=None,frame_ex=(),boxes={},tol=None,mina=70,erode=27,extra=None,alias={},close={},out=None):
    Bl=cv2.GaussianBlur(P.a.astype(np.float32),(0,0),3.0); ox,oy=off
    col={k:P.swatch(x+ox,y+oy,8,Bl) for k,(x,y) in fills.items()}; paper=np.array([255.,255.,255.])
    fr=np.ones((P.H,P.W),np.uint8)
    if frame: fr[:]=0; fr[frame[1]:frame[3],frame[0]:frame[2]]=1
    for x0,y0,x1,y1 in frame_ex: fr[y0:y1,x0:x1]=0
    pv=P.prov_mask(provs)
    if extra is not None: fr=fr*extra
    bm=cv2.dilate(plate.border_mask(P.a).astype(np.uint8),plate.K(15))
    pm=cv2.erode(pv,plate.K(erode))*fr*(1-bm)
    M=plate.classify(P,col,paper,pm,tol=tol)
    out={} if out is None else out
    def add(k,kind,v): out.setdefault(alias.get(k,k),dict(patches=[],pts=[]))[kind].append(v)
    rll=lambda r:[[round(float(x),3),round(float(y),3)] for x,y in P.px2ll(r)]
    for k,m in M.items():
        if k in close: m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,plate.K(close[k]))
        dt=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,3); pale=np.linalg.norm(plate.feat(col[k])-plate.feat(paper))<40
        for c in P.comps(m,minA=mina):
            lo,la=c['ll']; b=boxes.get(k)
            mm=np.zeros((P.H,P.W),np.uint8); cv2.fillPoly(mm,[c['ring'].astype(np.int32)],1)
            x0,y0=c['ring'].min(0).astype(int); x1,y1=c['ring'].max(0).astype(int)+1
            if (dt[y0:y1,x0:x1]*mm[y0:y1,x0:x1]).max()<(7 if pale else 4): continue     # a line (border, river), not an area
            if b and not any(q[0]<=lo<=q[1] and q[2]<=la<=q[3] for q in b): continue
            add(k,'patches',rll(c['ring']))
    raw=P.a.astype(np.float32); sm=cv2.erode(pv,plate.K(5))*fr
    for k,(x,y,shp,box) in syms.items():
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
    print(plate_name,{k:(len(v['patches']),len(v['pts'])) for k,v in out.items()})
    im=cv2.cvtColor(P.a.astype(np.uint8),cv2.COLOR_RGB2BGR)
    for i,(k,v) in enumerate(out.items()):
        colr=tuple(int(x) for x in cv2.cvtColor(np.uint8([[[(i*41+100)%180,255,140]]]),cv2.COLOR_HSV2BGR)[0,0])
        for ring in v['patches']: cv2.polylines(im,[P.ll2px(ring).astype(np.int32)],True,colr,4)
        for p in v['pts']: q=P.ll2px([p])[0]; cv2.circle(im,(int(q[0]),int(q[1])),13,colr,4)
    f=1100/max(P.W,P.H); cv2.imwrite('chk_'+plate_name+'.jpg',cv2.resize(im,None,fx=f,fy=f,interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,72])
    return out
def save(name,out): json.dump(dict(plate=name,langs=out),open(name+'.json','w'),ensure_ascii=False,separators=(',',':'))
def outside(P,Q,box):
    """mask of P's pixels that fall outside plate Q's frame box"""
    gy,gx=np.mgrid[0:P.H:8,0:P.W:8]; q=Q.ll2px(P.px2ll(np.stack([gx.ravel(),gy.ravel()],1).astype(float)))
    m=~((q[:,0]>=box[0])&(q[:,0]<=box[2])&(q[:,1]>=box[1])&(q[:,1]<=box[3])); return cv2.resize(m.reshape(gy.shape).astype(np.uint8),(P.W,P.H),interpolation=cv2.INTER_NEAREST)

if __name__=='__main__':
    todo=sys.argv[1:]
    Y=('diamond','square','up','down','circle')
    if 'C2-1' in todo:
        P=load('C2-1',4800000)
        o=run(P,'C2-1',(1900,2440),{'mongol':(138,307),'mongol2':(-1373,-496),'chaoxian':(137,770)},
              {'kirgiz':(138,203,None,(123,126,47,48.5)),'dawoer':(142,371,('square','circle'),None),'man':(140,478,('diamond',),None),'ewenke':(140,543,('square',),None),'elunchun':(139,607,('up',),None),'hezhe':(139,672,('down',),None)},
              {'黑龙江省','吉林省','辽宁省','内蒙古自治区'},frame=(110,560,2250,3260),frame_ex=[(1900,2440,2300,3270)],close={'mongol':15,'mongol2':9},alias={'mongol2':'mongol'},boxes={'chaoxian':[(123.5,131.5,40.3,46.5)]})
        save('C2-1',o)
    if 'C1-3' in todo:
        P=load('C1-3',6900000); Q=load('C2-1',4800000)
        f={'m1':(232,172),'m2':(270,222),'m3':(270,265),'m4':(270,307),'m5':(270,350),'m6':(270,392),'m8':(830,178),'m9':(868,228),'m10':(868,270),'m11':(830,313),'m12':(868,357),'m13':(868,399),'m14':(868,440)}
        o=run(P,'C1-3',(120,380),f,{},{'内蒙古自治区'},frame_ex=[(120,380,1560,920),(60,60,2600,330),(2550,1270,3356,2362)],extra=outside(P,Q,(110,560,2250,3260)),alias={k:'mongol' for k in f},close={k:21 for k in f},mina=150)
        save('C1-3',o)
    if 'C2-2' in todo:
        P=load('C2-2',5700000)
        BL=(73,97,34,50)
        o=run(P,'C2-2',(2850,0),{'uygur':(94,203),'kazak':(94,258),'kirgiz':(94,483),'tuwa':(94,540),'mongol':(94,638),'xibo':(94,848),'tajik':(94,946)},
              {'uzbek':(95,315,('diamond',),None),'tatar':(95,373,('up',),None),'salar':(95,428,('circle',),(80,82.5,43,44.6)),'russian':(95,1003,('diamond',),None)},
              {'新疆维吾尔自治区'},frame_ex=[(2850,0,3240,1200),(100,40,1340,410)],boxes={'tuwa':[(86,88.5,47.5,49.3)],'xibo':[(80.5,81.6,43.4,44.1)],'tajik':[(74.3,76.6,36.3,38.8)]})
        save('C2-2',o)
    if 'C2-4' in todo:
        P=load('C2-4',2100000)
        o=run(P,'C2-4',(90,1400),{'yi':(113,183),'dong':(113,370),'maonan':(90,495),'mulao':(90,558),'lajia':(113,620),'chadong':(113,683),'buyang':(113,808),'miao':(405,308),'bunu':(405,370),'baheng':(405,432),'younuo':(405,495),'jiongnai':(405,558),'yao':(405,620),'jing':(405,745)},
              {'maonan':(140,495,('diamond','circle'),(107.5,108.6,24.4,25.3))},{'广西壮族自治区'},frame_ex=[(90,1400,680,2280),(2200,1640,3300,2290),(100,60,1520,390)],
              boxes={'yi':[(104.4,106.2,23.8,25)],'dong':[(108.6,110.2,25.3,26.4)],'maonan':[(107.6,108.6,24.4,25.3)],'mulao':[(108.2,109.6,24.4,25.2)],'lajia':[(109.8,110.6,23.8,24.6)],'chadong':[(109.9,110.5,25.2,25.7)],'buyang':[(105.3,106.2,23.4,24.3)],
                     'baheng':[(108.5,110.8,25.2,26.4)],'younuo':[(109.6,110.6,25.5,26.3)],'jiongnai':[(109.7,110.6,23.6,24.4)],'jing':[(107.8,108.4,21.4,21.8)]})
        save('C2-4',o)
    if 'C2-5' in todo:
        P=load('C2-5',1900000)
        o=run(P,'C2-5',(2850,90),{'zhuang':(138,207),'biao':(138,317),'yao':(138,600)},{'she':(138,543,('square',),None)},{'广东省'},frame=(1640,100,3250,2280),frame_ex=[(2850,90,3240,930),(2880,1990,3260,2290)],
              boxes={'zhuang':[(111.6,112.6,24.2,25)],'biao':[(111.7,112.6,23.6,24.3)],'yao':[(111.8,114,24,25.5)]})
        H=plate.Plate('C2-5.png',1700000); sx=1492/1100
        T=[((110.33,20.03),(707,481)),((109.69,19.91),(459,533)),((109.58,19.52),(419,691)),((110.80,19.55),(866,641)),((110.47,19.25),(755,790)),((110.39,18.80),(737,969)),((109.51,18.25),(398,1192)),((108.65,19.10),(66,853)),((109.52,18.78),(400,989)),((110.10,19.36),(620,747)),((110.36,19.68),(700,611)),((110.00,19.74),(585,601)),((109.05,19.26),(161,800)),((109.17,18.75),(270,993)),((110.04,18.51),(598,1090)),((109.70,18.64),(385,1035)),((109.45,19.22),(375,803)),((109.84,19.03),(470,878)),((110.17,20.33),(635,362)),((110.10,20.91),(605,131))]
        affine(H,[(ll,(x*sx+112,y*sx+373)) for ll,(x,y) in T])
        sea=np.median(H.a[1480:1520,280:320].reshape(-1,3),0); sm_=(np.linalg.norm(H.a.astype(np.float32)-sea,axis=-1)<22).astype(np.uint8)
        sm_=cv2.dilate(cv2.morphologyEx(sm_,cv2.MORPH_OPEN,plate.K(9)),plate.K(31)); print(' sea',sea)
        o=run(H,'C2-5h',(2850,90),{'lingao':(138,262),'li':(138,370),'cun':(138,425),'yao':(138,600)},{'huihui':(138,720,('square',),(109.2,109.8,18.1,18.5))},{'海南省'},frame=(112,373,1250,2275),erode=17,close={'li':15,'lingao':13},extra=1-sm_,out=o)
        save('C2-5',o)
    if 'C2-6' in todo:
        P=load('C2-6',2500000)
        o=run(P,'C2-6',(40,2570),{'tujia':(97,198),'dong':(97,308),'miao':(97,420),'wunai':(97,480),'bana':(97,540),'yao':(97,602)},{},{'湖南省','湖北省','重庆市','江西省'},frame_ex=[(40,2570,420,3250),(1500,380,2330,1130),(60,120,2330,400)],
              boxes={'tujia':[(108.3,110.3,28.2,30.6)],'dong':[(108.7,110.6,26,27.7)],'miao':[(108.3,111,26,29.5)],'wunai':[(110,111.3,26.5,28)],'bana':[(109.5,110.8,26,27)],'yao':[(109.5,113.5,24.5,27.3)]})
        save('C2-6',o)
    if 'C2-9' in todo:
        P=load('C2-9',1900000)
        o=run(P,'C2-9',(2830,1340),{'miao':(115,213),'bunu':(115,268),'baheng':(115,323),'yao':(115,378),'yi':(115,485),'buyi':(115,593),'dong':(115,647),'shui':(90,702),'mo':(115,812)},
              {'gelao':(115,868,('diamond',),None),'mulao9':(115,922,('square',),(107,108.3,26,27.2))},{'贵州省'},frame_ex=[(2830,1340,3250,2340),(100,60,1450,420)],close={'dong':17,'mo':13,'yanghuang':13},
              boxes={'baheng':[(108.4,109.6,25.6,26.5)],'bunu':[(106.5,108.2,25,26.2)],'yanghuang':[(106.5,107.6,25.5,26.3)],'mo':[(107.3,108.2,25.2,25.9)]})
        if 'yi' in o:   # 佯僙语 has the same green as 彝语, dotted: the areas around 平塘 are taken as 佯僙语
            yh=[r for r in o['yi']['patches'] if 106.6<=np.mean([p[0] for p in r])<=107.5 and 25.5<=np.mean([p[1] for p in r])<=26.2]
            if yh: o['yi']['patches']=[r for r in o['yi']['patches'] if r not in yh]; o['yanghuang']=dict(patches=yh,pts=[])
            print(' yi',len(o['yi']['patches']),'yanghuang',len(yh))
        save('C2-9',o)

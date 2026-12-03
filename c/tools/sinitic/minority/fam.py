"""Family plates (C1): one language drawn by dialect. Used where the province plates draw the language too pale
to pick out (维吾尔语, 壮语) or where the dialects are wanted (彝语, 藏语)."""
import sys; sys.path.insert(0,'.')
import plate, pickle, numpy as np, cv2, json, geo, gen
def hsv(P,sigma=3.0):
    B=cv2.GaussianBlur(P.a.astype(np.float32),(0,0),sigma); return cv2.cvtColor(np.clip(B,0,255).astype(np.uint8),cv2.COLOR_RGB2HSV),B
def by_hue(P,classes,mask,close=13,mina=60,boxes={}):
    """classes: name -> (hue_lo, hue_hi in degrees, sat_lo, sat_hi); hatching reads as a pale tint of the same hue"""
    H,_=hsv(P); h=H[...,0].astype(int)*2; s=H[...,1]; v=H[...,2]; out={}
    for k,(lo,hi,s0,s1) in classes.items():
        m=((h>=lo)&(h<=hi) if lo<=hi else (h>=lo)|(h<=hi))&(s>=s0)&(s<=s1)&(v>150)&(mask>0)
        m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,plate.K(3)); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,plate.K(close)); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,plate.K(7))
        out[k]=m
    return out
def despur(m,core=11):
    """drop thin lines (borders, rivers) and the spurs they leave on real areas; small round dots are kept"""
    c=cv2.dilate(cv2.morphologyEx(m,cv2.MORPH_OPEN,plate.K(core)),plate.K(core+6))&m
    n,lab,st,_=cv2.connectedComponentsWithStats(m&(1-c),8)
    for i in range(1,n):
        a_,w,h=st[i,4],st[i,2],st[i,3]
        if 25<=a_<=core*core*1.6 and a_/(w*h)>0.5 and 0.5<w/h<2: c[lab==i]=1
    return c
def border_band(P,width=25):
    q=P.ll2px(plate.BPTS).astype(int); ok=(q[:,0]>0)&(q[:,0]<P.W)&(q[:,1]>0)&(q[:,1]<P.H); b=np.zeros((P.H,P.W),np.uint8); b[q[ok,1],q[ok,0]]=1
    return cv2.dilate(b,plate.K(width))
def rings(P,M,names,mina=60,boxes={},thick=4):
    patches=[];pd=[]
    rll=lambda r:[[round(float(x),3),round(float(y),3)] for x,y in P.px2ll(r)]
    for i,k in enumerate(names):
        m=M[k]; dt=cv2.distanceTransform(m,cv2.DIST_L2,3)
        for c in P.comps(m,minA=mina):
            lo,la=c['ll']; b=boxes.get(k)
            if b and not any(q[0]<=lo<=q[1] and q[2]<=la<=q[3] for q in b): continue
            mm=np.zeros((P.H,P.W),np.uint8); cv2.fillPoly(mm,[c['ring'].astype(np.int32)],1); x0,y0=c['ring'].min(0).astype(int); x1,y1=c['ring'].max(0).astype(int)+1
            if (dt[y0:y1,x0:x1]*mm[y0:y1,x0:x1]).max()<thick: continue
            patches.append(rll(c['ring'])); pd.append(i)
    return patches,pd
def check(P,name,patches,pd,box=None,size=1400):
    im=cv2.cvtColor(P.a.astype(np.uint8),cv2.COLOR_RGB2BGR)
    for r,d in zip(patches,pd):
        colr=tuple(int(x) for x in cv2.cvtColor(np.uint8([[[(d*47+10)%180,255,120]]]),cv2.COLOR_HSV2BGR)[0,0]); cv2.polylines(im,[P.ll2px(r).astype(np.int32)],True,colr,4)
    if box: im=im[box[1]:box[3],box[0]:box[2]]
    f=size/max(im.shape[:2]); cv2.imwrite('chk_'+name+'.jpg',cv2.resize(im,None,fx=f,fy=f,interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,72])
def frame_mask(P,ex):
    fr=np.ones((P.H,P.W),np.uint8)
    for x0,y0,x1,y1 in ex: fr[y0:y1,x0:x1]=0
    return fr
def zang_tagger():
    """卫藏 / 康 / 安多 for each Tibetan area, read off plate C1-25 at the area's place (the areas themselves come from the province plates)"""
    P=gen.load('C1-25',6800000)
    pm=P.prov_mask({'西藏自治区','青海省','四川省','甘肃省','云南省'})*frame_mask(P,[(110,1833,1272,2247),(110,50,1060,310)])
    M=by_hue(P,{'a':(185,232,10,255),'b':(288,352,8,255),'c':(85,172,8,255)},pm,close=9)
    lab=np.zeros((P.H,P.W),np.uint8)
    for i,k in enumerate('abc'): lab[M[k]>0]=i+1
    _,near=cv2.distanceTransformWithLabels((lab==0).astype(np.uint8),cv2.DIST_L2,3,labelType=cv2.DIST_LABEL_PIXEL)
    dist=cv2.distanceTransform((lab==0).astype(np.uint8),cv2.DIST_L2,3)
    ys,xs=np.nonzero(lab); lut=np.zeros(near.max()+1,np.uint8); lut[near[ys,xs]]=lab[ys,xs]
    def label_at(ll):   # nearest dialect label on the plate for each lon/lat
        q=P.ll2px(ll); x=np.clip(q[:,0].astype(int),0,P.W-1); y=np.clip(q[:,1].astype(int),0,P.H-1); return lut[near[y,x]].astype(np.int8)-1
    return label_at
    def tag(ring):
        q=P.ll2px(ring); x0,y0=np.floor(q.min(0)).astype(int)-12; x1,y1=np.ceil(q.max(0)).astype(int)+13
        x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,P.W),min(y1,P.H)
        if x1<=x0 or y1<=y0: return -1
        mm=np.zeros((y1-y0,x1-x0),np.uint8); cv2.fillPoly(mm,[(q-[x0,y0]).astype(np.int32)],1); mm=cv2.dilate(mm,plate.K(9))
        c=np.bincount(lab[y0:y1,x0:x1][mm>0],minlength=4)[1:]
        if c.sum()>0: return int(c.argmax())
        cx,cy=np.clip(q.mean(0).astype(int),0,[P.W-1,P.H-1])
        return int(lut[near[cy,cx]])-1 if dist[cy,cx]<70 else -1
    return tag
if __name__=='__main__':
    todo=sys.argv[1:]
    if 'C1-22' in todo:
        P=gen.load('C1-22',3260000); names=['北部方言','南部方言','中部方言','东部方言','东南部方言','西部方言']
        Bl=cv2.GaussianBlur(P.a.astype(np.float32),(0,0),3.0); ox,oy=100,1600
        col={n:P.swatch(122+ox,y+oy,8,Bl) for n,y in zip(names,(203,285,366,447,528,609))}; col['water']=np.array([172.,225.,255.])
        for k,v in col.items(): print(' ',k,v.round())
        pm=cv2.erode(P.prov_mask({'云南省','四川省','贵州省','广西壮族自治区'}),plate.K(21))*frame_mask(P,[(100,1600,560,2310),(60,50,1450,330)])*(1-cv2.dilate(plate.border_mask(P.a).astype(np.uint8),plate.K(15)))
        a_=P.a; red=cv2.dilate(((a_[...,0]>200)&(a_[...,1]<95)&(a_[...,2]<95)).astype(np.uint8),plate.K(11))   # the red province names
        M=plate.classify(P,col,np.array([255.,255.,255.]),pm*(1-red))
        patches,pd=rings(P,M,names,mina=40)
        keep=[i for i,r in enumerate(patches) if np.mean([p[0] for p in r])<106.7 or np.mean([p[1] for p in r])>25.6]; patches=[patches[i] for i in keep]; pd=[pd[i] for i in keep]
        print('C1-22 yi',len(patches),[pd.count(i) for i in range(6)])
        json.dump(dict(plate='C1-22',langs={'yi':dict(patches=patches,pts=[],pd=pd,dia=names)}),open('C1-22.json','w'),ensure_ascii=False,separators=(',',':')); check(P,'C1-22',patches,pd)
    if 'C1-11' in todo:
        P=gen.load('C1-11',2300000); names=['北部方言','南部方言']
        pm=cv2.erode(P.prov_mask({'云南省','广西壮族自治区','广东省'}),plate.K(21))*frame_mask(P,[(100,1750,1230,2310),(60,50,1100,400)])*(1-cv2.dilate(plate.border_mask(P.a).astype(np.uint8),plate.K(15)))
        pm=pm*(1-border_band(P,31))
        M=by_hue(P,{'北部方言':(290,352,9,255),'南部方言':(32,68,10,255)},pm,close=21); M={k:despur(v,17) for k,v in M.items()}
        patches,pd=rings(P,M,names,mina=150,thick=7)
        print('C1-11 zhuang',len(patches),[pd.count(i) for i in range(2)])
        json.dump(dict(plate='C1-11',langs={'zhuang':dict(patches=patches,pts=[],pd=pd,dia=names)}),open('C1-11.json','w'),ensure_ascii=False,separators=(',',':')); check(P,'C1-11',patches,pd)
    if 'C1-5' in todo:
        P=plate.Plate('C1-5.png',5900000); sx=2900/1900; P.bm=None
        T=[((87.62,43.82),(1150,352)),((75.99,39.47),(219,517)),((79.92,37.11),(430,830)),((93.51,42.83),(1545,527)),((81.32,43.92),(725,229)),((86.15,41.76),(1003,522)),((84.87,45.60),(1007,137)),((80.26,41.17),(573,462)),((89.18,42.95),(1240,459)),((88.17,39.02),(1092,817)),((85.53,38.13),(873,853)),((82.07,44.90),(803,152)),((94.66,40.14),(1585,799))]
        P.place(exclude=[(2300,1590,3240,2290)],cps=[(ll,(x*sx+100,y*sx+380)) for ll,(x,y) in T]); pickle.dump((P.co,P.ico,P.c0,P.sc),open('C1-5.fit','wb')); P.overlay('ov_C1-5.jpg',1000)
        names=['中心方言','和田方言','罗布方言','中心方言+罗布方言','中心方言+和田方言','罗布方言+和田方言']
        pm=cv2.erode(P.prov_mask({'新疆维吾尔自治区'}),plate.K(17))*frame_mask(P,[(2300,1590,3240,2290),(100,2000,1100,2330)])*(1-cv2.dilate(plate.border_mask(P.a).astype(np.uint8),plate.K(13)))
        SE=[(83.3,91,36.3,40.3)]
        M=by_hue(P,{names[0]:(295,352,9,255),names[1]:(8,34,40,255),names[2]:(48,66,60,255),names[3]:(170,200,12,70),names[4]:(190,215,71,255),names[5]:(85,150,40,255)},pm*(1-border_band(P,21)),close=11); M={k:despur(v,19 if k==names[0] else 13 if k in names[3:5] else 9) for k,v in M.items()}
        lk=np.zeros((P.H,P.W),np.uint8); cv2.fillPoly(lk,[P.ll2px([[86.6,41.7],[87.6,41.7],[87.6,42.25],[86.6,42.25]]).astype(np.int32)],1)   # 博斯腾湖 is drawn in the same blue
        for k in names[3:5]: M[k]=M[k]*(1-lk)
        patches,pd=rings(P,M,names,mina=25,boxes={names[3]:[(83.3,91,36.3,42.3)],names[4]:SE,names[5]:SE},thick=3)
        print('C1-5 uygur',len(patches),[pd.count(i) for i in range(6)])
        json.dump(dict(plate='C1-5',langs={'uygur':dict(patches=patches,pts=[],pd=pd,dia=names)}),open('C1-5.json','w'),ensure_ascii=False,separators=(',',':')); check(P,'C1-5',patches,pd,box=(100,380,3000,1900))

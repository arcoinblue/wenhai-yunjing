"""Point symbols, plate by plate, by matching each legend symbol (its shape and colour together) against the plate.
Replaces the symbol positions found in the first pass by colour alone."""
import sys; sys.path.insert(0,'.')
import plate, pickle, numpy as np, cv2, json, gen, fam, os
def c23():
    P=plate.Plate('../c23.png',4600000); P.co=np.load('../co.npy'); c0x,c0y,sc=np.load('../c0sc.npy'); P.c0=np.array([c0x,c0y]); P.sc=sc; c0=P.c0
    P.basis=lambda p,order=3:(lambda x,y:np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x**3,x*x*y,x*y*y,y**3],1))((p[:,0]-c0[0])/sc,(p[:,1]-c0[1])/sc)
    gx,gy=np.meshgrid(np.linspace(88,110,60),np.linspace(30,44,60)); G=np.stack([gx.ravel(),gy.ravel()],1); Gp=P.ll2px(G); ok=(Gp[:,0]>-200)&(Gp[:,0]<P.W+200)&(Gp[:,1]>-200)&(Gp[:,1]<P.H+200)
    P.ico=np.linalg.lstsq(P._pb(Gp[ok]),G[ok],rcond=None)[0]; return P
def latmask(P,north,seam=25.0):
    gy,gx=np.mgrid[0:P.H:8,0:P.W:8]; la=P.px2ll(np.stack([gx.ravel(),gy.ravel()],1).astype(float))[:,1].reshape(gy.shape)
    return cv2.resize(((la>=seam) if north else (la<seam)).astype(np.uint8),(P.W,P.H),interpolation=cv2.INTER_NEAREST)
def find(P,off,syms,mask,thr=0.66,r=12):
    """syms: lang -> (x, y) of its legend symbol, or (x, y, box). Returns lang -> [lon, lat] list."""
    img=P.a.astype(np.float32); cand=[]
    for k,v in syms.items():
        x,y=v[0]+off[0],v[1]+off[1]; box=v[2] if len(v)>2 else None
        t=img[y-r:y+r+1,x-r:x+r+1]; tc=np.median(t[r-2:r+3,r-2:r+3].reshape(-1,3),0)
        res=cv2.matchTemplate(img,t,cv2.TM_CCOEFF_NORMED); ys,xs=np.nonzero(res>thr)
        for yy,xx in zip(ys,xs):
            cx,cy=xx+r,yy+r
            if not mask[cy,cx] or (abs(cx-x)<40 and abs(cy-y)<40): continue
            col=np.median(img[cy-2:cy+3,cx-2:cx+3].reshape(-1,3),0)
            if np.linalg.norm(col-tc)>46: continue
            if box:
                lo,la=P.px2ll(np.array([[cx,cy]],float))[0]
                if not (box[0]<=lo<=box[1] and box[2]<=la<=box[3]): continue
            cand.append((float(res[yy,xx])-np.linalg.norm(col-tc)/400,cx,cy,k))
    cand.sort(reverse=True); kept=[]
    for s,cx,cy,k in cand:        # the best match wins a spot, whatever language it belongs to
        if all((cx-a)**2+(cy-b)**2>(r*1.1)**2 for _,a,b,_ in kept): kept.append((s,cx,cy,k))
    out={k:[] for k in syms}
    for s,cx,cy,k in kept: out[k].append([round(float(v),3) for v in P.px2ll(np.array([[cx,cy]],float))[0]])
    return out,kept
def check(P,name,kept,syms,box=None,size=1500):
    im=cv2.cvtColor(P.a.astype(np.uint8),cv2.COLOR_RGB2BGR); ks=list(syms)
    for s,cx,cy,k in kept:
        colr=tuple(int(x) for x in cv2.cvtColor(np.uint8([[[(ks.index(k)*37+5)%180,255,150]]]),cv2.COLOR_HSV2BGR)[0,0]); cv2.circle(im,(cx,cy),15,colr,3)
        cv2.putText(im,str(ks.index(k)),(cx+14,cy-10),cv2.FONT_HERSHEY_SIMPLEX,.6,colr,2)
    if box: im=im[box[1]:box[3],box[0]:box[2]]
    f=size/max(im.shape[:2]); cv2.imwrite('sym_'+name+'.jpg',cv2.resize(im,None,fx=f,fy=f,interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,78])
def put(fn,pts):
    d=json.load(open(fn)); L=d['langs']
    if isinstance(L,list):
        byid={l['id']:l for l in L}
        for k,v in pts.items():
            if k in byid: byid[k]['pts']=v
            elif v: L.append(dict(id=k,patches=[],pts=v))
    else:
        for k,v in pts.items():
            if k in L: L[k]['pts']=v
            elif v: L[k]=dict(patches=[],pts=v)
    json.dump(d,open(fn,'w'),ensure_ascii=False,separators=(',',':'))
J={
 'C2-3':dict(load=c23,off=(110,1616),provs={'甘肃省','青海省'},ex=[(110,1616,800,2270),(110,60,1640,1300)],fn='../c2-3.json',
   syms={'salar':(95,415),'wyugur':(68,480),'tu':(447,143),'eyugur':(423,208),'baoan':(447,347),'kangjia':(423,412),'wutun':(423,535),'tangwang':(423,598)}),
 'C2-10':dict(scale=3400000,off=(52,2508),provs={'四川省'},ex=[(40,2490,720,3270)],syms={'lawurong':(110,460),'naxi':(415,458),'daohua':(415,678)}),
 'C2-11':dict(scale=3200000,off=(2834,1386),provs={'西藏自治区'},ex=[(2830,1380,3215,2285)],syms={'zha':(85,343),'dulong':(85,397),'darang':(85,449),'geman':(85,555),'bengru':(85,718),'naxi':(85,770)}),
 'C2-7':dict(scale=2200000,off=(1400,350),provs={'云南省'},ex=[(1400,350,2005,1120),(2885,1435,3230,2295)],north=True,
   syms={'pumi':(90,296),'dulong':(88,419),'anong':(90,480),'nusu':(369,174),'rouruo':(371,232),'tanglang':(371,299),'naxi':(392,115)}),
 'C2-8':dict(scale=2500000,off=(1725,1620),provs={'云南省'},ex=[(1725,1620,3230,2255)],north=False,
   syms={'bisu':(100,472),'rouruo':(369,145),'sangkong':(369,200),'achang':(369,364),'bola':(369,417),'langsu':(369,471),'leqi':(369,525),'xiandao':(369,582),'laji':(636,417),'pubiao':(636,471),
         'deang':(905,582),'mang':(1222,145),'buxing':(1222,200),'hu':(1222,255),'kemie':(1222,311),'kemu':(1222,363),'bumang':(1222,418),'lai':(1222,473),'bugeng':(1222,528)}),
 'C2-1':dict(scale=4800000,off=(1900,2440),provs={'黑龙江省','吉林省','辽宁省','内蒙古自治区'},ex=[(1900,2440,2300,3270)],
   syms={'kirgiz':(138,203),'dawoer':(142,371),'man':(140,478),'ewenke':(140,543),'elunchun':(139,607),'hezhe':(139,672)}),
 'C2-2':dict(scale=5700000,off=(2850,0),provs={'新疆维吾尔自治区'},ex=[(2850,0,3240,1200)],syms={'uzbek':(95,315),'tatar':(95,373),'salar':(95,428),'dawoer':(95,694),'dongxiang':(95,751),'russian':(95,1003)}),
 'C2-4':dict(scale=2100000,off=(90,1400),provs={'广西壮族自治区'},ex=[(90,1400,680,2280),(2200,1640,3300,2290)],syms={'shui':(113,432),'maonan':(140,495),'mulao':(140,558),'gelao':(117,745),'lai':(407,806)}),
 'C2-5':dict(scale=1900000,off=(2850,90),provs={'广东省'},ex=[(2850,90,3240,930),(0,0,1640,2362)],syms={'she':(138,543)}),
 'C2-9':dict(scale=1900000,off=(2830,1340),provs={'贵州省'},ex=[(2830,1340,3250,2340)],syms={'gelao':(115,868),'mulao9':(115,922),'shui':(140,702)}),
}
if __name__=='__main__':
    for name in (sys.argv[1:] or J):
        c=J[name]; P=c['load']() if 'load' in c else gen.load(name,c['scale'])
        mask=cv2.erode(P.prov_mask(c['provs']),plate.K(3))*fam.frame_mask(P,c['ex'])
        if 'north' in c: mask=mask*latmask(P,c['north'])
        pts,kept=find(P,c['off'],c['syms'],mask); check(P,name,kept,c['syms'])
        old=json.load(open(c.get('fn',name+'.json')))['langs']; old={l['id']:l for l in old} if isinstance(old,list) else old
        print(name,' '.join(f"{k}:{len(old.get(k,{}).get('pts',[]))}->{len(v)}" for k,v in pts.items()))
        pickle.dump(pts,open('sym_'+name+'.pts','wb'))

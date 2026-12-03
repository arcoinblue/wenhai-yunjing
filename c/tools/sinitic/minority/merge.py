"""Merge the per-plate files into data/sinitic/minority.json; envelopes on one common grid (600 m)."""
import sys, json, numpy as np, cv2
sys.path.insert(0,'.'); import geo
REG=[('zang','藏语','Tibetan','Bodish'),('baima','白马语','Baima','Bodish'),
 ('menba','门巴语','Monpa (Menba)','Bodish'),('cangluo','仓洛语','Tshangla (Cangluo)','Bodish'),
 ('qiang','羌语','Qiang','Qiangic'),('pumi','普米语','Pumi (Prinmi)','Qiangic'),('jiarong','嘉戎语','rGyalrong','Qiangic'),('lawurong','拉坞戎语','Lavrung (Khroskyabs)','Qiangic'),
 ('ergong','尔龚语','Ergong (Horpa)','Qiangic'),('guiqiong','贵琼语','Guiqiong','Qiangic'),('ersu','尔苏语','Ersu','Qiangic'),('muya','木雅语','Muya (Minyag)','Qiangic'),('namuyi','纳木依语','Namuyi','Qiangic'),('queyu','却域语','Queyu (Choyu)','Qiangic'),
 ('shixing','史兴语','Shixing','Qiangic'),('zhaba','扎坝语','Zhaba (nDrapa)','Qiangic'),
 ('yi','彝语','Yi','Loloish'),('lisu','傈僳语','Lisu','Loloish'),('naxi','纳西语','Naxi','Loloish'),
 ('bogaer','博嘎尔语','Bokar','Jingpho'),('sulong','苏龙语','Sulung (Puroik)','Jingpho'),('yidu','义都语','Idu','Jingpho'),('bengru','崩如语','Bangru','Jingpho'),
 ('darang','达让语','Darang (Taraon)','Jingpho'),('geman','格曼语','Geman (Kaman)','Jingpho'),('dulong','独龙语','Dulong (Trung)','Jingpho'),('zha','扎语','Zha (Zakhring)','Jingpho'),
 ('hani','哈尼语','Hani','Loloish'),('lahu','拉祜语','Lahu','Loloish'),('nusu','怒苏语','Nusu','Loloish'),('rouruo','柔若语','Rouruo (Zauzou)','Loloish'),('tanglang','堂郎语','Tanglang','Loloish'),
 ('bisu','毕苏语','Bisu','Loloish'),('jino','基诺语','Jino','Loloish'),('kazhuo','卡卓语','Kazhuo (Katso)','Loloish'),('sangkong','桑孔语','Sangkong','Loloish'),('moang','末昂语','Mo’ang','Loloish'),
 ('bai','白语','Bai','Bai'),
 ('jingpo','景颇语','Jingpho','Jingpho'),('anong','阿侬语','Anong','Jingpho'),
 ('zaiwa','载瓦语','Zaiwa','Burmish'),('achang','阿昌语','Achang','Burmish'),('bola','波拉语','Bola','Burmish'),('langsu','浪速语','Langsu (Maru)','Burmish'),('leqi','勒期语','Leqi (Lashi)','Burmish'),('xiandao','仙岛语','Xiandao','Burmish'),
 ('zhuang','壮语','Zhuang','Kam-Tai'),('buyi','布依语','Bouyei','Kam-Tai'),('dai','傣语','Dai','Kam-Tai'),('buyang','布央语','Buyang','Kam-Tai'),
 ('dong','侗语','Kam (Dong)','Kam-Tai'),('shui','水语','Sui','Kam-Tai'),('maonan','毛南语','Maonan','Kam-Tai'),('mulao','仫佬语','Mulam','Kam-Tai'),('lajia','拉珈语','Lakkia','Kam-Tai'),('chadong','茶洞语','Chadong','Kam-Tai'),
 ('lingao','临高语','Lingao (Be)','Kam-Tai'),('biao','标话','Biao','Kam-Tai'),('li','黎语','Hlai (Li)','Kam-Tai'),('cun','村语','Cun','Kam-Tai'),('yanghuang','佯僙语','Then (Yanghuang)','Kam-Tai'),('mo','莫语','Mak (Mo)','Kam-Tai'),
 ('gelao','仡佬语','Gelao','Kam-Tai'),('mulao9','木佬语','Mulao','Kam-Tai'),('laji','拉基语','Lachi','Kam-Tai'),('pubiao','普标语','Pubiao (Qabiao)','Kam-Tai'),
 ('baheng','巴哼语','Pa-Hng','Hmong-Mien'),('younuo','优诺语','Younuo','Hmong-Mien'),('jiongnai','炯奈语','Kiong Nai','Hmong-Mien'),('she','畲语','She','Hmong-Mien'),('wunai','唔奈语','Wunai','Hmong-Mien'),('bana','坝那语','Bana','Hmong-Mien'),
 ('jing','京语','Jing (Vietnamese)','Austroasiatic'),
 ('miao','苗语','Miao','Hmong-Mien'),('yao','瑶(勉)语','Mien (Yao)','Hmong-Mien'),('bunu','布努语','Bunu','Hmong-Mien'),
 ('wa','佤语','Wa','Austroasiatic'),('bulang','布朗语','Blang','Austroasiatic'),('deang','德昂语','De’ang (Palaung)','Austroasiatic'),('mang','莽语','Mang','Austroasiatic'),('buxing','布兴语','Buxing','Austroasiatic'),
 ('kemie','克蔑语','Kemie','Austroasiatic'),('bumang','布芒语','Bumang','Austroasiatic'),('hu','户语','Hu','Austroasiatic'),('kemu','克木语','Khmu','Austroasiatic'),('lai','俫语','Lai (Bolyu)','Austroasiatic'),('bugeng','布赓语','Bugan','Austroasiatic'),
 ('uygur','维吾尔语','Uyghur','Turkic'),('kirgiz','柯尔克孜语','Kyrgyz','Turkic'),('tuwa','图佤语','Tuvan','Turkic'),('uzbek','乌孜别克语','Uzbek','Turkic'),('tatar','塔塔尔语','Tatar','Turkic'),
 ('kazak','哈萨克语','Kazakh','Turkic'),('salar','撒拉语','Salar','Turkic'),('wyugur','西部裕固语','Western Yugur','Turkic'),
 ('mongol','蒙古语','Mongolian','Mongolic'),('tu','土族语','Monguor (Tu)','Mongolic'),('eyugur','东部裕固语','Eastern Yugur','Mongolic'),('dongxiang','东乡语','Dongxiang','Mongolic'),
 ('baoan','保安语','Bonan','Mongolic'),('kangjia','康家语','Kangjia','Mongolic'),
 ('dawoer','达斡尔语','Daur','Mongolic'),
 ('man','满语','Manchu','Tungusic'),('xibo','锡伯语','Xibe','Tungusic'),('ewenke','鄂温克语','Evenki','Tungusic'),('elunchun','鄂伦春语','Oroqen','Tungusic'),('hezhe','赫哲语','Hezhen (Nanai)','Tungusic'),
 ('chaoxian','朝鲜语','Korean','Korean'),('tajik','塔吉克语','Tajik','Indo-European'),('russian','俄罗斯语','Russian','Indo-European'),
 ('huihui','回辉话','Tsat (Huihui)','Austronesian'),('tujia','土家语','Tujia','Tujia'),
 ('wutun','五屯话','Wutun','Mixed'),('tangwang','唐汪话','Tangwang','Mixed'),('daohua','倒话','Daohua','Mixed')]
L={r[0]:dict(id=r[0],zh=r[1],en=r[2],fam=r[3],plates=[],patches=[],pts=[]) for r in REG}
ONLY={'yi':{'C1-22'},'uygur':{'C1-5'},'zhuang':{'C1-11'},'qiang':{'C1-23'},'jiarong':{'C1-23'},'ersu':{'C1-23'},
      'miao':{'C1-16','C2-8'},'wa':{'C1-26'},'bulang':{'C1-26'}}
DEFAULT_DIA={'miao':2}   # 苗语 south of 25°N in 云南 comes from the province plate, which has no dialects: taken as 川黔滇方言   # these languages are taken from their family plate alone
plates=[]
for f in sys.argv[2:]:
    d=json.load(open(f)); pl=d.get('plate') or d['sheet']; plates.append(pl)
    items=d['langs'].items() if isinstance(d['langs'],dict) else [(l['id'],l) for l in d['langs']]
    for k,v in items:
        if not v['patches'] and not v['pts']: continue
        if k in ONLY and pl not in ONLY[k]: continue
        l=L[k]; l['plates'].append(pl); l['patches']+=v['patches']; l['pts']+=v['pts']
        if 'dia' in v: l['dia']=v['dia']
        l.setdefault('pd',[]).extend(v['pd'] if 'pd' in v else [DEFAULT_DIA.get(k,0)]*len(v['patches']))

M=600.; S=geo.__dict__.get('R',6371000.)/M
allp=np.array([p for l in L.values() for r in l['patches'] for p in r]+[p for l in L.values() for p in l['pts']])
A=geo.albers(allp)*S; o=A.min(0)-150; W,H=(A.max(0)-o+150).astype(int)
def px(ll): return geo.albers(np.asarray(ll,float))*S-o
def ll(q): return geo.inv_albers((np.asarray(q,float)+o)/S)
K=lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
# 藏语: each area gets 卫藏 / 康 / 安多 from plate C1-25; an area that lies across two of them is cut along the plate's division
import fam
lab_at=fam.zang_tagger(); z=L['zang']; z['dia']=['卫藏方言','康方言','安多方言']; z['plates'].append('C1-25'); newp=[]; newd=[]
for r in z['patches']:
    q=px(r); x0,y0=np.floor(q.min(0)).astype(int); x1,y1=np.ceil(q.max(0)).astype(int)+1
    mm=np.zeros((y1-y0,x1-x0),np.uint8); cv2.fillPoly(mm,[(q-[x0,y0]).astype(np.int32)],1); ys,xs=np.nonzero(mm)
    if len(ys)==0: newp.append(r); newd.append(int(lab_at(np.array(r).mean(0)[None])[0])); continue
    lb=lab_at(ll(np.stack([xs+x0,ys+y0],1))); cnt=np.bincount(lb+1,minlength=4)[1:]
    if cnt.max()>=.9*cnt.sum() or len(ys)<400: newp.append(r); newd.append(int(cnt.argmax())); continue
    for i in range(3):
        if cnt[i]<25: continue
        sub=np.zeros_like(mm); sub[ys[lb==i],xs[lb==i]]=1; sub=cv2.morphologyEx(sub,cv2.MORPH_OPEN,K(3))
        cs,_=cv2.findContours(sub,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
        for c in cs:
            if cv2.contourArea(c)<12: continue
            c=cv2.approxPolyDP(c,.8,True)[:,0,:]
            if len(c)>=3: newp.append([[round(float(a_),3),round(float(b_),3)] for a_,b_ in ll(c+[x0,y0])]); newd.append(i)
z['patches']=newp; z['pd']=newd; print('藏语 areas by dialect',[newd.count(i) for i in (0,1,2)],'of',len(newp))
out=[]
for l in L.values():
    if not l['plates']: continue
    m=np.zeros((H,W),np.uint8)
    for r in l['patches']: cv2.fillPoly(m,[px(r).astype(np.int32)],1)
    km2=int(m.sum()*(M/1000)**2)
    for p in l['pts']: q=px([p])[0]; cv2.circle(m,(int(q[0]),int(q[1])),5,1,-1)
    R=45; e=cv2.erode(cv2.dilate(m,K(2*R+1)),K(2*28+1))
    cs,_=cv2.findContours(e,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    l['env']=[[[round(float(x),3),round(float(y),3)] for x,y in ll(cv2.approxPolyDP(c,2.0,True)[:,0,:])] for c in cs if cv2.contourArea(c)>30]
    l['_s']=cv2.dilate(cv2.resize(m,(W//5,H//5),interpolation=cv2.INTER_AREA),K(41))   # reach of about 60 km, for the colours
    l['km2']=km2; out.append(l); print(l['zh'],l['plates'],len(l['patches']),len(l['pts']),len(l['env']),km2)
# ---- colours. A family keeps to a band of hues; within it each language takes the hue and lightness that
# sets it furthest (in Lab) from the languages drawn within ~60 km of it and from the rest of its family.
import math
BAND={'Bodish':(346,14),'Qiangic':(268,314),'Loloish':(22,62),'Burmish':(64,86),'Jingpho':(90,114),'Bai':(172,172),'Kam-Tai':(122,174),'Hmong-Mien':(182,216),'Austroasiatic':(228,264),
      'Turkic':(214,268),'Mongolic':(120,156),'Tungusic':(186,208),'Korean':(322,322),'Indo-European':(98,58),'Austronesian':(56,56),'Tujia':(80,80)}
LEV=[(66,58),(52,60),(78,46),(60,38),(45,50),(72,66),(84,34)]
def lab(h,c,L): return np.array([L,c*math.cos(math.radians(h)),c*math.sin(math.radians(h))])
def hexof(v):
    L,a,b=v
    for s in np.linspace(1,0,21):     # pull the chroma in until the colour fits sRGB
        fy=(L+16)/116; fx=fy+a*s/500; fz=fy-b*s/200
        f=lambda t: t**3 if t>6/29 else 3*(6/29)**2*(t-4/29)
        X,Y,Z=0.95047*f(fx),f(fy),1.08883*f(fz)
        rgb=np.array([3.2406*X-1.5372*Y-0.4986*Z,-0.9689*X+1.8758*Y+0.0415*Z,0.0557*X-0.2040*Y+1.0570*Z])
        if rgb.min()>=-1e-3 and rgb.max()<=1+1e-3: break
    rgb=np.clip(rgb,0,1); rgb=np.where(rgb<=0.0031308,12.92*rgb,1.055*rgb**(1/2.4)-0.055)
    return '#'+''.join('%02x'%int(round(v*255)) for v in rgb)
def slots(fam,n):
    lo,hi=BAND[fam]; span=(hi-lo)%360
    return [(lo+span*(i+.5)/n)%360 if n>1 and span else lo for i in range(n)]
byfam={}
for l in out: byfam.setdefault(l['fam'],[]).append(l)
done={}; used=set()
for l in sorted(out,key=lambda l:-(l['km2']+30*len(l['pts']))):
    if l['fam']=='Mixed': continue
    fam=byfam[l['fam']]; hs=slots(l['fam'],len(fam)); nb=[o for o in done if (l['_s']&done[o][1]).any()]; kin=[o for o in done if done[o][2]==l['fam']]
    best=None
    for si,h in enumerate(hs):
        for li,(L_,c_) in enumerate(LEV):
            if (l['fam'],si,li) in used: continue
            v=lab(h,c_,L_); d=min([np.linalg.norm(v-done[o][0]) for o in nb]+[1.4*np.linalg.norm(v-done[o][0]) for o in kin]+[200.])-li*1.5
            if any(done[o][2]==l['fam'] and done[o][3]==si for o in done): d-=6     # a hue of one's own where possible
            if best is None or d>best[0]: best=(d,v,si,li)
    d,v,si,li=best; used.add((l['fam'],si,li)); done[l['id']]=(v,l['_s'],l['fam'],si); l['col']=hexof(v)
for l in out: l.pop('_s',None)
print('colours:',' '.join(l['zh']+l.get('col','') for l in out[:14]))
for l in out:
    if 'dia' not in l: l.pop('pd',None)
json.dump(dict(plates=plates,langs=out),open(sys.argv[1],'w'),ensure_ascii=False,separators=(',',':'))

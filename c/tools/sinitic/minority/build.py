import sys; sys.path.insert(0,'.')
import numpy as np, cv2, json
import seg
from seg import C, px2ll, K, M
H,W=seg.H,seg.W
def near(c,x,y,d=14): return abs(c['cen'][0]-x)<d and abs(c['cen'][1]-y)<d
L={}
def lang(id,zh,en,fam,note=''): L[id]=dict(id=id,zh=zh,en=en,fam=fam,note=note,P=[],pts=[]); return L[id]
lang('zang','藏语','Tibetan','Tibeto-Burman')
lang('baima','白马语','Baima','Tibeto-Burman')
lang('kazak','哈萨克语','Kazakh','Turkic')
lang('salar','撒拉语','Salar','Turkic')
lang('wyugur','西部裕固语','Western Yugur','Turkic')
lang('mongol','蒙古语','Mongolian','Mongolic')
lang('tu','土族语','Monguor (Tu)','Mongolic')
lang('eyugur','东部裕固语','Eastern Yugur','Mongolic')
lang('dongxiang','东乡语','Dongxiang','Mongolic')
lang('baoan','保安语','Bonan','Mongolic')
lang('kangjia','康家语','Kangjia','Mongolic')
lang('wutun','五屯话','Wutun','Mixed')
lang('tangwang','唐汪话','Tangwang','Mixed')
TW=(2837,1410); WT=(2606,1467)
for c in C['pink']:
    if near(c,*TW,d=16): L['tangwang']['pts'].append(c['cen']); continue
    L['zang']['P'].append(c)
for c in C['green']:
    lo,la=c['ll']
    if 101.6<lo<102.1 and 35.7<la<36.2 and c['area']<260: L['kangjia']['pts'].append(c['cen'])
    else: L['mongol']['P'].append(c)
for c in C['yellow']:
    if c['area']>=200: L['salar']['P'].append(c)
    else: L['salar']['pts'].append(c['cen'])
for c in C['orange']:
    lo,la=c['ll']
    (L['baoan']['P'] if lo>102.5 else L['baoan']['pts']).append(c if lo>102.5 else c['cen'])
for c in C['blue']:
    lo,la=c['ll']
    if near(c,*WT,d=18): L['wutun']['pts'].append(c['cen'])
    elif la<34.5: L['baima']['P'].append(c)
    elif c['area']<200 and la>37: L['eyugur']['pts'].append(c['cen'])
for c in C['cyan']:
    lo,la=c['ll']
    if 102.6<lo<104 and 35<la<36.2: L['dongxiang']['P'].append(c)
    elif lo<96: L['kazak']['P'].append(c)
for c in C['purple']:
    if 20<c['area']<200: L['wyugur']['pts'].append(c['cen'])
for c in C['tu']:
    lo,la=c['ll']
    if c['area']>=190 and 101<lo<103.6 and la<37.6: L['tu']['P'].append(c)
L['tu']['pts']+= [np.array([1924.,1016.])]+[c['cen'] for c in C['tu'] if abs(c['ll'][0]-98.41)<.05]
if not L['wutun']['pts']: L['wutun']['pts'].append(np.array(WT,float))
if not L['tangwang']['pts']: L['tangwang']['pts'].append(np.array(TW,float))
def rll(ring): return [[round(float(x),3),round(float(y),3)] for x,y in px2ll(ring)]
out=[]
for l in L.values():
    m=np.zeros((H,W),'uint8')
    for c in l['P']: cv2.fillPoly(m,[c['ring'].astype(np.int32)],1)
    for p in l['pts']: cv2.circle(m,(int(p[0]),int(p[1])),6,1,-1)
    if not m.any(): print('EMPTY',l['zh']); continue
    R=46
    e=cv2.dilate(m,K(2*R+1)); e=cv2.erode(e,K(2*int(R*.62)+1))
    cs,_=cv2.findContours(e,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    env=[rll(cv2.approxPolyDP(c,2.5,True)[:,0,:]) for c in cs if cv2.contourArea(c)>50]
    area_km2=int(m.sum()*0.584**2)
    out.append(dict(id=l['id'],zh=l['zh'],en=l['en'],fam=l['fam'],n=len(l['P']),km2=area_km2,
        patches=[rll(c['ring']) for c in l['P']], pts=[rll(np.array([p]))[0] for p in l['pts']], env=env))
    print(l['zh'],'patches',len(l['P']),'pts',len(l['pts']),'env',len(env))
json.dump(dict(sheet='C2-3',title='甘肃省 青海省少数民族语言',langs=out),open('c2-3.json','w'),ensure_ascii=False,separators=(',',':'))
import os; print(os.path.getsize('c2-3.json'))

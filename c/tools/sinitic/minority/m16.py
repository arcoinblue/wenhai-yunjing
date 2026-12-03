"""Plates C1-16 苗语 (three 方言, told by hue) and C1-26 南亚语系语言 (佤语 and 布朗语 areas)."""
import sys; sys.path.insert(0,'.')
import plate, pickle, numpy as np, cv2, json, gen, fam
from PIL import Image
EX={'C1-16':[(2058,1599,3184,2267),(111,1738,556,2267),(111,111,1502,459)],'C1-26':[(2237,112,3216,2294),(111,965,587,2294),(1104,112,2223,406)]}
if 'place' in sys.argv:
    for n,p in (('C1-16',37),('C1-26',47)): Image.open(f'/home/claude/atlas/hi-0{p}.jpg').rotate(-90,expand=True).save(n+'.png')
    for name,scale,cen in (('C1-16',3500000,(106.0,26.6)),('C1-26',1800000,(100.6,23.3))):
        P=plate.Plate(name+'.png',scale); P.place(exclude=EX[name],center=cen,win=400e3); P.overlay('ov_'+name+'.jpg',1000); pickle.dump((P.co,P.ico,P.c0,P.sc),open(name+'.fit','wb'))
        for n,ll in (('昆明',(102.71,25.04)),('贵阳',(106.63,26.65)),('临沧',(100.09,23.88)),('景洪',(100.80,22.01)),('长沙',(112.94,28.23))):
            q=P.ll2px([ll])[0]
            if 0<q[0]<P.W and 0<q[1]<P.H: print('  ',name,n,q.round())
def base(P,name,provs):
    pm=cv2.erode(P.prov_mask(provs),plate.K(17))*fam.frame_mask(P,EX[name])*(1-fam.border_band(P,23))
    a_=P.a; red=cv2.dilate(((a_[...,0]>200)&(a_[...,1]<95)&(a_[...,2]<95)).astype(np.uint8),plate.K(11)); return pm*(1-red)
P=gen.load('C1-16',3500000); pm=base(P,'C1-16',{'贵州省','湖南省','云南省','广西壮族自治区','四川省','重庆市','湖北省'})
names=['湘西方言','黔东方言','川黔滇方言']
A=fam.by_hue(P,{'x':(165,200,8,80),'q':(44,66,12,255),'c1':(290,352,8,255),'c2':(8,30,25,255),'c3':(255,290,10,255),'c4':(100,165,15,255),'c5':(200,235,80,255)},pm,close=13)
M={names[0]:A['x'],names[1]:A['q'],names[2]:cv2.morphologyEx(A['c1']|A['c2']|A['c3']|A['c4']|A['c5'],cv2.MORPH_CLOSE,plate.K(9))}; M={k:fam.despur(v,17 if k==names[2] else 11) for k,v in M.items()}
p,pd=fam.rings(P,M,names,mina=40,boxes={names[0]:[(108.3,111,27,29.9)],names[1]:[(106.8,110.6,24.6,27.8)]})
yn=P.prov_mask({'云南省'})   # south of 25°N in 云南 this plate draws almost nothing; the province plate is kept there
def south_yn(r):
    c=np.mean(r,0); q=P.ll2px([c])[0].astype(int); return c[1]<25 and 0<=q[1]<P.H and 0<=q[0]<P.W and yn[q[1],q[0]]
keep=[i for i,r in enumerate(p) if not south_yn(r)]; p=[p[i] for i in keep]; pd=[pd[i] for i in keep]
print('C1-16 miao',len(p),[pd.count(i) for i in range(3)],'south Yunnan',sum(1 for r in p if np.mean([q[1] for q in r])<25 and np.mean([q[0] for q in r])<106))
json.dump(dict(plate='C1-16',langs={'miao':dict(patches=p,pts=[],pd=pd,dia=names)}),open('C1-16.json','w'),ensure_ascii=False,separators=(',',':')); fam.check(P,'C1-16',p,pd,size=1500)
P=gen.load('C1-26',1800000); pm=base(P,'C1-26',{'云南省'})
M=fam.by_hue(P,{'wa':(295,352,8,255),'bulang':(28,54,10,255)},pm,close=13); M={k:fam.despur(v,9) for k,v in M.items()}
out={}
for k,box in (('wa',[(98.3,100.7,21.9,24.5)]),('bulang',[(98.9,101.4,21.2,24.8)])):
    p,_=fam.rings(P,M,[k],mina=40,boxes={k:box}); out[k]=dict(patches=p,pts=[]); print('C1-26',k,len(p))
json.dump(dict(plate='C1-26',langs=out),open('C1-26.json','w'),ensure_ascii=False,separators=(',',':'))
fam.check(P,'C1-26',out['wa']['patches']+out['bulang']['patches'],[0]*len(out['wa']['patches'])+[1]*len(out['bulang']['patches']),box=(100,400,2240,2300),size=1300)

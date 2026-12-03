import sys; sys.path.insert(0,'.')
import plate, pickle, numpy as np, cv2
cp=[((80.10,32.50),(195,252)),((81.18,30.29),(225,533)),((91.13,29.65),(1222,858)),((94.90,36.40),(1727,123)),((88.91,27.48),(935,1068)),((84.06,32.30),(575,396)),((91.68,32.26),(1331,549)),((95.33,29.33),(1637,975)),((79.73,33.38),(190,163))]
cp=[(ll,(x/0.75+100,y/0.75+650)) for ll,(x,y) in cp]
for name,scale,ex,kw in (('C2-11',3200000,[(1330,95,3215,375),(2830,1380,3215,2285)],dict(center=(95.5,30.3))),('C1-18',5500000,[(115,100,2215,670)],dict(cps=cp))):
    P=plate.Plate(name+'.png',scale); P.place(exclude=ex,**kw); P.overlay('ov_'+name+'.jpg',1500)
    pickle.dump((P.co,P.ico,P.c0,P.sc),open(name+'.fit','wb'))

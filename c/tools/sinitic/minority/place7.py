import sys; sys.path.insert(0,'.')
import plate, pickle, numpy as np, cv2
from PIL import Image
J=[('C2-1',4800000,[(1900,2440,2300,3270)],(124.5,46.5)),('C2-2',5700000,[(2850,0,3240,1200)],(85.5,41.3)),('C2-4',2100000,[(90,1400,680,2280),(2450,60,3300,560)],(108.9,23.8)),
   ('C2-5',1900000,[(2850,90,3240,930),(0,1250,3356,2362)],(113.4,23.3)),('C2-6',2500000,[(40,2570,420,3250),(1500,380,2330,1130)],(112.4,28.5)),('C2-9',1900000,[(2830,1340,3250,2340)],(106.9,26.9)),
   ('C1-3',6900000,[(120,380,1560,920)],(111.5,43.0))]
only=sys.argv[1:] 
for name,scale,ex,cen in J:
    if only and name not in only: continue
    P=plate.Plate(name+'.png',scale); P.place(exclude=ex,center=cen,win=500e3); P.overlay('ov_'+name+'.jpg',900)
    pickle.dump((P.co,P.ico,P.c0,P.sc),open(name+'.fit','wb'))
    print(name,'centre',P.px2ll(np.array([[P.W/2,P.H/2]]))[0].round(2),'TL',P.px2ll(np.array([[100.,100.]]))[0].round(1),'BR',P.px2ll(np.array([[P.W-100.,P.H-100.]]))[0].round(1))

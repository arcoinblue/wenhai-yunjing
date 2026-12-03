import sys,json,numpy as np
name=sys.argv[1]; lab=np.load(f'/home/claude/work/{name}_lab.npy'); kk=lab.shape[1]/1414
S=json.load(open(f'/home/claude/work/seeds_{name}.json'))
from scipy import ndimage
objs=ndimage.find_objects(lab)
for key,pts in sorted(S.items()):
    for x,y in pts:
        X,Y=int(x*kk),int(y*kk); r=0
        while True:
            w=lab[max(0,Y-r):Y+r+1,max(0,X-r):X+r+1]; v=w[w>0]
            if len(v) or r>40: break
            r+=2
        if not len(v): print(key,'MISS'); continue
        c=np.bincount(v).argmax(); sl=objs[c-1]
        print(f"{key:28s} r={r:2d} comp={c:5d} area={(lab[sl]==c).sum():8d} bbox_disp=({sl[1].start/kk:.0f},{sl[0].start/kk:.0f})-({sl[1].stop/kk:.0f},{sl[0].stop/kk:.0f})")

import sys, json, numpy as np; sys.path.insert(0,'.')
from PIL import Image, ImageDraw
import gen, sym
COL=[(220,0,0),(0,90,220),(0,150,0),(200,0,200),(230,120,0),(0,160,160),(120,60,0),(90,0,160),(0,0,0),(160,160,0)]
def view(name,box,z,out,P=None,fn=None,step=20):
    c=sym.J[name]; P=P or (c['load']() if 'load' in c else gen.load(name,c['scale']))
    im=Image.fromarray(P.a.astype('uint8')).crop(box).resize(((box[2]-box[0])*z,(box[3]-box[1])*z),Image.LANCZOS); d=ImageDraw.Draw(im)
    for x in range(box[0]-box[0]%step+step,box[2],step):
        d.line([((x-box[0])*z,0),((x-box[0])*z,im.height)],fill=(200,200,255) if x%100 else (110,110,255))
        if x%100==0: d.text(((x-box[0])*z+2,2),str(x),fill=(0,0,200))
    for y in range(box[1]-box[1]%step+step,box[3],step):
        d.line([(0,(y-box[1])*z),(im.width,(y-box[1])*z)],fill=(200,200,255) if y%100 else (110,110,255))
        if y%100==0: d.text((2,(y-box[1])*z+2),str(y),fill=(0,0,200))
    L=json.load(open(fn or c.get('fn',name+'.json')))['langs']; L={l['id']:l for l in L} if isinstance(L,list) else L
    ks=[k for k in L if L[k].get('pts')]
    for i,k in enumerate(ks):
        for p in L[k]['pts']:
            q=P.ll2px([p])[0]
            if box[0]<q[0]<box[2] and box[1]<q[1]<box[3]:
                x,y=(q[0]-box[0])*z,(q[1]-box[1])*z; d.ellipse([x-10*z/2,y-10*z/2,x+10*z/2,y+10*z/2],outline=COL[i%10],width=2); d.text((x+6*z/2,y-9*z/2),k[:3],fill=COL[i%10])
    im.save(out,quality=82); print(out,im.size,ks)
    return P
if __name__=='__main__':
    P=view('C2-11',(2230,1690,2560,1990),3,'v11c.jpg')
    view('C2-10',(1180,1120,1480,1420),3,'v10a.jpg'); 

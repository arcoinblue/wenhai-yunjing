"""Point symbols by colour: the fill colour of each symbol is read from the legend, blobs of that colour and of
symbol size are found on the map, and the shape (square, circle, diamond, triangle up/down) is read from the
row and column widths of the blob. Kinds that share a colour are told apart by shape."""
import sys; sys.path.insert(0,'.')
import numpy as np, cv2, json, plate, gen, fam, sym
def legcol(P,off,xy,r=2):
    x,y=off[0]+xy[0],off[1]+xy[1]; return np.median(P.a[y-r:y+r+1,x-r:x+r+1].reshape(-1,3),0)
def kind(m):
    h,w=m.shape
    if h<6 or w<6: return None
    rw=m.sum(1).astype(float); n=h; t,mid,b=rw[:n//3].mean(),rw[n//3:n-n//3].mean(),rw[n-n//3:].mean(); W=rw.max(); ext=m.sum()/(h*w)
    if b>1.5*t and b>=mid*.95: return 'up'
    if t>1.5*b and t>=mid*.95: return 'down'
    if ext>0.86: return 'square'
    if mid>1.25*max(t,b) and ext<0.66: return 'diamond'
    if 0.66<=ext<=0.86: return 'circle'
    return None
def find(P,rgb,tol,mask,amin,amax):
    d=np.abs(P.a.astype(int)-np.array(rgb,int)).max(2); m=((d<=tol)&(mask>0)).astype(np.uint8)
    n,lab,st,cen=cv2.connectedComponentsWithStats(m,4); out=[]
    for i in range(1,n):
        x,y,w,h,A=st[i]
        if amin<=A<=amax and 0.62<w/h<1.6:
            k=kind((lab[y:y+h,x:x+w]==i).astype(np.uint8))
            if k: out.append((x+w/2-.5,y+h/2-.5,k,int(A)))
    return out
def tmpl(k,h,w):
    yy,xx=np.mgrid[0:h,0:w]; u=(xx+.5)/w; v=(yy+.5)/h
    if k=='square': return np.ones((h,w),bool)
    if k=='circle': return (u-.5)**2+(v-.5)**2<=.25
    if k=='diamond': return abs(u-.5)+abs(v-.5)<=.5
    if k=='up': return abs(u-.5)<=v/2
    if k=='down': return abs(u-.5)<=(1-v)/2
def best(m):
    h,w=m.shape; m=m.astype(bool); r={}
    for k in ('square','circle','diamond','up','down'):
        t=tmpl(k,h,w); r[k]=(m&t).sum()/max(1,(m|t).sum())
    k=max(r,key=r.get); return k,r[k]
def find2(P,rgb,tol,mask,want,amin=18,amax=320,iou=.78):
    d=np.abs(P.a.astype(int)-np.array(rgb,int)).max(2); m=((d<=tol)&(mask>0)).astype(np.uint8)
    n,lab,st,cen=cv2.connectedComponentsWithStats(m,4); out=[]
    for i in range(1,n):
        x,y,w,h,A=st[i]
        if amin<=A<=amax and 0.7<w/h<1.43 and min(w,h)>=5:
            k,s=best(lab[y:y+h,x:x+w]==i)
            if k==want and s>=(iou if A>60 else iou-.1): out.append((x+w/2-.5,y+h/2-.5,int(A),round(float(s),2)))
    if len(out)>=4:
        med=np.median([o[2] for o in out]); out=[o for o in out if .55*med<=o[2]<=1.7*med]
    return out
SH={'C2-7':dict(pumi='circle',dulong='circle',anong='up',nusu='circle',rouruo='down',tanglang='diamond',naxi='square'),
    'C2-8':dict(bisu='up',rouruo='down',sangkong='square',achang='diamond',bola='down',langsu='diamond',leqi='up',xiandao='square',laji='diamond',pubiao='down',
                deang='square',mang='square',buxing='circle',hu='circle',kemie='diamond',kemu='square',bumang='circle',lai='up',bugeng='square')}
def run(n,tol=26,over={}):
    c=sym.J[n]; P=gen.load(n,c['scale']); mask=cv2.erode(P.prov_mask(c['provs']),plate.K(3))*fam.frame_mask(P,c['ex']); out={}
    for k,xy in c['syms'].items():
        col=over.get(k) or legcol(P,c['off'],xy,1); out[k]=find2(P,col,tol,mask,SH[n][k]); print(n,k,np.array(col).astype(int),len(out[k]),sorted(o[2] for o in out[k])[::max(1,len(out[k])//8)])
    return P,out
def show(P,out,box,z,fn):
    from PIL import Image,ImageDraw
    im=Image.fromarray(P.a.astype('uint8')).crop(box).resize(((box[2]-box[0])*z,(box[3]-box[1])*z),Image.LANCZOS); d=ImageDraw.Draw(im)
    for g in range(box[0]//50*50,box[2],50):
        X=(g-box[0])*z; d.line([(X,0),(X,im.size[1])],fill=(150,150,255) if g%100 else (60,60,255)); 
        if g%100==0: d.text((X+2,2),str(g),fill=(0,0,200))
    for g in range(box[1]//50*50,box[3],50):
        Y=(g-box[1])*z; d.line([(0,Y),(im.size[0],Y)],fill=(150,150,255) if g%100 else (60,60,255))
        if g%100==0: d.text((2,Y+2),str(g),fill=(0,0,200))
    for k,v in out.items():
        for o in v:
            if box[0]<=o[0]<box[2] and box[1]<=o[1]<box[3]:
                X,Y=(o[0]-box[0])*z,(o[1]-box[1])*z; d.ellipse([X-3,Y-3,X+3,Y+3],fill=(255,0,0)); d.text((X+7,Y-12),k[:4],fill=(200,0,0))
    im.convert('RGB').save(fn,quality=88)
SH['C2-2']=dict(uzbek='diamond',tatar='up',salar='circle',dawoer='up',dongxiang='down',russian='diamond')
SH['C2-9']=dict(gelao='diamond',mulao9='square',shui='square')
def merge(a,b,d=6):
    out={}
    for k in a:
        v=list(a[k])
        for o in b.get(k,[]):
            if all((o[0]-q[0])**2+(o[1]-q[1])**2>d*d for q in v): v.append(o)
        out[k]=v
    return out
def relaxed(n,over={},steps=[(26,.78),(40,.7),(55,.66)],amax=320):
    import io,contextlib
    global find2
    tot=None; f=find2
    for tol,iou in steps:
        find2=lambda P,rgb,t,mask,want,amin=18,amax_=amax,iou_=iou: f(P,rgb,t,mask,want,amin,amax_,iou_)
        with contextlib.redirect_stdout(io.StringIO()): P,o=run(n,tol,over)
        tot=o if tot is None else merge(tot,o)
    find2=f; print(n,{k:len(v) for k,v in tot.items()}); return P,tot
def rivals(out,kinds,d=8):
    """kinds that share a colour: one blob, one kind - the better shape match keeps it"""
    allq=sorted([(q[3],k,q) for k in kinds for q in out[k]],key=lambda t:-t[0]); keep=[]
    for s,k,q in allq:
        if all((q[0]-p[2][0])**2+(q[1]-p[2][1])**2>d*d for p in keep): keep.append((s,k,q))
    for k in kinds: out[k]=[q for s,kk,q in keep if kk==k]

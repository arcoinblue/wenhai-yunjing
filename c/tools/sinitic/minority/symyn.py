"""云南 point symbols (C2-7, C2-8): colour+shape finder (symcol), then each language kept only inside the district where the
plate shows it, look-alike kinds separated by size or by the better shape match, and a few missed ones added by eye."""
import sys; sys.path.insert(0,'.')
import symcol as C, pickle, numpy as np, sym, json
R={'C2-7':dict(pumi=(98.6,26.0,101.3,28.2),dulong=(98.1,26.9,98.95,28.4),anong=(98.6,26.2,99.1,27.3),nusu=(98.6,25.6,99.2,27.4),rouruo=(98.8,25.6,99.7,26.8),
               tanglang=(99.9,26.4,100.5,27.1),naxi=(98.6,25.8,101.4,28.6)),
   'C2-8':dict(bisu=(99.2,21.7,100.7,22.8),rouruo=(98.7,25.5,99.7,26.7),sangkong=(100.3,21.4,101.1,22.3),achang=(97.5,23.9,99.2,25.4),bola=(97.5,23.9,98.8,25.2),
               langsu=(97.5,23.7,99.0,25.4),leqi=(97.5,23.7,99.3,25.6),xiandao=(97.5,24.3,98.3,25.2),laji=(103.9,22.5,104.7,23.3),pubiao=(104.4,22.8,105.3,23.5),
               deang=(97.5,23.2,99.7,25.2),mang=(102.5,22.3,103.5,23.1),buxing=(101.1,21.2,101.95,22.1),hu=(100.7,22.1,101.3,22.6),kemie=(100.5,21.8,101.1,22.3),
               kemu=(100.5,21.1,101.9,22.3),bumang=(102.5,22.3,103.6,23.1),lai=(104.5,23.3,106.2,24.8),bugeng=(104.3,23.2,105.4,24.1))}
ADD={'C2-7':dict(naxi=[(791.5,901),(1138,882),(828,989.5)]),
     'C2-8':dict(bola=[(511.7,476),(585,714.3)],leqi=[(504,737.7)],deang=[(609.7,699.3),(596.3,702),(620,737.7),(657.3,761),(435,773.7)],achang=[(642,540)],xiandao=[(567,473)],laji=[(2548.5,1456.5)],bumang=[(2128,1488.5),(2110,1508.5)])}
def clean(n,o):
    P=C.gen.load(n,sym.J[n]['scale']); out={}
    if n=='C2-7':
        b=o['pumi']+o['dulong']; o['pumi']=[q for q in b if q[2]<70]; o['dulong']=[q for q in b if q[2]>=90]
    if n=='C2-8':
        o['sangkong']=[q for q in o['sangkong'] if q[2]>100]; o['xiandao']=[]; o['bumang']=[q for q in o['bumang'] if q[3]>.8 and q[2]>40]; o['laji']=[q for q in o['laji'] if q[2]>40]
    for k,v in o.items():
        keep=[]
        for q in sorted(v,key=lambda q:-q[3]):
            lo,la=P.px2ll(np.array([[q[0],q[1]]],float))[0]; w,s,e,nn=R[n][k]
            if w<=lo<=e and s<=la<=nn and all((q[0]-p[0])**2+(q[1]-p[1])**2>49 for p in keep): keep.append(q)
        out[k]=keep
    for k,v in ADD[n].items(): out[k]=out.get(k,[])+[(x,y,0,1) for x,y in v if all((x-p[0])**2+(y-p[1])**2>49 for p in out.get(k,[]))]
    def rival(a,b):                       # same colour, different shape: the better match keeps the spot
        for q in list(out[a]):
            for p in list(out[b]):
                if (q[0]-p[0])**2+(q[1]-p[1])**2<64:
                    (out[a] if q[3]<p[3] else out[b]).remove(q if q[3]<p[3] else p); break
    if n=='C2-8': rival('achang','deang'); rival('achang','kemie'); rival('bisu','kemie'); rival('kemu','hu'); rival('leqi','buxing')
    return P,out
if __name__=='__main__':
    for n in sys.argv[1:]:
        o=pickle.load(open({'C2-7':'o7.pk','C2-8':'o8.pk'}[n],'rb')); P,out=clean(n,o); print(n,{k:len(v) for k,v in out.items()})
        pickle.dump(out,open(n+'.sym.pk','wb'))
        sym.put(n+'.json',{k:[[round(float(a),3),round(float(b),3)] for a,b in P.px2ll(np.array([[q[0],q[1]] for q in v],float))] if v else [] for k,v in out.items()})

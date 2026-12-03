"""新疆 (C2-2) and 贵州 (C2-9) point symbols with the colour finder, plus hand corrections."""
import sys; sys.path.insert(0,'.')
import symcol as C, pickle, numpy as np, sym
def put(n,P,o):
    print(n,{k:len(v) for k,v in o.items()})
    sym.put(n+'.json',{k:[[round(float(a),3),round(float(b),3)] for a,b in P.px2ll(np.array([[q[0],q[1]] for q in v],float))] if v else [] for k,v in o.items()})
def near(q,p,d=12): return (q[0]-p[0])**2+(q[1]-p[1])**2<d*d
if 'C2-2' in sys.argv:
    B=(143,219,255)
    P,o=C.relaxed('C2-2',{'dongxiang':(228,250,253),'dawoer':(228,250,253),'uzbek':B,'tatar':B,'salar':B},[(22,.78),(32,.72),(45,.68)],amax=420)
    C.rivals(o,['uzbek','tatar','salar']); C.rivals(o,['dawoer','dongxiang'])
    for k in ('dongxiang','dawoer'): o[k]=[q for q in o[k] if q[1]<900]          # both only in the north; pale specks in the south are not symbols
    mv=[q for q in o['salar'] if near(q,(2216,962),14)]; o['salar']=[q for q in o['salar'] if q not in mv]; o['uzbek']+=mv   # a diamond read as a circle
    put('C2-2',P,o)
if 'C2-9' in sys.argv:
    P,o=C.relaxed('C2-9')
    o['shui']=[q for q in o['shui'] if near(q,(2087,2027),15)]; o['gelao'].append((1202,1964,0,1))
    put('C2-9',P,o)
if 'C2-4' in sys.argv:
    # 广西: the symbols are white or nearly white, so they were read off enlargements by eye (plate pixels)
    import gen
    P=gen.load('C2-4',2100000)
    H=dict(gelao=[(545.3,776),(492,840),(534.3,832),(582.7,850.3),(553.7,872.7),(586.3,883.7)],
           lai=[(487.7,768),(554.3,776),(502.3,839.3),(544.7,832),(592.7,850),(563.7,873),(596.7,883.3),(497,913.7),(243.7,827)],
           shui=[(1889,456),(1915,543),(1367,565)],
           maonan=[(1613.3,902.5),(1614.3,913.3),(1644.3,918),(1639.5,940.8),(1714.8,1035.5)],
           mulao=[(1773,866),(1781,870),(1858,867),(1868,871),(1879.5,867),(1876.5,879.5),(1760.5,915.8),(1840,912.5),(1891.8,922),(1873.8,930.8),(1864.8,937),
                  (1903.8,1010.8),(1914.3,1015),(1929.3,1008),(1905.8,1023),(1895.5,1027.5),(1939.3,1023)])
    put('C2-4',P,{k:[(x,y,0,1) for x,y in v] for k,v in H.items()})

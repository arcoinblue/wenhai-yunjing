import json, re, collections, hashlib
import pyewts, sys
sys.path.insert(0,'/home/claude/scripts')
from lhasa import lhasa
W=pyewts.pyewts()
D='/home/claude/data/'
recs=json.load(open(D+'records_mdx.json'))+json.load(open(D+'records_cdtd.json'))+json.load(open(D+'records_coblin.json'))+json.load(open(D+'records_jacques.json'))
APOS=re.compile(r"[’‘ʼʾ`´]")
def norm(s):
    s=APOS.sub("'",s or '').strip().strip('/|,;. ')
    s=re.sub(r'\s+',' ',s)
    s=re.sub(r" (pa|ba|po|bo)$",'',s)
    return s.lower()
def variants(f):
    """expand parenthetical optional letters: chong(s) -> chong, chongs"""
    f=f.strip()
    if f.startswith('*') or f.startswith('-') or not f: return []
    m=re.match(r'^(.*)\(([^)]*)\)(.*)$',f)
    if m: return variants(m.group(1)+m.group(3))+variants(m.group(1)+m.group(2)+m.group(3))
    k=norm(f)
    if re.search(r"[^aeiouAEIOU]'$|ss'?$|\d", k): return []
    return [k] if k and re.match(r"^[a-z'.+\-A-Z ]+$",k) and len(k)<=24 else []

NAMES=['pres','past','fut','imp']
lemmas=collections.OrderedDict()
def lemma(key):
    if key not in lemmas: lemmas[key]={'id':key,'recs':[],'xrefs':[]}
    return lemmas[key]

xrefs=[]; nostem=[]
for r in recs:
    if r.get('xref'):
        xrefs.append(r); continue
    if r['src']=='hopkins' and not r.get('stems'): continue
    st=r.get('stems') or {}
    if not st:
        nostem.append(r); continue
    pres=[k for f in st.get('pres',[]) for k in variants(f['f'])]
    hk=norm(r.get('hw',''))
    if pres:
        key = hk if hk in pres else pres[0]
    else:
        key = hk or next((k for n in NAMES for f in st.get(n,[]) for k in variants(f['f'])),None)
    if not key: nostem.append(r); continue
    lemma(key)['recs'].append(r)

# form index
idx=collections.defaultdict(lambda: collections.defaultdict(set))  # key -> lemma -> set(role|src)
SRCNAME={'verbinator':'Verbinator','hopkins':'Hopkins','btc':'BTC','dagyig':'Dag yig','negi':'Negi','bialek':'Bialek','cdtd':'CDTD','coblin':'Coblin','jacques':'Jacques','lim':'LIM'}
for L in lemmas.values():
    for r in L['recs']:
        for n in NAMES:
            for f in r['stems'].get(n,[]):
                for k in variants(f['f']):
                    idx[k][L['id']].add(n+'|'+r['src'])
# attach no-stem records (LIM, raw hopkins) by hw
orphans=0
for r in nostem:
    k=norm(r.get('hw',''))
    if not k: continue
    if k in lemmas: lemmas[k]['recs'].append(r)
    elif k in idx and idx[k]:
        tgt=sorted(idx[k], key=lambda t: -len(idx[k][t]))[0]
        lemmas[tgt]['recs'].append(r)
    else:
        if len(k.split())>3 or re.search(r'\d',k): continue
        lemma(k)['recs'].append(r); orphans+=1
    idx[k][ k if k in lemmas and r in lemmas[k]['recs'] else next(t for t in lemmas if r in lemmas[t]['recs']) ].add('hw|'+r['src'])
# cross references
xo=0
for r in xrefs:
    src=norm(r['hw']); tgt=norm(r['xref']['to'])
    if ' ' in tgt or not variants(r['xref']['to']): continue
    tl = lemmas.get(tgt)
    if tl is None and tgt in idx and idx[tgt]:
        tl = lemmas[sorted(idx[tgt], key=lambda t:-len(idx[tgt][t]))[0]]
    if tl is None: tl=lemma(tgt); xo+=1
    tl['xrefs'].append({'src':r['src'],'from':r['hw'],'type':r['xref']['type'],'to':r['xref']['to']})
    typ=r['xref']['type']
    roles=[v for k_,v in {'present':'pres','past':'past','future':'fut','imperative':'imp'}.items() if k_ in typ] or ['see']
    for k in variants(src) or ([src] if src else []):
        for role in roles: idx[k][tl['id']].add(role+'|'+r['src']+'|x')

# post-pass: lemmas without any present-stem record fold into a lemma that has the form as a stem
def has_pres(L): return any(r.get('stems',{}).get('pres') for r in L['recs'])
moves={}
for lid in list(lemmas):
    L=lemmas[lid]
    if has_pres(L): continue
    cands={t:len([x for x in v if not x.startswith('hw|')]) for t,v in idx.get(lid,{}).items() if t!=lid and t in lemmas and has_pres(lemmas[t])}
    cands={t:c for t,c in cands.items() if c>0}
    if not cands: continue
    tgt=max(cands,key=cands.get)
    lemmas[tgt]['recs']+=L['recs']; lemmas[tgt]['xrefs']+=L['xrefs']
    del lemmas[lid]; moves[lid]=tgt
for k,m in idx.items():
    for old,new in moves.items():
        if old in m:
            m.setdefault(new,set()).update(m.pop(old))
print('folded',len(moves))

# drop junk lemmas (phrases picked up from definitions)
junk=[k for k in lemmas if len(k.split())>3 or "'i " in k]
for k in junk: del lemmas[k]
for kk,m in list(idx.items()):
    for k in junk: m.pop(k,None)
print('junk',len(junk))

# collapse hopkins duplicates
for L in lemmas.values():
    new=[]; hop={}
    for r in L['recs']:
        if r['src']=='hopkins':
            sig=json.dumps(r['stems'],sort_keys=True)
            if sig in hop: hop[sig]['hws'].append(r['hw']); continue
            r=dict(r); r['hws']=[r['hw']]; hop[sig]=r
        new.append(r)
    L['recs']=new

ORDER=['verbinator','hopkins','btc','dagyig','negi','bialek','cdtd','coblin','jacques','lim']
def short_gloss(L):
    pref=['verbinator','cdtd','bialek','coblin','jacques','lim']
    for s in pref:
        for r in L['recs']:
            if r['src']==s and r.get('gloss'):
                g=re.sub(r'\{\{(.*?)\}\}',r'\1',r['gloss'])
                g=re.split(r'(?<=[a-z\)]) (?:[A-Z]{2,3}|\()',g)[0] if s=='verbinator' else g
                return g.strip()[:90]
    return ''
# collect wylie strings needing unicode
uni_needed=set()
TOK=re.compile(r'\{\{(.*?)\}\}')
def walk(o):
    if isinstance(o,str):
        for t in TOK.findall(o): uni_needed.add(t)
    elif isinstance(o,list):
        for x in o: walk(x)
    elif isinstance(o,dict):
        for x in o.values(): walk(x)
for L in lemmas.values():
    L['recs'].sort(key=lambda r: ORDER.index(r['src']))
    uni_needed.add(L['id'])
    for r in L['recs']:
        for n in NAMES:
            for f in r['stems'].get(n,[]): uni_needed.add(f['f'])
        for h in r.get('hws',[]): uni_needed.add(h)
        walk(r.get('lines')); walk(r.get('text')); walk(r.get('gloss'))
    for x in L['xrefs']: uni_needed.add(x['from']); uni_needed.add(x['to'])
uni={}
for w in uni_needed:
    if not w or w.startswith('*') or re.search(r'[^a-zA-Z\'.+\-~ ()]',w): continue
    try:
        u=W.toUnicode(w.replace('(','').replace(')',''))
        if u and not re.search(r'[a-zA-Z]',u): uni[w]=u
    except Exception: pass

# shards
NS=64
def shard(k): return int(hashlib.md5(k.encode()).hexdigest(),16)%NS
shards=collections.defaultdict(dict)
lem_list=[]
CONS=['k','kh','g','ng','c','ch','j','ny','t','th','d','n','p','ph','b','m','ts','tsh','dz','w','zh','z',"'",'y','r','l','sh','s','h','a']
CRE='|'.join(sorted([re.escape(c) for c in CONS],key=len,reverse=True))
SYL=re.compile(r"^(?P<pre>[gdbm']\.?)?(?P<sup>[rls](?=[kgcjtdnpbmzhyl']|ng|ny|ts|dz))?(?P<root>"+CRE+r")(?P<sub>[yrlw]*)(?P<v>[aeiouAEIOU]|-i)")
def root_of(w):
    syl=w.split(' ')[0].replace('+','')
    for allow_pre in (True,False):
        m=SYL.match(syl) if allow_pre else re.match(r"^(?P<sup>[rls](?=[kgcjtdnpbmzhyl']|ng|ny|ts|dz))?(?P<root>"+CRE+r")(?P<sub>[yrlw]*)(?P<v>[aeiouAEIOU])",syl)
        if not m: continue
        pre=m.groupdict().get('pre') or ''
        if pre=='g' and m.group('root')=='y': continue
        if pre and m.group('root')=='a': continue
        r=m.group('root')
        if r in ('a',) and not pre and not m.group('sup'): return CONS.index('a')
        return CONS.index(r)
    return 99
def sortkey(w):
    syl=w.split(' ')[0]
    return (root_of(w), syl.lstrip("gdbm'").lstrip('rls'), w)
for L in lemmas.values():
    srcs=sorted({r['src'] for r in L['recs']}|({x['src'] for x in L['xrefs']}), key=ORDER.index)
    L['srcs']=srcs
    shards[shard(L['id'])][L['id']]=L
    lem_list.append([L['id'], short_gloss(L), ','.join(srcs), shard(L['id']), root_of(L['id'])])
def shard_uni(obj):
    need=set()
    def w2(o):
        if isinstance(o,str):
            need.add(o)
            for t in TOK.findall(o): need.add(t)
        elif isinstance(o,list):
            for x in o: w2(x)
        elif isinstance(o,dict):
            for x in o.values(): w2(x)
    w2(obj)
    return {k:uni[k] for k in need if k in uni}
for s,obj in shards.items():
    obj={'L':obj,'uni':shard_uni(obj)}
    json.dump(obj,open(f'/home/claude/site/data/l/{s:02d}.json','w'),ensure_ascii=False,separators=(',',':'))
lem_list.sort(key=lambda x: sortkey(x[0]))
index={k:{lid:sorted(v) for lid,v in m.items()} for k,m in idx.items() if m}
bo={}
for k in index:
    u=uni.get(k) or (W.toUnicode(k) if re.match(r"^[a-z'.+\- ]+$",k) else None)
    if u and not re.search(r'[a-zA-Z]',u): bo[u.replace('་',' ').strip().replace(' ','་')]=k
ph={}
for k in index:
    if ' ' in k: continue
    r_=lhasa(k)
    if r_: ph[k]='/'.join(r_[0])+'|'+r_[1]+'|'+r_[2]+'|'+r_[3]
print('ph',len(ph),'of',sum(1 for k in index if ' ' not in k))
json.dump({'lemmas':lem_list,'index':index,'bo':bo,'ns':NS,'ph':ph},open('/home/claude/site/data/index.json','w'),ensure_ascii=False,separators=(',',':'))
print('lemmas',len(lemmas),'keys',len(index),'orphans',orphans,'xref-new',xo,'uni',len(uni))
print(collections.Counter(s for L in lemmas.values() for s in L['srcs']))

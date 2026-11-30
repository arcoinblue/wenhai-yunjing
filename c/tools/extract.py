import json, re, sys, html
import pyewts
W = pyewts.pyewts()
TIB = re.compile(r'[ༀ-࿿]+(?:[ༀ-࿿ ]*[ༀ-࿿])?')

def wy(s):
    s = s.strip().strip('།༎༏ ་')
    if not s: return ''
    w = W.toWylie(s)
    w = w.replace('_', ' ').strip()
    return re.sub(r'\s+', ' ', w)

def strip_tags(s):
    return html.unescape(re.sub(r'<[^>]+>', '', s))

def stemkey(f):
    """normalized key: wylie, no pa/ba/ma suffix, lowercase"""
    f = f.strip().rstrip('/').strip()
    f = re.sub(r"\s+(pa|ba|po|bo)$", '', f)
    return f

def is_form(w):
    # single syllable (allow + pa/ba)
    k = stemkey(w)
    return bool(k) and ' ' not in k and len(k) <= 10

d = json.load(open(sys.argv[1]))
for k in ('lim','dagyig','negi','bialek','btc'):
    d[k]=[(h,pb) for h,b in d[k] for pb in re.split(r'<hr\s*/?>', b) if pb.strip()]
out = []

# ---------- Verbinator ----------
STEMLAB = {'Present':'pres','Past':'past','Past (?)':'past','Future':'fut','Imperative':'imp'}
VB=[]
for hw,body in d['verbinator']:
    parts=re.split(r'<hr\s*/?>', body)
    for j,pb in enumerate(parts): VB.append((hw,pb,(j+1) if len(parts)>1 else None))
for i,(hw,body,hom) in enumerate(VB):
    rec = {'src':'verbinator','hw':wy(hw),'stems':{}, 'lines':[]}
    if hom: rec['hom']=hom
    text_plain = strip_tags(body)
    m = re.match(r'\s*see\s+(.*)', text_plain)
    lines = re.split(r'<br\s*/?>', body)
    for ln in lines:
        mm = re.match(r'\s*([A-Z][A-Za-z ]+?(?: \(\?\))?):\s*(.*)', ln, re.S)
        label, content = (mm.group(1), mm.group(2)) if mm else ('', ln)
        # convert content: tibetan links -> {{wylie}}
        def rep(a):
            t = strip_tags(a.group(0)); return '{{'+wy(t)+'}}' if t.strip() else ''
        conv = re.sub(r'<a [^>]*>.*?</a>|<span class="bo">.*?</span>', rep, content, flags=re.S)
        conv = strip_tags(conv)
        conv = TIB.sub(lambda t: '{{'+wy(t.group(0))+'}}', conv)
        conv = re.sub(r'\s+',' ',conv).strip()
        if label in STEMLAB:
            key = STEMLAB[label]
            parts = re.split(r'(\{\{.*?\}\})', conv)
            forms=[]; cur=None
            for p in parts:
                if p.startswith('{{'):
                    f=p[2:-2]
                    if is_form(f):
                        cur={'f':f,'s':''}; forms.append(cur); continue
                    p=f
                if cur is not None: cur['s'] += p
            for f in forms: f['s']=f['s'].strip(' .,')
            if label=='Past (?)':
                for f in forms: f['s']=('(?) '+f['s']).strip()
            rec['stems'].setdefault(key,[]).extend(forms)
        if label=='Intransitive': rec['tr']=rec.get('tr','')+'intr'
        if label=='Transitive': rec['tr']=rec.get('tr','')+'tr'
        if label=='Meaning': rec['gloss']=re.sub(r'\{\{(.*?)\}\}',r'\1',conv)
        rec['lines'].append([label, conv])
    # cross refs
    xm = re.search(r'gives? as (?:the |a )?present (?:of|to) \{\{(.*?)\}\}', ' '.join(c for _,c in rec['lines']))
    if xm: rec['xref']={'type':'present of','to':xm.group(1)}
    sm = re.match(r'see \{\{(.*?)\}\}', ' '.join(c for _,c in rec['lines']).strip())
    if sm: rec['xref']={'type':'see','to':sm.group(1)}
    out.append(rec)

# ---------- Hopkins Tenses (fut, pres, past, imp) ----------
for hw,body in d['hopkins']:
    t = strip_tags(body)
    parts = [p for p in re.split(r'།\s*', t)]
    parts = [p.strip() for p in parts if p.strip()!='' ]
    if len(parts) < 4:
        # keep raw
        out.append({'src':'hopkins','hw':wy(hw),'raw':wy(t),'stems':{}}); continue
    names=['fut','pres','past','imp']
    st={}
    for n,p in zip(names,parts[:4]):
        fs=[wy(x) for x in re.split(r'[,،]', p) if x.strip()]
        st[n]=[{'f':f} for f in fs if f]
    out.append({'src':'hopkins','hw':wy(hw),'stems':st,'raw':' | '.join(wy(p) for p in parts)})

# ---------- Bialek ----------
for hw,body in d['bialek']:
    t = strip_tags(body)
    if not re.search(r'v[1-4]\s*[ༀ-࿿]', t): continue
    st={}
    for n,f in re.findall(r'v([1-4])\s*([ༀ-࿿]+)', t):
        st.setdefault({'1':'pres','2':'past','3':'fut','4':'imp'}[n],[]).append({'f':wy(f)})
    tr = re.search(r'\((TR|INTR)[^)]*\)', t)
    gloss = re.sub(r'v[1-4]\s*[ༀ-࿿]+','',t)
    gloss = TIB.sub(lambda m:'{{'+wy(m.group(0))+'}}', gloss).strip()
    out.append({'src':'bialek','hw':wy(hw),'stems':st,'tr':('tr' if tr and tr.group(1)=='TR' else 'intr' if tr else ''),
                'gloss':re.sub(r'\{\{(.*?)\}\}',r'\1',gloss),'text':gloss})

# ---------- BTC (bod rgya tshig mdzod chen mo) ----------
def bo_forms(seg):
    seg = re.sub(r'^[\s༠-༩\d\.\)།]+','',seg)
    items=[x.strip(' ་') for x in re.split(r'།', seg) if x.strip(' ་')]
    ok=[]
    for x in items:
        x=re.sub(r'^[༠-༩]+\s*','',x)
        w=wy(x)
        if not is_form(w): return None
        ok.append(w)
    return ok if 1<=len(ok)<=4 else None

for hw,body in d['btc']:
    t = strip_tags(body)
    hww = wy(hw)
    senses=[]
    for m in re.finditer(r'༼(ཐ་དད་པ|ཐ་མི་དད་པ)༽([^༎]*?)(?:༎|། །|།།)', t):
        tr = 'tr' if m.group(1)=='ཐ་དད་པ' else 'intr'
        fs = bo_forms(m.group(2))
        senses.append((tr, fs))
    xr = re.findall(r'([ༀ-࿿]+?)འི་(འདས་པ|མ་འོངས་པ|ད་ལྟ་བ|སྐུལ་ཚིག|བྱ་ཚིག)', t[:80])
    if not senses and not (xr and is_form(hww)): continue
    if not senses and not is_form(hww): continue
    st={}; trs=[]
    for tr,fs in senses:
        trs.append(tr)
        if not fs: continue
        labs = ['past','fut','imp'] if tr=='tr' else ['past','fut','imp']
        for n,f in zip(labs,fs): 
            if all(x['f']!=f for x in st.get(n,[])): st.setdefault(n,[]).append({'f':f})
    if senses or xr:
        if st or senses: st.setdefault('pres',[]).insert(0,{'f':hww})
        rec={'src':'btc','hw':hww,'stems':st if senses else {},'tr':'/'.join(dict.fromkeys(trs)),'text_bo':t}
        if xr and not senses:
            lab={'འདས་པ':'past of','མ་འོངས་པ':'future of','ད་ལྟ་བ':'present of','སྐུལ་ཚིག':'imperative of'}.get(xr[0][1])
            if lab: rec['xref']={'type':lab,'to':wy(xr[0][0])}
            else: continue
        out.append(rec)

# ---------- Dag yig gsar bsgrigs ----------
TL = {'ད་ལྟ་བ':'pres','མ་འོངས་པ':'fut','འདས་པ':'past','སྐུལ་ཚིག':'imp'}
def labs(s): return [v for k,v in TL.items() if k in s]
for hw,body in d['dagyig']:
    t = strip_tags(body)
    if 'ལས་ཚིག' not in t: 
        xm = re.match(r'\s*(?:\d+\.\s*)?([ༀ-࿿]+?)འི་(ད་ལྟ་བ|མ་འོངས་པ|འདས་པ|སྐུལ་ཚིག)', t)
        if xm and is_form(wy(hw)):
            out.append({'src':'dagyig','hw':wy(hw),'stems':{},'xref':{'type':{'ད་ལྟ་བ':'present of','མ་འོངས་པ':'future of','འདས་པ':'past of','སྐུལ་ཚིག':'imperative of'}[xm.group(2)],'to':wy(xm.group(1))},'text_bo':t})
        continue
    hww=wy(hw)
    if not is_form(hww): continue
    st={}; trs=[]
    for m in re.finditer(r'༼(བྱེད་འབྲེལ|བྱེད་མེད)་ལས་ཚིག([^༽]*)༽', t):
        trs.append('tr' if m.group(1)=='བྱེད་འབྲེལ' else 'intr')
        for n in labs(m.group(2)) or ['pres']:
            if all(x['f']!=hww for x in st.get(n,[])): st.setdefault(n,[]).append({'f':hww})
    for m in re.finditer(r'༼([ༀ-࿿]+)༽\s*ནི་((?:(?:ད་ལྟ་བ|མ་འོངས་པ|འདས་པ|སྐུལ་ཚིག)(?:་དང་|་|\s)*)+)', t):
        f=wy(m.group(1))
        if not is_form(f): continue
        for n in labs(m.group(2)):
            if all(x['f']!=f for x in st.get(n,[])): st.setdefault(n,[]).append({'f':f})
    if not trs: continue
    out.append({'src':'dagyig','hw':hww,'stems':st,'tr':'/'.join(dict.fromkeys(trs)),'text_bo':t})

# ---------- Negi ----------
NLAB = {'varta':'pres','bhavi':'fut','bhūta':'past','vidhau':'imp'}
TOKRE = re.compile(r'(varta|bhavi|bhūta|vidhau)\.?|([\u0F00-\u0FFF]+)|(;)')
for hw,body in d['negi']:
    t = strip_tags(body)
    m = re.search(r'kri\.\s*\(([^)]*(?:varta|bhavi|bhūta|vidhau)[^)]*)\)', t)
    if not m: continue
    hww=wy(hw)
    if not is_form(hww): continue
    par=m.group(1)
    xm = re.search(r'([\u0F00-\u0FFF]+)\s*ityasy[aā]\s*((?:(?:varta|bhavi|bhūta|vidhau)\.?[,; ]*)+)', par)
    if xm:
        lab=[NLAB[x] for x in re.findall(r'(varta|bhavi|bhūta|vidhau)', xm.group(2))]
        names={'pres':'present of','past':'past of','fut':'future of','imp':'imperative of'}
        out.append({'src':'negi','hw':hww,'stems':{},'xref':{'type':' & '.join(names[l].replace(' of','') for l in lab)+' of','to':wy(xm.group(1))},
                    'text':TIB.sub(lambda mm:'{{'+wy(mm.group(0))+'}}', t)})
        continue
    tr = 'tr' if 'saka' in par else ('intr' if re.search(r'\baka\.', par) else '')
    toks=[]
    for mm in TOKRE.finditer(par):
        if mm.group(1): toks.append(('L',NLAB[mm.group(1)]))
        elif mm.group(2):
            f=wy(mm.group(2))
            if f: toks.append(('T',f))
        else: toks.append((';',None))
    content=[x for x in toks if x[0]!=';']
    form_first = bool(content) and content[-1][0]=='L' and any(x[0]=='T' for x in content)
    st={}
    def add(n,f):
        if is_form(f) and all(x['f']!=f for x in st.get(n,[])): st.setdefault(n,[]).append({'f':f})
    if form_first:
        last=None
        for k,v in toks:
            if k=='T': last=v
            elif k==';': last=None
            else: add(v, last or hww)
    else:
        for i,(k,v) in enumerate(toks):
            if k=='L':
                nxt = toks[i+1] if i+1<len(toks) else (None,None)
                add(v, nxt[1] if nxt[0]=='T' else hww)
    text = TIB.sub(lambda mm:'{{'+wy(mm.group(0))+'}}', t)
    out.append({'src':'negi','hw':hww,'stems':st,'tr':tr,'text':text})

# ---------- LIM ----------
for hw,body in d['lim']:
    lines = re.split(r'<br\s*/?>', body)
    conv=[]
    for ln in lines:
        def rep(a):
            tt=strip_tags(a.group(0)); return '{{'+wy(tt)+'}}' if tt.strip() else ''
        c=re.sub(r'<a [^>]*>.*?</a>|<span class="bo">.*?</span>', rep, ln, flags=re.S)
        c=strip_tags(c); c=TIB.sub(lambda mm:'{{'+wy(mm.group(0))+'}}', c)
        conv.append(c.strip())
    sense = next((l[len('Senses:'):].strip() for l in conv if l.startswith('Senses:')),'')
    out.append({'src':'lim','hw':wy(hw),'stems':{},'gloss':sense,'lines':conv})

json.dump(out, open(sys.argv[2],'w'), ensure_ascii=False)
from collections import Counter
print(Counter(r['src'] for r in out))
print(Counter(r['src'] for r in out if r.get('xref')))
print(Counter(r['src'] for r in out if r.get('stems')))

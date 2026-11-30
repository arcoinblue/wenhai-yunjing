import json, re, sys, collections
d=json.load(open(sys.argv[1]))
dial=json.load(open(sys.argv[2]))
codes={x['code'] for x in dial}
LABELS=['BTC','Jk','Jä','Gs','WAT','WIT','CT','ST','HT','KT','AT']
GROUPS=['WAT','WIT','CT','ST','HT','KT','AT']
lines=[]
for pg in d:
    for c in pg['cols']:
        for l in c.split('\n'):
            l=l.rstrip()
            if not l or l.startswith('https://doi.org'): continue
            lines.append((pg['page'],l))
# entries by sequential number
entries=[]; expect=1; cur=None
for p,l in lines:
    m=re.match(r'^(\d{1,4}) (\S.*)$',l)
    if m and int(m.group(1))==expect:
        cur={'n':expect,'page':p,'head':m.group(2),'body':[]}; entries.append(cur); expect+=1; continue
    if cur: cur['body'].append(l)
print('entries',len(entries), file=sys.stderr)

def tr2wylie(s):
    s=s.replace('ʾ',"'").replace('ṅ','ng').replace('ñ','ny').replace('ś','sh').replace('ź','zh').replace('’',"'")
    return s

def join(ls):
    s=''
    for l in ls:
        if s.endswith('-') and l[:1].islower(): s=s[:-1]+l
        elif s: s+=' '+l
        else: s=l
    return s

def strip_quotes(s):
    # remove ‘...’ spans (non-nested)
    return re.sub(r'‘[^’]*’','',s)
def strip_parens(s):
    prev=None
    while prev!=s:
        prev=s; s=re.sub(r'\([^()]*\)','',s)
    return s

out=[]
for e in entries:
    body=e['body']
    # head may continue onto next line(s) if it ends with comma
    head=e['head']
    while body and head.rstrip().endswith(',') :
        head+=' '+body.pop(0)
    fields=collections.OrderedDict(); pre=[]
    curlab=None
    for l in body:
        tok=l.split(' ')[0]
        if tok in LABELS:
            curlab=tok; fields.setdefault(tok,[]).append([l[len(tok):].strip()])
        elif curlab: fields[curlab][-1].append(l)
        else: pre.append(l)
    rec={'src':'cdtd','n':e['n'],'page':e['page']}
    # stems from head
    h=tr2wylie(head)
    imp=None
    m=re.search(r',?\s*imp\.\s*(.+)$',h)
    if m: imp=m.group(1).strip(); h=h[:m.start()]
    parts=[p.strip() for p in h.split(',') if p.strip()]
    rec['head']=tr2wylie(head)
    btc=' '.join(join(x) for x in fields.get('BTC',[]))
    tr='tr' if '(tha dad pa)' in btc else ('intr' if '(tha mi dad pa)' in btc else '')
    rec['tr']=tr
    names=['pres','past','fut','imp']
    st={}
    for n,p in zip(names,parts):
        st[n]=[{'f':f.strip()} for f in p.split('~') if f.strip()]
    if len(parts)==1 and tr:
        one=st['pres']
        for n in (['past','fut','imp'] if tr=='tr' else ['past','fut']):
            st[n]=[dict(x) for x in one]
        rec['expanded']=True
    if imp: st['imp']=[{'f':f.strip()} for f in imp.split('~') if f.strip()]
    rec['stems']=st
    rec['hw']=parts[0].split('~')[0].strip() if parts else h
    # gloss: BTC english after (page)
    g=''
    m=re.search(r'’\s*\(\d+[ab]?\)\s*([^‘]+)', btc)
    if m: g=m.group(1).strip().rstrip('.')
    if not g:
        pj=join(pre)
        m=re.match(r'‘([^’]*)’',pj)
        if m: g=m.group(1)
    rec['gloss']=g
    pj=tr2wylie(join(pre))
    cf=re.findall(r'cf\.\s*([^.‘]*)', pj)
    rec['cf']=[c.strip().rstrip(';') for c in cf if c.strip()]
    # dialects
    dl=[]
    for g_ in GROUPS:
        for chunk in fields.get(g_,[]):
            s=join(chunk)
            s=strip_parens(strip_quotes(s))
            s=re.sub(r'\s+',' ',s).strip().rstrip('.')
            for item in s.split(';'):
                item=item.strip().rstrip('.').strip()
                if not item: continue
                # leading dialect codes
                m=re.match(r'^((?:[A-Z][A-Za-z]*(?:,\s*|\s+))+)',item+' ')
                cs=[]; rest=item
                toks=re.split(r'(,\s*|\s+)',item)
                i=0
                while i<len(toks):
                    t=toks[i].strip(',').strip()
                    if t in codes: cs.append(t); i+=2; continue
                    break
                rest=''.join(toks[i:]).strip()
                if not cs:
                    if dl: dl[-1]['f']+=' ; '+rest
                    continue
                dl.append({'g':g_,'d':cs,'f':rest})
    rec['dial']=dl
    out.append(rec)
json.dump(out,open(sys.argv[3],'w'),ensure_ascii=False)

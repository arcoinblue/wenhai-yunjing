import json,re,sys
a=json.load(open(sys.argv[1]))
pages=a['coblin']
def clean_form(f):
    f=f.strip().strip(',;').strip()
    if not f: return ''
    f=f.replace('’',"'").replace('‘',"'")
    f=re.sub(r"[,'’ ]+[SGDTC](?:[,. ]+[SGDTCd])*\.?$", '', f)
    f=re.sub(r"(?<=[a-z'])[SGDTC]+$", '', f)
    f=re.sub(r"ss$", 's', f)
    f=re.sub(r"^I(?=[a-z])", 'l', f)
    f=re.sub(r"(?<=[a-z])I(?=[a-z])", 'l', f)
    f=f.replace('/', '').replace('g-y','g.y').strip()
    if not re.match(r"^[*']?[a-z'.\-()]+[a-z')]$|^[a-z]$", f): return ''
    return f
def roman(s):
    s=s.replace('1','I').replace('l','I')
    return s
out=[]; para=None; reg=None
for p in pages[18:27]:
    printed=43+p['i']
    lines=p['text'].split('\n')
    cols=None
    for l in lines:
        if 'This content downloaded' in l or 'JSTOR' in l: break
        if re.match(r'^Pres\.\s+Per\.',l):
            cols=[l.index(x) for x in ['Pres.','Per.','Fut.','Imp.','Ste','Meaning']]
            try: cols.append(l.index('Exc') if 'Exc' in l else l.index('Erc'))
            except ValueError: cols.append(len(l)+40)
            continue
        if cols is None: continue
        s=l.strip()
        m=re.match(r'^Paradigms?\s+([IVXl1/ ]+)\s*$',s)
        if m: para=roman(m.group(1).replace(' ','')); reg=None; continue
        if re.match(r'^Irregular verbs',s): para='irregular'; continue
        if s in ('Regular','Irregular'): reg=s.lower(); continue
        if re.match(r'^\d\)\s+[A-Z]',s) or s.startswith('University'): break
        if '---' in s or '- -' in s or not s or re.match(r'^\d\)',s) or s.startswith('Features'): continue
        if re.match(r'^\s{0,30}\d\)',l): break  # footnote
        # slice columns, with tolerance: split by 2+ spaces and assign tokens to nearest column start
        toks=[(mm.start(), mm.group(0)) for mm in re.finditer(r'\S+(?: \S+)*', l)]
        cells=['']*7
        for pos,t in toks:
            # meaning may contain spaces; assign by start pos
            idx=max(i for i,c in enumerate(cols) if pos>=c-6) if pos>=cols[0]-6 else 0
            cells[idx]=(cells[idx]+' '+t).strip()
        if cells[0] and not cells[0].startswith('"'):
            rec={'src':'coblin','page':printed,'para':para,'reg':reg,'stems':{},'stem':'','gloss':'','note':'','raw':[s]}
            out.append(rec)
        elif out: rec=out[-1]; rec['raw'].append(s)
        else: continue
        for n,c in zip(['pres','past','fut','imp'],cells[:4]):
            for f in re.split(r'[ /|]+', c):
                cf=clean_form(f)
                if cf and cf not in [x['f'] for x in rec['stems'].get(n,[])]: rec['stems'].setdefault(n,[]).append({'f':cf})
        if cells[4]: rec['stem']=(rec['stem']+' '+cells[4]).strip()
        if cells[5]: rec['gloss']=(rec['gloss']+' '+cells[5]).strip()
        if cells[6]: rec['note']=(rec['note']+' '+cells[6]).strip()
for r in out:
    r['gloss']=r['gloss'].strip('"\'“” ').replace('" ','').strip('"')
    pres=r['stems'].get('pres',[])
    r['hw']=pres[0]['f'] if pres else ''
out=[r for r in out if r['hw']]
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False)
print(len(out))
import collections; print(collections.Counter(r['para'] for r in out))
for r in out[:12]+out[-6:]: print(r['page'],r['para'],r['reg'],{k:[f['f'] for f in v] for k,v in r['stems'].items()},r['stem'],'|',r['gloss'],'|',r['note'])

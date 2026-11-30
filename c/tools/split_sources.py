import re, json, sys
txt=open(sys.argv[1],encoding='utf-8').read()
want={"Verbinator Verb Dictionary":"verbinator","Hopkins Tenses 2015":"hopkins","LIM Verb Valency":"lim",
"bod rgya tshig mdzod chen mo":"btc","Dag yig gsar bsgrigs":"dagyig","Negi":"negi","Bialek":"bialek","Rangjung Yeshe":"ry"}
out={v:[] for v in want.values()}
pat=re.compile(r'<div class="d"><div class="dn">(.*?)</div><div class="df">(.*?)</div></div>',re.S)
for r in txt.split('\n</>\n'):
    hw,_,b=r.partition('\n')
    hw=hw.strip()
    for m in pat.finditer(b):
        k=want.get(m.group(1).replace('&#x27;',"'"))
        if k: out[k].append([hw,m.group(2)])
for k,v in out.items(): print(k,len(v))
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False)

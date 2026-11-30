import pdfplumber, collections, json, sys
pdf=pdfplumber.open(sys.argv[1])
out=[]
for i in range(140, 140+(540-133)+1):
    p=pdf.pages[i]
    printed = 133 + (i-140)
    ws=p.extract_words()
    if not ws: continue
    cand=[round(w['x0']) for w in ws if w['x0']>p.width*0.4]
    if not cand:
        out.append({"page":printed,"cols":[p.extract_text(x_tolerance=1.5) or "",""]}); continue
    rc=collections.Counter(cand).most_common(1)[0][0]
    top = min(w['top'] for w in ws)+12  # skip running head
    cols=[]
    for box in [(0,top,rc-3,p.height),(rc-3,top,p.width,p.height)]:
        c=p.crop(box)
        t=c.extract_text(x_tolerance=1.5, y_tolerance=3) or ''
        cols.append(t)
    out.append({'page':printed,'cols':cols})
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False)
print(len(out))

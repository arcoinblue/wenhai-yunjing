# Usage: python3 oc_bs_examples.py bs.txt bs_examples.json
# bs.txt = `pdftotext -layout` of Baxter & Sagart 2014, Old Chinese: A New Reconstruction (not in the repo).
# Collects the examples (character, OC > MC > Mandarin) from the tables "Middle Chinese reflexes of ..." in ch. 5.
import re, json, sys
L = open(sys.argv[1]).read().split('\n')
HAN = r'[㐀-䶿一-鿿\U00020000-\U0002ffff豈-﫿]'
# table spans
spans = []
for i, l in enumerate(L):
    m = re.search(r'TABLE (5\.\d+)\s+(?:Middle Chinese reflexes of|OC sources)', l)
    if m and m.group(1) != '5.95':
        spans.append((m.group(1), i))
ex_re = re.compile(r'(' + HAN + r'(?:[ ,~]*' + HAN + r')*)\s+(\*[^‘]+?)\s+‘([^’]*)’')
out = []
for tid, start in spans:
    j = start + 1
    while j < len(L) and j < start + 70:
        l = L[j]
        if re.search(r'Notes on Table|^\s*TABLE 5\.\d+(?!\s+\(Continued)', l) and j > start + 1: break
        if re.search(r'\(\d{3,4}\)', l) or re.match(r'\S', l) and len(re.findall(r'[a-z]+', l)) > 8 and not ex_re.search(l):
            j += 1; continue
        for m in ex_re.finditer(l):
            ch, body, gl = m.groups()
            parts = [p.strip() for p in re.split(r'\s*>\s*', body.replace('\u200c',''))]
            if len(parts) < 3: continue
            py = parts[-1]; parts = parts[:-1]; oc = parts[0]
            mc = [p for p in parts if not p.startswith('*') and not p.startswith('(')]
            out.append(dict(t=tid, ch=ch.replace(' ', ''), oc=parts[0], chain=parts, mc=mc[-1] if mc else '', py=py, gl=gl, line=j+1))
        j += 1
# dedupe (continued tables)
seen = set(); ded = []
for e in out:
    k = (e['ch'], e['oc'], e['mc'])
    if k in seen: continue
    seen.add(k); ded.append(e)
json.dump(ded, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
print(len(ded))
for e in ded[:8]: print(e)

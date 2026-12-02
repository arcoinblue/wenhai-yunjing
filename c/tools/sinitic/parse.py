"""Parse OCR'd county lists from the atlas text into {片, 小片, province, token} rows,
then match tokens to the national gazetteer. Prints a review report."""
import os as _os
HERE = _os.path.dirname(_os.path.abspath(__file__))
WORK = _os.path.join(HERE, 'work')   # untracked: downloaded boundaries and intermediate files
import json, re, sys, os
from collections import defaultdict

OCR = _os.path.join(WORK, 'ocr')
NAT = json.load(open(_os.path.join(WORK, 'national.json')))['features']

PROV_ALIASES = {'北京': '北京市', '天津': '天津市', '上海': '上海市', '重庆': '重庆市', '内蒙古': '内蒙古自治区', '宁夏': '宁夏回族自治区',
                '新疆': '新疆维吾尔自治区', '广西': '广西壮族自治区', '西藏': '西藏自治区'}
PROVS = sorted({f['properties']['pv'] for f in NAT}, key=len, reverse=True)

by_prov = defaultdict(list)
for f in NAT:
    p = f['properties']; by_prov[p['pv']].append(p)

SUF = re.compile(r'(满族|蒙古族|回族|朝鲜族|土家族|苗族|侗族|彝族|藏族|羌族|布依族|瑶族|壮族|黎族|仡佬族|白族|哈尼族|傣族|纳西族|傈僳族|拉祜族|佤族|景颇族|水族|毛南族|仫佬族|东乡族|保安族|撒拉族|土族|裕固族|哈萨克族|锡伯族|达斡尔族|鄂温克族|鄂伦春族|畲族|各族|独龙族|怒族|普米族)*(自治县|自治旗|县|市|区|旗|特区|林区)$')
def stem(n):
    s = SUF.sub('', n)
    return s if len(s) >= 1 else n

def lev(a, b):
    if a == b: return 0
    d = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, cb in enumerate(b, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (ca != cb))
    return d[-1]

ALIAS = json.load(open(_os.path.join(HERE, 'alias.json'))) if os.path.exists(_os.path.join(HERE, 'alias.json')) else {}

def match(prov, tok):
    """returns (kind, [unit props], note)"""
    units = by_prov.get(prov, [])
    key = f'{prov}|{tok}'
    if key in ALIAS:
        tgt = ALIAS[key]
        if tgt is None: return ('skip', [], 'alias:none')
        if tgt.startswith('@'):  # prefecture districts
            pf = tgt[1:]; return ('city', [u for u in units if u['pf'] == pf and u['n'].endswith('区')], 'alias')
        out = []
        for t in tgt.split('+'):
            if '/' in t:
                pf, nm = t.split('/'); out += [u for u in units if u['pf'] == pf and u['n'] == nm]
            else: out += [u for u in units if u['n'] == t]
        return ('county', out, 'alias')
    ex = [u for u in units if u['n'] == tok]
    if ex: return ('county', ex, '')
    # prefecture-level city → its districts
    pfs = {u['pf'] for u in units}
    if tok in pfs or (tok.endswith('市') and tok[:-1] + '市' in pfs):
        return ('city', [u for u in units if u['pf'] == tok and u['n'].endswith('区')], '')
    st = stem(tok)
    sm = [u for u in units if stem(u['n']) == st]
    if len(sm) == 1: return ('county', sm, 'renamed' if sm[0]['n'] != tok else '')
    pfm = [pf for pf in pfs if stem(pf) == st]
    if len(pfm) == 1: return ('city', [u for u in units if u['pf'] == pfm[0] and u['n'].endswith('区')], 'pf-stem')
    # fuzzy: edit distance 1 on stems (OCR errors), or drop one stray char
    cands = set()
    for u in units:
        s2 = stem(u['n'])
        if len(st) >= 2 and lev(st, s2) == 1 and len(s2) == len(st): cands.add(u['n'])
    for i in range(len(tok)):
        t2 = tok[:i] + tok[i + 1:]
        for u in units:
            if u['n'] == t2 or (len(stem(t2)) >= 2 and stem(u['n']) == stem(t2)): cands.add(u['n'])
    cands = sorted(cands)
    if len(cands) == 1:
        return ('county', [u for u in units if u['n'] == cands[0]], f'fuzzy {tok}→{cands[0]}')
    if len(cands) > 1: return ('ambig', [], '/'.join(cands))
    pff = [pf for pf in pfs if len(st) >= 2 and lev(st, stem(pf)) == 1]
    if len(pff) == 1:
        return ('city', [u for u in units if u['pf'] == pff[0] and u['n'].endswith('区')], f'fuzzy-pf {tok}→{pff[0]}')
    return ('none', [], '')

def clean(line):
    line = re.sub(r'[”“"\'\*\|]', ' ', line)
    line = line.replace('：', ':').replace('，', ' ').replace(',', ' ').replace('、', ' ').replace('.', ' ')
    return line

def norm_prov(s):
    s = s.strip().replace(' ', '')
    for k, v in PROV_ALIASES.items():
        if s.startswith(k): return v
    for p in PROVS:
        if s == p or s.startswith(p[:2]) and len(s) <= len(p) + 1: return p
    return None

def draft(pages, out):
    L = []
    for p in pages:
        L += [(p, l.rstrip('\n')) for l in open(f'{OCR}/t{p}.txt')]
    res = []; cur = None
    for p, raw in L:
        l = clean(raw).strip()
        if not l: continue
        m_s = re.search(r'([一-鿿]{1,4}小片)\s*(?:共有|共)?\s*(\d+|两|[一二三四五六七八九十]+)?\s*个', l) or (re.search(r'([一-鿿]{1,4}小片)', l) if len(l) < 30 and '小片' in l else None)
        m_p = re.search(r'([一-鿿]{1,4}片)\s*(?:共有|共)\s*(\d+)', l)
        mpv = re.match(r'^([一-鿿 ]{2,10}?)\s*:(.*)$', l)
        if m_p and '小片' not in m_p.group(1):
            res.append(f'@片 {m_p.group(1)} {m_p.group(2)}   # p{p}'); cur = None; continue
        if m_s and not mpv:
            res.append(f'@小片 {m_s.group(1)} {(m_s.group(2) if m_s.re.groups>1 else "") or ""}   # p{p}'); cur = None; continue
        if mpv and norm_prov(mpv.group(1)):
            cur = norm_prov(mpv.group(1)); res.append(f'{cur}: {mpv.group(2).strip()}   # p{p}'); continue
        if cur and len(re.findall(r'[县市区旗](?=\s|$)', l)) >= 2 and ':' not in l:
            res.append(f'+ {l}   # p{p}'); continue
        cur = None
    open(out, 'w').write('\n'.join(res) + '\n')

if __name__ == '__main__' and sys.argv[1] == 'draft':
    a, b = int(sys.argv[2]), int(sys.argv[3])
    draft(range(a, b + 1), sys.argv[4])

ANNOT = re.compile(r'(部分|以东|以西|以南|以北|县城|乡|镇|除|今并|今为|原)')
def read_list(path, region):
    rows = []; pian = sub = None; prov = None; stated = {}
    lines = [l.split('#')[0].rstrip() for l in open(path)]
    toks_by = []
    for l in lines:
        if not l.strip(): continue
        if l.startswith('@片'):
            x = l.split(); pian = x[1]; sub = None; stated[pian] = x[2] if len(x) > 2 else ''; continue
        if l.startswith('@小片'):
            x = l.split(); sub = x[1]; stated[(pian, sub)] = x[2] if len(x) > 2 else ''; continue
        if l.startswith('@'): continue
        if l.startswith('+'):
            toks = l[1:].split()
            if toks_by and toks and not re.search(r'[县市区旗)）]$', toks_by[-1][3][-1] if toks_by[-1][3] else '县'):
                toks_by[-1][3][-1] += toks.pop(0)
            if toks_by: toks_by[-1][3].extend(toks)
            continue
        if ':' in l:
            pv, rest = l.split(':', 1); prov = norm_prov(pv)
            toks_by.append([pian, sub, prov, rest.split()])
    for pian, sub, prov, toks in toks_by:
        for t in toks:
            ann = ''
            m = re.match(r'^(.+?[县市区旗])[（(](.+)[)）]$', t)
            if m: t, ann = m.group(1), m.group(2)
            rows.append(dict(region=region, pian=pian, sub=sub, prov=prov, tok=t, ann=ann))
    return rows, stated

def report(path, region):
    rows, stated = read_list(path, region)
    cnt = defaultdict(int); bad = []
    for r in rows:
        kind, units, note = match(r['prov'], r['tok'])
        r['kind'], r['units'], r['note'] = kind, [u['id'] for u in units], note
        cnt[(r['pian'], r['sub'])] += 1; cnt[r['pian']] += 1
        if kind in ('none', 'ambig') or note.startswith('fuzzy') or r['ann'] or ANNOT.search(r['tok']) or (kind == 'city' and not units):
            bad.append(r)
    print(f'== {region}: {len(rows)} tokens')
    for k, v in stated.items():
        c = cnt.get(k, 0)
        flag = '' if (str(c) == str(v) or not v) else '  <<< MISMATCH'
        print(f'   {k}: stated {v} parsed {c}{flag}')
    for r in bad:
        print(f"   ? {r['pian']}/{r['sub']} {r['prov']} [{r['tok']}] {r['kind']} {r['note']} {r['ann']}")
    return rows

if __name__ == '__main__' and sys.argv[1] == 'report':
    rows = report(sys.argv[2], sys.argv[3])
    json.dump(rows, open(sys.argv[2].replace('.txt', '.json'), 'w'), ensure_ascii=False)

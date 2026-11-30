# Build c/data/oc.json for the Old Chinese rhymes page (c/oc.html).
#
# Usage: python3 oc_build.py oc_sheet_grid.json bs_examples.json ../data/oc.json
#
#   oc_sheet_grid.json  the first sheet (전통운부) of the site author's Google Sheet "Baxter & Sagart 2014",
#                       range B2:AJ90, as [[value, background, foreground, note], ...] per row (row 1 = sheet row 2).
#   bs_examples.json    from oc_bs_examples.py (examples in Baxter & Sagart 2014, ch. 5 tables).
#
# Every cell of the sheet is one "slot": an OC rhyme (*-aj, *-raj ...), type A (pharyngealized) or B,
# and one of five onset classes (K, Kʷ, P, T, Ts). The sheet's Guǎngyùn rhyme labels are read into
# rhymes, and each rhyme is converted back to Baxter's MC final for that onset class (for the search).
import json, re, sys

grid_path, ex_path, out_path = sys.argv[1:4]

# ---------------------------------------------------------------- Baxter MC finals <-> Guǎngyùn
F = {}   # Baxter final -> label "支開 B"
def add(gy, *fins):
    for f in fins: F[f] = gy
add('歌','a'); add('戈一','wa'); add('模','u'); add('泰開','aj'); add('泰合','waj'); add('咍','oj'); add('灰','woj')
add('寒','an'); add('桓','wan'); add('曷','at'); add('末','wat'); add('唐開','ang'); add('唐合','wang'); add('鐸開','ak'); add('鐸合','wak')
add('登開','ong'); add('登合','wong'); add('德開','ok'); add('德合','wok'); add('侯','uw'); add('東一','uwng'); add('屋一','uwk')
add('冬','owng'); add('沃','owk'); add('豪','aw'); add('痕','on'); add('魂','won'); add('沒開','ot'); add('沒合','wot')
add('談','am'); add('盍','ap'); add('覃','om'); add('合','op')
add('江','aewng'); add('覺','aewk'); add('佳開','ea'); add('佳合','wea'); add('皆開','eaj'); add('皆合','weaj'); add('夬開','aej'); add('夬合','waej')
add('刪開','aen'); add('刪合','waen'); add('鎋開','aet'); add('鎋合','waet'); add('山開','ean'); add('山合','wean'); add('黠開','eat'); add('黠合','weat')
add('肴','aew'); add('麻二開','ae'); add('麻二合','wae'); add('庚二開','aeng'); add('庚二合','waeng'); add('陌二開','aek'); add('陌二合','waek')
add('耕開','eang'); add('耕合','weang'); add('麥開','eak'); add('麥合','weak'); add('咸','eam'); add('洽','eap'); add('銜','aem'); add('狎','aep')
add('齊開','ej'); add('齊合','wej'); add('先開','en'); add('先合','wen'); add('屑開','et'); add('屑合','wet'); add('靑開','eng'); add('靑合','weng')
add('錫開','ek'); add('錫合','wek'); add('蕭','ew'); add('添','em'); add('怗','ep')
add('麻三','jae'); add('魚','jo'); add('虞','ju'); add('藥開','jak'); add('藥合','jwak'); add('陽開','jang'); add('陽合','jwang')
add('庚三開','jaeng'); add('庚三合','jwaeng'); add('陌三開','jaek'); add('陌三合','jwaek')
add('淸開 B','jeng'); add('淸開 A','jieng'); add('淸合 B','jweng'); add('淸合 A','jwieng')
add('昔開 B','jek'); add('昔開 A','jiek'); add('昔合 B','jwek'); add('昔合 A','jwiek')
add('支開 B','je'); add('支開 A','jie'); add('支合 B','jwe'); add('支合 A','jwie'); add('脂開 B','ij'); add('脂開 A','jij'); add('脂合 B','wij'); add('脂合 A','jwij')
add('之','i'); add('微開','j+j'); add('微合','jw+j'); add('尤','juw'); add('幽','jiw'); add('蒸開','ing'); add('蒸合','wing'); add('職開','ik'); add('職合','wik')
add('東三','juwng'); add('屋三','juwk'); add('鍾','jowng'); add('燭','jowk'); add('宵 B','jew'); add('宵 A','jiew')
add('月開','jot'); add('月合','jwot'); add('元開','jon'); add('元合','jwon'); add('廢開','joj'); add('廢合','jwoj')
add('仙開 B','jen'); add('仙開 A','jien'); add('仙合 B','jwen'); add('仙合 A','jwien'); add('薛開 B','jet'); add('薛開 A','jiet'); add('薛合 B','jwet'); add('薛合 A','jwiet')
add('祭開 B','jej'); add('祭開 A','jiej'); add('祭合 B','jwej'); add('祭合 A','jwiej')
add('眞 B','in'); add('眞 A','jin'); add('諄 B','win'); add('諄 A','jwin'); add('質 B','it'); add('質 A','jit'); add('術 B','wit'); add('術 A','jwit')
add('欣','j+n'); add('文','jun'); add('迄','j+t'); add('物','jut')
add('侵 B','im'); add('侵 A','jim'); add('緝 B','ip'); add('緝 A','jip'); add('鹽 B','jem'); add('鹽 A','jiem'); add('葉 B','jep'); add('葉 A','jiep')
add('嚴','jaem'); add('業','jaep'); add('凡','jom'); add('乏','jop')

def split_label(lab):
    m = re.match(r'^(\S+?)([開合])?(?: ([AB]))?$', lab)
    return m.group(1), m.group(2), m.group(3)
LAB = {}   # (base, kai, ab) -> final
for f, lab in F.items():
    LAB[split_label(lab)] = f
BASES = sorted({split_label(l)[0] for l in F.values()}, key=len, reverse=True)

SHE = [('通', '東一 東三 冬 鍾 屋一 屋三 沃 燭'), ('江', '江 覺'), ('止', '支 脂 之 微'), ('遇', '魚 虞 模'),
       ('蟹', '齊 佳 皆 灰 咍 祭 泰 夬 廢'), ('臻', '眞 諄 文 欣 魂 痕 質 術 物 迄 沒'),
       ('山', '元 寒 桓 刪 山 先 仙 月 曷 末 鎋 黠 屑 薛'), ('效', '蕭 宵 肴 豪'), ('果', '歌 戈一'), ('假', '麻二 麻三'),
       ('宕', '陽 唐 藥 鐸'), ('梗', '庚二 庚三 耕 淸 靑 陌二 陌三 麥 昔 錫'), ('曾', '蒸 登 職 德'), ('流', '尤 侯 幽'),
       ('深', '侵 緝'), ('咸', '覃 談 鹽 添 咸 銜 嚴 凡 合 盍 葉 怗 洽 狎 業 乏')]
SHE_OF = {b: s for s, bs in SHE for b in bs.split()}
DIV_OF = {}
for b in '歌 戈一 模 泰 咍 灰 寒 桓 曷 末 唐 鐸 登 德 侯 東一 屋一 冬 沃 豪 痕 魂 沒 談 盍 覃 合'.split(): DIV_OF[b] = 1
for b in '江 覺 佳 皆 夬 刪 鎋 山 黠 肴 麻二 庚二 陌二 耕 麥 咸 洽 銜 狎'.split(): DIV_OF[b] = 2
for b in '齊 先 屑 靑 錫 蕭 添 怗'.split(): DIV_OF[b] = 4

ACUTE = {'T', 'TS'}
TOKEN = re.compile('(' + '|'.join(map(re.escape, BASES)) + r')([開合])?(?:\s?([AB])(?![A-Za-z]))?')

def rhymes_of(text, cls):
    """Guǎngyùn rhymes named in a sheet cell, each with its Baxter final(s) for this onset class."""
    out = []
    for m in TOKEN.finditer(text):
        base, kai, ab = m.groups()
        cands = [(k, f) for k, f in LAB.items() if k[0] == base]
        if not cands: continue
        has_kai = any(k[1] for k, _ in cands); has_ab = any(k[2] for k, _ in cands)
        k_ = kai if has_kai else None
        if has_kai and not kai:   # no 開/合 given: labials and rhymes with one value
            k_ = '合' if cls == 'Kw' and any(k[1] == '合' for k, _ in cands) else '開'
        if has_ab:
            if cls in ACUTE: abs_ = ['B']          # Baxter spells acute-initial syllables like type B (-je, -in, -jen…)
            elif ab: abs_ = [ab]
            else: abs_ = ['A', 'B']
        else: abs_ = [None]
        fins = [f for (b, k, a), f in cands if (k == k_ or not has_kai) and a in abs_]
        lab = base + (k_ or '') if has_kai else base
        if has_ab and cls not in ACUTE and len(abs_) == 1: lab += ' ' + abs_[0]
        out.append(dict(gy=lab, base=base, fin=sorted(set(fins)), she=SHE_OF.get(base, ''),
                        div=DIV_OF.get(base, 3)))
    seen, uniq = set(), []
    for y in out:
        if y['gy'] not in seen: seen.add(y['gy']); uniq.append(y)
    return uniq

# ---------------------------------------------------------------- the sheet
g = json.load(open(grid_path))
COLS = ['K', 'Kw', 'P', 'T', 'TS']
CAT = {'#c9daf8': '1', '#a4c2f4': '4', '#fce5cd': '2', '#b6d7a8': '3mix', '#ffe599': '3ind', '#ea9999': '3cn',
       '#f4cccc': 'tsb', '#dd7e6b': 'A', '#a2c4c9': 'x'}
def a1(j, i):
    n = j + 2; s = ''
    while n: n, r = divmod(n - 1, 26); s = chr(65 + r) + s
    return s + str(i + 2)

GROUP_ORDER = []
headers = {}
slots = []
for i, l in enumerate(g):
    for j, c in enumerate(l):
        v = c[0].strip()
        if v.endswith('部') and j + 1 < len(l) and l[j + 1][0].strip() == 'K':
            headers[j] = v
            if v not in GROUP_ORDER: GROUP_ORDER.append(v)
            continue
        m = re.match(r'^(ˤ)?-(r)?([aəeiou][a-zŋ]*)$', v)
        if not (m and j in headers): continue
        phar, r, rh = bool(m.group(1)), bool(m.group(2)), m.group(3)
        vowel = rh[0]; coda = rh[1:].replace('ng', 'ŋ')
        for k, cl in enumerate(COLS):
            cc = l[j + 1 + k] if j + 1 + k < len(l) else ['', None, None, None]
            text = cc[0].strip()
            if not text: continue
            rys = rhymes_of(text, cl)
            if '$' in text:   # '$': the palatalized reflex (Tsy-), spelled like an acute-initial syllable
                for y in rys:
                    y['fin'] = sorted(set(y['fin']) | {re.sub(r'^ji(?=[ej]|ng)', 'j', re.sub(r'^j(?=i[jnmpt]$)', '', f)) for f in y['fin']})
            slots.append(dict(
                id=f'{"A" if phar else "B"}{"r" if r else ""}-{vowel}{coda}-{cl}',
                group=headers[j], row=v, phar=phar, r=r, v=vowel, coda=coda, cls=cl,
                text=text, cat=CAT.get(cc[1], 'none' if cc[1] in (None, '#ffffff') else 'x'),
                note=cc[3] or '', cell=a1(j + 1 + k, i), unsure='?' in text, rhymes=rys))

# ---------------------------------------------------------------- B&S examples
INITS = sorted("p ph b m t th d n tr trh dr nr ts tsh dz s z tsr tsrh dzr sr zr tsy tsyh dzy sy zy ny k kh g ng ' x h y l".split(),
               key=len, reverse=True)
SIB = {'ts', 'tsh', 'dz', 's', 'z', 'tsr', 'tsrh', 'dzr', 'sr', 'zr'}
RETRO = {'tsr', 'tsrh', 'dzr', 'sr', 'zr', 'tr', 'trh', 'dr', 'nr'}
LAB_I = {'p', 'ph', 'b', 'm'}
NOJ = {'i', 'ik', 'ing', 'in', 'it', 'ij', 'im', 'ip', 'wij', 'win', 'wit', 'wing', 'wik'}
def mc_final(syl):
    syl = syl.strip().replace('‘', "'").replace('’', "'")
    if syl[-1:] in 'XH': syl = syl[:-1]
    ini = next((i for i in INITS if syl.startswith(i)), '')
    fin = syl[len(ini):]
    if 'y' in ini and not fin.startswith('j') and fin not in NOJ: fin = 'j' + fin
    return ini, fin

def oc_parse(form):
    f = form.replace('‌', '').replace('*', '').replace('[', '').replace(']', '').strip()
    phar = 'ˤ' in f
    s_suf = f.endswith('-s')
    f = re.sub(r'(\(ʔ\))?-s$', '', f); f = re.sub(r'ʔ$', '', f)
    infix = '<r>' in f; f = f.replace('<r>', 'r').replace('(ˤ)', 'ˤ')
    parts = re.split(r'[.\-]', f)
    pre, main = parts[:-1], parts[-1]
    m = re.match(r'^([^aəeiouA]*)([aəeiouA])(.*)$', main)
    if not m: return None
    ini, v, coda = m.groups()
    optr = '(r)' in ini; ini = ini.replace('(r)', '')
    base = re.sub(r'[ʰˤ̥̊ʷ]', '', ini)
    rest = base[2:] if base.startswith(('ts', 'dz')) else base[1:]
    r = infix or 'r' in rest
    if base.startswith(('ts', 'dz', 's')): cls = 'TS'
    elif base[:1] in 'kgŋqɢʔ': cls = 'Kw' if 'ʷ' in ini else 'K'
    elif base[:1] in 'pbm': cls = 'P'
    elif base[:1] in 'tdnlr': cls = 'T'
    else: cls = '?'
    return dict(v=v, coda=coda.replace('ng', 'ŋ').replace('(r)', ''), phar=phar, r=r, optr=optr, cls=cls,
                s=s_suf, rinit=base.startswith('r') and bool(pre))

ex = json.load(open(ex_path))
bykey = {}
for s in slots: bykey[(s['phar'], s['r'], s['v'] + s['coda'], s['cls'])] = s
for s in slots: s['ex'] = []
for e in ex:
    chain = [p for p in e['chain'] if not p.startswith('(')]
    ocs = [p for p in chain if p.startswith('*')]
    mcs = [p for p in chain if not p.startswith('*')]
    if not ocs or not mcs: continue
    mc = re.sub(r'^\)\s*', '', mcs[-1]).split('~')[0].strip().split()[0]
    if '-' in mc or '.' in mc: continue
    a, b = oc_parse(ocs[0]), oc_parse(ocs[-1])
    if not a or not b: continue
    rh = a if a['coda'] != 'r' else b
    if a['s'] and rh['coda'] in ('t', 'k', 'p', 'wk'): continue     # *-Ct-s: not in the sheet
    ini, fin = mc_final(mc)
    cls = b['cls']; r = a['r'] or b['r']
    if ini in SIB: cls = 'TS'
    elif ini in LAB_I: cls = 'P'
    elif ini in ('tr', 'trh', 'dr', 'nr'): cls = 'T'
    if ini in RETRO or (b['rinit'] and cls in ('TS', 'P')): r = True
    v = 'a' if rh['v'] == 'A' else rh['v']
    item = dict(ch=e['ch'], oc=ocs[0], mc=mc, py=e['py'], t=e['t'], fin=fin)
    for rr in ([False, True] if (a['optr'] or b['optr']) and not r else [r]):
        s = bykey.get((a['phar'] or b['phar'], rr, v + rh['coda'], cls))
        if not s: continue
        known = {f for y in s['rhymes'] for f in y['fin']}
        norm = lambda x: re.sub(r'^ji(?=e|ng|k)', 'j', re.sub(r'^jwi', 'jw', x))
        alts = {fin, norm(fin)} | ({'j' + fin, 'ji' + fin[1:] if fin.startswith('j') else 'j' + fin} if 'y' in ini else set())
        it = dict(item, opt=rr != r or (a['optr'] or b['optr']),
                  same=bool(alts & (known | {norm(k) for k in known})))
        if not any(x['ch'] == it['ch'] and x['mc'] == it['mc'] for x in s['ex']): s['ex'].append(it)

out = dict(source='Baxter & Sagart 2014, Old Chinese: A New Reconstruction, ch. 5', groups=GROUP_ORDER,
           layout=[['歌部', '元部', '月部', '談部', '盍部'], ['脂部', '眞部', '質部', '侵部', '緝部'],
                   ['微部', '文部', '物部'], ['魚部', '陽部', '鐸部'], ['支部', '耕部', '錫部'], ['之部', '蒸部', '職部'],
                   ['侯部', '東部', '屋部'], ['幽部', '冬部', '覺部'], ['宵部', '藥部']],
           she=[s for s, _ in SHE], finals={f: l for f, l in F.items()}, slots=slots)
json.dump(out, open(out_path, 'w'), ensure_ascii=False, separators=(',', ':'))
n_ex = sum(len(s['ex']) for s in slots)
print(len(slots), 'slots,', n_ex, 'example placements,', sum(1 for s in slots for e in s['ex'] if not e['same']), 'differ')
bad = [s for s in slots if not s['rhymes'] and s['text'] not in ('?',)]
for s in bad: print('no rhyme read:', s['cell'], s['text'])

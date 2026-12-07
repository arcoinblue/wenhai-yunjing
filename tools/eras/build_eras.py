#!/usr/bin/env python3
"""Build the era-name page data (eras.html) from:

  * DILA Time Authority Database (CC BY-SA 3.0): Chinese, Japanese and Korean eras with every lunar month
    (Julian Day of the first and last day).  tools/eras/src/dila.db is made from the MySQL dump by dila2sqlite.py.
  * zh.wikipedia lists (CC BY-SA 4.0) for what DILA lacks: Vietnam, regimes and rival claimants outside
    DILA, native Korean eras (src/wiki_*.tsv).
  * the site author's Google Sheet 年號 (pre-Qin reign years, the Nihon shoki reign years before 593,
    kana readings), read on 2026-12-05 (src/user_sheet.json, src/jp_kana.txt).
  * the Tangut dictionary already on this site (data/tangut.json) for Tangut spellings of era names.
  * src/tangut_attested.tsv: Tangut forms of Western Xia eras that a dated text or a coin attests, each with
    its witness (checked against the texts in data/corpus.json; coins after Andrew West, "Tangut Coins", 2007).

Writes data/eras.json (eras, polities, search variants) and data/eracal.json (months of every DILA era).

    python3 tools/eras/build_eras.py
"""
import json, os, re, sqlite3, sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.path.join(HERE, 'src')

try:
    import opencc, pypinyin, hanja
except ImportError:
    sys.exit('pip install opencc pypinyin hanja')
T2S = opencc.OpenCC('t2s').convert
T2JP = opencc.OpenCC('t2jp').convert
S2T = opencc.OpenCC('s2t').convert
JP2T = opencc.OpenCC('jp2t').convert

# ---------------------------------------------------------------- calendar helpers
def jd_from_date(y, m, d):
    """Julian Day Number of a date: Julian calendar before 1582-10-15, Gregorian from then (astronomical years)."""
    a = (14 - m) // 12
    yy = y + 4800 - a
    mm = m + 12 * a - 3
    if (y, m, d) >= (1582, 10, 15):
        return d + (153 * mm + 2) // 5 + 365 * yy + yy // 4 - yy // 100 + yy // 400 - 32045
    return d + (153 * mm + 2) // 5 + 365 * yy + yy // 4 - 32083

def date_from_jd(jd):
    if jd >= 2299161:
        a = jd + 32044; b = (4 * a + 3) // 146097; c = a - 146097 * b // 4
    else:
        b = 0; c = jd + 32082
    d = (4 * c + 3) // 1461; e = c - 1461 * d // 4; m = (5 * e + 2) // 153
    return (100 * b + d - 4800 + m // 10, m + 3 - 12 * (m // 10), e - (153 * m + 2) // 5 + 1)

NUM = {'正': 1, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10,
       '十一': 11, '十二': 12, '臘': 12, '冬': 11}
MNAME = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']

def lunar_year_of(first_jd, month_no):
    """CE (astronomical) year of the lunar year a month belongs to: step back to roughly its first month."""
    return date_from_jd(int(first_jd - (month_no - 1) * 29.53 + 20))[0]

# ---------------------------------------------------------------- DILA
db = sqlite3.connect(os.path.join(SRC, 'dila.db'))
q = lambda s, *a: db.execute(s, a).fetchall()

def names(table, key, idv):
    out = defaultdict(list)
    for name, rank, lang in q(f'select name, ranking, language_id from {table} where {key}=? order by ranking', idv):
        out[lang].append(name)
    return out

REGION = {'chinese': 'cn', 'japanese': 'jp', 'korean': 'kr'}
polities = {}          # key -> dict
def polity(key, name, region, kind='dynasty', alt=None):
    if key not in polities:
        polities[key] = {'id': len(polities), 'n': name, 'g': region, 'k': kind, 'alt': alt or []}
    return polities[key]['id']

dyn_name = {}
for did, typ in q('select id, type from t_dynasty'):
    nm = names('t_dynasty_names', 'dynasty_id', did)
    zh = nm.get(1) or nm.get(9) or nm.get(10) or ['?']
    dyn_name[did] = (zh[0], REGION.get(typ, 'cn'), [x for l in nm for x in nm[l] if x != zh[0]])

eras = []
cal = {}

def era_type(name):
    if re.fullmatch(r'[（(].*[）)]', name):
        return 'none' if '無年號' in name or '失年號' in name else 'regnal'
    return 'era'

# months, grouped by era, in id order
months_by_era = defaultdict(list)
for row in q('select id, year, month, month_name, leap_month, era_id, first, last, start_from, status from t_month order by id'):
    months_by_era[row[5]].append(row)

def encode_months(ms):
    """Compact month string. Year blocks 'Y:' ; each month: optional 'p' (proleptic), then
    a/b (29/30 days, regular next month), A/B (leap of the previous number), or {name}a/b for anything else
    ({name|n} when the name is not the usual name of month n);
    '@d' when the record starts on day d of the month (a month split between two records; its length is then
    the days from d to the end, written as {name}(n) or with a/b only when that happens to be 29/30);
    '#jd' before a month whose first day does not follow the previous one."""
    out, prev_y, prev_n, expect, expect_prev_first = [], None, None, None, None
    for (_, y, mo, mname, leap, _, first, last, sf, st) in ms:
        tok = ''
        if y != prev_y:
            tok += f'|{y}:'
            prev_n = None
        if expect is None or first != expect:
            tok += f'#{first}'
        ln = last - first + 1
        ab = 'a' if ln == 29 else 'b' if ln == 30 else None
        if st == 'P':
            tok += 'p'
        std_name = MNAME[mo] if 1 <= mo <= 12 else None
        if ab and not leap and mname == std_name and (prev_n is None or mo == prev_n % 12 + 1):
            tok += ab if prev_n is not None else '{' + mname + '}' + ab
        elif ab and leap and mname == '閏' + (std_name or '') and prev_n == mo:
            tok += ab.upper()
        else:
            std = (('閏' if leap == 1 else '後') + std_name) if (leap and std_name) else std_name
            label = mname if mname == std else f'{mname}|{mo}'
            tok += '{' + label + '}' + (ab or f'({ln})')
        if sf != 1:
            tok += f'@{sf}'
        out.append(tok)
        prev_y = y; prev_n = mo
        expect_prev_first = first
        expect = last + 1
    return ''.join(out)

# reference Chinese lunar calendar (main line) for dating sources that give only year and lunar month
MAIN_CN = ['秦', '西漢', '新', '東漢', '曹魏', '西晉', '東晉', '劉宋', '南齊', '南梁', '陳', '隋', '唐', '武周', '後梁',
           '後唐', '後晉', '後漢', '後周', '北宋', '南宋', '元/大元', '元', '明', '清', '民國']
refcal = {}   # (lunar year, month no, leap) -> (first, last)
dila_cn_order = {}
for did, (dn, reg, _) in dyn_name.items():
    if reg != 'cn' or dn not in MAIN_CN:
        continue
    for (eid,) in q('select e.id from t_era e join t_emperor em on e.emperor_id=em.id where em.dynasty_id=?', did):
        for (_, y, mo, mname, leap, _, first, last, sf, st) in months_by_era[eid]:
            if st != 'S' or sf != 1 or not (1 <= mo <= 12) or mname in ('臘', '一') and did == 68:
                continue
            ly = lunar_year_of(first, mo)
            refcal.setdefault((ly, mo, bool(leap)), (first, last))

def ref_month(year, mo, leap=False):
    return refcal.get((year, mo, leap))

ALT_ADD = {('東晉', '太興'): ['大興']}   # spellings used in the 年號 sheet, so a search finds them
DILA_FIX = {695: ('建始', 'DILA writes 始建; the era is 建始 (成帝, 32–29 BCE).')}

def first_year(ms, S):
    """CE year of the era's 元年: the year in which that lunar year's 正月 falls (so a year that began in the
    tenth month, as under Qin and early Han, is still named by the CE year of its 正月)."""
    y1 = S[0][1]
    for want in (y1, y1 + 1):
        for m in ms:
            if m[1] == want and m[2] == 1 and not m[4] and m[3] in ('正', '一'):
                return date_from_jd(m[6] + 45)[0] - (want - 1)
    return lunar_year_of(S[0][6], S[0][2]) - S[0][1] + 1

# DILA eras
for eid, emp in q('select id, emperor_id from t_era order by id'):
    ms = months_by_era.get(eid)
    if not ms:
        continue
    did = q('select dynasty_id from t_emperor where id=?', emp)[0][0]
    dn, reg, dalt = dyn_name[did]
    en = names('t_era_names', 'era_id', eid)
    zh = (en.get(1) or en.get(9) or en.get(10) or [x for l in en for x in en[l]] or ['？'])[0]
    ja = en.get(9, [])
    ko = en.get(10, [])
    emn = names('t_emperor_names', 'emperor_id', emp)
    ruler = (emn.get(1) or emn.get(9) or emn.get(10) or [''])[0]
    ruler_ko = (emn.get(10) or [''])[0]
    S = [m for m in ms if m[9] == 'S']
    if not S:
        continue
    start = min(m[6] for m in S)   # a split month's record already starts on its own first day
    end = max(m[7] for m in S)
    t = era_type(zh)
    if t == 'regnal' and reg == 'jp':
        zh_disp = zh.strip('()（）')
    else:
        zh_disp = zh
    if eid in DILA_FIX:
        zh_disp, fixnote = DILA_FIX[eid]
    else:
        fixnote = None
    rec = {'k': f'd{eid}', 'p': polity(('dila', did), dn, reg, 'dynasty', dalt), 'r': ruler, 'n': zh_disp, 't': t,
           's': start, 'e': end, 'sp': 'd', 'ep': 'd', 'src': 'DILA', 'dila': eid,
           'y0': first_year(ms, S)}
    alt = sorted(set([x for l in en for x in en[l]]) - {zh, zh_disp})
    if reg == 'kr':
        rec['ko'] = [x for x in ko if re.search('[가-힣]', x)]
        alt = [x for x in alt if not re.search('[가-힣]', x)]
        if ruler_ko and ruler_ko != ruler:
            rec['rko'] = ruler_ko
    if (dn, zh_disp) in ALT_ADD:
        alt = sorted(set(alt) | set(ALT_ADD[(dn, zh_disp)]))
    if fixnote:
        rec['note'] = fixnote
        alt = sorted(set(alt) | {zh})
    if alt:
        rec['alt'] = alt
    cal[eid] = encode_months(ms)
    eras.append(rec)

# One era can be split over several DILA records (a new ruler kept the era name): merge them.
eras.sort(key=lambda r: (r['s'], r['e']))
merged, last_by_pol = [], {}
for rec in eras:
    prev = last_by_pol.get((rec['p'], rec['n']))
    if prev is not None and prev['t'] == 'era' and rec['s'] <= prev['e'] + 2:
        if rec['r'] and rec['r'] not in prev['r'].split('、'):
            prev['r'] += '、' + rec['r']
        prev['e'] = max(prev['e'], rec['e'])
        prev.setdefault('merge', []).append(rec['dila'])
        continue
    merged.append(rec)
    last_by_pol[(rec['p'], rec['n'])] = rec
eras[:] = merged

# Japan: DILA's lunar months end in 1872 (明治5); the solar calendar from 明治6 (1873-01-01).
def add(polkey, pname, region, kind, ruler, name, s, e, sp, ep, src, **kw):
    y0 = kw.get('y0')
    rec = {'k': f'{src[0]}:{pname}:{name}:{y0 if y0 is not None else "?"}', 'p': polity(polkey, pname, region, kind), 'r': ruler, 'n': name, 't': kw.pop('t', 'era'),
           's': s, 'e': e, 'sp': sp, 'ep': ep, 'src': src}
    rec.update({k: v for k, v in kw.items() if v not in (None, '', [])})
    eras.append(rec)
    return rec

meiji = next(r for r in eras if r['n'] in ('明治',) and r['src'] == 'DILA')
meiji['e'] = jd_from_date(1912, 7, 29)
meiji['note'] = 'Lunar months to 明治5 (1872); the solar calendar from 明治6 (1873-01-01).'
meiji['solar'] = jd_from_date(1873, 1, 1)
def jp_add(name, ruler, s, e):
    rec = add(('jp-modern',), '近現代', 'jp', 'dynasty', ruler, name, s, e, 'd', 'd', 'calendar', y0=date_from_jd(s)[0])
    rec['solar'] = s
jp_add('大正', '大正天皇', jd_from_date(1912, 7, 30), jd_from_date(1926, 12, 24))
jp_add('昭和', '昭和天皇', jd_from_date(1926, 12, 25), jd_from_date(1989, 1, 7))
jp_add('平成', '明仁', jd_from_date(1989, 1, 8), jd_from_date(2019, 4, 30))
jp_add('令和', '徳仁', jd_from_date(2019, 5, 1), None)

# 民國: DILA has only 1912; the year count goes on (Taiwan).
mg = [r for r in eras if r['src'] == 'DILA' and polities[next(k for k in polities if polities[k]['id'] == r['p'])]['n'] == '民國']
for r in mg:
    r['e'] = None
    r['solar'] = jd_from_date(1912, 1, 1)
    r['s'] = jd_from_date(1912, 1, 1)
    r['note'] = 'Solar calendar from 1912-01-01; still used in Taiwan.'
    r['y0'] = 1912

# ---------------------------------------------------------------- Wikipedia lists
CNUM = {'正': 1, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10, '十一': 11, '十二': 12}

def parse_point(s, default_year=None):
    """'544年正月' / '1896年1月1日' / '548年三月' / '1405年' / '十二月' -> (year, month, leap, day, solar)"""
    s = s.strip()
    if not s or s.startswith('？') or s.startswith('?'):
        return None
    m = re.match(r'(?:(\d+)年)?(?:(閏)?(正|十一|十二|十|一|二|三|四|五|六|七|八|九)月)?(?:(\d+)月(?:(\d+)日)?)?', s)
    if not m or not (m.group(1) or m.group(3) or m.group(4)):
        return None
    y = int(m.group(1)) if m.group(1) else default_year
    if m.group(4):
        return (y, int(m.group(4)), False, int(m.group(5)) if m.group(5) else None, True)
    return (y, CNUM[m.group(3)] if m.group(3) else None, bool(m.group(2)), None, False)

def lunar_bounds(year, mo, leap, which):
    """JD of the first (which='s') or last day of a lunar month, or of a lunar year when mo is None."""
    if mo is None:
        if which == 's':
            r = ref_month(year, 1)
            return (r[0], 'y') if r else (jd_from_date(year, 1, 1), 'y')
        r = ref_month(year, 12) or ref_month(year, 12, True)
        r2 = ref_month(year + 1, 1)
        if r2:
            return (r2[0] - 1, 'y')
        return ((r[1], 'y') if r else (jd_from_date(year, 12, 31), 'y'))
    r = ref_month(year, mo, leap) or ref_month(year, mo)
    if not r:
        return (jd_from_date(year, 1, 1), 'y')
    return (r[0] if which == 's' else r[1], 'm')

def parse_range(rng):
    rng = rng.replace('—', '－').replace('-', '－')
    if '預定' in rng or rng in ('原定', '無'):
        return None
    parts = rng.split('－')
    a = parse_point(parts[0].replace('後', '').replace('或五月', ''))
    b = parse_point(parts[1], a[0] if a else None) if len(parts) > 1 else None
    if a is None:
        return None
    if len(parts) > 1 and parts[1].strip() in ('？', '?'):
        b = 'open'
    if b is None:
        b = a
    out = {}
    if a[4]:
        out['s'], out['sp'] = jd_from_date(a[0], a[1], a[3] or 1), ('d' if a[3] else 'm')
    else:
        out['s'], out['sp'] = lunar_bounds(a[0], a[1], a[2], 's')
    if b == 'open':     # end unknown: draw it as one year, show the end as '?'
        out['e'], out['ep'] = lunar_bounds(a[0], None, False, 'e')[0], '?'
    elif b[4]:
        if b[3]:
            out['e'], out['ep'] = jd_from_date(b[0], b[1], b[3]), 'd'
        else:
            nxt = (b[0] + (b[1] == 12), b[1] % 12 + 1)
            out['e'], out['ep'] = jd_from_date(nxt[0], nxt[1], 1) - 1, 'm'
    else:
        out['e'], out['ep'] = lunar_bounds(b[0], b[1], b[2], 'e')
    out['y0'] = a[0]
    return out

REGION_OF = {
    'vn': lambda p: 'vn',
}
OTHER = {'柔然', '高昌', '吐蕃', '于闐', '南詔', '大長和', '大天興', '大義寧', '大理', '大中', '後大理', '大理割據',
         '渤海', '東丹', '定安', '大蒙古國', '瓦剌', '北元', '東夏', '東遼', '後遼', '奚', '大渤海', '興遼'}

def load_tsv(fn):
    rows = []
    for line in open(os.path.join(SRC, fn), encoding='utf-8'):
        if line.startswith('#') or not line.strip():
            continue
        c = line.rstrip('\n').split('\t')
        rows.append((c + [''] * 5)[:5])
    return rows

existing = defaultdict(list)
for r in eras:
    existing[r['n']].append(r)

def overlaps_dila(name, rng, pol):
    base = pol.replace('割據', '').replace('起事', '')
    for r in existing.get(name, []):
        if r['src'] != 'DILA' or not rng:
            continue
        dp = next(v['n'] for v in polities.values() if v['id'] == r['p'])
        if not (base in dp or dp in base or base == '更始'):
            continue
        near = abs(r['s'] - rng['s']) <= 120 or (rng['sp'] == 'y' and r['y0'] == rng['y0'])
        if near:
            return r
    return None

skipped = []
pname_of = lambda r: next(v['n'] for v in polities.values() if v['id'] == r['p'])
for fn, region in (('wiki_vn.tsv', 'vn'), ('wiki_cnx.tsv', 'cn'), ('wiki_krx.tsv', 'kr')):
    for pol, ruler, name, rng, note in load_tsv(fn):
        rr = parse_range(rng)
        reg = region
        if region == 'cn' and pol in OTHER:
            reg = 'ot'
        kind = 'rival' if ('割據' in pol or '起事' in pol or pol in ('隋末',)) else 'dynasty'
        d = overlaps_dila(name, rr, pol)
        if d:       # DILA has it already, with its months
            skipped.append((fn, pol, name, rng, pname_of(d)))
            continue
        if rr is None:
            add(('w', pol), pol, reg, kind, ruler, name, None, None, '?', '?', 'wiki', note=note or 'Dates unknown.')
            continue
        rec = add(('w', pol), pol, reg, kind, ruler, name, rr['s'], rr['e'], rr['sp'], rr['ep'], 'wiki',
                  y0=rr['y0'], note=note)
        if reg == 'vn':
            rec['calnote'] = 'cn'
        if '公曆' in note or name in ('光武', '隆熙', '建陽', '洪憲', '大同', '康德', '共戴') and rr['sp'] == 'd':
            rec['solar'] = rec['s']

# DILA lists 建陽/光武/隆熙 with names but no months; the wiki rows above supply them (if skipped, add here)
for name, ruler, s, e in (('建陽', '高宗', (1896, 1, 1), (1897, 8, 13)), ('光武', '高宗', (1897, 8, 14), (1907, 8, 1)),
                          ('隆熙', '純宗', (1907, 8, 2), (1910, 8, 29))):
    if not any(r['n'] == name and r['src'] == 'wiki' for r in eras):
        add(('w', '大韓帝國' if name != '建陽' else '朝鮮'), '大韓帝國' if name != '建陽' else '朝鮮', 'kr', 'dynasty',
            ruler, name, jd_from_date(*s), jd_from_date(*e), 'd', 'd', 'wiki', y0=s[0], solar=jd_from_date(*s))

# ---------------------------------------------------------------- the site author's sheet
us = json.load(open(os.path.join(SRC, 'user_sheet.json'), encoding='utf-8'))
def runs(s, row2year, stop=None):
    items = [x.split(':', 1) for x in s.split('|') if x]
    items = [(int(a), b) for a, b in items]
    out = []
    for i, (row, val) in enumerate(items):
        if not val or (stop and row >= stop):
            continue
        nxt = items[i + 1][0] if i + 1 < len(items) else row + 1
        out.append((row2year(row), row2year(nxt - 1), val))
    return out

for y1, y2, ruler in runs(us['central_F'], lambda r: r - 1261, stop=1041):
    dyn = '商' if y1 < -1045 else '周'
    rec = add(('sheet', dyn), dyn, 'cn', 'dynasty', ruler, ruler.replace('周', '', 1) if dyn == '周' else ruler,
              jd_from_date(y1, 1, 1), jd_from_date(y2, 12, 31), 'y', 'y', 'sheet', t='regnal', y0=y1,
              note='Reign years as in the 年號 sheet (central).')
jpF = dict((y1, v) for y1, y2, v in runs(us['jp_F'], lambda r: r - 669))
for y1, y2, ruler in runs(us['jp_E'], lambda r: r - 669, stop=1262):
    add(('sheet', '日本書紀'), '日本書紀紀年', 'jp', 'dynasty', ruler, ruler, jd_from_date(y1, 1, 1), jd_from_date(y2, 12, 31),
        'y', 'y', 'sheet', t='regnal', y0=y1, no=jpF.get(y1),
        note='Reign years by the Nihon shoki chronology, as in the 年號 sheet (JP main).')

# kana readings (the sheet's jp tab)
kana = {}
for item in open(os.path.join(SRC, 'jp_kana.txt'), encoding='utf-8').read().strip().split('|'):
    n, k = item.split(' ', 1)
    kana.setdefault(n, k)
    kana.setdefault(n.replace('斎', '斉'), k)     # the sheet writes 斎衡 for 斉衡 (齊衡)
reg_of = {v['id']: v['g'] for v in polities.values()}
for r in eras:
    if reg_of[r['p']] == 'jp' and r['t'] == 'era':
        for cand in [r['n'], T2JP(r['n'])] + r.get('alt', []):
            if cand in kana:
                r['kana'] = kana[cand]
                break

# readings for search and display
for r in eras:
    if r['t'] != 'era' or not re.search(r'[一-鿿]', r['n']):
        continue
    r['py'] = ' '.join(pypinyin.lazy_pinyin(r['n'], style=pypinyin.Style.TONE))
    if 'ko' not in r:
        h = hanja.translate(r['n'], 'substitution')
        if re.fullmatch('[가-힣]+', h):
            r['ko'] = [h]

# ---------------------------------------------------------------- Tangut spellings from the site's dictionary
tg = json.load(open(os.path.join(ROOT, 'data', 'tangut.json'), encoding='utf-8'))['w']
HINT = {'汉': ['西漢', '東漢'], '晋': ['西晉', '東晉'], '魏': ['曹魏', '北魏'], '唐': ['唐'], '北宋': ['北宋'],
        '西夏': ['西夏'], '夏': ['西夏'], '吴': ['孫吳'], '新末': ['更始', '西漢']}
tg_links = []
by_simpl = defaultdict(list)
for r in eras:
    if r['t'] == 'era':
        by_simpl[T2S(r['n']).replace('乾', '干')].append(r)
pname = {v['id']: v['n'] for v in polities.values()}
for word, v in tg.items():
    zh, en = v[3], v[2]
    if '年号' not in zh and 'reign title' not in en:
        continue
    homo = '音' in zh and '年号' in zh.split('音', 1)[1]
    seg = zh.split('音', 1)[1] if homo else zh
    m = re.match(r'(?:甘露：年号（(.+?)）)|([^（：(]+)(?:（(.+?)）)?', seg)
    if seg.startswith('甘露：'):
        nm, hint = '甘露', m.group(1)
    else:
        nm, hint = m.group(2), (m.group(3) or '')
    if nm == '年号' or not nm:
        continue
    nm = nm.strip()
    cands = by_simpl.get(nm.replace('乾', '干'), [])
    if not cands:
        continue
    best = None
    for c in cands:
        pn = pname[c['p']]
        score = 0
        for h, pols in HINT.items():
            if h in hint and pn in pols:
                score += 2
        if T2S(c['r'])[:2] and T2S(c['r'])[:2] in hint:
            score += 1
        if hint == '' and pn == '西夏':
            score += 1
        if best is None or score > best[0]:
            best = (score, c)
    if best[0] == 0 and len(cands) > 1:
        continue
    c = best[1]
    c.setdefault('tg', []).append({'w': word, 'ghc': v[0], 'h': 1} if homo else {'w': word, 'ghc': v[0]})
    tg_links.append((word, nm, hint, pname[c['p']], c['r'], homo))

# ---------------------------------------------------------------- attested Tangut forms of Western Xia eras
# r['ta'] = [{w: form, ghc: reading put together from the characters, ev: [[kind, witness, note, url], ...]}]
tg_ch = json.load(open(os.path.join(ROOT, 'data', 'tangut.json'), encoding='utf-8'))['ch']
wx_name = lambda s: s.replace('佑', '祐').replace('甯', '寧')       # DILA writes 天佑民安, 乾佑, 延嗣甯國
wx = defaultdict(list)
for r in eras:
    if r['t'] == 'era' and pname[r['p']] == '西夏':
        wx[wx_name(r['n'])].append(r)
attested = 0
for line in open(os.path.join(SRC, 'tangut_attested.tsv'), encoding='utf-8'):
    if line.startswith('#') or line.startswith('era\t') or not line.strip():
        continue
    name, form, kind, witness, note, url = (line.rstrip('\n').split('\t') + [''] * 6)[:6]
    assert kind in ('text', 'coin', 'coin?'), line
    assert len(wx[name]) == 1, ('not one Western Xia era of this name', name)
    r = wx[name][0]
    ghc = '.'.join((tg_ch[c][3][0][0] if c in tg_ch and tg_ch[c][3] else '?') for c in form)
    e = next((x for x in r.setdefault('ta', []) if x['w'] == form), None)
    if e is None:
        e = {'w': form, 'ghc': ghc, 'ev': []}; r['ta'].append(e)
    e['ev'].append([kind, witness, note, url])
    attested += 1
print('attested Tangut forms:', attested, 'witnesses for', sum(1 for v in wx.values() for r in v if 'ta' in r), 'eras')

# ---------------------------------------------------------------- corrections from the sheet's "era fixes" tab
# src/fixes.json: [[key, field, value, note], ...]; key is the era's "k" (shown on the page). Fields: name, ruler,
# alt (comma separated), note, kana, korean, year1, start / end (YYYY-MM-DD, Julian before 1582-10-15), hide.
FIELD = {'name': 'n', 'ruler': 'r', 'note': 'note', 'kana': 'kana', 'year1': 'y0'}
fixes_path = os.path.join(SRC, 'fixes.json')
applied = 0
if os.path.exists(fixes_path):
    by_key = {r['k']: r for r in eras}
    for row in json.load(open(fixes_path, encoding='utf-8')):
        key, field, value = (str(x).strip() for x in (row + ['', '', ''])[:3])
        r = by_key.get(key)
        if not r or not field:
            continue
        field = field.lower()
        if field in FIELD:
            r[FIELD[field]] = int(value) if field == 'year1' else value
        elif field == 'alt':
            r['alt'] = [x.strip() for x in re.split('[,、，]', value) if x.strip()]
        elif field == 'korean':
            r['ko'] = [x.strip() for x in re.split('[,、，]', value) if x.strip()]
        elif field in ('start', 'end'):
            y, m, dd = (int(x) for x in re.match(r'(-?\d+)-(\d+)-(\d+)', value).groups())
            r['s' if field == 'start' else 'e'] = jd_from_date(y, m, dd)
            r['sp' if field == 'start' else 'ep'] = 'd'
        elif field == 'hide':
            r['hide'] = 1
        else:
            continue
        r['fixed'] = 1
        applied += 1
    eras[:] = [r for r in eras if not r.get('hide')]
print('fixes applied:', applied)

# ---------------------------------------------------------------- search variants (traditional / simplified / shinjitai)
chars = set(ch for r in eras for s in [r['n'], r['r']] + r.get('alt', []) for ch in s if '㐀' <= ch <= '\U0002ffff')
vmap = {}
for ch in chars:
    for v in {T2S(ch), T2JP(ch)}:
        if v != ch and len(v) == 1:
            vmap.setdefault(v, ch)

# ---------------------------------------------------------------- write
eras.sort(key=lambda r: (r['s'] is None, r['s'] if r['s'] is not None else 0))
for i, r in enumerate(eras):
    r['i'] = i
pol_list = sorted(polities.values(), key=lambda p: p['id'])
cal_out = {str(r['i']): ''.join(cal[x] for x in [r['dila']] + r.get('merge', [])) for r in eras if 'dila' in r}
for r in eras:
    r.pop('dila', None); r.pop('merge', None)
out = {'built': '2026-12-05', 'polities': [[p['n'], p['g'], p['k']] + ([p['alt']] if p['alt'] else []) for p in pol_list],
       'eras': eras, 'vmap': vmap}
json.dump(out, open(os.path.join(ROOT, 'data', 'eras.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(cal_out, open(os.path.join(ROOT, 'data', 'eracal.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(tg_links, open(os.path.join(HERE, 'tangut_links.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('wiki rows already in DILA:', skipped)
print(len(eras), 'eras,', len(pol_list), 'polities,', len(cal_out), 'calendars,', len(tg_links), 'Tangut links')

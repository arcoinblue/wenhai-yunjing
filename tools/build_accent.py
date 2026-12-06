"""xoj mjun (b/): data for the Ryukyuan noun accent groups page (b/accent.html).

Reads the HTML made by render38.py (琉球諸語_名詞アクセント系列対応_3_7.html) and writes
  <out>/index.json        one line per lect: names, map point, sources, overall guess
  <out>/<lect code>.json  everything shown for one lect (sources, correspondences, groups, words)
  <out>/words.json        every word with its lect, length and group, for "Find a noun"

Sources with fewer than --min nouns are left out, and so are lects left with none.
Map points come from tools/ryukyu_places.tsv.

  python3 -I tools/build_accent.py <html> b/data/accent [--min 100]
Needs beautifulsoup4 and lxml (pip install beautifulsoup4 lxml).
"""
import sys, json, re, os, argparse
from bs4 import BeautifulSoup

ap = argparse.ArgumentParser()
ap.add_argument('html'); ap.add_argument('out'); ap.add_argument('--min', type=int, default=100)
ap.add_argument('--places', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ryukyu_places.tsv'))
a = ap.parse_args()
soup = BeautifulSoup(open(a.html, encoding='utf-8').read(), 'lxml')

def txt(el): return el.get_text('', strip=True) if el else ''
def own(el): return ''.join(t for t in el.find_all(string=True, recursive=False)).strip() if el else ''

def names_of(td):
    if td.select_one('.Lu'): return 'unmarked'
    out = []
    for nm in td.select('span.nm'):
        x = {'l': txt(nm.select_one('span.L')), 'from': txt(nm.select_one('span.from')).replace('←', '').strip()}
        pt = txt(nm.select_one('span.pt')).replace('+ part of', '').strip()
        if pt: x['part'] = pt
        out.append(x)
    return out

def work_of(dw):
    ws = dw.find('summary')
    ev = txt(ws.select_one('.ev'))
    m = re.search(r'A–B (\S+) · A–C (\S+) · B–C (\S+)\s+([\d,]+) nouns, ([\d,]+) matched', ev)
    cit = dw.select_one('div.cit')
    lines = [BeautifulSoup(x, 'lxml').get_text().strip() for x in cit.decode_contents().split('<br/>')] if cit else []
    note = next((c.replace('Notation:', '').strip() for c in lines if c.startswith('Notation')), '')
    refs = [c for c in lines if not c.startswith('Notation')]
    corr = []
    co = dw.find('table', class_='co', recursive=False)
    for tr in (co.find_all('tr')[1:] if co else []):
        td = tr.find_all('td')
        corr.append({
            'ps': txt(td[0]).lstrip('*').replace('·', ''),
            'n': int(own(td[1])), 'ns': [int(x) for x in re.findall(r'[ABC] (\d+)', txt(td[1].select_one('.small')))],
            'sys': txt(td[2]),
            'pairs': [[own(td[k]), txt(td[k].select_one('.small'))] for k in (3, 4, 5)],
            'cls': [{'l': txt(cl.select_one('span.L')),
                     'rx': [[txt(rx.code), txt(rx.small).replace('·', '')] for rx in cl.select('span.rx')]}
                    for cl in td[6].select('span.cl')],
        })
    blocks = []
    for dlen in dw.find_all('details', class_='len', recursive=False):
        mm = re.match(r'(\d+) syllables? · (\d+) mora', txt(dlen.summary.b))
        groups = []
        for tr in dlen.select('table.ty tr')[1:]:
            td = tr.find_all('td', recursive=False)
            words = []
            for sp in td[6].select('div.ws > span'):
                u = sp.find('u')
                w = [txt(sp.find('b')), own(sp), txt(sp.find('i'))]
                if u:
                    w += [txt(u), u.get('title', '')]
                    if 'x' in (u.get('class') or []): w.append(1)
                words.append(w)
            groups.append({'names': names_of(td[0]), 'pat': own(td[1]), 'n': int(txt(td[2]).replace(',', '')),
                           'abc': [int(txt(td[k]) or 0) for k in (3, 4, 5)], 'w': words})
        blocks.append({'s': int(mm.group(1)), 'm': int(mm.group(2)), 'g': groups})
    cond = [p.get_text(' ', strip=True).replace('Conditioned. ', '') for p in dw.select('div.cnd > p')]
    return {'id': dw['id'], 'src': own(ws).replace('guess', '').strip(), 'sys': txt(ws.select_one('.sys')), 'cond': cond,
            'pairs': list(m.groups()[:3]) if m else [], 'nouns': int(m.group(4).replace(',', '')) if m else 0,
            'matched': int(m.group(5).replace(',', '')) if m else 0, 'refs': refs, 'note': note,
            'corr': corr, 'blocks': blocks}

PLACES = {}
for line in open(a.places, encoding='utf-8'):
    f = line.rstrip('\n').split('\t')
    if line.startswith('#') or f[0] == 'code' or len(f) < 3: continue
    PLACES[f[0]] = [float(f[1]), float(f[2])]

def index_work(w):
    """The index line of a source: its guess plus the notation and the 2-syllable correspondences
    (series -> reflexes for proto 2σ·2μ), drawn as pitch circles in the overview."""
    x = {k: w[k] for k in ('id', 'src', 'sys', 'pairs', 'nouns', 'matched', 'note')}
    c2 = next((c for c in w['corr'] if c['ps'] == '2σ2μ'), None)
    if c2: x['c2'] = {'sys': c2['sys'], 'n': c2['n'], 'cls': c2['cls'], 'pairs': [p[0] for p in c2['pairs']]}   # the headline guess
    return x

def gname(g):
    if g['names'] == 'unmarked': return 'unmarked'
    return ' · '.join(dict.fromkeys(n['l'] for n in g['names']))

os.makedirs(a.out, exist_ok=True)
index, left_out = [], []
W = {'lects': [], 'g': [], 'w': []}
for dl in soup.select('details.lect'):
    code = dl['id']
    grp, _, place = own(dl.find('summary')).partition('\u3000')
    works = []
    for dw in dl.find_all('details', class_='work', recursive=False):
        w = work_of(dw)
        (works if w['nouns'] >= a.min else left_out).append(w if w['nouns'] >= a.min else (w['id'], place, w['src'], w['nouns']))
    if not works: continue
    lect = {'code': code, 'grp': grp, 'place': place, 'works': works}
    json.dump(lect, open(os.path.join(a.out, code + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    if code not in PLACES: print('  no map point for', code)
    index.append({'code': code, 'grp': grp, 'place': place, 'pt': PLACES.get(code),
                  'works': [index_work(w) for w in works]})
    li = len(W['lects']); W['lects'].append(code)
    for wi, w in enumerate(works):
        for b in w['blocks']:
            for g in b['g']:
                gi = len(W['g']); W['g'].append([li, wi, b['s'], b['m'], g['pat'], gname(g)])
                for x in g['w']: W['w'].append([x[0], x[1], x[2], x[3] if len(x) > 3 else '', gi])
json.dump({'min': a.min, 'lects': index, 'left_out': left_out}, open(os.path.join(a.out, 'index.json'), 'w', encoding='utf-8'),
          ensure_ascii=False, separators=(',', ':'))
json.dump(W, open(os.path.join(a.out, 'words.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(index), 'lects,', sum(len(l['works']) for l in index), 'sources kept,', len(W['w']), 'words;', len(left_out), 'sources left out (<', a.min, 'nouns):')
for x in left_out: print('  ', *x)

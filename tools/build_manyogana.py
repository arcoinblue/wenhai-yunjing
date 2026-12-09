#!/usr/bin/env python3
"""Build the data of b/manyogana.html from the ONCOJ man'yogana dictionary (ONCOJ_Manyogana.mdx).

    python3 tools/build_manyogana.py /path/to/ONCOJ_Manyogana.mdx

Needs `readmdict` (pip install readmdict; its lzo import is stubbed here, the file is zlib-compressed).
Writes b/data/manyogana/:
    index.json      characters (values and counts), words, search keys, and the on-gana table of the
                    Middle Chinese tab (one row per character reading: MC, initial, rhyme group, final, tone,
                    values with their counts in the main texts, Azuma and Nihon shoki)
    char/<hex>.html one page per character (on-gana / kun-gana sections, example lines), as in the dictionary
    word/<n>.json   word pages (spelling tables), 50 to a file, in the order of index.json "words"
The dictionary pages are kept as HTML; their entry:// links become #c= (character), #w= (word), #m= (MC class).
The Middle Chinese reading of each character is the one the dictionary marks (tr.hit); a character read through
another form (売 via 賣, 弖 via 氐) carries that form as "via".
"""
import sys, types, re, json, os, html, shutil, collections
sys.modules.setdefault('lzo', types.ModuleType('lzo'))
from readmdict import MDX

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'b', 'data', 'manyogana')
LINK = '<link rel="stylesheet" type="text/css" href="oncoj_manyogana.css">'
SHARD = 50


def main(path):
    items = [(k.decode('utf8'), v.decode('utf8').rstrip('\n')) for k, v in MDX(path).items()]
    kind = lambda v: (re.match(r'(?:<link[^>]*>)?<div class="mg (\w+)"', v) or [None, None])[1]
    chars = [(k, v) for k, v in items if kind(v) == 'char']
    words = [(k, v) for k, v in items if kind(v) == 'wordp']
    idx = [(k, v) for k, v in items if kind(v) == 'idx']
    disamb = [(k, v) for k, v in items if kind(v) == 'disamb']
    redirects = [(k, v[8:].strip()) for k, v in items if v.startswith('@@@LINK=')]
    charkeys = {k for k, _ in chars}
    wordkeys = {k.lower() for k, _ in words} | {k.lower() for k, _ in disamb}
    idxkeys = {k for k, _ in idx}
    redir = {k.lower(): t for k, t in redirects}

    def href(m):
        t = html.unescape(m.group(1))
        seen = 0
        while t.lower() in redir and t not in charkeys and t.lower() not in wordkeys and seen < 5:
            t = redir[t.lower()]; seen += 1
        if t in charkeys: return 'href="#c=%s"' % t
        if t in idxkeys: return 'href="#m=%s"' % t
        return 'href="#w=%s"' % html.escape(t, quote=True)

    def page(v):
        return re.sub(r'href="entry://([^"]+)"', href, v.replace(LINK, ''))

    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(os.path.join(OUT, 'char')); os.makedirs(os.path.join(OUT, 'word'))

    # ---- characters
    cidx = []; via = {}
    for c, v in chars:
        vm = re.search(r'</table><div class="sub">via ([^<]+)</div>', v)
        if vm: via[c] = vm.group(1)
        m = re.search(r'(\d+) uses · 東歌·防人歌 (\d+) · 日本書紀 (\d+)', v)
        vals = {'on': collections.Counter(), 'kun': collections.Counter(), 'unknown': collections.Counter()}
        for sm in re.finditer(r'<details class="sec (\w+)" open>(.*?)(?=<details class="sec |<details class="(?:aoj|nsk)box"|$)', v, flags=re.S):
            for vm in re.finditer(r'<span class="v">([^<]*)</span><span class="n(?: aoj| nsk)?">(\d+)</span>', sm.group(2)):
                vals[sm.group(1)][vm.group(1)] += int(vm.group(2))
        e = {'c': c, 'n': [int(m.group(1)), int(m.group(2)), int(m.group(3))]}
        for sec, key in (('on', 'on'), ('kun', 'kun'), ('unknown', 'unk')):
            if vals[sec]: e[key] = sorted(vals[sec].items(), key=lambda kv: -kv[1])
        cidx.append(e)
        with open(os.path.join(OUT, 'char', '%x.html' % ord(c[0]) if len(c) == 1 else 'char_' + '-'.join('%x' % ord(x) for x in c) + '.html'), 'w', encoding='utf8') as f:
            f.write(page(v))

    # ---- words
    widx = []; shard = []
    def flush():
        if shard:
            with open(os.path.join(OUT, 'word', '%d.json' % ((len(widx) - 1) // SHARD)), 'w', encoding='utf8') as f:
                json.dump(shard, f, ensure_ascii=False, separators=(',', ':'))
            shard.clear()
    for k, v in words:
        rom = html.unescape(re.search(r'<span class="rom">(.*?)</span>', v).group(1))
        pos = html.unescape(re.search(r'<span class="pos">(.*?)</span>', v).group(1))
        gl = re.search(r'<div class="gl">(.*?)</div>', v, flags=re.S)
        m = re.search(r'(\d+) phonetic spellings · 東歌·防人歌 (\d+) · 日本書紀 (\d+) · <span class="sub">([^<]*)</span>', v)
        widx.append({'k': k, 'r': rom, 'p': pos, 'g': re.sub(r'\s+', ' ', html.unescape(gl.group(1))) if gl else '',
                     'id': m.group(4), 'n': [int(m.group(1)), int(m.group(2)), int(m.group(3))]})
        shard.append(page(v))
        if len(shard) == SHARD: flush()
    flush()
    wk = {w['k'].lower() for w in widx}
    keys = {k: t for k, t in redir.items() if t.lower() in wk and k != t.lower()}   # inflected forms, lemma ids
    forms = {k.lower(): [html.unescape(x) for x in re.findall(r'href="entry://([^"]+)"', v)] for k, v in disamb}

    # ---- on-gana table (from the initial pages)
    ROW = re.compile(r'<tr><td class="g"><a href="entry://([^"]+)">[^<]*</a>(?:<span class="sub">[^<]*</span>)?</td><td class="mcr">([^<]*)(<span class="tag gy"[^>]*>廣韻</span>)?</td>'
                     r'<td><a href="entry://(.)攝">.</a> <span class="sub">([^<]*)</span></td><td class="vals">(.*?)</td><td class="vals aoj">(.*?)</td><td class="vals nsk">(.*?)</td></tr>', re.S)
    SP = re.compile(r'<span class="ov( auto)?">([^<]*)<sub>(\d+)</sub>(<span class="q">\?</span>)?</span>')
    mc = []
    for k, v in idx:
        if not k.endswith('母'): continue
        ib = re.search(r'MC initial <b>([^<]*)</b>', v).group(1)
        for m in ROW.finditer(v):
            ch, r, gy, she, fin, a, b, c = m.groups()
            f, tone = fin.rsplit(' ', 1)
            vs = [[s.group(2), g, int(s.group(3)), 1 if s.group(1) else 0, 1 if s.group(4) else 0]
                  for g, cell in enumerate((a, b, c)) for s in SP.finditer(cell)]
            row = {'c': ch, 'mc': html.unescape(r), 'gy': 1 if gy else 0, 'i': k[0], 'ib': ib, 's': she,
                   'f': re.sub(r'[XH]$', '', f), 't': tone, 'v': vs}
            if ch in via: row['via'] = via[ch]
            mc.append(row)
    with open(os.path.join(OUT, 'index.json'), 'w', encoding='utf8') as f:
        json.dump({'chars': cidx, 'words': widx, 'keys': keys, 'forms': forms, 'mc': mc, 'shard': SHARD}, f, ensure_ascii=False, separators=(',', ':'))
    print('characters %d, words %d, search keys %d, forms %d, on-gana rows %d' % (len(cidx), len(widx), len(keys), len(forms), len(mc)))


if __name__ == '__main__':
    main(sys.argv[1])

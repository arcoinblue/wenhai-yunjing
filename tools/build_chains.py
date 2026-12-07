#!/usr/bin/env python3
"""Fanqie chains for the rhyme tables: data/chains.json.

Source: Mathieu Beaudouin, The Digital Wenhai, version 1.2 "Phonology" (Zenodo, DOI 10.5281/zenodo.23956653,
CC BY 4.0): the initial and rhyme chains reconstructed from the Wenhai's fanqie, the crossings checked by hand
and the six unresolved sets. Read here from the JSON that mkpoli/tangut-input builds from the release's eight
CSVs (scripts/build_tangut_wenhai.py, MIT; it pins the SHA-256 of every file and refuses data that does not
give the release's own counts):

    python3 -I tools/build_chains.py <tangut-wenhai.json.gz> data/wenhai.json data/chains.json

Output:
  h    Wenhai position -> [initial chain, rhyme chain, 1 if the entry states its own fanqie else 0]
  ini  chain id -> {ty: 九音 class, a: anchor, n: characters, up: upper spellers, x: 1 if it crosses classes}
  rhy  chain id -> {a: anchor, n: characters, lv: Wenhai rhymes, x: 1 if it crosses rhymes, j: junctions}
  un   the unresolved sets
"""
import gzip, json, sys

src, wenhai, out = sys.argv[1:4]
D = json.load(gzip.open(src) if src.endswith('.gz') else open(src, encoding='utf-8'))
W = json.load(open(wenhai, encoding='utf-8'))
assert D['source']['version'].startswith('1.2'), D['source']['version']
st = D['stats']
assert (len(D['heads']), len(D['initial']), len(D['rhyme'])) == (st['heads'], st['initial'], st['rhyme']) == (3085, 173, 321)

h = {}
for x in D['heads']:
    h[x['pos']] = [x['initial'] or '', x['rhyme'] or '', 1 if x['stated'] else 0]
ini = {c['id']: {'ty': c['ty'], 'a': c['anchor'], 'n': c['size'], 'up': ''.join(c['uppers'] or []),
                 **({'x': 1} if c['cross'] else {})} for c in D['initial']}
rhy = {c['id']: {'a': c['anchor'], 'n': c['size'], 'lv': (c['level'] or []) + (c['other'] or []),
                 **({'x': 1} if c['cross'] else {}), **({'j': c['junctions']} if c['junctions'] else {})}
       for c in D['rhyme']}
un = [{'g': u['graph'], 'pos': u['base'], 'fq': u['fanqie'], 'm': ''.join(u['members'])} for u in D['unresolved']]

# how much of the site's Wenhai the chains reach
site = {m['pos'] for g in W['groups'].values() if not g.get('nw') for m in g['m'] if m.get('pos')}
print('heads', len(h), '| site positions', len(site), '| matched', len(site & set(h)), '| site only', sorted(site - set(h))[:12],
      '| release only', sorted(set(h) - site)[:12])
s = D['source']
json.dump({'src': {'name': s['name'], 'author': s['author'], 'version': s['version'], 'doi': s['versionDoi'],
                   'url': s['url'], 'licence': s['licence']},
           'h': h, 'ini': ini, 'rhy': rhy, 'un': un},
          open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

#!/usr/bin/env python3
"""sources.tsv → ../../data/sinitic/sources.json: the bibliography shown in a county's panel.

sources.tsv is one title per row, already placed: level county / prefecture / province and map_id
(the county feature id, the prefecture code pfc, or the province code). place_from says whether the
place is named in the title or only in the list's category heading. Titles are kept as written.
"""
import csv, json, os
here = os.path.dirname(os.path.abspath(__file__))
E, byC, byPf, byPv = [], {}, {}, {}
with open(os.path.join(here, 'sources.tsv'), encoding='utf-8', newline='') as f:
    for r in csv.DictReader(f, delimiter='\t'):
        i = len(E)
        E.append([r['title'], r['group'], r['category'], r['tag'], 1 if r['place_from'] == 'category' else 0, 1 if r['period'] == 'Historical' else 0])
        d, k = {'county': (byC, r['map_id']), 'prefecture': (byPf, r['map_id']), 'province': (byPv, r['map_id'][:2])}[r['level']]
        d.setdefault(k, []).append(i)
out = os.path.join(here, '..', '..', 'data', 'sinitic', 'sources.json')
json.dump({'cols': ['title', 'group', 'category', 'tag', 'byCategory', 'historical'], 'E': E, 'byC': byC, 'byPf': byPf, 'byPv': byPv},
          open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(E), 'titles;', len(byC), 'counties,', len(byPf), 'prefectures,', len(byPv), 'provinces')

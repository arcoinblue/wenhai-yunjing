Minority-language layer of c/sinitic.html (data/sinitic/minority.json): how plate C2-3 was built.

Source: 中国语言地图集（第2版）少数民族语言卷 (商务印书馆 2012), plate C2-3 甘肃省 青海省少数民族语言,
rendered from the scan at 200 dpi and turned upright (c23.png; the scan is not in this repository).

geo.py    the site's projection (Albers 25/47, 105°E) and the province borders from cn.topo.json
seg.py    places the scan: a cubic fit from projected coordinates to pixels, found by sliding the
          province borders of cn.topo.json onto the plate's thick purple border (co.npy, c0sc.npy);
          then picks out each legend colour as connected areas
build.py  sorts areas into languages (big = area, small = point symbol; a few by position),
          builds the dotted envelopes (a morphological closing of ~27 km) and writes the JSON

These three are the working scripts as run, with their paths and per-plate colour ranges written in;
another plate needs its own colour ranges and special cases. Known gaps on C2-3: 哈萨克语 (in the
legend, no area found) and inset A (the 1:1,000,000 enlargement is not used).

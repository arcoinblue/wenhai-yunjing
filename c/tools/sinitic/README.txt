Chinese dialects map (c/sinitic.html): how the data is built.

Source: 中国语言地图集（第2版）汉语方言卷 (商务印书馆 2012), the texts of plates B1-1 to B1-22.
lists/B1-*.txt are the county lists of those texts, transcribed by hand (with OCR as a draft):
  @片 / @小片 headings, then "province: county county(annotation) …"; annotations keep the atlas wording.
alias.json maps the atlas's 2004 county names to current ones (prefecture-qualified as 市/区 where names repeat).

Steps (work/ is untracked; put the GeoMapData_CN province/city files in work/geo/):
  python3 gaz.py         → work/national.json      all county-level units
  python3 merge.py       → work/sinitic.geojson    per-county lects, multi-lect resolution, 片 shade index
  python3 build_data.py  → ../../data/sinitic/meta.json  labels, plate extents, pocket markers
  mapshaper work/sinitic.geojson -simplify 5% keep-shapes -clean -rename-layers c \
    -o format=topojson quantization=1e5 ../../data/sinitic/cn.topo.json
ctx.topo.json (neighbouring countries, ocean, rivers, lakes, borders) is clipped from Natural Earth.
  python3 coast.py       → ../../data/sinitic/coast.json  coastline: China's from the outer county edges facing the sea,
                           Natural Earth's elsewhere (run after cn.topo.json or ctx.topo.json change)
  python3 s2t.py         → ../../data/sinitic/s2t.json    繁體 table (OpenCC s2tw + place-name corrections in OVR;
                           run after the data or the page's Chinese text changes; pip install opencc)
The minority layer is built in minority/ (see minority/README.txt); its dialect envelopes by minority/dia_env.py.

Sources in a county's panel: sources.tsv (one placed title per row: level, map_id = county id / pfc / province code)
  python3 sources.py     → ../../data/sinitic/sources.json

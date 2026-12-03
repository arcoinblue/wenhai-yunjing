Minority-language layer of c/sinitic.html (data/sinitic/minority.json): how it is built.

Source: 中国语言地图集（第2版）少数民族语言卷 (商务印书馆 2012). Each plate is rendered from the scan at
200 dpi and turned upright (the scan is not in this repository). Province plates (C2) are the base.

geo.py    the site's projection (Albers 25/47, 105°E) and the province borders from cn.topo.json
plate.py  Plate.place(): finds where a plate sits from its printed scale by sliding the province borders
          onto the plate's purple border lines, then a cubic fit; classify(): legend colours, read on a
          blurred copy so hatching counts as a tint; only inside the plate's own provinces
c2_10.py  plate C2-10 四川省: legend swatch positions, per-language boxes that cut stray matches, the
          striped 羌语 area and the point symbols (拉坞戎语, 纳西语, 倒话) -> C2-10.json
c2_3/     plate C2-3 甘肃省 青海省, done first with its own scripts (seg.py, build.py) -> c2-3.json
place_tibet.py, c2_11_c1_18.py
          plate C2-11 西藏自治区东南部 (placed with a rough centre hint) and plate C1-18, used only for
          Tibetan in the part of Tibet that C2-11 does not reach (placed from hand-read control points,
          because the automatic search failed on it) -> C2-11.json, C1-18.json
merge.py  python3 merge.py ../../../data/sinitic/minority.json c2-3.json C2-10.json C2-11.json C1-18.json
          joins the plates by language and draws the dotted envelopes (a closing of ~27 km on a 600 m grid)

The plate scripts are the working scripts as run, with paths and colour ranges written in.
Known gaps: C2-3 哈萨克语 (in the legend, no area found), inset A not used; C2-10 尔龚语 (its fill cannot be
told from the paper), 贵琼语 (not found), 羌语 only roughly (pale stripes), 嘉戎语 west of 壤塘 missing;
C2-11 义都语 (pale fill, left out), 门巴语 at 错那 and 墨脱 only in part, some point symbols missed (独龙语, 扎语).

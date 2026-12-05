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
c2_7_c2_8.py
          plates C2-7 and C2-8 云南省 A/B: A is used north of 25°N and B south of it (they overlap and use
          different colours for the same language); point symbols are told apart by colour, outline shape
          and a box around where each language is found -> C2-7.json, C2-8.json
place7.py, gen.py (with yn_lib.py)
          the remaining plates, from one table of legend positions per plate: C2-1 东北, C2-2 新疆 (placed from
          town positions), C2-4 广西, C2-5 广东 and 海南 (the 海南 panel placed from town positions only),
          C2-6 湖南 湖北 重庆 江西, C2-9 贵州, and C1-3 for 蒙古语 in 内蒙古 west of C2-1's frame.
          Matches shaped like lines (borders, rivers) are dropped.
placeF.py, fam.py
          second pass, from the family plates (C1), which draw one language by dialect: C1-22 彝语 (six 方言),
          C1-11 壮语 (北部 / 南部), C1-5 维吾尔语 (three 方言 and their mixtures; placed from town positions).
          These replace what the province plates gave for the three languages. Dialects are told by hue, so
          the hatched 土语 inside a 方言 are not separated. Province-border bands, the red province names and
          thin lines (prefecture borders, rivers) are cut out.
          fam.zang_tagger(): 卫藏 / 康 / 安多 for 藏语 from C1-25 (placed from town positions). The Tibetan
          areas stay those of the province plates; each takes the dialect at its place on C1-25, and an area
          lying across two dialects is cut along the plate's division (in merge.py).
q23.py    C1-23 羌语支语言: a language by its hue, its dialects by the direction of the hatching (level, upright or
          crossed stripes). Gives 尔龚语 and 贵琼语, and 羌语, 嘉戎语, 尔苏语 with dialects; 木雅语 is left to C2-10.
m16.py    C1-16 苗语 (湘西 / 黔东 / 川黔滇 by hue; south of 25°N in 云南 the province plate is kept and taken as
          川黔滇方言) and C1-26 南亚语系语言 (佤语 and 布朗语 areas; their dialects are not separated).
          merge.py also works out the colours (a band of hues per family, set apart from neighbours).
merge.py  python3 merge.py ../../../data/sinitic/minority.json c2-3.json C2-10.json C2-11.json C1-18.json C2-7.json C2-8.json C2-1.json C1-3.json C2-2.json C2-4.json C2-5.json C2-6.json C2-9.json C1-22.json C1-11.json C1-5.json C1-23.json C1-16.json C1-26.json
          joins the plates by language and draws the dotted envelopes (a closing of ~27 km on a 600 m grid)
dia_env.py  python3 dia_env.py ../../../data/sinitic/minority.json   (after merge.py)
          one envelope per dialect (denv) for the languages drawn by dialect, the same closing around that dialect's
          areas only; point symbols carry no dialect and are left out

The plate scripts are the working scripts as run, with paths and colour ranges written in.
Known gaps: C2-3 哈萨克语 (in the legend, no area found), inset A not used; C2-10 尔龚语 (its fill cannot be
told from the paper), 贵琼语 (not found), 羌语 only roughly (pale stripes), 嘉戎语 west of 壤塘 missing;
C2-11 义都语 (pale fill, left out), 门巴语 at 错那 and 墨脱 only in part, some point symbols missed (独龙语, 扎语).
C2-7/C2-8: pale fills are caught only in part (彝语 and 佤语 south of 25°N, 苗语, 壮语 as one rough block); not found: 布央语 areas,
拉基语, 普标语, 克蔑语, 布芒语, 仙岛语 (pale symbols); symbols of other languages may be miscounted.
Last seven plates: 维吾尔语 almost entirely missing and 蒙古语 in 新疆 missing (pale stipple); 壮语 in 广西 not drawn at all (its fill is the
paper colour); 瑶语 in 海南 missing; 水语 symbols dropped (too many false matches); 京语 and 布央语 in 广西, 仡佬语 in 广西, 俫语 not found;
insets (东兴, 江西) not used; 佯僙语 separated from 彝语 in 贵州 by a box around 平塘.

Point symbols, second look
--------------------------
Every plate with point symbols was viewed enlarged with the first-pass symbols drawn on it (symview.py).
  sym.py      legend positions of the symbols per plate; put() writes points into a plate file
  symcol.py   colour-and-shape finder: fill colour from the legend, blobs of symbol size, shape by overlap with an ideal
              square / circle / diamond / triangle; kinds that share a colour compete for a blob
  symfix.py   C2-11 (西藏, read by eye) and C2-1 (东北, colour rules + corrections by eye)
  symyn.py    C2-7, C2-8 (云南): finder, each language kept inside its district, a few added by eye
  symrest.py  C2-2 (新疆), C2-9 (贵州): finder + corrections; C2-4 (广西): white symbols, read by eye
C2-3, C2-5 and C2-10 were right as first read. Still open: a handful of 德昂语 and 纳西语 symbols that touch each other,
and anything a plate prints as a pale symbol on a pale area.

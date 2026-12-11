# Web韻圖 〜文海〜

Yunjing-style (韻鏡) rhyme tables of the Tangut rhyme dictionary *Wenhai* (文海), with Gong Hwang-cherng's reconstructions and Marc Miyake's *Tangut Database* ver. 4.0 (2019).

Wenhai entries and the MB reconstruction come from Mathieu Beaudouin, *The Digital Wenhai: A Unicode-Compliant
Dataset of the Backbone of Tangut Linguistics and Philology* (Zenodo). Character meanings (English / Chinese):
*Tangut characters by group* v2.0.

**Site:** https://mjun-xoj.com/

- 39 charts, ordered by 攝; each chart has four sections: 平開 (tone 1, no -w-), 平合 (tone 1, -w-),
  上開 (tone 2, no -w-), 上合 (tone 2, -w-), each with three 等 rows set by GHC's medials (一: no i/j, 二: -i-, 三: -j-).
- Columns follow the nine Tangut initial classes (九音), labelled with their Tangut names.
- Each cell shows one 小韻 (first in Wenhai order). Click a cell to see every 小韻 placed there, with
  fanqie, GHC / MB / Miyake readings, and every member character with its meaning (English or Chinese),
  Li Fanwen number and Wenhai position.
- Click a Wenhai position (e.g. `93.121`) to open that page of the Wenhai: transcription on the left, facsimile
  half-folio on the right, with zoom, pan and page turning. Images: `pages/<folio>-<side>.jpg` (e.g. `05-1`, `M02-1`).
- Click a row roundel for rhyme details. Search by character, reading, Li Fanwen number or Wenhai position.
- **Fanqie chains**: each 小韻 names its initial chain and its rhyme chain (the characters tied together by their upper
  or lower spellers). A chain opens with all its 小韻, their spellers and the initials or GHC finals they are given
  here, and its cells are dotted in the charts; chains that cross 同音 classes or rhymes are marked. A speller in a
  fanqie leads to its own 小韻. From Mathieu Beaudouin, *The Digital Wenhai*, version 1.2: Phonology (Zenodo,
  DOI 10.5281/zenodo.23956653, CC BY 4.0): 173 initial and 321 rhyme chains over all 3,085 head positions.
  Link: `tables.html#k=<chain>` (e.g. `I-07`, `R-087`).
- Links are shareable: `tables.html#c=<chart>&s=<section>-<grade>-<initial>` (older links to the site root with the same
  `#c=…` are forwarded to `tables.html`).
- **Rhyme reconstructions** (`rhymes.html`): the 105 rhymes laid out by 攝, lax ~ tense ~ rhotic (the site author's
  table), with GHC and Beaudouin (2023) shown by default and Gong Xun, Gong Xun 2020, Miyake (2006), Arakawa (2006),
  Nishida (1964), Sofronov (1968, two stages) and the Tibetan / Sanskrit transcriptions as options. GHC, GX and Miyake
  follow the site author's table; everything else is from Mathieu Beaudouin, *Grammaire du tangoute. Phonologie et
  morphologie* (thèse, INALCO, 2023), “Reconstruction des rimes du tangoute”. Click a rhyme number for every reading,
  Beaudouin's analysis (initial, medial, phonation), and the chart and row in the rhyme tables. Links: `rhymes.html#r=<rhyme>`.

- **Syllabary** (`syllabary.html`, provisional): one character for each syllable of the rhyme tables, as a start
  towards a syllabary in the manner of the Yi script. A syllable is the 小韻 (Wenhai and not) that share a GHC final,
  等 and initial column once tone and vowel length are set aside; 1,274 of them, in 155 rows (GHC finals by 等, sorted
  by 攝) in four sections: plain, tense, rhotic, nasal. Each cell shows the character commonest in the texts (one
  syllable per character where possible), with marks for the tones that occur (1, 2 or both) and for a long
  counterpart (or long only); a click lists every character of the syllable with its count (the runners-up) and
  links to its cells in the rhyme tables. Links: `syllabary.html#c=<character>`, `#s=<section>`, `#q=<search>`.
  Data built by `tools/build_syllabary.py` from `data/wenhai.json` and `data/freq.json`.

- **Radical code practice** (`practice.html`): a Tangut character is shown and you type its radical code
  (Alan Downes's recursive radical method, top left to bottom right; hyphens optional), with a clickable radical
  table, hints, a score and a list of missed characters to practise again. Options: all characters, Wenhai
  characters only or the 300 / 1,000 commonest in the texts (see Write), code length, and accepting *reduced* radicals (a radical from the same group counts, for codes
  of two or more radicals; groups as on the dictionary site).
- **Write Tangut** (`write.html`): build sentences by radical code (with the radical table; reduced search
  optional), GHC reading, English / Chinese meaning, or pasted Tangut text (split into dictionary words). Each word
  shows its reading (GHC, GX, Miyake or MB) and gloss; the Tangut, reading and gloss lines can be copied. Named
  drafts are kept in the browser. A **Write / Parse** switch turns the page into a parser: pasted Tangut text is split
  into dictionary words (longest first, or one character at a time), each word with its characters, readings and
  meanings beneath it. Click a word or character for all its readings, its Wenhai position (opens the page scan in the
  rhyme tables, `tables.html#pos=<position>`) and rhyme-table cell, its radical code with the radical pictures, each
  part of the code with the other characters that contain it, characters with the same code, and the dictionary words
  that contain it, its **structure** (the character as a tree of components after BabelStone Tangut IDS, with the
  other characters that share each component or each arrangement of components) and where it stands **in the texts**
  (count, rank, and the lines themselves; a line can be parsed in turn). *A text…* loads a passage of one of the
  texts. The split can be changed (split a word, join with a neighbour, or pick another dictionary word that
  covers a character), sent to the writer as a new draft, or shared as a link (`write.html#p=<text>`).
  **Verbs** (`tg-verb.js`, option *group verbs*): a verb root with the prefixes and suffixes of the Tangut verbal
  template becomes one block with a morpheme-by-morpheme gloss (`PFV:IN-compose-CAUS`): the series-1 and series-2
  orientation preverbs, negation (`NEG`, `NEG.PFV`, `NEG.MOD`, `PROHIB`), modals (`EXP`, `CONC`, `PROB`), the person
  indexes, `FUT`, `IFR` and `TESTIM`, the causative and a following light verb, after Mathieu Beaudouin, *Grammar of
  Tangut* (*Grammaire du tangoute*, 2023), ch. 21 (table 21.1) and ch. 23–27. Ambiguous characters (𗧓 “I” / 1SG,
  𘙌 preverb / 1DU, 𗉘 “this” / EXP, 𘓁 “also” / CONC, 𗈪 “one” / PFV:UP) are only read as affixes where the template
  allows it. On the grammar's own glossed examples (358 sentences) about 90% of the blocks match its analysis and
  about 88% of its verb complexes are found. Click a verb for its morphemes; split it up, or make a verb from a word.
  Copulas and existential verbs (𘟂 COP, 𗿷 EX.V …) count as verbs on their own, and the auxiliaries 𗩱 “can”,
  𗧠 “want” join the verb before its person suffix.
  **Enclitics** (`tg-gram.js`, option *attach enclitics*): case markers (ERG, GEN/ANTIERG, ASSC, TERM, INS, COMP, REF,
  CAUS), the locatives LOC SUPE SUBE INTESS DIR, TIME[ᴀ]/[ʙ], TOP, the plural, the nominalisers NMLS:A NMLS:N.A
  NMLS:LOC and the sentence-final EXCLAM, INTRG.RTH, HYP lean on the word before them (a dotted rule:
  `person-PL=ERG`, `PFV-V=NMLS:A=TOP`); APPROX, OVER and ORDN only after a numeral, HYP only after a verb. Which ones
  attach follows the grammar's own glossing: 𗗙 =·jij¹ in 54 of 56 examples, but the postpositions 𗅁 ·u², 𗅉, 𘇂 and
  the indefinite 𗖌 stand apart, so they keep their own block with their label. Pronouns, demonstratives,
  interrogatives, quantifiers, conjunctions and numerals are listed too: the details panel gives what the grammar says
  of each, with the section. On the grammar's examples 94% of the attached enclitics match its glossing.

- **The texts** (`data/corpus.json`, `data/freq.json`): 14 Tangut texts under free licences, 2,060 lines and 37,313
  characters: twelve from Wikisource (CC BY-SA 4.0, Wikisource contributors), two from the Mi Corpus Annotation Group
  (CC BY 4.0) and chapter 2 of Solonin & Arakawa's *Bodhicaryāvatāra in Tangut Translation* (2024, CC BY 4.0), as
  assembled by [mkpoli/tangut-input](https://github.com/mkpoli/tangut-input); `data/corpus.json` as a whole is
  CC BY-SA 4.0. That project's Lausanne Corpus texts are left out (no licence; its permission is not ours). The counts
  order equally good search results, set the candidate weights of the Rime schemas (`ime/`) and define the practice
  pools; they come mostly from Buddhist texts and maxims.

- **Cognates** (`cognates.html`, provisional: matched automatically, not checked by hand): the Tangut words of two
  cognate databases beside the words judged cognate with them: Lai & List (2023), *Lexical data for the historical
  comparison of Rgyalrongic languages* (22 languages, cognates marked morpheme by morpheme), and Sagart, Jacques, Lai &
  List (2019), *Sino-Tibetan Database of Lexical Cognates* (50 languages); both CC BY 4.0. Neither names the Tangut
  character, so a word is matched by its reading and then its gloss: one character, several homophones, "gloss
  differs" (the reading is in the dictionary but the gloss is worded differently: every character with the reading is
  shown and marked uncertain) or "reading not found". Click a character for its cognates, the Rgyalrongic ones by
  branch and the wider family folded under them. Links: `cognates.html#ch=<character>`, `#q=<search>`. Data built by
  `tools/build_cognates.py` from the two CLDF datasets (`lexibank/lairgyalrong`, `lexibank/sagartst`); it also
  writes a review sheet of every word that is not a clean match.
- **Era names** (`eras.html`): the era names (年號) of China, Japan, Korea, Vietnam and their neighbours (柔然, 高昌,
  于闐, 吐蕃, 渤海, 南詔, 大理…), rival claimants and rebels, and years counted by reign, on one zoomable timeline packed by
  region, with a year view (every era in use in a year, or the lunar date of a given day in each calendar) and a
  sortable list with CSV download. Search takes an era name in traditional, simplified or Japanese characters, pinyin,
  kana or hangul, a ruler or state, an era year (`建武3`, `光緒甲午`), a year (`-140` = 141 BCE) or a date
  (`1868-10-23`). The panel of an era gives its dates, 元年, readings, Tangut spelling (from the Tangut dictionary, with
  a link to Write; for Western Xia eras also what attests it: a dated text or a coin legend,
  `tools/eras/src/tangut_attested.tsv`), other eras of the same name, and its calendar year by year and month by month.
  Chinese, Japanese and Korean eras and their lunar months (to the day) are from the DILA Time Authority Database
  (CC BY-SA 3.0); Vietnam and what DILA lacks are from the Chinese Wikipedia lists (CC BY-SA 4.0), dated by the
  Chinese calendar; Shang/Zhou reign years, the Nihon shoki reigns before 593 and kana readings are from the site
  author's sheet 年號. Data built by `tools/eras/build_eras.py` (`data/eras.json`, `data/eracal.json`); the workflow
  *Sync era names* rebuilds it daily with the corrections in the sheet's *era fixes* tab (key, field, value).
  Links: `eras.html#e=<key>`, `#v=year&y=<year>`, `#v=year&d=<YYYY-MM-DD>`, `#q=<search>`.

- Tangut font switch: Noto Serif Tangut and BabelStone Tangut Wenhai (both bundled, SIL OFL), and Tangut Yinchuan,
  which is not redistributable and is used only if installed or loaded from the reader's own file (kept in their browser).

- Options: **Wenhai characters only** (on by default). Off adds the characters not in the Wenhai (2,867 from
  *Tangut characters by group* v2.0), placed by Miyake's rhyme, tone and initial with the 等 and -w- from GHC (a GHC ꞏw- goes under ꞏ, not w), and grouped
  as homophones by Miyake reading. **Rows**: tone → 等 (default) or 等 → tone (three 等 groups of four sections).

## Files
- `index.html`: the main page, linking to every side A page
- `site.css`: shared base for every page (colours, type, header, controls); each page adds its own stylesheet
- `shell.js`: on pages with a controls column, folds everything after the title and search box into an "Options" fold on phones
- `maps.css`, `mapsearch.js`: the frame shared by the three area maps (Languages of Japan*, the Tibetosphere, the Sinosphere*): controls | map | details, the zoom buttons, tooltip, search results list and the details panel's title, path line and sections
- `tables.html`, `tables.css`, `app.js`: the rhyme tables
- `data/wenhai.json`: generated data (charts, 小韻, members, rhymes)
- `rhymes.html`, `rhymes.css`, `rhymes.js`, `data/rhymes.json`: the rhyme reconstructions page and its data
- `practice.html`, `practice.js`, `write.html`, `write.js`, `tg-common.js`, `tg.css`: the practice and writing pages
- `data/tangut.json`: all 6,175 characters and 18,042 words of the Tangut Character Dictionary v2.2 (readings, meanings,
  radical codes, Wenhai positions; MB readings from the Digital Wenhai), the 176 radicals and the reduced groups;
  `img/rad/*.png`: the radical pictures from the same dictionary (the pages load them as one sprite, `img/rad.png` + `img/rad.css`, built by `tools/build_rad_sprite.py`)
- `data/chains.json`: the fanqie chains (`tools/build_chains.py`); `data/ids.json`: the IDS of 6,135 characters
  (`tools/build_ids.py`; BabelStone Tangut IDS by Andrew West, public domain); `data/corpus.json`, `data/freq.json`:
  the texts and the counts (`tools/build_corpus.py`). Each of the three scripts reads a file of
  [mkpoli/tangut-input](https://github.com/mkpoli/tangut-input) (its code is MIT; the data keep their own licences,
  named above) and says which in its first lines.
- `cognates.html`, `cognates.css`, `cognates.js`, `data/cognates.json`: the cognates page (provisional) and its data, built by `tools/build_cognates.py`
- `syllabary.html`, `syllabary.css`, `syllabary.js`, `data/syllabary.json`: the syllabary page (provisional) and its data, built by `tools/build_syllabary.py`
- `transcription.html`, `transcription.css`, `transcription.js`, `data/transcription.json`: the Chinese transcription page (provisional) and its data, built by
  `tools/build_transcription.py` from the dictionary glosses and the Menggu Ziyun (`tools/menggu-ziyun/`, nk2028/menggu-ziyun-data, MIT)
- `pages/`: Wenhai page images, one per folio side (2400 px, grayscale); sides with no surviving text have none
- `fonts.js`: Tangut font switch
- `img/logo.svg`, `img/favicon.svg`, `img/favicon.png`, `img/apple-touch-icon.png`: the site's mark, based on Tangut characters. Logo design: 유제. It is the tab icon, the mark before the name in every header, and the seal in the home page's colophon
- `fonts/WenhaiSerif-*.woff2`: Latin, IPA and Cyrillic text face, a subset of Charis 7.000 by SIL Global, renamed as the SIL Open Font License requires for modified versions (see `fonts/Charis-OFL.txt`)
- `fonts/WenhaiGentle-*.woff2`, `fonts/WenhaiSans-*.woff2`: the other text faces of the Display menu, subsets (same characters) of Gentium Plus 6.101 and Andika 6.101 by SIL International, renamed as the SIL Open Font License requires for modified versions (see `fonts/GentiumPlus-OFL.txt`, `fonts/Andika-OFL.txt`)
- `display.js`: the Display settings shared by every page: text size (three steps), and the Latin/IPA, Han and Japanese fonts. Han and Japanese web fonts are loaded from Google Fonts, and only when a reader chooses one; the default is the system font. The choice is kept in the browser (`wyj-display`).
- `fonts/NotoSerifTangut.woff2`: Noto Serif Tangut, all Tangut characters (SIL Open Font License 1.1)
- `fonts/BabelStoneTangutWenhai.ttf`: BabelStone Tangut Wenhai v1.002 by Andrew West, unmodified (SIL Open Font License 1.1, see `fonts/BabelStoneTangutWenhai-OFL.txt`)

## xoj mjun (`b/`): the Ryukyuan side, and the dialects of Japan

The 文海 slip on the home page turns over on hover and opens **xoj mjun** (`b/`), the site's other side for the
Ryukyuan languages; its own slip (海文) leads back.

- **Kana notation, sheet** (`b/kana/sheet.html`): every mora of the notation in one table by two criteria chosen from
  onset, onset series, glide, vowel and vowel type; the criteria left over are filters. Data `b/kana/sheet.json`, built
  by `tools/build_kana_sheet.py` from the consonant pages `b/kana/NN.html`. Link: `sheet.html#r=onset&c=vowel&glide=1`.
- **Kana notation, keyboard** (`b/kana/keyboard.html`): type the dictionary's roma and get its kana (longest match over
  the inventory; a repeated vowel is ー, a doubled consonant ッ, `"` `^` `~` after a vowel mark it, a backtick takes the next
  spelling of the same roma), or paste kana to read it as roma and IPA; on-screen keys for every mora. Uses `sheet.json`.
- **Noun accent groups** (`b/accent.html`): for each lect, the accent groups of nouns of up to 3 syllables and
  4 morae by word length (σ × μ), every noun in each group with its series tag (A / B / C, from UniCog and 類別語彙),
  and the guess of which series are merged or kept apart, overall and per proto shape. From 琉球諸語語彙集成（二次付き）3.7;
  sources with fewer than 100 nouns are left out. Views: **Sources** (the guess for every source), **Map** (lects
  coloured by system or by one pair's verdict; approximate points from `tools/ryukyu_places.tsv`; coastlines from
  Global Map Japan 1:1,000,000, GSI), **Find a noun** (kana, romanization or gloss across all lects; a row opens the
  word in its group). Links: `b/accent.html#l=<lect>&s=<source>&len=<σ>-<μ>`, `#view=map`, `#view=find&q=…`.
- Since 2026-12-04 the analysis matches a noun to a proto form only when the gloss agrees in meaning, marks distinctions
  that rest on word length alone (*by length* on Kakeroma, Tokunoshima and Okinawa; *length only*, one step down,
  elsewhere; de Boer 2010, 9.4.2), and notes reflexes of one series that depend on the sounds of the word.
- Data: `b/data/accent/` built by `tools/build_accent.py` from the analysis HTML (琉球諸語_名詞アクセント系列対応_3_7.html);
  `b/data/ryukyu-land.json` by `tools/build_ryukyu_map.py`.
- **Accent classes** (`b/classes.html`): Martin's word classes (類別語彙) and their reflexes in Myōgi-shō, Tōkyō, Kyōto,
  Kōchi and Kagoshima, drawn as pitch contours. Views: a **class grid** per word length (the regular reflex of each class
  and the share of its words that have it; 4-mora classes as counts only) with the **mergers** it implies; a **class
  page** (every pattern per lect and every word, exceptions shaded); **Compounds 2+2** (by the classes of the two
  nouns); **Find a word**; **Shape of the word** (`#view=shape`). Links: `b/classes.html#len=<n>`,
  `#c=<class>&l=<Tk|Kt|Kc|Kg>`, `#view=cmp&a=<class>&b=<class>`, `#view=find&q=…`.
- Shape of the word: a word whose present shape does not allow the regular reflex is not an exception when it has the
  pattern expected instead. Two Tōkyō rules (`RULES` in `tools/build_classes.py`, after de Boer 2010, 0.6.1): the
  accent leaves the second half of a long syllable (kai 2.3 HL-L, sakai 3.4 LHL-L) and a devoiced first mora (hitotu
  3.7b LHL-L). Each reflex has a state: regular, regular for the shape, variants with one regular, not regular, or
  another length than the class (left out of the counts). The view also screens other shapes for effects not
  accounted for.
- Kyōto: HHL counts as the older form of regular HLL; cells where Umegaki [U] and Hirayama [H] differ are shown
  per source, with the regular share according to each. Classes defined by the reflex they are scored on (3.5a/b and
  3.7a/b in Tōkyō, 2.5 in Kyōto) are marked *by def.*
- Kōchi (平山輝男・上野智子 2020『高知県のことば』): not in the sheet. `tools/build_kochi.py` turns the Kōchi word
  list (.xlsx) into `tools/kochi_classes.tsv` (words of Martin's list with the same kana and agreeing kanji; prenasal
  ン is not a mora), which `tools/build_classes.py --kochi` adds as the Kc column. Its regular reflexes are `KC_REG`
  in `tools/build_classes.py`.
- Data: `b/data/classes/` built by `tools/build_classes.py` from an .xlsx download of the MartinCorrected_final sheet
  (tabs '1-4 filtered', '1-4 compounds 2+2', '1-4', and 'Class reflexes', whose green and yellow reflex cells mark
  the regular reflexes and the classes whose regular reflex is unknown). Rebuild after changing the sheet, and bump
  `DV` in `b/classes.js`. `--from-json b/data/classes` redoes the analysis from the built data without the sheet.
- **Tone shifts** (`b/tones.html`, provisional): the mainland Japanese tone systems side by side at one of 13 moments,
  after Part I of de Boer 2010, *The historical development of Japanese tone*. One table in circle notation; a column
  spans the systems that have not split off from it yet (Kagoshima, Gairin, Chūrin, Nairin, Noto, Tarui, Kyōto, Kōchi).
  Cells changed at the moment are tinted, merged classes are marked. The data are written by hand in `b/tones.js`
  (`S` states, `M` moments); some cells are worked out from the book's rules (see the page's About). Link:
  `b/tones.html#m=<1-13>`.
- **Villages and yadui** (`b/villages.html`): the villages (村) of each 間切 of Okinawa, Miyako and Yaeyama on a map,
  with their Shuri names and accent marks (沖縄語辞典) and, for Okinawa, the kind of settlement (The Linguistic Atlas
  of the Pacific Area): old villages, yadui (屋取), dependent yadui (joined to their village), recent villages and old
  villages that took in yadui. Colour by kind, by 間切, by the share of yadui in each 間切, or by the accent of the name;
  search by kanji, kana or Shuri form; a 間切 opens its villages in a table. The 間切 areas are Voronoi cells of the
  villages clipped to the coast, not historical boundaries. Amami to Yoron is listed by municipality (奄美市 split into
  名瀬, 笠利町 and 住用町): today's 大字, older settlements that are not 大字, and newer towns, each once, with the kana
  from Japan Post, today's address unit and the 正保琉球国絵図 (1649) entry where there is one.
  Links: `b/villages.html#m=<間切 or municipality>&q=…&by=<kind|magiri|share|acc>`.
- Data: `b/data/villages.json` built by `tools/build_villages.py` from `tools/villages_sheet7.tsv` (Sheet7 of the Google
  sheet "index", with the positions added to it: today's 大字/町丁目 points from geolonia japanese-addresses, GSI place
  names, or set by hand), `tools/villages_islands.tsv` (its 有人島 index) and `tools/villages_amami.tsv` (Amami to Yoron:
  Sheet8's list plus the 大字 and postal 町域 it lacks; kana from KEN_ALL; geolonia and GSI positions), with the
  coastline from 国土数値情報 N03 for Okinawa and Kagoshima (simplified, smartnews-smri/japan-topography):
  `python3 -I tools/build_villages.py N03-21_47_210101.json N03-21_46_210101.json b/data/villages.json`.
  Rows marked "leave out" are not drawn. Rebuild after changing the
  sheet, and bump `DV` in `b/villages.js`.

- **Languages of Japan\*** (`b/dialects.html`; \*without Ryukyuan), formerly *Dialect areas of Japan*. A Language switch
  shows the Japonic dialect areas, the Ainu layer or both. **Ainu**: the site author's Ainu bibliography (Google sheet,
  tab Sheet6; place names as in its `ainu` tab), each work placed by the places named in its title, series or volume.
  A place is a dot on the present-day municipality it lies in (several places can share one dot; size = number of
  works); 沙流 (沙流郡) and 十勝 are dashed outlines; 樺太 and 千島 are two fixed insets (Natural Earth 1:10m land);
  北海道, 道南, 道東, 石狩 and the works with no place are in the sidebar. Data: `b/data/dialects/ainu.json`, from
  `tools/dialects/ainu/` (`sheet6.tsv`, a TSV export of the sheet; `places.json`, where each place goes):
  `python3 -I tools/dialects/ainu/build.py tools/dialects/ainu land10.geojson b/data/dialects/areas.topo.json
  b/data/dialects/ainu.json` (how to get `land10.geojson` is in the script). Links add `&l=<ainu|both>` and
  `&p=<m:municipality|r:region|i:island|g>`.
- **Japonic dialect areas** (`b/dialects.html`, Language: Japonic): the sub-dialect areas of 方言文法研究会『日本列島方言区画図』 (four
  sheets) redrawn on present-day municipal boundaries, without Ryūkyū and Amami. Dialect lines are the ink, heavier for
  higher ranks (East / West / Kyūshū, dialect group, sub-group, groups inside a prefecture, areas; the ranks above the
  areas follow 東條操's scheme); prefecture boundaries are a pale band underneath. Click an area for its place in the
  scheme, its municipalities and its **sources**: the works of the site author's 方言文献目録 sheets whose 都道府県
  column places them in that prefecture, put on the area when the place columns or the title name one of its
  municipalities, 郡, old provinces or regions, and otherwise listed for the whole prefecture (filter by placement,
  dictionaries, accent, field or text). Colour by sub-group, group, East / West / Kyūshū or number of sources; find a
  municipality. Links: `b/dialects.html#a=<prefecture>:<area>&by=<L2|L1|L0|src>`.
- **Man’yōgana** (`b/manyogana.html`): every use of a character as a phonogram (on-gana or kun-gana) in the
  Oxford-NINJAL Corpus of Old Japanese, in three tabs. **Characters**: all 1,220 characters by number of uses; a
  character opens its page (on-gana and kun-gana values, the Middle and Old Chinese readings, the words written with
  it and up to ten lines for each, with 東歌·防人歌 and 日本書紀 apart), and a syllable in the corpus romanization
  (`ku`, `kwi`) lists the characters that write it. **Words**: the 3,283 words with a phonetic spelling, found by
  lemma, inflected form, English gloss or lemma ID, each with its table of spellings. **Middle Chinese**: the on-gana
  only, as tables of square one-character cells: each Old Japanese syllable (a i e u o, kō before otsu) against the
  16 攝 (those with no -m -n -ng -p -t -k first) or the 37 initials, the finals of one 攝 against the Old Japanese
  vowels, and the initials against the consonants; a cell shows its most-used character and opens the list of all its
  characters with their readings and counts. The texts counted (main, 東歌·防人歌, 日本書紀), uncertain alignments,
  single uses and values outside Vovin's chart are switches. Data: `b/data/manyogana/`, built by
  `tools/build_manyogana.py` from the project's ONCOJ man'yōgana dictionary (MDX; alignment corrections of
  2026-12-08); alignment of character and syllable is automatic and uncertain matches are marked `?`. Sources: NINJAL
  (2021) *Oxford-NINJAL Corpus of Old Japanese* (CC BY 4.0); Vovin (2021) *Man’yōshū Book 16*, chart 2; Baxter &
  Sagart (2014); Guangyun readings through TshetUinh.js; Kupchik (2023) *Azuma Old Japanese*. Links:
  `b/manyogana.html#c=<character>`, `#w=<word, form or lemma ID>`, `#m=<grid|finals|initials>[&s=<攝>]`.
- Data: `b/data/dialects/` (`areas.topo.json`, `meta.json`, `sources.json`). The areas were built with
  `tools/dialects/` (`georef.py`, `field.py`: fit each source sheet to N03 2021 municipalities; `pipeline.py`,
  `assign.py`, `build.py`: segment the sheet, label areas from `cfg/seeds_*.json`, assign municipalities by majority and
  trace lines that cut a municipality; overrides in `cfg/buildcfg.json`; ranks in `hier.py`). The scripts expect the
  source sheets as page images and are kept for reference, not as a one-command build. `sources.py` rebuilds
  `sources.json` from the sheet exported as xlsx: `python3 tools/dialects/sources.py <xlsx> b/data/dialects/meta.json
  <N03 municipalities geojson> b/data/dialects/sources.json`; its alias table (old provinces and regions per prefecture)
  is where to correct a placement. Bump `DV` in `b/dialects.js` after a rebuild.
  When a row names both a municipality and a province or region, the municipality decides the area. The works from 2004
  on (about 2,500) were collected from CiNii Research and added to the sheets in the same columns.

## Side C (`c/`)

Work in progress, kept out of search engines (`noindex`, `robots.txt`); not documented here.

`c/charts.html` (Random charts) shows `c/data/charts.json`, which `.github/workflows/charts-sync.yml` rewrites every hour
from a Google Sheet with `c/tools/charts_sync.py` (the sheet must be shared “anyone with the link”; run the workflow by
hand from the Actions tab to sync at once).

# Web韻圖 〜文海〜

Yunjing-style (韻鏡) rhyme tables of the Tangut rhyme dictionary *Wenhai* (文海), with Gong Hwang-cherng's reconstructions and Marc Miyake's *Tangut Database* ver. 4.0 (2019).

Wenhai entries and the MB reconstruction come from Mathieu Beaudouin, *The Digital Wenhai: A Unicode-Compliant
Dataset of the Backbone of Tangut Linguistics and Philology* (Zenodo). Character meanings (English / Chinese):
*Tangut characters by group* v2.0.

**Site:** https://arcoinblue.github.io/wenhai-yunjing/

- 39 charts, ordered by 攝; each chart has four sections: 平開 (tone 1, no -w-), 平合 (tone 1, -w-),
  上開 (tone 2, no -w-), 上合 (tone 2, -w-), each with three 等 rows set by GHC's medials (一: no i/j, 二: -i-, 三: -j-).
- Columns follow the nine Tangut initial classes (九音), labelled with their Tangut names.
- Each cell shows one 小韻 (first in Wenhai order). Click a cell to see every 小韻 placed there, with
  fanqie, GHC / MB / Miyake readings, and every member character with its meaning (English or Chinese),
  Li Fanwen number and Wenhai position.
- Click a Wenhai position (e.g. `93.121`) to open that page of the Wenhai: transcription on the left, facsimile
  half-folio on the right, with zoom, pan and page turning. Images: `pages/<folio>-<side>.jpg` (e.g. `05-1`, `M02-1`).
- Click a row roundel for rhyme details. Search by character, reading, Li Fanwen number or Wenhai position.
- Links are shareable: `tables.html#c=<chart>&s=<section>-<grade>-<initial>` (older links to the site root with the same
  `#c=…` are forwarded to `tables.html`).
- **Verb stem pairs** (`pairs.html`): every character marked [ᴀ] or [ʙ] in *Tangut characters by group* v2.0, paired
  stem A ~ stem B and grouped by how the GHC final alternates (or listed by meaning), with GHC / MB / Miyake readings,
  English / Chinese meanings and the Wenhai position where the character is in the Wenhai. MB is blank for characters
  the Digital Wenhai does not have; tentative pairs are marked, and forms with no partner are listed at the end.

- **Rhyme reconstructions** (`rhymes.html`): the 105 rhymes laid out by 攝, lax ~ tense ~ rhotic (the site author's
  table), with GHC and Beaudouin (2023) shown by default and Gong Xun, Gong Xun 2020, Miyake (2006), Arakawa (2006),
  Nishida (1964), Sofronov (1968, two stages) and the Tibetan / Sanskrit transcriptions as options. GHC, GX and Miyake
  follow the site author's table; everything else is from Mathieu Beaudouin, *Grammaire du tangoute. Phonologie et
  morphologie* (thèse, INALCO, 2023), “Reconstruction des rimes du tangoute”. Click a rhyme number for every reading,
  Beaudouin's analysis (initial, medial, phonation), and the chart and row in the rhyme tables. Links: `rhymes.html#r=<rhyme>`.

- **Radical code practice** (`practice.html`): a Tangut character is shown and you type its radical code
  (Alan Downes's recursive radical method, top left to bottom right; hyphens optional), with a clickable radical
  table, hints, a score and a list of missed characters to practise again. Options: all characters or Wenhai
  characters only, code length, and accepting *reduced* radicals (a radical from the same group counts, for codes
  of two or more radicals; groups as on the dictionary site).
- **Write Tangut** (`write.html`): build sentences by radical code (with the radical table; reduced search
  optional), GHC reading, English / Chinese meaning, or pasted Tangut text (split into dictionary words). Each word
  shows its reading (GHC, GX, Miyake or MB) and gloss; the Tangut, reading and gloss lines can be copied. Named
  drafts are kept in the browser. A **Write / Parse** switch turns the page into a parser: pasted Tangut text is split
  into dictionary words (longest first, or one character at a time), each word with its characters, readings and
  meanings beneath it. Click a word or character for all its readings, its Wenhai position (opens the page scan in the
  rhyme tables, `tables.html#pos=<position>`) and rhyme-table cell, its radical code with the radical pictures, each
  part of the code with the other characters that contain it, characters with the same code, and the dictionary words
  that contain it. The split can be changed (split a word, join with a neighbour, or pick another dictionary word that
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

- **Character groups** (`groups.html`, provisional: generated automatically, not checked by hand): characters grouped by (1) sound, (2) character and (3) meaning. Sound is a
  gate after Gong Hwang-cherng's *Phonological Alternations in Tangut* (1988): the same initial, or voiced ~ voiceless
  aspirated, or unaspirated ~ aspirated; the same rhyme, or a change of grade, length or cycle (lax ~ tense ~ rhotic)
  within one 攝, or a change of 攝 found in Gong's examples (`tools/gong1988.json`: the rhyme numbers of his 286
  examples) or the verb stem pairs; tone and -w- may differ. Character: shared runs of radicals inside the blocks of Downes's codes, weighted
  by rarity. Meaning, by levels of evidence: the same English sense, a WordNet synonym, the same Chinese word (glosses
  segmented with jieba) or a synonym compound among the dictionary's words; a WordNet broader/narrower term or close
  ConceptNet Numberbatch 17.06 embeddings only when the Chinese glosses or the compounds agree; embeddings alone never
  make a link; later senses and long glosses count less. Groups are arranged by their main alternation (Gong's order:
  initials, medials, finals, tones; homophone-only groups apart) and rated by their weakest link. Grouped by sound → meaning →
  character by default (meaning required, shared radical runs raise the score), or all three required, or sound +
  character, with every link shown, and a view of all links of one
  character (`groups.html#ch=<character>`). Data built by `tools/build_groups.py`.

- Tangut font switch: Noto Serif Tangut and BabelStone Tangut Wenhai (both bundled, SIL OFL), and Tangut Yinchuan,
  which is not redistributable and is used only if installed or loaded from the reader's own file (kept in their browser).

- Options: **Wenhai characters only** (on by default). Off adds the characters not in the Wenhai (2,867 from
  *Tangut characters by group* v2.0), placed by Miyake's rhyme, tone, -w- and initial with the 等 from GHC, and grouped
  as homophones by Miyake reading. **Rows**: tone → 等 (default) or 等 → tone (three 等 groups of four sections).

## Files
- `index.html`: the main page, linking to the rhyme tables and the verb stem pairs
- `site.css`: shared base for every page (colours, type, header, controls); each page adds its own stylesheet
- `tables.html`, `tables.css`, `app.js`: the rhyme tables
- `data/wenhai.json`: generated data (charts, 小韻, members, rhymes)
- `pairs.html`, `pairs.css`, `pairs.js`, `data/pairs.json`: the verb stem pairs page and its data
- `rhymes.html`, `rhymes.css`, `rhymes.js`, `data/rhymes.json`: the rhyme reconstructions page and its data
- `practice.html`, `practice.js`, `write.html`, `write.js`, `tg-common.js`, `tg.css`: the practice and writing pages
- `data/tangut.json`: all 6,175 characters and 18,042 words of the Tangut Character Dictionary v2.2 (readings, meanings,
  radical codes, Wenhai positions; MB readings from the Digital Wenhai), the 176 radicals and the reduced groups;
  `img/rad/*.png`: the radical pictures from the same dictionary
- `groups.html`, `groups.css`, `groups.js`, `data/groups.json`: the character groups page and its data;
  `tools/build_groups.py`, `tools/groups_lib.py`, `tools/gong1988.json`: the build (needs Numberbatch 17.06 en/zh rows, see the script)
- `pages/`: Wenhai page images, one per folio side (2400 px, grayscale); sides with no surviving text have none
- `fonts.js`: Tangut font switch
- `fonts/WenhaiSerif-*.woff2`: Latin, IPA and Cyrillic text face, a subset of Charis 7.000 by SIL Global, renamed as the SIL Open Font License requires for modified versions (see `fonts/Charis-OFL.txt`)
- `fonts/NotoSerifTangut.woff2`: Noto Serif Tangut, all Tangut characters (SIL Open Font License 1.1)
- `fonts/BabelStoneTangutWenhai.ttf`: BabelStone Tangut Wenhai v1.002 by Andrew West, unmodified (SIL Open Font License 1.1, see `fonts/BabelStoneTangutWenhai-OFL.txt`)

## xoj mjun (`b/`): the Ryukyuan side

The 文海 slip on the home page turns over on hover and opens **xoj mjun** (`b/`), the site's other side for the
Ryukyuan languages; its own slip (海文) leads back.

- **Noun accent groups** (`b/accent.html`): for each lect, the accent groups of nouns of up to 3 syllables and
  4 morae by word length (σ × μ), every noun in each group with its series tag (A / B / C, from UniCog and 類別語彙),
  and the guess of which series are merged or kept apart, overall and per proto shape. From 琉球諸語語彙集成（二次付き）3.7;
  sources with fewer than 100 nouns are left out. Views: **Sources** (the guess for every source), **Map** (lects
  coloured by system or by one pair's verdict; approximate points from `tools/ryukyu_places.tsv`; coastlines from
  Global Map Japan 1:1,000,000, GSI), **Find a noun** (kana, romanization or gloss across all lects; a row opens the
  word in its group). Links: `b/accent.html#l=<lect>&s=<source>&len=<σ>-<μ>`, `#view=map`, `#view=find&q=…`.
- Data: `b/data/accent/` built by `tools/build_accent.py` from the analysis HTML (琉球諸語_名詞アクセント系列対応_3_7.html);
  `b/data/ryukyu-land.json` by `tools/build_ryukyu_map.py`.
- **Accent classes** (`b/classes.html`): Martin's word classes (類別語彙) and their reflexes in Myōgi-shō, Tōkyō, Kyōto
  and Kagoshima, drawn as pitch contours. Views: a **class grid** per word length (the regular reflex of each class
  and the share of its words that have it; 4-mora classes as counts only) with the **mergers** it implies; a **class
  page** (every pattern per lect and every word, exceptions shaded); **Compounds 2+2** (by the classes of the two
  nouns); **Find a word**. Links: `b/classes.html#len=<n>`, `#c=<class>&l=<Tk|Kt|Kg>`, `#view=cmp&a=<class>&b=<class>`,
  `#view=find&q=…`.
- Data: `b/data/classes/` built by `tools/build_classes.py` from an .xlsx download of the MartinCorrected_final sheet
  (tabs '1-4 filtered', '1-4 compounds 2+2', '1-4', and 'Class reflexes', whose green and yellow reflex cells mark
  the regular reflexes and the classes whose regular reflex is unknown). Rebuild after changing the sheet, and bump
  `DV` in `b/classes.js`.
- **Villages and yadui** (`b/villages.html`): the villages (村) of each 間切 of Okinawa, Miyako and Yaeyama on a map,
  with their Shuri names and accent marks (沖縄語辞典) and, for Okinawa, the kind of settlement (The Linguistic Atlas
  of the Pacific Area): old villages, yadui (屋取), dependent yadui (joined to their village), recent villages and old
  villages that took in yadui. Colour by kind, by 間切, by the share of yadui in each 間切, or by the accent of the name;
  search by kanji, kana or Shuri form; a 間切 opens its villages in a table. The 間切 areas are Voronoi cells of the
  villages clipped to the coast, not historical boundaries. Links: `b/villages.html#m=<間切>&q=…&by=<kind|magiri|share|acc>`.
- Data: `b/data/villages.json` built by `tools/build_villages.py` from `tools/villages_sheet7.tsv` (Sheet7 of the Google
  sheet "index", with the positions added to it: today's 大字/町丁目 points from geolonia japanese-addresses, GSI place
  names, or set by hand) and `tools/villages_islands.tsv` (its 有人島 index), with the coastline from 国土数値情報 N03
  (simplified, smartnews-smri/japan-topography). Rows marked "leave out" are not drawn. Rebuild after changing the
  sheet, and bump `DV` in `b/villages.js`.

## Side C (`c/`): The Back Pile

A door at the foot of the home page (below the contents, reached by scrolling) opens **side C** (`c/`), printed in
reverse on dark paper with a gold accent; its slip is the 文海 slip mirrored and leads back. A light switch
(`c/light.js`, top right) turns side C onto light paper; the choice is remembered.

- **Verb stems** (`c/verbs.html`): Classical Tibetan verbs looked up by any stem (present, past, future, imperative)
  in Wylie or Tibetan script. Each verb page puts the stems from every source side by side with Tibetan script and
  source sigla, then the full source entries. Sources: Hill's Verbinator, Hopkins Tenses 2015, bod rgya tshig mdzod
  chen mo, Dag yig gsar bsgrigs, Negi, Bialek, LIM Verb Valency (from the TibetanDictionary MDX build of
  christiansteinert/tibetan-dictionary); CDTD Vol. 2 (Written Tibetan stem sets and dialect forms only); Coblin 1976
  (appendix, from OCR); Jacques 2012 (verb tables). The left column also holds browsing by root letter and the
  Sources notes (`c/about.html`, loaded into a collapsible panel).
- **Lhasa homophones**: with the toggle on, one Wylie syllable finds every verb form that would sound the same in Lhasa
  (cod → gcod, dpyod, spyod, skyod, mchod), then looser matches (tone, vowel fronting, coda). Readings are rule-based
  (`c/tools/lhasa.py`, ported in `c/verbs.js`).
- Links: `c/verbs.html#/q/<form>`, `#/v/<verb>`, `#/h/<syllable>`; `#/browse/<root>` and `#/about` open those panels.
- Data: `c/data/index.json` (form index, lemma list, Lhasa readings) and `c/data/l/NN.json` (64 shards), built by the
  scripts in `c/tools/` (`split_sources.py` → `extract.py`, `cdtd_text.py` → `cdtd_parse.py`, `coblin_parse.py`,
  `merge.py`). Tibetan font: Noto Serif Tibetan (SIL OFL, `c/fonts/`).
- **Old Chinese rhymes** (`c/oc.html`): the site author's table of the Middle Chinese reflexes of Baxter & Sagart's
  (2014) Old Chinese rhymes, one cell per rhyme × type A/B × *-r- × onset class (K, Kʷ, P, T, Ts), labelled with
  Guǎngyùn rhymes and coloured by division as in the author's sheet. Type one or more MC finals in Baxter's notation
  (`-jo -ju`, a whole syllable such as `kjwon`, `*en` as a wildcard, or a Guǎngyùn rhyme name) to light up every cell
  that yields them; options ignore chóngniǔ A ~ B or -w-, or hide the rest. Arrange the cells by traditional rhyme
  group (the sheet), vowel × coda (small charts, after B&S table 5.3), or any two parameters (OC vowel, coda, coda
  type, rhyme, group, type A/B, *-r-, onset, division, 攝, Guǎngyùn rhyme, 開/合, Baxter final, certainty) with a third
  grouping inside each cell; colour by division, 攝 or onset class; show Guǎngyùn rhymes or Baxter finals. Click a cell
  for its rhymes and finals and Baxter & Sagart's examples (OC > MC > Mandarin, without their glosses).
  Links: `c/oc.html#q=<finals>&lay=groups|vc|pivot&r=<dim>&c=<dim>&s=<dim>&col=div|she|cls|none&sel=<cell>`.
  Data: `c/data/oc.json`, built by `c/tools/oc_build.py` from `c/tools/oc_sheet_grid.json` (the sheet's first tab
  with its colours) and the examples collected by `c/tools/oc_bs_examples.py` from a text copy of the book.
- **Old Chinese onsets** (`c/onsets.html`): the onset correspondences of Baxter & Sagart (2014), ch. 4
  (Tables 4.27–4.83 and a few cases from the text), for every OC main initial with no preinitial, a tight one
  (*N. *m. *s. *p. *t. *k. *C.) or a loose one (*Nə. *mə. *sə. *kə. *Cə.). The grid splits each cell four ways:
  type A above and type B below, without and with *-r-. Type MC initials (Baxter `tsy dzy`, 字母 `章 以`, or a class
  `舌上`, `全濁`) to light up the OC onsets they come from; options count or leave out reflexes before front vowels,
  eastern/western dialect reflexes and predicted ones. Arrange by initial × preinitial, by MC initial (every source of
  each 字母), or any two parameters; colour by 七音, 清濁 or OC manner; show 字母 or Baxter initials. The cell panel
  gives the book's row with its Proto-Mǐn, Vietnamese and Proto-Hmong-Mien correspondences.
  Data: `c/data/onsets.json`, built by `c/tools/onsets_build.py` (the table rows are transcribed in the script).
- **Write and parse Manchu** (`c/manchu.html`, logic in `c/mnc.js`). *Write*: Möllendorff romanization (v = ū,
  x = š; `-i` writes the genitive apart with NNBSP; `,` `.` give ᠈ ᠉) becomes Unicode Manchu as you type, vertical
  (columns left to right) by default or on its side; dictionary words that begin like the word at the cursor are
  suggested (Tab takes the first). Loanword letters: k' ᠺ, g' ᡬ, h' ᡭ, ts' ᡮ, dz ᡯ, ž (or z) ᡰ, and sy / c'y / jy
  with the vowel ᡟ (U+185F; c' ᡱ, j ᡷ before it); pasted script also reads k + FVS1 and g' / h' with an apostrophe. *Parse*: script or romanization; each word is split into stem and suffixes and glossed
  (verb endings with harmony, derivational suffixes, plural and case suffixes, clitics written together), after
  L. M. Gorelova, *Manchu Grammar* (Brill 2002), cited by section and page. Particles, case markers, postpositions
  (with the case they take), negatives, interrogatives and the conjunctions from bi-/o-/se- are their own class, read
  from their place in the clause (be ACC / “we”, bi COP / “I”, i GEN / “he”, inu COP / “also”); verb complexes
  (V-me bi, V-ha bihe, ume V-re, V-ra unde, V-ci ombi, V-ki sembi, V-rakū ofi…) and dictionary phrases are grouped;
  every reading can be switched. Links: `c/manchu.html#w=<text>`, `#p=<text>`.
  Data: `c/data/mnc/lex.json` (headwords, short Korean and Chinese glosses, the Korean dictionary's notes on
  inflection; the Korean entries keep only their glosses, without the explanations in parentheses) and `c/data/mnc/ent/<letter>.json` (full entries), built by `c/tools/manchu_build.py` from a
  Manchu–Korean StarDict dictionary and 淸文鑑合集 (MDict; the Manchu side only: Chinese / Japanese equivalents, page
  references and the 增訂淸文鑑 Manchu definitions). Font: Noto Sans Mongolian (SIL OFL, `c/fonts/`).
- **Write and parse Khitan** (`c/khitan.html`, provisional). A character-level tool for the Khitan Small Script, with
  no dictionary behind it. *Write*: the romanization of Wu & Janhunen (2010) becomes Unicode Khitan Small Script as
  you type: blocks separated by spaces, characters by `.` (or `-`), `:` for a block in one column, `_` for an empty
  cell; a character can also be typed by its number (`383`) or code point (`U+18B3A`). Shortcuts: `u/` ú, `u^` û,
  `u"` ü, `n~` ñ, `'` dotted (°), `*` undotted (ˣ), a final digit an allograph (`zhi3` → zhi₃). Run-together syllables
  (`puisen`) are split into the fewest characters and underlined. Blocks are laid out by the page (pairs left to right,
  top to bottom, an odd last one centred), in lines or in columns (top to bottom, right to left). *Parse*: Khitan text
  or romanization; each block with its characters, their numbers, readings and categories, and how much of the block
  can be read (by sound, by meaning, tentative, unread); click a character for its category, code point, dotted /
  undotted counterpart and allographs. Example: Epitaph of Xiao Dilu, cover stone, line 1.
  Links: `c/khitan.html#w=<text>`, `#p=<text>`.
  Data: `c/data/kss.json`, built by `c/tools/kss_build.py` from `c/tools/kss_sheet.tsv` (the site author's "Khitan"
  sheet: Wu & Janhunen's numbers 001–459, romanization and categories 1–11, *New Materials on the Khitan Small
  Script*, 2010, pp. 35–48) and `c/tools/kss_babelstone_wj.json` (code point → Wu & Janhunen number, from BabelStone's
  *Source Mappings for Khitan Small Script in Unicode*; the twelve code points with no number there are listed by code
  point only). Font: Noto Serif Khitan Small Script (SIL OFL, `c/fonts/`).

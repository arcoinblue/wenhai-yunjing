# Build c/data/pmin.json for the Proto-Mǐn section of the onsets page (c/onsets.html, "Proto-Mǐn initials").
#
# Sources, transcribed below:
#   - Stops and sonorants: Norman 1973, Tonal development in Min (JCL 1.2: 222–238), tables and examples in §§2–4
#     (the site author's sheet "Norman's Proto Min", tab "initials and tone(1973)", agrees with the tables): reflexes in
#     Fúzhōu (Fc), Xiàmén (Am), Cháozhōu (Cc), Jiànyáng (Ky), Jiàn'ōu (Ko), Shàowǔ (Sw).
#   - Affricates and fricatives: Norman 1974, The initials of Proto-Min (JCL 2.1: 27–36), table in §7 and the
#     examples in §9: Fúzhōu (Fc), Xiàmén (Am), Jiànyáng (Ky, Kienyang), Yǒng'ān (Ya, Yungan).
#   - Tonal reflexes by initial class: Norman 1974 §8 (Fc, Am, Ky, Ya); Cháozhōu, Jiàn'ōu and Shàowǔ from Norman 1973
#     §§2.2, 3.2, 4.2. Tone values: Norman 1973 §1.2 and, for Yǒng'ān, Norman 1974 (Note).
#   - Old Chinese examples: Baxter & Sagart 2014, Tables 4.8–4.11 and 4.15–4.17.
# In reflexes, "~" separates predictable variants and "/" unconditioned ones (Norman's convention); ' is written ʰ.
#
# Usage: python3 pmin_build.py ../data/pmin.json
import json, sys

DIA = [('fc', 'Fúzhōu', '福州'), ('am', 'Xiàmén', '廈門'), ('cz', 'Cháozhōu', '潮州'), ('jy', 'Jiànyáng', '建陽'),
       ('jo', "Jiàn'ōu", '建甌'), ('sw', 'Shàowǔ', '邵武'), ('ya', "Yǒng'ān", '永安')]

# initial, place, group (tonal class I–VI), manner label
INV = """
p|labial|I|voiceless unaspirated
ph|labial|I|voiceless aspirated
-p|labial|II|softened voiceless
b|labial|IV|voiced unaspirated
bh|labial|III|voiced aspirated
-b|labial|VI|softened voiced
m|labial|V|nasal
mh|labial|III|voiceless nasal
t|dental|I|voiceless unaspirated
th|dental|I|voiceless aspirated
-t|dental|II|softened voiceless
d|dental|IV|voiced unaspirated
dh|dental|III|voiced aspirated
-d|dental|VI|softened voiced
n|dental|V|nasal
nh|dental|III|voiceless nasal
l|dental|V|lateral
lh|dental|III|voiceless lateral
ts|sibilant|I|voiceless unaspirated
tsh|sibilant|I|voiceless aspirated
-ts|sibilant|II|softened voiceless
dz|sibilant|IV|voiced unaspirated
dzh|sibilant|III|voiced aspirated
-dz|sibilant|VI|softened voiced
s|sibilant|I|voiceless fricative
z|sibilant|III|voiced fricative
tš|palatal|I|voiceless unaspirated
tšh|palatal|I|voiceless aspirated
-tš|palatal|II|softened voiceless
dž|palatal|IV|voiced unaspirated
džh|palatal|III|voiced aspirated
-dž|palatal|VI|softened voiced
š|palatal|I|voiceless fricative
ž|palatal|IV|voiced fricative
ń|palatal|V|nasal
ńh|palatal|III|voiceless nasal (?)
k|velar|I|voiceless unaspirated
kh|velar|I|voiceless aspirated
-k|velar|II|softened voiceless
g|velar|IV|voiced unaspirated
gh|velar|III|voiced aspirated
-g|velar|VI|softened voiced
ŋ|velar|V|nasal
ŋh|velar|III|voiceless nasal
x|velar|I|voiceless fricative
ɣ|velar|III|voiced fricative
ʔ|laryngeal|I|glottal stop
ɦ|laryngeal|VI|voiced fricative
∅|laryngeal|V|zero (before *i, *y)
"""

# reflexes: initial | Fc | Am | Cz | Jy | Jo | Sw | Ya | source | example characters (sheet)
REF = """
b|p|p|p|p|p|pʰ||N73|爬杷肥盤飯白平病
d|t|t|t|t|t|tʰ||N73|茶荳踏直重
g|k|k|k|k|k|kʰ/h||N73|茄跪橋舊妗汗
bh|pʰ|pʰ|pʰ|pʰ|pʰ|pʰ||N73|稗皮被鼻薸伴雹曝
dh|tʰ|tʰ|tʰ|tʰ|tʰ|tʰ||N73|柱槌啼桃頭杖蟲
gh|kʰ|kʰ|kʰ|kʰ|kʰ|kʰ||N73|柿臼騎徛
-b|p|p|p|v|p|pʰ||N73|𥱼吠拔薄甁
-d|t|t|t|l|t|tʰ||N73|舵長値銅動
-g|k|k|k|k/∅|k|kʰ/h/f||N73|咬猴厚球滑縣
p|p|p|p|p|p|p||N73|分板半八
t|t|t|t|t|t|t||N73|帶單短桌
k|k|k|k|k/x|k/x|k||N73|瓜記繭角
ph|pʰ|pʰ|pʰ|pʰ|pʰ|pʰ||N73|破譜拍蜂
th|tʰ|tʰ|tʰ|h|tʰ|tʰ||N73|腿天鐵炭
kh|kʰ|kʰ|kʰ|kʰ|kʰ|kʰ||N73|苦骹勸客
-p|p|p|p|v/∅|p|pʰ||N73|飛反發楓
-t|t|t|t|l|t|tʰ||N73|轉
-k|k|k|k|k/∅|∅|?||N73|狗缸割
l|l|l/n|l/n|l|l|l||N73|來犁流臘辣籠
lh|l|l/n|l/n|s|s|s||N73|籮螺蘆露雷利狸李老劉留籃笠卵鱗郞兩聾六
m|m|m/b|m/b|m|m|m||N73|磨賣煤梅慢蜜門盲麥命
mh|m|m|m|m|m|m||N73|麻罵妹猫面蚊問名夢目
n|n|n/l|n/l|n|n|n||N73|南念
nh|n|n/h|n/h|n|n|n||N73|年膿肉
ń|n|dz|dz|n|n|n||N73|二認日閏
ńh|n|dz||||||N73|餌
ŋ|ŋ|ŋ/g/h|ŋ/g/h|ŋ|ŋ|ŋ/n||N73|鵝魚外五銀月玉
ŋh|ŋ|h|h|ŋ|ŋ|ŋ/n||N73|艾硯額
tsh|tsʰ|tsʰ||tsʰ~tʰ|||tsʰ|N74|
ts|ts|ts||ts|||ts|N74|
-ts|ts|ts||l|||ts|N74|
tšh|tsʰ|tsʰ||tsʰ~tʰ|||tʃʰ~tsʰ|N74|
tš|ts|ts||ts|||tʃ~ts|N74|
-tš|ts|ts||∅|||—|N74|
s|s|s||s|||s|N74|
š|s|s||s|||ʃ~s|N74|
x|h|h||x|||h~ʃ|N74|
ʔ|∅|∅||∅|||∅|N74|
dzh|tsʰ|tsʰ||tsʰ~tʰ|||tsʰ|N74|
dz|s/ts|ts||ts|||ts|N74|
-dz|s/ts|ts||l|||ts|N74|
džh|tsʰ|tsʰ||s/tsʰ|||tʃʰ/ʃ|N74|
dž|s|ts||ts|||ʃ|N74|
-dž|s|ts||∅|||ʃ|N74|
z|s|s||s|||s|N74|
ž|s|s||s|||s~ʃ|N74|
ɣ|h|h||x|||h~ʃ|N74|
ɦ|∅|∅||∅/h|||∅|N74|
∅|∅|∅||∅|||∅|N74|
"""

# Norman 1974 §9 examples: initial | character | gloss | Fc | Am | Ky | Ya   (tone numbers as in Norman 1973)
EX = """
tsh|菜|vegetable|tsʰai5|tsʰai5|tʰe5|tsʰa5
tsh|草|grass|tsʰau3|tsʰau3|tʰau3|tsʰaɯ3
tsh|秋|autumn|tsʰiu1|tsʰiu1|tsʰiu1|tsʰiau1
tsh|青|green|tsʰaŋ1|tsʰĩ1|tʰaŋ1|tsʰɔ̃1
ts|做|make|tso5|tsue5|tsa5|tsaɯ5
ts|灶|stove|tsau5|tsau5|tseu5|tsø5
ts|酒|liquor|tsiu3|tsiu3|tsiu3|tsiau3
ts|节|holiday|tsaiʔ7|tsueʔ7|tsai7|tsa7
s|四|four|sei5|si5|soi5|si5
s|三|three|saŋ1|sã1|saŋ1|sɔ̃1
s|山|mountain|saŋ1|suã1|sueŋ1|sũm1
s|想|think|sioŋ3|siũ3|sioŋ3|siam3
x|花|flower|hua1|hue1|xua1|huo1
x|海|sea|hai3|hai3|xue3|ha3
x|好|good|ho3|ho3|xau3|haɯ3
x|火|fire|hui3|he3|kʰui3|hue3
x|虎|tiger|hu3|hɔ3|kʰo3|hu3
x|许|Xǔ (surname)|hy3|kʰɔ3|xy3|ʃy3
ʔ|哑|mute|a3|e3|a3|ɔ3
ʔ|椅|chair|ie3|i3|i3|ie3
ʔ|饮|rice-water|aŋ3|am3|aiŋ3|ŭm3
ʔ|应|answer|eiŋ5|in5|iŋ5|iã5
tšh|戍|house|tsʰio5|tsʰu5|tsʰio5|tʃʰɯ5
tšh|臭|smelly|tsʰau5|tsʰau5|tʰeu5|tʃʰau5
tšh|深|deep|tsʰiŋ1|tsʰim1|tsʰiŋ1|tʃʰã1
tšh|唱|sing|tsʰioŋ5|tsʰiũ5|tsʰioŋ5|tʃʰam5
tš|纸|paper|tsai3|tsua3|tsye3|tʃya3
tš|针|needle|tseiŋ1|tsiam1|tsiŋ1|tʃã1
tš|汁|juice|tsaiʔ7|tsiap7|tsi7|tsɿ7
tš|正|right|tsiaŋ5|tsiã5|tsiaŋ5|tʃã5
š|使|use|sai3|sai3|se3|ʃa3
š|身|body|siŋ1|sin1|siŋ1|ʃã1
š|虱|louse|saiʔ7|sat7|se7|ʃa7
š|声|voice|siaŋ1|siã1|siaŋ1|ʃɔ̃1
-ts|醉|drunk|tsui5|tsui5|ly9|tsi2
-ts|早|early|tsa3|tsa3|lau3|tsaɯ3
-ts|淡|unsalty|tsiaŋ3|tsiã3|liaŋ3|—
-ts|簪|hairpin|tsaŋ1|tsiam1|laŋ9|tsam1
-tš|指|finger|tsai3|tsãi3|i3|(pi3)
dzh|柴|wood|tsʰa2|tsʰa2|tʰau2|tsʰo2
dzh|田|field|tsʰeiŋ2|tsʰan2|tʰaiŋ2|tsʰĩ2
dzh|贼|thief|tsʰeiʔ8|tsʰat8|tʰe8|tsʰa4
dzh|床|bed|tsʰouŋ2|tsʰŋ2|tʰɔŋ2|tsʰam2
džh|树|tree|tsʰiu5|tsʰiu6|tsʰiu6|tʃʰy5
džh|鳝|eel|tsʰiaŋ6|tsʰuã6|syeŋ5|—
džh|象|resemble|tsʰioŋ6|tsʰiũ6|sioŋ5|tʃʰam4
džh|席|mat|tsʰio8|tsʰioʔ8|sio8|ʃɔ4
z|盐|to salt|sieŋ5|sĩ6|—|—
z|盐|salt|sieŋ2|sĩ2|—|—
z|蝇|fly|siŋ2|sin2|sioŋ2|sã2
z|翼|wing|siʔ8|sit8|—|siɔ4
ɣ|雨|rain|huo6|hɔ6|xy5|hu4
ɣ|园|garden|huoŋ2|hŋ2|xyeŋ2|—
ɣ|巷|lane|hoiŋ5|haŋ6|xoŋ6|hãɯ5
ɣ|横|horizontal|huaŋ2|huãi2|xuaŋ2|hŭm2
dz|坐|sit|soi6|tse6|tsue8|tsue4
dz|槽|trough|so2|tso2|tsau2|tsaɯ2
dz|晴|clear|saŋ2|tsĩ2|tsaŋ2|tsɔ̃2
dz|⿰衤甬|to wear|søiŋ6|tsiŋ6|tseŋ6|tsem5
dz|自|self (Fc ts-)|tsei6|—|tsoi6|tsi5
dz|截|to cut off (Fc ts-)|tseiʔ8|tsueʔ8|tsai8|tse4
dz|钱|money (Fc ts-)|tsieŋ2|tsĩ2|tsieŋ2|tsẽ2
dž|薯|yam|sy2|tsu2|tsy2|ʃy2
dž|裳|clothing|sioŋ2|tsiũ2|tsioŋ2|ʃam2
dž|上|top|sioŋ6|tsiũ6|tsioŋ6|ʃam5
dž|石|stone|sio8|tsioʔ8|tsio8|ʃɯ4
ž|时|time|si2|si2|si2|sɿ2
ž|是|is, are|sei6|si6|si5|sɿ4
ž|成|become|siaŋ2|siã2|siŋ2|ʃɔ̃2
ž|熟|mature|syʔ8|sik8|sy8|ʃy4
∅|有|have|ou6|u6|iu3|iau3
∅|圆|round|ieŋ2|ĩ2|yeŋ2|yẽ2
∅|羊|goat|ioŋ2|iũ2|ioŋ2|iam2
∅|药|medicine|io8|ioʔ8|io8|iɯ4
-dz||many|sa6|tsue6|lai6|tse5
-dz|谢|thank|sia6|tsia6|lia6|tsiɔ5
-dz||roach|saʔ8|tsuaʔ8|lue8|tsuo4
-dz|齐|together (Fc ts-)|tse2|tsue2|lai9|tse2
-dz|罪|crime (Fc ts-)|tsoi6|tsue6|lui6|tsuei4
-dž|蛇|snake|sie2|tsua2|ye2|ʃya2
-dž|船|boat|suŋ2|tsun2|yeŋ9|ʃyẽ2
-dž|上|ascend|sioŋ6|tsiũ6|ioŋ5|ʃam4
-dž|尝|taste|sioŋ2|—|ioŋ9|ʃam2
ɦ|下|down|a6|e6|a5~ha5|ɔ4
ɦ|鞋|shoe|e2|ue2|ai9~hai9|e2
ɦ|会|able|a6|ue6|ai5~hai5|e4
ɦ|学|learn|o8|ɔʔ8|ɔ8|aɯ4
"""

# Baxter & Sagart 2014 examples linking Old Chinese to Norman's Proto-Mǐn: initial | char | OC | MC | table
BS = """
-p|沸|*Nə.p[u][t]-s|pj+jH|4.10
-t|賭|*mə.tˤaʔ|tuX|4.10
-t|擔|*mə-tˤam|tam|4.10
-t|轉|*mə-tronʔ|trjwenX|4.10
-ts|早|*Nə.tsˤuʔ|tsawX|4.10
-b|步|*mə-bˤa-s|buH|4.10
-b|婦|*mə.bəʔ|bjuwX|4.10
-dz|字|*mə-dzə(ʔ)-s|dziH|4.10
-dž|舌|*mə.lat|zyet|4.10
dh|柱|*m-t<r>oʔ|drjuX|4.11
džh|秫|*m.lut|zywit|4.11
bh|鼻|*m-bi[t]-s|bjijH|4.11
b|平|*breŋ|bjaeng|4.9
b|別|*N-pret|bjet|4.9
bh|雹|*C.[b]ˤruk|baewk|4.9
bh|被|*m-pʰ(r)ajʔ|bjeX|4.9
l|犁|*[r][i]j|lej|4.15
l|流|*ru|ljuw|4.15
lh|聾|*C.rˤoŋ|luwng|4.15
lh|鱗|*C.r[ə][n]|lin|4.15
m|磨|*mˤaj|ma|4.16
n|南|*nˤ[ə]m|nom|4.16
ŋ|鵝|*ŋˤa[r]|nga|4.16
nh|肉|*k.nuk|nyuwk|4.16
mh|麻|*C.mˤraj|mae|4.16
ŋh|艾|*C.ŋˤa[t]-s|ngajH|4.16
tš|水|*s.turʔ|sywijX|4.17
tš|升|*s-təŋ|sying|4.17
tš|書|*s-ta|syo|4.17
tš|室|*s.ti[t]|syit|4.17
tšh|手|*n̥uʔ|syuwX|4.17
tšh|首|*l̥uʔ|syuwX|4.17
tšh|試|*l̥ək-s|syiH|4.17
tšh|舒|*l̥a|syo|4.17
"""

# Baxter & Sagart's account of where Norman's types come from (§4.2.1), by type; paraphrased.
NOTES = {
    'I': 'Plain voiceless stops and affricates come from OC voiceless onsets, also with a tightly attached non-nasal preinitial (*p(ˤ)-, *C.p(ˤ)-). Aspirates also take a loose preinitial (*Cə.pʰ-), since aspirates do not soften.',
    'II': 'Softened voiceless stops come from a voiceless stop or affricate after a loosely attached preinitial (*Cə.p-, *Nə.ts-, *mə.t-), lenited between vowels.',
    'III': 'Voiced aspirates come from voiced obstruents after a tight preinitial other than *N. (*C.b-), or from *m. before any stop or affricate (*m.p-, *m.pʰ-). The voiceless resonants (*mh, *nh, *ŋh, *lh) come from voiced resonants with a voiceless preinitial (*C.m-, *C.r-), not from OC voiceless resonants.',
    'IV': 'Plain voiced obstruents come from OC voiced obstruents or from voiceless ones after tight *N. (*N.p- > *b).',
    'V': 'Plain resonants come from OC voiced resonants with no preinitial.',
    'VI': 'Softened voiced stops come from a voiced stop or affricate after a loosely attached preinitial (*Cə.b-, *mə.dz-).',
}
SPECIAL = {
    'tš': 'Where Mǐn has *tš- for MC sy-, the OC onset is *s.t- (Table 4.17).',
    'tšh': 'Where Mǐn has *tšh- for MC sy-, the OC onset is usually a voiceless resonant, *n̥- or *l̥- (Table 4.17).',
}

# Tonal reflexes by initial class (rows) and Proto-Mǐn tone *1–*4, in Norman 1973 numbering:
# 1 yīnpíng 2 yángpíng 3 yīnshǎng 4 yángshǎng 5 yīnqù 6 yángqù 7 yīnrù 8 yángrù 9 (Northern Mǐn extra tone).
TONES = {   # Norman 1974 §8
    'fc': {'I': '1 3 5 7', 'II': '1 3 5 7', 'III': '2 6 5 8', 'IV': '2 6 6 8', 'V': '2 3/6 6 8', 'VI': '2 6 6 8'},
    'am': {'I': '1 3 5 7', 'II': '1 3 5 7', 'III': '2 6 6 8', 'IV': '2 6 6 8', 'V': '2 3/6 6 8', 'VI': '2 6 6 8'},
    'jy': {'I': '1 3 5 7', 'II': '9 3 9 3', 'III': '2 5 6 8', 'IV': '2 5 6 8', 'V': '2 3/5 6 8', 'VI': '9 5 6 8'},
    'ya': {'I': '1 3 5 7', 'II': '1 3 2 7', 'III': '2 4 5 4', 'IV': '2 4 5 4', 'V': '2 3 5 4', 'VI': '2 4 5 4'},
}
# Cháozhōu, Jiàn'ōu, Shàowǔ by class, from Norman 1973 (*p for I and II, *b IV, *bh and *lh III, *l V, *-b VI).
N73 = {
    'cz': {'I': '1 3 5 7', 'II': '1 3 5 7', 'III': '2 4 6 8', 'IV': '2 4 6 8', 'V': '2 4 6 8', 'VI': '2 4 6 8'},
    'jo': {'I': '1 3 5 7', 'II': '3 3 3 ?', 'III': '5 6 6 6', 'IV': '5 6 6 6', 'V': '5 4 6 4', 'VI': '3 4 6 4'},
    'sw': {'I': '1 3 5 7', 'II': '3 3 ? 3', 'III': '7 3 5 7', 'IV': '2 3 6 6', 'V': '2 3 6 6', 'VI': '2 3 6 6'},
}
TONES.update(N73)
CONTOURS = {   # tone values (Chao numbers) by modern category; underlined = short in Norman
    'fc': {1: '55', 2: '52', 3: '22', 5: '13', 6: '242', 7: '24', 8: '55'},
    'am': {1: '44', 2: '24', 3: '52', 5: '11', 6: '33', 7: '21', 8: '44'},
    'cz': {1: '33', 2: '55', 3: '53', 4: '35', 5: '213', 6: '11', 7: '22', 8: '55'},
    'jy': {1: '53', 2: '33', 3: '21', 5: '32', 6: '43', 7: '35', 8: '43', 9: '31'},
    'jo': {1: '54', 3: '21', 4: '42', 5: '22', 6: '44', 7: '35'},
    'sw': {1: '11', 2: '33', 3: '55', 5: '24', 6: '35', 7: '51'},
    'ya': {1: '53', 2: '32', 3: '21', 4: '43', 5: '35', 7: '13'},
}

# Norman 1973 examples: initial | character | gloss | Fc | Am | Cc | Ky | Ko | Sw   (transcribed from the scan)
EX73 = """
b|爬|climb|pa2|pe2|pe2|pa2|pa5|pʰa2
b|耙|harrow|pa6|pe6|—|pa6|—|pʰa6
b|肥|fat|pui2|pui2|pui2|py2|py5|pʰi2
b|盤|dish|puaŋ2|puã2|puã2|poiŋ2|pueŋ5|pʰon2
b|飯|rice|puoŋ6|pŋ6|puŋ6|puŋ6|pyeŋ6|pʰən6
b|白|white|pa8|peʔ8|peʔ8|pa8|pa6|pʰa6
b|平|level|paŋ2|pĩ2|pẽ2|piaŋ2|piaŋ5|pʰiaŋ2
b|病|sick|paŋ6|pĩ6|pẽ6|paŋ6|paŋ6|pʰiaŋ6
bh|稗|tare|pʰa5|pʰue6|pʰoi6|pʰai6|pʰai6|—
bh|皮|skin|pʰui2|pʰe2|pʰue2|pʰui2|pʰye5|pʰei7
bh|被|cover|pʰui6|pʰe6|pʰue4|pʰui5|pʰye6|pʰei3
bh|鼻|nose|pʰei5|pʰĩ6|pʰĩ6|pʰoi6|pʰi6|pʰi5
bh|薸|duckweed|pʰiu2|pʰio2|pʰieu2|pʰio2|—|pʰiau7
bh|伴|escort|pʰuaŋ6|pʰuã6|pʰuã4|pʰoiŋ5|pʰueŋ6|pʰon6
bh|雹|hail|pʰøʔ8|pʰauʔ8|pʰak8|pʰo8|pʰau6|pʰau7
bh|曝|shine|pʰuo8|pʰak8|pʰak8|—|pʰu6|pʰu7
-b|簰|raft|pe2|pai2|pai2|vai9|—|pʰie2
-b|吠|bark|pui6|pui6|pui6|y6|py6|pʰei6
-b|拔|pull|peiʔ8|puiʔ8|poiʔ8|vai8|—|pʰai6
-b|薄|thin|po8|poʔ8|poʔ8|vɔ8|pɔ6|pʰo6
-b|瓶|vase|piŋ2|pan2|paŋ2|vaiŋ9|paiŋ3|pʰen2
d|茶|tea|ta2|te2|te2|ta2|ta5|tʰa2
d|荳|bean|tau6|tau6|tau6|teu6|te6|tʰəu6
d|踏|step on|taʔ8|taʔ8|taʔ8|ta8|ta6|—
d|直|straight|tiʔ8|tit8|tik8|te8|tɛ6|tʰə6
d|重|heavy|toiŋ6|taŋ6|taŋ4|toŋ5|toŋ6|tʰuŋ3
dh|柱|pillar|tʰiu6|tʰiau6|tʰieu4|hiu5|tʰiu6|—
dh|槌|hammer|tʰui2|tʰui2|tʰui2|hy2|tʰy5|tʰei7
dh|啼|weep|tʰie2|tʰi2|tʰi2|hie2|tʰi5|tʰi7
dh|桃|peach|tʰo2|tʰo2|tʰo2|hau2|tʰau5|tʰau7
dh|頭|head|tʰau2|tʰau2|tʰau2|heu2|tʰe5|tʰəu7
dh|杖|staff|tʰioŋ6|tʰŋ6|—|hioŋ5|tʰioŋ6|—
dh|蟲|bug|tʰøiŋ2|tʰaŋ2|tʰaŋ2|hoŋ2|tʰoŋ5|tʰuŋ7
-d|舵|rudder|tuai6|tua6|tua4|—|tue4|—
-d|長|long|touŋ2|tŋ2|tŋ2|lɔŋ9|toŋ3|tʰoŋ2
-d|值|worth|tiʔ8|tat8|tak8|loi8|—|tʰə6
-d|銅|bronze|tøiŋ2|taŋ2|taŋ2|loŋ2|—|tʰuŋ2
-d|動|move|toiŋ6|taŋ6|—|loŋ5|toŋ4|tʰuŋ6
g|茄|eggplant|kio2|kio2|kie2|kio2|kio5|kʰio2
g|跪|kneel|kui6|kui6|kũi4|ky6|ky6|kʰuei3
g|橋|bridge|kio2|kio2|kie2|kio2|kiau5|kʰiau2
g|舊|old|kou6|ku6|ku6|kiu6|kiu6|kʰy6
g|妗|aunt|keiŋ6|kim6|kim4|kiŋ5|keŋ6|kʰən3
g|汗|sweat|kaŋ6|kuã6|kuã6|kueŋ6|kueŋ6|hon6
gh|柿|persimmon|kʰei6|kʰi6|—|kʰi5|kʰi6|—
gh|臼|mortar|kʰou6|kʰu6|kʰu4|kʰiu5|kʰiu6|kʰy3
gh|騎|ride|kʰie2|kʰia2|kʰia2|i9|—|kʰi2
gh|徛|stand|kʰie6|kʰia6|kʰia4|kye5|kye4|kʰi3
-g|咬|bite|ka6|ka6|ka4|au5|kau4|—
-g|猴|monkey|kau2|kau2|kau2|eu9|ke3|həu2
-g|厚|thick|kau6|kau6|kau4|eu5|ke4|həu6
-g|球|ball|kiu2|kiu2|kiu2|kiu9~iu9|kiu3|kʰou2
-g|滑|slippery|kouʔ8|kut8|kuk8|kui8|ko4|fəi6
-g|縣|county|kaiŋ6|kuãi6|kũi6|kyeŋ6~yeŋ6|kyeŋ6|yen6
p|分|share|puoŋ1|pun1|puŋ1|puŋ1|pyeŋ1|pən1
p|板|board|peiŋ3|pan3|paŋ3|paiŋ3|paiŋ3|pan3
p|半|half|puaŋ5|puã5|puã5|poiŋ5|pueŋ5|pon5
p|八|eight|paiʔ7|pueʔ7|poiʔ7|pai7|pai7|pie7
ph|破|break|pʰuai5|pʰua5|pʰua5|pʰoi5|pʰue5|pʰai5
ph|譜|register|pʰuo3|pʰɔ3|pʰou3|pʰo3|—|pʰu3
ph|拍|hit|pʰaʔ7|pʰaʔ7|pʰaʔ7|pʰɔ7|—|pʰa7
ph|蜂|bee|pʰuŋ1|pʰaŋ1|pʰaŋ1|pʰoŋ1|pʰoŋ1|pʰiuŋ1
-p|飛|fly|pui1|pe1|pue1|ye9|ye3|pʰei3
-p|反|reverse|peiŋ3|pan3|—|vaiŋ3|—|—
-p|發|emit|puoʔ7|puʔ7|—|voi3|—|pʰəi3
-p|楓|maple|—|pŋ1|puŋ1|ioŋ9|—|pʰiuŋ3
t|帶|belt|tai5|tua5|tua5|tue5|tue5|tai5
t|單|list|taŋ1|tuã1|tuã1|tueŋ1|tueŋ1|tan1
t|短|short|tøi3|te3|to3|tui3|to3|ton3
t|桌|table|to7|toʔ7|toʔ7|tɔ7|tɔ7|—
th|腿|leg|tʰøi3|tʰui3|tʰui3|hui3|tʰo3|tʰei3
th|天|sky|tʰieŋ1|tʰĩ1|tʰĩ1|hieŋ1|tʰieŋ1|tʰien1
th|鐵|iron|tʰieʔ7|tʰiʔ7|tʰiʔ7|hie7|tʰie7|tʰie1
th|炭|charcoal|tʰaŋ5|tʰuã5|tʰuã5|hueŋ5|tʰueŋ5|tʰan5
-t|轉|turn|tioŋ3|tŋ3|tŋ3|lyeŋ3|tyeŋ3|tʰien3
k|瓜|melon|kua1|kue1|kue1|kua1|kua1|kua1
k|繭|cocoon|keiŋ3|kiŋ3|kõi3|kaiŋ3|—|kan3
k|角|horn|koiʔ7|kak7|kak7|ko7|ku7|ko7
k|肝|liver (Ky, Ko x-)|kaŋ1|—|—|xueŋ1|xueŋ1|—
k|教|teach (Ky, Ko x-)|ka5|—|—|xau1|xau1|—
kh|苦|bitter|kʰu3|kʰɔ3|kʰou3|kʰo3|kʰu3|kʰu3
kh|骹|foot|kʰa1|kʰa1|kʰa1|kʰau1|kʰau1|kʰau1
kh|勸|advise|kʰuoŋ5|kʰŋ5|kʰŋ5|kʰyeŋ5|kʰyeŋ5|kʰyen5
kh|客|guest|kʰaʔ7|kʰeʔ7|kʰeʔ7|kʰa7|kʰa7|kʰa7
-k|狗|dog|—|kau3|kau3|eu3|e3|kəu3
-k|缸|jar|kouŋ1|kŋ1|kŋ1|ɔŋ9|koŋ3|—
-k|割|cut|kaʔ7|kuaʔ7|kuaʔ7|ua3|—|—
l|來|come|li2|lai2|lai2|le2|lɛ5|li2
l|犁|plow|le2|lue2|loi2|lai2|lai5|lie2
l|流|flow|lau2|lau2|lau2|lau2|lau5|lou2
l|臘|wax|laʔ8|laʔ8|laʔ8|la8|la4|lan6
l|辣|pungent|laʔ8|luaʔ8|luaʔ8|lue8|lue4|lai6
l|籠|cage|løiŋ2|laŋ2|laŋ2|loŋ2|loŋ3|luŋ2
lh|籮|basket|lai2|lua2|lua2|sue2|—|—
lh|螺|snail|løi2|le2|lo2|sui2|so5|soi7
lh|露|dew|lou5|lɔ6|lou6|so6|su6|—
lh|雷|thunder|lai2|lui2|lui2|sui2|so5|—
lh|狸|wildcat|li2|li2|li2|se2|sɛ5|—
lh|李|plum|li3|li3|li3|se5|sɛ6|sə3
lh|老|old|lau6|lau6|lau4|seu5|se6|—
lh|籃|basket|laŋ2|nã2|nã2|saŋ2|saŋ5|san7
lh|笠|rain-hat|liʔ8|lueʔ8|loiʔ8|se8|sɛ6|—
lh|卵|egg|lauŋ6|nŋ6|nŋ4|suŋ5|soŋ6|son3
lh|鱗|scale|liŋ2|lan2|laŋ2|saiŋ2|saiŋ5|—
lh|兩|two|laŋ6|nŋ6|nõ4|sɔŋ5|—|—
lh|聾|deaf|løiŋ2|laŋ2|laŋ2|soŋ2|soŋ5|suŋ7
lh|六|six|løiʔ8|lak8|lak8|so8|—|su7
m|磨|grind|muai2|bua2|bua2|moi2|mue6|mai2
m|賣|sell|ma6|bue6|boi6|mai6|mai6|mie6
m|梅|plum|mui2|bue2|bue2|mui2|mo5|mei2
m|慢|slow|maiŋ6|ban6|maŋ6|maiŋ6|maiŋ6|man6
m|蜜|honey|miʔ8|bit8|bik8|moi8|mi7|mi6
m|門|door|muoŋ2|mŋ2|muŋ2|muŋ2|moŋ5|mən2
m|麥|wheat|ma8|beʔ8|beʔ8|ma8|ma4|mə6
m|命|life|miaŋ6|miã6|miã6|miaŋ6|miaŋ6|—
mh|麻|hemp|muai2|muã2|muã2|moi2|mue5|mai7
mh|罵|scold|ma5|mẽ6|mẽ6|ma6|ma6|ma5
mh|妹|sister|mui5|mũi6|mũe6|mui6|mye6|mei5
mh|貓|cat|ma2|mã2|—|mau2|mau5|mau7
mh|面|face|meiŋ5|bin6|miŋ6|mieŋ6|mieŋ6|min5
mh|問|ask|muoŋ5|mŋ6|muŋ6|muŋ6|moŋ6|mən5
mh|名|name|miaŋ2|miã2|miã2|miaŋ2|miaŋ5|miaŋ7
mh|夢|dream|moiŋ5|baŋ6|maŋ6|moŋ6|moŋ6|muŋ5
mh|目|eye|møiʔ8|bak8|mãk8|mo8|mu4|mu7
n|南|south|naŋ2|lam2|lam2|naŋ2|naŋ5|nan2
n|念|read|naiŋ6|liam6|liam6|naŋ6|naŋ6|nien6
nh|年|year|nieŋ2|nĩ2|nĩ2~hĩ2|nieŋ2|nieŋ5|nin7
nh||leaf|nio8|hioʔ8|hieʔ8|nio8|nio4|nio7
nh|膿|pus|nøiŋ2|laŋ2|laŋ2|neŋ2|—|nuŋ7
nh|肉|meat|nyʔ8|—|nẽk8|ny8|ny4|ny7
ń|二|two|nei6|dzi6|dzi6|noi6|ni6|ni6
ń|認|recognize|neiŋ6|dzin6|dziŋ6|noiŋ6|neŋ6|nin6
ń|日|day|niʔ8|dzit8|dzik8|noi8|ni4|ni6
ń|閏|intercalary|nouŋ6|dzun6|dzuŋ6|—|noiŋ6|—
ńh|餌|bait|nei5|dzi6|—|—|—|—
ŋ|鵝|goose|ŋie2|gia2|go2|ŋye2|ŋye5|ŋo2
ŋ|魚|fish|ŋy2|hi2|hɯ2|ŋy2|ŋy5|ŋ2
ŋ|外|outside|ŋie6|gua6|gua6|ŋye6|ŋye6|uai6
ŋ|五|five|ŋou6|gɔ6|ŋõu4|ŋo5|ŋu4|ŋ3
ŋ|銀|silver|ŋyŋ2|gun2|ŋɯŋ2|ŋeŋ2|ŋoiŋ5|nin2
ŋ|月|moon|ŋuoʔ8|geʔ8|gueʔ8|ŋye8|ŋye4|ye6
ŋ|玉|jade|ŋuo8|gik8|gek8|ŋy8|ŋy4|ny6
ŋh|艾|moxa|ŋie5|hiã6|hiã6|ŋye6|—|—
ŋh|硯|ink-stone|ŋieŋ5|hĩ6|hĩ4|ŋaiŋ6|ŋaiŋ6|—
ŋh|額|forehead|ŋieʔ8|hiaʔ8|hiaʔ8|ŋia8|—|nia7
"""
ex73 = {}
for line in EX73.strip().split('\n'):
    i, ch, gl, *f = line.split('|')
    ex73.setdefault(i, []).append(dict(ch=ch, gl=gl, **dict(zip(['fc', 'am', 'cz', 'jy', 'jo', 'sw'], f))))

inits = []
for line in INV.strip().split('\n'):
    i, place, grp, manner = line.split('|')
    inits.append(dict(i=i, place=place, grp=grp, manner=manner))
ref = {}
for line in REF.strip().split('\n'):
    p = line.split('|')
    ref[p[0]] = dict(r=dict(zip([d[0] for d in DIA], p[1:8])), src=p[8], chars=p[9])
ex = {}
for line in EX.strip().split('\n'):
    i, ch, gl, fc, am, ky, ya = line.split('|')
    ex.setdefault(i, []).append(dict(ch=ch, gl=gl, fc=fc, am=am, jy=ky, ya=ya))
bs = {}
for line in BS.strip().split('\n'):
    i, ch, oc, mc, t = line.split('|')
    bs.setdefault(i, []).append(dict(ch=ch, oc=oc, mc=mc, t=t))
for x in inits:
    r = ref.get(x['i'], {})
    x.update(r=r.get('r', {}), src=r.get('src', ''), chars=r.get('chars', ''), ex=ex.get(x['i'], []), ex73=ex73.get(x['i'], []), bs=bs.get(x['i'], []),
             note=SPECIAL.get(x['i'], ''))
missing = [x['i'] for x in inits if not x['r']]
out = dict(source='Norman 1973, 1974; the site author\'s sheet "Norman\'s Proto Min"; Baxter & Sagart 2014 §4.2.1',
           dialects=[dict(k=k, en=en, zh=zh) for k, en, zh in DIA], inits=inits, tones=TONES, contours=CONTOURS, notes=NOTES,
           tone_names=['', 'yīnpíng', 'yángpíng', 'yīnshǎng', 'yángshǎng', 'yīnqù', 'yángqù', 'yīnrù', 'yángrù', '9'])
json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(inits), 'initials;', sum(len(v) for v in ex.values()), 'Norman 1974 examples;', sum(len(v) for v in ex73.values()), 'Norman 1973 examples;', sum(len(v) for v in bs.values()), 'B&S examples; no reflexes:', missing)

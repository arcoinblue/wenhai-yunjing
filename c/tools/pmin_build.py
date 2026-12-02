# Build c/data/pmin.json for the Proto-Mǐn section of the onsets page (c/onsets.html, "Proto-Mǐn initials").
#
# Sources, transcribed below:
#   - Stops and sonorants: the site author's sheet "Norman's Proto Min", tab "initials and tone(1973)", after
#     Norman 1973, Tonal development in Min (JCL 1.2): reflexes in Fúzhōu, Xiàmén, Cháozhōu, Jiànyáng, Jiàn'ōu, Shàowǔ.
#   - Affricates and fricatives: Norman 1974, The initials of Proto-Min (JCL 2.1: 27–36), table in §7 and the
#     examples in §9: Fúzhōu (Fc), Xiàmén (Am), Jiànyáng (Ky, Kienyang), Yǒng'ān (Ya, Yungan).
#   - Tonal reflexes by initial class: Norman 1974 §8 (Fc, Am, Ky, Ya); Cháozhōu, Jiàn'ōu and Shàowǔ from the sheet.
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
b|p|p|p|p|p|pʰ||sheet|爬杷肥盤飯白平病
d|t|t|t|t|t|tʰ||sheet|茶荳踏直重
g|k|k|k|k|k|kʰ/h||sheet|茄跪橋舊妗汗
bh|pʰ|pʰ|pʰ|pʰ|pʰ|pʰ||sheet|稗皮被鼻薸伴雹曝
dh|tʰ|tʰ|tʰ|tʰ|tʰ|tʰ||sheet|柱槌啼桃頭杖蟲
gh|kʰ|kʰ|kʰ|kʰ|kʰ|kʰ||sheet|枾臼騎踦
-b|p|p|p|v|p|pʰ||sheet|𥱼吠拔薄甁
-d|t|t|t|l|t|tʰ||sheet|舵長値銅動
-g|k|k|k|k/∅|k|kʰ/h/f||sheet|咬猴厚球滑縣
p|p|p|p|p|p|p||sheet|分板半八
t|t|t|t|t|t|t||sheet|帶單短卓
k|k|k|k|k/x|k/x|k||sheet|瓜記繭角
ph|pʰ|pʰ|pʰ|pʰ|pʰ|pʰ||sheet|破譜拍蜂
th|tʰ|tʰ|tʰ|h|tʰ|tʰ||sheet|腿天鐵炭
kh|kʰ|kʰ|kʰ|kʰ|kʰ|kʰ||sheet|苦骹勸客
-p|p|p|p|v/∅|p|pʰ||sheet|飛反發楓
-t|t|t|t|l|t|tʰ||sheet|轉
-k|k|k|k|k/∅|∅|?||sheet|狗缸割
l|l|l/n|l/n|l|l|l||sheet|來犁流臘辣籠
lh|l|l/n|l/n|s|s|s||sheet|籮螺蘆露雷利狸李老劉留籃笠卵鱗郞兩聾六
m|m|m/b|m/b|m|m|m||sheet|磨賣煤梅慢蜜門盲麥命
mh|m|m|m|m|m|m||sheet|麻罵妹猫面蚊問名夢目
n|n|n/l|n/l|n|n|n||sheet|南念
nh|n|n/h|n/h|n|n|n||sheet|年膿肉
ń|n|dz|dz|n|n|n||sheet|二認日閏
ńh|n|dz||||||sheet|餌
ŋ|ŋ|ŋ/g/h|ŋ/g/h|ŋ|ŋ|ŋ/n||sheet|鷄魚外五銀月玉
ŋh|ŋ|h|h|ŋ|ŋ|ŋ/n||sheet|艾硯額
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
# The sheet numbers tones 1 yīnpíng 2 yīnshǎng 3 yīnqù 4 yīnrù 5 yángpíng 6 yángshǎng 7 yángqù 8 yángrù 9;
# its Cháozhōu, Jiàn'ōu and Shàowǔ columns are converted here to Norman's numbering.
S2N = {'1': '1', '5': '2', '2': '3', '6': '4', '3': '5', '7': '6', '4': '7', '8': '8', '9': '9', '?': '?', '': '—'}
SHEET = {  # class: [平, 上, 去, 入] per dialect cz, jo, sw (sheet numbering)
    'I':   {'cz': '1 2 3 4', 'jo': '1 2 3 4', 'sw': '1 2 3 4'},
    'II':  {'cz': '1 - 3 4', 'jo': '2 - 2 ?', 'sw': '2 - ? 2'},
    'III': {'cz': '5 6 7 8', 'jo': '3 7 7 7', 'sw': '4 2 3 4'},
    'IV':  {'cz': '5 6 7 8', 'jo': '3 7 7 7', 'sw': '5 2 7 7'},
    'V':   {'cz': '5 6 7 8', 'jo': '3 6 7 6', 'sw': '5 2 7 7'},
    'VI':  {'cz': '5 6 7 8', 'jo': '2 6 7 6', 'sw': '5 2 7 7'},
}
for cls, row in SHEET.items():
    for d, v in row.items():
        TONES.setdefault(d, {})[cls] = ' '.join(S2N.get(x, '—') if x != '-' else '—' for x in v.split())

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
    x.update(r=r.get('r', {}), src=r.get('src', ''), chars=r.get('chars', ''), ex=ex.get(x['i'], []), bs=bs.get(x['i'], []),
             note=SPECIAL.get(x['i'], ''))
missing = [x['i'] for x in inits if not x['r']]
out = dict(source='Norman 1973, 1974; the site author\'s sheet "Norman\'s Proto Min"; Baxter & Sagart 2014 §4.2.1',
           dialects=[dict(k=k, en=en, zh=zh) for k, en, zh in DIA], inits=inits, tones=TONES, notes=NOTES,
           tone_names=['', 'yīnpíng', 'yángpíng', 'yīnshǎng', 'yángshǎng', 'yīnqù', 'yángqù', 'yīnrù', 'yángrù', '9'])
json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(inits), 'initials;', sum(len(v) for v in ex.values()), 'Norman examples;', sum(len(v) for v in bs.values()), 'B&S examples; no reflexes:', missing)

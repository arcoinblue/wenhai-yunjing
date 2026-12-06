"""Build b/data/dialects/sources.json: the dialect bibliography (方言文献目録, the site author's sheet) matched to
the dialect areas of b/dialects.html.  Input: the workbook exported from the sheet (xlsx); meta.json and the
municipality list from the map build.  Only rows whose 都道府県 column names a prefecture are kept; Okinawa, Amami
and Ogasawara rows are dropped.  Each row is placed as finely as its region columns allow:
  'm' municipality (a present-day municipality, 郡, or ward named in 地点/地方 or in the title),
  'a' area (an old province, region or dialect-area name from the alias table below),
  'p' prefecture only."""
import json, re, sys, collections, openpyxl

XLSX, META, MUNI, OUT = sys.argv[1:5]
meta = json.load(open(META)); muni2 = meta['muni2']
KEYS = sorted(meta['lab'])
kpref = collections.defaultdict(list)
for k in KEYS: kpref[k.split(':')[0]].append(k)
def pshort(p): return p if p == '北海道' else p[:-1]

# ---- municipalities: name -> keys, per prefecture -------------------------------------------------
mf = json.load(open(MUNI))
M = collections.defaultdict(dict)      # pref -> name -> set(keys)
def add(p, name, ks):
    if name and len(name) >= 2: M[p].setdefault(name, set()).update(ks)
for full, lst in muni2.items():
    m = re.match(r'(北海道|東京都|京都府|大阪府|.{2,3}県)(.+)', full); p = pshort(m.group(1)); nm = m.group(2)
    ks = {k for k, _ in lst}
    add(p, nm, ks)
    w = re.match(r'(.+?市)(.+区)$', nm)                     # ward of a designated city
    if w: add(p, w.group(1), ks); add(p, w.group(1)[:-1], ks); add(p, w.group(2), ks)
    elif re.search(r'[市町村区]$', nm) and len(nm) >= 3: add(p, nm[:-1], ks)
for f in mf['features']:
    pr = f['properties']; g = pr.get('gun')
    if g and pr['pref'] < 47:
        full = pr['N03_001'] + pr['name']
        if full in muni2:
            ks = {k for k, _ in muni2[full]}; p = pshort(pr['N03_001'])
            add(p, g, ks); add(p, g[:-1], ks)

# ---- area names: old provinces, regions, dialect areas ------------------------------------------
def K(p, *names): return {f'{p}:{n}' for n in names}
ALL = lambda p: set(kpref[p])
A = {
 '北海道': {'松前': K('北海道','松前方言'), '道南': K('北海道','道南方言'), '海岸': K('北海道','海岸方言'), '海岸部': K('北海道','海岸方言'), '内陸': K('北海道','内陸方言')},
 '青森': {'津軽': K('青森','津軽方言'), '南部': K('青森','南部方言（上北）','三八方言'), '下北': K('青森','下北方言'), '上北': K('青森','南部方言（上北）'), '三八': K('青森','三八方言')},
 '岩手': {'南部': K('岩手','北部方言','中部方言','沿岸方言'), '旧南部': K('岩手','北部方言','中部方言','沿岸方言'), '盛岡藩': K('岩手','北部方言','中部方言','沿岸方言'),
          '気仙': K('岩手','南部方言'), '伊達': K('岩手','南部方言'), '旧伊達': K('岩手','南部方言'), '仙台藩': K('岩手','南部方言'), '沿岸': K('岩手','沿岸方言'), '県北': K('岩手','北部方言'), '県南': K('岩手','南部方言')},
 '秋田': {'鹿角': K('秋田','鹿角方言'), '由利': K('秋田','由利方言'), '県北': K('秋田','県北方言'), '県南': K('秋田','県南方言'), '中央': K('秋田','中央方言'), '仙北': K('秋田','県南方言'), '平鹿': K('秋田','県南方言'), '雄勝': K('秋田','県南方言')},
 '山形': {'庄内': K('山形','庄内方言'), '荘内': K('山形','庄内方言'), '最上': K('山形','最上方言'), '村山': K('山形','村山方言'), '置賜': K('山形','置賜方言')},
 '宮城': {},
 '福島': {'会津': K('福島','会津北部方言','会津南部方言','檜枝岐方言'), '南会津': K('福島','会津南部方言','檜枝岐方言'), '中通り': K('福島','中通り北部方言','中通り南部方言'),
          '浜通り': K('福島','浜通り北部方言','浜通り南部方言'), '相馬': K('福島','浜通り北部方言'), '磐城': K('福島','浜通り南部方言'), '岩代': K('福島','会津北部方言','会津南部方言','檜枝岐方言','中通り北部方言','中通り南部方言')},
 '新潟': {'佐渡': K('新潟','佐渡方言'), '越後': ALL('新潟') - K('新潟','佐渡方言'), '頸城': K('新潟','西越方言','西端越方言'), '上越': K('新潟','西越方言','西端越方言'),
          '中越': K('新潟','中越方言'), '魚沼': K('新潟','中越方言'), '西蒲原': K('新潟','中越方言'), '中蒲原': K('新潟','中越方言'), '南蒲原': K('新潟','中越方言'),
          '北蒲原': K('新潟','北越方言（岩船・北蒲原）'), '岩船': K('新潟','北越方言（岩船・北蒲原）'), '阿賀北': K('新潟','北越方言（岩船・北蒲原）'), '東蒲原': K('新潟','東蒲原方言'), '北越': K('新潟','北越方言（岩船・北蒲原）','東蒲原方言'), '秋山郷': K('新潟','中越方言')},
 '富山': {'五箇山': K('富山','五箇山方言'), '砺波': K('富山','呉西南部方言'), '呉西': K('富山','呉西北部方言','呉西南部方言'), '呉東': K('富山','呉東西部方言','呉東東部方言'), '新川': K('富山','呉東東部方言')},
 '石川': {'能登': K('石川','奥能登方言（外浦）','奥能登方言（内浦）','口能登方言','能登島方言'), '奥能登': K('石川','奥能登方言（外浦）','奥能登方言（内浦）'), '口能登': K('石川','口能登方言'),
          '加賀': K('石川','北加賀方言','南加賀方言（湖北）・白峰方言','南加賀方言（湖南）'), '白峰': K('石川','南加賀方言（湖北）・白峰方言'), '海士': K('石川','奥能登方言（外浦）'), '舳倉': K('石川','奥能登方言（外浦）'), '能登島': K('石川','能登島方言')},
 '福井': {'越前': K('福井','嶺北西部方言','嶺北東部方言','嶺南方言（敦賀）'), '若狭': K('福井','嶺南方言（若狭）'), '嶺北': K('福井','嶺北西部方言','嶺北東部方言'), '嶺南': K('福井','嶺南方言（敦賀）','嶺南方言（若狭）'), '奥越': K('福井','嶺北東部方言')},
 '山梨': {'郡内': K('山梨','東部方言（郡内）','富士方言'), '国中': ALL('山梨') - K('山梨','東部方言（郡内）','富士方言'), '奈良田': K('山梨','峡南方言'), '峡北': K('山梨','峡北方言'), '峡中': K('山梨','峡中方言'), '峡東': K('山梨','峡東方言'), '峡西': K('山梨','峡西方言'), '峡南': K('山梨','峡南方言')},
 '長野': {'北信': K('長野','北信方言','奥信濃方言'), '東信': K('長野','東信方言'), '中信': K('長野','中信方言'), '南信': K('長野','南信方言'), '奥信濃': K('長野','奥信濃方言'), '秋山郷': K('長野','奥信濃方言'), '伊那': K('長野','南信方言'), '木曽': K('長野','南信方言'), '安曇': K('長野','中信方言'), '諏訪': K('長野','南信方言')},
 '岐阜': {'飛騨': K('岐阜','飛騨方言'), '飛驒': K('岐阜','飛騨方言'), '美濃': K('岐阜','西濃方言','岐阜・中濃方言','東濃方言','郡上方言'), '西濃': K('岐阜','西濃方言'), '中濃': K('岐阜','岐阜・中濃方言'), '東濃': K('岐阜','東濃方言'), '奥美濃': K('岐阜','郡上方言')},
 '静岡': {'遠州': K('静岡','西部方言'), '遠江': K('静岡','西部方言'), '駿河': K('静岡','中部方言','井川方言'), '駿州': K('静岡','中部方言','井川方言'), '伊豆': K('静岡','東部方言'), '井川': K('静岡','井川方言')},
 '愛知': {'尾張': K('愛知','尾張方言'), '尾州': K('愛知','尾張方言'), '三河': K('愛知','西三河方言','東三河方言'), '三州': K('愛知','西三河方言','東三河方言'), '西三河': K('愛知','西三河方言'), '東三河': K('愛知','東三河方言'), '奥三河': K('愛知','東三河方言')},
 '三重': {'伊勢': K('三重','北・中勢方言','志摩・南勢方言'), '勢州': K('三重','北・中勢方言','志摩・南勢方言'), '伊賀': K('三重','伊賀方言'), '志摩': K('三重','志摩・南勢方言'), '北勢': K('三重','北・中勢方言'), '中勢': K('三重','北・中勢方言'), '南勢': K('三重','志摩・南勢方言'),
          '熊野': K('三重','南牟婁方言'), '紀州': K('三重','北牟婁方言','南牟婁方言'), '紀伊': K('三重','北牟婁方言','南牟婁方言'), '東紀州': K('三重','北牟婁方言','南牟婁方言'), '長島': K('三重','北・中勢方言','濃尾接境方言')},
 '滋賀': {'湖北': K('滋賀','湖北方言'), '湖東': K('滋賀','湖東方言'), '湖南': K('滋賀','湖南方言'), '湖西': K('滋賀','湖西方言'), '甲賀': K('滋賀','甲賀方言')},
 '京都': {'山城': K('京都','山城方言'), '丹後': K('京都','丹後方言'), '丹波': K('京都','丹波方言'), '京': K('京都','山城方言'), '京ことば': K('京都','山城方言'), '京言葉': K('京都','山城方言'), '洛中': K('京都','山城方言'), '奥丹後': K('京都','丹後方言')},
 '大阪': {'摂津': K('大阪','摂津方言','三島方言','能勢方言'), '摂州': K('大阪','摂津方言','三島方言','能勢方言'), '河内': K('大阪','北・中河内方言','南河内方言'), '和泉': K('大阪','泉北方言','泉南方言'), '泉州': K('大阪','泉北方言','泉南方言'),
          '泉北': K('大阪','泉北方言'), '泉南': K('大阪','泉南方言'), '船場': K('大阪','摂津方言'), '北河内': K('大阪','北・中河内方言'), '中河内': K('大阪','北・中河内方言'), '南河内': K('大阪','南河内方言'), '三島': K('大阪','三島方言'), '能勢': K('大阪','能勢方言')},
 '兵庫': {'但馬': K('兵庫','但馬方言'), '丹波': K('兵庫','丹波方言'), '播磨': K('兵庫','播磨方言'), '播州': K('兵庫','播磨方言'), '摂津': K('兵庫','摂津方言'), '阪神': K('兵庫','摂津方言'), '淡路': K('兵庫','淡路方言')},
 '奈良': {'吉野': K('奈良','南部方言','北部方言'), '奥吉野': K('奈良','南部方言'), '十津川': K('奈良','南部方言'), '北部': K('奈良','北部方言'), '南部': K('奈良','南部方言')},
 '和歌山': {'熊野': K('和歌山','紀南方言','奥地方言'), '紀北': K('和歌山','紀北方言'), '紀中': K('和歌山','紀中方言'), '紀南': K('和歌山','紀南方言'), '奥熊野': K('和歌山','奥地方言')},
 '鳥取': {'因幡': K('鳥取','因幡方言'), '因州': K('鳥取','因幡方言'), '伯耆': K('鳥取','東伯耆方言','西伯耆方言'), '伯州': K('鳥取','東伯耆方言','西伯耆方言'), '東伯耆': K('鳥取','東伯耆方言'), '西伯耆': K('鳥取','西伯耆方言'), '東伯': K('鳥取','東伯耆方言'), '西伯': K('鳥取','西伯耆方言')},
 '島根': {'出雲': K('島根','出雲方言'), '雲州': K('島根','出雲方言'), '石見': K('島根','石見方言'), '石州': K('島根','石見方言'), '隠岐': K('島根','隠岐方言')},
 '岡山': {'美作': K('岡山','美作方言'), '作州': K('岡山','美作方言'), '備前': K('岡山','備前方言'), '備中': K('岡山','備中北部方言','備中南部方言'), '備後': set()},
 '広島': {'安芸': K('広島','安芸方言'), '芸州': K('広島','安芸方言'), '備後': K('広島','備後方言','備後方言（福山藩域）'), '芸備': ALL('広島')},
 '山口': {'周防': K('山口','西周防方言','東周防方言','大島方言'), '防州': K('山口','西周防方言','東周防方言','大島方言'), '長門': K('山口','豊関方言','北長門方言','南長門方言'), '長州': K('山口','豊関方言','北長門方言','南長門方言')},
 '徳島': {'祖谷': K('徳島','山分方言')},
 '香川': {'東讃': K('香川','東讃方言'), '中讃': K('香川','中讃方言'), '西讃': K('香川','西讃方言'), '小豆島': K('香川','島嶼方言'), '島嶼': K('香川','島嶼方言')},
 '愛媛': {'東予': K('愛媛','東予方言'), '中予': K('愛媛','中予方言'), '南予': K('愛媛','大洲方言','宇和方言','滑南方言'), '宇和': K('愛媛','宇和方言'), '大洲': K('愛媛','大洲方言')},
 '高知': {'幡多': K('高知','幡多方言')},
 '福岡': {'筑前': K('福岡','筑前方言'), '筑後': K('福岡','筑後方言'), '豊前': K('福岡','豊日方言'), '博多': K('福岡','筑前方言'), '筑豊': K('福岡','筑前方言','豊日方言')},
 '佐賀': {'唐津': K('佐賀','唐津地区方言'), '田代': K('佐賀','田代地区方言')},
 '長崎': {'五島': K('長崎','五島方言'), '壱岐': K('長崎','壱岐方言'), '対馬': K('長崎','対馬方言'), '島原': K('長崎','北部島原方言','南部島原方言'), '彼杵': K('長崎','彼杵方言'), '北松': K('長崎','北松方言'), '北松浦': K('長崎','北松方言')},
 '熊本': {'天草': K('熊本','南部方言'), '球磨': K('熊本','南部方言'), '阿蘇': K('熊本','東部方言'), '人吉': K('熊本','南部方言')},
 '大分': {'国東': K('大分','東部方言A')},
 '宮崎': {'諸県': K('宮崎','西諸方言','北諸方言','東諸方言'), '西諸': K('宮崎','西諸方言'), '北諸': K('宮崎','北諸方言'), '東諸': K('宮崎','東諸方言')},
 '鹿児島': {'種子島': K('鹿児島','離島方言（種子島・屋久島・トカラ）'), '屋久島': K('鹿児島','離島方言（種子島・屋久島・トカラ）'), 'トカラ': K('鹿児島','離島方言（種子島・屋久島・トカラ）'), '吐噶喇': K('鹿児島','離島方言（種子島・屋久島・トカラ）'),
          '甑島': K('鹿児島','薩隅方言'), '薩摩': K('鹿児島','薩隅方言'), '大隅': K('鹿児島','薩隅方言'), '薩隅': K('鹿児島','薩隅方言')},
 '東京': {'江戸': K('東京','23区北東部方言','23区南西部方言'), '下町': K('東京','23区北東部方言'), '山の手': K('東京','23区南西部方言'), '山手': K('東京','23区南西部方言'), '多摩': K('東京','多摩東部方言','多摩西部方言'),
          '八丈': K('東京','八丈方言'), '八丈島': K('東京','八丈方言'), '青ヶ島': K('東京','八丈方言'), '伊豆諸島': K('東京','伊豆諸島（大島〜御蔵島）','八丈方言'), '伊豆大島': K('東京','伊豆諸島（大島〜御蔵島）'),
          '三宅島': K('東京','伊豆諸島（大島〜御蔵島）'), '新島': K('東京','伊豆諸島（大島〜御蔵島）'), '式根島': K('東京','伊豆諸島（大島〜御蔵島）'), '神津島': K('東京','伊豆諸島（大島〜御蔵島）'), '利島': K('東京','伊豆諸島（大島〜御蔵島）'), '御蔵島': K('東京','伊豆諸島（大島〜御蔵島）'), '23区': K('東京','23区北東部方言','23区南西部方言'), '区部': K('東京','23区北東部方言','23区南西部方言')},
 '千葉': {'房総': ALL('千葉'), '安房': K('千葉','安房・上総方言'), '房州': K('千葉','安房・上総方言'), '上総': K('千葉','安房・上総方言'), '下総': K('千葉','下総西部方言','下総東部方言'), '東総': K('千葉','下総東部方言')},
 '群馬': {}, '栃木': {}, '茨城': {}, '埼玉': {}, '神奈川': {}, '徳島_': {},
}
WHOLE = {'徳島':'阿波 阿州','香川':'讃岐 讃州','愛媛':'伊予 予州','高知':'土佐 土州','宮崎':'日向','奈良':'大和 和州','山梨':'甲斐 甲州','長野':'信濃 信州',
 '滋賀':'近江 江州','神奈川':'相模 相州','埼玉':'武蔵 武州','東京':'武蔵 武州','群馬':'上州 上野','栃木':'下野 野州','茨城':'常陸 常州','熊本':'肥後',
 '佐賀':'肥前','長崎':'肥前','大分':'豊後','山口':'防長','鳥取':'因伯','富山':'越中','和歌山':'紀州 紀伊','福井':'若越','新潟':'越佐','岐阜':'濃飛',
 '秋田':'羽後','山形':'羽前','宮城':'陸前','岩手':'陸中','青森':'陸奥','北海道':'蝦夷','福島':'奥州','兵庫':'','大阪':'','京都':''}
for p, ws in WHOLE.items():
    for w in ws.split(): A.setdefault(p, {})[w] = ALL(p)
DROP = re.compile(r'奄美|喜界|徳之島|沖永良部|永良部|与論|加計呂麻|名瀬|瀬戸内町|琉球|南島|小笠原|父島|母島')
STRIP = re.compile(r'(方言|ことば|言葉|弁|訛|地方|地区|地域|一帯|周辺|附近|付近|近在|沿岸|流域|旧|藩|領)$')
PERSON = r'[一-龥]{1,3}(?:著|編|訳|氏|博士|先生|教授|・)'
BAD = {'中央','北部','南部','東部','西部','中部','大島','中島','本町','大町','中村','東山','北方','南方','西方','東方','上野','下野','中野','大野','高田','本郷','新田'}

def candidates(t):
    t = t.strip(); out = []
    for base in [t, re.sub(r'^[市郡町村島区]', '', t)]:    # fragments left by the sheet's own extraction
        out += _strips(base)
    return [x for x in dict.fromkeys(out) if len(x) >= 2]
def _strips(t):
    out = [t]; s = t
    for _ in range(3):
        s2 = STRIP.sub('', s)
        if s2 == s: break
        s = s2; out.append(s)
    return out

# Names that are something else in the title: 江戸 as an era (江戸時代庄内方言), 南部 as 'southern' (九州西南部方言), 中津 inside 中津軽郡.
ERA = re.compile(r'江戸(時代|期|前期|中期|後期|末期)')
NANBU = re.compile(r'(?<![東西中北])南部')
LONGER = {'中津': ('中津軽', '中津川')}
def misread(p, c, title):
    if not title or c not in title: return False
    if c == '江戸': return not ERA.sub('', title).count('江戸')
    if c == '南部' and p in ('青森', '岩手'): return not NANBU.search(title) or bool(DROP.search(title)) or bool(re.search('九州|四国|関東|近畿|中国地方|北陸', title))
    if c in LONGER: return not re.sub('|'.join(LONGER[c]), '', title).count(c)
    return False
def resolve_token(p, t, title=''):
    for c in candidates(t):
        if misread(p, c, title): continue
        if c in A.get(p, {}): return A[p][c], 'a'
        if c in M[p] and c not in BAD: return M[p][c], 'm'
    return None, None

def title_munis(p, title):
    hit = set()
    for name, ks in M[p].items():
        if re.search(r'[市町村郡区]$', name) and len(name) >= 3 and name in title: hit |= ks
    return hit

wb = openpyxl.load_workbook(XLSX, read_only=True)
def rows(sheet):
    it = wb[sheet].iter_rows(values_only=True); h = next(it)
    for r in it:
        d = dict(zip(h, r))
        if any(v not in (None, '') for v in r): yield d
acc = {}
for d in rows('アクセント文献'):
    acc[(str(d['書名・論文名']), str(d['編著者']), str(d['発行年']))] = d['アクセント細分類']

E = []; byKey = collections.defaultdict(list); byPref = collections.defaultdict(list); stat = collections.Counter()
def s(v):
    v = '' if v is None else str(v).strip()
    return re.sub(r'^(\d+)\.0$', r'\1', v)
for sheet, kind in [('辞書・語彙集・方言集', 'D'), ('辞書関連文献（書評等）', 'R'), ('分野別文献', 'F')]:
    for d in rows(sheet):
        pf = s(d['都道府県'])
        if not pf: stat['no pref'] += 1; continue
        prefs = [pshort(x) for x in re.split(r'[・、,／/]', pf) if x]
        prefs = [p for p in prefs if p != '沖縄' and p in kpref]
        place = ' '.join(x for x in [s(d['地方・旧国名など']), s(d['地点（郡市町村・島など）'])] if x)
        title = s(d['書名・論文名'])
        toks = [t for t in re.split(r'[・、,／/\s]+', place) if t]
        if not prefs: stat['okinawa/none'] += 1; continue
        if toks and all(DROP.search(t) for t in toks) or DROP.search(title) and not any(resolve_token(p, t, title)[0] for p in prefs for t in toks):
            if prefs == ['鹿児島'] or prefs == ['東京'] and re.search('小笠原|父島|母島', place + title): stat['amami/ogasawara'] += 1; continue
        if len(prefs) > 1:      # a prefecture named only through a misread token (江戸 as an era -> 東京) goes when another is there
            mis = [p for p in prefs if any(misread(p, c, title) and (c in A.get(p, {}) or c in M[p]) for t in toks for c in candidates(t))
                   and not any(resolve_token(p, t, title)[0] for t in toks)]
            if len(mis) < len(prefs): prefs = [p for p in prefs if p not in mis]
        place_out = []
        for p in prefs:
            ks = set(); mk = set(); lvl = None; person = False
            for t in toks:
                r, l = resolve_token(p, t, title)
                c = candidates(t)[-1] if candidates(t) else t
                if r and re.search(re.escape(c) + PERSON, title) and len(re.findall(re.escape(c), title)) == 1:
                    person = True; continue
                if r and l == 'm': mk |= r
                if r: ks |= r; lvl = 'm' if l == 'm' or lvl == 'm' else 'a'
            if mk & set(kpref[p]): ks = mk     # a municipality is finer than a province or region named beside it
            if not ks:
                tm = title_munis(p, title)
                if tm: ks, lvl = tm, 'm'
            ks &= set(kpref[p])
            if ks and ks == set(kpref[p]): ks = set()
            if person and not ks: stat['person name, dropped'] += 1; continue
            place_out.append((p, sorted(ks), lvl if ks else 'p'))
        if len(prefs) > 1 and any(l != 'p' for _, _, l in place_out):
            place_out = [x for x in place_out if x[2] != 'p']
        if not place_out: continue
        fld = s(d.get('分野（主）') or d.get('分野')); fld2 = s(d.get('分野（副）'))
        a = acc.get((title, s(d['編著者']), s(d['発行年'])))
        i = len(E)
        E.append([kind, s(d['発行年']), title, s(d['編著者']), s(d['所収誌／書名']), s(d['発行所']), s(d.get('種別')),
                  fld, fld2, s(a), s(d['形態']), place, s(d['発行年月（補足）']), s(d['頁数/地図枚数'])])
        for p, ks, l in place_out:
            if l == 'p': byPref[p].append(i)
            for k in ks: byKey[k].append([i, l])
            stat['level ' + l] += 1
json.dump({'cols': ['kind', 'year', 'title', 'author', 'in', 'publisher', 'type', 'field', 'field2', 'accent', 'form', 'place', 'date', 'pages'],
           'E': E, 'byKey': byKey, 'byPref': byPref}, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(E), 'entries', dict(stat))

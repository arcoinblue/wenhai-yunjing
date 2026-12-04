/* Old Chinese rhymes (c/oc.html): the site author's table of Baxter & Sagart 2014's MC reflexes, with a Baxter-final
   search that lights up the cells it comes from, and several ways to arrange the cells. Data: data/oc.json (tools/oc_build.py). */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  var D, SLOTS, BYID = {}, BYGROUP = {};
  var CLS = ['K', 'Kw', 'P', 'T', 'TS'];
  var CLSN = { K: 'K', Kw: 'Kʷ', P: 'P', T: 'T', TS: 'Ts' };
  var VOWELS = ['a', 'ə', 'e', 'i', 'o', 'u'];
  var CODAS = ['', 'k', 'ŋ', 'w', 'wk', 'j', 't', 'n', 'm', 'p'];
  var CAT = {
    '1': 'division I', '2': 'division II', '4': 'division IV', '3mix': 'division III, mixed (섞인)',
    '3ind': 'division III, independent (독립)', '3cn': 'division III, chóngniǔ (중뉴)', 'tsb': 'Ts type B in a division-II rhyme',
    'A': '*A (MC -jae, -jek)', 'x': 'colour not in the legend', 'none': 'not coloured'
  };
  var CATORD = ['1', '2', '4', '3mix', '3ind', '3cn', 'tsb', 'A', 'x', 'none'];
  var ROWORD = ['A', 'Ar', 'B', 'Br'];
  var ROWN = { A: '*Cˤ-', Ar: '*Cˤr-', B: '*C-', Br: '*Cr-' };

  /* ------------------------------------------------------------ state (in the hash) */
  var st = { q: '', lay: 'groups', col: 'div', lab: 'gy', ab: false, w: false, hide: false, r: 'v', c: 'coda', s: 'none', sel: '' };
  var DEF = JSON.parse(JSON.stringify(st));
  function readHash() {
    Object.keys(DEF).forEach(function (k) { st[k] = DEF[k]; });
    var h = location.hash.replace(/^#/, '');
    h.split('&').forEach(function (kv) {
      var i = kv.indexOf('='); if (i < 0) return;
      var k = kv.slice(0, i), v;
      try { v = decodeURIComponent(kv.slice(i + 1)); } catch (e) { return; }   // a malformed % escape: skip this value
      if (k in st) st[k] = typeof st[k] === 'boolean' ? v === '1' : v;
    });
  }
  function writeHash() {
    var def = { q: '', lay: 'groups', col: 'div', lab: 'gy', ab: false, w: false, hide: false, r: 'v', c: 'coda', s: 'none', sel: '' };
    var parts = [];
    Object.keys(st).forEach(function (k) {
      if (st[k] === def[k]) return;
      if (st.lay !== 'pivot' && (k === 'r' || k === 'c' || k === 's')) return;
      parts.push(k + '=' + (typeof st[k] === 'boolean' ? (st[k] ? '1' : '0') : encodeURIComponent(st[k])));
    });
    history.replaceState(null, '', parts.length ? '#' + parts.join('&') : location.pathname + location.search);
  }

  /* ------------------------------------------------------------ names */
  function slotName(s) { return '*' + CLSN[s.cls] + (s.phar ? 'ˤ' : '') + (s.r ? 'r' : '') + s.v + s.coda; }
  function rowKey(s) { return (s.phar ? 'A' : 'B') + (s.r ? 'r' : ''); }
  function rhymeKey(s) { return s.v + s.coda; }
  function fins(s) { var o = []; s.rhymes.forEach(function (y) { y.fin.forEach(function (f) { if (o.indexOf(f) < 0) o.push(f); }); }); return o; }
  function short(s) {   // compact label for mini charts: first rhyme's base (+ when more)
    if (!s.rhymes.length) return s.text;
    var b = s.rhymes[0].base.replace(/[一二三]/, '');
    return b + (s.rhymes.length > 1 ? '⁺' : '');
  }
  function label(s) {
    if (st.lab === 'fin') { var f = fins(s); return f.length ? '-' + f.join(' -') : s.text; }
    return s.text;
  }

  /* ------------------------------------------------------------ search */
  var INITS = "tsyh tsrh dzy tsy tsh tsr dzr trh ph th tr dr nr ts dz sr zr sy zy ny kh ng p b m t d n s z k g ' x h y l".split(' ');
  var NOJ = { i: 1, ik: 1, ing: 1, 'in': 1, it: 1, ij: 1, im: 1, ip: 1, wij: 1, win: 1, wit: 1, wing: 1, wik: 1 };
  var ALLFIN = {};
  var AB = { jie: 'je', jwie: 'jwe', jij: 'ij', jwij: 'wij', jiej: 'jej', jwiej: 'jwej', jin: 'in', jwin: 'win', jit: 'it', jwit: 'wit',
    jien: 'jen', jwien: 'jwen', jiet: 'jet', jwiet: 'jwet', jiew: 'jew', jim: 'im', jip: 'ip', jiem: 'jem', jiep: 'jep',
    jieng: 'jeng', jwieng: 'jweng', jiek: 'jek', jwiek: 'jwek' };
  function normAB(f) { return AB[f] || f; }          // chóngniǔ A spelled like B
  function normW(f) { return f.replace(/^w(?=[aeiou+])/, '').replace(/^jw/, 'j'); }   // 合 like 開
  function norm(f) { if (st.ab) f = normAB(f); if (st.w) f = normW(f); return f; }
  function asFinal(tok) {
    var t = tok.replace(/ɨ/g, '+').replace(/[’‘ʼ]/g, "'");
    t = t.replace(/^-+/, '');
    if (/^[a-z+']+[XH]$/.test(t)) t = t.slice(0, -1);
    t = t.toLowerCase();
    if (ALLFIN[t]) return { f: t };
    for (var i = 0; i < INITS.length; i++) {
      var ini = INITS[i];
      if (t.indexOf(ini) === 0 && t.length > ini.length) {
        var f = t.slice(ini.length);
        if (ini.indexOf('y') >= 0 && f[0] !== 'j' && !NOJ[f]) f = 'j' + f;
        if (ALLFIN[f]) return { f: f, from: t };
      }
    }
    return null;
  }
  function parseQuery(q) {
    var toks = q.split(/[\s,;/、，]+/).filter(Boolean), want = [], bad = [], gy = [], wild = [];
    toks.forEach(function (t) {
      if (/[㐀-鿿]/.test(t)) { gy.push(t.replace(/[?？]/g, '')); return; }
      if (t.indexOf('*') >= 0) {
        var re = new RegExp('^' + t.replace(/^-+/, '').replace(/ɨ/g, '+').toLowerCase().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
        wild.push({ t: t, re: re }); return;
      }
      var a = asFinal(t);
      if (a) want.push(a); else bad.push(t);
    });
    // CJK tokens that are one word joined with the next ("支開 B")
    var gy2 = []; q.replace(/([㐀-鿿]+[開合]?)\s+([AB])(?![a-z])/g, function (m, a, b) { gy2.push(a + ' ' + b); return m; });
    return { want: want, bad: bad, gy: gy.filter(function (g) { return !/^[AB]$/.test(g); }), gy2: gy2, wild: wild };
  }
  var HITS = null, QP = null;
  function runQuery() {
    QP = st.q.trim() ? parseQuery(st.q) : null;
    if (!QP || (!QP.want.length && !QP.gy.length && !QP.wild.length)) { HITS = null; showQinfo(); return; }
    var wantN = QP.want.map(function (a) { return norm(a.f); });
    HITS = {};
    SLOTS.forEach(function (s) {
      var why = [];
      fins(s).forEach(function (f) {
        var n = norm(f);
        if (wantN.indexOf(n) >= 0) why.push(f);
        QP.wild.forEach(function (w) { if (w.re.test(f) || w.re.test(n)) why.push(f); });
      });
      s.rhymes.forEach(function (y) {
        QP.gy.forEach(function (g) {
          var gb = g.replace(/[開合]$/, '');
          if (y.gy === g || y.base === g || y.base === gb && (g === gb || y.gy.indexOf(g) === 0)) why.push(y.gy);
        });
        QP.gy2.forEach(function (g) { if (y.gy === g) why.push(y.gy); });
      });
      if (why.length) HITS[s.id] = why;
    });
    showQinfo();
  }
  function showQinfo() {
    var el = $('#qinfo');
    if (!QP) { el.hidden = true; return; }
    var n = HITS ? Object.keys(HITS).length : 0, h = [];
    h.push('<b>' + n + '</b> cell' + (n === 1 ? '' : 's'));
    var fs = QP.want.map(function (a) {
      var lab = D.finals[a.f] || '';
      return '<span class="fin">-' + esc(a.f) + '</span>' + (lab ? ' <span class="gy">' + esc(lab) + '</span>' : '') + (a.from ? ' <span class="from">(' + esc(a.from) + ')</span>' : '');
    });
    if (fs.length) h.push(fs.join(', '));
    if (QP.wild.length) h.push(QP.wild.map(function (w) { return '<span class="fin">' + esc(w.t) + '</span>'; }).join(', '));
    if (QP.gy.length) h.push(QP.gy.map(function (g) { return '<span class="gy">' + esc(g) + '</span>'; }).join(', '));
    if (QP.bad.length) h.push('<span class="bad">not a Baxter final: ' + QP.bad.map(esc).join(', ') + '</span>');
    if (n) h.push('<button type="button" class="linkish" id="showHits">list them</button>');
    el.innerHTML = h.join(' · ');
    el.hidden = false;
    var b = $('#showHits'); if (b) b.onclick = showHitList;
  }

  /* ------------------------------------------------------------ colours */
  var SHE_HUE = {}, CLS_HUE = { K: 20, Kw: 55, P: 140, T: 210, TS: 290 };
  function colourClass(s) {
    if (st.col === 'div') return 'cat-' + s.cat;
    return '';
  }
  function colourStyle(s) {
    if (st.col === 'she') { var sh = s.rhymes.length ? s.rhymes[0].she : ''; return sh ? 'background:' + hue(SHE_HUE[sh]) : ''; }
    if (st.col === 'cls') return 'background:' + hue(CLS_HUE[s.cls]);
    return '';
  }
  function hue(h) { return document.documentElement.classList.contains('lights') ? 'hsl(' + h + ' 62% 87%)' : 'hsl(' + h + ' 42% 27%)'; }
  function legend() {
    var el = $('#legend'), h = '';
    if (st.col === 'div') {
      var have = {}; SLOTS.forEach(function (s) { have[s.cat] = 1; });
      h = CATORD.filter(function (c) { return have[c]; }).map(function (c) { return '<span class="lg"><i class="sw cat-' + c + '"></i>' + esc(CAT[c]) + '</span>'; }).join('');
    } else if (st.col === 'she') {
      h = D.she.map(function (s) { return '<span class="lg cjk"><i class="sw" style="background:' + hue(SHE_HUE[s]) + '"></i>' + s + '</span>'; }).join('');
    } else if (st.col === 'cls') {
      h = CLS.map(function (c) { return '<span class="lg"><i class="sw" style="background:' + hue(CLS_HUE[c]) + '"></i>' + CLSN[c] + '</span>'; }).join('');
    }
    el.innerHTML = h; el.className = 'legend' + (st.col === 'she' ? ' she' : '');
  }

  /* ------------------------------------------------------------ cells */
  function cellHTML(s, mini) {
    var cls = ['c', colourClass(s)];
    if (HITS) cls.push(HITS[s.id] ? 'hit' : 'dim');
    if (st.sel === s.id) cls.push('sel');
    if (s.unsure) cls.push('unsure');
    if (s.note) cls.push('noted');
    var t = mini ? (st.lab === 'fin' ? (fins(s)[0] || s.text) : short(s)) : label(s);
    return '<button type="button" class="' + cls.join(' ') + '" data-id="' + s.id + '" style="' + colourStyle(s) + '" title="' +
      esc(slotName(s) + ' → ' + s.text + (fins(s).length ? '  (-' + fins(s).join(', -') + ')' : '')) + '">' + esc(t) + '</button>';
  }
  function hidden(s) { return st.hide && HITS && !HITS[s.id]; }

  /* layout 1: the sheet's blocks */
  function renderGroups() {
    var h = '<div class="groups">';
    D.layout.forEach(function (line) {
      h += '<div class="gline">';
      line.forEach(function (g) {
        var ss = BYGROUP[g] || [];
        if (st.hide && HITS && !ss.some(function (s) { return HITS[s.id]; })) return;
        var rows = [], seen = {};
        ss.forEach(function (s) { if (!seen[s.row]) { seen[s.row] = []; rows.push(s.row); } seen[s.row].push(s); });
        h += '<table class="blk"><thead><tr><th class="gname">' + esc(g) + '</th>' + CLS.map(function (c) { return '<th>' + CLSN[c] + '</th>'; }).join('') + '</tr></thead><tbody>';
        var prev = null;
        rows.forEach(function (r) {
          var list = seen[r], s0 = list[0], rk = rhymeKey(s0);
          if (st.hide && HITS && !list.some(function (s) { return HITS[s.id]; })) return;
          if (prev && prev !== rk) h += '<tr class="gap"><td colspan="6"></td></tr>';
          prev = rk;
          h += '<tr><th class="rl">' + esc(r) + '</th>';
          CLS.forEach(function (c) {
            var s = list.filter(function (x) { return x.cls === c; })[0];
            h += '<td>' + (s && !hidden(s) ? cellHTML(s) : '') + '</td>';
          });
          h += '</tr>';
        });
        h += '</tbody></table>';
      });
      h += '</div>';
    });
    return h + '</div>';
  }

  /* layout 2: vowel × coda, each rhyme a small chart (rows type A/B ± r, columns onset class) */
  function renderVC() {
    var by = {};
    SLOTS.forEach(function (s) { (by[rhymeKey(s)] = by[rhymeKey(s)] || []).push(s); });
    var fam = [['back codas', ['', 'k', 'ŋ']], ['*-w', ['w', 'wk']], ['acute codas', ['j', 't', 'n']], ['labial codas', ['m', 'p']]];
    var h = '<div class="scroll"><table class="vc"><thead><tr><th></th>';
    fam.forEach(function (f) { h += '<th colspan="' + f[1].length + '" class="fam">' + f[0] + '</th>'; });
    h += '</tr><tr><th></th>';
    fam.forEach(function (f) { f[1].forEach(function (c) { h += '<th class="coda">*-V' + (c || '') + '</th>'; }); });
    h += '</tr></thead><tbody>';
    VOWELS.forEach(function (v) {
      h += '<tr><th class="vw">*' + v + '</th>';
      fam.forEach(function (f) {
        f[1].forEach(function (c) {
          var ss = by[v + c];
          if (!ss || (st.hide && HITS && !ss.some(function (s) { return HITS[s.id]; }))) { h += '<td class="none"></td>'; return; }
          h += '<td>' + miniChart(ss, '*-' + v + c, ss[0].group) + '</td>';
        });
      });
      h += '</tr>';
    });
    return h + '</tbody></table></div>';
  }
  function miniChart(ss, title, sub) {
    var h = '<table class="mini"><caption><b>' + esc(title) + '</b> <span class="cjk">' + esc(sub) + '</span></caption><tbody>';
    ROWORD.forEach(function (rk) {
      h += '<tr><th>' + ({ A: 'ˤ', Ar: 'ˤr', B: '·', Br: 'r' })[rk] + '</th>';
      CLS.forEach(function (c) {
        var s = ss.filter(function (x) { return rowKey(x) === rk && x.cls === c; })[0];
        h += '<td>' + (s && !hidden(s) ? cellHTML(s, true) : '') + '</td>';
      });
      h += '</tr>';
    });
    return h + '</tbody></table>';
  }

  /* layout 3: any two parameters */
  var DIMS = {
    v: { n: 'OC vowel', f: function (s) { return ['*' + s.v]; }, ord: VOWELS.map(function (v) { return '*' + v; }) },
    coda: { n: 'OC coda', f: function (s) { return ['*-' + (s.coda || '∅')]; }, ord: CODAS.map(function (c) { return '*-' + (c || '∅'); }) },
    ctype: { n: 'coda type (陰 陽 入)', f: function (s) { return [/^(k|t|p|wk)$/.test(s.coda) ? '入 stop' : /^(ŋ|n|m)$/.test(s.coda) ? '陽 nasal' : '陰 open, -j, -w']; }, ord: ['陰 open, -j, -w', '陽 nasal', '入 stop'] },
    rhyme: { n: 'OC rhyme', f: function (s) { return ['*-' + s.v + s.coda]; } },
    group: { n: 'traditional group (部)', f: function (s) { return [s.group]; }, ord: null },
    type: { n: 'type A / B', f: function (s) { return [s.phar ? 'A *Cˤ-' : 'B *C-']; }, ord: ['A *Cˤ-', 'B *C-'] },
    med: { n: 'medial *-r-', f: function (s) { return [s.r ? 'with *-r-' : 'no *-r-']; }, ord: ['no *-r-', 'with *-r-'] },
    row: { n: 'type × *-r-', f: function (s) { return [ROWN[rowKey(s)]]; }, ord: ROWORD.map(function (k) { return ROWN[k]; }) },
    cls: { n: 'onset class', f: function (s) { return [CLSN[s.cls]]; }, ord: CLS.map(function (c) { return CLSN[c]; }) },
    cat: { n: 'division (sheet colour)', f: function (s) { return [CAT[s.cat]]; }, ord: CATORD.map(function (c) { return CAT[c]; }) },
    div: { n: 'MC division (等)', f: function (s) { return uniq(s.rhymes.map(function (y) { return ['', '一等', '二等', '三等', '四等'][y.div]; })); }, ord: ['一等', '二等', '三等', '四等'] },
    she: { n: 'MC 攝', f: function (s) { return uniq(s.rhymes.map(function (y) { return y.she; })); }, ord: null },
    gy: { n: 'MC rhyme (廣韻)', f: function (s) { return uniq(s.rhymes.map(function (y) { return y.base; })); }, ord: null },
    kai: { n: 'MC 開 / 合', f: function (s) { return uniq(s.rhymes.map(function (y) { return /合/.test(y.gy) || /^w|^jw/.test(y.fin[0] || '') ? '合' : '開'; })); }, ord: ['開', '合'] },
    fin: { n: 'MC final (Baxter)', f: function (s) { return fins(s).map(function (f) { return '-' + f; }); }, ord: null },
    sure: { n: 'certainty', f: function (s) { return [s.unsure ? 'marked ?' : 'not marked']; }, ord: ['not marked', 'marked ?'] },
    none: { n: '—', f: function () { return ['']; }, ord: [''] }
  };
  function uniq(a) { var o = []; a.forEach(function (x) { if (x && o.indexOf(x) < 0) o.push(x); }); return o.length ? o : ['—']; }
  var GYORD = [];
  function orderOf(dim, vals) {
    var d = DIMS[dim], ord = d.ord;
    if (dim === 'group') ord = D.groups;
    if (dim === 'she') ord = D.she;
    if (dim === 'gy' || dim === 'fin') ord = null;
    if (!ord) {
      if (dim === 'gy') return vals.sort(function (a, b) { return GYORD.indexOf(a) - GYORD.indexOf(b); });
      if (dim === 'rhyme') return vals.sort(function (a, b) { return rkOrd(a) - rkOrd(b); });
      if (dim === 'fin') return vals.sort(function (a, b) { return finOrd(a) - finOrd(b) || (a < b ? -1 : 1); });
      return vals.sort();
    }
    return vals.sort(function (a, b) { var i = ord.indexOf(a), j = ord.indexOf(b); return (i < 0 ? 999 : i) - (j < 0 ? 999 : j) || (a < b ? -1 : 1); });
  }
  function rkOrd(r) { var m = r.slice(2); return VOWELS.indexOf(m[0]) * 20 + CODAS.indexOf(m.slice(1)); }
  function finOrd(f) {   // by Guǎngyùn rhyme order of the final's label
    var lab = D.finals[f.slice(1)] || ''; var b = lab.split(/[開合 ]/)[0];
    var i = GYORD.indexOf(b); return i < 0 ? 999 : i;
  }
  function renderPivot() {
    ['r', 'c', 's'].forEach(function (k) { if (!DIMS[st[k]]) st[k] = DEF[k]; });   // a parameter the address made up
    var R = st.r, C = st.c, S = st.s;
    var cells = {}, rv = [], cv = [];
    SLOTS.forEach(function (s) {
      if (hidden(s)) return;
      DIMS[R].f(s).forEach(function (a) {
        DIMS[C].f(s).forEach(function (b) {
          if (rv.indexOf(a) < 0) rv.push(a); if (cv.indexOf(b) < 0) cv.push(b);
          var k = a + '\u0001' + b; (cells[k] = cells[k] || []).push(s);
        });
      });
    });
    rv = orderOf(R, rv); cv = orderOf(C, cv);
    var h = '<div class="scroll"><table class="pv"><thead><tr><th class="corner">' + esc(DIMS[R].n) + ' ╲ ' + esc(DIMS[C].n) + '</th>';
    cv.forEach(function (b) { h += '<th class="' + (/[㐀-鿿]/.test(b) ? 'cjk' : '') + '">' + esc(b) + '</th>'; });
    h += '</tr></thead><tbody>';
    rv.forEach(function (a) {
      h += '<tr><th class="' + (/[㐀-鿿]/.test(a) ? 'cjk' : '') + '">' + esc(a) + '</th>';
      cv.forEach(function (b) {
        var list = cells[a + '\u0001' + b] || [];
        h += '<td>' + chips(list, S) + '</td>';
      });
      h += '</tr>';
    });
    return h + '</tbody></table></div>';
  }
  function chips(list, S) {
    if (!list.length) return '';
    var showMC = ['gy', 'fin'].indexOf(st.r) < 0 && ['gy', 'fin'].indexOf(st.c) < 0;
    var groups = {}, keys = [];
    list.forEach(function (s) { DIMS[S].f(s).forEach(function (k) { if (!groups[k]) { groups[k] = []; keys.push(k); } groups[k].push(s); }); });
    keys = orderOf(S, keys);
    return keys.map(function (k) {
      var hh = S !== 'none' ? '<span class="sub' + (/[㐀-鿿]/.test(k) ? ' cjk' : '') + '">' + esc(k) + '</span>' : '';
      return '<div class="chipset">' + hh + groups[k].map(function (s) {
        var cls = ['chip', colourClass(s)];
        if (HITS) cls.push(HITS[s.id] ? 'hit' : 'dim');
        if (st.sel === s.id) cls.push('sel');
        return '<button type="button" class="' + cls.join(' ') + '" data-id="' + s.id + '" style="' + colourStyle(s) + '" title="' + esc(s.group + ' ' + s.row + ' · ' + s.text) + '">' +
          '<span class="nm">' + esc(slotName(s)) + '</span>' + (showMC ? '<span class="to">' + esc(st.lab === 'fin' ? '-' + fins(s).join(' -') : s.text) + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    }).join('');
  }

  /* ------------------------------------------------------------ detail */
  function showDetail(id) {
    var el = $('#detail'), s = BYID[id];
    st.sel = s ? id : '';
    $$('.c.sel, .chip.sel').forEach(function (b) { b.classList.remove('sel'); });
    if (!s) { el.hidden = true; writeHash(); return; }
    $$('[data-id="' + id + '"]').forEach(function (b) { b.classList.add('sel'); });
    var h = '<button type="button" class="x" aria-label="Close">×</button>';
    h += '<h2><span class="nm">' + esc(slotName(s)) + '</span> <span class="cjk">' + esc(s.group) + '</span></h2>';
    h += '<p class="meta">' + esc(s.row) + ' · ' + CLSN[s.cls] + ' · ' + (s.phar ? 'type A' : 'type B') + (s.r ? ', with *-r-' : '') + ' · sheet cell ' + esc(s.cell) + '</p>';
    h += '<p class="big ' + colourClass(s) + '" style="' + colourStyle(s) + '">' + esc(s.text) + '</p>';
    if (s.note) h += '<p class="note">Note in the sheet: ' + esc(s.note) + '</p>';
    h += '<p class="cat">' + esc(CAT[s.cat]) + '</p>';
    if (s.rhymes.length) {
      h += '<table class="rh"><thead><tr><th>Guǎngyùn</th><th>Baxter</th><th>攝</th></tr></thead><tbody>';
      s.rhymes.forEach(function (y) {
        h += '<tr><td class="cjk">' + esc(y.gy) + '</td><td>' + y.fin.map(function (f) { return '<button type="button" class="linkish fin" data-q="-' + esc(f) + '">-' + esc(f) + '</button>'; }).join(' ') + '</td><td class="cjk">' + esc(y.she) + '</td></tr>';
      });
      h += '</tbody></table><p class="hint">Click a final to find every cell with it.</p>';
    }
    if (s.ex.length) {
      h += '<h3>Examples in Baxter &amp; Sagart</h3><ul class="ex">';
      s.ex.forEach(function (e) {
        h += '<li class="' + (e.same ? '' : 'diff') + '"><span class="ch cjk">' + esc(e.ch) + '</span> <span class="oc">' + esc(e.oc) + '</span> &gt; <span class="mc">' + esc(e.mc) + '</span> &gt; <span class="py">' + esc(e.py) + '</span> <span class="tb">T' + esc(e.t) + '</span>' +
          (e.opt ? ' <span class="tag" title="Reconstructed with (r): it could belong to either row">(r)</span>' : '') +
          (e.same ? '' : ' <span class="tag warn" title="This MC final is not among the cell’s rhymes">≠ -' + esc(e.fin) + '</span>') + '</li>';
      });
      h += '</ul>';
    } else h += '<p class="muted">No example in Baxter &amp; Sagart’s tables for this cell.</p>';
    el.innerHTML = h; el.hidden = false;
    $('.x', el).onclick = function () { showDetail(''); };
    $$('[data-q]', el).forEach(function (b) { b.onclick = function () { setQuery(b.getAttribute('data-q')); }; });
    writeHash();
  }
  function showHitList() {
    var el = $('#detail'), ids = Object.keys(HITS || {});
    var h = '<button type="button" class="x" aria-label="Close">×</button><h2>' + ids.length + ' cells</h2><ul class="hits">';
    ids.forEach(function (id) {
      var s = BYID[id];
      h += '<li><button type="button" class="linkish" data-id="' + id + '"><span class="nm">' + esc(slotName(s)) + '</span></button> <span class="cjk">' + esc(s.group) + '</span> → <span class="cjk">' + esc(s.text) + '</span> <span class="muted">(' + esc(HITS[id].join(', ')) + ')</span></li>';
    });
    el.innerHTML = h + '</ul>'; el.hidden = false;
    $('.x', el).onclick = function () { el.hidden = true; };
    $$('[data-id]', el).forEach(function (b) { b.onclick = function () { showDetail(b.getAttribute('data-id')); }; });
  }

  /* ------------------------------------------------------------ render */
  function render() {
    runQuery();
    legend();
    var b = $('#board');
    b.className = 'board lay-' + st.lay + ' lab-' + st.lab + (HITS ? ' searching' : '');
    b.innerHTML = st.lay === 'vc' ? renderVC() : st.lay === 'pivot' ? renderPivot() : renderGroups();
    $('#pivotOpts').hidden = st.lay !== 'pivot';
    if (st.sel && BYID[st.sel]) $$('[data-id="' + st.sel + '"]', b).forEach(function (x) { x.classList.add('sel'); });
    writeHash();
  }
  function setQuery(q) { st.q = q; $('#q').value = q; render(); }

  function init() {
    readHash();
    SLOTS = D.slots;
    SLOTS.forEach(function (s) {
      BYID[s.id] = s; (BYGROUP[s.group] = BYGROUP[s.group] || []).push(s);
      s.rhymes.forEach(function (y) { y.fin.forEach(function (f) { ALLFIN[f] = 1; }); if (GYORD.indexOf(y.base) < 0) GYORD.push(y.base); });
    });
    Object.keys(D.finals).forEach(function (f) { ALLFIN[f] = 1; });
    // Guǎngyùn order of the rhymes (by 攝, then as listed)
    var SHEORD = D.she; GYORD.sort(function (a, b) {
      var sa = SHEORD.indexOf(SLOTS.reduce(function (x, s) { return x || (s.rhymes.filter(function (y) { return y.base === a; })[0] || {}).she; }, '')),
        sb = SHEORD.indexOf(SLOTS.reduce(function (x, s) { return x || (s.rhymes.filter(function (y) { return y.base === b; })[0] || {}).she; }, ''));
      return sa - sb;
    });
    D.she.forEach(function (s, i) { SHE_HUE[s] = Math.round(i * 360 / D.she.length); });
    // controls
    var opts = Object.keys(DIMS).map(function (k) { return '<option value="' + k + '">' + esc(DIMS[k].n) + '</option>'; }).join('');
    $('#pRow').innerHTML = opts; $('#pCol').innerHTML = opts; $('#pSub').innerHTML = opts.replace('>—<', '>nothing<');
    syncControls();
    var t;
    $('#q').addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { st.q = $('#q').value; render(); }, 120); });
    $('#sform').addEventListener('submit', function (e) { e.preventDefault(); st.q = $('#q').value; render(); });
    $('#optAB').onchange = function () { st.ab = this.checked; render(); };
    $('#optW').onchange = function () { st.w = this.checked; render(); };
    $('#optHide').onchange = function () { st.hide = this.checked; render(); };
    $$('input[name=lay]').forEach(function (r) { r.onchange = function () { st.lay = r.value; render(); }; });
    $$('input[name=col]').forEach(function (r) { r.onchange = function () { st.col = r.value; render(); if (st.sel) showDetail(st.sel); }; });
    $$('input[name=lab]').forEach(function (r) { r.onchange = function () { st.lab = r.value; render(); }; });
    $('#pRow').onchange = function () { st.r = this.value; render(); };
    $('#pCol').onchange = function () { st.c = this.value; render(); };
    $('#pSub').onchange = function () { st.s = this.value; render(); };
    $('#pSwap').onclick = function () { var x = st.r; st.r = st.c; st.c = x; $('#pRow').value = st.r; $('#pCol').value = st.c; render(); };
    $('#board').addEventListener('click', function (e) {
      var b = e.target.closest('[data-id]'); if (b) showDetail(b.getAttribute('data-id'));
    });
    $$('.lightswitch').forEach(function (b) { b.addEventListener('click', function () { setTimeout(render, 0); }); });
    window.addEventListener('hashchange', function () { readHash(); syncControls(); render(); if (st.sel) showDetail(st.sel); });
    render();
    if (st.sel) showDetail(st.sel);
  }
  function syncControls() {
    $('#q').value = st.q;
    $('#optAB').checked = st.ab; $('#optW').checked = st.w; $('#optHide').checked = st.hide;
    $$('input[name=lay]').forEach(function (r) { r.checked = r.value === st.lay; });
    $$('input[name=col]').forEach(function (r) { r.checked = r.value === st.col; });
    $$('input[name=lab]').forEach(function (r) { r.checked = r.value === st.lab; });
    $('#pRow').value = st.r; $('#pCol').value = st.c; $('#pSub').value = st.s;
  }
  fetch('data/oc.json?v=1').then(function (r) { return r.json(); }).then(function (d) { D = d; init(); })
    .catch(function () { $('#board').innerHTML = '<p class="muted">Could not load the data.</p>'; });
})();

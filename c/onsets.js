/* Old Chinese onsets (c/onsets.html): Baxter & Sagart 2014's onset correspondences (ch. 4), with a search by
   Middle Chinese initial that lights up where it comes from, and several arrangements. Data: data/onsets.json
   (tools/onsets_build.py). Shares its look with oc.html (oc.css). */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  var D, CELLS, BYID = {}, MC = {}, MCORD = [], BYZ = {};
  var CLS = ['唇', '舌頭', '舌上', '齒頭', '正齒二', '正齒三', '半齒', '牙', '喉', '半舌'];
  var CLS_HUE = { '唇': 140, '舌頭': 205, '舌上': 235, '齒頭': 285, '正齒二': 315, '正齒三': 345, '半齒': 15, '牙': 45, '喉': 75, '半舌': 175 };
  var QZ = ['全清', '次清', '全濁', '次濁'], QZ_HUE = { '全清': 205, '次清': 45, '全濁': 345, '次濁': 140 };
  var MANNER = { vl: 'voiceless', asp: 'aspirated', vd: 'voiced', nas: 'nasal', res: 'voiced liquid', fric: 'fricative', vlres: 'voiceless resonant' };
  var MANNER_ORD = ['vl', 'asp', 'vd', 'fric', 'nas', 'res', 'vlres'], MANNER_HUE = { vl: 205, asp: 45, vd: 345, fric: 285, nas: 140, res: 175, vlres: 15 };
  var PLACE_ORD = ['labial', 'dental', 'liquid', 'sibilant', 'velar', 'labiovelar', 'uvular', 'labiouvular', 'glottal'];
  var ATT = { none: 'no preinitial', tight: 'tight preinitial', loose: 'loose preinitial' };
  var COND = { '': 'regular', F: 'before front vowels', E: 'eastern dialect', W: 'western dialect', alt: 'alternative (~)', pred: 'predicted', '?': 'uncertain' };

  var st = { q: '', lay: 'grid', col: 'cls', lab: 'z', f: true, ew: true, pred: true, hide: false, inf: true, r: 'place', c: 'pre', s: 'none', sel: '' };
  var DEF = JSON.parse(JSON.stringify(st));
  function readHash() {
    Object.keys(DEF).forEach(function (k) { st[k] = DEF[k]; });
    location.hash.replace(/^#/, '').split('&').forEach(function (kv) {
      var i = kv.indexOf('='); if (i < 0) return;
      var k = kv.slice(0, i), v;
      try { v = decodeURIComponent(kv.slice(i + 1)); } catch (e) { return; }   // a malformed % escape: skip this value
      if (k in st) st[k] = typeof st[k] === 'boolean' ? v === '1' : v;
    });
  }
  function writeHash() {
    var parts = [];
    Object.keys(st).forEach(function (k) {
      if (st[k] === DEF[k]) return;
      if (st.lay !== 'pivot' && (k === 'r' || k === 'c' || k === 's')) return;
      parts.push(k + '=' + (typeof st[k] === 'boolean' ? (st[k] ? '1' : '0') : encodeURIComponent(st[k])));
    });
    history.replaceState(null, '', parts.length ? '#' + parts.join('&') : location.pathname + location.search);
  }

  /* ------------------------------------------------------------ names and reflexes */
  function cid(c) { return c.i + '|' + c.pre + '|' + c.t + '|' + (c.r ? 'r' : ''); }
  function ocName(c) {
    var i = c.i, base = i.replace(/ʰ/, ''), asp = i.indexOf('ʰ') >= 0;
    var s = base + (c.t === 'A' ? 'ˤ' : '');
    if (asp) s = base + 'ʰ' + (c.t === 'A' ? 'ˤ' : '');
    return '*' + (c.pre ? c.pre + '.' : '') + s + (c.r ? 'r' : '') + '-';
  }
  function counted(m) {
    if (m.c === 'F' && !st.f) return false;
    if ((m.c === 'E' || m.c === 'W') && !st.ew) return false;
    if (m.c === 'pred' && !st.pred) return false;
    return true;
  }
  function refl(c) { return c.mc.filter(counted); }
  function mcLabel(m) { return st.lab === 'b' ? m.b + (m.w ? 'w' : '') + '-' : MC[m.b].z; }
  function condMark(m) { return { F: 'ᶠ', E: 'ᴱ', W: 'ᵂ', alt: '~', pred: '', '?': '?' }[m.c] || ''; }

  /* ------------------------------------------------------------ search */
  var HITS = null, QP = null, PMHITS = null, PD = null, PM = {};
  function parseQuery(q) {
    var toks = q.split(/[\s,;/、，]+/).filter(Boolean), want = {}, bad = [], shown = [], pm = {};
    toks.forEach(function (t) {
      if (/^(\*|pm:)/i.test(t)) {   // a Proto-Mǐn initial: *bh, *-dz, pm:tšh
        var y = normPM(t.replace(/^(\*|pm:)/i, ''));
        if (PM[y]) { pm[y] = 1; shown.push('*' + y); } else bad.push(t);
        return;
      }
      var x = t.replace(/[’‘ʼ]/g, "'").replace(/-+$/, '').replace(/^-+/, '');
      if (CLS.indexOf(x) >= 0 || QZ.indexOf(x) >= 0) {
        D.mc.forEach(function (m) { if (m.cls === x || m.qz === x) want[m.b] = 1; }); shown.push(x); return;
      }
      if (/^[㐀-鿿]+$/.test(x)) {
        var ok = false;
        Array.prototype.forEach.call(x, function (ch) { var z = ch === '幇' ? '幫' : ch === '禪' ? '常' : ch === '喻' ? '以' : ch; if (BYZ[z]) { want[BYZ[z]] = 1; ok = true; } });
        if (ok) shown.push(x); else bad.push(t); return;
      }
      x = x.toLowerCase();
      if (x === 'xw') x = 'x'; if (x === 'khw') x = 'kh';
      if (MC[x]) { want[x] = 1; shown.push(x + '-'); } else bad.push(t);
    });
    return { want: want, bad: bad, shown: shown, pm: pm };
  }
  function normPM(x) {
    return x.replace(/ʰ/g, 'h').replace(/['’]/g, 'h').replace(/γ/g, 'ɣ').replace(/^(0|ø|Ø)$/, '∅');
  }
  var PMRE = /\*-?(?:džh|dzh|tšh|tsh|dž|dz|tš|ts|ph|th|kh|bh|dh|gh|mh|nh|ŋh|lh|ńh|[pbtdkgmnŋńlszšžxɣɦʔ∅])/g;
  function pmOf(c) {   // Proto-Mǐn initials named in the B&S table row of an OC cell
    var o = []; (c.pmin || '').replace(PMRE, function (m) { m = m.slice(1); if (PM[m] && o.indexOf(m) < 0) o.push(m); return m; });
    return o;
  }
  function runQuery() {
    QP = st.q.trim() ? parseQuery(st.q) : null;
    PMHITS = null;
    if (!QP || (!Object.keys(QP.want).length && !Object.keys(QP.pm).length)) { HITS = null; showQinfo(); return; }
    HITS = {};
    CELLS.forEach(function (c) {
      var why = refl(c).filter(function (m) { return QP.want[m.b]; });
      pmOf(c).forEach(function (y) { if (QP.pm[y]) why.push({ pm: y }); });
      if (why.length) HITS[c.id] = why;
    });
    if (Object.keys(QP.pm).length) PMHITS = QP.pm;
    showQinfo();
  }
  function showQinfo() {
    var el = $('#qinfo');
    if (!QP) { el.hidden = true; return; }
    var n = HITS ? Object.keys(HITS).length : 0, h = ['<b>' + n + '</b> onset' + (n === 1 ? '' : 's')];
    var ws = Object.keys(QP.want).map(function (b) { return '<span class="fin">' + esc(b) + '-</span> <span class="gy">' + MC[b].z + '</span>'; })
      .concat(Object.keys(QP.pm).map(function (y) { return '<span class="fin">Proto-Mǐn *' + esc(y) + '</span>'; }));
    if (ws.length) h.push(ws.join(', '));
    if (QP.bad.length) h.push('<span class="bad">not an MC or Proto-Mǐn initial: ' + QP.bad.map(esc).join(', ') + '</span>');
    if (n) h.push('<button type="button" class="linkish" id="showHits">list them</button>');
    el.innerHTML = h.join(' · '); el.hidden = false;
    var b = $('#showHits'); if (b) b.onclick = showHitList;
  }

  /* ------------------------------------------------------------ colours */
  function hue(h) { return document.documentElement.classList.contains('lights') ? 'hsl(' + h + ' 62% 86%)' : 'hsl(' + h + ' 42% 27%)'; }
  function colourOf(c, m) {
    m = m || refl(c)[0];
    if (st.col === 'manner') return hue(MANNER_HUE[INIT[c.i].manner]);
    if (!m) return '';
    if (st.col === 'cls') return hue(CLS_HUE[MC[m.b].cls]);
    if (st.col === 'qz') return hue(QZ_HUE[MC[m.b].qz]);
    return '';
  }
  function legend() {
    var el = $('#legend'), items = [];
    if (st.lay === 'pm') {
      el.className = 'legend';
      el.innerHTML = ['I', 'II', 'III', 'IV', 'V', 'VI'].map(function (g) {
        return '<span class="lg"><i class="sw" style="background:' + hue(GRP_HUE[g]) + '"></i>' + g + ' · ' + { I: 'voiceless', II: 'softened voiceless', III: 'voiced aspirate, voiceless resonant', IV: 'plain voiced', V: 'plain resonant', VI: 'softened voiced' }[g] + '</span>';
      }).join('') + '<span class="lg"><i class="sw inf"></i>inferred from B&amp;S’s rules</span><div class="quad-key"><span>ˤ</span><span>ˤr</span><span>·</span><span>r</span></div><span class="side-note">Proto-Mǐn tonal class (Norman); type A above, B below; without *-r- left, with *-r- right</span>';
      $('#colOpts').hidden = true; $('#infOpt').hidden = false;
      return;
    }
    $('#colOpts').hidden = false; $('#infOpt').hidden = true;
    if (st.col === 'cls') items = CLS.map(function (k) { return [hue(CLS_HUE[k]), k, 1]; });
    else if (st.col === 'qz') items = QZ.map(function (k) { return [hue(QZ_HUE[k]), k, 1]; });
    else if (st.col === 'manner') items = MANNER_ORD.map(function (k) { return [hue(MANNER_HUE[k]), MANNER[k]]; });
    el.className = 'legend' + (st.col === 'cls' || st.col === 'qz' ? ' she' : '');
    el.innerHTML = items.map(function (x) { return '<span class="lg' + (x[2] ? ' cjk' : '') + '"><i class="sw" style="background:' + x[0] + '"></i>' + esc(x[1]) + '</span>'; }).join('') +
      (st.lay === 'grid' ? '<div class="quad-key"><span>ˤ</span><span>ˤr</span><span>·</span><span>r</span></div><span class="side-note">each cell: type A above, B below; without *-r- left, with *-r- right</span>' : '');
  }

  /* ------------------------------------------------------------ one sub-cell */
  function subHTML(c) {
    if (!c) return '<span class="q empty"></span>';
    var rs = refl(c);
    if (!c.mc.length) return '<span class="q none" title="' + esc(ocName(c) + ': no clear example (' + c.src + ')') + '"></span>';
    if (st.hide && HITS && !HITS[c.id]) return '<span class="q empty"></span>';
    var cls = ['q', 'c'];
    if (HITS) cls.push(HITS[c.id] ? 'hit' : 'dim');
    if (st.sel === c.id) cls.push('sel');
    if (c.mc.every(function (m) { return m.c === 'pred'; })) cls.push('pred');
    if (c.implied) cls.push('impl');
    var main = rs.filter(function (m) { return !m.c || m.c === 'alt' || m.c === '?' || m.c === 'pred'; });
    var labs = []; (main.length ? main : rs).forEach(function (m) { var l = mcLabel(m); if (labs.indexOf(l) < 0) labs.push(l); });
    var lab = labs.slice(0, 2).join(st.lab === 'b' ? ' ' : '');
    var more = rs.length > (main.length ? Math.min(main.length, 2) : 2) ? '⁺' : '';
    if (!rs.length) lab = '·';
    var tip = ocName(c) + ' → ' + c.mc.map(function (m) { return m.b + '- ' + MC[m.b].z + (m.c ? ' (' + COND[m.c] + ')' : ''); }).join(', ') + '  [' + c.src + ']';
    return '<button type="button" class="' + cls.join(' ') + '" data-id="' + c.id + '" style="background:' + colourOf(c) + '" title="' + esc(tip) + '">' + esc(lab) + '<sup>' + more + '</sup></button>';
  }

  /* layout 1: initial × preinitial, each cell split A/B × ±r */
  var INIT = {};
  function renderGrid(sub) {
    sub = sub || subHTML;
    var pres = D.pres;
    var activePre = pres.filter(function (p) { return CELLS.some(function (c) { return c.pre === p.s && (!st.hide || !HITS || HITS[c.id]); }); });
    var h = '<div class="scroll"><table class="ongrid"><thead><tr><th></th>';
    var prevAtt = null;
    activePre.forEach(function (p) {
      h += '<th class="pre' + (prevAtt && prevAtt !== p.att ? ' sep' : '') + '" title="' + esc(ATT[p.att]) + '">' + (p.s ? '*' + esc(p.s) + '.' : '∅') + '</th>';
      prevAtt = p.att;
    });
    h += '</tr></thead><tbody>';
    var prevPlace = null;
    D.inits.forEach(function (x) {
      var rowCells = CELLS.filter(function (c) { return c.i === x.s; });
      if (!rowCells.length) return;
      if (st.hide && HITS && !rowCells.some(function (c) { return HITS[c.id]; })) return;
      if (x.place !== prevPlace) h += '<tr class="place"><th colspan="' + (activePre.length + 1) + '">' + x.place + '</th></tr>';
      prevPlace = x.place;
      h += '<tr><th class="ini">*' + esc(x.s) + '</th>';
      prevAtt = null;
      activePre.forEach(function (p) {
        var get = function (t, r) { return BYID[x.s + '|' + p.s + '|' + t + '|' + (r ? 'r' : '')]; };
        var any = get('A', false) || get('A', true) || get('B', false) || get('B', true);
        h += '<td class="' + (prevAtt && prevAtt !== p.att ? 'sep' : '') + '">' + (any ? '<div class="quad">' +
          sub(get('A', false)) + sub(get('A', true)) + sub(get('B', false)) + sub(get('B', true)) + '</div>' : '') + '</td>';
        prevAtt = p.att;
      });
      h += '</tr>';
    });
    return h + '</tbody></table></div>';
  }

  /* layout 2: by MC initial: what each comes from */
  function renderMC() {
    var by = {};
    CELLS.forEach(function (c) { refl(c).forEach(function (m) { (by[m.b] = by[m.b] || []).push([c, m]); }); });
    var h = '<div class="mcl">', prevCls = null;
    MCORD.forEach(function (b) {
      var list = by[b] || [];
      if (st.hide && HITS && !list.some(function (x) { return HITS[x[0].id]; })) return;
      var m = MC[b];
      if (m.cls !== prevCls) h += '<h3 class="cjk">' + m.cls + '</h3>';
      prevCls = m.cls;
      var groups = { none: [], tight: [], loose: [] };
      list.forEach(function (x) { groups[preAtt(x[0].pre)].push(x); });
      h += '<div class="mcrow"><div class="mchead" style="background:' + hue(st.col === 'qz' ? QZ_HUE[m.qz] : CLS_HUE[m.cls]) + '"><span class="z cjk">' + m.z + '</span><span class="b">' + esc(b) + '-</span><span class="n">' + list.length + '</span></div><div class="mcsrc">';
      ['none', 'tight', 'loose'].forEach(function (a) {
        if (!groups[a].length) return;
        h += '<div class="chipset"><span class="sub">' + ATT[a] + '</span>' + groups[a].map(function (x) { return chip(x[0], x[1], true); }).join('') + '</div>';
      });
      h += '</div></div>';
    });
    return h + '</div>';
  }
  function preAtt(p) { return p === '' ? 'none' : /ə$/.test(p) ? 'loose' : 'tight'; }
  function chip(c, m, noTo) {
    var cls = ['chip'];
    if (HITS) cls.push(HITS[c.id] ? 'hit' : 'dim');
    if (st.sel === c.id) cls.push('sel');
    if (m && m.c) cls.push('cond');
    var col = st.col === 'manner' ? hue(MANNER_HUE[INIT[c.i].manner]) : colourOf(c, m);
    return '<button type="button" class="' + cls.join(' ') + '" data-id="' + c.id + '" style="background:' + col + '" title="' + esc(c.oc + ' [' + c.src + ']') + '">' +
      '<span class="nm">' + esc(ocName(c)) + '</span>' + (m && m.c ? '<span class="cd">' + esc(condMark(m) || m.c) + '</span>' : '') +
      (noTo ? '' : '<span class="to">' + refl(c).map(function (x) { return esc(mcLabel(x)) + condMark(x); }).join(' ') + '</span>') + '</button>';
  }

  /* layout 3: any two parameters */
  var DIMS = {
    place: { n: 'OC place', f: function (c) { return [INIT[c.i].place]; }, ord: PLACE_ORD },
    manner: { n: 'OC manner', f: function (c) { return [MANNER[INIT[c.i].manner]]; }, ord: MANNER_ORD.map(function (k) { return MANNER[k]; }) },
    ini: { n: 'OC main initial', f: function (c) { return ['*' + c.i]; }, ord: null },
    pre: { n: 'preinitial', f: function (c) { return [c.pre ? '*' + c.pre + '.' : '∅']; }, ord: null },
    att: { n: 'attachment', f: function (c) { return [ATT[preAtt(c.pre)]]; }, ord: ['no preinitial', 'tight preinitial', 'loose preinitial'] },
    type: { n: 'type A / B', f: function (c) { return [c.t === 'A' ? 'A *Cˤ-' : 'B *C-']; }, ord: ['A *Cˤ-', 'B *C-'] },
    med: { n: 'medial *-r-', f: function (c) { return [c.r ? 'with *-r-' : 'no *-r-']; }, ord: ['no *-r-', 'with *-r-'] },
    mc: { n: 'MC initial (字母)', f: function (c) { return refl(c).map(function (m) { return MC[m.b].z; }); }, ord: null },
    cls: { n: 'MC class (七音)', f: function (c) { return uniq(refl(c).map(function (m) { return MC[m.b].cls; })); }, ord: CLS },
    qz: { n: 'MC voicing (清濁)', f: function (c) { return uniq(refl(c).map(function (m) { return MC[m.b].qz; })); }, ord: QZ },
    cond: { n: 'condition (F, E/W…)', f: function (c) { return uniq(refl(c).map(function (m) { return COND[m.c]; })); }, ord: ['regular', 'before front vowels', 'eastern dialect', 'western dialect', 'alternative (~)', 'predicted', 'uncertain'] },
    src: { n: 'B&S table', f: function (c) { return [c.src]; }, ord: null },
    none: { n: '—', f: function () { return ['']; }, ord: [''] }
  };
  function uniq(a) { var o = []; a.forEach(function (x) { if (x && o.indexOf(x) < 0) o.push(x); }); return o.length ? o : ['—']; }
  var ZORD = [], IORD = [], PORD = [];
  function orderOf(dim, vals) {
    var ord = DIMS[dim].ord;
    if (dim === 'mc') ord = ZORD; if (dim === 'ini') ord = IORD; if (dim === 'pre') ord = PORD;
    if (dim === 'src') return vals.sort(function (a, b) { return srcKey(a) - srcKey(b); });
    if (!ord) return vals.sort();
    return vals.sort(function (a, b) { var i = ord.indexOf(a), j = ord.indexOf(b); return (i < 0 ? 999 : i) - (j < 0 ? 999 : j); });
  }
  function srcKey(s) { var m = /(\d+)\.(\d+)/.exec(s); return m ? +m[1] * 1000 + +m[2] : 99999; }
  function renderPivot() {
    var R = st.r, C = st.c, S = st.s, cells = {}, rv = [], cv = [];
    CELLS.forEach(function (c) {
      if (!c.mc.length || !refl(c).length) return;
      if (st.hide && HITS && !HITS[c.id]) return;
      DIMS[R].f(c).forEach(function (a) {
        DIMS[C].f(c).forEach(function (b) {
          if (rv.indexOf(a) < 0) rv.push(a); if (cv.indexOf(b) < 0) cv.push(b);
          var k = a + '\u0001' + b; (cells[k] = cells[k] || []).push(c);
        });
      });
    });
    rv = orderOf(R, rv); cv = orderOf(C, cv);
    var showTo = R !== 'mc' && C !== 'mc';
    var h = '<div class="scroll"><table class="pv"><thead><tr><th class="corner">' + esc(DIMS[R].n) + ' ╲ ' + esc(DIMS[C].n) + '</th>';
    cv.forEach(function (b) { h += '<th class="' + (/[㐀-鿿]/.test(b) ? 'cjk' : '') + '">' + esc(b) + '</th>'; });
    h += '</tr></thead><tbody>';
    rv.forEach(function (a) {
      h += '<tr><th class="' + (/[㐀-鿿]/.test(a) ? 'cjk' : '') + '">' + esc(a) + '</th>';
      cv.forEach(function (b) {
        var list = cells[a + '\u0001' + b] || [], groups = {}, keys = [];
        list.forEach(function (c) { DIMS[S].f(c).forEach(function (k) { if (!groups[k]) { groups[k] = []; keys.push(k); } groups[k].push(c); }); });
        keys = orderOf(S, keys);
        h += '<td>' + keys.map(function (k) {
          return '<div class="chipset">' + (S !== 'none' ? '<span class="sub' + (/[㐀-鿿]/.test(k) ? ' cjk' : '') + '">' + esc(k) + '</span>' : '') +
            groups[k].map(function (c) { return chip(c, null, !showTo); }).join('') + '</div>';
        }).join('') + '</td>';
      });
      h += '</tr>';
    });
    return h + '</tbody></table></div>';
  }

  /* ------------------------------------------------------------ detail */
  function showDetail(id) {
    if (/^pm:/.test(id || '')) return showPM(id.slice(3));
    if (st.lay === 'pm' && BYID[id]) {
      st.sel = id; $$('.sel').forEach(function (b) { b.classList.remove('sel'); });
      $$('[data-id="' + id + '"]', $('#board')).forEach(function (b) { b.classList.add('sel'); });
      return showCellPM(BYID[id]);
    }
    return showOC(id);
  }
  function showOC(id) {
    var el = $('#detail'), c = BYID[id];
    st.sel = c ? id : '';
    $$('.sel').forEach(function (b) { b.classList.remove('sel'); });
    if (!c) { el.hidden = true; writeHash(); return; }
    $$('[data-id="' + id + '"]').forEach(function (b) { b.classList.add('sel'); });
    var x = INIT[c.i];
    var h = '<button type="button" class="x" aria-label="Close">×</button>';
    h += '<h2><span class="nm">' + esc(ocName(c)) + '</span></h2>';
    h += '<p class="meta">' + esc(x.place + ', ' + MANNER[x.manner]) + ' · ' + esc(c.pre ? ATT[preAtt(c.pre)] + ' *' + c.pre + '.' : 'no preinitial') + ' · type ' + c.t + (c.r ? ', with *-r-' : '') + '</p>';
    if (!c.mc.length) h += '<p class="muted">Baxter &amp; Sagart list this combination with no clear example.</p>';
    else {
      h += '<div class="mcbig">' + c.mc.map(function (m) {
        var mm = MC[m.b];
        return '<button type="button" class="mcb" data-q="' + esc(m.b) + '" style="background:' + colourOf(c, m) + '" title="Find every onset giving ' + esc(m.b) + '-"><span class="z cjk">' + mm.z + '</span><span class="b">' + esc(m.b + (m.w ? 'w' : '')) + '-</span>' +
          (m.c ? '<span class="cd">' + esc(COND[m.c]) + '</span>' : '') + '</button>';
      }).join('') + '</div>';
      h += '<p class="hint">Click an initial to find every onset that gives it.</p>';
    }
    h += '<table class="rh"><tbody>' +
      '<tr><th>In the book</th><td class="nm">' + esc(c.oc) + ' <span class="muted">(' + (/^§/.test(c.src) ? esc(c.src) : 'Table ' + esc(c.src)) + ')</span></td></tr>' +
      '<tr><th>Proto-Mǐn</th><td>' + pmLinks(c.pmin) + '</td></tr><tr><th>Vietnamese</th><td>' + esc(c.vn) + '</td></tr><tr><th>Proto-Hmong-Mien</th><td>' + esc(c.phm) + '</td></tr></tbody></table>';
    if (c.implied) h += '<p class="note">The table row has no *-r-; it is taken to cover *-r- too, since the table gives no separate *-r- row for this initial.</p>';
    var sib = CELLS.filter(function (o) { return o.i === c.i && o.pre === c.pre && o.id !== c.id && o.mc.length; });
    if (sib.length) h += '<h3>Same initial and preinitial</h3><div class="chipset">' + sib.map(function (o) { return chip(o, null, false); }).join('') + '</div>';
    el.innerHTML = h; el.hidden = false;
    $('.x', el).onclick = function () { showDetail(''); };
    $$('[data-q]', el).forEach(function (b) { b.onclick = function () { setQuery(b.getAttribute('data-q')); }; });
    $$('[data-id]', el).forEach(function (b) { b.onclick = function () { showDetail(b.getAttribute('data-id')); }; });
    $$('[data-pm]', el).forEach(function (b) { b.onclick = function () { showDetail('pm:' + b.getAttribute('data-pm')); }; });
    writeHash();
  }
  function pmLinks(s) {
    return esc(s).replace(PMRE, function (m) { var y = m.slice(1); return PM[y] ? '<button type="button" class="linkish pmlink" data-pm="' + esc(y) + '">' + m + '</button>' : m; });
  }
  function showHitList() {
    var el = $('#detail'), ids = Object.keys(HITS || {});
    ids.sort(function (a, b) { return CELLS.indexOf(BYID[a]) - CELLS.indexOf(BYID[b]); });
    var h = '<button type="button" class="x" aria-label="Close">×</button><h2>' + ids.length + ' onsets</h2><ul class="hits">';
    ids.forEach(function (id) {
      var c = BYID[id];
      h += '<li><button type="button" class="linkish" data-id="' + id + '"><span class="nm">' + esc(ocName(c)) + '</span></button> → ' +
        HITS[id].map(function (m) { return m.pm ? 'Proto-Mǐn *' + esc(m.pm) : '<span class="cjk">' + MC[m.b].z + '</span> ' + esc(m.b) + '-' + (m.c ? ' <span class="muted">(' + esc(COND[m.c]) + ')</span>' : ''); }).join(', ') + ' <span class="muted">T' + esc(c.src) + '</span></li>';
    });
    el.innerHTML = h + '</ul>'; el.hidden = false;
    $('.x', el).onclick = function () { el.hidden = true; };
    $$('[data-id]', el).forEach(function (b) { b.onclick = function () { showDetail(b.getAttribute('data-id')); }; });
  }

  /* ------------------------------------------------------------ Proto-Mǐn (Norman 1973, 1974) */
  var GRP_HUE = { I: 205, II: 175, III: 345, IV: 285, V: 140, VI: 45 };
  var PMDIA = ['fc', 'am', 'cz', 'jy', 'jo', 'sw', 'ya'];
  function pmSources(y) { return CELLS.filter(function (c) { return c.mc.length && pmOf(c).indexOf(y) >= 0; }); }
  // Proto-Mǐn for an OC cell: the form in Baxter & Sagart's table row, or (if none) one inferred from their rules (§4.2.1)
  var PL = { p: 'lab', ph: 'lab', b: 'lab', m: 'lab', t: 'den', th: 'den', d: 'den', n: 'den', tr: 'den', trh: 'den', dr: 'den', nr: 'den', l: 'lat',
    ts: 'sib', tsh: 'sib', dz: 'sib', tsr: 'sib', tsrh: 'sib', dzr: 'sib', tsy: 'pal', tsyh: 'pal', dzy: 'pal', ny: 'pal', k: 'vel', kh: 'vel', g: 'vel', ng: 'vel' };
  var NASAL_MC = { m: 1, n: 1, nr: 1, ny: 1, ng: 1 };
  var SYM = {
    lab: { I: 'p', asp: 'ph', II: '-p', IV: 'b', III: 'bh', VI: '-b', V: 'm', R: 'mh' },
    den: { I: 't', asp: 'th', II: '-t', IV: 'd', III: 'dh', VI: '-d', V: 'n', R: 'nh' },
    lat: { V: 'l', R: 'lh' },
    sib: { I: 'ts', asp: 'tsh', II: '-ts', IV: 'dz', III: 'dzh', VI: '-dz' },
    pal: { I: 'tš', asp: 'tšh', II: '-tš', IV: 'dž', III: 'džh', VI: '-dž', V: 'ń', R: 'nh' },   // *ńh merged with *nh (Norman 1973 §4.6)
    vel: { I: 'k', asp: 'kh', II: '-k', IV: 'g', III: 'gh', VI: '-g', V: 'ŋ', R: 'ŋh' }
  };
  var RULE = {
    I: 'a voiceless unaspirated onset, alone or after tight *C.', asp: 'an aspirated onset, alone or after *C. or a loose preinitial (aspirates do not soften)',
    II: 'a voiceless stop or affricate after a loose preinitial (softening)', IV: 'a voiced obstruent alone, or any stop after tight *N.',
    III: 'a voiced obstruent after tight *C., or any stop after *m.', VI: 'a voiced stop or affricate after a loose preinitial (softening)',
    V: 'a voiced resonant with no preinitial', R: 'a voiced resonant after a voiceless preinitial *C.', N: 'an onset that becomes a nasal in Middle Chinese'
  };
  function inferPM(c) {
    var rs = c.mc.filter(function (m) { return !m.c || m.c === 'alt'; }); if (!rs.length) return null;
    var b = rs[0].b, pl = PL[b]; if (!pl) return null;
    var man = INIT[c.i].manner, pre = c.pre, loose = /ə$/.test(pre), t;
    if (NASAL_MC[b] && (man === 'vl' || man === 'asp' || man === 'vd')) { if (pre === 'm' || pre === 'N') t = 'V'; else return null; }
    else if (man === 'vl' || man === 'asp' || man === 'vd') {
      if (loose) t = man === 'asp' ? 'asp' : man === 'vl' ? 'II' : 'VI';
      else if (pre === 'N') t = 'IV';
      else if (pre === 'm') t = 'III';
      else if (pre === 'C') t = man === 'vd' ? 'III' : man === 'asp' ? 'asp' : 'I';
      else if (pre === '') t = man === 'vl' ? 'I' : man === 'asp' ? 'asp' : 'IV';
      else return null;
    } else if (man === 'nas' || man === 'res') {
      if (c.i === 'l') return null;
      if (pre === '') t = 'V'; else if (pre === 'C') t = 'R'; else return null;
    } else return null;
    var y = SYM[pl][t]; return y ? { y: y, why: RULE[t] } : null;
  }
  function pmFor(c) {
    var a = pmOf(c);
    if (a.length) return { ids: a, how: 'bs' };
    if (st.inf && c.mc.length) { var r = inferPM(c); if (r) return { ids: [r.y], how: 'rule', why: r.why }; }
    return { ids: [], how: '' };
  }
  function subPM(c) {
    if (!c) return '<span class="q empty"></span>';
    if (!c.mc.length) return '<span class="q none" title="' + esc(ocName(c) + ': no clear example (' + c.src + ')') + '"></span>';
    if (st.hide && HITS && !HITS[c.id]) return '<span class="q empty"></span>';
    var f = pmFor(c);
    var cls = ['q', 'c', 'pmq'];
    if (HITS) cls.push(HITS[c.id] ? 'hit' : 'dim');
    if (st.sel === c.id) cls.push('sel');
    if (!f.ids.length) cls.push('nopm');
    if (f.how === 'rule') cls.push('inf');
    var g = f.ids.length ? PM[f.ids[0]].grp : null;
    var tip = ocName(c) + (f.ids.length ? ' → Proto-Mǐn *' + f.ids.join(', *') + (f.how === 'rule' ? ' (inferred from Baxter & Sagart’s rules)' : '  [B&S ' + c.src + ': ' + c.pmin + ']') : ': no Proto-Mǐn form');
    return '<button type="button" class="' + cls.join(' ') + '" data-id="' + c.id + '" style="' + (g ? 'background:' + hue(GRP_HUE[g]) : '') + '" title="' + esc(tip) + '">' +
      (f.ids.length ? esc(f.ids.slice(0, 2).join('/')) + (f.ids.length > 2 ? '<sup>⁺</sup>' : '') : '·') + '</button>';
  }
  function renderPM() {
    var h = '<p class="pmintro">Each Old Chinese onset with its Proto-Mǐn initial (Norman’s system): type A above, B below; without *-r- left, with *-r- right. Solid: the Proto-Mǐn form in Baxter &amp; Sagart’s tables. Dashed: inferred from their rules (§4.2.1). Colour: Norman’s tonal class. Click a cell for the modern Mǐn descendants.</p>';
    return h + renderGrid(subPM);
  }
  function showPM(y) {
    var el = $('#detail'), x = PM[y];
    st.sel = x ? 'pm:' + y : '';
    $$('.sel').forEach(function (b) { b.classList.remove('sel'); });
    if (!x) { el.hidden = true; writeHash(); return; }
    $$('[data-pm="' + y + '"]', $('#board')).forEach(function (b) { b.classList.add('sel'); });
    var h = '<button type="button" class="x" aria-label="Close">×</button>';
    h += '<h2><span class="nm">Proto-Mǐn *' + esc(y) + '</span></h2>';
    h += pmBlock(y, true);
    el.innerHTML = h; el.hidden = false;
    wirePanel(el, y);
  }
  function wirePanel(el, y) {
    $('.x', el).onclick = function () { showDetail(''); };
    $$('[data-id]', el).forEach(function (b) { b.onclick = function () { showDetail(b.getAttribute('data-id')); }; });
    $$('[data-pm]', el).forEach(function (b) { b.onclick = function () { showDetail('pm:' + b.getAttribute('data-pm')); }; });
    $$('[data-oc]', el).forEach(function (b) { b.onclick = function () { showOC(b.getAttribute('data-oc')); }; });
    var go = $('#pmGo', el); if (go) go.onclick = function () { setQuery('*' + go.getAttribute('data-y')); };
    writeHash();
  }
  function showCellPM(c) {
    var el = $('#detail'), f = pmFor(c), x = INIT[c.i];
    var h = '<button type="button" class="x" aria-label="Close">×</button>';
    h += '<h2><span class="nm">' + esc(ocName(c)) + '</span></h2>';
    h += '<p class="meta">' + esc(x.place + ', ' + MANNER[x.manner]) + ' · ' + esc(c.pre ? ATT[preAtt(c.pre)] + ' *' + c.pre + '.' : 'no preinitial') + ' · type ' + c.t + (c.r ? ', with *-r-' : '') +
      ' · MC ' + c.mc.map(function (m) { return '<span class="cjk">' + MC[m.b].z + '</span> ' + esc(m.b) + '-' + (m.c ? ' (' + esc(COND[m.c]) + ')' : ''); }).join(', ') +
      ' · <button type="button" class="linkish" data-oc="' + esc(c.id) + '">Old Chinese details</button></p>';
    if (!f.ids.length) {
      h += '<p class="muted">Baxter &amp; Sagart give no Proto-Mǐn form for this onset' + (st.inf ? ', and their general rules do not decide one (fricatives, glides, and onsets with *s., *p., *t., *k. are left out).' : '.') + '</p>';
    } else {
      h += '<div class="pmhead">' + f.ids.map(function (y) {
        return '<button type="button" class="pmbig" data-pm="' + esc(y) + '" style="background:' + hue(GRP_HUE[PM[y].grp]) + '"><span class="sym">*' + esc(y) + '</span><span class="cd">Proto-Mǐn, class ' + PM[y].grp + '</span></button>';
      }).join('') + '</div>';
      h += '<p class="hint">' + (f.how === 'bs' ? 'Baxter &amp; Sagart, ' + (/^§/.test(c.src) ? esc(c.src) : 'Table ' + esc(c.src)) + ': ' + esc(c.oc) + ', Proto-Mǐn ' + esc(c.pmin) + '.' :
        'Not in Baxter &amp; Sagart’s table; inferred from their rules (§4.2.1): ' + esc(f.why) + ', with the place of articulation of the Middle Chinese initial.') + '</p>';
      f.ids.forEach(function (y) { h += (f.ids.length > 1 ? '<h3 class="pmsub">*' + esc(y) + '</h3>' : '') + pmBlock(y, false); });
    }
    el.innerHTML = h; el.hidden = false;
    wirePanel(el, f.ids[0]);
  }
  function pmBlock(y, full) {
    var x = PM[y], h = '';
    h += '<p class="meta">' + esc(x.manner) + ', ' + esc(x.place) + ' · tonal class ' + x.grp + '</p>';
    // reflexes
    h += '<h3>In the modern dialects</h3><table class="rh pmr"><tbody>';
    PD.dialects.forEach(function (d) {
      var v = x.r[d.k];
      h += '<tr><th>' + esc(d.en) + ' <span class="cjk muted">' + d.zh + '</span></th><td class="rx">' + (v ? esc(v) : '<span class="muted">—</span>') + '</td></tr>';
    });
    h += '</tbody></table><p class="hint">' + (x.src === 'N74' ? 'Norman 1974, §7 (Jiànyáng = his Kienyang, Yǒng’ān = Yungan); not given there for Cháozhōu, Jiàn’ōu, Shàowǔ.' :
      'Norman 1973, §§2–4 (his Kienyang, Kienow = Jiànyáng, Jiàn’ōu); no Yǒng’ān data.') + ' “~” predictable variants, “/” unconditioned ones.</p>';
    // tones
    var T = PD.tones;
    h += '<h3>Tones of class ' + x.grp + '</h3><table class="rh pmt"><thead><tr><th></th><th>*1 平</th><th>*2 上</th><th>*3 去</th><th>*4 入</th></tr></thead><tbody>';
    PD.dialects.forEach(function (d) {
      var row = T[d.k] && T[d.k][x.grp]; if (!row) return;
      var ct = (PD.contours || {})[d.k] || {};
      h += '<tr><th>' + esc(d.en) + '</th>' + row.split(' ').map(function (t) {
        var parts = t.split('/');
        return '<td title="' + esc(parts.map(function (u) { return (PD.tone_names[+u] || '') + (ct[u] ? ' [' + ct[u] + ']' : ''); }).join(' / ')) + '">' + esc(t) +
          (parts.some(function (u) { return ct[u]; }) ? '<span class="ct">' + esc(parts.map(function (u) { return ct[u] || '–'; }).join('/')) + '</span>' : '') + '</td>';
      }).join('') + '</tr>';
    });
    h += '</tbody></table><p class="hint">Modern tone categories numbered as in Norman 1973 (1 yīnpíng, 2 yángpíng, 3 yīnshǎng, 4 yángshǎng, 5 yīnqù, 6 yángqù, 7 yīnrù, 8 yángrù, 9 the extra Northern Mǐn tone). Small numbers: tone values (Chao). Fúzhōu, Xiàmén, Jiànyáng, Yǒng’ān: Norman 1974 §8; Cháozhōu, Jiàn’ōu, Shàowǔ: Norman 1973. In class V, Norman 1974’s 3/6 (Jiànyáng 3/5) for *2 includes the sonorant words with upper-register tones listed in Norman 1973 §4.2.</p>';
    // examples
    if (x.ex73 && x.ex73.length) {
      h += '<h3>Examples (Norman 1973)</h3><div class="scroll"><table class="rh pmx"><thead><tr><th></th><th>Fúzhōu</th><th>Xiàmén</th><th>Cháozhōu</th><th>Jiànyáng</th><th>Jiàn’ōu</th><th>Shàowǔ</th></tr></thead><tbody>' +
        x.ex73.map(function (e) { return '<tr><th><span class="cjk ch">' + esc(e.ch || '') + '</span> <span class="muted">' + esc(e.gl) + '</span></th>' + ['fc', 'am', 'cz', 'jy', 'jo', 'sw'].map(function (k) { return '<td>' + esc(e[k]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    }
    if (x.ex.length) {
      h += '<h3>Examples (Norman 1974)</h3><table class="rh pmx"><thead><tr><th></th><th>Fúzhōu</th><th>Xiàmén</th><th>Jiànyáng</th><th>Yǒng’ān</th></tr></thead><tbody>' +
        x.ex.map(function (e) { return '<tr><th><span class="cjk ch">' + esc(e.ch || '') + '</span> <span class="muted">' + esc(e.gl) + '</span></th><td>' + esc(e.fc) + '</td><td>' + esc(e.am) + '</td><td>' + esc(e.jy) + '</td><td>' + esc(e.ya) + '</td></tr>'; }).join('') + '</tbody></table>';
    } else if (x.chars && !(x.ex73 && x.ex73.length)) h += '<h3>Example words</h3><p class="cjk chars">' + esc(x.chars) + '</p>';
    if (x.bs.length) {
      h += '<h3>Old Chinese examples (Baxter &amp; Sagart)</h3><ul class="ex">' + x.bs.map(function (e) {
        return '<li><span class="ch cjk">' + esc(e.ch) + '</span> <span class="oc">' + esc(e.oc) + '</span> &gt; <span class="mc">' + esc(e.mc) + '</span> <span class="tb">T' + esc(e.t) + '</span></li>';
      }).join('') + '</ul>';
    }
    h += '<h3>Where it comes from</h3><p class="pmnote">' + esc(PD.notes[x.grp] || '') + (x.note ? ' ' + esc(x.note) : '') + '</p>';
    var src = pmSources(y);
    if (src.length) {
      h += '<p class="hint">' + src.length + ' Old Chinese onset' + (src.length === 1 ? '' : 's') + ' with Proto-Mǐn *' + esc(y) + ' in Baxter &amp; Sagart’s tables' + (full ? ':' : '.') + '</p>' +
        (full ? '<div class="chipset">' + src.map(function (c) { return chip(c, null, false); }).join('') + '</div>' : '') +
        '<p><button type="button" class="btn sm" id="pmGo" data-y="' + esc(y) + '">Light them up</button></p>';
    }
    h += '<p class="hint">Baxter &amp; Sagart’s account, paraphrased (§4.2.1).</p>';
    return h;
  }

  /* ------------------------------------------------------------ render */
  function render() {
    runQuery(); legend();
    var b = $('#board');
    b.className = 'board lay-' + st.lay + ' lab-' + st.lab + (HITS ? ' searching' : '');
    b.innerHTML = st.lay === 'mc' ? renderMC() : st.lay === 'pivot' ? renderPivot() : st.lay === 'pm' ? renderPM() : renderGrid();
    $('#pivotOpts').hidden = st.lay !== 'pivot';
    if (st.sel) $$('[data-id="' + st.sel + '"]', b).forEach(function (x) { x.classList.add('sel'); });
    writeHash();
  }
  function setQuery(q) { st.q = q; $('#q').value = q; render(); }
  function syncControls() {
    $('#q').value = st.q;
    $('#optF').checked = st.f; $('#optEW').checked = st.ew; $('#optPred').checked = st.pred; $('#optHide').checked = st.hide; $('#optInf').checked = st.inf;
    $$('input[name=lay]').forEach(function (r) { r.checked = r.value === st.lay; });
    $$('input[name=col]').forEach(function (r) { r.checked = r.value === st.col; });
    $$('input[name=lab]').forEach(function (r) { r.checked = r.value === st.lab; });
    $('#pRow').value = st.r; $('#pCol').value = st.c; $('#pSub').value = st.s;
  }
  function init() {
    readHash();
    CELLS = D.cells;
    D.inits.forEach(function (x) { INIT[x.s] = x; IORD.push('*' + x.s); });
    D.pres.forEach(function (p) { PORD.push(p.s ? '*' + p.s + '.' : '∅'); });
    D.mc.forEach(function (m) { MC[m.b] = m; MCORD.push(m.b); BYZ[m.z] = m.b; ZORD.push(m.z); });
    // order cells as the grid: by initial, preinitial, type, r
    CELLS.forEach(function (c) { c.id = cid(c); BYID[c.id] = c; });
    CELLS.sort(function (a, b) {
      return IORD.indexOf('*' + a.i) - IORD.indexOf('*' + b.i) || PORD.indexOf(a.pre ? '*' + a.pre + '.' : '∅') - PORD.indexOf(b.pre ? '*' + b.pre + '.' : '∅') ||
        (a.t < b.t ? -1 : a.t > b.t ? 1 : 0) || (a.r - b.r);
    });
    var opts = Object.keys(DIMS).map(function (k) { return '<option value="' + k + '">' + esc(DIMS[k].n) + '</option>'; }).join('');
    $('#pRow').innerHTML = opts; $('#pCol').innerHTML = opts; $('#pSub').innerHTML = opts.replace('>—<', '>nothing<');
    syncControls();
    var t;
    $('#q').addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { st.q = $('#q').value; render(); }, 120); });
    $('#sform').addEventListener('submit', function (e) { e.preventDefault(); st.q = $('#q').value; render(); });
    [['#optF', 'f'], ['#optEW', 'ew'], ['#optPred', 'pred'], ['#optHide', 'hide'], ['#optInf', 'inf']].forEach(function (p) { $(p[0]).onchange = function () { st[p[1]] = this.checked; render(); }; });
    $$('input[name=lay]').forEach(function (r) { r.onchange = function () { st.lay = r.value; render(); }; });
    $$('input[name=col]').forEach(function (r) { r.onchange = function () { st.col = r.value; render(); if (st.sel) showDetail(st.sel); }; });
    $$('input[name=lab]').forEach(function (r) { r.onchange = function () { st.lab = r.value; render(); }; });
    $('#pRow').onchange = function () { st.r = this.value; render(); };
    $('#pCol').onchange = function () { st.c = this.value; render(); };
    $('#pSub').onchange = function () { st.s = this.value; render(); };
    $('#pSwap').onclick = function () { var x = st.r; st.r = st.c; st.c = x; $('#pRow').value = st.r; $('#pCol').value = st.c; render(); };
    $('#board').addEventListener('click', function (e) {
      var p = e.target.closest('[data-pm]'); if (p) return showDetail('pm:' + p.getAttribute('data-pm'));
      var b = e.target.closest('[data-id]'); if (b) showDetail(b.getAttribute('data-id'));
    });
    $$('.lightswitch').forEach(function (b) { b.addEventListener('click', function () { setTimeout(function () { render(); if (st.sel) showDetail(st.sel); }, 0); }); });
    window.addEventListener('hashchange', function () { readHash(); syncControls(); render(); if (st.sel) showDetail(st.sel); });
    render();
    if (st.sel) showDetail(st.sel);
  }
  Promise.all([fetch('data/onsets.json?v=2').then(function (r) { return r.json(); }), fetch('data/pmin.json?v=2').then(function (r) { return r.json(); })])
    .then(function (a) { D = a[0]; PD = a[1]; PD.inits.forEach(function (x) { PM[x.i] = x; }); init(); })
    .catch(function () { $('#board').innerHTML = '<p class="muted">Could not load the data.</p>'; });
})();

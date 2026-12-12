// Chinese transcription (transcription.html). Data: data/transcription.json (tools/build_transcription.py).
// Address: transcription.html#c=<Tangut character> · #z=<Chinese character> · #w=<search> · #m=<rhymes|finals|initials|tones>[&s=<韻部>]
// The Chinese side of the tables is the Menggu Ziyun 蒙古字韻 (the reading of each pair: p.g).
(function () {
  'use strict';
  var TONES = ['平', '上', '去', '入'];
  var ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  var MARK = { a: 'āáǎàa', e: 'ēéěèe', i: 'īíǐìi', o: 'ōóǒòo', u: 'ūúǔùu', 'ü': 'ǖǘǚǜü' };
  function pyMark(m) {   // [pinyin, tone] -> pinyin with its tone mark
    if (!m) return '';
    var s = m[0].replace(/v/g, 'ü'), t = m[1], k = s.indexOf('a') >= 0 ? s.indexOf('a') : s.indexOf('e') >= 0 ? s.indexOf('e') : s.indexOf('ou') >= 0 ? s.indexOf('o') : -1;
    if (k < 0) for (var x = s.length - 1; x >= 0; x--) if ('iouü'.indexOf(s[x]) >= 0) { k = x; break; }
    return k < 0 ? s : s.slice(0, k) + MARK[s[k]][t - 1] + s.slice(k + 1);
  }
  var KIND = { t: 'transcription only', s: 'surname', a: 'has a meaning' };
  var $ = function (id) { return document.getElementById(id); };
  var app = $('trApp'), main = $('trMain'), det = $('trDetail');
  var D = null, P = [], TG = {}, ZI = {}, ZT = {}, ZP = [], COL = {}, RH = {}, WT = {}, WZ = {};
  var S = { tab: 'c', c: '', z: '', w: '', kind: '', view: 'rhymes', cnt: 'p', bu: '', sel: null, qm: '' };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(n) { return n.toLocaleString('en-US'); }
  function plain(s) { return s.normalize('NFD').replace(/[̀-ͯ¹²·ꞏˑ.]/g, '').replace(/ü/g, 'v').toLowerCase(); }
  function isTg(x) { var c = x.codePointAt(0); return c >= 0x17000 && c <= 0x18d8f; }
  function isHan(x) { var c = x.codePointAt(0); return (c >= 0x3400 && c <= 0x9fff) || (c >= 0x20000 && c <= 0x323af); }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function enc(s) { return encodeURIComponent(s); }
  function tgA(c, cls) { return '<a class="tgc' + (cls ? ' ' + cls : '') + '" href="#c=' + enc(c) + '">' + esc(c) + '</a>'; }
  function ziA(z, cls) { return '<a class="zh' + (cls ? ' ' + cls : '') + '" lang="zh" href="#z=' + enc(z) + '">' + esc(z) + '</a>'; }
  function clsOf(e) {
    if (!e.col) return '<span class="muted">not in the rhyme tables</span>';
    var r = RH[e.rh];
    return '<i>' + esc(COL[e.col][2]) + '-</i> · rhyme ' + e.rh + ' <i>' + esc(r ? r.ghc : '') + '</i> · tone ' + e.tone + (e.w ? ' · -w-' : '');
  }
  function tableLink(e) {
    if (!e.col || !RH[e.rh]) return '';
    var sec = e.tone === 1 ? (e.w ? 3 : 1) : (e.w ? 4 : 2);
    return '<a href="tables.html#c=' + RH[e.rh].chart + '&s=' + sec + '-' + e.deng + '-' + e.col + '">rhyme table</a>';
  }
  function pp(s) { return '<span class="pp">' + esc(s) + '</span>'; }
  function clsG(g) { return '<i>' + esc(g.it || '∅') + '-</i> · <span class="zh" lang="zh">' + esc(g.bu) + '</span> <i>-' + esc(g.ft) + '</i> · <span class="zh" lang="zh">' + g.tn + '</span>'; }

  // ------------------------------------------------------------------ address
  function parse(h) {
    h = h.replace(/^#/, ''); try { h = decodeURIComponent(h); } catch (e) { /* a stray % in a typed address */ } var p = {};
    h.split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i < 0) p[kv] = ''; else p[kv.slice(0, i)] = kv.slice(i + 1); });
    if ('z' in p) { S.tab = 'z'; S.z = p.z; }
    else if ('w' in p) { S.tab = 'w'; S.w = p.w; }
    else if ('m' in p) {
      S.tab = 'm'; S.sel = null;
      if (['rhymes', 'finals', 'initials', 'tones'].indexOf(p.m) >= 0) S.view = p.m;
      if (p.s) S.bu = p.s;
    }
    else { S.tab = 'c'; S.c = p.c || ''; }
  }
  function setHash(h) { try { if (location.hash !== h) history.pushState(null, '', h); } catch (e) { try { location.hash = h; } catch (e2) { /* the page still works */ } } }
  function go(h) { parse(h); setHash(h); render(); }
  function mHash() { return '#m=' + S.view + (S.view === 'finals' ? '&s=' + S.bu : ''); }

  // ------------------------------------------------------------------ render
  function render() {
    app.dataset.tab = S.tab;
    Array.prototype.forEach.call(document.querySelectorAll('#views button'), function (b) { b.classList.toggle('on', b.dataset.t === S.tab); });
    Array.prototype.forEach.call($('cKind').children, function (b) { b.classList.toggle('on', b.dataset.v === S.kind); });
    if (S.tab !== 'm') closeDetail();
    if (S.tab === 'c') renderChars(); else if (S.tab === 'z') renderZi(); else if (S.tab === 'w') renderWords(); else renderMC();
    document.title = (S.tab === 'c' && S.c ? S.c + ' · ' : S.tab === 'z' && S.z ? S.z + ' · ' : S.tab === 'm' ? 'Menggu Ziyun · ' : '') + 'Chinese transcription · 文海 / The Tangut Wenhai';
  }
  function show(html) { main.innerHTML = html; main.scrollTop = 0; }

  // ---- Tangut characters
  function tgTiles(list, sub) {
    return '<div class="tiles">' + list.map(function (e) {
      return '<a class="k-' + e.k + '" href="#c=' + enc(e.c) + '" title="' + esc(e.en) + '"><span class="g">' + esc(e.c) + '</span><span class="v">' + esc(e.ghc) + '</span><span class="n">' + (sub ? sub(e) : e.z.length) + '</span></a>';
    }).join('') + '</div>';
  }
  var KEYLINE = '<p class="keyline">Under each character: GHC reading and the number of Chinese characters.<i class="t"></i>transcription only<i class="s"></i>surname<i class="a"></i>has a meaning of its own</p>';
  function wordRows(list, hlT, hlZ) {
    return '<table class="wl"><tbody>' + list.map(function (w) {
      var zs = Array.from(w.zh);
      return '<tr><td class="w">' + Array.from(w.w).map(function (c) { return tgA(c, c === hlT ? 'hl' : ''); }).join('') + '</td><td class="r">' + esc(w.ghc) + '</td><td class="zh">' +
        zs.map(function (z) { return ziA(z, z === hlZ ? 'hl' : ''); }).join('') + '</td><td>' + esc(w.en) + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  function charPage(c) {
    var back = '<a class="back" href="#c=">← All characters</a>';
    return back + TG[c].map(function (e) {
      var oth = function (z) { return uniq(ZP[z].map(function (p) { return p.e.c; })).filter(function (x) { return x !== c; }); };
      var rows = e.pairs.map(function (p) {
        var z = p.z, g = p.g, o = oth(p.zi);
        return '<tr><td class="z">' + ziA(z.z) + (g && g.t !== z.z ? '<span class="t" lang="zh">' + esc(g.t) + '</span>' : '') + '</td>' +
          (g ? '<td class="ph">' + pp(g.pp) + '</td><td class="mc">' + esc(g.tr) + (p.q ? '<span class="q" title="Several Menggu Ziyun readings; the gloss does not decide">?</span>' : '') + (z.g.length > 1 ? '<span class="tag">' + z.g.length + ' entries</span>' : '') + '</td><td class="cl">' + clsG(g) + '</td>'
            : '<td colspan="3" class="muted">not in the Menggu Ziyun</td>') +
          '<td><i>' + esc(pyMark(p.m)) + '</i></td>' +
          '<td class="oth">' + o.slice(0, 12).map(function (x) { return tgA(x); }).join('') + (o.length > 12 ? ' +' + (o.length - 12) : '') + '</td></tr>';
      }).join('');
      var ws = WT[c] || [];
      return '<div class="pg"><div class="hd"><span class="g">' + esc(c) + '</span><div><div><span class="rd">' + esc(e.ghc) + '</span></div><div class="sys"><span><b>GX</b>' + esc(e.gx) + '</span>' + (e.mb ? '<span><b>MB</b>' + esc(e.mb) + '</span>' : '') + (e.miy ? '<span><b>Miyake</b>' + esc(e.miy) + '</span>' : '') + '</div>' +
        '<div class="cls">' + clsOf(e) + (e.pos ? ' · Wenhai ' + esc(e.pos) : ' · not in the Wenhai') + tableLink(e) + '</div></div></div>' +
        '<p class="gl"><span class="kd ' + e.k + '">' + KIND[e.k] + '</span>' + esc(e.en) + '<span class="zh" lang="zh">' + esc(e.zh) + '</span></p>' +
        '<h2>Chinese characters it transcribes <span class="muted">' + e.z.length + '</span></h2>' +
        '<table><thead><tr><th>character</th><th colspan="2">Menggu Ziyun</th><th>initial · 韻部 final · tone</th><th>modern</th><th>other Tangut characters for it</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        (ws.length ? '<h2>Dictionary words spelled with it <span class="muted">' + ws.length + '</span></h2>' + wordRows(ws.slice(0, 60), c) + (ws.length > 60 ? '<p class="muted">' + (ws.length - 60) + ' more in the Words tab: search ' + esc(c) + '.</p>' : '') : '') + '</div>';
    }).join('');
  }
  function renderChars() {
    if (S.c && TG[S.c]) { show(charPage(S.c)); return; }
    var q = $('qc').value.trim(), list = D.tg.slice(), head = '';
    if (S.kind) list = list.filter(function (e) { return e.k === S.kind; });
    var tgs = Array.from(q).filter(isTg), hans = Array.from(q).filter(isHan);
    if (S.c && !q) head = '<p class="stats">' + esc(S.c) + ' is not glossed as transcribing Chinese.</p>';
    if (tgs.length) {
      list = list.filter(function (e) { return tgs.indexOf(e.c) >= 0; });
      head = '<p class="stats">' + (list.length ? list.length + ' of the characters typed transcribe Chinese.' : 'None of these characters is glossed as transcribing Chinese.') + '</p>';
    } else if (hans.length) {
      var zs = []; hans.forEach(function (h) { (ZT[h] || []).forEach(function (i) { if (zs.indexOf(i) < 0) zs.push(i); }); });
      list = list.filter(function (e) { return e.z.some(function (p) { return zs.indexOf(p[0]) >= 0; }); });
      head = '<p class="stats">' + (list.length ? list.length + ' Tangut character' + (list.length > 1 ? 's transcribe ' : ' transcribes ') + esc(hans.join(' ')) + '.' : 'No Tangut character is glossed as transcribing ' + esc(hans.join(' ')) + '.') + '</p>';
    } else if (q) {
      var k = plain(q);
      var py = list.filter(function (e) { return e.py.indexOf(k) >= 0; }), rd = list.filter(function (e) { return py.indexOf(e) < 0 && plain(e.ghc).indexOf(k) === 0; });
      list = py.concat(rd);
      head = '<p class="stats">' + (list.length ? py.length + ' transcribe Chinese <i>' + esc(k) + '</i>' + (rd.length ? '; ' + rd.length + ' more are read <i>' + esc(k) + '…</i> (GHC)' : '') + '.' : 'Nothing for <i>' + esc(k) + '</i>. Type pinyin without tones (<i>guang</i>, <i>lv</i>) or a GHC reading.') + '</p>';
    } else {
      list.sort(function (a, b) { return b.z.length - a.z.length; });
      var n = 0; list.forEach(function (e) { n += e.z.length; });
      head += '<p class="stats">' + num(list.length) + ' Tangut characters' + (S.kind ? ' (' + KIND[S.kind] + ')' : '') + ' transcribe ' + num(uniq([].concat.apply([], list.map(function (e) { return e.z.map(function (p) { return p[0]; }); }))).length) + ' Chinese characters in ' + num(n) + ' pairs. Most Chinese characters first.</p>';
    }
    show(head + KEYLINE + tgTiles(list));
  }

  // ---- Chinese characters
  function ziPage(i) {
    var z = D.zi[i], ps = ZP[i], used = {}; ps.forEach(function (p) { if (p.gi >= 0) used[p.gi] = 1; });
    var ws = WZ[z.z] || [];
    var trad = uniq(z.g.map(function (g) { return g.t; })).filter(function (t) { return t !== z.z; });
    return '<a class="back" href="#z=">← All Chinese characters</a><div class="pg zi"><div class="hd"><span class="g" lang="zh">' + esc(z.z) + '</span><div>' +
      (trad.length ? '<div class="sys">In the Menggu Ziyun as <span class="zh" lang="zh" style="font-style:normal;font-size:var(--fs-l)">' + esc(trad.join(' ')) + '</span></div>' : '') +
      '<div class="cls">Modern <i>' + esc(z.m.map(pyMark).join(', ')) + '</i> · ' + ps.length + ' Tangut character' + (ps.length > 1 ? 's' : '') + '</div></div></div>' +
      (z.g.length ? '<table><thead><tr><th>form</th><th colspan="2">Menggu Ziyun</th><th>initial · 韻部 final · tone</th><th>Qieyun position</th><th></th></tr></thead><tbody>' + z.g.map(function (g, k) {
        return '<tr class="' + (used[k] ? 'used' : 'unused') + '"><td class="zh" lang="zh">' + esc(g.t) + '</td><td class="ph">' + pp(g.pp) + '</td><td class="mc">' + esc(g.tr) + ' <span class="ipa">[' + esc(g.ipa) + ']</span></td><td class="cl">' + clsG(g) + '</td><td class="zh" lang="zh">' + esc(g.pos) + '</td><td class="oth">' + (used[k] ? 'used here' : '') + '</td></tr>';
      }).join('') + '</tbody></table>' : '<p class="muted">Not in the Menggu Ziyun.</p>') +
      '<h2>Tangut characters that transcribe it <span class="muted">' + ps.length + '</span></h2>' +
      '<table><thead><tr><th>character</th><th>GHC</th><th>initial · rhyme · tone</th><th>as</th><th>gloss</th></tr></thead><tbody>' + ps.map(function (p) {
        return '<tr><td class="t">' + tgA(p.e.c) + '</td><td class="mc">' + esc(p.e.ghc) + '</td><td class="cl">' + clsOf(p.e) + '</td><td class="mc">' + (p.g ? esc(p.g.tr) + (p.q ? '<span class="q">?</span>' : '') : '') + '</td><td>' + esc(p.e.en) + '</td></tr>';
      }).join('') + '</tbody></table>' +
      (ws.length ? '<h2>Dictionary words with it <span class="muted">' + ws.length + '</span></h2>' + wordRows(ws.slice(0, 60), '', z.z) : '') + '</div>';
  }
  function renderZi() {
    if (S.z) {
      var ids = ZT[S.z] || (ZI[S.z] != null ? [ZI[S.z]] : []);
      if (ids.length) { show(ids.map(ziPage).join('')); return; }
    }
    var q = $('qz').value.trim(), all = D.zi.map(function (z, i) { return i; }), list = all, head = '';
    if (S.z && !q) head = '<p class="stats">' + esc(S.z) + ' is not among the Chinese characters of the glosses.</p>';
    var hans = Array.from(q).filter(isHan);
    if (hans.length) {
      list = []; hans.forEach(function (h) { (ZT[h] || []).forEach(function (i) { if (list.indexOf(i) < 0) list.push(i); }); });
      head = '<p class="stats">' + (list.length ? list.length + ' of the characters typed.' : 'None of these characters is in the glosses.') + '</p>';
    } else if (q) {
      var k = plain(q);
      list = all.filter(function (i) { return D.zi[i].m.some(function (m) { return m[0] === k; }) || D.zi[i].g.some(function (g) { return plain(g.tr) === k; }); });
      head = '<p class="stats">' + (list.length ? list.length + ' characters read <i>' + esc(k) + '</i> (modern reading, or Menggu Ziyun transliteration).' : 'Nothing for <i>' + esc(k) + '</i>.') + '</p>';
    } else head += '<p class="stats">' + num(D.zi.length) + ' Chinese characters, by the number of Tangut characters that transcribe them. Under each: its Menggu Ziyun reading.</p>';
    list = list.slice().sort(function (a, b) { return ZP[b].length - ZP[a].length; });
    show(head + '<div class="tiles zi">' + list.map(function (i) {
      var z = D.zi[i];
      return '<a href="#z=' + enc(z.z) + '"><span class="g" lang="zh">' + esc(z.z) + '</span><span class="v">' + esc(z.g.length ? z.g[0].tr : '–') + '</span><span class="n">' + ZP[i].length + '</span></a>';
    }).join('') + '</div>');
  }

  // ---- words
  function renderWords() {
    var q = ($('qw').value.trim() || S.w), list = D.words, head;
    if (q) {
      var tgs = Array.from(q).filter(isTg), hans = Array.from(q).filter(isHan), k = plain(q);
      if (tgs.length) list = list.filter(function (w) { return tgs.every(function (c) { return w.w.indexOf(c) >= 0; }); });
      else if (hans.length) { var hs = hans.join(''); list = list.filter(function (w) { return w.zh.indexOf(hs) >= 0 || hans.every(function (h) { return (ZT[h] || []).some(function (i) { return w.zh.indexOf(D.zi[i].z) >= 0; }); }); }); }
      else list = list.filter(function (w) { return w.en.toLowerCase().indexOf(q.toLowerCase()) >= 0 || plain(w.ghc).indexOf(k) >= 0; });
      head = '<p class="stats">' + (list.length ? num(list.length) + ' word' + (list.length > 1 ? 's' : '') + '.' : 'Nothing found.') + '</p>';
    } else head = '<p class="stats">' + num(list.length) + ' dictionary words in which every Tangut character transcribes the Chinese character in its place. Each character opens its page.</p>';
    var cap = 400;
    show(head + wordRows(list.slice(0, cap)) + (list.length > cap ? '<p class="muted">' + num(list.length - cap) + ' more: type to search.</p>' : ''));
  }

  // ---- Menggu Ziyun tables
  var ACT = [], CELLS = {};
  function active() {
    var k = { t: $('k_t').checked, s: $('k_s').checked, a: $('k_a').checked }, hq = $('hq').checked;
    return P.filter(function (p) { return p.g && !(hq && p.q) && p.e.col && k[p.e.k]; });
  }
  function measure(l) {
    if (S.cnt === 'p') return l.length;
    var o = {}; l.forEach(function (p) { o[S.cnt === 't' ? p.e.c : p.z.z] = 1; }); return Object.keys(o).length;
  }
  function unit() { return S.cnt === 'p' ? ' pairs' : S.cnt === 't' ? ' Tangut characters' : ' Chinese characters'; }
  function cellHTML(list, rowTot, key, cb) {
    if (!list || !list.length) return '<td class="e' + (cb ? ' cb' : '') + '"></td>';
    var by = {}, arr = [];
    list.forEach(function (p) { var o = by[p.e.c]; if (!o) { o = by[p.e.c] = { c: p.e.c, n: 0 }; arr.push(o); } o.n++; });
    arr.sort(function (a, b) { return b.n - a.n; });
    var tot = measure(list), sh = rowTot ? Math.min(1, tot / rowTot) : 0, hit = null;
    if (S.qm) {
      hit = arr.filter(function (o) { return S.qm.indexOf(o.c) >= 0; })[0];
      if (!hit) { var hp = list.filter(function (p) { return S.qm.indexOf(p.z.z) >= 0 || S.qm.indexOf(p.g.t) >= 0; })[0]; if (hp) hit = by[hp.e.c]; }
    }
    var shown = hit || arr[0];
    return '<td class="c' + (S.sel === key ? ' sel' : '') + (cb ? ' cb' : '') + '" style="--sh:' + sh.toFixed(3) + '" data-k="' + esc(key) + '" tabindex="0" title="' + num(tot) + unit() + '">' +
      '<span class="ch' + (hit ? ' hit' : '') + '">' + esc(shown.c) + '</span>' + (arr.length > 1 ? '<sup class="k">' + arr.length + '</sup>' : '') + '</td>';
  }
  function table(rows, cols, keyOf, rowHead, colHead) {
    CELLS = {}; var idx = {}, h1 = $('h1').checked;
    ACT.forEach(function (p) { var k = keyOf(p); if (!k) return; var key = k[0] + '\t' + k[1]; (idx[key] = idx[key] || []).push(p); });
    if (h1) Object.keys(idx).forEach(function (k) { if (idx[k].length < 2) delete idx[k]; });
    var used = cols.filter(function (c) { return rows.some(function (r) { return idx[r.k + '\t' + c.k]; }); });
    var h = '<thead><tr><th></th>' + used.map(function (c) { return '<th' + (c.brk ? ' class="cb"' : '') + '>' + colHead(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r) {
      var lists = used.map(function (c) { return idx[r.k + '\t' + c.k]; }), all = [];
      lists.forEach(function (l) { if (l) all = all.concat(l); });
      if (!all.length) return;
      var rt = measure(all);
      h += '<tr' + (r.brk ? ' class="brk"' : r.dg ? ' class="dg"' : '') + '><th>' + rowHead(r) + '<span class="sub">' + num(rt) + '</span></th>' + used.map(function (c, i) {
        var key = r.k + '\t' + c.k; if (lists[i]) CELLS[key] = { list: lists[i], title: r.t + ' × ' + c.t };
        return cellHTML(lists[i], rt, key, c.brk);
      }).join('') + '</tr>';
    });
    return '<div class="mscroll" tabindex="0"><table class="mgt">' + h + '</tbody></table></div>';
  }
  // Tangut finals: rhymes with one GHC final are one row (2 and 3 are both -ju); within a 攝 by 等, then plain, tense, rhotic, long.
  function finRows() {
    return D.finals.map(function (f, i) {
      var pr = D.finals[i - 1];
      return { k: f.f, t: (f.rh.length > 1 ? 'rhymes ' : 'rhyme ') + f.rh.join(', ') + ' ' + f.f, f: f, first: !pr || pr.she !== f.she, dfirst: !pr || pr.she !== f.she || pr.deng !== f.deng, brk: !!pr && pr.she !== f.she, dg: !!pr && pr.she === f.she && pr.deng !== f.deng };
    });
  }
  function tgCols() { return D.cols.map(function (c, i) { var b = i > 0 && D.cols[i - 1][1] !== c[1]; return { k: c[0], t: 'Tangut ' + c[2] + '-', lab: c[2], cls: i === 0 || b ? c[1] : '', brk: b }; }); }
  function finHead(r) { return '<span class="she">' + (r.first ? ROMAN[r.f.she] : '') + '</span><span class="dg">' + (r.dfirst ? r.f.deng + '等' : '') + '</span><i class="fn">' + esc(r.f.f) + '</i><span class="no">' + r.f.rh.join('·') + '</span>'; }
  function renderMC() {
    ACT = active();
    ['t', 's', 'a'].forEach(function (k) { $('n_' + k).textContent = num(P.filter(function (p) { return p.e.k === k && p.g && p.e.col; }).length); });
    [['mView', S.view], ['mCnt', S.cnt]].forEach(function (x) { Array.prototype.forEach.call($(x[0]).children, function (b) { b.classList.toggle('on', b.dataset.v === x[1]); }); });
    var tg = {}, zi = {}; ACT.forEach(function (p) { tg[p.e.c] = 1; zi[p.z.z] = 1; });
    var h = '<p class="stats">' + num(ACT.length) + ' pairs: ' + num(Object.keys(tg).length) + ' Tangut characters, ' + num(Object.keys(zi).length) + ' Chinese characters.</p>';
    var M = D.mg, it = function (s) { return '<i>' + esc(s) + '</i>'; };
    if (S.view === 'rhymes') {
      $('mNote').textContent = 'Each Tangut final and the Menggu Ziyun rhyme groups (韻部) of the characters it transcribes. Rhymes with the same GHC final share a row (small numbers: the rhymes); within a 攝 the rows go by 等.';
      h += table(finRows(),
        M.bu.map(function (s) { return { k: s, t: s }; }),
        function (p) { return [p.e.fn, p.g.bu]; },
        finHead,
        function (c) { return '<span class="zh" lang="zh">' + c.k.slice(-1) + '</span><span class="sub" lang="zh">' + c.k.slice(0, -1) + '</span>'; });
    } else if (S.view === 'finals') {
      $('mNote').textContent = 'Each Menggu Ziyun final of one rhyme group and the Tangut finals that transcribe it.';
      var cnt = {}; ACT.forEach(function (p) { cnt[p.g.bu] = (cnt[p.g.bu] || 0) + 1; });
      if (!cnt[S.bu]) S.bu = M.bu.filter(function (s) { return cnt[s]; })[0] || M.bu[0];
      h += '<div class="mchips" role="group" aria-label="Rhyme group">' + M.bu.map(function (s) { return cnt[s] ? '<button type="button" data-s="' + s + '" class="' + (s === S.bu ? 'on' : '') + '" lang="zh">' + s + '<span class="n">' + num(cnt[s]) + '</span></button>' : ''; }).join('') + '</div>';
      h += table(M.fin[S.bu].map(function (f) { return { k: f[0], t: S.bu + ' -' + f[0], pp: f[1] }; }), finRows().map(function (c) { return { k: c.k, t: c.t, f: c.f, brk: c.brk }; }),
        function (p) { return p.g.bu === S.bu ? [p.g.ft, p.e.fn] : null; },
        function (r) { return pp(r.pp || '\u00a0') + it('-' + r.k); },
        function (c) { return '<i>' + esc(c.f.f) + '</i><span class="sub">' + c.f.rh.join('·') + '</span>'; });
    } else if (S.view === 'initials') {
      $('mNote').textContent = 'Each Menggu Ziyun initial and the Tangut initials that transcribe it, both in the order of the Tangut classes (I–IX).';
      h += table(M.ini.map(function (x) { return { k: x[1], t: 'Menggu Ziyun ' + (x[1] || '∅') + '-', pp: x[0], cls: x[3] || '', brk: !!x[2] }; }), tgCols(),
        function (p) { return [p.g.it, p.e.col]; },
        function (r) { return '<span class="she">' + r.cls + '</span>' + pp(r.pp || '\u00a0') + it((r.k || '∅') + '-'); },
        function (c) { return it(c.lab + '-') + '<span class="sub">' + (c.cls || '\u00a0') + '</span>'; });
    } else {
      $('mNote').textContent = 'The four tones of the Menggu Ziyun and the two Tangut tones.';
      h += table(TONES.map(function (t) { return { k: t, t: t + '聲' }; }), [{ k: '1', t: 'Tangut tone 1' }, { k: '2', t: 'Tangut tone 2' }],
        function (p) { return [p.g.tn, String(p.e.tone)]; },
        function (r) { return '<span class="zh" lang="zh">' + r.k + '</span>'; }, function (c) { return 'tone ' + c.k; });
    }
    main.innerHTML = h; detail();
  }
  function closeDetail() { S.sel = null; det.classList.remove('open'); det.innerHTML = ''; Array.prototype.forEach.call(document.querySelectorAll('td.sel'), function (x) { x.classList.remove('sel'); }); }
  function detail() {
    var c = S.sel && CELLS[S.sel];
    det.classList.toggle('open', !!c);
    if (!c) { det.innerHTML = ''; return; }
    var es = [], n = [];
    c.list.forEach(function (p) { var i = es.indexOf(p.e); if (i < 0) { i = es.length; es.push(p.e); n.push(0); } n[i]++; });
    var order = es.map(function (e, i) { return i; }).sort(function (a, b) { return n[b] - n[a]; });
    var zs = {}; c.list.forEach(function (p) { zs[p.z.z] = 1; });
    var h = '<button type="button" class="btn x" id="trClose" aria-label="Close">×</button><h3>' + esc(c.title) + '</h3><p class="sub">' + es.length + ' Tangut character' + (es.length > 1 ? 's' : '') + ', ' + Object.keys(zs).length + ' Chinese character' + (Object.keys(zs).length > 1 ? 's' : '') + '</p>';
    order.forEach(function (i) {
      var e = es[i];
      h += '<div class="mcard"><a class="g" href="#c=' + enc(e.c) + '" title="Open the character">' + esc(e.c) + '</a><span><span class="rd">' + esc(e.ghc) + '</span></span><span class="cls">' + clsOf(e) + '</span><span class="zs">' +
        e.pairs.map(function (p) {
          var cur = c.list.indexOf(p) >= 0;
          return '<span class="v' + (cur ? ' cur' : '') + '">' + ziA(p.z.z) + (p.g ? '<i>' + esc(p.g.tr) + '</i>' : '') + (p.q ? '<span class="f">?</span>' : '') + '</span>';
        }).join('') + '</span></div>';
    });
    det.innerHTML = h + '<p class="key">Highlighted: the Chinese characters of this cell; the others are the rest of what the Tangut character transcribes. A character opens its page.</p>';
  }

  // ------------------------------------------------------------------ events
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('a[href^="#"]');
    if (a && (a.closest('#trMain') || a.closest('#trDetail'))) { ev.preventDefault(); $('qc').value = ''; $('qz').value = ''; go(a.getAttribute('href')); return; }
    var b = ev.target.closest('button'), td = ev.target.closest('td.c');
    if (b && b.parentElement.id === 'views') { S.tab = b.dataset.t; closeDetail(); setHash(S.tab === 'c' ? '#c=' + enc(S.c) : S.tab === 'z' ? '#z=' + enc(S.z) : S.tab === 'w' ? '#w=' : mHash()); render(); }
    else if (b && b.id === 'trClose') closeDetail();
    else if (b && b.parentElement.id === 'cKind') { S.kind = b.dataset.v; S.c = ''; setHash('#c='); render(); }
    else if (b && b.parentElement.id === 'mView') { S.view = b.dataset.v; closeDetail(); setHash(mHash()); renderMC(); }
    else if (b && b.parentElement.id === 'mCnt') { S.cnt = b.dataset.v; renderMC(); }
    else if (b && b.dataset.s && b.closest('.mchips')) { S.bu = b.dataset.s; closeDetail(); setHash(mHash()); renderMC(); }
    else if (td && td.closest('#trMain')) {
      Array.prototype.forEach.call(document.querySelectorAll('td.sel'), function (x) { x.classList.remove('sel'); });
      S.sel = td.dataset.k; td.classList.add('sel'); detail();
    }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && S.sel) { closeDetail(); return; }
    var td = ev.target.closest && ev.target.closest('td.c');
    if (td && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); td.click(); }
  });
  ['k_t', 'k_s', 'k_a', 'hq', 'h1'].forEach(function (id) { $(id).addEventListener('change', function () { if (S.tab === 'm') { closeDetail(); renderMC(); } }); });
  $('qm').addEventListener('input', function (e) { S.qm = e.target.value.trim(); renderMC(); var h = document.querySelector('#trMain .hit'); if (h) h.scrollIntoView({ block: 'center', inline: 'center' }); });
  $('qc').addEventListener('input', function () {
    var q = $('qc').value.trim();
    if (TG[q]) { S.c = q; setHash('#c=' + enc(q)); } else if (S.c) { S.c = ''; setHash('#c='); }
    renderChars();
  });
  $('qz').addEventListener('input', function () {
    var q = $('qz').value.trim();
    if (ZT[q] && Array.from(q).length === 1) { S.z = q; setHash('#z=' + enc(q)); } else if (S.z) { S.z = ''; setHash('#z='); }
    renderZi();
  });
  $('qw').addEventListener('input', function () { S.w = ''; renderWords(); });
  window.addEventListener('hashchange', function () { parse(location.hash); render(); });
  window.addEventListener('popstate', function () { parse(location.hash); render(); });

  // ------------------------------------------------------------------ start
  fetch('data/transcription.json?v=2').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    D = d;
    d.cols.forEach(function (c) { COL[c[0]] = c; });
    d.rhymes.forEach(function (r) { RH[r.n] = r; });
    d.zi.forEach(function (z, i) {
      ZI[z.z] = i; ZP[i] = [];
      uniq([z.z].concat(z.g.map(function (g) { return g.t; }))).forEach(function (t) { (ZT[t] = ZT[t] || []).push(i); });
    });
    d.tg.forEach(function (e) {
      (TG[e.c] = TG[e.c] || []).push(e);
      e.pairs = e.z.map(function (p) { var z = d.zi[p[0]], o = { e: e, z: z, zi: p[0], gi: p[1], g: p[1] >= 0 ? z.g[p[1]] : null, q: p[2], m: p[3] >= 0 ? z.m[p[3]] : null }; P.push(o); ZP[p[0]].push(o); return o; });
    });
    d.words.forEach(function (w) {
      uniq(Array.from(w.w)).forEach(function (c) { (WT[c] = WT[c] || []).push(w); });
      uniq(Array.from(w.zh)).forEach(function (z) { (WZ[z] = WZ[z] || []).push(w); });
    });
    parse(location.hash); render();
  }).catch(function (e) { show('<p class="muted">Could not load the data (' + esc(e.message) + ').</p>'); });
})();

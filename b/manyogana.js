// Man'yōgana (b/manyogana.html). Data: data/manyogana/ (tools/build_manyogana.py).
// Address: manyogana.html#c=<character> · #w=<word, form or lemma id> · #m=<grid|finals|initials>[&s=<攝>]
//          (#m=<X攝> and #m=<X母>, the links inside the character pages, open the finals of X or the initials)
(function () {
  'use strict';
  var DATA = 'data/manyogana/';
  var SHE = ['止', '遇', '蟹', '效', '果', '假', '流', '通', '江', '臻', '山', '宕', '梗', '曾', '深', '咸'];   // open 攝 first
  var FIRST_CLOSED = '通';
  var INI = ['幫', '滂', '並', '明', '端', '透', '定', '泥', '知', '徹', '澄', '娘', '精', '清', '從', '心', '邪', '莊', '初', '崇', '生', '章', '昌', '常', '書', '船', '日', '見', '溪', '群', '疑', '影', '曉', '匣', '云', '以', '來'];
  var INI_BRK = [4, 8, 12, 17, 21, 27, 31, 35];
  var CONS = ['', 'k', 'g', 's', 'z', 't', 'd', 'n', 'p', 'b', 'm', 'y', 'r', 'w'];
  var VOW = ['a', 'i', 'wi', 'ye', 'e', 'u', 'wo', 'o'];   // a i e u o, kō before otsu
  var GROUPS = ['Main', 'Azuma', 'Nihon shoki'];
  var $ = function (id) { return document.getElementById(id); };
  var app = $('mgApp'), main = $('mgMain'), det = $('mgDetail');
  var D = null, E = [], IB = {}, CH = {}, WK = {};
  var S = { tab: 'c', c: '', w: '', view: 'grid', cols: 's', cnt: 'u', she: '止', sel: null, qm: '', hl: '' };
  var cache = {}, token = 0;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(n) { return n.toLocaleString('en-US'); }
  function get(url, json) {
    if (!cache[url]) cache[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ': ' + r.status); return json ? r.json() : r.text(); });
    return cache[url];
  }
  function charFile(c) {
    var cps = Array.from(c).map(function (x) { return x.codePointAt(0).toString(16); });
    return DATA + 'char/' + (cps.length === 1 ? cps[0] : 'char_' + cps.join('-')) + '.html';
  }
  function syl(v) {   // one Old Japanese syllable in the corpus romanization -> [consonant, vowel]
    var m = /^([kgsztdnpbmr])(a|i|wi|u|ye|e|wo|o)$/.exec(v); if (m) return [m[1], m[2]];
    m = /^y(a|u|e|wo|o)$/.exec(v); if (m) return ['y', m[1]];
    m = /^w(a|i|e|o)$/.exec(v); if (m) return ['w', m[1]];
    m = /^(a|i|u|e|o)$/.exec(v); if (m) return ['', m[1]];
    return null;
  }
  function coda(mc) { var m = /(ng|n|m|p|t|k)$/.exec(mc.replace(/[XH]$/, '')); return m ? '-' + m[1] : 'open'; }

  // ------------------------------------------------------------------ address
  function readHash() {
    var h = location.hash.slice(1), p = {}; try { h = decodeURIComponent(h); } catch (e) { /* a stray % in a typed address */ }
    h.split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i < 0) p[kv] = ''; else p[kv.slice(0, i)] = kv.slice(i + 1); });
    if ('w' in p) { S.tab = 'w'; S.w = p.w; }
    else if ('m' in p) {
      S.tab = 'm'; S.sel = null;
      var m = p.m;
      if (/攝$/.test(m) && SHE.indexOf(m[0]) >= 0) { S.view = 'finals'; S.she = m[0]; }
      else if (/母$/.test(m)) { S.view = 'initials'; S.hl = m[0]; }
      else if (m === 'finals' || m === 'initials' || m === 'grid') S.view = m;
      if (p.s && SHE.indexOf(p.s) >= 0) S.she = p.s;
    }
    else { S.tab = 'c'; S.c = p.c || ''; }
  }
  function setHash(h) { if (location.hash !== h) { try { history.pushState(null, '', h); } catch (e) { location.hash = h; } } }
  function mHash() { return '#m=' + S.view + (S.view === 'finals' ? '&s=' + S.she : ''); }

  // ------------------------------------------------------------------ render
  function render() {
    app.dataset.tab = S.tab;
    Array.prototype.forEach.call(document.querySelectorAll('#views button'), function (b) { b.classList.toggle('on', b.dataset.t === S.tab); });
    if (S.tab !== 'm') closeDetail();
    if (S.tab === 'c') renderChars(); else if (S.tab === 'w') renderWords(); else renderMC();
    document.title = (S.tab === 'c' && S.c ? S.c + ' · ' : S.tab === 'w' && S.w ? S.w + ' · ' : S.tab === 'm' ? 'Middle Chinese · ' : '') + 'Man’yōgana · xoj mjun';
  }
  function show(html) { main.innerHTML = html; main.scrollTop = 0; }
  function fail(e) { show('<p class="muted">Could not load the data (' + esc(e.message) + ').</p>'); }

  // ---- characters
  function tiles(list, q) {
    return '<div class="tiles">' + list.map(function (c) {
      var v = '';
      if (q) {
        var hit = ['on', 'kun', 'unk'].map(function (k) { return (c[k] || []).filter(function (x) { return x[0] === q; }).map(function (x) { return '<span class="v ' + k + '">' + (k === 'on' ? '音' : k === 'kun' ? '訓' : '?') + ' ' + num(x[1]) + '</span>'; }).join(''); }).join('');
        v = hit;
      } else v = '<span class="n">' + num(c.n[0] + c.n[1] + c.n[2]) + '</span>';
      return '<a href="#c=' + encodeURIComponent(c.c) + '" title="' + esc(c.c) + '"><span class="g" lang="ja">' + esc(c.c) + '</span>' + v + '</a>';
    }).join('') + '</div>';
  }
  function renderChars() {
    var t = ++token;
    if (S.c && CH[S.c]) {
      show('<a class="back" href="#c=">← All characters</a><p class="muted">Loading…</p>');
      get(charFile(S.c)).then(function (h) { if (t === token) show('<a class="back" href="#c=">← All characters</a>' + h); }).catch(function (e) { if (t === token) fail(e); });
      return;
    }
    var q = $('qc').value.trim(), list = D.chars.slice();
    var han = Array.from(q).filter(function (x) { return x.codePointAt(0) > 0x2e7f; });
    var head;
    if (S.c && !CH[S.c] && !q) { head = '<p class="stats">' + esc(S.c) + ' is not used as a phonogram in the corpus.</p>'; }
    if (han.length) {
      list = list.filter(function (c) { return han.some(function (x) { return c.c.indexOf(x) >= 0; }); });
      head = '<p class="stats">' + (list.length ? list.length + ' of the characters typed ' + (list.length === 1 ? 'is a phonogram' : 'are phonograms') + '.' : 'None of these characters is used as a phonogram in the corpus.') + '</p>';
      q = '';
    } else if (q) {
      q = q.toLowerCase();
      var cnt = function (c) { var n = 0; ['on', 'kun', 'unk'].forEach(function (k) { (c[k] || []).forEach(function (x) { if (x[0] === q) n += x[1]; }); }); return n; };
      list = list.filter(cnt).sort(function (a, b) { return cnt(b) - cnt(a); });
      head = '<p class="stats">' + (list.length ? list.length + ' character' + (list.length > 1 ? 's write' : ' writes') + ' <i>' + esc(q) + '</i>, by number of uses (音 on-gana, 訓 kun-gana, ? unclassified).' : 'No character writes <i>' + esc(q) + '</i>. Use the corpus romanization: <i>ku</i>, <i>kwi</i>, <i>kye</i>, <i>pisa</i>.') + '</p>';
    } else {
      list.sort(function (a, b) { return (b.n[0] + b.n[1] + b.n[2]) - (a.n[0] + a.n[1] + a.n[2]); });
      var tot = [0, 0, 0]; D.chars.forEach(function (c) { tot[0] += c.n[0]; tot[1] += c.n[1]; tot[2] += c.n[2]; });
      head = (head || '') + '<p class="stats">' + num(D.chars.length) + ' characters, by number of uses as a phonogram: ' + num(tot[0]) + ' in the main texts, ' + num(tot[1]) + ' in 東歌·防人歌, ' + num(tot[2]) + ' in 日本書紀.</p>';
    }
    show(head + tiles(list, q));
  }

  // ---- words
  function wordRefs(key) {
    var k = key.toLowerCase(), seen = 0;
    while (!WK[k] && D.keys[k] && seen++ < 5) k = D.keys[k].toLowerCase();
    return WK[k] || [];
  }
  function wordRows(list) {
    return '<table class="wl"><tbody>' + list.map(function (i) {
      var w = D.words[i];
      return '<tr><td class="r"><a href="#w=' + encodeURIComponent(w.id) + '">' + esc(w.r) + '</a></td><td class="p">' + esc(w.p) + '</td><td>' + esc(w.g) + '</td><td class="n">' + num(w.n[0] + w.n[1] + w.n[2]) + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  function renderWords() {
    var t = ++token, back = '<a class="back" href="#w=">← All words</a>';
    if (S.w) {
      var refs = wordRefs(S.w), forms = D.forms[S.w.toLowerCase()];
      if (refs.length) {
        show(back + '<p class="muted">Loading…</p>');
        Promise.all(refs.map(function (i) { return get(DATA + 'word/' + Math.floor(i / D.shard) + '.json', true).then(function (a) { return a[i % D.shard]; }); }))
          .then(function (hs) { if (t === token) show(back + hs.join('')); }).catch(function (e) { if (t === token) fail(e); });
        return;
      }
      if (forms) {
        var idx = []; forms.forEach(function (f) { wordRefs(f).forEach(function (i) { if (idx.indexOf(i) < 0) idx.push(i); }); });
        show(back + '<p class="stats">The form <i>' + esc(S.w) + '</i> occurs under ' + idx.length + ' words.</p>' + wordRows(idx)); return;
      }
    }
    var q = $('qw').value.trim().toLowerCase(), all = D.words.map(function (w, i) { return i; }), list = all, note = '';
    if (S.w && !q) note = '<p class="stats">No word <i>' + esc(S.w) + '</i> with a phonetic spelling.</p>';
    if (q) {
      var qq = q.replace(/-/g, ''), exact = wordRefs(q), fm = D.forms[q] || [];
      fm.forEach(function (f) { wordRefs(f).forEach(function (i) { if (exact.indexOf(i) < 0) exact = exact.concat(i); }); });
      var pre = all.filter(function (i) { return exact.indexOf(i) < 0 && D.words[i].r.toLowerCase().replace(/-/g, '').indexOf(qq) === 0; });
      var gl = all.filter(function (i) { return exact.indexOf(i) < 0 && pre.indexOf(i) < 0 && q.length > 1 && D.words[i].g.toLowerCase().indexOf(q) >= 0; });
      list = exact.concat(pre, gl);
      note = '<p class="stats">' + (list.length ? num(list.length) + ' word' + (list.length > 1 ? 's' : '') + ': the word or form itself first, then words that begin with it, then glosses.' : 'Nothing found. Use the corpus romanization (<i>pito</i>, <i>kwopwi</i>) or an English word.') + '</p>';
    } else note += '<p class="stats">' + num(D.words.length) + ' words with at least one phonetic spelling. Type to search; the number is the count of phonetic spellings.</p>';
    var cap = 400;
    show(note + wordRows(list.slice(0, cap)) + (list.length > cap ? '<p class="muted">' + num(list.length - cap) + ' more: type more letters.</p>' : ''));
  }

  // ---- Middle Chinese
  var ACT = [], CELLS = {};
  function active() {
    var g = [$('g0').checked, $('g1').checked, $('g2').checked], hq = $('hq').checked, ha = $('ha').checked, h1 = $('h1').checked;
    var a = E.filter(function (e) { return g[e.g] && !(hq && e.q) && !(ha && e.auto); });
    if (h1) {
      var t = {}; a.forEach(function (e) { var k = e.r.c + '|' + e.val; t[k] = (t[k] || 0) + e.n; });
      a = a.filter(function (e) { return t[e.r.c + '|' + e.val] > 1; });
    }
    return a;
  }
  function measure(l) { if (S.cnt === 'u') return l.reduce(function (s, e) { return s + e.n; }, 0); var o = {}; l.forEach(function (e) { o[e.r.c] = 1; }); return Object.keys(o).length; }
  function cellHTML(list, rowTot, key, cb) {
    if (!list || !list.length) return '<td class="e' + (cb ? ' cb' : '') + '"></td>';
    var by = {}, arr = [];
    list.forEach(function (e) { var o = by[e.r.c]; if (!o) { o = by[e.r.c] = { c: e.r.c, n: 0, dim: true }; arr.push(o); } o.n += e.n; if (!e.q && !e.auto) o.dim = false; });
    arr.sort(function (a, b) { return b.n - a.n; });
    var tot = measure(list), sh = rowTot ? Math.min(1, tot / rowTot) : 0;
    var hit = S.qm ? arr.filter(function (o) { return S.qm.indexOf(o.c) >= 0; })[0] : null, shown = hit || arr[0];
    return '<td class="c' + (S.sel === key ? ' sel' : '') + (cb ? ' cb' : '') + '" style="--sh:' + sh.toFixed(3) + '" data-k="' + esc(key) + '" tabindex="0" title="' + num(tot) + (S.cnt === 'u' ? ' uses' : ' characters') + '">' +
      '<span class="ch' + (shown.dim ? ' dim' : '') + (hit ? ' hit' : '') + '" lang="ja">' + esc(shown.c) + '</span>' + (arr.length > 1 ? '<sup class="k">' + arr.length + '</sup>' : '') + '</td>';
  }
  function table(rows, cols, keyOf, rowHead, colHead) {
    CELLS = {}; var idx = {};
    ACT.forEach(function (e) { var k = keyOf(e); if (!k) return; var key = k[0] + '\t' + k[1]; (idx[key] = idx[key] || []).push(e); });
    var used = cols.filter(function (c) { return rows.some(function (r) { return idx[r.k + '\t' + c.k]; }); });
    var h = '<thead><tr><th></th>' + used.map(function (c) { return '<th' + (c.k === FIRST_CLOSED ? ' class="cb"' : '') + '>' + colHead(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r) {
      var lists = used.map(function (c) { return idx[r.k + '\t' + c.k]; }), all = [];
      lists.forEach(function (l) { if (l) all = all.concat(l); });
      if (!all.length) return;
      var rt = measure(all);
      h += '<tr' + (r.brk ? ' class="brk"' : '') + (r.hl ? ' id="mgHl"' : '') + '><th>' + rowHead(r) + '<span class="sub">' + num(rt) + '</span></th>' + used.map(function (c, i) {
        var key = r.k + '\t' + c.k; if (lists[i]) CELLS[key] = { list: lists[i], title: r.t + ' × ' + c.t };
        return cellHTML(lists[i], rt, key, c.k === FIRST_CLOSED);
      }).join('') + '</tr>';
    });
    return '<div class="mscroll" tabindex="0"><table class="mgt">' + h + '</tbody></table></div>';
  }
  function twoSyl(two) {
    if (!two.length) return '';
    var by = {}; two.forEach(function (e) { var k = coda(e.r.mc); (by[k] = by[k] || []).push(e); });
    var h = '<h2>Two-syllable on-gana, by Middle Chinese coda</h2><div class="mscroll" style="max-height:none"><table class="mgt two"><thead><tr><th>coda</th><th style="text-align:left">character, Middle Chinese, value, uses</th></tr></thead><tbody>';
    ['-m', '-n', '-ng', '-p', '-t', '-k', 'open'].forEach(function (c) {
      var l = by[c]; if (!l) return;
      var m = {}, arr = []; l.forEach(function (e) { var k = e.r.c + '|' + e.val, o = m[k]; if (!o) { o = m[k] = { e: e, n: 0 }; arr.push(o); } o.n += e.n; });
      arr.sort(function (a, b) { return b.n - a.n; });
      h += '<tr><th><i>' + c + '</i></th><td>' + arr.map(function (o) { return '<a href="#c=' + encodeURIComponent(o.e.r.c) + '"><span class="ch" lang="ja">' + esc(o.e.r.c) + '</span></a> <i>' + esc(o.e.r.mc) + '</i> → <b>' + esc(o.e.val) + '</b><span class="tot">' + num(o.n) + '</span>'; }).join(' &nbsp;·&nbsp; ') + '</td></tr>';
    });
    return h + '</tbody></table></div>';
  }
  function renderMC() {
    ACT = active();
    [0, 1, 2].forEach(function (g) { $('n' + g).textContent = num(E.filter(function (e) { return e.g === g; }).reduce(function (s, e) { return s + e.n; }, 0)); });
    [['mView', S.view], ['mCols', S.cols], ['mCnt', S.cnt]].forEach(function (p) { Array.prototype.forEach.call($(p[0]).children, function (b) { b.classList.toggle('on', b.dataset.v === p[1]); }); });
    $('mColCtl').style.display = S.view === 'grid' ? '' : 'none';
    var one = ACT.filter(function (e) { return e.sy; }), two = ACT.filter(function (e) { return !e.sy; });
    var chars = {}; ACT.forEach(function (e) { chars[e.r.c] = 1; });
    var h = '<p class="stats">' + num(ACT.reduce(function (s, e) { return s + e.n; }, 0)) + ' on-gana uses of ' + num(Object.keys(chars).length) + ' characters in the texts ticked.</p>';
    if (S.view === 'grid') {
      $('mNote').textContent = 'Each Old Japanese syllable and the characters that write it, under the Middle Chinese class of the character.';
      var rows = [], prev = null;
      CONS.forEach(function (c) { VOW.forEach(function (v) { rows.push({ k: c + '|' + v, t: c + v, lab: c + v, brk: prev !== null && prev !== c && (prev = c, true) }); if (prev === null) prev = c; }); prev = c; });
      rows.forEach(function (r, i) { r.brk = i > 0 && r.k.split('|')[0] !== rows[i - 1].k.split('|')[0]; });
      var cols = (S.cols === 's' ? SHE : INI).map(function (x) { return { k: x, t: x + (S.cols === 's' ? '攝' : '母') }; });
      h += table(rows, cols, function (e) { return e.sy ? [e.sy[0] + '|' + e.sy[1], S.cols === 's' ? e.r.s : e.r.i] : null; },
        function (r) { return '<i>' + r.lab + '</i>'; },
        function (c) { return '<span class="zh" lang="zh">' + c.k + '</span>' + (S.cols === 'i' ? '<span class="sub">' + esc(IB[c.k] || '') + '</span>' : ''); }) + twoSyl(two);
    } else if (S.view === 'finals') {
      $('mNote').textContent = 'Each Middle Chinese final of one rhyme group and the Old Japanese vowels it writes.';
      var cnt = {}; one.forEach(function (e) { cnt[e.r.s] = (cnt[e.r.s] || 0) + e.n; });
      if (!cnt[S.she]) S.she = SHE.filter(function (s) { return cnt[s]; })[0] || S.she;
      h += '<div class="mchips" role="group" aria-label="Rhyme group">' + SHE.map(function (s) { return (s === FIRST_CLOSED ? '<span class="gap"></span>' : '') + (cnt[s] ? '<button type="button" data-s="' + s + '" class="' + (s === S.she ? 'on' : '') + '" lang="zh">' + s + '<span class="n">' + num(cnt[s]) + '</span></button>' : ''); }).join('') + '</div>';
      var fs = []; D.mc.forEach(function (r) { if (r.s === S.she && fs.indexOf(r.f) < 0) fs.push(r.f); });
      h += table(fs.map(function (f) { return { k: f, t: S.she + '攝 ' + f, lab: f }; }), VOW.map(function (v) { return { k: v, t: '-' + v }; }),
        function (e) { return e.sy && e.r.s === S.she ? [e.r.f, e.sy[1]] : null; }, function (r) { return '<i>' + esc(r.lab) + '</i>'; }, function (c) { return '<i>-' + c.k + '</i>'; });
    } else {
      $('mNote').textContent = 'Each Middle Chinese initial and the Old Japanese consonants it writes.';
      h += table(INI.map(function (x, i) { return { k: x, t: x + '母', lab: '<span class="zh" lang="zh">' + x + '</span><i>' + esc(IB[x] || '') + '</i>', brk: INI_BRK.indexOf(i) >= 0, hl: x === S.hl }; }),
        CONS.map(function (c) { return { k: c, t: (c || '∅') + '-' }; }), function (e) { return e.sy ? [e.r.i, e.sy[0]] : null; }, function (r) { return r.lab; }, function (c) { return '<i>' + (c.k || '∅') + '-</i>'; });
    }
    main.innerHTML = h;
    var hl = $('mgHl'); if (hl) { hl.scrollIntoView({ block: 'center' }); S.hl = ''; }
    detail();
  }
  function closeDetail() { S.sel = null; det.classList.remove('open'); det.innerHTML = ''; Array.prototype.forEach.call(document.querySelectorAll('td.sel'), function (x) { x.classList.remove('sel'); }); }
  function detail() {
    var c = S.sel && CELLS[S.sel];
    det.classList.toggle('open', !!c);
    if (!c) { det.innerHTML = ''; return; }
    var rows = [], n = [];
    c.list.forEach(function (e) { var i = rows.indexOf(e.r); if (i < 0) { i = rows.length; rows.push(e.r); n.push(0); } n[i] += e.n; });
    var cur = {}; c.list.forEach(function (e) { cur[e.r.c + '|' + e.val] = 1; });
    var order = rows.map(function (r, i) { return i; }).sort(function (a, b) { return n[b] - n[a]; });
    var h = '<button type="button" class="btn x" id="mgClose" aria-label="Close">×</button><h3>' + c.title + '</h3><p class="sub">' + rows.length + ' character' + (rows.length > 1 ? 's' : '') + ', ' + num(n.reduce(function (a, b) { return a + b; }, 0)) + ' uses in the texts ticked</p>';
    order.forEach(function (i) {
      var r = rows[i], vs = {}, vo = [];
      r.v.forEach(function (x) { if (!vs[x[0]]) { vs[x[0]] = []; vo.push(x[0]); } vs[x[0]].push(x); });
      h += '<div class="mcard"><a class="g" lang="ja" href="#c=' + encodeURIComponent(r.c) + '" title="Open the character: example lines and words">' + esc(r.c) + '</a><span><span class="mc">' + esc(r.mc) + '</span>' + (r.gy ? '<span class="tag" lang="zh">廣韻</span>' : '') + (r.via ? '<span class="tag" lang="zh">via ' + r.via + '</span>' : '') + '</span>' +
        '<span class="cls"><span lang="zh">' + r.i + '</span>母 ' + esc(r.ib) + ' · <span lang="zh">' + r.s + '</span>攝 <i>' + esc(r.f) + '</i> · <span lang="zh">' + r.t + '</span></span><span class="vals">' +
        vo.map(function (v) { var xs = vs[v]; return '<span class="v' + (cur[r.c + '|' + v] ? ' cur' : '') + '"><b>' + esc(v) + '</b>' + xs.map(function (x) { return '<i class="g' + x[1] + '" title="' + GROUPS[x[1]] + '">' + num(x[2]) + '</i>'; }).join('') + (xs.some(function (x) { return x[4]; }) ? '<span class="f"> ?</span>' : '') + (xs.every(function (x) { return x[3]; }) ? '<span class="f"> auto</span>' : '') + '</span>'; }).join('') + '</span></div>';
    });
    det.innerHTML = h + '<p class="key">Uses in the <span style="color:var(--accent-2)">main texts</span> · <span style="color:var(--aoj)">東歌·防人歌</span> · <span style="color:var(--nsk)">日本書紀</span>. The character opens its page with the example lines.</p>';
  }

  // ------------------------------------------------------------------ events
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'), td = ev.target.closest('td.c');
    if (b && b.parentElement.id === 'views') { S.tab = b.dataset.t; setHash(S.tab === 'c' ? '#c=' + encodeURIComponent(S.c) : S.tab === 'w' ? '#w=' + encodeURIComponent(S.w) : mHash()); render(); }
    else if (b && b.id === 'mgClose') closeDetail();
    else if (b && b.parentElement.id === 'mView') { S.view = b.dataset.v; closeDetail(); setHash(mHash()); renderMC(); }
    else if (b && b.parentElement.id === 'mCols') { S.cols = b.dataset.v; closeDetail(); renderMC(); }
    else if (b && b.parentElement.id === 'mCnt') { S.cnt = b.dataset.v; renderMC(); }
    else if (b && b.dataset.s && b.closest('.mchips')) { S.she = b.dataset.s; closeDetail(); setHash(mHash()); renderMC(); }
    else if (td && td.closest('#mgMain')) {
      Array.prototype.forEach.call(document.querySelectorAll('td.sel'), function (x) { x.classList.remove('sel'); });
      S.sel = td.dataset.k; td.classList.add('sel'); detail();
    }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && S.sel) { closeDetail(); return; }
    var td = ev.target.closest && ev.target.closest('td.c');
    if (td && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); td.click(); }
  });
  ['g0', 'g1', 'g2', 'hq', 'ha', 'h1'].forEach(function (id) { $(id).addEventListener('change', function () { if (S.tab === 'm') renderMC(); }); });
  $('qm').addEventListener('input', function (e) { S.qm = e.target.value.trim(); renderMC(); var h = document.querySelector('#mgMain .hit'); if (h) h.scrollIntoView({ block: 'center', inline: 'center' }); });
  $('qc').addEventListener('input', function () {
    var q = $('qc').value.trim();
    if (CH[q]) { S.c = q; setHash('#c=' + encodeURIComponent(q)); } else if (S.c) { S.c = ''; setHash('#c='); }
    renderChars();
  });
  $('qw').addEventListener('input', function () { if (S.w) { S.w = ''; setHash('#w='); } renderWords(); });
  window.addEventListener('hashchange', function () { readHash(); render(); });
  window.addEventListener('popstate', function () { readHash(); render(); });

  // ------------------------------------------------------------------ start
  get(DATA + 'index.json?v=1', true).then(function (d) {
    D = d;
    d.chars.forEach(function (c) { CH[c.c] = c; });
    d.words.forEach(function (w, i) { [w.k.toLowerCase(), w.id.toLowerCase()].forEach(function (k) { (WK[k] = WK[k] || []).push(i); }); });
    Object.keys(WK).forEach(function (k) { WK[k] = WK[k].filter(function (x, i, a) { return a.indexOf(x) === i; }); });
    d.mc.forEach(function (r) { IB[r.i] = r.ib; r.v.forEach(function (x) { E.push({ r: r, val: x[0], g: x[1], n: x[2], auto: x[3], q: x[4], sy: syl(x[0]) }); }); });
    readHash(); render();
  }).catch(fail);
})();

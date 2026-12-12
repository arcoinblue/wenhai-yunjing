// Syllabary (syllabary.html, provisional). Data: data/syllabary.json (tools/build_syllabary.py).
// Address: syllabary.html#c=<Tangut character> (opens its syllable) · #q=<search> · #s=<plain|tense|rhotic|nasal>
(function () {
  'use strict';
  var ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  var DENG = ['', '一', '二', '三'];
  var SECNAME = { plain: 'Plain', tense: 'Tense', rhotic: 'Rhotic', nasal: 'Nasal' };
  var SECZH = { plain: '本', tense: '緊', rhotic: '捲', nasal: '鼻' };
  var CLASS = { I: '重唇', II: '輕唇', III: '舌頭', IV: '舌上', V: '牙', VI: '齒頭', VII: '正齒', VIII: '喉', IX: '來日' };
  var SQSEC = { 1: '平開', 2: '上開', 3: '平合', 4: '上合' };
  var $ = function (id) { return document.getElementById(id); };
  var main = $('sylMain'), det = $('sylDetail');
  var D = null, COL = {}, BYCHAR = {}, ROWOF = [];
  var S = { sec: '', q: '', sel: -1 };
  var OPT_KEY = 'wyj-syllabary';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function enc(s) { return encodeURIComponent(s); }
  function plain(s) { return String(s).normalize('NFD').replace(/[̀-ͯ¹²]/g, '').replace(/[ꞏˑ]/g, 'ꞏ').replace(/ʰ/g, 'h').toLowerCase(); }
  function isTg(x) { var c = x.codePointAt(0); return c >= 0x17000 && c <= 0x18d8f; }
  function toneMark(t) { return t.join(''); }
  function opt(id) { return $(id).checked; }

  function loadOpts() {
    try { var o = JSON.parse(localStorage.getItem(OPT_KEY) || '{}'); ['oTone', 'oLen', 'oRun', 'oZero'].forEach(function (k) { if (k in o) $(k).checked = !!o[k]; }); } catch (e) { /* none kept */ }
  }
  function saveOpts() {
    var o = {}; ['oTone', 'oLen', 'oRun', 'oZero'].forEach(function (k) { o[k] = $(k).checked; });
    try { localStorage.setItem(OPT_KEY, JSON.stringify(o)); } catch (e) { /* not kept */ }
  }

  // ------------------------------------------------------------------ address
  function dec(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }   // a stray % in a typed address
  function parse(h) {
    var p = {}; h = h.replace(/^#/, '');
    h.split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) p[kv.slice(0, i)] = dec(kv.slice(i + 1)); });
    S.sec = SECNAME[p.s] ? p.s : '';
    S.q = p.q || '';
    S.sel = p.c && BYCHAR[p.c] != null ? BYCHAR[p.c] : -1;
    $('q').value = S.q;
  }
  function hash() {
    var a = [];
    if (S.sel >= 0) a.push('c=' + enc(D.syl[S.sel].c));
    if (S.sec) a.push('s=' + S.sec);
    if (S.q) a.push('q=' + enc(S.q));
    return a.length ? '#' + a.join('&') : location.pathname + location.search;
  }
  function setHash() { try { history.replaceState(null, '', hash()); } catch (e) { /* the page still works */ } }

  // ------------------------------------------------------------------ search
  function matches() {
    var q = S.q.trim(); if (!q) return null;
    var hit = {}, tg = Array.from(q).filter(isTg);
    if (tg.length) {
      D.syl.forEach(function (s, i) { if (s.a.some(function (a) { return tg.indexOf(a[0]) >= 0; })) hit[i] = 1; });
      return hit;
    }
    var k = plain(q), low = q.toLowerCase(), word = new RegExp('(^|[^a-z])' + low.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (k.charAt(0) === '-') {   // a final: -ja
      D.rows.forEach(function (r) { if ('-' + plain(r.f) === k) Object.keys(r.c).forEach(function (c) { hit[r.c[c]] = 1; }); });
      return hit;
    }
    D.syl.forEach(function (s, i) {
      if (plain(s.syl) === k || s.a.some(function (a) { return plain(a[2]) === k; })) hit[i] = 1;
      else if (low.length > 2 && /^[a-z ]+$/.test(low) && word.test(s.a[0][3])) hit[i] = 1;
    });
    return hit;
  }

  // ------------------------------------------------------------------ table
  function render() {
    Array.prototype.forEach.call($('secSel').children, function (b) { b.classList.toggle('on', b.dataset.v === S.sec); });
    var hit = matches(), nhit = 0, nout = 0;
    if (hit) Object.keys(hit).forEach(function (i) { if (!S.sec || D.rows[ROWOF[i]].s === S.sec) nhit++; else nout++; });
    var cols = D.cols, h = [];
    // header: initial classes, then initials
    h.push('<div class="sscroll" tabindex="0"><table class="syt"><thead><tr><th class="corner" rowspan="2"><span>攝</span><span>final</span><span>等</span></th>');
    var spans = [];
    cols.forEach(function (c) { if (spans.length && spans[spans.length - 1][0] === c[1]) spans[spans.length - 1][1]++; else spans.push([c[1], 1]); });
    spans.forEach(function (s) { h.push('<th class="cls cb" colspan="' + s[1] + '"><span class="zh" lang="zh">' + CLASS[s[0]] + '</span><span class="sub">' + s[0] + '</span></th>'); });
    h.push('</tr><tr>');
    cols.forEach(function (c, i) { h.push('<th class="ini' + (i && cols[i - 1][1] !== c[1] ? ' cb' : '') + '">' + esc(c[2]) + '</th>'); });
    h.push('</tr></thead><tbody>');
    var prevSec = '', prevShe = 0;
    D.rows.forEach(function (r, ri) {
      if (S.sec && r.s !== S.sec) return;
      if (r.s !== prevSec) {
        var n = D.rows.filter(function (x) { return x.s === r.s; }).reduce(function (a, x) { return a + Object.keys(x.c).length; }, 0);
        h.push('<tr class="sech"><th colspan="' + (cols.length + 1) + '"><span class="zh" lang="zh">' + SECZH[r.s] + '</span> ' + SECNAME[r.s] + ' <span class="sub">' + n + ' syllables</span></th></tr>');
        prevShe = 0;
      }
      var brk = r.she !== prevShe && prevShe;
      h.push('<tr' + (brk ? ' class="brk"' : '') + '><th class="rh"><span class="she">' + (r.she !== prevShe ? ROMAN[r.she] : '') + '</span><span class="fin">-' + esc(r.f) + '</span><span class="dg zh" lang="zh">' + DENG[r.d] + '</span></th>');
      prevSec = r.s; prevShe = r.she;
      cols.forEach(function (c, i) {
        var cb = i && cols[i - 1][1] !== c[1] ? ' cb' : '';
        var si = r.c[c[0]];
        if (si == null) { h.push('<td class="e' + cb + '"></td>'); return; }
        var s = D.syl[si], top = s.a[0], cls = 'c' + cb;
        if (s.a.filter(function (a) { return a[0] === s.c; })[0][1] === 0 && opt('oZero')) cls += ' z';
        if (si === S.sel) cls += ' sel';
        if (hit && hit[si]) cls += ' hit';
        else if (hit) cls += ' dim';
        var mark = '';
        if (opt('oTone')) mark += '<sup class="t t' + toneMark(s.t) + '">' + toneMark(s.t) + '</sup>';
        if (opt('oLen') && s.l !== 'S') mark += '<sub class="l' + (s.l === 'L' ? ' lo' : '') + '">ː</sub>';
        var run = '';
        if (opt('oRun')) { var ru = s.a.filter(function (a) { return a[0] !== s.c; })[0]; run = ru ? '<span class="ru">' + esc(ru[0]) + '</span>' : ''; }
        var me = s.a.filter(function (a) { return a[0] === s.c; })[0] || top;
        h.push('<td class="' + cls + '" data-s="' + si + '" title="' + esc(s.syl + ' · ' + me[2] + ' · ' + me[3]) + '"><span class="ch">' + esc(s.c) + '</span>' + run + mark + '</td>');
      });
      h.push('</tr>');
    });
    h.push('</tbody></table></div>');
    main.innerHTML = h.join('');
    $('stats').innerHTML = hit ? (nhit ? nhit + ' syllable' + (nhit > 1 ? 's' : '') + ' found.' : 'Nothing found' + (nout ? ' here' : '') + '.') + (nout ? ' ' + nout + ' more in other sections.' : '') :
      D.syl.length.toLocaleString('en-US') + ' syllables in ' + D.rows.length + ' rows.';
    if (S.sel >= 0) { showDetail(S.sel); var td = main.querySelector('td.sel'); if (td && td.scrollIntoView) td.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    else closeDetail(true);
  }

  // ------------------------------------------------------------------ details
  function showDetail(si) {
    var s = D.syl[si], r = D.rows[ROWOF[si]], c = COL[s.col];
    var me = s.a.filter(function (a) { return a[0] === s.c; })[0];
    var tones = s.t.length === 2 ? 'tones 1 and 2' : 'tone ' + s.t[0];
    var lens = s.l === 'SL' ? 'short and long' : s.l === 'L' ? 'long only' : 'short only';
    var h = ['<button type="button" class="x" id="sylClose" title="Close" aria-label="Close">×</button>',
      '<div class="hd"><span class="g">' + esc(s.c) + '</span><div><div class="rd">' + esc(s.syl) + '</div>',
      '<div class="cls">' + SECNAME[r.s] + ' · 攝' + ROMAN[r.she] + ' · -' + esc(r.f) + ' · <span lang="zh">' + DENG[r.d] + '</span>等 · ' + esc(c[2]) + '- <span class="muted">(' + CLASS[c[1]] + ')</span></div>',
      '<div class="cls">' + tones + ' · ' + lens + '</div></div></div>',
      '<p class="gl"><i>' + esc(me[2]) + '</i> ' + esc(me[3]) + (me[4] ? ' <span class="zh" lang="zh">' + esc(me[4]) + '</span>' : '') + '</p>',
      '<p class="muted">' + (me[1] ? me[1] + ' time' + (me[1] > 1 ? 's' : '') + ' in the texts' : 'not in the texts') + (me[5] ? ' · Wenhai ' + esc(me[5]) : ' · not in the Wenhai') +
      ' · <a href="write.html#p=' + enc(s.c) + '">in Write</a></p>',
      '<h3>All characters of the syllable <span class="muted">' + s.a.length + '</span></h3>',
      '<table class="alts"><tbody>'];
    s.a.forEach(function (a) {
      h.push('<tr' + (a[0] === s.c ? ' class="cur"' : '') + '><td class="g"><a href="write.html#p=' + enc(a[0]) + '" title="Open in Write">' + esc(a[0]) + '</a></td><td class="n">' + a[1] + '</td><td class="rd">' + esc(a[2]) + '</td><td>' + esc(a[3]) + (a[5] ? '' : ' <span class="tag">not in the Wenhai</span>') + '</td></tr>');
    });
    h.push('</tbody></table><p class="key">Count: times in the texts. The first row is the character chosen' + (s.a[0][0] !== s.c ? ' (here not the commonest: that one serves another syllable)' : '') + '.</p>');
    h.push('<h3>In the rhyme tables</h3><ul class="sq">');
    s.sq.forEach(function (q) {
      var p = q[1].split('-');
      h.push('<li><a href="tables.html#c=' + q[0] + '&s=' + q[1] + '">chart ' + q[0] + ' · <span lang="zh">' + SQSEC[p[0]] + ' ' + DENG[+p[1]] + '</span>等</a></li>');
    });
    h.push('</ul>');
    det.innerHTML = h.join('');
    det.classList.add('open');
  }
  function closeDetail(keep) {
    det.classList.remove('open'); det.innerHTML = '';
    if (!keep) { S.sel = -1; Array.prototype.forEach.call(main.querySelectorAll('td.sel'), function (x) { x.classList.remove('sel'); }); setHash(); }
  }

  // ------------------------------------------------------------------ events
  document.addEventListener('click', function (ev) {
    var td = ev.target.closest && ev.target.closest('td.c');
    if (td && main.contains(td)) {
      var si = +td.dataset.s;
      Array.prototype.forEach.call(main.querySelectorAll('td.sel'), function (x) { x.classList.remove('sel'); });
      if (S.sel === si) { closeDetail(); return; }
      S.sel = si; td.classList.add('sel'); showDetail(si); setHash(); return;
    }
    var b = ev.target.closest && ev.target.closest('button');
    if (!b) return;
    if (b.id === 'sylClose') closeDetail();
    else if (b.parentElement && b.parentElement.id === 'secSel') { S.sec = b.dataset.v; setHash(); render(); }
  });
  ['oTone', 'oLen', 'oRun', 'oZero'].forEach(function (id) { $(id).addEventListener('change', function () { saveOpts(); render(); }); });
  var qt = 0;
  $('q').addEventListener('input', function () { clearTimeout(qt); qt = setTimeout(function () { S.q = $('q').value; setHash(); render(); }, 200); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && S.sel >= 0) closeDetail(); });
  window.addEventListener('hashchange', function () { parse(location.hash); render(); });

  // ------------------------------------------------------------------ start
  loadOpts();
  fetch('data/syllabary.json?v=1').then(function (r) { return r.json(); }).then(function (d) {
    D = d;
    d.cols.forEach(function (c) { COL[c[0]] = c; });
    d.rows.forEach(function (r, ri) { Object.keys(r.c).forEach(function (k) { ROWOF[r.c[k]] = ri; }); });
    d.syl.forEach(function (s, i) { if (BYCHAR[s.c] == null) BYCHAR[s.c] = i; });
    parse(location.hash);
    render();
  }).catch(function () { main.innerHTML = '<p class="muted">The data could not be loaded.</p>'; });
})();

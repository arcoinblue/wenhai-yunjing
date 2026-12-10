/* Write / parse Manchu (c/manchu.html). The romanization, the grammar and the parser are in mnc.js. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const M = window.MNC, G = window.MNG;
  const KEY = 'side-c-manchu';
  const ST = Object.assign({ view: 'write', dir: 'v', font: 'noto', lang: 'ko', phr: true, verbs: true, clit: true, sugg: true, w: '', wm: '', p: '', tongue: 'mnc' },
    (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} };
  const BOOKS = { dq: ['大淸全書', '1683'], mm: ['滿蒙文鑑', '1717'], zd: ['御製增訂淸文鑑', '1771'], sh: ['三合切音淸文鑑', '1780'],
    wt: ['五體淸文鑑', 'c. 1796'], dg: ['蒙文倒綱', '1851'], zh: ['蒙文總彙', '1891'] };
  const CAT = { CASE: 'case marker', PTL: 'particle', NEG: 'negative', Q: 'interrogative particle', EXCL: 'exclamatory particle',
    POST: 'postposition', CNJ: 'conjunction', PRON: 'pronoun', ADV: 'adverb', IDEO: 'ideophone', V: 'verb', N: 'noun / nominal', UNK: 'not found',
    ZH: 'not in the dictionary: read as Chinese written by its syllables', NAME: 'proper name' };
  const GOV = { GEN: 'takes the genitive i before it', ABL: 'takes the ablative ci before it', DAT: 'takes the dative de before it', ACC: 'takes the accusative be before it' };
  const refOf = r => !r ? '' : /^Roth Li/.test(r) ? r : 'Gorelova ' + r;
  let ROWS = null, KEYS = null, P = null, picks = {}, sel = null;

  // ---------------------------------------------------------------- settings ----------
  function applyDisplay() {
    document.body.classList.toggle('dir-v', ST.dir === 'v');
    document.body.classList.toggle('dir-h', ST.dir === 'h');
    document.body.classList.toggle('font-sys', ST.font === 'sys');
  }
  $$('input[name=dir]').forEach(i => { i.checked = i.value === ST.dir; i.onchange = () => { ST.dir = i.value; save(); applyDisplay(); }; });
  $$('input[name=lang]').forEach(i => { i.checked = i.value === ST.lang; i.onchange = () => { ST.lang = i.value; save(); drawParse(); }; });
  $('#font').value = ST.font; $('#font').onchange = e => { ST.font = e.target.value; save(); applyDisplay(); };
  [['#optPhr', 'phr'], ['#optVerbs', 'verbs'], ['#optClit', 'clit'], ['#optSugg', 'sugg']].forEach(([id, k]) => {
    const el = $(id); el.checked = !!ST[k];
    el.onchange = () => { ST[k] = el.checked; save(); if (k === 'sugg') suggest(); else runParse(); };
  });
  applyDisplay();

  // letters of the alphabet, for typing
  const mong = () => ST.tongue === 'mng';
  function drawAbc() {
    if (mong()) {
      const L = [['a', 'a/e'], ['i'], ['u', 'o/u'], ['v', 'ö/ü'], ['qa'], ['qu'], ['ga'], ['gu'], ['ki'], ['ka'], ['kv'], ['n'], ['ng'], ['b'], ['p'], ['s'], ['š', 'x'], ['t'], ['d'], ['l'], ['m'], ['c'], ['j'], ['y'], ['r'], ['w'], ['h'], ["k'"], ['f'], ['dz'], ["ts'"], ['ž', 'z']];
      let h = '';
      for (let i = 0; i < L.length; i += 4) h += '<tr>' + L.slice(i, i + 4).map(([l, k]) => `<td class="s">${G.wordToScript(l)}</td><td class="k">${l}${k ? ` <b>${k}</b>` : ''}</td>`).join('') + '</tr>';
      $('#abc').innerHTML = h; return;
    }
    const L = [['a'], ['e'], ['i'], ['o'], ['u'], ['ū', 'v'], ['n'], ['ng'], ['k'], ['g'], ['h'], ['b'], ['p'], ['s'], ['š', 'x'], ['t'], ['d'], ['l'], ['m'], ['c'], ['j'], ['y'], ['r'], ['f'], ['w'],
      ["k'"], ["g'"], ["h'"], ["ts'"], ['dz'], ['ž', 'z'], ['sy'], ["c'y"], ['jy']];
    const scr = l => M.wordToScript(l).s;
    let h = '';
    for (let i = 0; i < L.length; i += 4) {
      h += '<tr>' + L.slice(i, i + 4).map(([l, k]) => `<td class="s">${scr(l)}</td><td class="k">${l}${k ? ` <b>${k}</b>` : ''}</td>`).join('') + '</tr>';
    }
    $('#abc').innerHTML = h;
  }
  function applyTongue() {
    document.body.classList.toggle('mong', mong());
    $('#labS').textContent = mong() ? 'Mongolian' : 'Manchu';
    $('#labR').textContent = mong() ? 'Romanization' : 'Möllendorff';
    wt.placeholder = mong() ? 'Type romanization: munggul, qar-a, kala, kvmvn (a = a/e, u = o/u, v = ö/ü)' : 'Type romanization: manju gisun, abka-i fejergi, v = ū, x = š';
    wt.setAttribute('aria-label', mong() ? 'Mongolian in romanization' : 'Manchu in Möllendorff romanization');
    drawAbc();
  }

  // ---------------------------------------------------------------- dictionary --------
  const ENT = {};
  const letterOf = w => { const c = (w[0] || '').replace('ū', 'u').replace('š', 's').replace('ž', 'z'); return /[a-z]/.test(c) ? c : '_'; };
  // counts and example sentences from the Four Books and Five Classics (SSWJ corpus)
  let SSWJ = null; const EX = {};
  async function examples(hw) {
    const l = letterOf(hw);
    if (!EX[l]) EX[l] = fetch('data/mnc/ex/' + l + '.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
    return (await EX[l])[hw] || [];
  }
  function exHtml(hw, xs) {
    const n = M.freq(hw);
    if (!n && !xs.length) return '';
    let h = `<div class="sswj"><div class="dnote">${n ? `${n.toLocaleString('en')} sentence${n > 1 ? 's' : ''} of ${(SSWJ ? SSWJ.sentences : 47603).toLocaleString('en')}` : 'In'} in the Four Books and Five Classics (御製翻譯四書五經)</div>`;
    for (const [id, mn, zh, form, pg] of xs) {
      const fa = id.replace(/_s\d+$/, ''), F = SSWJ && SSWJ.fasc[fa];
      const mk = mn.split(/(\s+)/).map(x => x.replace(/[,.;]+$/, '') === form ? `<b>${esc(x)}</b>` : esc(x)).join('');
      const scan = F && pg ? ` <a class="scan" href="https://commons.wikimedia.org/w/index.php?title=${encodeURIComponent(F[0])}&page=${pg}" target="_blank" rel="noopener">scan</a>` : '';
      h += `<div class="exs"><div class="r">${mk}</div><div class="zh">${esc(zh)}</div><div class="src">${esc(F ? F[1] : '')} · ${esc(id)}${scan} <button type="button" class="btn sm" data-parse="${esc(mn)}">Parse</button></div></div>`;
    }
    return h + '</div>';
  }
  async function entry(hw) {
    const l = letterOf(hw);
    if (!ENT[l]) ENT[l] = fetch('data/mnc/ent/' + l + '.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
    return (await ENT[l])[hw] || null;
  }
  function prefix(p, n) {               // headwords beginning with p: single words first
    let lo = 0, hi = KEYS.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (KEYS[m] < p) lo = m + 1; else hi = m; }
    const one = [], many = [];
    for (let i = lo; i < KEYS.length && KEYS[i].startsWith(p) && one.length + many.length < 400; i++) (KEYS[i].includes(' ') ? many : one).push(KEYS[i]);
    one.sort((a, b) => a.length - b.length);
    return one.concat(many).slice(0, n);
  }

  // ---------------------------------------------------------------- glosses -----------
  const lab = (s, plain) => plain ? s : `<span class="gram">${esc(String(s).toLowerCase())}</span>`;
  function glossOf(a, plain) {
    if (a.pos === 'UNK') return '?';
    if (a.pos === 'ZH') return plain ? 'zh:' + a.py : lab('zh', plain) + ' ' + esc(a.py);
    if (a.pos === 'NAME') return lab('name', plain);
    if (a.pos === 'IDEO') { const g = M.gloss(a.lemma, ST.lang); return a.lemma.includes(' ') && g ? esc(g) : lab('IDEO', plain); }
    const parts = [];
    a.m.forEach((m, k) => {
      if (k === 0) {
        if (a.gram && !['V', 'N'].includes(a.pos)) { parts.push(/^[a-z.]+$/.test(a.gram.g) ? (plain ? a.gram.g : esc(a.gram.g)) : lab(a.gram.g, plain)); return; }
        const g = M.gloss(a.variant || a.lemma, ST.lang) || a.lemma;
        parts.push(plain ? g + (m.lab ? '.' + m.lab : '') : esc(g) + (m.lab ? '.' + lab(m.lab) : ''));
      } else parts.push(lab(m.lab || m.f, plain));
    });
    return parts.join('-');
  }
  const romOf = (a, plain) => a.m.map(m => plain ? m.f : esc(m.f)).join(plain ? '-' : '<i>-</i>');
  const an = t => t.an[t.pick];

  // ---------------------------------------------------------------- write -------------
  const wt = $('#wtext');
  function drawWrite() {
    const text = wt.value;
    let h = '', S = '';
    const re = /([A-Za-zÀ-žūšžŪŠŽ'’ʼ῾ʻ\u0304\u030C-]+)|([,.;:])|([^A-Za-zÀ-žūšžŪŠŽ'’ʼ῾ʻ\u0304\u030C,.;:-]+)/g;
    let m, bad = 0, words = 0;
    while ((m = re.exec(text))) {
      if (m[1]) {
        words++;
        let cur = '';
        for (const [u, l, ok] of (mong() ? G : M).segs(m[1])) {
          if (ok) { cur += u; continue; }
          if (cur) { h += esc(cur); S += cur; cur = ''; }
          bad++; h += `<span class="bad">${esc(l)}</span>`; S += l;
        }
        if (cur) { h += esc(cur); S += cur; }
      } else if (m[2]) { const u = mong() ? G.PUNCT[m[2]] : m[2] === ',' || m[2] === ';' ? '\u1808' : '\u1809'; h += u; S += u; }
      else { h += esc(m[3]); S += m[3]; }
    }
    $('#wout').innerHTML = text.trim() ? h : '<span class="empty">The script appears here.</span>';
    setLines('#vWrite', { S, R: romanLine(text) });
    $('#wcount').textContent = words ? words + (words === 1 ? ' word' : ' words') + (bad ? ` · ${bad} letter${bad > 1 ? 's' : ''} not in the alphabet` : '') : '';
    ST[mong() ? 'wm' : 'w'] = text; save();
  }
  function romanLine(text) {
    let h = '';
    const re = /([A-Za-zÀ-žūšžŪŠŽ'’ʼ῾ʻ\u0304\u030C-]+)|([^A-Za-zÀ-žūšžŪŠŽ'’ʼ῾ʻ\u0304\u030C-]+)/g; let m;
    while ((m = re.exec(text))) {
      if (m[2]) { h += esc(m[2]); continue; }
      h += (mong() ? G : M).segs(m[1]).map(([u, l, ok]) => ok ? esc(l) : `<span class="bad">${esc(l)}</span>`).join('');
    }
    return h;
  }
  function curWord() {
    const v = wt.value, c = wt.selectionStart;
    const L = /[A-Za-zūšžŪŠŽ'’̄]/;
    let a = c; while (a > 0 && L.test(v[a - 1])) a--;
    let b = c; while (b < v.length && L.test(v[b])) b++;
    return { a, b, before: v.slice(a, c), whole: v.slice(a, b) };
  }
  let suggList = [];
  function suggest() {
    const box = $('#sugg');
    if (!ROWS || ST.view !== 'write' || mong()) { box.innerHTML = ''; return; }
    const cw = curWord();
    let h = '';
    const whole = M.norm(cw.whole);
    if (whole.length >= 2) {
      const a = M.analyseWord(whole)[0];
      if (a.pos !== 'UNK') h += `<span class="now"><b>${romOf(a)}</b> ${a.pos === 'V' || a.pos === 'N' ? esc(a.lemma) + ' · ' : ''}${glossOf(a)}</span>`;
    }
    suggList = ST.sugg && cw.before ? prefix(M.norm(cw.before), 10) : [];
    h += suggList.map((w, k) => `<button type="button" data-k="${k}" class="${k ? '' : 'first'}" title="${esc(w)}"><span class="mnc">${esc(M.toScript(w))}</span><span class="w">${esc(w)}</span><span class="g">${esc(M.gloss(w, 'ko') || M.gloss(w, 'zh'))}</span></button>`).join('');
    box.innerHTML = h;
  }
  function takeSugg(k) {
    const w = suggList[k]; if (w == null) return;
    const cw = curWord(), v = wt.value;
    const after = v.slice(cw.b);
    const add = /^\s/.test(after) ? '' : ' ';
    wt.value = v.slice(0, cw.a) + w + add + after;
    const pos = cw.a + w.length + add.length;
    wt.setSelectionRange(pos, pos); wt.focus();
    drawWrite(); suggest();
  }
  $('#sugg').addEventListener('mousedown', e => { const b = e.target.closest('button[data-k]'); if (b) { e.preventDefault(); takeSugg(+b.dataset.k); } });
  wt.addEventListener('input', () => { drawWrite(); suggest(); });
  wt.addEventListener('keyup', e => { if (/Arrow|Home|End/.test(e.key)) suggest(); });
  wt.addEventListener('click', suggest);
  wt.addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey && !mong() && suggList.length && curWord().before) { e.preventDefault(); takeSugg(0); }
  });
  $('#wParse').onclick = () => { $('#ptext').value = wt.value; picks = {}; setView('parse'); runParse(); };
  $('#wClear').onclick = () => { wt.value = ''; drawWrite(); suggest(); wt.focus(); };
  $('#wLink').onclick = () => copyText(location.origin + location.pathname + (mong() ? '#m=' : '#w=') + encodeURIComponent(wt.value), 'Link copied');

  // ---------------------------------------------------------------- lines, copy -------
  function setLines(root, o) {
    for (const k in o) { const el = $(`${root} .val[data-k="${k}"]`); if (el) el.innerHTML = k === 'S' ? esc(o[k]) : o[k]; }
  }
  async function copyText(text, note, root) {
    try { await navigator.clipboard.writeText(text); } catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e2) {} ta.remove();
    }
    $$((root || '') + ' .copied').forEach(el => { el.textContent = note || 'Copied'; setTimeout(() => { el.textContent = ''; }, 1600); });
  }
  $$('[data-copy]').forEach(b => b.onclick = () => {
    const root = b.closest('#vWrite') ? '#vWrite' : '#vParse';
    const get = k => ($(`${root} .val[data-k="${k}"]`) || {}).textContent || '';
    const k = b.dataset.copy;
    copyText(k === 'all' ? ['S', 'R', 'G'].map(get).filter(Boolean).join('\n') : get(k), 'Copied', root);
  });

  // ---------------------------------------------------------------- parse -------------
  const pt = $('#ptext');
  let ptTimer = null;
  pt.addEventListener('input', () => { clearTimeout(ptTimer); picks = {}; ptTimer = setTimeout(runParse, 160); });
  function runParse() {
    if (!ROWS) return;
    ST.p = pt.value; save();
    P = M.parse(pt.value, { phrases: ST.phr, verbs: ST.verbs, clitics: ST.clit, picks });
    if (sel && !(sel.u != null ? P.U[sel.u] : P.T[sel.t])) sel = null;
    drawParse();
  }
  function unitOf(i) { return P.U.findIndex(u => i >= u.a && i < u.b); }
  function drawParse() {
    if (!P) return;
    const T = P.T;
    let h = '', S = [], R = [], G = [];
    P.U.forEach((u, k) => {
      const cls = ['pu', u.kind];
      if (u.cl) cls.push('cl');
      if (sel && sel.u === k) cls.push('sel');
      let inner = '';
      for (let i = u.a; i < u.b; i++) {
        const t = T[i], a = an(t);
        const c = ['pch'];
        if (a.pos === 'UNK') c.push('unk');
        if (a.pos === 'ZH') c.push('zh');
        if (a.pos === 'NAME') c.push('nm');
        if (u.cl && u.cl.includes(i)) c.push('aff');
        if (a.gram && !['V', 'N'].includes(a.pos)) c.push('gw');
        if (u.head === i) c.push('head');
        if (t.manual) c.push('alt');
        if (sel && sel.t === i) c.push('sel');
        inner += `<button type="button" class="${c.join(' ')}" data-t="${i}" title="${esc(CAT[a.pos] || '')}"><span class="t mnc">${esc(t.sp)}</span><span class="r">${romOf(a)}</span><span class="g">${glossOf(a)}</span></button>`;
        S.push((t.joined ? ' ' : (i ? ' ' : '')) + t.sp + (t.p ? (/[.!?。]/.test(t.p) ? '᠉' : '᠈') : ''));
        R.push((t.joined ? '-' : ' ') + romOf(a, true) + (t.p || ''));
        G.push((t.joined ? '=' : ' ') + glossOf(a, true));
        if (t.brk && !t.p) { S.push('\n'); R.push('\n'); G.push('\n'); }
      }
      let wg = '';
      if (u.kind === 'phr') wg = `<button type="button" class="wg" data-u="${k}" title="dictionary phrase">${esc(M.gloss(u.hw, ST.lang) || u.hw)}</button>`;
      else if (u.kind === 'v') wg = `<button type="button" class="wg" data-u="${k}" title="verb complex">${(u.why || '').split('+').map(w => esc((M.CONS[w] || [w])[0])).join(' · ')}</button>`;
      else if (u.cl) wg = `<span class="wg thin"></span>`;
      h += `<div class="${cls.join(' ')}"><div class="pcs">${inner}</div>${wg}</div>`;
      const last = T[u.b - 1];
      if (last.p) h += `<span class="px mnc">${/[.!?。]/.test(last.p) ? '᠉' : '᠈'}</span>`;
      if (last.brk && !last.p) h += '<span class="pbr"></span>';
    });
    $('#parsed').innerHTML = h || '<span class="empty">Paste Manchu above, in script or romanization. Each word is laid out with its suffixes and glosses; click one for everything about it.</span>';
    setLines('#vParse', { S: S.join('').trim(), R: esc(R.join('').trim().replace(/ \n /g, '\n')), G: esc(G.join('').trim().replace(/ \n /g, '\n')).replace(/\b([A-Z][A-Z0-9.]*[A-Z0-9])\b/g, m => /^[A-Z]{1,2}$/.test(m) ? m : lab(m)) });
    const n = T.length, unk = T.filter(t => an(t).pos === 'UNK').length;
    $('#pcount').textContent = n ? `${n} word${n > 1 ? 's' : ''}${unk ? ` · ${unk} not found` : ''}` : '';
    detail();
  }
  $('#parsed').addEventListener('click', e => {
    const b = e.target.closest('[data-t], [data-u]'); if (!b) return;
    sel = b.dataset.t != null ? { t: +b.dataset.t } : { u: +b.dataset.u };
    drawParse();
  });
  $('#pFromW').onclick = () => { pt.value = wt.value; picks = {}; runParse(); };
  $('#pToW').onclick = () => { wt.value = M.scriptToRoman(pt.value); drawWrite(); setView('write'); };
  $('#pClear').onclick = () => { pt.value = ''; picks = {}; sel = null; runParse(); pt.focus(); };
  $('#pLink').onclick = () => copyText(location.origin + location.pathname + '#p=' + encodeURIComponent(pt.value), 'Link copied', '#vParse');
  $('#pEx').onclick = async () => {
    const L = 'abcdefghijklmnorstuwy';
    for (let tries = 0; tries < 6; tries++) {
      const l = L[Math.floor(Math.random() * L.length)];
      if (!ENT[l]) ENT[l] = fetch('data/mnc/ent/' + l + '.json').then(r => r.json()).catch(() => ({}));
      const d = await ENT[l];
      const ks = Object.keys(d).filter(k => d[k].q && d[k].q.zd && d[k].q.zd.def);
      if (!ks.length) continue;
      const k = ks[Math.floor(Math.random() * ks.length)];
      pt.value = d[k].q.zd.def[0];
      picks = {}; sel = null; runParse(); return;
    }
  };

  // ---------------------------------------------------------------- details -----------
  async function detail() {
    const box = $('#pdet');
    if (!P || !sel) { box.innerHTML = ''; return; }
    const mySel = sel;
    let h = '<div class="dtop"><span class="dnote">Click another word for its analysis.</span><button type="button" class="btn sm dclose" id="dclose" aria-label="Close">×</button></div>';
    let looks = [];
    if (sel.t != null) {
      const t = P.T[sel.t], a = an(t);
      const ui = unitOf(sel.t), u = P.U[ui];
      h += `<div class="dh"><div class="dt mnc">${esc(t.sp)}</div><div class="dinfo"><div class="rom">${romOf(a)}</div>`;
      if (a.pos === 'V' || a.pos === 'N') h += `<div class="lem">${esc(CAT[a.pos])} · <a data-look="${esc(a.lemma)}">${esc(a.lemma)}</a>${a.variant ? ` <span class="dnote">(spelled ${esc(t.w)} here)</span>` : ''}</div>`;
      else h += `<div class="lem">${esc(CAT[a.pos] || a.pos)}</div>`;
      h += `<div class="mean">${glossOf(a)}</div></div></div>`;
      // morphemes
      const rows = a.m.map((m, k) => {
        let what = '', d = m.d || '', ref = m.ref || '';
        if (a.pos === 'ZH' || a.pos === 'NAME') return `<tr><td class="f">${esc(m.f)}</td><td class="l">${a.pos === 'ZH' ? esc(m.lab) : lab('name')}</td><td>${esc(d)}</td><td class="ref">${esc(ref)}</td></tr>`;
        if (k === 0) {
          if (a.gram && !['V', 'N'].includes(a.pos)) { what = lab(a.gram.g); d = a.gram.d; ref = a.gram.ref; }
          else { what = esc(M.gloss(a.variant || a.lemma, ST.lang) || ''); d = a.pos === 'V' ? 'stem of ' + a.lemma : (a.pos === 'N' ? (a.lemma !== m.f ? a.lemma : '') : ''); if (m.lab) { what += '.' + lab(m.lab); d = (m.d || (a.via === 'dict' ? 'form given as a headword in the dictionary' : '')) + (d ? '; ' + d : ''); ref = m.ref || ''; } }
        } else what = lab(m.lab || '');
        return `<tr><td class="f">${esc(m.f)}</td><td class="l">${what}</td><td>${esc(d)}</td><td class="ref">${esc(refOf(ref))}</td></tr>`;
      }).join('');
      h += `<table class="dtab"><tr><th>part</th><th>gloss</th><th>what it does</th><th>where</th></tr>${rows}</table>`;
      if (a.gram && a.gram.gov) h += `<p><span class="gov">${esc(GOV[a.gram.gov] || a.gram.gov)}</span></p>`;
      if (u && u.kind === 'v') h += consHtml(u);
      if (t.proh != null) h += `<p class="dnote">Read as an imperfect participle because of <i>ume</i> before it: ${esc(M.CONS.PROH[1])} (${esc(refOf(M.CONS.PROH[2]))}).</p>`;
      // other readings
      if (t.an.length > 1) {
        h += '<h3>Readings<span class="sub">click one to use it</span></h3><div class="alts">' + t.an.map((x, k) =>
          `<button type="button" data-pick="${k}" class="${k === t.pick ? 'cur' : ''}">${romOf(x)} <span class="s">${esc(CAT[x.pos] || x.pos)} · ${glossOf(x)}</span></button>`).join('') + '</div>';
      }
      looks = [];
      if (M.lex(t.w) && t.w !== a.lemma) looks.push(t.w);
      if (a.pos === 'V' || a.pos === 'N' || M.lex(a.lemma)) looks.push(a.lemma);
      if (a.variant) looks.push(a.variant);
      if (u && u.kind === 'phr') looks.unshift(u.hw);
    } else {
      const u = P.U[sel.u];
      const words = P.T.slice(u.a, u.b);
      h += `<div class="dh"><div class="dt mnc">${esc(words.map(t => t.sp).join(' '))}</div><div class="dinfo"><div class="rom">${esc(words.map(t => romOf(an(t), true)).join(' '))}</div>`;
      if (u.kind === 'phr') h += `<div class="lem">dictionary phrase · <a data-look="${esc(u.hw)}">${esc(u.hw)}</a></div><div class="mean">${esc(M.gloss(u.hw, ST.lang))}</div>`;
      else h += `<div class="lem">verb complex</div>`;
      h += '</div></div>';
      if (u.kind === 'v') h += consHtml(u);
      if (u.kind === 'phr') looks.push(u.hw);
    }
    box.innerHTML = h + '<div id="dict"></div>';
    $('#dclose').onclick = () => { sel = null; drawParse(); };
    box.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { picks[sel.t] = P.T[sel.t].an[+b.dataset.pick].key; runParse(); });
    box.querySelectorAll('[data-look]').forEach(a => a.onclick = () => showDict([a.dataset.look]));
    showDict([...new Set(looks)], mySel);
  }
  function consHtml(u) {
    return (u.why || '').split('+').filter(Boolean).map(w => {
      const c = M.CONS[w]; if (!c) return '';
      return `<p class="dnote"><b>${esc(c[0])}</b>: ${esc(c[1])} <span class="ref">(${esc(refOf(c[2]))})</span></p>`;
    }).join('');
  }
  async function showDict(list, mySel) {
    const out = $('#dict'); if (!out) return;
    let h = '';
    for (const hw of list) {
      const e = await entry(hw);
      if (mySel && mySel !== sel) return;
      if (!e) continue;
      h += `<h3><span class="mnc">${esc(M.toScript(hw))}</span> ${esc(hw)}</h3>`;
      for (const k of e.ko || []) h += `<div class="ko">${esc(k)}</div>`;
      const xs = await examples(hw);
      if (mySel && mySel !== sel) return;
      h += exHtml(hw, xs);
      if (e.q) {
        h += '<div class="qwj">';
        for (const b in e.q) {
          const q = e.q[b], B = BOOKS[b] || [b, ''];
          const bits = [];
          if (q.cn) bits.push(`<span class="cn">${esc(q.cn.join('；'))}</span>`);
          if (q.jp) bits.push(`<span class="jp">${esc(q.jp.join('；'))}</span>`);
          if (q.pg) bits.push(`<span class="dnote">${b === 'wt' ? 'no.' : 'p.'} ${esc(q.pg.join(', '))}</span>`);
          let defs = '';
          for (const d of q.def || []) defs += `<div class="qdef"><span class="mnc">${esc(M.toScript(d))}</span><span class="r">${esc(d)}</span><button type="button" class="btn sm" data-parse="${esc(d)}">Parse</button></div>`;
          if (!bits.length && !defs) continue;
          h += `<div class="b">${esc(B[0])}<small>${esc(B[1])}</small></div><div>${bits.join(' · ')}${defs}</div>`;
        }
        h += '</div>';
      }
    }
    out.innerHTML = h || (list.length ? '<p class="dnote">Not in the dictionaries.</p>' : '');
    out.querySelectorAll('[data-parse]').forEach(b => b.onclick = () => { pt.value = b.dataset.parse; picks = {}; sel = null; runParse(); pt.scrollIntoView({ block: 'nearest' }); });
  }

  // ---------------------------------------------------------------- views -------------
  function setView(v) {
    ST.view = v === 'parse' && !mong() ? 'parse' : 'write'; save();
    const p = ST.view === 'parse';
    document.body.classList.toggle('parsing', p);
    $('#vWrite').hidden = p; $('#vParse').hidden = !p;
    $$('#views button').forEach(b => b.classList.toggle('on', b.dataset.v === ST.view));
    $('#ttl').textContent = mong() ? 'Write Mongolian' : p ? 'Parse Manchu' : 'Write Manchu';
    if (p) runParse(); else suggest();
  }
  $$('#views button').forEach(b => b.onclick = () => setView(b.dataset.v));

  // ---------------------------------------------------------------- start -------------
  (function fromHash() {
    const m = location.hash.match(/^#([wpm])=(.*)$/s);
    if (!m) return;
    let v; try { v = decodeURIComponent(m[2]); } catch (e) { return; }   // a malformed % escape: ignore the address
    if (m[1] === 'm') { ST.wm = v; ST.tongue = 'mng'; ST.view = 'write'; } else if (m[1] === 'w') { ST.w = v; ST.tongue = 'mnc'; ST.view = 'write'; } else { ST.p = v; ST.view = 'parse'; }
    history.replaceState(null, '', location.pathname + location.search);
  })();
  $$('input[name=tongue]').forEach(i => {
    i.checked = i.value === ST.tongue;
    i.onchange = () => { ST.tongue = i.value; save(); applyTongue(); wt.value = ST[mong() ? 'wm' : 'w'] || ''; drawWrite(); setView('write'); };
  });
  if (mong()) ST.view = 'write';
  applyTongue();
  wt.value = ST[mong() ? 'wm' : 'w'] || ''; pt.value = ST.p || '';
  drawWrite();
  setView(ST.view);
  fetch('data/mnc/lex.json').then(r => r.json()).then(d => {
    ROWS = d.w; M.init(ROWS);
    fetch('data/mnc/freq.json').then(r => r.ok ? r.json() : null).then(f => { if (f) { SSWJ = f; M.initFreq(f.f); if (ST.view === 'parse') runParse(); } }).catch(() => {});
    fetch('data/mnc/names.json').then(r => r.ok ? r.json() : null).then(n => { if (n) { M.initNames(n.n); if (ST.view === 'parse') runParse(); } }).catch(() => {});
    KEYS = ROWS.map(r => r[0]).sort();
    $('#loading').hidden = true;
    if (ST.view === 'parse') runParse(); else suggest();
  }).catch(() => { $('#loading').textContent = 'The dictionary could not be loaded.'; });
})();

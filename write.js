// Write Tangut: build sentences from radical codes, readings, meanings or pasted text.
(async () => {
  const { esc, syls, S } = TG;
  const $ = s => document.querySelector(s);
  const KEY = 'wyj-write';
  const ST = Object.assign({ sys: 'ghc', reduced: false, free: false, letters: false, picker: true, mode: 'code', cur: 'd1', drafts: [{ id: 'd1', name: 'Draft 1', units: [] }] }, TG.store(KEY));
  if (!ST.drafts.length) ST.drafts = [{ id: 'd1', name: 'Draft 1', units: [] }];
  const save = () => TG.save(ST, KEY);
  const draft = () => ST.drafts.find(d => d.id === ST.cur) || ST.drafts[0];
  let caret = draft().units.length, results = [], sel = 0, pk = null, dragFrom = null;

  try { await TG.load(); }
  catch (e) { $('#board').innerHTML = '<span class="empty">Could not load data/tangut.json. Reload the page to try again.</span>'; return; }

  // ---- options -----------------------------------------------------------------------------------
  const lang = () => TG.lang();
  document.querySelector(`input[name=sys][value=${ST.sys}]`).checked = true;
  document.querySelector(`input[name=lang][value=${lang()}]`).checked = true;
  $('#optReduced').checked = ST.reduced; $('#optPicker').checked = ST.picker;
  document.querySelectorAll('input[name=sys]').forEach(i => i.onchange = () => { ST.sys = i.value; save(); draw(); search(); if (ST.view === 'parse') drawParse(); });
  document.querySelectorAll('input[name=lang]').forEach(i => i.onchange = () => { TG.save({ lang: i.value }); draw(); search(); if (ST.view === 'parse') drawParse(); });
  $('#optReduced').onchange = e => { ST.reduced = e.target.checked; save(); search(); };
  $('#optFree').checked = ST.free; $('#optLetters').checked = ST.letters;
  $('#optFree').onchange = e => { ST.free = e.target.checked; save(); search(); };
  const letterUI = () => { $('#optReduced').disabled = ST.letters; if (pk) pk.letters(ST.letters); if (ST.mode === 'code') $('#q').placeholder = codePH(); };
  $('#optLetters').onchange = e => { ST.letters = e.target.checked; save(); $('#q').value = ''; letterUI(); search(); };
  $('#optPicker').onchange = e => { ST.picker = e.target.checked; save(); $('#pk').hidden = !(ST.picker && ST.mode === 'code'); };

  // ---- drafts --------------------------------------------------------------------------------------
  function drawDrafts() {
    $('#draftSel').innerHTML = ST.drafts.map(d => `<option value="${d.id}" ${d.id === ST.cur ? 'selected' : ''}>${esc(d.name)} (${d.units.length})</option>`).join('');
  }
  $('#draftSel').onchange = e => { ST.cur = e.target.value; caret = draft().units.length; save(); draw(); };
  $('#dNew').onclick = () => {
    const id = 'd' + Date.now().toString(36);
    let n = ST.drafts.length + 1; while (ST.drafts.some(d => d.name === 'Draft ' + n)) n++;
    ST.drafts.push({ id, name: 'Draft ' + n, units: [] }); ST.cur = id; caret = 0; save(); draw(); $('#q').focus();
  };
  $('#dRen').onclick = () => { const n = prompt('Name of this draft', draft().name); if (n && n.trim()) { draft().name = n.trim(); save(); drawDrafts(); } };
  $('#dDel').onclick = () => {
    const d = draft();
    if (d.units.length && !confirm(`Delete “${d.name}”? Its ${d.units.length} words will be lost.`)) return;
    ST.drafts = ST.drafts.filter(x => x !== d);
    if (!ST.drafts.length) ST.drafts.push({ id: 'd1', name: 'Draft 1', units: [] });
    ST.cur = ST.drafts[0].id; caret = draft().units.length; save(); draw();
  };

  // ---- units ----------------------------------------------------------------------------------------
  const nReads = u => (u.k === 'c' && S.byChar.get(u.t) ? S.byChar.get(u.t).reads.length : 1);
  const rdg = u => TG.readingOf(u.t, u.ri || 0, ST.sys) || '–';
  const mean = u => (u.gl != null ? u.gl : TG.meaningOf(u.t, u.ri || 0, lang()));
  const short = s => (s || '').split(/\s*[;；]\s*/)[0].replace(/[【】]/g, '').trim();
  function insert(units) {
    const U = draft().units;
    U.splice(caret, 0, ...units.map(u => ({ t: u.t, k: u.k, ri: u.ri || 0 })));
    caret += units.length; save(); draw();
  }

  // ---- board ------------------------------------------------------------------------------------------
  function draw() {
    const U = draft().units;
    caret = Math.max(0, Math.min(caret, U.length));
    const cell = (u, i) => {
      const n = nReads(u), own = u.gl != null;
      return `<div class="u" data-i="${i}" draggable="true">
        <button type="button" class="x" data-a="del" title="Remove" aria-label="Remove">×</button>
        ${n > 1 ? `<button type="button" class="alt show" data-a="alt" title="Reading ${(u.ri || 0) + 1} of ${n}: click for the other">${'①②③④'[u.ri || 0]}</button>` : ''}
        <div class="t">${esc(u.t)}</div><div class="r">${esc(rdg(u))}</div>
        <div class="g ${own ? 'own' : ''}" title="${esc(mean(u))}${own ? ' (your gloss)' : ''} · double-click to edit">${esc(short(mean(u))) || '–'}</div></div>`;
    };
    let h = '';
    U.forEach((u, i) => { if (i === caret) h += '<span class="caret"></span>'; h += cell(u, i); });
    if (caret === U.length) h += '<span class="caret"></span>';
    $('#board').innerHTML = U.length ? h : '<span class="caret"></span><span class="empty">Search below and press Enter, or click a result, to add words here.</span>';
    setLines('#vWrite', U.map(u => u.t).join(''), U.map(rdg).join(' '), U.map(u => short(mean(u)) || '–').join(' · '));
    drawDrafts();
  }
  const board = $('#board');
  board.addEventListener('click', e => {
    const b = e.target.closest('button[data-a]'), u = e.target.closest('.u');
    const U = draft().units;
    if (b && u) {
      const i = +u.dataset.i;
      if (b.dataset.a === 'del') { U.splice(i, 1); if (caret > i) caret--; }
      else { U[i].ri = ((U[i].ri || 0) + 1) % nReads(U[i]); delete U[i].gl; }
      save(); draw(); return;
    }
    if (u) { const r = u.getBoundingClientRect(); caret = +u.dataset.i + (e.clientX > r.left + r.width / 2 ? 1 : 0); }
    else caret = U.length;
    draw(); board.focus();
  });
  board.addEventListener('dblclick', e => {
    const g = e.target.closest('.g'); if (!g) return;
    const i = +g.closest('.u').dataset.i, u = draft().units[i];
    const v = prompt('Your gloss for ' + u.t + ' (empty: back to the dictionary meaning)', mean(u));
    if (v === null) return;
    if (v.trim()) u.gl = v.trim(); else delete u.gl;
    save(); draw();
  });
  board.addEventListener('dragstart', e => { const u = e.target.closest('.u'); if (!u) return; dragFrom = +u.dataset.i; u.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', u.dataset.i); });
  board.addEventListener('dragend', () => { dragFrom = null; draw(); });
  board.addEventListener('dragover', e => { if (dragFrom != null) e.preventDefault(); });
  board.addEventListener('drop', e => {
    e.preventDefault(); if (dragFrom == null) return;
    const U = draft().units, u = e.target.closest('.u');
    let to = U.length;
    if (u) { const r = u.getBoundingClientRect(); to = +u.dataset.i + (e.clientX > r.left + r.width / 2 ? 1 : 0); }
    const [m] = U.splice(dragFrom, 1); if (to > dragFrom) to--;
    U.splice(to, 0, m); caret = to + 1; dragFrom = null; save(); draw();
  });
  function boardKey(e) {           // shared by the board and the empty search box
    const U = draft().units;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const d = e.key === 'ArrowLeft' ? -1 : 1;
      if (e.shiftKey) {             // move the word before the caret
        const i = caret - 1, j = i + d;
        if (i < 0 || j < 0 || j >= U.length) return true;
        [U[i], U[j]] = [U[j], U[i]]; caret += d; save();
      } else caret = Math.max(0, Math.min(U.length, caret + d));
      draw(); return true;
    }
    if (e.key === 'Home') { caret = 0; draw(); return true; }
    if (e.key === 'End') { caret = U.length; draw(); return true; }
    if (e.key === 'Backspace' && caret > 0) { U.splice(--caret, 1); save(); draw(); return true; }
    if (e.key === 'Delete' && caret < U.length) { U.splice(caret, 1); save(); draw(); return true; }
    return false;
  }
  board.addEventListener('keydown', e => {
    if (boardKey(e)) { e.preventDefault(); return; }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { $('#q').focus(); }   // typing goes to the search box
  });

  // ---- copying ------------------------------------------------------------------------------------------
  const SYSNAME = { ghc: 'GHC', gx: 'GX', miy: 'Miyake', mb: 'MB' };
  function setLines(root, T, R, G) {
    const el = document.querySelector(root);
    el.querySelector('[data-k=T]').textContent = T;
    el.querySelector('[data-k=R]').textContent = R;
    el.querySelector('[data-k=G]').textContent = G;
    el.querySelector('.rlab').textContent = SYSNAME[ST.sys];
  }
  async function copyText(text, note) {
    try { await navigator.clipboard.writeText(text); note.textContent = 'Copied.'; }
    catch (e) { note.textContent = 'Could not copy; select the text instead.'; }
    setTimeout(() => { note.textContent = ''; }, 1600);
  }
  document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => {
    const L = b.closest('.lines'), v = k => L.querySelector(`[data-k=${k}]`).textContent, k = b.dataset.copy;
    copyText(k === 'all' ? [v('T'), v('R'), v('G')].join('\n') : v(k), L.querySelector('.copied'));
  });

  // ---- search ---------------------------------------------------------------------------------------------
  const PH = { code: 'radical code, e.g. maca-nali or macanali', read: 'GHC reading, e.g. dzjwo2, dzjwo, or mji1 ljwu2', mean: 'meaning in English or Chinese, e.g. snake, 蛇', text: 'paste Tangut text' };
  const codePH = () => ST.letters ? 'letter code, e.g. acnl (= maca-nali)' : PH.code;
  function setMode(m) {
    ST.mode = m; save();
    document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
    $('#q').placeholder = m === 'code' ? codePH() : PH[m];
    $('#q').classList.toggle('mono', m === 'code');
    $('#pk').hidden = !(ST.picker && m === 'code');
    $('#prev').hidden = m !== 'code';
    search(); $('#q').focus();
  }
  $('#modes').onclick = e => { const b = e.target.closest('button[data-m]'); if (b) setMode(b.dataset.m); };
  const tile = (r, i) => {
    const t = r.t, ch = S.byChar.get(t), u = { t, k: t.length > 1 || !ch ? 'w' : 'c', ri: r.ri || 0 };
    return `<button type="button" class="res ${i === sel ? 'sel' : ''}" data-i="${i}" title="${esc(TG.meaningOf(t, u.ri, lang()))}">
      <span class="t">${esc(t)}</span><span class="r">${esc(TG.readingOf(t, u.ri, ST.sys) || '–')}</span>
      <span class="g">${esc(short(TG.meaningOf(t, u.ri, lang())))}</span>${ch && ST.mode === 'code' ? `<span class="k">${ST.letters ? `<b>${esc(ch.lt)}</b> · ` : ''}${esc(ch.code)}</span>` : ''}</button>`;
  };
  function search() {
    const q = $('#q').value, m = /[\u{17000}-\u{18D8F}]/u.test(q) ? 'text' : ST.mode;
    let note = '', count = '';
    results = []; sel = 0;
    if (m === 'code') {
      const r = TG.codeSearch(q, { reduced: ST.reduced, free: ST.free, letters: ST.letters, limit: 150 });
      results = r.list.map(c => ({ t: c.c, ri: 0 }));
      if (pk) pk.dim(q.trim() && !r.P?.frag ? r.next : null, r.reduced, r.letters);
      preview(q);
      if (q.trim() && !r.P) note = 'A code is made of radical names: a consonant and its vowels (ma, caa, fea…).';
      else if (q.trim()) count = `${r.total} character${r.total === 1 ? '' : 's'}${r.total > results.length ? ` (first ${results.length})` : ''}${r.reduced ? ' · reduced' : ''}${r.letters ? ' · letter code' : ''}${r.free ? ' · any order' : ''}`;
    } else if (m === 'read') { results = TG.readingSearch(q); if (q.trim()) count = `${results.length}${results.length >= 120 ? '+' : ''} found`; }
    else if (m === 'mean') { results = TG.meaningSearch(q, { l: /[㐀-鿿]/.test(q) ? 'zh' : 'en' }); if (q.trim()) count = `${results.length}${results.length >= 120 ? '+' : ''} found`; }
    else if (m === 'text') {
      const units = TG.splitText(q);
      results = units.length ? [{ all: units }] : [];
      if (units.length) note = '';
    }
    $('#count').textContent = count;
    if (results.length === 1 && results[0].all) {
      const units = results[0].all;
      $('#res').innerHTML = `<button type="button" class="res sel wide" data-i="0">
        <span class="t">${esc(units.map(u => u.t).join(''))}</span><span class="g">add ${units.length} word${units.length > 1 ? 's' : ''} <span class="kbd">Enter</span></span></button>`;
      return;
    }
    $('#res').innerHTML = (note ? `<div class="note">${note}</div>` : '') + results.map(tile).join('') +
      (!results.length && q.trim() && !note ? '<div class="note">Nothing found.</div>' : '');
  }
  function preview(q) {
    const v = q.toLowerCase().replace(/[^a-z\-]/g, '');
    if (!v) { $('#prev').innerHTML = ''; return; }
    if (ST.letters) {                      // each letter: its commonest radicals, and how many more it stands for
      $('#prev').innerHTML = [...v.replace(/-/g, '')].map(l => {
        const rs = S.rad.filter(r => TG.letterOf(r.n) === l).sort((a, b) => b.cnt - a.cnt);
        return `<span class="rpart" title="${l} = ${rs.map(r => r.n).join(' ')}"><span class="rlet">${l}</span>${rs.slice(0, 3).map(r => TG.radImg(r.n)).join('')}${rs.length > 3 ? `<span class="rmore">+${rs.length - 3}</span>` : ''}</span>`;
      }).join('');
      return;
    }
    $('#prev').innerHTML = v.split('-').map(s => {
      const sy = syls(s), rest = s.slice(sy.join('').length);
      return `<span class="rpart">${sy.map(x => TG.radImg(x)).join('')}${rest ? `<span class="rbad" title="unfinished">${esc(rest)}…</span>` : ''}${!s ? '&nbsp;' : ''}</span>`;
    }).join('<span class="rdash">-</span>');
  }
  function choose(i) {
    const r = results[i]; if (!r) return;
    if (r.all) insert(r.all);
    else { const ch = S.byChar.get(r.t); insert([{ t: r.t, k: r.t.length > 1 || !ch ? 'w' : 'c', ri: r.ri || 0 }]); }
    $('#q').value = ''; search(); $('#q').focus();
  }
  $('#res').addEventListener('mousedown', e => { if (e.target.closest('.res')) e.preventDefault(); });
  $('#res').addEventListener('click', e => { const b = e.target.closest('.res'); if (b) choose(+b.dataset.i); });
  const q = $('#q');
  q.addEventListener('input', search);
  q.addEventListener('keydown', e => {
    if (e.altKey && /^[1-4]$/.test(e.key)) { e.preventDefault(); setMode(['code', 'read', 'mean', 'text'][+e.key - 1]); return; }
    if (e.key === 'Enter') { e.preventDefault(); choose(sel); return; }
    if (e.key === 'Escape') { q.value = ''; search(); return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && results.length > 1) {
      e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
      document.querySelectorAll('#res .res').forEach((b, i) => b.classList.toggle('sel', i === sel));
      document.querySelector('#res .res.sel')?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (!q.value && boardKey(e)) e.preventDefault();
  });
  document.addEventListener('keydown', e => {
    if (e.altKey && /^[1-4]$/.test(e.key) && document.activeElement !== q && ST.view !== 'parse') { e.preventDefault(); setMode(['code', 'read', 'mean', 'text'][+e.key - 1]); }
  });

  // ---- parse view ------------------------------------------------------------------------------------------
  // The text is an array of code points A; units cover it in order:
  // { s, e, k: 'w' (dictionary word) | 'c' (one character) | 'v' (verb complex) | 'x' (anything not Tangut) | 'n' (line break), ri }.
  // A verb complex (tg-verb.js) has its morphemes in m: [{ s, e, k: 'c' | 'w', ri, role: 'p' | 'r' | 'l' | 'a' | 's' | 'e' }];
  // a phrase 'p' (tg-gram.js) is a word with the enclitics leaning on it: m [host 'h', enclitics 'e'].
  const isTg = c => S.byChar.has(c) || /[\u{17000}-\u{18AFF}\u{18D00}-\u{18D8F}]/u.test(c);
  const MAXW = Math.max(2, ...S.words.map(w => [...w.t].length));
  const CIRC = '①②③④⑤⑥⑦⑧⑨';
  let A = [], PU = [], psel = null, hist = [], pmore = {};
  const utext = u => A.slice(u.s, u.e).join('');
  const isUnit = u => u && (u.k === 'w' || u.k === 'c' || u.k === 'v' || u.k === 'p');
  const isBlock = u => u && (u.k === 'v' || u.k === 'p');
  function grammar(U) {             // verb complexes, then enclitics onto the word before them
    if (ST.pverbs !== false) U = TGV.group(U, utext);
    if (ST.pclit !== false) U = TGG.attach(U, utext);
    return U;
  }
  function segRange(s, e, out) {            // longest dictionary word first
    for (let i = s; i < e;) {
      let n = ST.pwords === false ? 1 : Math.min(MAXW, e - i), done = false;
      for (; n >= 2; n--) if (S.byWord.has(A.slice(i, i + n).join(''))) { out.push({ s: i, e: i + n, k: 'w' }); i += n; done = true; break; }
      if (!done) { out.push({ s: i, e: i + 1, k: 'c', ri: 0 }); i++; }
    }
    return out;
  }
  function segment() {
    const out = [];
    for (let i = 0; i < A.length;) {
      let j = i + 1;
      if (A[i] === '\n') out.push({ s: i, e: j, k: 'n' });
      else if (isTg(A[i])) { while (j < A.length && isTg(A[j])) j++; segRange(i, j, out); }
      else { while (j < A.length && A[j] !== '\n' && !isTg(A[j])) j++; out.push({ s: i, e: j, k: 'x' }); }
      i = j;
    }
    return grammar(out);
  }
  const chain = (U, a, b) => U.length > 0 && U.every((u, i) => u.e > u.s && u.s === (i ? U[i - 1].e : a)) && U[U.length - 1].e === b;
  const validUnits = (U, n) => Array.isArray(U) && (U.length ? chain(U, 0, n) : n === 0) &&
    U.every(u => !isBlock(u) || (Array.isArray(u.m) && chain(u.m, u.s, u.e) && u.m.some(x => x.role === (u.k === 'v' ? 'r' : 'h'))));
  function savePU() {
    ST.ptext = A.join('');
    ST.pu = PU.map(u => isBlock(u) ? [u.s, u.e, u.k, 0, u.m.map(x => [x.s, x.e, x.k, x.ri || 0, x.role])] : [u.s, u.e, u.k, u.ri || 0]);
    save();
  }
  const loadPU = P => Array.isArray(P) ? P.map(([s, e, k, ri, m]) => (k === 'v' || k === 'p') && Array.isArray(m)
    ? { s, e, k, m: m.map(([s, e, k, ri, role]) => ({ s, e, k, ri, role })) } : { s, e, k, ri }) : null;
  function setText(t, units = null) {
    A = [...(t || '').replace(/\r\n?/g, '\n')];
    PU = units && validUnits(units, A.length) ? units : segment();
    psel = null; hist = []; pmore = {};
    savePU(); drawParse();
  }
  // which reading of a character the word's own reading uses
  function riInWord(t, j) {
    const c = [...t][j], ch = S.byChar.get(c), syl = (S.byWord.get(t)?.g || '').split('.')[j];
    if (!ch || !syl) return 0;
    const k = ch.reads.findIndex(r => r[0] === syl);
    return k < 0 ? 0 : k;
  }
  // a word's own reading of its j-th syllable (GHC, GX); other systems from the character
  function wordSyl(t, j, ri) {
    const w = S.byWord.get(t), v = w && (ST.sys === 'ghc' ? w.g : ST.sys === 'gx' ? w.x : '');
    return (v && v.split('.')[j]) || charRdg([...t][j], ri);
  }
  const charGloss = (c, ri) => S.byChar.get(c) ? short(TG.meaningOf(c, ri, lang())) || '–' : 'not in the dictionary';
  const charRdg = (c, ri) => S.byChar.get(c) ? TG.readingOf(c, ri, ST.sys) || '–' : '?';

  // ---- verb complexes and phrases ----------------------------------------------------------------------------------
  const morphsOf = u => TGV.morphs(u, utext, PU[PU.indexOf(u) + 1]);
  // a grammatical word standing alone: its label for the gloss line (tg-gram.js; lab: labels like TOP, REFL, INE)
  const gramLab = (t, i) => { const e = TGG.E[t]; return e && e.lab ? TGG.label(t, PU[i + 1]) : null; };
  // the characters of a verb or phrase, one by one: { c, m (its morpheme), j (index in the block), r, g, gram }
  function vChars(u) {
    const out = [];
    morphsOf(u).forEach(x => {
      const cs = [...x.t];
      cs.forEach((c, jj) => {
        const ri = x.k === 'w' ? riInWord(x.t, jj) : x.ri || 0;
        const r = x.k === 'w' ? wordSyl(x.t, jj, ri) : charRdg(c, ri);
        out.push({ c, m: x, j: out.length, ri, r, g: x.g || charGloss(c, ri), gram: !!x.g });
      });
    });
    return out;
  }
  // Leipzig-style reading and gloss: PFV:IN-compose-CAUS, kjɨ¹-ɣjɨr¹-pʰji¹ (light verbs and enclitics with =,
  // compounds with .); a phrase: person-PL=ERG
  function vLine(u) {
    let r = '', g = '', h = '';
    morphsOf(u).forEach((x, n) => {
      const sep = !n ? '' : x.role === 'l' ? '=' : x.role === 'e' ? x.sep || '=' : '-';
      const xr = x.k === 'w' ? TG.readingOf(x.t, 0, ST.sys) || '–' : charRdg(x.t, x.ri || 0);
      const xg = x.g || (x.k === 'w' ? short(TG.meaningOf(x.t, 0, lang())) || '–' : charGloss(x.t, x.ri || 0)).replace(/\s+/g, '.');
      r += sep + xr; g += sep + xg; h += sep + (x.g ? `<span class="gram">${esc(xg)}</span>` : esc(xg));
    });
    return { r, g, h };
  }

  function drawParse() {
    const cgl = ST.pcgl !== false;
    let h = '', nC = 0, nW = 0, nU = 0, nV = 0, nP = 0;
    PU.forEach((u, i) => {
      const t = utext(u), on = psel && !psel.ext && psel.u === i, onU = on && psel.j == null;
      if (u.k === 'n') { h += '<div class="pbr"></div>'; return; }
      if (u.k === 'x') { h += /^\s+$/.test(t) ? '<span class="psp"></span>' : `<span class="px">${esc(t)}</span>`; return; }
      if (u.k === 'c') {
        const ch = S.byChar.get(t), n = ch ? ch.reads.length : 0;
        nC++; if (!ch) nU++;
        const gl = gramLab(t, i);
        h += `<button type="button" class="pu pc1${onU ? ' sel' : ''}${ch ? '' : ' unk'}" data-i="${i}"${gl ? ` title="${esc(TGG.E[t].c + ': ' + TGG.E[t].d)}"` : ''}>` +
          (n > 1 ? `<span class="alt" title="Reading ${(u.ri || 0) + 1} of ${n}">${CIRC[u.ri || 0]}</span>` : '') +
          `<span class="t">${esc(t)}</span><span class="r">${esc(charRdg(t, u.ri || 0))}</span><span class="g">${gl ? `<span class="gram">${esc(gl)}</span>` : esc(charGloss(t, u.ri || 0))}</span></button>`;
        return;
      }
      if (isBlock(u)) {
        const V = vChars(u), L = vLine(u), cls = u.k === 'v' ? 'pv' : 'pp', what = u.k === 'v' ? 'verb' : 'phrase';
        if (u.k === 'v') nV++; else { nP++; if (u.m[0].k === 'w') nW++; }
        nC += V.length;
        if (!cgl) {
          h += `<button type="button" class="pu pc1 pw1 ${cls}${onU ? ' sel' : ''}" data-i="${i}" title="This ${what}"><span class="t">${esc(t)}</span>` +
            `<span class="r">${esc(L.r)}</span><span class="g">${L.h}</span></button>`;
          return;
        }
        h += `<div class="pu pw ${cls}${onU ? ' sel' : ''}" data-i="${i}"><div class="pcs">` + V.map(x =>
          `<button type="button" class="pch${x.gram ? ' aff' : ''}${'rlah'.includes(x.m.role) ? ' root' : ''}${on && psel.j === x.j ? ' sel' : ''}" data-i="${i}" data-j="${x.j}" title="${esc(x.gram ? x.m.d : 'This character')}">` +
          `<span class="t">${esc(x.c)}</span><span class="r">${esc(x.r)}</span><span class="g">${x.gram ? `<span class="gram">${esc(x.g)}</span>` : esc(x.g)}</span></button>`).join('') +
          `</div><button type="button" class="wg" data-i="${i}" title="This ${what}">${L.h}</button></div>`;
        return;
      }
      const cs = [...t], wg = short(TG.meaningOf(t, 0, lang())) || '–';
      nW++; nC += cs.length;
      if (!cgl) {
        h += `<button type="button" class="pu pc1 pw1${onU ? ' sel' : ''}" data-i="${i}"><span class="t">${esc(t)}</span>` +
          `<span class="r">${esc(TG.readingOf(t, 0, ST.sys) || '–')}</span><span class="g">${esc(wg)}</span></button>`;
        return;
      }
      h += `<div class="pu pw${onU ? ' sel' : ''}" data-i="${i}"><div class="pcs">` + cs.map((c, j) => {
        const ri = riInWord(t, j);
        return `<button type="button" class="pch${on && psel.j === j ? ' sel' : ''}" data-i="${i}" data-j="${j}" title="This character">` +
          `<span class="t">${esc(c)}</span><span class="r">${esc(wordSyl(t, j, ri))}</span><span class="g">${esc(charGloss(c, ri))}</span></button>`;
      }).join('') + `</div><button type="button" class="wg" data-i="${i}" title="This word">${esc(wg)}</button></div>`;
    });
    $('#parsed').innerHTML = h || '<span class="empty">Paste Tangut text above. Words and characters will be laid out here with their readings and meanings.</span>';
    $('#pcount').textContent = nC ? `${nC} character${nC === 1 ? '' : 's'} · ${nW} word${nW === 1 ? '' : 's'}${nV ? ` · ${nV} verb${nV === 1 ? '' : 's'}` : ''}${nP ? ` · ${nP} with enclitics` : ''}${nU ? ` · ${nU} not in the dictionary` : ''}` : '';
    // copyable lines, one line of text per line of input
    const lines = [[]];
    PU.forEach(u => { if (u.k === 'n') lines.push([]); else lines[lines.length - 1].push(u); });
    const tok = (u, f) => u.k === 'x' ? (/^\s+$/.test(utext(u)) ? '' : utext(u).trim()) : f(u);
    const R = u => isBlock(u) ? vLine(u).r : u.k === 'w' ? TG.readingOf(utext(u), 0, ST.sys) || '–' : charRdg(utext(u), u.ri || 0);
    const G = u => isBlock(u) ? vLine(u).g : u.k === 'w' ? short(TG.meaningOf(utext(u), 0, lang())) || '–' : gramLab(utext(u), PU.indexOf(u)) || charGloss(utext(u), u.ri || 0);
    const line = (L, f, sep) => L.map(u => tok(u, f)).filter(Boolean).join(sep);
    setLines('#vParse', A.join(''), lines.map(L => line(L, R, ' ')).join('\n'), lines.map(L => line(L, G, ' · ')).join('\n'));
    detail();
  }

  // ---- details ---------------------------------------------------------------------------------------------
  let PARTS = null, CODES = null, WITH = null, CELL = null;
  function indexes() {
    if (PARTS) return;
    PARTS = new Map(); CODES = new Map(); WITH = new Map();
    for (const ch of S.chars) {
      if (!ch.code) continue;
      (CODES.get(ch.code) || CODES.set(ch.code, []).get(ch.code)).push(ch);
      new Set(ch.parts).forEach(p => (PARTS.get(p) || PARTS.set(p, []).get(p)).push(ch));
    }
    for (const w of S.words) new Set(w.t).forEach(c => (WITH.get(c) || WITH.set(c, []).get(c)).push(w));
  }
  // character -> its cell in the rhyme tables (loaded only when a Wenhai character is shown)
  async function cells() {
    if (CELL) return CELL;
    const d = await (await fetch('data/wenhai.json?v=19')).json();
    const g2c = {};
    d.charts.forEach(c => Object.entries(c.cells).forEach(([k, ids]) => ids.forEach(id => { g2c[id] = g2c[id] || `c=${c.n}&s=${encodeURIComponent(k)}`; })));
    CELL = new Map();
    for (const [id, g] of Object.entries(d.groups)) if (g2c[id]) g.m.forEach(m => { if (!CELL.has(m.c)) CELL.set(m.c, g2c[id]); });
    return CELL;
  }
  // ---- structure: ideographic description sequences (BabelStone Tangut IDS, public domain) ------------------
  // A description is a tree: an operator (⿰ left-right, ⿱ top-bottom, ⿲ ⿳ in three, ⿴…⿻ enclosing or overlaid)
  // over components or smaller trees. Every subtree is indexed, so a part can be a single component or a whole
  // arrangement of components.
  let IDS = null, SUB = null, idsWait = null;
  const AR3 = '⿲⿳', OPS = '⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻';
  function idsTree(str) {             // lenient: an operator short of parts takes what there is; extra parts hang off the root
    const a = [...str]; let i = 0;
    const node = () => {
      const c = a[i++];
      if (!OPS.includes(c)) return c;
      const k = [];
      for (let n = AR3.includes(c) ? 3 : 2; n > 0 && i < a.length; n--) k.push(node());
      return { op: c, k };
    };
    let t = node();
    if (i < a.length) { if (typeof t === 'string') t = { op: '', k: [t] }; while (i < a.length) t.k.push(node()); }
    return t;
  }
  const idsStr = t => typeof t === 'string' ? t : t.op + t.k.map(idsStr).join('');
  function idsNodes(t, depth = 0, out = []) {    // every node below the root, in reading order, once each
    if (typeof t === 'string') return out;
    for (const k of t.k) {
      const key = idsStr(k);
      if (!out.some(x => x.key === key)) out.push({ key, depth, leaf: typeof k === 'string' });
      idsNodes(k, depth + 1, out);
    }
    return out;
  }
  function loadIds() {
    return idsWait ||= fetch('data/ids.json?v=1').then(r => r.json()).then(d => {
      SUB = new Map();
      for (const [c, str] of Object.entries(d.ids)) {
        const t = idsTree(str), seen = new Set([idsStr(t)]);
        const walk = n => { const k = idsStr(n); if (!seen.has(k)) { seen.add(k); (SUB.get(k) || SUB.set(k, []).get(k)).push(c); } if (typeof n !== 'string') n.k.forEach(walk); };
        if (typeof t !== 'string') t.k.forEach(walk);
        (SUB.get('=' + idsStr(t)) || SUB.set('=' + idsStr(t), []).get('=' + idsStr(t))).push(c);
      }
      IDS = d;
    });
  }
  function structure(c) {
    if (!IDS) return '';
    const str = IDS.ids[c];
    if (!str) return '<h3>Structure</h3><p class="muted">No description of this character in BabelStone Tangut IDS.</p>';
    const t = idsTree(str), whole = idsStr(t);
    const inside = (SUB.get(whole) || []).filter(x => x !== c), twins = (SUB.get('=' + whole) || []).filter(x => x !== c);
    const btn = x => S.byChar.has(x) ? chBtn(x) : `<span class="dch off" title="not in the dictionary">${esc(x)}</span>`;
    const rows = idsNodes(t).map(n => {
      const L = (SUB.get(n.key) || []).filter(x => x !== c);
      return `<div class="dpart ids" style="--d:${n.depth}"><div class="dline"><span class="idsp${n.leaf ? '' : ' tree'}">${esc(n.key)}</span>` +
        ` <span class="side-note in">${n.leaf ? 'component' : 'arrangement'} · ${L.length ? `in ${L.length} other character${L.length === 1 ? '' : 's'}` : 'only in this character'}</span></div>` +
        (L.length ? `<div class="dchs">${more('i:' + n.key, L, 40, btn)}</div>` : '') + '</div>';
    }).join('');
    return `<h3>Structure <span class="side-note in">how the character is built, after BabelStone Tangut IDS${IDS.irregular.includes(c) ? '; this description is irregular in the source' : ''}</span></h3>
      <div class="dcode"><span class="idsp tree big">${esc(str)}</span></div>` +
      (twins.length ? `<div class="dline"><span class="dlab">Same structure</span><span class="dchs">${twins.map(btn).join('')}</span></div>` : '') +
      (inside.length ? `<div class="dline"><span class="dlab">Whole, inside</span><span class="dchs">${more('i:=', inside, 40, btn)}</span></div>` : '') + rows;
  }
  // ---- the texts (data/corpus.json: Wikisource, MiCA, Solonin & Arakawa 2024; see tools/build_corpus.py) --------
  let CORPUS = null, corpusWait = null, LINES_OF = null;
  function loadCorpus() {
    return corpusWait ||= fetch('data/corpus.json?v=1').then(r => r.json()).then(d => {
      LINES_OF = new Map();
      d.lines.forEach((l, i) => new Set(l[2]).forEach(c => { if (c.codePointAt(0) >= 0x17000) (LINES_OF.get(c) || LINES_OF.set(c, []).get(c)).push(i); }));
      CORPUS = d;
    });
  }
  const linesWith = t => { const cs = [...t]; return (LINES_OF.get(cs[0]) || []).filter(i => cs.length === 1 || CORPUS.lines[i][2].includes(t)); };
  function inTexts(t) {
    const n = TG.fq(t), one = [...t].length === 1;
    if (!TG.F.n) return '';
    const head = `<h3>In the texts <span class="side-note in">${TG.F.n.toLocaleString('en')} characters of freely licensed transcriptions</span></h3>`;
    if (!n) return head + `<p class="muted">Not found in these texts.</p>`;
    const rank = one ? TG.F.rank.get(t) : 0;
    let h = head + `<p class="dfreq"><b>${n.toLocaleString('en')}</b> time${n === 1 ? '' : 's'}` +
      (one ? ` · ${(n / TG.F.n * 1000).toFixed(n / TG.F.n >= .001 ? 1 : 2)} per thousand · no. ${rank} of ${TG.F.c.size} by frequency` : '') + '</p>';
    if (!CORPUS) return h + '<p class="muted">Loading the texts…</p>';
    const len = i => { const n = [...CORPUS.lines[i][2]].length; return n < 6 ? 500 + n : n; };   // short, whole lines first
    const L = linesWith(t).sort((a, b) => len(a) - len(b) || a - b), by = new Map();
    L.forEach(i => by.set(CORPUS.lines[i][0], (by.get(CORPUS.lines[i][0]) || 0) + 1));
    h += `<div class="dsrc">${[...by].sort((a, b) => b[1] - a[1]).map(([s, k]) => `<span>${esc(CORPUS.src[s].short)} <span class="side-note in">${k} line${k === 1 ? '' : 's'}</span></span>`).join('')}</div>`;
    const mark = s => esc(s).split(esc(t)).join(`<mark>${esc(t)}</mark>`);
    h += '<div class="dlines">' + more('x:' + t, L, 6, i => {
      const [s, lab, text, en] = CORPUS.lines[i];
      return `<button type="button" class="dln" data-line="${i}" title="Parse this line"><span class="t">${mark(text)}</span>` +
        `<span class="w">${esc(CORPUS.src[s].short)}${lab ? ' · ' + esc(lab) : ''}${en ? ` · <i>${esc(en)}</i>` : ''}</span></button>`;
    }) + '</div>';
    return h;
  }
  const chBtn = (c, extra = '') => `<button type="button" class="dch" data-go="${esc(c)}" title="${esc(TG.meaningOf(c, 0, lang()))}">${esc(c)}${extra}</button>`;
  const wordBtn = w => `<button type="button" class="dw" data-gow="${esc(w.t)}" title="${esc(lang() === 'zh' ? w.zh || w.en : w.en || w.zh)}">` +
    `<span class="t">${esc(w.t)}</span><span class="r">${esc(TG.readingOf(w.t, 0, ST.sys) || '')}</span><span class="g">${esc(short(lang() === 'zh' ? w.zh || w.en : w.en || w.zh))}</span></button>`;
  const more = (key, list, n, f) => list.slice(0, pmore[key] ? list.length : n).map(f).join('') +
    (list.length > n && !pmore[key] ? `<button type="button" class="btn sm dmore" data-more="${key}">all ${list.length}</button>` : '');

  // dictionary words in the text that overlap the span [s, e), other than the unit itself
  function covers(s, e, u) {
    let a0 = s, b0 = e;                      // stay inside the run of Tangut characters
    while (a0 > 0 && isTg(A[a0 - 1]) && A[a0 - 1] !== '\n') a0--;
    while (b0 < A.length && isTg(A[b0])) b0++;
    const out = [];
    for (let a = Math.max(a0, s - MAXW + 1); a < e; a++)
      for (let b = Math.max(a + 2, s + 1); b <= Math.min(b0, a + MAXW); b++) {
        if (u && a === u.s && b === u.e) continue;
        const t = A.slice(a, b).join('');
        if (S.byWord.has(t)) out.push({ a, b, w: S.byWord.get(t) });
      }
    return out.sort((x, y) => (y.b - y.a) - (x.b - x.a) || x.a - y.a);
  }

  function detail() {
    const el = $('#pdet');
    if (!psel) { el.innerHTML = PU.some(isUnit) ? '<p class="muted">Click a word or a character to see everything about it.</p>' : ''; return; }
    indexes();
    let t, kind, u = null, ri = 0;
    if (psel.ext) { t = psel.t; kind = psel.ext; ri = psel.ri || 0; }
    else {
      u = PU[psel.u];
      if (!isUnit(u)) { psel = null; return detail(); }
      t = utext(u);
      if (psel.j != null && isBlock(u)) { const x = vChars(u)[psel.j]; if (!x) { psel.j = null; return detail(); } ri = x.ri; t = x.c; kind = 'c'; }
      else if (psel.j != null) { ri = riInWord(t, psel.j); t = [...t][psel.j]; kind = 'c'; }
      else { kind = u.k; ri = u.ri || 0; }
    }
    const top = (hist.length ? '<button type="button" class="btn sm" data-a="back">← Back</button> ' : '') +
      (psel.ext ? '<span class="side-note dnote">not in your text</span>' : '') +
      '<button type="button" class="btn sm dclose" data-a="close" title="Close">×</button>';
    el.innerHTML = `<div class="dtop">${top}</div>` + (kind === 'v' || kind === 'p' ? verbDet(u) : kind === 'w' ? wordDet(t, u) : charDet(t, u, ri));
    if (kind === 'c' && !IDS) { const was = psel; loadIds().then(() => { if (psel === was) detail(); }).catch(() => {}); }
    if ((kind === 'c' || kind === 'w') && !CORPUS) { const was = psel; Promise.all([TG.loadFreq(), loadCorpus()]).then(() => { if (psel === was) detail(); }).catch(() => {}); }
    // fill in the rhyme-table links once known
    if (kind === 'c' && S.byChar.get(t)?.wh) cells().then(M => {
      const k = M.get(t), a = el.querySelector('[data-tab]'), p = el.querySelector('a.dpos');
      if (!k || !a || a.dataset.tab !== t) return;
      a.href = 'tables.html#' + k; a.hidden = false;
      if (p) p.href = 'tables.html#' + k + '&pos=' + encodeURIComponent(p.dataset.pos);
    }).catch(() => {});
  }
  function actions(u) {
    if (!u) return '';
    const i = PU.indexOf(u);
    if (isBlock(u)) return `<div class="dact"><button type="button" class="btn sm" data-a="unverb" title="Back to words and characters">Split up the ${u.k === 'v' ? 'verb' : 'phrase'}</button></div>`;
    const nx = PU[i + 1], canJoin = isUnit(nx) && !isBlock(nx) && S.byWord.has(utext(u) + utext(nx));
    const pv = PU[i - 1], canJoinP = isUnit(pv) && !isBlock(pv) && S.byWord.has(utext(pv) + utext(u));
    const canVerb = !!TGV.force(PU, i, utext);
    return `<div class="dact">` +
      (u.k === 'w' ? `<button type="button" class="btn sm" data-a="split">Split into characters</button>` : '') +
      (isUnit(pv) ? `<button type="button" class="btn sm" data-a="joinp" ${canJoinP ? '' : 'disabled title="Together they are not a dictionary word"'}>Join with the previous</button>` : '') +
      (isUnit(nx) ? `<button type="button" class="btn sm" data-a="join" ${canJoin ? '' : 'disabled title="Together they are not a dictionary word"'}>Join with the next</button>` : '') +
      `<button type="button" class="btn sm" data-a="verb" ${canVerb ? 'title="Take this as a verb root with the prefixes before it and the suffixes after it"' : 'disabled title="No verbal prefix or suffix next to it"'}>Make a verb</button>` +
      `</div>`;
  }
  function coverList(s, e, u, skip = []) {
    const C = covers(s, e, u).filter(x => !skip.some(m => m.s === x.a && m.e === x.b));
    if (!C.length) return '';
    return `<h3>Other dictionary words here</h3><div class="dws">` + C.map(x =>
      `<button type="button" class="dw cov" data-cov="${x.a},${x.b}" title="Read these characters as this word">` +
      `<span class="t">${esc(x.w.t)}</span><span class="r">${esc(TG.readingOf(x.w.t, 0, ST.sys) || '')}</span><span class="g">${esc(short(lang() === 'zh' ? x.w.zh || x.w.en : x.w.en || x.w.zh))}</span></button>`).join('') + '</div>';
  }
  const sysRow = (lab, v, note = '') => v ? `<span class="dsys"><b>${lab}</b> <span class="ipa">${esc(v)}</span>${note ? ` <span class="side-note in">${note}</span>` : ''}</span>` : '';
  // what the grammar says of a grammatical word (tg-gram.js), as a line under its readings
  function gramNote(t) {
    const e = TGG.entry(t);
    if (!e) return '';
    return `<div class="dgram"><span class="gram">${esc(e.g)}</span> <b>${esc(e.c)}</b>${e.d ? ` · ${esc(e.d)}` : ''}${e.s ? ` <span class="side-note in">§${esc(e.s)}</span>` : ''}</div>`;
  }
  function wordDet(t, u) {
    const w = S.byWord.get(t), cs = [...t];
    const L1 = lang(), en = w?.en || '', zh = w?.zh || '';
    return `<div class="dh"><span class="dt dtw">${esc(t)}</span><div class="dinfo">
      <div class="dsyss">${sysRow('GHC', w?.g)}${sysRow('GX', w?.x)}${sysRow('Miyake', TG.readingOf(t, 0, 'miy').replace(/^[–.]+$/, ''), 'from the characters')}${sysRow('MB', TG.readingOf(t, 0, 'mb').replace(/^[–.]+$/, ''), 'from the characters')}</div>
      <div class="dmean">${esc(L1 === 'zh' ? zh || en : en || zh)}</div>${(L1 === 'zh' ? en : zh) && en !== zh ? `<div class="dmean alt">${esc(L1 === 'zh' ? en : zh)}</div>` : ''}${gramNote(t)}
      </div></div>${actions(u)}
      <h3>Characters</h3><table class="dtab"><tbody>${cs.map((c, j) => {
        const ri = riInWord(t, j), ch = S.byChar.get(c);
        return `<tr><td>${chBtn(c)}</td><td class="ipa">${esc(ch ? TG.readingOf(c, ri, ST.sys) || '–' : '?')}</td><td class="mono code">${esc(ch?.code || '')}</td><td>${esc(ch ? TG.meaningOf(c, ri, L1) : 'not in the dictionary')}</td></tr>`;
      }).join('')}</tbody></table>${inTexts(t)}${u ? coverList(u.s, u.e, u) : ''}`;
  }
  const SLOT = { p: 'prefix', r: 'root', l: 'light verb', a: 'auxiliary', s: 'suffix', h: 'host', e: 'enclitic' };
  function verbDet(u) {
    const L1 = lang(), L = vLine(u), M = morphsOf(u), V = vChars(u), isV = u.k === 'v';
    const rt = M.find(x => x.role === 'r' || x.role === 'h'), rtm = rt ? TG.meaningOf(rt.t, rt.k === 'w' ? 0 : rt.ri || 0, L1) : '';
    let j = 0;
    const rows = M.map(x => {
      const n = [...x.t].length, cs = V.slice(j, j + n); j += n;
      const btns = [...x.t].map(c => chBtn(c)).join('');
      const what = x.g ? `<span class="gram">${esc(x.g)}</span> <span class="side-note in">${esc(x.d)}</span>`
        : esc(x.k === 'w' ? TG.meaningOf(x.t, 0, L1) : TG.meaningOf(x.t, x.ri || 0, L1)) + (x.k === 'w' ? ` <button type="button" class="btn sm" data-gow="${esc(x.t)}">word</button>` : '');
      return `<tr class="${x.role === 'r' || x.role === 'h' ? 'cur' : ''}"><td class="n">${SLOT[x.role]}</td><td>${btns}</td><td class="ipa">${esc(cs.map(v => v.r).join(x.k === 'w' ? '.' : ''))}</td><td>${what}</td></tr>`;
    }).join('');
    return `<div class="dh"><span class="dt dtw">${esc(utext(u))}</span><div class="dinfo">
      <div class="dsyss"><span class="dsys"><b>${{ ghc: 'GHC', gx: 'GX', miy: 'Miyake', mb: 'MB' }[ST.sys]}</b> <span class="ipa">${esc(L.r)}</span></span></div>
      <div class="dmean">${L.h}</div>${rtm ? `<div class="dmean alt">${isV ? 'root' : 'host'}: ${esc(rtm)}</div>` : ''}
      </div></div>${actions(u)}
      <h3>Morphemes <span class="side-note in">${isV ? 'the verbal template: preverb · negation · modal · root · person · future · inferential · testimonial' : 'a word and the enclitics that lean on it'}</span></h3>
      <table class="dtab dverb"><tbody>${rows}</tbody></table>
      <p class="side-note">${isV ? 'Found by the prefixes and suffixes of the verbal template (Beaudouin, <i>Grammar of Tangut</i>, ch. 21–27); copulas and existential verbs count as verbs on their own.' : 'Case markers, the topic, the plural and nominalisers lean on the word before them (Beaudouin, <i>Grammar of Tangut</i>, ch. 11–17); the noun phrase they mark may start earlier.'} A guess: check it, or split it up.</p>${coverList(u.s, u.e, u, u.m.filter(x => x.k === 'w'))}`;
  }
  function charDet(c, u, ri) {
    const ch = S.byChar.get(c), L1 = lang();
    if (!ch) return `<div class="dh"><span class="dt">${esc(c)}</span><div class="dinfo"><p class="muted">U+${c.codePointAt(0).toString(16).toUpperCase()} is not in the Tangut Character Dictionary.</p></div></div>${actions(u)}`;
    const vx = u && isBlock(u) && psel.j != null ? vChars(u)[psel.j] : null;
    const single = u && ((u.k === 'c' && psel.j == null) || (vx && vx.m.k === 'c'));
    const reads = ch.reads.length ? `<table class="dtab dreads"><thead><tr><th></th><th>GHC</th><th>GX</th><th>Miyake</th><th>Meaning</th>${single && ch.reads.length > 1 ? '<th></th>' : ''}</tr></thead><tbody>` +
      ch.reads.map((r, k) => `<tr class="${k === ri && ch.reads.length > 1 ? 'cur' : ''}"><td class="n">${ch.reads.length > 1 ? CIRC[k] : ''}</td><td class="ipa">${esc(r[0])}</td><td class="ipa">${esc(r[1])}</td><td class="ipa">${esc(r[2])}</td>` +
        `<td>${esc(L1 === 'zh' ? r[4] || r[3] : r[3] || r[4])}${(L1 === 'zh' ? r[3] : r[4]) ? ` <span class="side-note in">${esc(L1 === 'zh' ? r[3] : r[4])}</span>` : ''}</td>` +
        (single && ch.reads.length > 1 ? `<td>${k === ri ? '<span class="side-note in">used</span>' : `<button type="button" class="btn sm" data-ri="${k}">Use</button>`}</td>` : '') + '</tr>').join('') + '</tbody></table>'
      : '<p class="muted">No reading in the dictionary.</p>';
    const pos = ch.wh ? `<span><b>Wenhai</b> <a class="dpos" href="tables.html#pos=${encodeURIComponent(ch.wh)}" data-pos="${esc(ch.wh)}" title="Open this page of the Wenhai">${esc(ch.wh)}</a></span>` : '<span class="side-note in">Not in the Wenhai</span>';
    const links = `<div class="dlinks">${pos}${ch.mb ? sysRow('MB', ch.mb) : ''}` +
      (ch.wh ? `<a data-tab="${esc(c)}" hidden>Rhyme tables</a>` : '') +
      `<a href="groups.html#ch=${encodeURIComponent(c)}">Character groups</a></div>`;
    // the code and its parts
    let code = '<p class="muted">No radical code.</p>';
    if (ch.code) {
      const same = (CODES.get(ch.code) || []).filter(x => x.c !== c);
      const parts = [...new Set(ch.parts)];
      code = `<div class="dcode"><span class="mono">${esc(ch.code)}</span> ${TG.codePics(ch.code)}</div>` +
        (same.length ? `<div class="dline"><span class="dlab">Same code</span><span class="dchs">${same.map(x => chBtn(x.c)).join('')}</span></div>` : '') +
        parts.map(p => {
          const L = (PARTS.get(p) || []).filter(x => x.c !== c), as = (CODES.get(p) || []).filter(x => x.c !== c || ch.parts.length > 1);
          return `<div class="dpart"><div class="dline"><span class="rpart">${syls(p).map(x => TG.radImg(x)).join('')}</span> <span class="mono">${esc(p)}</span>` +
            (as.length ? ` <span class="side-note in">written alone: </span>${as.map(x => chBtn(x.c)).join('')}` : '') +
            ` <span class="side-note in">· a part of ${L.length} other character${L.length === 1 ? '' : 's'}</span></div>` +
            (L.length ? `<div class="dchs">${more('p:' + p, L, 60, x => chBtn(x.c))}</div>` : '') + '</div>';
        }).join('');
    }
    const W = WITH.get(c) || [];
    const words = W.length ? `<h3>Words with <span class="tg">${esc(c)}</span> <span class="side-note in">${W.length}</span></h3><div class="dws">${more('w:' + c, W.slice().sort((a, b) => a.t.length - b.t.length), 30, wordBtn)}</div>` : '';
    const p0 = u ? u.s + (psel.j || 0) : 0;
    const inV = vx ? `<p class="dinv">In the ${u.k === 'v' ? 'verb' : 'phrase'} <button type="button" class="btn sm" data-a="upverb"><span class="tg">${esc(utext(u))}</span></button> as the ${SLOT[vx.m.role]}${vx.gram ? `: <span class="gram">${esc(vx.g)}</span> <span class="side-note in">${esc(vx.m.d)}</span>` : ''}</p>` : '';
    return `<div class="dh"><span class="dt">${esc(c)}</span><div class="dinfo">${inV}${vx && vx.gram ? '' : gramNote(c)}${reads}${links}</div></div>${psel.j == null ? actions(u) : ''}
      <h3>Radical code</h3>${code}${structure(c)}${inTexts(c)}${words}${u ? coverList(p0, p0 + 1, u) : ''}`;
  }

  // ---- editing the split -------------------------------------------------------------------------------------
  function useWord(a, b) {
    const out = []; let put = false;
    const W = { s: a, e: b, k: 'w' };
    for (const v of PU) {
      if (v.e <= a || v.s >= b) { if (v.s >= b && !put) { out.push(W); put = true; } out.push(v); continue; }
      if (v.s < a) segRange(v.s, a, out);
      if (!put) { out.push(W); put = true; }
      if (v.e > b) segRange(b, v.e, out);
    }
    if (!put) out.push(W);
    PU = out; psel = { u: PU.indexOf(W), j: null }; hist = [];
    savePU(); drawParse();
  }
  $('#parsed').addEventListener('click', e => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    psel = { u: +b.dataset.i, j: b.dataset.j != null ? +b.dataset.j : null }; hist = []; pmore = {};
    drawParse();
    $('#parsed').querySelector('.sel')?.focus({ preventScroll: true });
    if (innerWidth < 900 || $('#pdet').getBoundingClientRect().top > innerHeight * .8) $('#pdet').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  $('#pdet').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset, u = psel && !psel.ext ? PU[psel.u] : null, i = u ? PU.indexOf(u) : -1;
    const go = next => { hist.push(psel); psel = next; pmore = {}; detail(); $('#pdet').scrollIntoView({ block: 'nearest' }); };
    if (d.go) return go({ ext: 'c', t: d.go });
    if (d.gow) return go({ ext: 'w', t: d.gow });
    if (d.more) { pmore[d.more] = true; detail(); return; }
    if (d.line != null && CORPUS) { const t = CORPUS.lines[+d.line][2]; $('#ptext').value = t; setText(t); $('#ptext').scrollIntoView({ block: 'nearest' }); return; }
    if (d.cov) { const [a, z] = d.cov.split(',').map(Number); useWord(a, z); return; }
    if (d.ri != null && u) {
      if (isBlock(u)) { const x = vChars(u)[psel.j]; if (x && x.m.k === 'c') u.m.find(m => m.s === x.m.s).ri = +d.ri; }
      else u.ri = +d.ri;
      savePU(); drawParse(); return;
    }
    if (d.a === 'upverb') { psel = { u: i, j: null }; hist = []; pmore = {}; drawParse(); return; }
    if (d.a === 'back') { psel = hist.pop() || null; pmore = {}; detail(); return; }
    if (d.a === 'close') { psel = null; hist = []; drawParse(); return; }
    if (!u) return;
    if (d.a === 'split') {
      const t = utext(u);
      PU.splice(i, 1, ...[...t].map((c, j) => ({ s: u.s + j, e: u.s + j + 1, k: 'c', ri: riInWord(t, j) })));
      psel = { u: i, j: null };
    } else if (d.a === 'unverb') {
      PU.splice(i, 1, ...u.m.map(x => ({ s: x.s, e: x.e, k: x.k, ri: x.ri || 0 })));
      psel = { u: i + Math.max(0, u.m.findIndex(x => x.role === 'r' || x.role === 'h')), j: null };
    } else if (d.a === 'verb') {
      const f = TGV.force(PU, i, utext); if (!f) return;
      PU.splice(f.a, f.b - f.a, f.u);
      psel = { u: f.a, j: null };
    } else if (d.a === 'join' || d.a === 'joinp') {
      const a = d.a === 'join' ? i : i - 1;
      PU.splice(a, 2, { s: PU[a].s, e: PU[a + 1].e, k: 'w' });
      psel = { u: a, j: null };
    } else return;
    hist = []; savePU(); drawParse();
  });
  // ← → move between the words and characters of the text
  $('#parsed').addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const stops = [];
    PU.forEach((u, i) => { if (!isUnit(u)) return; if ((u.k === 'w' || isBlock(u)) && ST.pcgl !== false) [...utext(u)].forEach((c, j) => stops.push({ u: i, j })); else stops.push({ u: i, j: null }); });
    if (!stops.length) return;
    e.preventDefault();
    let k = psel && !psel.ext ? stops.findIndex(s => s.u === psel.u && (s.j === psel.j || psel.j == null)) : -1;
    k = k < 0 ? 0 : Math.max(0, Math.min(stops.length - 1, k + (e.key === 'ArrowLeft' ? -1 : 1)));
    psel = stops[k]; hist = []; pmore = {}; drawParse();
    $('#parsed').querySelector('.sel')?.focus();
  });

  let pt = null;
  $('#ptext').addEventListener('input', e => { clearTimeout(pt); pt = setTimeout(() => setText(e.target.value), 180); });
  $('#pClear').onclick = () => { $('#ptext').value = ''; setText(''); $('#ptext').focus(); };
  // a passage of one of the texts, as something real to parse
  const PASSAGE = 12;                                // lines at a time
  let pass = null;                                   // { s: source index, at: first line shown }
  function showPassage() {
    const L = CORPUS.lines.map((l, i) => [l, i]).filter(([l]) => l[0] === pass.s);
    if (pass.at >= L.length) pass.at = 0;
    const part = L.slice(pass.at, pass.at + PASSAGE), t = part.map(([l]) => l[2]).join('\n'), S0 = CORPUS.src[pass.s];
    $('#ptext').value = t; setText(t);
    $('#pSrc').hidden = false;
    $('#pSrc').innerHTML = `<b>${esc(S0.title)}</b>${S0.tg ? ` <span class="tg">${esc(S0.tg)}</span>` : ''} · lines ${pass.at + 1}–${pass.at + part.length} of ${L.length}` +
      (L.length > PASSAGE ? ` <button type="button" class="btn sm" id="pMore">${pass.at + PASSAGE >= L.length ? 'from the start' : 'next lines'}</button>` : '') +
      ` · <a href="${esc(S0.url)}" target="_blank" rel="noopener">${esc(S0.by)}</a>, ${esc(S0.licence)}`;
  }
  $('#pSrc').addEventListener('click', e => { if (e.target.id === 'pMore') { pass.at += PASSAGE; showPassage(); } });
  TG.loadFreq().then(F => F.src.forEach(([name, , chars], i) => $('#pText').add(new Option(`${name} (${chars.toLocaleString('en')} characters)`, i)))).catch(() => { $('#pText').hidden = true; });
  $('#pText').onchange = e => { if (e.target.value === '') return; pass = { s: +e.target.value, at: 0 }; loadCorpus().then(showPassage); e.target.value = ''; };
  $('#ptext').addEventListener('input', () => { $('#pSrc').hidden = true; });
  $('#pFromDraft').onclick = () => {
    const U = draft().units; let s = 0;
    const units = U.map(u => { const n = [...u.t].length, o = { s, e: s + n, k: n > 1 ? 'w' : 'c', ri: u.ri || 0 }; s += n; return o; });
    const t = U.map(u => u.t).join('');
    A = [...t];
    $('#ptext').value = t; setText(t, grammar(units));
  };
  $('#pToDraft').onclick = () => {
    const units = PU.flatMap(u => isBlock(u) ? u.m : isUnit(u) ? [u] : []).map(u => ({ t: utext(u), k: u.k, ri: u.ri || 0 }));
    if (!units.length) return;
    const id = 'd' + Date.now().toString(36);
    let n = 1; while (ST.drafts.some(d => d.name === 'Parsed ' + n)) n++;
    ST.drafts.push({ id, name: 'Parsed ' + n, units }); ST.cur = id; caret = units.length; save(); draw(); setView('write');
  };
  $('#pLink').onclick = () => copyText(location.origin + location.pathname + '#p=' + encodeURIComponent(A.join('')), $('#vParse .copied'));
  $('#optWords').checked = ST.pwords !== false; $('#optCharGl').checked = ST.pcgl !== false; $('#optVerbs').checked = ST.pverbs !== false;
  $('#optVerbs').onchange = e => { ST.pverbs = e.target.checked; PU = segment(); psel = null; hist = []; savePU(); drawParse(); };
  $('#optClit').checked = ST.pclit !== false;
  $('#optClit').onchange = e => { ST.pclit = e.target.checked; PU = segment(); psel = null; hist = []; savePU(); drawParse(); };
  $('#optWords').onchange = e => { ST.pwords = e.target.checked; PU = segment(); psel = null; hist = []; savePU(); drawParse(); };
  $('#optCharGl').onchange = e => { ST.pcgl = e.target.checked; save(); drawParse(); };

  // ---- write / parse switch ------------------------------------------------------------------------------------
  function setView(v) {
    ST.view = v === 'parse' ? 'parse' : 'write'; save();
    const p = ST.view === 'parse';
    document.querySelectorAll('#views button').forEach(b => { b.classList.toggle('on', b.dataset.v === ST.view); b.setAttribute('aria-selected', b.dataset.v === ST.view); });
    $('#vWrite').hidden = p; $('#vParse').hidden = !p;
    document.body.classList.toggle('parsing', p);
    $('#ttl').textContent = p ? 'Parse Tangut' : 'Write Tangut';
    if (p) { drawParse(); if (!A.length) $('#ptext').focus(); }
    else { $('#pk').hidden = !(ST.picker && ST.mode === 'code'); $('#q').focus(); }
  }
  $('#views').onclick = e => { const b = e.target.closest('button[data-v]'); if (b) setView(b.dataset.v); };
  {
    const h = new URLSearchParams(location.hash.slice(1)).get('p');
    if (h != null) { ST.view = 'parse'; A = []; ST.pu = null; ST.ptext = h; history.replaceState(null, '', location.pathname + location.search); }
    const t = ST.ptext || '';
    $('#ptext').value = t;
    A = [...t];
    const units = loadPU(ST.pu);
    PU = units && validUnits(units, A.length) ? units : segment();
    if (!ST.pv1) { if (!PU.some(u => u.k === 'v') && ST.pverbs !== false) PU = TGV.group(PU, utext); ST.pv1 = true; savePU(); }   // text kept from before verbs were grouped
    if (!ST.pv2) { if (!PU.some(u => u.k === 'p') && ST.pclit !== false) PU = TGG.attach(PU, utext); ST.pv2 = true; savePU(); }   // … or before enclitics leaned on words
  }

  pk = TG.picker($('#pk'), {
    onPick: n => { q.value += ST.letters ? TG.letterOf(n) : n; search(); q.focus(); },
    onDash: () => { if (q.value && !q.value.endsWith('-')) q.value += '-'; search(); q.focus(); },
    onUndo: () => { q.value = ST.letters ? q.value.slice(0, -1) : TG.undoSyl(q.value); search(); q.focus(); },
    onClear: () => { q.value = ''; search(); q.focus(); },
  });
  letterUI();
  draw(); setMode(ST.mode || 'code'); setView(ST.view);
})();

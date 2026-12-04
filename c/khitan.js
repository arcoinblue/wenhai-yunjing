/* Write / parse Khitan Small Script (c/khitan.html). Provisional: a character-level tool.
   Data: data/kss.json, built by tools/kss_build.py from the site author's "Khitan" sheet
   (characters, romanization and categories after Wu & Janhunen 2010). */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'side-c-khitan';
  const ST = Object.assign({ view: 'write', dir: 'h', rom: true, split: true, w: '', p: '' },
    (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} };
  const FILLER = '\u{16FE4}';
  const isKss = ch => { const c = ch.codePointAt(0); return (c >= 0x18B00 && c <= 0x18CFF) || c === 0x16FE4; };
  const SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
  const PHON = new Set(['C', 'CV', 'V', 'VC', 'VG', 'S', 'SS']);
  const CATNAME = { C: 'consonant', CV: 'syllable', V: 'vowel', VC: 'vowel + consonant', VG: 'vowel + glide', S: 'complex syllable',
    SS: 'two syllables?', M: 'meaning', ALL: 'allograph', COMP: 'composite', U: 'tentative', UN: 'undeciphered', X: 'not in W&J' };
  const GROUPS = [['Sounds', ['C', 'V', 'CV', 'VC', 'VG', 'S', 'SS']], ['Meanings', ['M']], ['Allographs and composites', ['ALL', 'COMP']],
    ['Tentative', ['U']], ['Undeciphered', ['UN']], ['Not in Wu & Janhunen', ['X']]];
  // Epitaph of Xiao Dilu, cover stone, line 1, blocks 1-16 without the damaged block 8 (Wu & Janhunen 2010: 51-55)
  const EXAMPLE = 'bú.d na.ha.án.er.en ra.l.ó.o.ón t.il.uh pu.is.en m.in RECORD.g.en ho.l.b.ñ ci.ge.ii ci.e MOUNTAIN.o y.ra.u.ud is.iú.ih2 n.u';
  let D = null, BYN = {}, BYC = {}, KEYS = {}, KEYI = {}, PH = [], CATS = {}, BASEOF = {}, sel = null;

  // ---------------------------------------------------------------- romanization keys --------
  function norm(t) {               // typed token -> display romanization
    let s = t.normalize('NFD');
    s = s.replace(/''/g, '°°').replace(/'/g, '°').replace(/\*/g, 'ˣ')
      .replace(/([A-Za-z])\//g, '$1́').replace(/([A-Za-z])\^/g, '$1̂').replace(/([A-Za-z])"/g, '$1̈')
      .replace(/([A-Za-z])~/g, '$1̃').replace(/ˆ/g, '̂');
    s = s.normalize('NFC');
    return s.replace(/(\D)(\d+)$/, (m, a, d) => a + d.replace(/\d/g, x => SUB[x]));
  }
  const fold = s => s.normalize('NFC').toLowerCase();
  const asc = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[°ˣ₀-₉]/g, '').toLowerCase();

  function index() {
    D.chars.forEach(e => {
      BYC[e.c] = e;
      if (e.n != null) BYN[e.n] = e;
      if (e.base) (BASEOF[e.base] = BASEOF[e.base] || []).push(e.n);
      [e.r, ...(e.also || [])].filter(Boolean).forEach(r => {
        if (!KEYS[r]) KEYS[r] = e;
        const f = fold(r); if (!KEYI[f]) KEYI[f] = e;
      });
    });
    // run-together syllables are split with the plain sound characters only (no allographs, no meanings)
    PH = Object.entries(KEYS).filter(([r, e]) => PHON.has(e.cat) && r === r.toLowerCase() && !/[₀-₉°ˣ]/.test(r)).map(([r]) => r);
    CATS = D.cats;
  }
  const num = e => e.n == null ? 'U+' + e.cp : String(e.n).padStart(3, '0');
  const label = e => e.r || (e.n == null ? 'U+' + e.cp : num(e));

  function split(s) {             // fewest characters, then the longest first piece
    const n = s.length, best = new Array(n + 1).fill(null); best[0] = [];
    for (let i = 0; i < n; i++) {
      if (!best[i]) continue;
      for (const r of PH) {
        if (s.startsWith(r, i)) {
          const cand = best[i].concat(r), j = i + r.length;
          if (!best[j] || cand.length < best[j].length) best[j] = cand;
        }
      }
    }
    return best[n];
  }

  function resolve(tok) {          // one character's worth of text -> [{e|null, raw, auto?, fill?}]
    if (tok === '_' || tok === FILLER) return [{ raw: tok, fill: true }];
    if (tok.length <= 2 && [...tok].length === 1 && isKss(tok)) return [{ e: BYC[tok] || null, raw: tok }];
    let m = tok.match(/^#?(\d{1,3})$/);
    if (m && BYN[+m[1]]) return [{ e: BYN[+m[1]], raw: tok }];
    m = tok.match(/^(?:U\+)?(18[BC][0-9A-F]{2})$/i);
    if (m && BYC[String.fromCodePoint(parseInt(m[1], 16))]) return [{ e: BYC[String.fromCodePoint(parseInt(m[1], 16))], raw: tok }];
    const k = norm(tok);
    const e = KEYS[k] || KEYI[fold(k)];
    if (e) return [{ e, raw: tok }];
    if (ST.split && /^[a-zà-ÿñ̀-ͯ]+$/i.test(k.normalize('NFD')) && k === k.toLowerCase()) {
      const p = split(k);
      if (p && p.length > 1) return p.map(r => ({ e: KEYS[r], raw: r, auto: true }));
    }
    return [{ e: null, raw: tok }];
  }

  // text -> lines of blocks; a block: { items, vert, raw }
  function parse(text) {
    return text.split('\n').map(line => line.split(/\s+/).filter(Boolean).map(chunk => {
      const vert = chunk.includes(':');
      const items = [];
      chunk.split(/[.:\-]/).forEach(part => {
        if (!part) return;
        let buf = '';
        for (const ch of part) {
          if (isKss(ch)) { if (buf) { items.push(...resolve(buf)); buf = ''; } items.push(...resolve(ch)); }
          else buf += ch;
        }
        if (buf) items.push(...resolve(buf));
      });
      return { items, vert, raw: chunk };
    }));
  }

  // ---------------------------------------------------------------- output --------------------
  function blockHTML(b, opts) {
    const it = b.items, n = it.length;
    const cells = it.map((x, i) => {
      const solo = !b.vert && n > 1 && n % 2 === 1 && i === n - 1;
      const cls = ['k', solo ? 'solo' : '', x.fill ? 'fill' : '', !x.fill && !x.e ? 'bad' : '', x.e ? 'c-' + x.e.cat : ''].filter(Boolean).join(' ');
      const t = x.fill ? '' : x.e ? x.e.c : esc(x.raw);
      const tip = x.e ? `${num(x.e)} ${label(x.e)}` : x.fill ? 'empty cell' : 'not a character';
      return opts && opts.click && x.e ? `<button type="button" class="${cls}" data-cp="${x.e.cp}" title="${esc(tip)}">${t}</button>`
        : `<span class="${cls}" title="${esc(tip)}">${t}</span>`;
    }).join('');
    const auto = it.some(x => x.auto);
    const cols = b.vert || n === 1 ? 1 : 2;
    return `<span class="kb${auto ? ' auto' : ''}" style="--cols:${cols}">${cells}</span>`;
  }
  const romOf = b => b.items.map(x => x.fill ? '_' : x.e ? label(x.e) : x.raw).join(b.vert ? ':' : '.');
  const numOf = b => b.items.map(x => x.fill ? '_' : x.e ? num(x.e) : '?').join(b.vert ? ':' : '.');
  const kssOf = b => b.items.map(x => x.fill ? FILLER : x.e ? x.e.c : '').join('');
  function lines(L) {
    return {
      S: L.map(l => l.map(kssOf).join(' ')).join('\n'),
      R: L.map(l => l.map(romOf).join(' ')).join('\n'),
      N: L.map(l => l.map(numOf).join(' ')).join('\n'),
    };
  }
  function fillLines(root, V) {
    root.querySelectorAll('.lines .val[data-k]').forEach(el => {
      // the Khitan line: one element per character, so the font does not stack them into blocks (Copy gives the plain text)
      if (el.dataset.k === 'S') el.innerHTML = V.S.split('\n').map(l => [...l].map(c => c === ' ' ? ' ' : `<span class="ch">${c}</span>`).join('')).join('\n');
      else el.textContent = V[el.dataset.k];
    });
    root.querySelectorAll('.lines [data-copy]').forEach(b => {
      b.onclick = () => {
        const k = b.dataset.copy, txt = k === 'all' ? [V.S, V.R, V.N].join('\n') : V[k];
        const done = () => { const c = root.querySelector('.copied'); c.textContent = 'Copied.'; setTimeout(() => { c.textContent = ''; }, 1400); };
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(done, done);
      };
    });
  }

  // ---------------------------------------------------------------- write ---------------------
  function drawWrite() {
    const L = parse(ST.w);
    const out = $('#wout');
    const nb = L.reduce((a, l) => a + l.length, 0);
    if (!nb) { out.innerHTML = '<span class="empty">The blocks appear here.</span>'; }
    else out.innerHTML = L.map(l => '<div class="kl">' + l.map(b =>
      `<figure class="kf">${blockHTML(b)}${ST.rom ? `<figcaption>${esc(romOf(b))}</figcaption>` : ''}</figure>`).join('') + '</div>').join('');
    fillLines($('#vWrite'), lines(L));
    const nc = L.reduce((a, l) => a + l.reduce((x, b) => x + b.items.filter(i => i.e).length, 0), 0);
    const bad = L.reduce((a, l) => a + l.reduce((x, b) => x + b.items.filter(i => !i.e && !i.fill).length, 0), 0);
    $('#wcount').textContent = nb ? `${nb} block${nb > 1 ? 's' : ''}, ${nc} character${nc !== 1 ? 's' : ''}${bad ? `, ${bad} not found` : ''}` : '';
    suggest();
  }
  function tokenAtCaret() {
    const ta = $('#wtext'), v = ta.value, p = ta.selectionStart;
    let a = p; while (a > 0 && !/[\s.:\-]/.test(v[a - 1])) a--;
    let b = p; while (b < v.length && !/[\s.:\-]/.test(v[b])) b++;
    return { a, b, t: v.slice(a, b) };
  }
  function suggest() {
    const box = $('#sugg');
    if (ST.view !== 'write') return;
    const { t } = tokenAtCaret();
    if (!t || [...t].some(isKss)) { box.innerHTML = ''; return; }
    const k = norm(t), f = fold(k), a = asc(t);
    const seen = new Set(), hits = [];
    const push = e => { if (e && !seen.has(e.cp)) { seen.add(e.cp); hits.push(e); } };
    if (/^\d{1,3}$/.test(t)) D.chars.filter(e => e.n != null && (String(e.n).startsWith(t) || String(e.n).padStart(3, '0').startsWith(t))).slice(0, 24).forEach(push);
    push(KEYS[k] || KEYI[f]);
    D.chars.filter(e => e.r && fold(e.r).startsWith(f)).sort((x, y) => x.r.length - y.r.length).forEach(push);
    D.chars.filter(e => e.r && asc(e.r).startsWith(a)).sort((x, y) => x.r.length - y.r.length).forEach(push);
    const top = hits.slice(0, 24);
    box.innerHTML = top.length ? `<span class="now">for <b>${esc(t)}</b></span>` + top.map((e, i) =>
      `<button type="button" class="${i ? '' : 'first'}" data-cp="${e.cp}" title="${esc(num(e) + ' · ' + (CATS[e.cat] || ''))}"><span class="kt">${e.c}</span><span class="w">${esc(label(e))}</span></button>`).join('') : '';
  }
  function take(e) {               // replace the token at the caret with e
    const ta = $('#wtext'), { a, b } = tokenAtCaret(), v = ta.value;
    const ins = e.r && KEYS[e.r] === e ? e.r : num(e);
    ta.value = v.slice(0, a) + ins + v.slice(b);
    const c = a + ins.length; ta.focus(); ta.setSelectionRange(c, c);
    ST.w = ta.value; save(); drawWrite();
  }
  function insert(e) {             // type e at the caret, as a new character of the block
    const ta = $('#wtext'), v = ta.value, p = ta.selectionStart, q = ta.selectionEnd;
    const ins = e.r && KEYS[e.r] === e ? e.r : num(e);
    const pre = p > 0 && !/[\s.:\-]/.test(v[p - 1]) ? '.' : '';
    ta.value = v.slice(0, p) + pre + ins + v.slice(q);
    const c = p + pre.length + ins.length; ta.focus(); ta.setSelectionRange(c, c);
    ST.w = ta.value; save(); drawWrite();
  }

  // ---------------------------------------------------------------- parse ---------------------
  function blockNote(b) {
    const it = b.items.filter(x => !x.fill);
    if (!it.length) return '';
    const c = it.map(x => x.e ? x.e.cat : '?');
    const ph = c.filter(x => PHON.has(x) || x === 'ALL' || x === 'COMP').length;
    const un = c.filter(x => x === 'UN' || x === 'X' || x === '?').length, mean = c.filter(x => x === 'M').length;
    const tent = c.filter(x => x === 'U').length;
    if (un === it.length) return 'not read';
    if (ph === it.length) return 'read by sound';
    const bits = [];
    if (mean) bits.push(mean === it.length ? 'read by meaning' : `${mean} by meaning`);
    if (ph && mean !== it.length) bits.push(`${ph} by sound`);
    if (tent) bits.push(`${tent} tentative`);
    if (un) bits.push(`${un} unread`);
    return bits.join(', ');
  }
  function drawParse() {
    const L = parse(ST.p), out = $('#parsed');
    const all = L.flat(), chars = all.flatMap(b => b.items.filter(x => !x.fill));
    if (!all.length) {
      out.innerHTML = '<span class="empty">Paste Khitan Small Script or romanization above.</span>';
      $('#tally').innerHTML = ''; $('#pcount').textContent = '';
    } else {
      out.innerHTML = L.map(l => '<div class="kl">' + l.map((b, bi) => `<div class="pb">
        <div class="pbk">${blockHTML(b, { click: true })}</div>
        <div class="pbr">${esc(romOf(b))}</div>
        <div class="pcs">${b.items.map(x => x.fill ? '' : `<button type="button" class="pc ${x.e ? 'c-' + x.e.cat : 'bad'}${x.auto ? ' auto' : ''}" ${x.e ? `data-cp="${x.e.cp}"` : ''}>
            <span class="t">${x.e ? x.e.c : '?'}</span><span class="n">${x.e ? esc(num(x.e)) : ''}</span>
            <span class="r">${esc(x.e ? label(x.e) : x.raw)}</span><span class="g">${x.e ? esc(CATNAME[x.e.cat]) : 'not found'}</span></button>`).join('')}</div>
        <div class="pnote">${esc(blockNote(b))}</div></div>`).join('') + '</div>').join('');
      const cnt = {};
      chars.forEach(x => { const k = x.e ? x.e.cat : '?'; cnt[k] = (cnt[k] || 0) + 1; });
      const n = chars.length, pct = k => Math.round(100 * k / n);
      const ph = Object.entries(cnt).filter(([k]) => PHON.has(k) || k === 'ALL' || k === 'COMP').reduce((a, [, v]) => a + v, 0);
      const un = (cnt.UN || 0) + (cnt.X || 0) + (cnt['?'] || 0);
      $('#tally').innerHTML = `<span><b>${all.length}</b> blocks</span><span><b>${n}</b> characters</span>
        <span class="t-ph"><b>${pct(ph)}%</b> read by sound</span><span class="t-m"><b>${pct(cnt.M || 0)}%</b> by meaning</span>
        ${cnt.U ? `<span class="t-u"><b>${pct(cnt.U)}%</b> tentative</span>` : ''}<span class="t-un"><b>${pct(un)}%</b> unread</span>`;
      $('#pcount').textContent = '';
    }
    fillLines($('#vParse'), lines(L));
    out.querySelectorAll('[data-cp]').forEach(b => { b.onclick = () => detail(BYC[String.fromCodePoint(parseInt(b.dataset.cp, 16))]); });
    if (sel) mark();
  }
  function mark() { $$('#parsed [data-cp]').forEach(b => b.classList.toggle('sel', !!sel && b.dataset.cp === sel.cp)); }
  const chip = e => `<button type="button" class="chip c-${e.cat}" data-cp="${e.cp}"><span class="kt">${e.c}</span> ${esc(num(e))} <b>${esc(label(e))}</b></button>`;
  function detail(e) {
    sel = e; mark();
    const box = $('#pdet');
    if (!e) { box.innerHTML = ''; return; }
    const pairs = (e.pair || []).map(n => BYN[n]).filter(Boolean);
    const alls = (BASEOF[e.n] || []).map(n => BYN[n]).filter(Boolean);
    const base = e.base && BYN[e.base];
    const uses = D.chars.filter(x => x !== e && x.base && base && x.base === base.n);
    box.innerHTML = `<div class="dtop"><button type="button" class="btn sm dclose" aria-label="Close">×</button></div>
      <div class="dh"><div class="dt">${e.c}</div><div class="dinfo">
        <div class="rom">${esc(label(e))}${e.also ? ` <i>also ${esc(e.also.join(', '))}</i>` : ''}</div>
        <div><span class="cat c-${e.cat}">${esc(CATNAME[e.cat])}</span> ${esc(CATS[e.cat] || '')}</div>
        <div class="lem">${e.n != null ? `No. ${num(e)} (Wu &amp; Janhunen) · ` : ''}U+${e.cp}${e.dot ? ' · dotted' : ''}</div>
      </div></div>
      ${base ? `<h3>Allograph of</h3><div class="alts">${chip(base)}${uses.map(chip).join('')}</div>` : ''}
      ${alls.length ? `<h3>Allographs</h3><div class="alts">${alls.map(chip).join('')}</div>` : ''}
      ${pairs.length ? `<h3>${e.dot ? 'Undotted' : 'Dotted'} counterpart${pairs.length > 1 ? 's' : ''}</h3><div class="alts">${pairs.map(chip).join('')}</div>` : ''}`;
    box.querySelector('.dclose').onclick = () => detail(null);
    box.querySelectorAll('[data-cp]').forEach(b => { b.onclick = () => detail(BYC[String.fromCodePoint(parseInt(b.dataset.cp, 16))]); });
  }

  // ---------------------------------------------------------------- palette -------------------
  function palette() {
    const q = $('#find').value.trim();
    let list = D.chars;
    if (q) {
      const k = norm(q), f = fold(k), a = asc(q), m = q.match(/^(?:U\+)?(18[BC][0-9A-F]{0,3})$/i);
      list = list.filter(e => (e.r && (fold(e.r).startsWith(f) || asc(e.r).startsWith(a))) || (e.also || []).some(r => fold(r).startsWith(f))
        || (/^\d+$/.test(q) && e.n != null && String(e.n).padStart(3, '0').includes(q)) || (m && e.cp.startsWith(m[1].toUpperCase())));
    }
    $('#pal').innerHTML = GROUPS.map(([g, cats]) => {
      const es = list.filter(e => cats.includes(e.cat)).sort((x, y) => (x.n ?? 999) - (y.n ?? 999));
      if (!es.length) return '';
      const open = q || g === 'Sounds' ? ' open' : '';
      return `<details${open}><summary>${esc(g)} <span class="nm">${es.length}</span></summary><div class="pg">${es.map(e =>
        `<button type="button" class="pk c-${e.cat}" data-cp="${e.cp}" title="${esc(num(e) + ' ' + label(e) + ' · ' + (CATS[e.cat] || ''))}"><span class="kt">${e.c}</span><span class="pr">${esc(e.r || num(e))}</span></button>`).join('')}</div></details>`;
    }).join('') || '<span class="side-note">Nothing found.</span>';
    $$('#pal [data-cp]').forEach(b => {
      b.onclick = () => {
        const e = BYC[String.fromCodePoint(parseInt(b.dataset.cp, 16))];
        if (ST.view === 'write') insert(e); else detail(e);
      };
    });
  }

  // ---------------------------------------------------------------- views, settings -----------
  function setView(v) {
    ST.view = v; save();
    document.body.classList.toggle('parsing', v === 'parse');
    $$('#views button').forEach(b => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-selected', b.dataset.v === v); });
    $('#vWrite').hidden = v !== 'write'; $('#vParse').hidden = v !== 'parse';
    $('#ttl').textContent = v === 'write' ? 'Write Khitan' : 'Parse Khitan';
    if (v === 'write') drawWrite(); else drawParse();
  }
  function applyDisplay() {
    document.body.classList.toggle('dir-v', ST.dir === 'v');
    document.body.classList.toggle('dir-h', ST.dir === 'h');
    document.body.classList.toggle('no-rom', !ST.rom);
  }
  const toRom = t => lines(parse(t)).R;
  const toKss = t => lines(parse(t)).S;
  function link(k, t) {
    const u = location.href.split('#')[0] + '#' + k + '=' + encodeURIComponent(t);
    const done = () => { $('#' + (k === 'w' ? 'wcount' : 'pcount')).textContent = 'Link copied.'; };
    (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(done, done);
  }

  function wire() {
    $$('#views button').forEach(b => { b.onclick = () => setView(b.dataset.v); });
    $$('input[name=dir]').forEach(i => { i.checked = i.value === ST.dir; i.onchange = () => { ST.dir = i.value; save(); applyDisplay(); }; });
    $('#optRom').checked = ST.rom; $('#optRom').onchange = e => { ST.rom = e.target.checked; save(); applyDisplay(); drawWrite(); };
    $('#optSplit').checked = ST.split; $('#optSplit').onchange = e => { ST.split = e.target.checked; save(); drawWrite(); drawParse(); };
    const wt = $('#wtext'), pt = $('#ptext');
    wt.value = ST.w; pt.value = ST.p;
    wt.oninput = () => { ST.w = wt.value; save(); drawWrite(); };
    ['keyup', 'click'].forEach(ev => wt.addEventListener(ev, e => { if (!(e.key && e.key.length === 1)) suggest(); }));
    wt.addEventListener('keydown', e => {
      if (e.key === 'Tab' && !e.shiftKey) {
        const b = $('#sugg button.first');
        if (b) { e.preventDefault(); take(BYC[String.fromCodePoint(parseInt(b.dataset.cp, 16))]); }
      }
    });
    $('#sugg').onclick = e => { const b = e.target.closest('button[data-cp]'); if (b) take(BYC[String.fromCodePoint(parseInt(b.dataset.cp, 16))]); };
    pt.oninput = () => { ST.p = pt.value; save(); drawParse(); };
    $('#wParse').onclick = () => { ST.p = pt.value = toKss(ST.w); save(); setView('parse'); };
    $('#pFromW').onclick = () => { ST.p = pt.value = toKss(ST.w); save(); drawParse(); };
    $('#pToW').onclick = () => { ST.w = wt.value = toRom(ST.p); save(); setView('write'); };
    $('#wEx').onclick = () => { ST.w = wt.value = EXAMPLE; save(); drawWrite(); };
    $('#pEx').onclick = () => { ST.p = pt.value = toKss(EXAMPLE); save(); drawParse(); };
    $('#wClear').onclick = () => { ST.w = wt.value = ''; save(); drawWrite(); wt.focus(); };
    $('#pClear').onclick = () => { ST.p = pt.value = ''; save(); detail(null); drawParse(); pt.focus(); };
    $('#wLink').onclick = () => link('w', ST.w);
    $('#pLink').onclick = () => link('p', ST.p);
    $('#find').oninput = palette;
  }
  function fromHash() {
    const m = location.hash.match(/^#([wp])=(.*)$/);
    if (!m) return false;
    let t; try { t = decodeURIComponent(m[2]); } catch (e) { return false; }   // a malformed % escape: ignore the address
    if (m[1] === 'w') { ST.w = t; ST.view = 'write'; } else { ST.p = t; ST.view = 'parse'; }
    $('#wtext').value = ST.w; $('#ptext').value = ST.p;
    return true;
  }

  applyDisplay();
  fetch('data/kss.json?v=1').then(r => r.json()).then(d => {
    D = d; index();
    $('#loading').remove();
    wire(); fromHash(); palette(); setView(ST.view);
    window.addEventListener('hashchange', () => { if (fromHash()) setView(ST.view); });
  }).catch(() => { $('#loading').textContent = 'The character list could not be loaded.'; });

  // for tests
  window.KSS = { parse: t => (D ? parse(t) : null), lines: t => (D ? lines(parse(t)) : null), norm };
})();

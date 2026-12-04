/* Write / parse Jurchen (c/jurchen.html). Provisional: a character-level tool.
   Data: data/jurchen.json, built by tools/jurchen_build.py from Sheet2 of the site author's "Khitan" sheet.
   Every character has a label: CAPITALS for a word-sign, lower case for a syllable sign, a number to tell homophones
   apart (in the order of Jin Qizong 1984), a letter b/c for a variant, and the source number where nothing is read. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'side-c-jurchen';
  const ST = Object.assign({ view: 'write', dir: 'h', lab: true, w: '', p: '' },
    (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} };
  const isJur = ch => { const c = ch.codePointAt(0); return c >= 0x18E00 && c <= 0x19191; };
  const TNAME = { W: 'word-sign', S: 'syllable sign', C: 'final consonant', V: 'variant', U: 'no reading' };
  const GROUPS = [['Word-signs', ['W']], ['Syllable signs', ['S', 'C']], ['Variants', ['V']], ['No reading', ['U']]];
  // 'Great Jin State', Kyŏngwŏn inscription (Kane & Miyake 2023: 80)
  const EXAMPLE = 'AMBA-an4 ANCU-un1 GURU-un1';
  let D = null, BYC = {}, BYCP = {}, BYL = {}, BYLI = {}, ALI = {}, BASE = {}, VARS = {}, sel = null;

  const chr = e => String.fromCodePoint(parseInt(e.cp, 16));
  const base = l => l.replace(/\d+[a-g]?$/, '');
  const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ə/g, 'e').replace(/ʃ/g, 'sh').replace(/ŋ/g, 'ng').replace(/ʒ/g, 'j').toLowerCase();

  function index() {
    D.chars.forEach(e => {
      e.c = chr(e); BYC[e.c] = e; BYCP[e.cp] = e; BYL[e.l] = e;
      (BYLI[e.l.toLowerCase()] = BYLI[e.l.toLowerCase()] || []).push(e);
      (e.a || []).forEach(a => (ALI[a.toLowerCase()] = ALI[a.toLowerCase()] || []).push(e));
      if (/\d$/.test(e.l)) (BASE[base(e.l)] = BASE[base(e.l)] || []).push(e);
      if (e.of) (VARS[e.of] = VARS[e.of] || []).push(e);
    });
    Object.values(BASE).forEach(l => l.sort((a, b) => parseInt(a.l.match(/\d+$/)[0]) - parseInt(b.l.match(/\d+$/)[0])));
  }

  // one typed token -> [{e|null, raw, auto?}]
  function resolve(tok) {
    if ([...tok].some(isJur)) {
      const out = []; let rest = '';
      for (const ch of tok) {
        if (isJur(ch)) { if (rest) { out.push(...resolve(rest)); rest = ''; } out.push({ e: BYC[ch] || null, raw: ch }); }
        else if (/[︀-️]/.test(ch)) continue;      // variation selectors of other fonts
        else rest += ch;
      }
      if (rest) out.push(...resolve(rest));
      return out;
    }
    let m = tok.match(/^u\+?([0-9a-f]{5})$/i);
    if (m) return [{ e: BYCP[m[1].toUpperCase()] || null, raw: tok }];
    if (BYL[tok]) return [{ e: BYL[tok], raw: tok }];
    const lo = tok.toLowerCase();
    let c = BYLI[lo];
    if (c && c.length === 1) return [{ e: c[0], raw: tok }];
    if (c) return [{ e: c.find(e => e.t !== 'W') || c[0], raw: tok, auto: true }];
    c = ALI[lo];
    if (c) return [{ e: c[0], raw: tok, auto: c.length > 1 }];
    c = BASE[tok] || BASE[lo] || BASE[tok.toUpperCase()];
    if (c) return [{ e: c[0], raw: tok, auto: true }];
    return [{ e: null, raw: tok }];
  }
  // text -> lines of words of items
  function parse(text) {
    return text.split(/\n/).map(line => line.trim().split(/\s+/).filter(Boolean)
      .map(w => w.split(/-+/).filter(Boolean).flatMap(resolve))).filter(l => l.length);
  }
  const flat = L => L.flat(2);

  function lines(L) {
    const j = (f, s) => L.map(l => l.map(w => w.map(f).join(s)).join(' ')).join('\n');
    return {
      S: L.map(l => l.map(w => w.map(i => i.e ? i.e.c : '').join('')).join(' ')).join('\n'),
      L: j(i => i.e ? i.e.l : '?' + i.raw, '-'),
      R: j(i => i.e ? (i.e.r || i.e.l).split(' / ')[0] : '?', '-'),
      N: j(i => i.e ? 'U+' + i.e.cp : '?', ' ')
    };
  }
  function fillLines(root, V) {
    root.querySelectorAll('.lines .val[data-k]').forEach(v => { v.textContent = V[v.dataset.k]; });
    root._V = V;
  }
  function count(L, el) {
    const a = flat(L), bad = a.filter(i => !i.e).length;
    el.textContent = a.length ? a.length + ' character' + (a.length === 1 ? '' : 's') + (bad ? ', ' + bad + ' not recognized' : '') : '';
  }

  // ------------------------------------------------------------------ write --------
  function drawWrite() {
    const L = parse(ST.w), out = $('#wout');
    if (!L.length) { out.innerHTML = '<span class="empty">The characters appear here.</span>'; }
    else out.innerHTML = L.map(l => '<div class="jl">' + l.map(w => '<span class="jw">' + w.map(i => i.e
      ? `<span class="jf t-${i.e.t}${i.auto ? ' auto' : ''}"><button type="button" class="kt" data-cp="${i.e.cp}" title="${esc(tip(i.e))}">${i.e.c}</button><span class="cap">${esc(i.e.l)}</span></span>`
      : `<span class="jf bad">${esc(i.raw)}</span>`).join('') + '</span>').join('') + '</div>').join('');
    fillLines($('#vWrite'), lines(L)); count(L, $('#wcount')); mark();
  }
  const gloss = e => e.en || e.cn || (e.t === 'V' && BYCP[e.of] ? 'variant of ' + BYCP[e.of].l : '') || (e.t === 'U' ? '' : e.r || '');
  const tip = e => [e.l, e.r, e.en || e.cn].filter(Boolean).join(' · ');

  function tokenAtCaret() {
    const t = $('#wtext'), p = t.selectionStart, v = t.value;
    let a = p, b = p;
    while (a > 0 && !/[\s-]/.test(v[a - 1])) a--;
    while (b < v.length && !/[\s-]/.test(v[b])) b++;
    return { a, b, s: v.slice(a, b) };
  }
  function suggest() {
    const box = $('#sugg'), k = tokenAtCaret();
    if (!k.s || [...k.s].some(isJur)) { box.innerHTML = ''; return; }
    const lo = k.s.toLowerCase(), seen = new Set(), out = [];
    const add = e => { if (!seen.has(e.cp)) { seen.add(e.cp); out.push(e); } };
    D.chars.filter(e => e.l.startsWith(k.s)).sort((a, b) => a.l.length - b.l.length || a.l.localeCompare(b.l)).forEach(add);
    D.chars.filter(e => e.l.toLowerCase().startsWith(lo)).sort((a, b) => a.l.length - b.l.length || a.l.localeCompare(b.l)).forEach(add);
    if (lo.length > 1) {
      D.chars.filter(e => (e.a || []).some(a => a.toLowerCase().startsWith(lo))).forEach(add);
      D.chars.filter(e => e.mn && e.mn.toLowerCase().startsWith(lo)).forEach(add);
      D.chars.filter(e => e.en && e.en.toLowerCase().split(/[\s,;()]+/).some(w => w.startsWith(lo))).forEach(add);
    }
    box.innerHTML = out.length ? out.slice(0, 14).map((e, i) =>
      `<button type="button" class="t-${e.t}${i ? '' : ' first'}" data-cp="${e.cp}"><span class="kt">${e.c}</span><span class="w">${esc(e.l)}</span><span class="muted">${esc(gloss(e))}</span></button>`).join('')
      : '<span class="now">No character begins with <b>' + esc(k.s) + '</b></span>';
  }
  function take(e) {               // replace the token at the caret with e's label
    const t = $('#wtext'), k = tokenAtCaret();
    t.value = t.value.slice(0, k.a) + e.l + t.value.slice(k.b);
    const p = k.a + e.l.length; t.focus(); t.setSelectionRange(p, p);
    ST.w = t.value; save(); drawWrite(); suggest();
  }
  function insert(e) {             // type e at the caret, joined to the word before it
    const t = $('#wtext'), p = t.selectionStart, v = t.value;
    const sep = p > 0 && !/[\s-]/.test(v[p - 1]) ? '-' : '';
    t.value = v.slice(0, p) + sep + e.l + v.slice(t.selectionEnd);
    const q = p + sep.length + e.l.length; t.focus(); t.setSelectionRange(q, q);
    ST.w = t.value; save(); drawWrite(); suggest();
  }

  // ------------------------------------------------------------------ parse --------
  function drawParse() {
    const L = parse(ST.p), box = $('#parsed'), a = flat(L);
    const n = t => a.filter(i => i.e && t.includes(i.e.t)).length, bad = a.filter(i => !i.e).length;
    $('#tally').innerHTML = a.length ? `<span><b>${a.length}</b> characters</span><span class="t-m"><b>${n(['W'])}</b> word-signs</span>` +
      `<span class="t-ph"><b>${n(['S', 'C'])}</b> syllable signs</span><span><b>${n(['V'])}</b> variants</span><span class="t-un"><b>${n(['U'])}</b> unread</span>` +
      (bad ? `<span><b>${bad}</b> not recognized</span>` : '') : '';
    box.innerHTML = L.length ? L.map(l => '<div class="kl">' + l.map(w => {
      const read = w.map(i => i.e ? (i.e.r || '?').split(' / ')[0] : '?').join('-');
      return '<div class="pb"><div class="pcs">' + w.map(i => i.e
        ? `<button type="button" class="pc t-${i.e.t}${i.auto ? ' auto' : ''}" data-cp="${i.e.cp}"><span class="t">${i.e.c}</span><span class="r">${esc(i.e.l)}</span><span class="g">${esc(i.e.r || TNAME[i.e.t])}</span><span class="m">${esc(i.e.en || i.e.cn || '')}</span></button>`
        : `<span class="pc bad"><span class="t">?</span><span class="r">${esc(i.raw)}</span><span class="g">not a character</span></span>`).join('') +
        '</div>' + (w.length > 1 ? `<div class="pbr">${esc(read)}</div>` : '') + '</div>';
    }).join('') + '</div>').join('') : '<span class="empty">Paste Jurchen text or labels above.</span>';
    fillLines($('#vParse'), lines(L)); count(L, $('#pcount')); mark();
  }
  function mark() { $$('#parsed [data-cp], #wout [data-cp]').forEach(b => b.classList.toggle('sel', !!sel && b.dataset.cp === sel.cp)); }

  // ------------------------------------------------------------------ details --------
  const chip = e => `<button type="button" class="chip t-${e.t}" data-cp="${e.cp}"><span class="kt">${e.c}</span><b>${esc(e.l)}</b>${esc(e.r && e.r !== e.l ? e.r : '')}</button>`;
  function detail(e) {
    sel = e; mark();
    const box = $('#pdet');
    if (!e) { box.innerHTML = ''; return; }
    const row = (k, v, c) => v ? `<tr><th>${k}</th><td${c ? ' class="' + c + '"' : ''}>${v}</td></tr>` : '';
    const homo = (BASE[base(e.l)] || []).filter(x => x !== e), main = e.of && BYCP[e.of], vars = VARS[e.cp] || [];
    const src = e.src.replace(/^NC:/, 'Jin 1984, ').replace(/^N5131:/, 'N5131 ').replace(/^SJ-B:?/, 'Berlin MS ').replace(/^JJ:?/, 'Jin & Jin 1980, p. ');
    box.innerHTML = `<div class="dtop"><span class="cat t-${e.t}">${TNAME[e.t]}</span><span class="muted">U+${e.cp}</span>` +
      `<button type="button" class="btn sm" id="dType" title="Type this character in the writer">Type it</button><button type="button" class="btn sm dclose" aria-label="Close">×</button></div>` +
      `<div class="dh"><div class="dt">${e.c}</div>` +
      `<div class="dimg"><img src="jurchen/glyph/${e.cp}.png" alt="" loading="lazy"><span>${e.img === 'scan' ? 'Ming scan' + (e.copy ? ' (' + esc(e.copy) + ')' : '') : 'Unicode chart form'}</span></div>` +
      `<div class="dinfo"><div class="rom">${esc(e.l)} ${e.r ? '<i>' + esc(e.r) + '</i>' : ''}</div>` +
      (e.en || e.cn || e.kr ? `<div>${[esc(e.en), e.cn ? '<span class="cjk">' + esc(e.cn) + '</span>' : '', esc(e.kr)].filter(Boolean).join(' · ')}</div>` : '') +
      '<table class="dtab">' + row('Manchu', e.mn && '<i>' + esc(e.mn) + '</i>') +
      row('Variant of', main && chip(main)) + row('Perhaps', e.maybe && esc(e.maybe)) +
      row('Also typed', (e.a || []).map(esc).join(', ')) + row('Jin 1984 entries', esc(e.jin)) + row('Unicode source', esc(src)) +
      row('Radical.strokes', esc(e.rs)) + row('Meaning from', e.gs && esc(e.gs)) + row('Note', esc(e.n)) + '</table></div></div>' +
      (vars.length ? '<h3>Variants</h3><div class="alts">' + vars.map(chip).join('') + '</div>' : '') +
      (homo.length ? `<h3>Other characters read ${esc(base(e.l).toLowerCase())}</h3><div class="alts">` + homo.map(chip).join('') + '</div>' : '');
  }

  // ------------------------------------------------------------------ character list --------
  function palette() {
    const q = $('#find').value.trim(), lo = q.toLowerCase(), pq = plain(q);
    const hit = e => !q || e.c === q || e.l.toLowerCase().includes(lo) || (e.a || []).some(a => a.toLowerCase().includes(lo)) ||
      (e.r && (e.r.includes(lo) || plain(e.r).includes(pq))) || (e.en && e.en.toLowerCase().includes(lo)) || (e.mn && e.mn.toLowerCase().includes(lo)) ||
      (e.cn && e.cn.includes(q)) || (e.kr && e.kr.includes(q)) || ('u+' + e.cp.toLowerCase()).includes(lo);
    const cmp = (a, b) => base(a.l).toLowerCase().localeCompare(base(b.l).toLowerCase()) || a.l.localeCompare(b.l, undefined, { numeric: true });
    $('#pal').innerHTML = GROUPS.map(([name, ts], gi) => {
      const es = D.chars.filter(e => ts.includes(e.t) && hit(e)).sort(ts[0] === 'U' ? (a, b) => parseInt(a.cp, 16) - parseInt(b.cp, 16) : cmp);
      if (!es.length) return '';
      return `<details${q || gi === 0 ? ' open' : ''}><summary>${name}<span class="nm">${es.length}</span></summary><div class="pg">` +
        es.map(e => `<button type="button" class="pk t-${e.t}" data-cp="${e.cp}" title="${esc(tip(e))}"><span class="kt">${e.c}</span><span class="pr">${esc(e.l)}</span></button>`).join('') + '</div></details>';
    }).join('') || '<div class="side-note">Nothing found.</div>';
  }

  // ------------------------------------------------------------------ wiring --------
  function setView(v) {
    ST.view = v; save();
    document.body.classList.toggle('parsing', v === 'parse');
    $$('#views button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
    $('#vWrite').hidden = v !== 'write'; $('#vParse').hidden = v !== 'parse';
    $('#ttl').textContent = v === 'write' ? 'Write Jurchen' : 'Parse Jurchen';
    if (v === 'write') drawWrite(); else drawParse();
  }
  function applyDisplay() {
    document.body.classList.toggle('dir-v', ST.dir === 'v'); document.body.classList.toggle('dir-h', ST.dir !== 'v');
    document.body.classList.toggle('no-lab', !ST.lab);
    $$('input[name=dir]').forEach(r => { r.checked = r.value === ST.dir; });
    $('#optLab').checked = ST.lab;
  }
  function link(k, t) {
    const u = location.origin + location.pathname + '#' + k + '=' + encodeURIComponent(t);
    navigator.clipboard && navigator.clipboard.writeText(u);
  }
  function wire() {
    $('#views').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) setView(b.dataset.v); });
    $$('input[name=dir]').forEach(r => r.addEventListener('change', () => { ST.dir = r.value; save(); applyDisplay(); }));
    $('#optLab').addEventListener('change', ev => { ST.lab = ev.target.checked; save(); applyDisplay(); });
    const w = $('#wtext'), p = $('#ptext');
    w.value = ST.w; p.value = ST.p;
    w.addEventListener('input', () => { ST.w = w.value; save(); drawWrite(); suggest(); });
    ['keyup', 'click'].forEach(t => w.addEventListener(t, suggest));
    w.addEventListener('keydown', ev => {
      if (ev.key === 'Tab' && !ev.shiftKey) { const b = $('#sugg button'); if (b && tokenAtCaret().s) { ev.preventDefault(); take(BYCP[b.dataset.cp]); } }
    });
    p.addEventListener('input', () => { ST.p = p.value; save(); drawParse(); });
    $('#sugg').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) take(BYCP[b.dataset.cp]); });
    $('#find').addEventListener('input', palette);
    $('#pal').addEventListener('click', ev => {
      const b = ev.target.closest('.pk'); if (!b) return;
      const e = BYCP[b.dataset.cp];
      if (ST.view === 'write') insert(e); else detail(e);
    });
    $('#pmain').addEventListener('click', ev => {
      const b = ev.target.closest('#wout [data-cp], #parsed [data-cp], #pdet .chip');
      if (b) { detail(BYCP[b.dataset.cp]); if (b.closest('#pdet')) $('#pdet').scrollIntoView({ block: 'nearest' }); return; }
      if (ev.target.closest('.dclose')) return detail(null);
      if (ev.target.closest('#dType') && sel) { const e = sel; setView('write'); insert(e); return; }
      const c = ev.target.closest('[data-copy]');
      if (c) {
        const V = c.closest('#vWrite, #vParse')._V || {}, k = c.dataset.copy;
        const t = k === 'all' ? [V.S, V.L, V.R, V.N].join('\n') : V[k];
        if (t && navigator.clipboard) navigator.clipboard.writeText(t).then(() => {
          const n = c.closest('.lines').querySelector('.copied'); n.textContent = 'Copied.'; setTimeout(() => { n.textContent = ''; }, 1200);
        });
      }
    });
    $('#wParse').addEventListener('click', () => { ST.p = p.value = ST.w; setView('parse'); });
    $('#wEx').addEventListener('click', () => { ST.w = w.value = EXAMPLE; save(); drawWrite(); suggest(); });
    $('#wClear').addEventListener('click', () => { ST.w = w.value = ''; save(); drawWrite(); suggest(); w.focus(); });
    $('#wLink').addEventListener('click', () => link('w', ST.w));
    $('#pFromW').addEventListener('click', () => { ST.p = p.value = ST.w; save(); drawParse(); });
    $('#pToW').addEventListener('click', () => { ST.w = w.value = lines(parse(ST.p)).L; setView('write'); });
    $('#pEx').addEventListener('click', () => { ST.p = p.value = lines(parse(EXAMPLE)).S; save(); drawParse(); });
    $('#pClear').addEventListener('click', () => { ST.p = p.value = ''; save(); drawParse(); detail(null); p.focus(); });
    $('#pLink').addEventListener('click', () => link('p', ST.p));
  }
  function fromHash() {
    const m = location.hash.match(/^#([wp])=(.*)$/);
    if (!m) return;
    let t = ''; try { t = decodeURIComponent(m[2]); } catch (e) { return; }
    if (m[1] === 'w') { ST.w = t; ST.view = 'write'; } else { ST.p = t; ST.view = 'parse'; }
  }

  fetch('data/jurchen.json?v=1').then(r => r.json()).then(d => {
    D = d; index(); fromHash(); wire(); applyDisplay(); palette(); setView(ST.view);
    $('#loading').remove();
  }).catch(() => { $('#loading').textContent = 'The character list could not be loaded.'; });
})();

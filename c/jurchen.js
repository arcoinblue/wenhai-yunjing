/* Write / parse Jurchen (c/jurchen.html). Provisional: a character-level tool.
   Data: data/jurchen.json, built by tools/jurchen_build.py from Sheet2 of the site author's "Khitan" sheet, and
   data/jurchen-words.json, built by tools/jurchen_words_build.py from Sheets 3 and 4: the grammatical characters and the
   word index of Jin Qizong 1984. The parser cuts each line into index words, grammatical characters and lone characters.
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
  let W = null, FIRST = {}, GFIRST = {}, GBYCP = {}, WBYCP = {}, SEGS = [], selSeg = null;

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

  // ------------------------------------------------------------------ words and grammar (Sheets 3, 4) --------
  const canon = cp => { const e = BYCP[cp]; return e && e.t === 'V' && e.of ? e.of : cp; };
  function indexWords() {
    W.words.forEach((w, n) => {
      w.n = n;
      if (!w.s) return;
      w.sl = []; w.wb = [];
      w.s.split(' ').forEach(word => {
        if (w.sl.length) w.wb.push(w.sl.length);
        word.split('-').forEach(slot => w.sl.push(slot.split('|')));
      });
      w.cs = w.sl.map(sl => new Set(sl.map(canon)));
      w.open = w.sl.filter(sl => sl.length > 1 || (BYCP[sl[0]] && BYCP[sl[0]].t === 'U')).length;
      w.cs[0].forEach(c => (FIRST[c] = FIRST[c] || []).push(w));
      new Set(w.sl.flat().map(canon)).forEach(c => (WBYCP[c] = WBYCP[c] || []).push(w));
    });
    W.gram.forEach((g, n) => {
      g.id = n; g.cs = g.s.map(canon);
      g.word = /example|Pronoun|Adverb|Conjunction|Suppl/.test(g.cat);
      (GFIRST[g.cs[0]] = GFIRST[g.cs[0]] || []).push(g);
      new Set(g.cs).forEach(c => (GBYCP[c] = GBYCP[c] || []).push(g));
    });
  }
  // a short English gloss and a Leipzig-style label
  const enOf = t => String(t || '').replace(/\s*[(（][^)）]*[\u3400-\u9fff][^)）]*[)）]/g, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  const AB = [[/genitive/, 'GEN'], [/locative/, 'LOC'], [/dative/, 'DAT'], [/指定格/, 'DES'], [/accus/, 'ACC'], [/instrum/, 'INS'],
    [/ablative/, 'ABL'], [/plural/, 'PL'], [/Noun→verb suffix/, 'VBZ'], [/Adjective suffix/, 'ADJZ'], [/Noun\/adj suffix|Noun suffix/, 'SFX'],
    [/finite/, g => /past/.test(g.g) ? 'PST' : 'PRS'], [/adjectival/, g => (/past/.test(g.g) ? 'PST' : 'PRS') + '.PTCP'],
    [/converb/, g => (/past/.test(g.g) ? 'PST' : 'PRS') + '.CVB'], [/participle/, 'PST.PTCP'], [/verbal noun/, 'VN'],
    [/intransitive/, 'INTR'], [/transitive/, 'TR'], [/pass\./, 'PASS/CAUS'], [/applicative/, 'APPL'], [/cooperative/, 'COOP'],
    [/potential/, 'POT'], [/progressive/, 'PROG'], [/negative/, 'NEG'], [/intensive/, 'INTS'], [/directive/, 'DIR'],
    [/exclamative/, 'EXCL'], [/compound/, 'AUX']];
  function abbr(g) {
    if (g.word) return enOf(g.g).replace(/\s*[,;/].*$/, '').replace(/\s+/g, '.');
    for (const [re, a] of AB) if (re.test(g.cat)) return typeof a === 'function' ? a(g) : a;
    return enOf(g.g);
  }
  const short = t => enOf(t).replace(/\s*[,;].*$/, '').replace(/^(the|a|an) /i, '');

  // one line of items -> segments {k: 'w' word of the index | 'g' grammatical character | 'c' lone character | 'x' unknown}
  function analyze(words) {
    const seq = [], bnd = new Set();
    words.forEach(w => { if (seq.length) bnd.add(seq.length); seq.push(...w); });
    const n = seq.length, best = new Array(n + 1).fill(Infinity), back = new Array(n + 1);
    best[0] = 0;
    const cn = i => seq[i] && seq[i].e ? canon(seq[i].e.cp) : null;
    for (let i = 0; i < n; i++) {
      if (best[i] === Infinity) continue;
      const opts = {}, add = (j, k, pen, x) => {
        const key = j + k, o = opts[key];
        if (!o || pen < o.pen - 1e-9) opts[key] = { j, k, pen, xs: x ? [x] : [] };
        else if (Math.abs(pen - o.pen) < 1e-9 && x) o.xs.push(x);
      };
      const c = cn(i);
      if (!c) add(i + 1, 'x', 2);
      else {
        if (W) {
          (FIRST[c] || []).forEach(w => {
            const L = w.sl.length;
            if (i + L > n) return;
            for (let k = 1; k < L; k++) if (!cn(i + k) || !w.cs[k].has(cn(i + k))) return;
            let pen = 1 + 0.3 * w.open + (w.open === L ? 0.4 : 0);
            for (let b = i + 1; b < i + L; b++) if (bnd.has(b) && !w.wb.includes(b - i)) pen += 0.4;
            add(i + L, 'w', pen, w);
          });
          (GFIRST[c] || []).forEach(g => {
            const L = g.cs.length;
            if (i + L > n) return;
            for (let k = 1; k < L; k++) if (cn(i + k) !== g.cs[k]) return;
            let pen = L === 1 ? 0.95 : 1;
            for (let b = i + 1; b < i + L; b++) if (bnd.has(b)) pen += 0.4;
            add(i + L, 'g', pen, g);
          });
        }
        add(i + 1, 'c', seq[i].e.t === 'W' ? 1.3 : 1.6);
      }
      Object.values(opts).forEach(o => {
        const t = best[i] + o.pen;
        if (t < best[o.j] - 1e-9) { best[o.j] = t; back[o.j] = { i, ...o }; }
      });
    }
    const segs = [];
    for (let j = n; j > 0; j = back[j].i) segs.unshift(back[j]);
    return segs.map(s => {
      const it = seq.slice(s.i, s.j), seg = { k: s.k, items: it, xs: s.xs, joined: s.i > 0 && !bnd.has(s.i) };
      if (s.k === 'w') {
        seg.xs.sort((a, b) => a.open - b.open || a.n - b.n);
        seg.r = [...new Set(seg.xs.map(w => w.r))].join(' / ');
        seg.en = [...new Set(seg.xs.map(w => w.en))].slice(0, 3).join(' / ');
        seg.cn = [...new Set(seg.xs.map(w => w.cn))].slice(0, 3).join(' / ');
        seg.gl = short(seg.xs[0].en).replace(/\s+/g, '.');
        seg.guess = seg.xs.every(w => w.open);
      } else if (s.k === 'g') {
        const gs = seg.xs;
        seg.r = gs[0].r; seg.en = [...new Set(gs.map(g => enOf(g.g)))].join(' / ');
        seg.tag = [...new Set(gs.map(abbr))].join(' / '); seg.gl = seg.tag; seg.word = gs.every(g => g.word);
      } else if (s.k === 'c') {
        const e = it[0].e;
        seg.r = (e.r || e.l).split(' / ')[0]; seg.en = e.en || ''; seg.cn = e.cn || '';
        seg.gl = e.en ? short(e.en).replace(/\s+/g, '.') : '?';
      } else { seg.r = '?' + it[0].raw; seg.gl = '?'; }
      return seg;
    });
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
    const V = lines(L);
    SEGS = W ? L.map(analyze) : [];
    $('#anal').innerHTML = !W ? '' : !L.length ? '' : '<div class="ahd">Words <span class="muted">cut by the word index and the grammatical characters of Jin 1984</span></div>' +
      SEGS.map((segs, li) => '<div class="al">' + segs.map((g, si) => {
        const ch = g.items.map(i => i.e ? i.e.c : '?').join('');
        return `<button type="button" class="sg k-${g.k}${g.guess ? ' guess' : ''}${g.joined ? ' joined' : ''}" data-seg="${li}:${si}"` +
          (g.guess ? ' title="Spelling worked out from the pages of Jin 1984: one or more of its characters is a guess"' : '') + '>' +
          `<span class="st">${ch}</span><span class="sr">${esc(g.r)}</span>` +
          (g.k === 'g' && !g.word ? `<span class="sk">${esc(g.tag)}</span>` : '') +
          `<span class="se">${esc(g.k === 'x' ? 'not a character' : g.k === 'c' && !g.en ? TNAME[g.items[0].e.t] : g.en)}</span>` +
          (g.cn ? `<span class="sc">${esc(g.cn)}</span>` : '') + '</button>';
      }).join('') + '</div>').join('');
    V.W = SEGS.map(segs => segs.map((g, i) => (i && g.joined && (g.k === 'g' && !g.word) ? '-' : i ? ' ' : '') + g.r.split(' / ')[0]).join('')).join('\n');
    V.G = SEGS.map(segs => segs.map((g, i) => (i && g.joined && (g.k === 'g' && !g.word) ? '-' : i ? ' ' : '') + g.gl).join('')).join('\n');
    fillLines($('#vParse'), V); count(L, $('#pcount')); mark();
  }
  function mark() {
    $$('#parsed [data-cp], #wout [data-cp]').forEach(b => b.classList.toggle('sel', !!sel && b.dataset.cp === sel.cp));
    $$('#anal [data-seg]').forEach(b => b.classList.toggle('sel', b.dataset.seg === selSeg));
  }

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
      (homo.length ? `<h3>Other characters read ${esc(base(e.l).toLowerCase())}</h3><div class="alts">` + homo.map(chip).join('') + '</div>' : '') +
      gramBlock(e) + wordsBlock(e);
  }
  // Sheet 3 rows that use the character
  function gramBlock(e) {
    const gs = (GBYCP[canon(e.cp)] || []);
    if (!gs.length) return '';
    return '<h3>Grammar <span class="muted">Jin 1984, table of grammatical characters</span></h3><table class="gtab">' + gs.map(g =>
      `<tr><td class="kt">${g.s.map(c => BYCP[c] ? BYCP[c].c : '').join('')}</td><td><b>${esc(g.r)}</b>${g.f ? ' <span class="muted">' + esc(g.f) + '</span>' : ''}</td>` +
      `<td>${esc(g.cat)}</td><td>${esc(g.g)}${g.open ? ' <span class="muted">(identification open)</span>' : ''}</td></tr>`).join('') + '</table>';
  }
  // Sheet 4 words whose spelling has the character
  function wordsBlock(e) {
    const c = canon(e.cp), ws = (WBYCP[c] || []).slice().sort((a, b) => {
      const sa = a.sl.some(sl => sl.length === 1 && canon(sl[0]) === c) ? 0 : 1, sb = b.sl.some(sl => sl.length === 1 && canon(sl[0]) === c) ? 0 : 1;
      return sa - sb || a.sl.length - b.sl.length || a.n - b.n;
    });
    if (!ws.length) return '';
    const sure = w => w.sl.some(sl => sl.length === 1 && canon(sl[0]) === c);
    return `<h3>In the word index <span class="muted">${ws.length} word${ws.length === 1 ? '' : 's'} of Jin 1984</span></h3><div class="wlist">` +
      ws.slice(0, 60).map(w => `<button type="button" class="wl${sure(w) ? '' : ' guess'}" data-w="${w.n}"${sure(w) ? '' : ' title="This character is one of several that may stand here"'}>` +
        `<span class="kt">${spellOf(w)}</span><b>${esc(w.r)}</b><span>${esc(w.en)}</span><span class="cjk muted">${esc(w.cn)}</span></button>`).join('') +
      (ws.length > 60 ? `<span class="muted">and ${ws.length - 60} more</span>` : '') + '</div>';
  }
  const spellOf = w => w.sl.map((sl, k) => (w.wb.includes(k) ? ' ' : '') + (BYCP[sl[0]] ? BYCP[sl[0]].c : '')).join('');

  // details of an index word or a grammatical character
  function wordDetail(xs, kind, items) {
    sel = null; mark();
    const box = $('#pdet'), row = (k, v) => v ? `<tr><th>${k}</th><td>${v}</td></tr>` : '';
    const chips = (items || []).filter(i => i.e).map(i => chip(i.e)).join('');
    const body = kind === 'g' ? xs.map(g =>
      `<div class="wd"><div class="rom">${esc(g.r)} <i>${esc(g.f || '')}</i></div>` + '<table class="dtab">' +
      row('Category', esc(g.cat)) + row('Function', esc(g.g)) + row('Label', esc(abbr(g))) + row('Note', esc(g.n)) +
      row('Spelling', g.s.map(c => BYCP[c] ? chip(BYCP[c]) : '').join(' ')) +
      row('Source', 'Jin 1984, table of grammatical characters (pp. 392–400), § ' + esc(g.cls) + (g.open ? '; the identification is still open' : '')) + '</table></div>').join('')
      : xs.map(w => `<div class="wd"><div class="rom">${esc(w.r)}</div><div>${esc(w.en)} · <span class="cjk">${esc(w.cn)}</span></div><table class="dtab">` +
      row('Spelling', w.sl.map((sl, k) => (w.wb.includes(k) ? '<span class="wsp"></span>' : '') + (sl.length === 1 ? chip(BYCP[sl[0]]) :
        `<span class="alts or" title="One of these: the pages of Jin 1984 do not tell them apart">${sl.slice(0, 6).map(c => chip(BYCP[c])).join('')}${sl.length > 6 ? '…' : ''}</span>`)).join(' ')) +
      row('Jin 1984', 'cited on p. ' + esc(w.p) + (w.star ? ' *' : '')) + '</table></div>').join('');
    box.innerHTML = `<div class="dtop"><span class="cat ${kind === 'g' ? 't-S' : 't-W'}">${kind === 'g' ? 'grammatical character' : 'word of the index'}</span>` +
      `<button type="button" class="btn sm dclose" aria-label="Close">×</button></div>` +
      (chips ? `<div class="alts">${chips}</div>` : '') + body +
      (kind === 'w' ? '<p class="side-note">The index of Jin 1984 gives each word in romanization only, with the pages where it is cited. The spelling here is worked out from those pages: where they leave a choice, every character that fits is listed, and the text being parsed decides.</p>' : '');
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
      if (b) { selSeg = null; detail(BYCP[b.dataset.cp]); if (b.closest('#pdet')) $('#pdet').scrollIntoView({ block: 'nearest' }); return; }
      if (ev.target.closest('.dclose')) { selSeg = null; return detail(null); }
      const sg = ev.target.closest('#anal [data-seg]');
      if (sg) {
        const [li, si] = sg.dataset.seg.split(':').map(Number), g = SEGS[li][si];
        selSeg = sg.dataset.seg;
        if (g.k === 'w' || g.k === 'g') wordDetail(g.xs, g.k, g.items);
        else if (g.items[0].e) detail(g.items[0].e);
        mark(); return;
      }
      const wl = ev.target.closest('#pdet [data-w]');
      if (wl) { const w = W.words[+wl.dataset.w]; selSeg = null; wordDetail([w], 'w', w.sl.map(sl => ({ e: BYCP[sl[0]] }))); return; }
      if (ev.target.closest('#dType') && sel) { const e = sel; setView('write'); insert(e); return; }
      const c = ev.target.closest('[data-copy]');
      if (c) {
        const V = c.closest('#vWrite, #vParse')._V || {}, k = c.dataset.copy;
        const t = k === 'all' ? [V.S, V.L, V.R, V.W, V.G, V.N].filter(x => x != null).join('\n') : V[k];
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

  Promise.all([fetch('data/jurchen.json?v=1').then(r => r.json()),
    fetch('data/jurchen-words.json?v=1').then(r => r.json()).catch(() => null)]).then(([d, w]) => {
    D = d; index(); W = w; if (W) indexWords();
    fromHash(); wire(); applyDisplay(); palette(); setView(ST.view);
    $('#loading').remove();
  }).catch(() => { $('#loading').textContent = 'The character list could not be loaded.'; });
})();

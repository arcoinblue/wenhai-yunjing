// xoj mjun · kana notation keyboard: roma -> kana by longest match over the inventory, kana -> roma, and on-screen keys.
// Data: sheet.json (tools/build_kana_sheet.py). Address: keyboard.html#t=<text>
(() => {
  const $ = s => document.querySelector(s);
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nfc = s => s.normalize('NFC');
  let D, S, ROMA = new Map(), KANA = new Map(), CAND = new Map(), RMAX = 1, KMAX = 1, onset = '11';
  const VOWELS = 'aiueoïëäâɯɛæøãĩũẽõ';
  const LONG = '99992', SOKUON = '99991', NN = '99090';
  // what an ordinary keyboard types for the marked letters (longest first)
  const ALIAS = [['ae^', 'æ'], ['i"~', 'ï̃'], ['e"~', 'ë̃'], ['a"~', 'ä̃'], ['i"', 'ï'], ['e"', 'ë'], ['a"', 'ä'], ['u"', 'ɯ'], ['o"', 'ø'],
    ['a^', 'â'], ['e^', 'ɛ'], ['a~', 'ã'], ['i~', 'ĩ'], ['u~', 'ũ'], ['e~', 'ẽ'], ['o~', 'õ'], ['v.', 'ṿ'], ['G', 'ŋ'], ['ʔ', "'"], ['ˀ', "'"], ['’', "'"], ['‘', "'"]].map(([a, b]) => [a, nfc(b)]);
  // a vowel with its combining marks (ä̃ has no single code point)
  const vAt = (s, i) => { if (!VOWELS.includes(s[i])) return ''; let j = i + 1; while (j < s.length && /[\u0300-\u036f]/.test(s[j])) j++; return s.slice(i, j); };
  const lastVowel = r => { r = nfc(r); for (let i = r.length - 1; i >= 0; i--) { const v = vAt(r, i); if (v) return v; } return ''; };
  const isVowel = c => !!c && VOWELS.includes(c);

  // ---------- roma -> morae ----------
  // -> tokens {t:'m', s:slot, alts:[slots], pick, src:[from, to]} | {t:'x', text} (passed through) | {t:'e', text} (not in the notation)
  function fromRoma(raw) {
    // aliases first, keeping a map from the new string back to positions in the text
    let s = '', pos = [];
    for (let i = 0; i < raw.length;) {
      const al = ALIAS.find(([a]) => raw.startsWith(a, i));
      const piece = al ? al[1] : raw[i], n = al ? al[0].length : 1;
      for (const ch of piece) { s += ch; pos.push(i); }
      i += n;
    }
    pos.push(raw.length);
    const out = []; let i = 0, prev = null;
    const push = (slot, a, b, alts) => { const t = { t: 'm', s: slot, alts: alts || [slot], pick: 0, src: [pos[a], pos[b]] }; out.push(t); prev = t; return t; };
    while (i < s.length) {
      const c = s[i], lc = c.toLowerCase();
      if (c === '`' && prev && prev.t === 'm') { prev.pick = (prev.pick + 1) % prev.alts.length; prev.s = prev.alts[prev.pick]; prev.src[1] = pos[i + 1]; i++; continue; }
      if (c === '.') { i++; prev = null; continue; }
      if (/\s/.test(c) || /[,;!?()\[\]=\/]/.test(c)) { out.push({ t: 'x', text: c }); prev = null; i++; continue; }
      if ((c === '-' || c === ':' || c === 'ː') && prev) { push(S.get(LONG), i, i + 1); i++; continue; }
      if (c === 'Q') { push(S.get(SOKUON), i, i + 1); i++; continue; }
      if (c === 'N' || (lc === 'm' && s[i + 1] === 'm')) { push(S.get(NN), i, i + 1); i++; continue; }   // mma = ンマ
      // a repeated vowel is the long vowel; a third one starts a new mora (beee = ベーエ)
      const v = vAt(s.toLowerCase(), i);
      if (prev && prev.t === 'm' && v && v === prev.v) { push(S.get(LONG), i, i + v.length); i += v.length; continue; }
      // a doubled consonant (not n) is ッ; so is t before ch / ts and s before sh
      const rest = s.slice(i).toLowerCase();
      if (/^([kgsztdpbhfcjmrwyv])\1/.test(rest) && lc !== 'm' || /^tch|^tts|^ssh/.test(rest)) { push(S.get(SOKUON), i, i + 1); i++; continue; }
      let hit = null;
      for (let n = Math.min(RMAX, s.length - i); n > 0 && !hit; n--) { const k = s.slice(i, i + n).toLowerCase(); if (ROMA.has(k)) hit = [k, n]; }
      if (hit) { const alts = ROMA.get(hit[0]); const t = push(alts[0], i, i + hit[1], alts); t.v = lastVowel(hit[0]); i += hit[1]; continue; }
      out.push({ t: 'e', text: c }); prev = null; i++;
    }
    return out;
  }
  // ---------- kana -> morae ----------
  const hira2kata = s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
  function fromKana(raw) {
    const s = hira2kata(raw).replace(/[ʔ’]/g, 'ˀ'); const out = []; let i = 0;
    while (i < s.length) {
      let hit = null;
      for (let n = Math.min(KMAX, s.length - i); n > 0 && !hit; n--) { const k = s.slice(i, i + n); if (KANA.has(k)) hit = [k, n]; }
      if (hit) { const alts = KANA.get(hit[0]); out.push({ t: 'm', s: alts[0], alts: [alts[0]], pick: 0, src: [i, i + hit[1]] }); i += hit[1]; continue; }
      out.push({ t: /[\s、。,.]/.test(s[i]) ? 'x' : 'e', text: s[i] }); i++;
    }
    return out;
  }
  // roma and IPA of a run of morae: ー repeats the vowel, ッ doubles the next consonant
  function lines(toks) {
    let roma = '', ipa = '', kana = '';
    toks.forEach((t, i) => {
      if (t.t !== 'm') { roma += t.text; ipa += t.text; kana += t.text; return; }
      kana += t.s.kana;
      const next = toks[i + 1] && toks[i + 1].t === 'm' ? toks[i + 1].s : null;
      if (t.s.id === LONG) { roma += lastVowel(roma) || '-'; ipa += 'ː'; }
      else if (t.s.id === SOKUON) { roma += next ? next.roma.replace(/^'/, '')[0] || 'Q' : 'Q'; ipa += next ? [...next.ipa.replace(/^[ʔˀ]/, '')][0] || '' : 'ʔ'; }
      else if (t.s.id === NN && next && /^m/.test(next.roma)) { roma += 'm'; ipa += 'm̩'; }      // the dictionary writes ン before m as m
      else { roma += t.s.roma; ipa += t.s.ipa; }
    });
    return { kana, roma, ipa };
  }

  // ---------- page ----------
  const input = () => $('#kIn');
  const isKana = s => /[ぁ-ヿㇰ-ㇿｦ-ﾟ]/.test(s);
  let toks = [], mode = 'roma';
  function render() {
    const raw = input().value;
    mode = isKana(raw) ? 'kana' : 'roma';
    toks = raw ? (mode === 'kana' ? fromKana(raw) : fromRoma(raw)) : [];
    $('#kOut').innerHTML = toks.length ? toks.map((t, i) => t.t === 'm'
      ? `<button class="tk${t.alts.length > 1 ? ' alt' : ''}" data-i="${i}" title="${esc(`${t.s.id}  ${t.s.kana}  ${t.s.roma}  /${t.s.ipa}/` + (t.alts.length > 1 ? `\nAlso: ${t.alts.filter(a => a !== t.s).map(a => a.kana).join('  ')} — click for the next` : ''))}"><span class="kana">${esc(t.s.kana)}</span><span class="roma">${esc(t.s.id === LONG ? 'ー' : t.s.roma)}</span></button>`
      : t.t === 'x' ? `<span class="sp">${esc(t.text)}</span>` : `<span class="bad" title="Not in the notation">${esc(t.text)}</span>`).join('')
      : '<p class="ph">The kana appears here as you type.</p>';
    const L = lines(toks), bad = toks.filter(t => t.t === 'e').length;
    const row = (name, text, cls) => `<div class="ln"><span class="lb">${name}</span><span class="tx ${cls}">${esc(text)}</span><button class="cp" data-c="${esc(text)}">copy</button></div>`;
    $('#kLines').innerHTML = toks.length ? row('Kana', L.kana, 'k') + row('Roma', L.roma, '') + row('IPA', L.ipa, 'ipa')
      + (bad ? `<p class="warn">${bad} character${bad === 1 ? ' is' : 's are'} not in the notation (marked in the result).</p>` : '') : '';
    history.replaceState(null, '', raw ? '#t=' + encodeURIComponent(raw) : location.pathname);
  }
  function insert(text) {
    const el = input(), a = el.selectionStart ?? el.value.length, b = el.selectionEnd ?? a;
    el.value = el.value.slice(0, a) + text + el.value.slice(b);
    el.selectionStart = el.selectionEnd = a + text.length; el.focus(); render();
  }
  // what to type for a mora: its roma, a full stop where it would otherwise run into the mora before, backticks for a later spelling
  function typed(s) {
    if (mode === 'kana') return s.kana;
    if (s.id === LONG) return '-'; if (s.id === SOKUON) return 'Q'; if (s.id === NN || s.id === '99990') return 'N';
    s = CAND.get(s.id) || s;
    const alts = ROMA.get(s.roma) || [s];
    const k = Math.max(0, alts.findIndex(a => a.kana === s.kana));
    const before = input().value.slice(0, input().selectionStart ?? input().value.length);
    const sep = /[a-zïëäâɯɛæøãĩũẽõ"^~\u0300-\u036f]$/i.test(before) && isVowel(nfc(s.roma)[0]) ? '.' : '';
    return sep + s.roma + '`'.repeat(k);
  }
  function morae() {
    const o = D.onset.find(x => x.k === onset);
    const xs = [...S.values()].filter(s => s.id.slice(0, 2) === onset && s.id !== '99990');
    const byG = new Map(); xs.forEach(s => { if (!byG.has(s.glide)) byG.set(s.glide, []); byG.get(s.glide).push(s); });
    $('#kMorae').innerHTML = [...byG].map(([g, ss]) => `<div class="kb-g"><span class="gl">${esc(onset === '99' ? '' : (D.glide.find(x => x.k === g) || {}).l || '')}</span>${ss.map(s =>
      `<button class="key mo${s.n ? '' : ' none'}" data-id="${s.id}" title="${esc(`${s.id}  /${s.ipa}/ · ${s.n.toLocaleString()} words`)}"><span class="kana">${esc(s.kana)}</span><span class="roma">${esc(s.roma)}</span></button>`).join('')}</div>`).join('');
    document.querySelectorAll('#kOnsets a').forEach(a => a.setAttribute('aria-current', a.dataset.k === onset ? 'page' : 'false'));
  }

  fetch('sheet.json?v=2').then(r => r.json()).then(d => {
    D = d; S = new Map();
    d.slots.forEach(([id, kana, roma, ipa, n, g, vv, alt]) => S.set(id, { id, kana, roma: nfc(roma), ipa, n, glide: g, alt: alt || [] }));
    // what is typed for a mora, and what it is written as. Beside the inventory's own spelling:
    //   ʔ onsets (02) are written with ˀ and typed with ' (ˀア 'a), as in the dictionary's words;
    //   ŋ (23) has the roma ng, which is also ン + g: it is typed ŋ (G), and ng stays ン + g;
    //   the other spellings found in the words (ツ beside ツィ゚ for tsï).
    const all = [];
    [...S.values()].forEach(s => {
      if (s.id === LONG || s.id === SOKUON || s.roma === '(V)') return;
      let c = { ...s, key: s.roma.toLowerCase() };
      if (s.id.startsWith('02')) c = { ...c, kana: 'ˀ' + s.kana, roma: "'" + s.roma, key: "'" + s.roma.toLowerCase() };
      if (s.id.startsWith('23') && c.key.startsWith('ng')) c.key = 'ŋ' + c.key.slice(2);
      c.rank = s.id.startsWith('02') ? 1e9 : s.n;         // 'a is ˀア before 'ア whatever the vowel; a spelling from the words comes last
      all.push(c); CAND.set(s.id, c);
      (d.var[s.id] || []).forEach(([kana, roma]) => all.push({ ...s, kana, roma: nfc(roma), key: nfc(roma).toLowerCase(), rank: -1 }));
    });
    all.sort((a, b) => b.rank - a.rank || a.id.localeCompare(b.id)).forEach(c => {
      if (!ROMA.has(c.key)) ROMA.set(c.key, []);
      if (!ROMA.get(c.key).some(x => x.kana === c.kana)) ROMA.get(c.key).push(c);
      RMAX = Math.max(RMAX, c.key.length);
      [c.kana, ...(c.alt || [])].forEach(kn => { if (!KANA.has(kn)) KANA.set(kn, []); if (!KANA.get(kn).some(x => x.roma === c.roma)) KANA.get(kn).push(c); KMAX = Math.max(KMAX, kn.length); });
    });
    KANA.set('ー', [S.get(LONG)]); KANA.set('ッ', [S.get(SOKUON)]);
    // keys
    const SPECIAL = [['ー', '-', 'long vowel'], ['ッ', 'Q', 'geminate'], ['ン', 'N', 'moraic n'], ["ˀ", "'", 'glottalized onset'], ['゚', null, 'the mark of the central and regional vowels (a later spelling: backtick)']];
    const LETTERS = ['ï', 'ë', 'ä', 'â', 'ɯ', 'ɛ', 'æ', 'ø', 'ã', 'ĩ', 'ũ', 'ẽ', 'õ', 'ṿ', 'ŋ'];
    $('#kSpecial').innerHTML = SPECIAL.filter(k => k[1]).map(([k, r, t]) => `<button class="key sp" data-r="${esc(r)}" data-k="${esc(k)}" title="${esc(t)}"><span class="kana">${esc(k)}</span><span class="roma">${esc(r)}</span></button>`).join('')
      + '<span class="gap"></span>' + LETTERS.map(l => `<button class="key lt" data-r="${l}" data-k="" title="${esc((ALIAS.find(a => a[1] === nfc(l)) || [''])[0] ? 'or type ' + ALIAS.find(a => a[1] === nfc(l))[0] : '')}">${l}</button>`).join('')
      + '<span class="gap"></span><button class="key fn" data-fn="alt" title="Next spelling of the last mora (backtick)">`</button><button class="key fn" data-fn="space">space</button><button class="key fn" data-fn="back">⌫</button><button class="key fn" data-fn="clear">clear</button>';
    $('#kOnsets').innerHTML = d.onset.map((o, i) => (i && o.s !== d.onset[i - 1].s ? '<span class="sep"></span>' : '') + `<a href="#" data-k="${o.k}" title="${o.k} ${esc(o.l)}">${esc(o.l)}<small>${o.k}</small></a>`).join('');
    morae();
    $('#kSpecial').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const el = input();
      if (b.dataset.fn === 'space') insert(' ');
      else if (b.dataset.fn === 'alt') insert('`');
      else if (b.dataset.fn === 'clear') { el.value = ''; el.focus(); render(); }
      else if (b.dataset.fn === 'back') { const a = el.selectionStart, z = el.selectionEnd; if (a !== z) { el.value = el.value.slice(0, a) + el.value.slice(z); el.selectionStart = el.selectionEnd = a; } else if (a > 0) { const cut = [...el.value.slice(0, a)]; cut.pop(); const head = cut.join(''); el.value = head + el.value.slice(a); el.selectionStart = el.selectionEnd = head.length; } el.focus(); render(); }
      else insert(mode === 'kana' && b.dataset.k ? b.dataset.k : b.dataset.r);
    });
    $('#kOnsets').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); onset = a.dataset.k; morae(); });
    $('#kMorae').addEventListener('click', e => { const b = e.target.closest('button'); if (b) insert(typed(S.get(b.dataset.id))); });
    // a mora in the result with several spellings: click for the next one (a backtick goes into the text)
    $('#kOut').addEventListener('click', e => {
      const b = e.target.closest('.tk.alt'); if (!b || mode !== 'roma') return;
      const t = toks[+b.dataset.i], el = input(), raw = el.value;
      const seg = raw.slice(t.src[0], t.src[1]).replace(/`+$/, ''), n = (t.pick + 1) % t.alts.length;
      el.value = raw.slice(0, t.src[0]) + seg + '`'.repeat(n) + raw.slice(t.src[1]); render();
    });
    $('#kLines').addEventListener('click', e => { const b = e.target.closest('.cp'); if (!b) return; navigator.clipboard?.writeText(b.dataset.c).then(() => { b.textContent = 'copied'; setTimeout(() => b.textContent = 'copy', 1200); }); });
    input().addEventListener('input', render);
    const h = location.hash.match(/^#t=(.*)$/); if (h) { try { input().value = decodeURIComponent(h[1]); } catch (e) { /* malformed % escape */ } }
    window.KanaKB = { fromRoma, fromKana, lines };      // for tests
    render(); input().focus();
  }).catch(e => { $('#kOut').innerHTML = `<p class="ph">The data couldn't be loaded (${esc(e.message)}).</p>`; });
})();

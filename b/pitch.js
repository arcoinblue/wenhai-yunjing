// xoj mjun · pitch circles: reads a source's own accent notation and draws it as circles,
// one per mora (● high, ○ low, half black / half white for a rise or fall within the mora),
// with the following particle, where the source marks it, as a small circle after a thin gap.
// Used by accent.js. Notations that are only pattern labels (A/B, ⓪/①, m1/L0 …) stay as text.
window.Pitch = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const RISE = '[˹⌈｢┌↑⸢', FALL = ']˺⌉｣┐↓⸣⌝˥', UNIT = '○o●◎';
  const VARS = /\s*(?:～|〜|~|、| \/ )\s*/;

  // readings set for one source (by source id prefix), where its notation needs more than the note says
  const SRC = [
    ['AM.ER.CHN', { f0: 'LR' }], ['AM.ER.WAD', { f0: 'LR' }], ['AM.TK.KAM', { f0: 'LR' }],   // ⌝○○: L…LR / L…L-H
    ['OK.KD', { f0: 'LH' }],          // ↓○○: L…LH / L…L-H (provisional)
    ['YE.HM', { f0: 'L' }],           // ↓○○: L…L
    ['AM.ER.MNG', { dbl: true }],     // [[: a rise within the syllable
    ['YO.YN.SON-1+', { fam: 'son' }], ['OK.CS.SHU', { fam: 'shu' }], ['MY.MN', { fam: 'mn' }], ['MY.IK.NSH', { fam: 'nsh' }],
  ];
  const opts = id => (SRC.find(([k]) => id && String(id).startsWith(k)) || [, {}])[1];

  // which reader a source needs, from its notation note
  function family(note, pat, id) {
    note = note || '';
    if (opts(id).fam) return opts(id).fam;
    if (/pattern name \+ ●○/.test(note)) return 'hl';
    if (/o light \/ ○ heavy/.test(note)) return 'mng';
    if (/kana form with ˥/.test(note)) return 'se';
    if (/position of ⸣/.test(note)) return 'tr';
    if (/1F1, 1H/.test(note)) return 'srh';
    if (/own pattern labels \(not necessarily/.test(note) && /^[HFR]$/.test(pat)) return 'ht';
    if (/own pattern labels|pattern numbers/.test(note)) return 'label';
    if (/accent list/.test(note)) return /《/.test(pat) ? 'hl' : /[○o]/.test(pat) ? 'mk' : 'label';
    return 'mk';
  }

  // rise / fall marks between units. An unmarked start is low, except that the units before
  // a first fall mark are high (a fall needs something high to fall from).
  function marks(s, o = {}) {
    s = s.replace(/[･%:]/g, '');
    // a fall before the first unit: by default it falls within that unit; some sources say otherwise
    if (o.f0 && FALL.includes(s[0])) {
      const rest = s.slice(1), n = [...rest].filter(c => UNIT.includes(c)).length;
      if (o.f0 === 'L' || /[^○o●◎]/.test(rest)) return marks(rest);
      const low = Array(n - 1).fill('L');
      return [{ u: [...low, o.f0[1]] }, { u: [...low, 'L'], p: 'H' }];
    }
    const u = []; let st = null, tail = '', f0 = false, rr = false, prev = '';
    for (const ch of s) {
      if (UNIT.includes(ch)) { u.push(rr ? 'R' : f0 && !u.length ? 'F' : st); rr = false; tail = ''; }
      else if (o.dbl && ch === '[' && prev === '[') { rr = true; st = 'H'; tail = 'H'; }
      else if (RISE.includes(ch)) { st = 'H'; tail = 'H'; }
      else if (FALL.includes(ch) && !u.length) { f0 = true; st = 'L'; }   // a fall before the first unit: it falls within that unit
      else if (FALL.includes(ch)) { for (let i = 0; i < u.length; i++) if (u[i] === null) u[i] = 'H'; st = 'L'; tail = 'L'; }
      else if (ch === '¯') tail = st || 'H';
      else if (ch === '=' || ch === '_') tail = ch;
      prev = ch;
    }
    return { u: u.map(x => x || 'L'), p: tail || null };
  }

  // one variant → { u: ['H','L','R','F'…], p: 'H'|'L'|'='|'_'|null } or null (not readable)
  const lo = n => Array(n).fill('L'), hi = n => Array(n).fill('H');
  function read1(pat, fam, o = {}, m = 2) {
    pat = pat.trim().replace(/\*$/, '');
    if (!pat || pat === '-' || pat === 'None') return null;
    switch (fam) {
      case 'mk': return /[○o●]/.test(pat) ? marks(pat, o) : null;
      case 'mng': { if (!/[○o]/.test(pat)) return null; const r = marks(pat, o); r.heavy = [...pat].filter(c => UNIT.includes(c)).map(c => c === '○'); return r; }
      case 'son': {  // 与那国 祖納: = L…LH, _ L…L, ] L…LH / L…LF (F when the word ends in a heavy syllable)
        const mm = pat.match(/^([○o]+)([=_\]])$/); if (!mm) return /[○o]/.test(pat) ? marks(pat) : null;
        const k = mm[1].length;
        return mm[2] === '_' ? { u: lo(k) } : mm[2] === '=' ? { u: [...lo(k - 1), 'H'] } : [{ u: [...lo(k - 1), 'H'] }, { u: [...lo(k - 1), 'F'] }];
      }
      case 'shu': return pat === '①' ? { u: ['H', ...lo(m - 1)] } : pat === '⓪' ? { u: lo(m) } : null;   // 沖縄語辞典 ① HL…, ⓪ LL…
      case 'mn': {   // 水納 as 多良間: L0 no fall; mN fall after mora N; pN fall within the particle
        if (pat === 'L0') return { u: lo(m) };
        const mm = pat.match(/^([mp])(\d)$/); if (!mm) return null;
        if (mm[1] === 'p') return { u: hi(m), p: 'H' };
        const k = +mm[2]; return k <= m ? { u: [...hi(k), ...lo(m - k)], p: 'L' } : null;
      }
      case 'nsh': {  // 池間 西原 =kara=mai: A ○[○]=kara=mai, B ○[○]=kara=[ma]i, C ○[○=kara]=mai
        const w = ['L', ...hi(m - 1)];
        return { A: { u: w, pp: [lo(2), lo(2)] }, B: { u: w, pp: [lo(2), ['H', 'L']] }, C: { u: w, pp: [hi(2), lo(2)] } }[pat] || null;
      }
      case 'hl': {   // ●○ written out; 《isolation、with particle ▷ low / ▶ high》: the second form
        const m = pat.match(/《[^、》]*、([^》]*)》/), s = (m ? m[1] : pat.replace(/^\S+\s+/, '')).trim();
        if (!/^[●○]+[▷▶]?$/.test(s)) return null;
        return { u: [...s.replace(/[▷▶]/, '')].map(c => c === '●' ? 'H' : 'L'), p: /▶/.test(s) ? 'H' : /▷/.test(s) ? 'L' : null };
      }
      case 'se': {   // pitch form ⌈high⌉ after ｜; a ˥ at the end of the kana form: the particle is low
        const [k, p] = pat.split('｜').map(x => x.trim());
        if (!p) return null;
        const u = []; let hi = false;
        for (const ch of p) { if (ch === '⌈') hi = true; else if (ch === '⌉') hi = false; else if (UNIT.includes(ch)) u.push(hi ? 'H' : 'L'); }
        return { u, p: /˥$/.test(k) ? 'L' : null };
      }
      case 'tr': {   // noun=まい: ⸣ inside the noun or in the particle
        const [noun, ...rest] = pat.split('='), part = rest.join('=');
        const r = marks(noun);
        if (/⸣/.test(part)) { r.u = r.u.map(() => 'H'); r.p = /^⸣/.test(part) ? 'L' : 'H'; }
        else if (/⸣/.test(noun)) r.p = 'L';
        else r.p = null;
        return r;
      }
      case 'srh': {  // rise at syllable a; H: high to the end; F b: falls after b high syllables
        const m = pat.match(/^(\d)([HF])(\d)?$/); if (!m) return null;
        return { syl: true, rise: +m[1], f: m[2] === 'F' ? +m[3] : 0 };
      }
      case 'ht': return { word: pat };
      default: return null;
    }
  }
  // fill in the readings that depend on the word's length (syllables), e.g. 1F1, H/F/R
  function fit(r, n) {
    if (!r || r.u) return r;
    if (r.syl) {
      const u = [];
      for (let i = 1; i <= n; i++) u.push(i < r.rise ? 'L' : r.f && i >= r.rise + r.f ? 'L' : 'H');
      return { u, p: r.f && r.rise + r.f > n ? 'L' : null, guess: true };
    }
    if (r.word) {
      const u = Array.from({ length: n }, () => r.word === 'R' ? 'L' : 'H');
      if (r.word !== 'H') u[n - 1] = r.word;
      return { u, p: null, guess: true };
    }
    return r;
  }
  // pat: the source's pattern; n, m: syllables and morae of the word (for labels); id: the source
  function read(pat, note, n, id, m) {
    const fam = family(note, pat, id), o = opts(id);
    if (fam === 'label') return null;
    const vs = String(pat).replace(/^⌉／/, '').replace(/《[^》]*》/g, x => x.replace(/、/g, '\u0001')).split(VARS).filter(Boolean).map(v => v.replace(/\u0001/g, '、'));
    const out = vs.flatMap(v => { const r = read1(v, fam, o, m || n || 2); return Array.isArray(r) ? r : [fit(r, n || (v.match(/[○o●]/g) || []).length || 2)]; });
    return out.length && out.every(Boolean) ? out : null;
  }

  // ---- drawing ----
  const dot = (t, heavy) => `<i class="pc pc-${t}${heavy ? ' hv' : ''}"></i>`;
  function one(r) {
    const p = r.pp ? r.pp.map((g, i) => (i ? '<span class="pj"></span>' : '') + g.map(t => `<i class="pc pp pc-${t}"></i>`).join('')).join('')
      : r.p === 'H' || r.p === 'L' ? `<i class="pc pp pc-${r.p}"></i>` : r.p ? `<i class="pc pp pc-x" title="Particle: ${esc(r.p)} in the source (Uwano's notation)">${esc(r.p)}</i>` : '';
    return `<span class="pcs${r.guess ? ' g' : ''}">${r.u.map((t, i) => dot(t, r.heavy && r.heavy[i])).join('')}${p ? `<span class="pj"></span>${p}` : ''}</span>`;
  }
  // html for a pattern: circles (with the source's notation in the tooltip) or the label as text
  function html(pat, note, opt = {}) {
    const rs = read(pat, note, opt.n, opt.id, opt.m);
    const t = esc(opt.title ? `${pat}\n${opt.title}` : pat);
    if (!rs) return `<span class="pc-lab" title="${t}">${esc(pat)}</span>`;
    return `<span class="pcw" title="${t}${rs.some(r => r.guess) ? '\n(label read as pitch: tentative)' : ''}">${rs.map(one).join('<span class="pcv">/</span>')}${opt.raw ? `<span class="pc-raw">${esc(pat)}</span>` : ''}</span>`;
  }
  return { read, html, family };
})();

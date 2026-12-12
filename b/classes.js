// xoj mjun · accent classes (類別語彙) from Martin's word list. Data: data/classes/index.json + words.json
// (built by tools/build_classes.py). Address: classes.html#len=2 | #c=2.3&l=Kt | #view=shape | #view=cmp&a=2.1&b=2.3 | #view=find&q=…
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = n => Number(n).toLocaleString('en');
  const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
  const DV = '7';   // data version: bump when b/data/classes is rebuilt
  const MARKED = ['Tk', 'Kt', 'Kg'];   // lects of the shape screen and the 2+2 statistics
  let REGL = MARKED;                    // lects with regular reflexes (index.json: regl)
  let IDX, W, CL, LECT;
  let st = { view: 'grid', len: '2', c: '', l: '', a: '', b: '', q: '', only: '' };
  let RULE = {};

  // ---------- pitch glyphs ----------
  // H/L one dot per mora, R/F a rising/falling stroke; after '-' in Tōkyō the particle (hollow dot);
  // 'HL-HL' (Kyōto 2:4) two phrases. Kagoshima A/B use the series chips of the accent groups page.
  // Notation (sidebar, kept in localStorage): c contours, l the letters themselves (HHL, LH-L), o circles as on the
  // accent groups page (● high, ○ low, half and half for a rise or fall; the particle smaller).
  const NOTES = [['c', 'Contours'], ['l', 'H / L'], ['o', '●○']];
  let NOTE = 'c';
  try { const v = localStorage.getItem('xm-notation'); if (NOTES.some(x => x[0] === v)) NOTE = v; } catch (e) { /* defaults */ }
  function circles(p) {
    const parts = p.split('-'), rest = parts.slice(1).join('');
    let x = 1, s = '';
    const dot = (ch, r) => {
      const cx = x + r, cy = 9, id = ch === 'R' || ch === 'F';
      s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${ch === 'H' ? 'currentColor' : 'var(--paper)'}" stroke="currentColor" stroke-width="1.2"/>`;
      if (id) s += `<path d="M${cx},${cy - r} A${r},${r} 0 0 ${ch === 'R' ? 1 : 0} ${cx},${cy + r} Z" fill="currentColor"/>`;   // R: right half high; F: left half high
      x += 2 * r + 2;
    };
    for (const ch of parts[0]) dot(ch, 4.5);
    if (rest) { x += 3; for (const ch of rest) dot(ch, rest.length === 1 ? 3 : 4.5); }
    return `<svg width="${x}" height="18" viewBox="0 0 ${x} 18" aria-hidden="true">${s}</svg>`;
  }
  const Y = { H: 3, L: 15 }, STEP = 12;
  function one(p) {
    if (/^[AB]$/.test(p)) return `<span class="sl s-${p}">${p}</span>`;
    if (NOTE === 'l') return `<span class="pl">${esc(p)}</span>`;
    if (NOTE === 'o') return circles(p);
    const parts = p.split('-');
    let x = 4, s = '', prev = null;
    const seg = (w, phrase) => {
      let pts = [];
      for (const ch of w) {
        if (ch === 'R') pts.push([x, Y.L], [x + 8, Y.H]);
        else if (ch === 'F') pts.push([x, Y.H], [x + 8, Y.L]);
        else pts.push([x + 4, Y[ch]]);
        x += STEP;
      }
      if (prev && !phrase) s += `<line x1="${prev[0]}" y1="${prev[1]}" x2="${pts[0][0]}" y2="${pts[0][1]}" stroke="currentColor" stroke-width="1.4"/>`;
      s += `<polyline points="${pts.map(q => q.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`;
      [...w].forEach((ch, i) => { if (ch === 'H' || ch === 'L') { const q = pts[[...w].slice(0, i).reduce((n, c) => n + (c === 'R' || c === 'F' ? 2 : 1), 0)]; s += `<circle cx="${q[0]}" cy="${q[1]}" r="2.4" fill="currentColor"/>`; } });
      prev = pts[pts.length - 1];
    };
    seg(parts[0]);
    if (parts.length > 1) {
      const rest = parts.slice(1).join('');
      if (rest.length === 1) {           // particle
        const q = [x + 4, Y[rest]];
        s += `<line x1="${prev[0]}" y1="${prev[1]}" x2="${q[0]}" y2="${q[1]}" stroke="currentColor" stroke-width="1" stroke-dasharray="2 2"/><circle cx="${q[0]}" cy="${q[1]}" r="2.4" fill="var(--paper)" stroke="currentColor" stroke-width="1.2"/>`;
        x += STEP;
      } else { x += 6; seg(rest, true); }   // second accent phrase
    }
    return `<svg width="${x}" height="18" viewBox="0 0 ${x} 18" aria-hidden="true">${s}</svg>`;
  }
  const glyph = (p, title) => p ? `<span class="pg-g" role="img" title="${esc(title || p)}" aria-label="${esc(p)}">${p.split(' / ').map(one).join('<span class="vs">/</span>')}</span>` : '';

  // ---------- helpers ----------
  const lect = k => LECT[k];
  const lname = (k, jp = true) => `${esc(lect(k).name)}${jp ? `<span class="jp">${esc(lect(k).jp)}</span>` : ''}`;
  const distTitle = cell => cell.pats.slice(0, 8).map(([p, k]) => `${p} ${k}`).join(' · ') + (cell.pats.length > 8 ? ' · …' : '');
    // state of a word's reflex in lect l, from the build: reg / cond (the regular reflex as the shape of the word
  // allows it) / var (variants, one of them regular) / irr / unk (no regular reflex set) / odd (another length
  // than the class) / '' (no data)
  const wstate = (w, l) => w[l + '_s'] || (w[l + '_n'] ? 'unk' : '');
  const STATE = { reg: 'regular', cond: 'regular by a rule', var: 'variants, one of them regular', irr: 'not the regular reflex',
    odd: 'another length than the class' };
  const singles = (c, l) => (CL.get(c)?.cells[l].reg || []).filter(p => !p.includes(' / '));
  function why(w, l) {
    const s = wstate(w, l), r = RULE[w._why[l]];
    if (s === 'odd') return ' (the reflex has another length than the class: left out of the counts)';
    if (r) return ` (${s === 'var' ? 'one variant is ' : ''}expected by a rule: ${r.title}; regular reflex of ${w.class}: ${singles(w.class, l).join(', ')})`;
    return s === 'var' ? ' (variants, one of them regular)' : s === 'irr' ? ' (not the regular reflex)' : '';
  }
  const mu = raw => /_[^_]+_/.test(raw);   // Martin's underline: irregular
  const kata = s => String(s).replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
  const fold = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[{}|()\-*\s]/g, '');

  // ---------- address ----------
  function readHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    st.c = h.get('c') || ''; st.l = h.get('l') || '';
    st.view = st.c ? 'class' : (h.get('view') || 'grid');
    st.len = h.get('len') || st.len || '2';
    st.a = h.get('a') || ''; st.b = h.get('b') || ''; st.q = h.get('q') || '';
  }
  function go(params) {
    const h = new URLSearchParams(params);
    location.hash = h.toString().replace(/%2B/g, '+');
  }

  // ---------- sidebar ----------
  function sidebar() {
    const lens = [1, 2, 3, 4].filter(L => IDX.classes.some(k => k.len === L));
    const words = L => IDX.classes.filter(k => k.len === L).reduce((n, k) => n + k.n, 0);
    $('#views').innerHTML = `<div class="vh">Classes</div>${lens.map(L => `<a href="#len=${L}" data-v="grid" data-len="${L}">${L} mora${L > 1 ? 'e' : ''}<span class="n">${num(words(L))}</span></a>`).join('')}
      <div class="vh">Analysis</div>
      <a href="#view=shape" data-v="shape">Shape and older forms<span class="n">${num(IDX.shape.reduce((n, r) => n + r.ids.length, 0))}</span></a>
      <div class="vh">Words</div>
      <a href="#view=cmp" data-v="cmp">Compounds 2+2<span class="n">${num(IDX.cmp.n)}</span></a>
      <a href="#view=find" data-v="find">Find a word<span class="n">${num(W.length)}</span></a>`;
    $('#legend').innerHTML = `
      <div class="lr"><span class="gc"><span class="meter" style="flex:0 0 34px"><i style="width:60%"></i><i class="cond" style="width:15%"></i></span></span>regular · regular by a rule</div>
      <div class="lr"><span class="chip var"></span>variants, one of them regular</div>
      <div class="lr"><span class="chip irr"></span>not the regular reflex</div>
      <div class="lr"><span class="gc unk">${glyph('LH-L')}</span>regular reflex unknown</div>
      <div class="lr"><span class="gc plain">${glyph('HHH')}</span>most common (counts only)</div>
      <div class="lr">${glyph('LH-H')} particle after the dash</div>
      <div class="lr">${glyph('A')} ${glyph('B')} Kagoshima A / B</div>
      <div class="lr note"><span class="nl">Patterns</span><span class="seg">${NOTES.map(([k, t]) => `<button type="button" data-note="${k}"${NOTE === k ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'}>${t}</button>`).join('')}</span></div>`;
    $$('#legend [data-note]').forEach(b => b.addEventListener('click', () => {
      NOTE = b.dataset.note;
      try { localStorage.setItem('xm-notation', NOTE); } catch (e) { /* not kept */ }
      const y = $('#clsMain').scrollTop;
      sidebar(); render(); $('#clsMain').scrollTop = y;
    }));
  }
  function markSidebar() {
    $$('#views a').forEach(a => a.classList.toggle('on',
      a.dataset.v === st.view ? (st.view !== 'grid' || a.dataset.len === st.len) : (st.view === 'class' && a.dataset.v === 'grid' && a.dataset.len === String(CL.get(st.c)?.len))));
  }

  // Kyōto by source: the share of regular words according to each, and where they differ
  function srcNote(cell, plain) {
    const x = cell.src; if (!x) return '';
    const [d, u, h] = x.d, S = IDX.sources;
    const t = `${S.U} and ${S.H} differ in ${d} word${d === 1 ? '' : 's'} (regular only in ${S.U} ${u}, only in ${S.H} ${h}); regular by source: ${S.U} ${pct(x.U, cell.n)}%, ${S.H} ${pct(x.H, cell.n)}%`;
    return plain ? '\n' + t : t;
  }

  // ---------- class grid ----------
  function cellHTML(k, l) {
    const cell = k.cells[l];
    if (!cell.n) return `<div class="gc none">no data</div>`;
    const top = cell.pats[0];
    if (cell.reg) {
      const cnt = Object.fromEntries(cell.pats), [r, cd, vr, ir] = cell.s;
      const reg = [...cell.reg].sort((a, b) => (cnt[b] || 0) - (cnt[a] || 0));
      const sum = `regular ${r}${cd ? ` · regular by a rule ${cd}` : ''} · variants ${vr} · not regular ${ir}${srcNote(cell, true)}${cell.bydef ? '\n' + cell.bydef : ''}`;
      const shown = reg.filter(p => !p.includes(' / ')).slice(0, 2);
      const g = (shown.length ? shown : reg.slice(0, 1)).map(p => glyph(p, `regular: ${reg.join(', ')}\n${sum}\n${distTitle(cell)}`)).join(' ');
      return `<div class="gc" title="${esc(sum)}">${g}<span class="meter"><i style="width:${100 * r / cell.n}%"></i><i class="cond" style="width:${100 * cd / cell.n}%"></i></span><span class="pct">${pct(r + cd, cell.n)}%</span><span class="of">${num(cell.n)}</span>${cell.bydef ? '<span class="bd">by def.</span>' : ''}</div>`;
    }
    const cls = cell.unk ? 'unk' : 'plain';
    return `<div class="gc ${cls}">${glyph(top[0], distTitle(cell))}${cell.unk ? '<span class="q">?</span>' : ''}<span class="pct">${pct(top[1], cell.n)}%</span><span class="of">${num(cell.n)}</span></div>`;
  }
  function gridView() {
    const L = +st.len, ks = IDX.classes.filter(k => k.len === L);
    const total = ks.reduce((n, k) => n + k.n, 0);
    const counts = L === 4;
    const lede = counts
      ? 'Counts only: no regular reflex is set for 4-mora classes. Each cell shows the most common pattern and its share; hover for the others, click for the words.'
      : 'Each cell shows the regular reflex of the class and the share of its words that have it. The lighter part of the bar is the words that have the pattern a rule expects instead of the regular reflex (see <a href="#view=shape">Shape and older forms</a>); words with variants are not counted as regular. <i>by def.</i> marks a class that is defined by the reflex shown, so that its share is partly true by construction. A dashed frame marks a class whose regular reflex is not known yet. Myōgi-shō shows its most common reading. Hover for all patterns, click for the words.';
    $('#clsMain').innerHTML = `<div class="cl-in">
      <h2 class="pg">${L}-mora classes <span class="n">${num(total)} words · ${ks.length} classes</span></h2>
      <p class="muted lede">${lede}</p>
      <div class="gscroll"><table class="grid"><thead><tr><th class="c">Class</th>${IDX.lects.map(x => `<th>${lname(x.k)}</th>`).join('')}</tr></thead>
      <tbody>${ks.map(k => `<tr><td class="c"><a href="#c=${esc(k.c)}">${esc(k.c)}</a><span class="n">${num(k.n)}</span></td>${IDX.lects.map(x => `<td class="cell" data-c="${esc(k.c)}" data-l="${x.k}">${cellHTML(k, x.k)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      ${counts ? '' : mergeHTML(L)}</div>`;
    $$('.grid td.cell').forEach(td => td.addEventListener('click', () => go({ c: td.dataset.c, l: td.dataset.l })));
  }
  function mergeHTML(L) {
    const m = IDX.merge[L]; if (!m) return '';
    const n = c => CL.get(c)?.n || 0;
    return `<div class="mg"><h3>Mergers</h3><p class="muted">Classes that share their main regular reflex. Box widths follow the number of words.</p>
      ${REGL.filter(l => m[l] && m[l].length).map(l => `<div class="row"><span class="lab">${esc(lect(l).name)}<span class="jp">${esc(lect(l).jp)}</span></span><div class="grps">${m[l].map(([p, cs]) => {
        const w = cs.reduce((s, c) => s + n(c), 0);
        return `<div class="grp${p === '?' ? ' q' : ''}" style="flex:${Math.max(w, 8)} 1 0" title="${p === '?' ? 'regular reflex unknown' : esc(p)}">${p === '?' ? '<span class="q">?</span>' : glyph(p)}
          <div class="cs">${cs.map(c => `<a href="#c=${esc(c)}&l=${l}">${esc(c)}</a>`).join('')}</div></div>`;
      }).join('')}</div></div>`).join('')}</div>`;
  }

  // ---------- class detail ----------
  function distHTML(k, l) {
    const cell = k.cells[l], rs = new Set(cell.reg || []), max = cell.pats[0]?.[1] || 1;
    const rows = cell.pats.slice(0, 7), cp = cell.cp || {};
    const rest = cell.pats.slice(7).reduce((n, x) => n + x[1], 0);
    const notes = [cell.s && cell.s[1] ? `<a href="#view=shape">${cell.s[1]} regular by a rule</a>` : '', cell.s && cell.s[2] ? `${cell.s[2]} with variants, one of them regular` : '',
      cell.odd ? `${cell.odd} of another length left out` : '', esc(srcNote(cell)), cell.bydef ? esc(cell.bydef) : ''].filter(Boolean);
    return `<div class="dist${cell.unk ? ' unk' : ''}"><h4><a href="#c=${esc(k.c)}&l=${l}"${st.l === l ? ' class="on"' : ''}>${esc(lect(l).name)}</a><span class="jp">${esc(lect(l).jp)}</span> <span class="n">${num(cell.n)}</span></h4>
      ${cell.n ? rows.map(([p, c]) => `<div class="dr${rs.has(p) ? ' reg' : ''}"${cp[p] ? ` title="${cp[p]} of ${c}: regular by a rule"` : ''}>${glyph(p)}<span class="b"><i style="width:${100 * (c - (cp[p] || 0)) / max}%"></i><i class="cond" style="width:${100 * (cp[p] || 0) / max}%"></i></span><span class="k">${c}</span><span class="p">${pct(c, cell.n)}%</span></div>`).join('')
        + (rest ? `<div class="tail">${cell.pats.length - 7} more patterns, ${rest} words</div>` : '') : '<div class="tail">no data</div>'}
      ${notes.length ? `<div class="tail">${notes.join(' · ')}</div>` : ''}</div>`;
  }
  function classView() {
    const k = CL.get(st.c);
    if (!k) { $('#clsMain').innerHTML = `<div class="cl-in"><p class="muted">No class ${esc(st.c)}.</p></div>`; return; }
    const L = k.len, same = IDX.classes.filter(x => x.len === L), i = same.indexOf(k);
    const nav = (x, t) => x ? `<a class="btn sm" href="#c=${esc(x.c)}${st.l ? '&l=' + st.l : ''}">${t} ${esc(x.c)}</a>` : '';
    const ws = W.filter(w => w.class === k.c);
    $('#clsMain').innerHTML = `<div class="cl-in">
      <div class="dh"><h2>${esc(k.c)}</h2><span class="n">${num(k.n)} words</span>
        <span style="margin-left:auto;display:flex;gap:6px">${nav(same[i - 1], '‹')}<a class="btn sm" href="#len=${L}">${L}-mora grid</a>${nav(same[i + 1], '›')}</span></div>
      <div class="dists">${IDX.lects.map(x => distHTML(k, x.k)).join('')}</div>
      <div class="wbar"><label>Sort by <select id="wSort"><option value="">kana</option>${REGL.map(l => `<option value="${l}"${st.l === l ? ' selected' : ''}>${esc(lect(l).name)}: regular first</option>`).join('')}</select></label>
        <label>Show <select id="wOnly">${[['', 'all words'], ['irr', 'not regular there'], ['cond', 'regular by a rule'], ['var', 'variants, one of them regular'], ['odd', 'another length than the class']]
          .map(([v, t]) => `<option value="${v}"${st.only === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
      <div id="wOut"></div></div>`;
    const draw = () => {
      const l = $('#wSort').value, only = $('#wOnly').value;
      st.only = only;
      let rows = ws.slice();
      const ls = l ? [l] : REGL;         // without a lect chosen, the filter looks at all of them
      if (only) rows = rows.filter(w => ls.some(x => wstate(w, x) === only));
      const ord = { reg: 0, cond: 1, var: 2, irr: 3, odd: 4, unk: 5, '': 6 };
      rows.sort((a, b) => (l ? ord[wstate(a, l)] - ord[wstate(b, l)] : 0) || a.kana.localeCompare(b.kana, 'ja'));
      $('#wOut').innerHTML = wordTable(rows, { sepBy: l });
    };
    $('#wSort').addEventListener('change', e => { st.l = e.target.value; history.replaceState(null, '', `#c=${k.c}${st.l ? '&l=' + st.l : ''}`); draw(); $$('.dist h4 a').forEach(a => a.classList.toggle('on', a.href.endsWith('&l=' + st.l))); });
    $('#wOnly').addEventListener('change', draw);
    draw();
  }

  // ---------- word tables ----------
  function rx(w, l) {
    const s = wstate(w, l), raw = w[l];
    const cls = ['wr', ['irr', 'cond', 'var', 'odd'].includes(s) ? s : '', mu(raw) ? 'mu' : ''].filter(Boolean).join(' ');
    const t = `${lect(l).name}: ${raw || '—'}${why(w, l)}${mu(raw) ? ' (underlined by Martin: irregular)' : ''}`;
    if (l === 'Kt' && w.Kt_src) {      // the two sources apart: pattern, source letter, and whether that source is regular
      const ps = w.Kt_src.split(' ').map(x => x.split(':'));
      const tt = `${t} · ${ps.map(([k, p, st]) => `${IDX.sources[k]}: ${p} (${STATE[st] || st})`).join(' · ')}`;
      return `<td class="${cls} bysrc" title="${esc(tt)}">${ps.map(([k, p, st]) => `<span class="sp ${st}">${glyph(p, tt)}<sup>${k}</sup></span>`).join('')}</td>`;
    }
    return `<td class="${cls}">${w[l + '_n'] ? glyph(w[l + '_n'], t) : raw && raw !== 'x' ? `<span class="pg-t" title="${esc(t)}">${esc(raw)}</span>` : ''}</td>`;
  }
  function wordTable(rows, o = {}) {
    const MAX = 800;
    const parts = o.parts ? '<th>First noun</th><th>Second noun</th>' : '';
    let last = null;
    const body = rows.slice(0, MAX).map(w => {
      const sep = o.sepBy && last !== null && wstate(w, o.sepBy) !== last ? ' class="sep"' : '';
      if (o.sepBy) last = wstate(w, o.sepBy);
      const p = w.parts;
      const pc = (k, c, gl, rd) => `<td class="pt" title="${esc(gl)}">${esc(k)}${rd ? '<span class="rd" title="matched with rendaku">ʳ</span>' : ''}<span class="c">${/^\d/.test(c) ? `<a href="#c=${esc(c)}">${esc(c)}</a>` : esc(c)}</span></td>`;
      return `<tr${sep}><td class="id">${esc(w.id)}</td><td class="kj">${esc(w.kanji)}</td><td class="kn">${esc(w.kana)}</td><td class="mt">${esc(w.martin)}</td>
        <td class="gl">${esc(w.gloss)}<a class="ry" href="accent.html#view=find&q=${encodeURIComponent(w.kanji && !/[?？]/.test(w.kanji) ? w.kanji : w.kana)}" title="Look for it in the Ryukyuan accent groups">語彙集成 ›</a></td>
        ${o.cls ? `<td class="cls">${w.class ? `<a href="#c=${esc(w.class)}">${esc(w.class)}</a>` : `<span class="n" title="${esc(w.class_raw)}">${esc(w.class_raw || '—')}</span>`}</td>` : ''}
        ${o.parts && p ? pc(p[0], p[1], p[2], 0) + pc(p[3], p[4], p[5], p[6]) : o.parts ? '<td></td><td></td>' : ''}
        ${IDX.lects.map(x => rx(w, x.k)).join('')}</tr>`;
    }).join('');
    return `<p class="muted wcap">${num(rows.length)} word${rows.length === 1 ? '' : 's'}${rows.length > MAX ? `; the first ${MAX} shown` : ''}. <span class="chip irr"></span> not the regular reflex of its class · <span class="chip cond"></span> regular by a rule · <span class="chip var"></span> variants, one of them regular · <span class="chip odd"></span> another length than the class · underlined: underlined by Martin · <sup>U</sup> <sup>H</sup> Kyōto according to Umegaki, Hirayama.</p>
      <div class="wscroll"><table class="wt"><thead><tr><th>#</th><th>Kanji</th><th>Kana</th><th>Martin</th><th>Gloss</th>${o.cls ? '<th>Class</th>' : ''}${parts}${IDX.lects.map(x => `<th>${esc(x.name)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
  }

  // ---------- shape of the word ----------
  // [reg, cond, var, irr, n] -> a stacked bar
  const SEG = [['reg', 'regular'], ['cond', 'shifted as expected'], ['var', 'shifted, beside another pattern'], ['irr', 'other']];
  const bar = (a, labels = SEG) => a && a[4] ? `<span class="sbar st" title="${esc(labels.map(([, t], i) => `${t} ${a[i]}`).join(' · '))}">${labels.map(([k], i) => a[i] ? `<i class="${k}" style="flex:${a[i]}"></i>` : '').join('')}</span>` : '';
  function shapeView() {
    const PLAIN = [['reg', 'regular'], ['cond', ''], ['var', 'variants, one of them regular'], ['irr', 'not regular']].filter(x => x[1] !== '');
    const plain = a => a && [a[0], a[2], a[3], 0, a[4]];
    const rules = IDX.shape.map(r => {
      if (r.plain) {
        const ids = new Set(r.ids), ws = W.filter(w => w.tab === 'f' && ids.has(w.id) && w._why[r.lect] === r.id);
        return `<section class="rule" id="r-${r.id}"><h3 class="sec">${esc(lect(r.lect).name)}: ${esc(r.title)} <span class="n">${ws.length} words</span></h3>
          <p class="lede">${esc(r.text)}</p><p class="muted src">${esc(r.src)}</p>${wordTable(ws, { cls: true })}</section>`;
      }
      const hasCtrl = r.rows.some(x => x.ctrl);
      const tot = r.rows.reduce((t, x) => t.map((v, i) => v + x.env[i]), [0, 0, 0, 0, 0]);
      const row = x => {
        const k = CL.get(x.c), reg = singles(x.c, r.lect);
        return `<tr><td class="c"><a href="#c=${esc(x.c)}&l=${r.lect}">${esc(x.c)}</a></td><td>${reg.map(p => glyph(p)).join(' ')}</td>
          <td class="n">${x.env[4]}</td><td>${bar(x.env)}</td><td class="n">${x.env[1] + x.env[2]}</td>
          <td class="n">${x.rest[4]}</td><td>${bar(plain(x.rest), PLAIN)}</td><td class="n">${pct(x.rest[0], x.rest[4])}%</td>
          ${hasCtrl ? `<td class="n">${x.ctrl ? x.ctrl[4] : ''}</td><td>${x.ctrl ? bar(plain(x.ctrl), PLAIN) : ''}</td>` : ''}</tr>`;
      };
      const ids = new Set(r.ids);
      const ws = W.filter(w => w.tab === 'f' && ids.has(w.id) && w.class && r.rows.some(x => x.c === w.class));
      ws.sort((a, b) => a.class.localeCompare(b.class, 'en', { numeric: true }) || a.kana.localeCompare(b.kana, 'ja'));
      return `<section class="rule" id="r-${r.id}"><h3 class="sec">${esc(lect(r.lect).name)}: ${esc(r.title)} <span class="n">${tot[1] + tot[2]} of ${tot[4]} words</span></h3>
        <p class="lede">${esc(r.text)}</p><p class="muted src">${esc(r.src)}</p>
        <table class="sb sh"><thead><tr><th>Class</th><th>Regular</th><th class="n">Words of this shape</th><th></th><th class="n">Shifted</th>
          <th class="n">Other words</th><th></th><th class="n">Regular</th>${hasCtrl ? '<th class="n">Open-vowel sequences</th><th></th>' : ''}</tr></thead>
          <tbody>${r.rows.map(row).join('')}</tbody></table>
        <div class="key">${SEG.map(([k, t]) => `<span><i class="st-${k}"></i>${esc(k === 'var' ? 'variants (in this shape: one of them shifted)' : t)}</span>`).join('')}</div>
        ${wordTable(ws, { cls: true })}</section>`;
    }).join('');
    const sc = IDX.screen;
    const cellS = a => `<td class="n">${a[0]}</td><td class="n${a[3] !== a[1] ? ' was' : ''}"${a[3] !== a[1] ? ` title="${a[3]} before the rules above"` : ''}>${a[1]}</td><td class="n ex">${a[2].toFixed(1)}</td>`;
    const odd = W.filter(w => w.tab === 'f' && IDX.lects.some(x => wstate(w, x.k) === 'odd'));
    odd.sort((a, b) => a.class.localeCompare(b.class, 'en', { numeric: true }) || a.kana.localeCompare(b.kana, 'ja'));
    $('#clsMain').innerHTML = `<div class="cl-in">
      <h2 class="pg">Shape and older forms</h2>
      <p class="muted lede">A class is defined by the old shape of its words (kafi, two syllables); the reflex is the accent of the word as it is now (kai, one long syllable). Where the present shape does not allow the regular reflex, the word is not an exception. Two such cases are set apart in Tōkyō. No shape effect was found in Kyōto, where the second half of a long syllable still carries the accent, or in Kagoshima, where A and B belong to the word as a whole; in Kyōto the older form of a regular reflex is set apart instead. All three count as regular by a rule in the class grids.</p>
      ${rules}
      <section class="rule"><h3 class="sec">Other shapes checked</h3>
        <p class="lede">For each shape, the words that are not regular (variants included) against the number expected if the shape made no difference: the share of the other words of the same classes. A count well above the expected one would point to a shape effect that is not accounted for; a bold count was higher before the rules above (hover for the earlier figure).</p>
        <table class="sb sh scr"><thead><tr><th rowspan="2">Shape</th>${MARKED.map(l => `<th colspan="3" class="lg">${esc(lect(l).name)}</th>`).join('')}</tr>
          <tr>${MARKED.map(() => '<th class="n">words</th><th class="n">not regular</th><th class="n">expected</th>').join('')}</tr></thead>
          <tbody>${sc.map(e => `<tr><td>${esc(e.t)}</td>${MARKED.map(l => cellS(e.l[l])).join('')}</tr>`).join('')}</tbody></table></section>
      <section class="rule"><h3 class="sec">Another length than the class <span class="n">${odd.length} words</span></h3>
        <p class="lede">The reflex has more or fewer morae than the class (kugo 3.1 with a two-mora reflex, masa-ni 2.5 cited with its particle), or Myōgi-shō gives one tone for the whole word, such as (H) and (L). These reflexes cannot be compared with the class and are left out of its counts.</p>
        ${wordTable(odd, { cls: true })}</section></div>`;
  }
  // ---------- compounds 2+2 ----------
  // summary of a distribution for one lect: Kg A / B; Kt high or low start; Tk unaccented or accented
  const SUMK = {
    Kg: { t: 'Kagoshima: A / B', parts: [['A', 'A', p => p === 'A'], ['B', 'B', p => p === 'B'], ['AB', 'A / B', p => p === 'A / B']] },
    Kt: { t: 'Kyōto: high or low start', parts: [['H', 'high start', p => p.split(' / ').every(x => x[0] === 'H')], ['L', 'low start', p => p.split(' / ').every(x => x[0] !== 'H')]] },
    Tk: { t: 'Tōkyō: unaccented or accented', parts: [['U', 'unaccented (-H)', p => p.split(' / ').every(x => x.endsWith('-H'))], ['H', 'accented (-L)', p => p.split(' / ').every(x => x.endsWith('-L'))]] },
  };
  function sumTable(side, l) {
    const d = IDX.cmp[side][l], S = SUMK[l];
    const rows = Object.entries(d).map(([c, pats]) => {
      const n = pats.reduce((s, x) => s + x[1], 0);
      const seg = S.parts.map(([k, , f]) => [k, pats.filter(x => f(x[0])).reduce((s, x) => s + x[1], 0)]);
      const other = n - seg.reduce((s, x) => s + x[1], 0);
      const title = pats.slice(0, 6).map(([p, k]) => `${p} ${k}`).join(' · ');
      return `<tr><td class="c">${esc(c)}</td><td class="n">${n}</td><td title="${esc(title)}"><span class="sbar">${seg.map(([k, v]) => v ? `<i class="${k}" style="flex:${v}" title="${esc(S.parts.find(p => p[0] === k)[1])} ${v} (${pct(v, n)}%)"></i>` : '').join('')}${other ? `<i class="X" style="flex:${other}" title="mixed ${other}"></i>` : ''}</span></td>
        <td class="n">${pct(seg[0][1], n)}%</td><td style="width:1%">${glyph(pats[0][0])}</td></tr>`;
    }).join('');
    return `<div><h4>${esc(S.t)}</h4><table class="sb"><thead><tr><th>${side === 'first' ? 'First' : 'Second'} noun</th><th class="n">n</th><th></th><th class="n">${esc(S.parts[0][1].split(' ')[0])}</th><th>Most common</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="key">${S.parts.map(([k, t]) => `<span><i class="sbar ${k}" style="display:inline-block;min-width:0;background:var(${k === 'A' ? '--sA' : k === 'B' ? '--sB' : k === 'AB' ? '--sAB' : k === 'H' ? '--ink-2' : k === 'U' ? '--accent' : '--empty'})"></i>${esc(t)}</span>`).join('')}<span><i style="background:var(--hair)"></i>mixed</span></div></div>`;
  }
  function cmpView() {
    const C = IDX.cmp, m = C.matrix, max = Math.max(...m.m.flat());
    const tot = m.m.flat().reduce((s, x) => s + x, 0);
    const shade = v => v ? `background:color-mix(in srgb, var(--accent) ${Math.round(8 + 60 * v / max)}%, var(--paper))${v / max > .55 ? ';color:#fff' : ''}` : '';
    const left = (o, w) => `${o.unverified || 0} ${w} nouns match a headword only by sound (unverified, left out), ${o.several || 0} match headwords of different classes, ${o.none || 0} match none with a usable class`;
    $('#clsMain').innerHTML = `<div class="cl-in">
      <h2 class="pg">Compounds 2+2 <span class="n">${num(C.n)} words</span></h2>
      <p class="muted lede">4-mora words that split into two 2-mora nouns of the list, by the classes of the two nouns. A noun counts when its kanji is in the compound or its gloss agrees with the compound's. ${esc(left(C.left.first, 'first'))}; ${esc(left(C.left.second, 'second'))}. Click a number for the words.</p>
      <table class="mx"><thead><tr><th class="rh">First \\ second</th>${m.cls.map(c => `<th>${esc(c)}</th>`).join('')}<th>Total</th></tr></thead><tbody>
      ${m.cls.map((a, i) => `<tr><th class="rh">${esc(a)}</th>${m.m[i].map((v, j) => `<td class="${v ? '' : 'z'}${st.a === a && st.b === m.cls[j] ? ' on' : ''}" style="${shade(v)}" ${v ? `data-a="${esc(a)}" data-b="${esc(m.cls[j])}"` : ''}>${v}</td>`).join('')}<td class="t" data-a="${esc(a)}" data-b="">${m.m[i].reduce((s, x) => s + x, 0)}</td></tr>`).join('')}
      <tr class="t"><th class="rh">Total</th>${m.cls.map((b, j) => `<td data-a="" data-b="${esc(b)}">${m.m.reduce((s, r) => s + r[j], 0)}</td>`).join('')}<td>${tot}</td></tr></tbody></table>
      <h3 class="sec">By the class of the first noun</h3><div class="cmpsum">${MARKED.slice().reverse().map(l => sumTable('first', l)).join('')}</div>
      <h3 class="sec">By the class of the second noun</h3><div class="cmpsum">${MARKED.slice().reverse().map(l => sumTable('second', l)).join('')}</div>
      <h3 class="sec" id="cmpWords">Words</h3><div id="wOut"></div></div>`;
    $$('.mx td[data-a]').forEach(td => td.addEventListener('click', () => { st.a = td.dataset.a; st.b = td.dataset.b; history.replaceState(null, '', `#view=cmp&a=${st.a}&b=${st.b}`); cmpView(); $('#cmpWords').scrollIntoView({ block: 'start' }); }));
    let rows = W.filter(w => w.tab === 'c' && w.parts && (!st.a || w.parts[1] === st.a) && (!st.b || w.parts[4] === st.b));
    rows.sort((x, y) => x.kana.localeCompare(y.kana, 'ja'));
    $('#cmpWords').textContent = st.a || st.b ? `Words: first noun ${st.a || 'any'}, second noun ${st.b || 'any'}` : 'All compounds';
    $('#wOut').innerHTML = wordTable(rows, { parts: true, cls: true });
  }

  // ---------- find ----------
  function findView() {
    $('#clsMain').innerHTML = `<div class="cl-in"><h2 class="pg">Find a word</h2>
      <div class="findbar"><input type="search" id="findQ" placeholder="Kanji, kana, Martin's form or gloss (e.g. 雨, あめ, ame, rain)" value="${esc(st.q)}" autocomplete="off"></div><div id="wOut"></div></div>`;
    const run = () => {
      const q = $('#findQ').value.trim(); st.q = q;
      history.replaceState(null, '', q ? `#view=find&q=${encodeURIComponent(q)}` : '#view=find');
      if (!q) { $('#wOut').innerHTML = `<p class="muted">${num(W.length)} words. Type a form or a gloss.</p>`; return; }
      const qk = kata(q), qf = fold(q), ql = q.toLowerCase();
      // a Latin query matches a gloss at the start of a word (rain, not terrain)
      const gre = /^[\x20-\x7e]+$/.test(q) ? new RegExp('(^|[^a-z])' + ql.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : null;
      const rows = W.filter(w => w.kanji.includes(q) || w._k.includes(qk) || (qf && w._m.includes(qf)) || (gre ? gre.test(w.gloss) : w.gloss.includes(q)));
      rows.sort((a, b) => (b._k === qk) - (a._k === qk) || (b._m === qf) - (a._m === qf) || a.kana.localeCompare(b.kana, 'ja'));
      $('#wOut').innerHTML = wordTable(rows, { cls: true });
    };
    let t; $('#findQ').addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 160); });
    $('#findQ').focus(); run();
  }

  // ---------- start ----------
  function render() {
    readHash(); markSidebar();
    if (st.view === 'class') classView();
    else if (st.view === 'cmp') cmpView();
    else if (st.view === 'find') findView();
    else if (st.view === 'shape') shapeView();
    else gridView();
    $('#clsMain').scrollTop = 0;
  }
  Promise.all([fetch('data/classes/index.json?v=' + DV).then(r => r.json()), fetch('data/classes/words.json?v=' + DV).then(r => r.json())]).then(([idx, wd]) => {
    IDX = idx; LECT = Object.fromEntries(idx.lects.map(x => [x.k, x])); REGL = idx.regl || MARKED;
    CL = new Map(idx.classes.map(k => [k.c, k]));
    RULE = Object.fromEntries(idx.shape.map(r => [r.id, r]));
    W = wd.w.map(r => {
      const o = Object.fromEntries(wd.cols.map((c, i) => [c, r[i]])); o._k = kata(o.kana); o._m = fold(o.martin);
      o._why = Object.fromEntries((o.why || '').split(' ').filter(Boolean).map(x => x.split(':')));
      return o;
    });
    sidebar(); render();
    addEventListener('hashchange', render);
  }).catch(e => { $('#clsMain').innerHTML = `<p class="muted">The data couldn't be loaded (${esc(e.message)}).</p>`; });
})();

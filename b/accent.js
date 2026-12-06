// xoj mjun · Ryukyuan noun accent groups. Data: data/accent/index.json + data/accent/<lect>.json
// (built by tools/build_accent.py). Address: accent.html#l=<lect>&s=<source>&len=<σ>-<μ>
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = n => Number(n).toLocaleString('en');
  const DV = '7';   // data version: bump when b/data/accent is rebuilt, so browsers fetch the new files
  const LO = ['A', 'B', 'C', 'AB', 'AC', 'BC', 'ABC'];
  const PAIRS = ['A–B', 'A–C', 'B–C'];
  let IDX = null; const cache = new Map();
  let st = { l: '', s: '', len: '', wf: 'all', view: 'table', q: '', hl: '', mc: 'sys' };
  let MAP = null, WORDS = null;

  // ---------- small pieces ----------
  const bestWork = l => l.works.reduce((a, b) => (b.nouns > a.nouns ? b : a));
  const lab = l => `<span class="sl s-${LO.includes(l) ? l : 'x'}">${esc(l)}</span>`;
  function sys(s) {
    s = String(s || '?');
    if (s === '?') return '<span class="sys-q" title="No clear guess: too few matched words, or verdicts that do not settle it">?</span>';
    const q = s.endsWith('?');
    return `<span class="sys">${s.replace(/\?$/, '').split(' / ').map(x => lab(x.trim())).join('<span class="sys-sep">/</span>')}${q ? '<span class="sys-q" title="One pair is uncertain">?</span>' : ''}</span>`;
  }
  const VC = { merged: 'v-m', 'merged?': 'v-m v-q', distinct: 'v-d', 'distinct?': 'v-d v-q', unclear: 'v-u' };
  const verdict = (v, t) => `<span class="v ${VC[v] || 'v-n'}"${t ? ` title="${esc(t)}"` : ''}>${esc(!v || v === '—' || v === 'nodata' ? 'no data' : v)}</span>`;
  // a distinction that rests on the length of the words alone: 'by length' where length goes with the series (Kakeroma,
  // Tokunoshima, Okinawa), 'length only' elsewhere (doubtful; the verdict was taken down one step)
  const lenTag = t => /length only/.test(t || '') ? '<span class="ln q" title="The two series differ only in the length of their words, outside the area where length goes with a series: doubtful, the verdict is taken down one step.">length only</span>'
    : /by length/.test(t || '') ? '<span class="ln" title="The two series differ only in the length of their words; here length goes with the series.">by length</span>' : '';
  const shape = s => esc(String(s).replace(/(\d)σ(\d)μ/, '$1σ·$2μ'));
  const syl = sh => +String(sh).match(/(\d)σ/)?.[1] || 0;
  const mor = sh => +String(sh).match(/(\d)μ/)?.[1] || 0;
  const pitch = (pat, note, o = {}) => window.Pitch.html(pat, note, o);
  // the 2-syllable correspondences of a source: one cell per series; a merged class spans its series
  function c2cells(w) {
    if (!w.c2) return '<td class="c2 na" colspan="3">—</td>';
    // the entry (single or merged class) that holds the largest share of the series' words, not the first one that names it
    const share = c => +(c.rx[0][1].match(/(\d+)%/) || [0, 0])[1];
    const cls = w.c2.cls, ent = ['A', 'B', 'C'].map(x => cls.filter(c => c.l.includes(x)).sort((a, b) => share(b) - share(a))[0] || null);
    const cell = (e, x) => {
      if (!e) return '<span class="s-none">—</span>';
      const t = `${e.l}: ` + e.rx.map(r => `${r[0]} (${r[1].replace('・', ', ')})`).join(' · ');
      return pitch(e.rx[0][0], w.note, { n: syl(e.rx[0][1]), m: mor(e.rx[0][1]), id: w.id, title: t }) + (e.l !== x ? `<span class="c2l">${esc(e.l)}</span>` : '');
    };
    let out = '';
    for (let i = 0; i < 3; i++) {
      let span = 1;
      while (i + span < 3 && ent[i] && ent[i + span] === ent[i] && ent[i].l.length > 1) span++;
      const merged = span > 1;
      out += `<td class="c2${merged ? ' mg' : ''}"${merged ? ` colspan="${span}"` : ''}>${merged ? pitch(ent[i].rx[0][0], w.note, { n: syl(ent[i].rx[0][1]), m: mor(ent[i].rx[0][1]), id: w.id, title: `${ent[i].l}: ` + ent[i].rx.map(r => `${r[0]} (${r[1].replace('・', ', ')})`).join(' · ') }) + `<span class="c2l">${esc(ent[i].l)}</span>` : cell(ent[i], 'ABC'[i])}</td>`;
      i += span - 1;
    }
    return out;
  }
  const split = p => { const i = p.lastIndexOf(' '); return i < 0 ? [p, ''] : [p.slice(0, i), p.slice(i + 1)]; };
  // the headline guess of a source is its system in two-syllable nouns (proto 2σ·2μ), the shape with the most words and the one
  // the series are defined on; the guess over every proto shape ('any shape') stands beside it. w: an index or a lect source.
  function head(w) {
    const c = w.c2 || (w.corr || []).find(x => x.ps === '2σ2μ');
    if (!c) return { sys: w.sys, pairs: w.pairs, two: false };
    const pairs = c.pairs.map(p => Array.isArray(p) ? p[0] : p), b = pairs.map(base);
    // one pair unclear and the other two distinct: go by where most words of the two series are. If both sit in one merged
    // class (the pattern the overview draws across both columns), the guess is that merger, with a question mark.
    let s = c.sys; const u = b.indexOf('unclear');
    if (u >= 0 && b.filter(x => x === 'distinct').length === 2) {
      const [x, y] = [['A', 'B'], ['A', 'C'], ['B', 'C']][u], share = e => +(e.rx[0][1].match(/(\d+)%/) || [0, 0])[1];
      const top = z => c.cls.filter(e => e.l.includes(z)).sort((p, q) => share(q) - share(p))[0];
      const tx = top(x), ty = top(y), z = 'ABC'.replace(x, '').replace(y, '');
      s = tx && tx === ty && tx.l === x + y ? [z, x + y].sort((p, q) => p[0] < q[0] ? -1 : 1).join(' / ') + '?' : 'A / B / C?';
    }
    return { sys: s, pairs, two: true };
  }
  const anyTag = w => { const h = head(w); return h.two && base(h.sys) !== base(w.sys) ? `<span class="anys" title="Counting a pair as distinct when it is distinct for any proto shape. Different lengths can keep different pairs apart, so this can show more distinctions than any one word length has.">any shape ${sys(w.sys)}</span>` : ''; };
  // two pairs merged and the third distinct cannot all be true: one of the three verdicts is wrong (usually too few words)
  const base = v => String(v || '').replace('?', '');
  const clash = pairs => { const b = pairs.map(base); return b.filter(x => x === 'merged').length === 2 && b.includes('distinct'); };
  const clashTag = pairs => clash(pairs) ? '<span class="clash" title="Two pairs come out merged and the third distinct. That cannot all be true: one verdict is wrong, usually for want of words.">verdicts do not add up</span>' : '';
  // proto forms are cut short in the data: end at the last whole piece
  const tidy = t => String(t || '').split('; ').map(x => { const o = (x.match(/（/g) || []).length, c = (x.match(/）/g) || []).length; return o > c ? x.replace(/[（。][^（）。]*$/, '') + '…' : x; }).join('; ');
  const sameSys = l => new Set(l.works.map(w => base(head(w).sys))).size === 1;

  // ---------- address ----------
  function readHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    const prev = { ...st };
    st.l = h.get('l') || ''; st.s = h.get('s') || ''; st.len = h.get('len') || (st.l === prev.l ? prev.len : '');
    st.view = h.get('view') || 'table'; st.q = h.get('q') || ''; st.hl = h.get('hl') || ''; st.mc = h.get('by') || st.mc;
  }
  function writeHash() {
    const h = new URLSearchParams();
    if (st.l) h.set('l', st.l);
    if (st.l && st.s) h.set('s', st.s);
    if (st.l && st.len) h.set('len', st.len);
    if (!st.l && st.view !== 'table') h.set('view', st.view);
    if (!st.l && st.view === 'find' && st.q) h.set('q', st.q);
    if (!st.l && st.view === 'map' && st.mc !== 'sys') h.set('by', st.mc);
    const s = h.toString().replace(/%2B/g, '+');
    history.replaceState(null, '', s ? '#' + s : location.pathname);
  }

  // ---------- sidebar ----------
  function sidebar() {
    const langs = [];
    for (const l of IDX.lects) {
      const [isl, name] = split(l.place);
      let g = langs.find(x => x.name === l.grp);
      if (!g) langs.push(g = { name: l.grp, isls: [] });
      let i = g.isls[g.isls.length - 1];
      if (!i || i.name !== isl) g.isls.push(i = { name: isl, lects: [] });
      i.lects.push({ ...l, name });
    }
    const item = (l, label, sub) => `<a class="li${sub ? ' sub' : ''}" href="#l=${esc(l.code)}" data-l="${esc(l.code)}" data-q="${esc(`${l.grp} ${l.place} ${l.code}`.toLowerCase())}">
      <span class="li-n">${label}${sameSys(l) ? '' : '<span class="dis" title="The sources for this lect give different guesses; the one with the most nouns is shown.">≠</span>'}</span>${sys(head(bestWork(l)).sys)}</a>`;
    $('#lects').innerHTML = `<a class="li all" href="#" data-l="">All lects<span class="n">${IDX.lects.length}</span></a>` + langs.map(g => `<div class="lg"><div class="lg-h">${esc(g.name)}</div>
      ${g.isls.map(i => i.lects.length === 1
        ? item(i.lects[0], `${esc(i.name)}${i.lects[0].name && i.lects[0].name + '島' !== i.name ? ` <small>${esc(i.lects[0].name)}</small>` : ''}`)
        : `<div class="li-isl"><div class="li-ih">${esc(i.name)}</div>${i.lects.map(l => item(l, esc(l.name), true)).join('')}</div>`).join('')}</div>`).join('');
    $('#legend').innerHTML = `<div>${LO.map(lab).join(' ')}</div><div>group names (series)</div>
      <div>${verdict('distinct')} ${verdict('merged')} ${verdict('distinct?')} ${verdict('unclear')}</div><div>pair verdicts</div>
      <div class="pc-key"><span class="pcs"><i class="pc pc-H"></i></span> high <span class="pcs"><i class="pc pc-L"></i></span> low <span class="pcs"><i class="pc pc-R"></i></span> rise <span class="pcs"><i class="pc pc-F"></i></span> fall</div>
      <div class="pc-key"><span class="pcs"><i class="pc pc-H"></i><i class="pc pc-H"></i><span class="pj"></span><i class="pc pp pc-L"></i></span> following particle</div><div>pitch, one circle a mora</div>`;
  }
  function markSidebar() {
    $$('#lects .li').forEach(a => a.classList.toggle('on', a.dataset.l === st.l));
    const on = $('#lects .li.on');
    if (on) on.scrollIntoView({ block: 'nearest' });
  }
  $('#lectFilter').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    $$('#lects .li[data-q]').forEach(a => { a.hidden = q && !a.dataset.q.includes(q); });
    $$('#lects .li-isl').forEach(i => { i.hidden = !$('.li:not([hidden])', i); });
    $$('#lects .lg').forEach(g => { g.hidden = !$('.li:not([hidden])', g); });
  });

  // ---------- overview ----------
  function overview() {
    let last = '';
    const rows = IDX.lects.flatMap(l => l.works.map((w, i) => {
      const [isl, name] = split(l.place);
      const g = l.grp !== last ? `<tr class="g"><th colspan="12">${esc(last = l.grp)}</th></tr>` : '';
      const h = head(w);
      return `${g}<tr data-go="l=${esc(l.code)}${l.works.length > 1 ? `&s=${esc(w.id)}` : ''}">
        <td class="lect">${i ? '' : `<a href="#l=${esc(l.code)}">${esc(name || isl)}</a>${name ? `<span class="isl">${esc(isl)}</span>` : ''}`}</td>
        <td class="src">${esc(w.src)}</td><td class="n">${num(w.nouns)}</td><td class="n">${num(w.matched)}</td>
        <td class="hs">${sys(h.sys)}${clash(h.pairs) ? '<span class="clash sm" title="Two pairs come out merged and the third distinct: one verdict is wrong, usually for want of words.">!</span>' : ''}</td>${c2cells(w)}${h.pairs.map(v => `<td>${verdict(v)}</td>`).join('')}<td class="as">${h.two ? sys(w.sys) : '<span class="s-none" title="No two-syllable figures for this source: the guess shown is the one over every shape">—</span>'}</td></tr>`;
    })).join('');
    $('#ovBody').innerHTML = `<p class="muted lede">Choose a lect to see its accent groups by word length, the nouns in each group, and which of the series A, B and C the groups keep apart. Below, the guess for every source from its two-syllable nouns (proto 2σ·2μ), with the pitch pattern each series most often has: a pattern spanning two columns is shared by both series. The last column counts a pair as distinct when any word length keeps it apart. Hover over a pattern for the source's notation and the other reflexes.</p>
      <table class="ov"><thead><tr class="h1"><th colspan="4"></th><th colspan="7" class="c2g">two-syllable nouns <span class="n">*2σ·2μ</span></th><th></th></tr>
      <tr><th>Lect</th><th>Source</th><th class="n" title="Nouns of the source within the scope (at most 3 syllables and 4 morae)">Nouns</th><th class="n" title="Nouns matched to a proto form with a known series; only these are used for the guess">Matched</th><th title="Which of the series A, B and C the source keeps apart in two-syllable nouns">Guess</th>${['A', 'B', 'C'].map(x => `<th class="c2h">${lab(x)}</th>`).join('')}${PAIRS.map(p => `<th>${p}</th>`).join('')}<th title="The guess when a pair counts as distinct if it is distinct for any proto shape. It can show more distinctions than any one word length has.">Any shape</th></tr></thead>
      <tbody>${rows}</tbody></table>
      <p class="muted foot">Left out (fewer than ${IDX.min} nouns): ${IDX.left_out.map(x => `${esc(x[1])} (${esc(x[2])}, ${x[3]})`).join(' · ')}.</p>`;
  }
  function overviewShell() {
    const tab = (v, t) => `<a href="#${v === 'table' ? '' : 'view=' + v}"${st.view === v ? ' aria-current="page"' : ''}>${t}</a>`;
    $('#accMain').innerHTML = `<div class="ov-in">
      <h2 class="pg">Noun accent groups <span class="n">${IDX.lects.length} lects · 語彙集成 3.7</span></h2>
      <nav class="tabs">${tab('table', 'Sources')}${tab('map', 'Map')}${tab('find', 'Find a noun')}</nav>
      <div id="ovBody"></div></div>`;
    if (st.view === 'map') mapView(); else if (st.view === 'find') findView(); else overview();
  }

  // ---------- map ----------
  const SYSCLS = s => {
    const b = String(s || '?').replace(/\?$/, '').replace(/\s/g, '');
    return { 'A/B/C': 'abc3', 'AB/C': 'ab', 'A/BC': 'bc', 'AC/B': 'ac', 'B/AC': 'ac', 'ABC': 'one' }[b] || 'unk';
  };
  const PAIRK = v => ({ distinct: 'pd', 'distinct?': 'pd q', merged: 'pm', 'merged?': 'pm q', unclear: 'pu' }[v] || 'pn');
  const PRESETS = [['All', 122.9, 24.0, 130.15, 28.62], ['Amami', 128.3, 26.95, 130.12, 28.6], ['Okinawa', 126.62, 26.08, 128.4, 27.12],
    ['Miyako', 124.6, 24.6, 125.5, 24.97], ['Yaeyama', 122.9, 23.98, 124.4, 24.62], ['喜界島', 129.9, 28.262, 130.05, 28.39],
    ['沖永良部', 128.5, 27.33, 128.72, 27.45], ['久米島', 126.68, 26.29, 126.86, 26.41], ['石垣島', 124.05, 24.3, 124.33, 24.6]];
  async function mapView() {
    if (!MAP) MAP = await fetch('data/ryukyu-land.json').then(r => r.json());
    const K = MAP.k * 100, P = pt => [pt[1] * K, -pt[0] * 100];
    const by = st.mc;
    $('#ovBody').innerHTML = `<div class="mapbar">
        <label>Colour by <select id="mapBy">${[['sys', 'guess (system)'], ['0', 'A–B'], ['1', 'A–C'], ['2', 'B–C']].map(([v, t]) => `<option value="${v}"${by === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        <span class="zoom">${PRESETS.map((p, i) => `<button type="button" class="btn sm" data-z="${i}">${esc(p[0])}</button>`).join('')}</span></div>
      <div class="mapbox"><svg id="map" viewBox="${MAP.view.join(' ')}" role="img" aria-label="Map of the Ryukyu Islands with the lects">
        <path class="land" d="${MAP.d}"/><g id="dots"></g><g id="labels"></g></svg>
        <div class="maptip" id="mapTip" hidden></div>
        <div class="mapkey" id="mapKey"></div></div>
      <p class="muted foot">Guesses are for two-syllable nouns. Points are approximate (village or island centre). For a lect with several sources the one with the most nouns is shown; hover for all. Wheel or pinch to zoom, drag to move. Coastlines: ${esc(MAP.source)}.</p>`;
    const svg = $('#map'); let vb = MAP.view.slice();
    const setVB = v => { vb = v; svg.setAttribute('viewBox', v.join(' ')); sizeMarks(); };
    function sizeMarks() {
      const sc = svg.clientWidth / vb[2] || 1, r = 5.5 / sc;
      $$('#dots circle', svg).forEach(c => { c.setAttribute('r', r); c.style.strokeWidth = 1.6 / sc; });
      const show = sc > 9;
      $$('#labels text', svg).forEach(t => { t.style.fontSize = (12 / sc) + 'px'; t.setAttribute('dx', 8 / sc); t.setAttribute('dy', 4 / sc); t.style.display = show ? '' : 'none'; t.style.strokeWidth = 3 / sc; });
    }
    const cls = l => { const h = head(bestWork(l)); return by === 'sys' ? 'm-' + SYSCLS(h.sys) + (String(h.sys).endsWith('?') && h.sys !== '?' ? ' q' : '') : PAIRK(h.pairs[+by]); };
    $('#dots').innerHTML = IDX.lects.filter(l => l.pt).map(l => { const [x, y] = P(l.pt); return `<circle cx="${x}" cy="${y}" r="5" class="${cls(l)}" data-l="${esc(l.code)}"/>`; }).join('');
    $('#labels').innerHTML = IDX.lects.filter(l => l.pt).map(l => { const [x, y] = P(l.pt), [isl, n] = split(l.place); return `<text x="${x}" y="${y}">${esc(n || isl)}</text>`; }).join('');
    const sw = (c, t) => `<span><svg viewBox="-7 -7 14 14"><circle r="5" class="${c}"/></svg>${t}</span>`;
    $('#mapKey').innerHTML = by === 'sys'
      ? sw('m-abc3', 'A / B / C') + sw('m-ab', 'AB / C') + sw('m-bc', 'A / BC') + sw('m-ac', 'AC / B') + sw('m-one', 'ABC') + sw('m-unk', 'no clear guess') + sw('m-abc3 q', 'one pair uncertain')
      : sw('pd', 'distinct') + sw('pd q', 'distinct?') + sw('pm', 'merged') + sw('pm q', 'merged?') + sw('pu', 'unclear') + sw('pn', 'no data');
    $('#mapBy').addEventListener('change', e => { st.mc = e.target.value; writeHash(); mapView(); });
    // zoom presets, wheel, drag
    const pre = i => { const [, x0, y0, x1, y1] = PRESETS[i]; const w = (x1 - x0) * K, h = (y1 - y0) * 100; setVB([x0 * K, -y1 * 100, w, h]); };
    $$('[data-z]').forEach(b => b.addEventListener('click', () => pre(+b.dataset.z)));
    const toSvg = (cx, cy) => { const r = svg.getBoundingClientRect(), sc = Math.min(r.width / vb[2], r.height / vb[3]);
      const ox = (r.width - vb[2] * sc) / 2, oy = (r.height - vb[3] * sc) / 2; return [vb[0] + (cx - r.left - ox) / sc, vb[1] + (cy - r.top - oy) / sc, sc]; };
    svg.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = toSvg(e.clientX, e.clientY), f = Math.exp(e.deltaY * 0.0015);
      const w = Math.min(MAP.view[2] * 1.2, Math.max(4, vb[2] * f)), h = vb[3] * w / vb[2];
      setVB([x - (x - vb[0]) * w / vb[2], y - (y - vb[1]) * h / vb[3], w, h]); }, { passive: false });
    let drag = null;
    svg.addEventListener('pointerdown', e => { if (e.target.closest('circle')) return; drag = { x: e.clientX, y: e.clientY, vb: vb.slice() }; svg.setPointerCapture(e.pointerId); svg.classList.add('drag'); });
    svg.addEventListener('pointermove', e => { if (!drag) return; const sc = toSvg(0, 0)[2]; setVB([drag.vb[0] - (e.clientX - drag.x) / sc, drag.vb[1] - (e.clientY - drag.y) / sc, vb[2], vb[3]]); });
    svg.addEventListener('pointerup', () => { drag = null; svg.classList.remove('drag'); });
    const tip = $('#mapTip');
    svg.addEventListener('pointerover', e => { const c = e.target.closest('circle[data-l]'); if (!c) return;
      const l = IDX.lects.find(x => x.code === c.dataset.l), [isl, n] = split(l.place);
      tip.innerHTML = `<b>${esc(n || isl)}</b>${n ? ` <span class="muted">${esc(isl)}</span>` : ''}${l.works.map(w => `<div class="tw"><span class="n">${esc(w.src)}</span> ${sys(head(w).sys)}<div>${head(w).pairs.map((v, i) => `<span class="fl">${PAIRS[i]}</span> ${verdict(v)}`).join(' ')}</div>${anyTag(w)}</div>`).join('')}`;
      const r = $('.mapbox').getBoundingClientRect(), cr = c.getBoundingClientRect();
      tip.hidden = false; tip.style.left = Math.min(r.width - 250, cr.right - r.left + 8) + 'px'; tip.style.top = (cr.top - r.top + 8) + 'px'; });
    svg.addEventListener('pointerout', e => { if (e.target.closest('circle')) tip.hidden = true; });
    svg.addEventListener('click', e => { const c = e.target.closest('circle[data-l]'); if (c) location.hash = 'l=' + c.dataset.l; });
    new ResizeObserver(sizeMarks).observe(svg); sizeMarks();
  }

  // ---------- find a noun ----------
  const kata = s => s.replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
  const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'ʔˀ’]/g, '');
  async function findView() {
    $('#ovBody').innerHTML = `<div class="findbar"><input type="search" id="findQ" placeholder="Kana, romanization or gloss (e.g. 雨, ami, アミ)" value="${esc(st.q)}" autocomplete="off">
      <select id="findIn"><option value="any">form or gloss</option><option value="form">form</option><option value="gloss">gloss</option></select>
      <label class="ex"><input type="checkbox" id="findEx"> whole</label></div><div id="findOut"><p class="muted">${WORDS ? '' : 'Loading the word list…'}</p></div>`;
    if (!WORDS) {
      try { WORDS = await fetch('data/accent/words.json?v=' + DV).then(r => r.json()); }
      catch (e) { WORDS = null; $('#findOut').innerHTML = '<p class="muted">Could not load the word list. Reload the page to try again.</p>'; return; }
      WORDS.w.forEach(x => { x.push(kata(x[0]), fold(x[1]), x[2]); });
    }
    const go = () => { st.q = $('#findQ').value.trim(); writeHash(); results(); };
    let t; $('#findQ').addEventListener('input', () => { clearTimeout(t); t = setTimeout(go, 180); });
    $('#findIn').addEventListener('change', results); $('#findEx').addEventListener('change', results);
    $('#findQ').focus(); results();
  }
  function results() {
    const q = st.q, out = $('#findOut');
    if (!q) { out.innerHTML = `<p class="muted">${num(WORDS.w.length)} nouns in ${WORDS.lects.length} lects. Type a form or a gloss.</p>`; return; }
    const mode = $('#findIn').value, ex = $('#findEx').checked, qk = kata(q), qf = fold(q);
    const hit = (s, v) => ex ? s === v : s.includes(v);
    const rows = WORDS.w.filter(x => (mode !== 'gloss' && (hit(x[5], qk) || hit(x[6], qf))) || (mode !== 'form' && hit(x[7], q)));
    const lord = new Map(IDX.lects.map((l, i) => [l.code, i]));
    rows.sort((a, b) => lord.get(WORDS.lects[WORDS.g[a[4]][0]]) - lord.get(WORDS.lects[WORDS.g[b[4]][0]]) || a[2].localeCompare(b[2]));
    const MAX = 600;
    let last = '';
    out.innerHTML = `<p class="muted">${num(rows.length)} noun${rows.length === 1 ? '' : 's'}${rows.length > MAX ? `; the first ${MAX} shown` : ''}. Click a row to see its group.</p>
      <table class="ov fnd"><thead><tr><th>Lect</th><th>Form</th><th>Gloss</th><th>Length</th><th>Pattern</th><th>Group</th><th>Series</th></tr></thead><tbody>${rows.slice(0, MAX).map(x => {
        const g = WORDS.g[x[4]], code = WORDS.lects[g[0]], l = IDX.lects[lord.get(code)], [isl, n] = split(l.place);
        const w = l.works[g[1]], first = code !== last; last = code;
        const go = `l=${code}${l.works.length > 1 ? '&s=' + w.id : ''}&len=${g[2]}-${g[3]}&hl=${encodeURIComponent(x[0] + '|' + x[2])}`;
        const ser = x[3] ? `<span class="tg-s t-${x[3].length === 1 ? x[3] : 'm'}">${esc(x[3])}</span>` : '';
        const nm = g[5] === 'unmarked' ? '<span class="sl s-u">unmarked</span>' : g[5] ? g[5].split(' · ').map(lab).join(' ') : '<span class="s-none">—</span>';
        return `<tr data-go="${esc(go)}"${first ? ' class="first"' : ''}><td class="lect">${first ? `${esc(n || isl)}${n ? `<span class="isl">${esc(isl)}</span>` : ''}` : ''}${l.works.length > 1 ? `<div class="n">${esc(w.src)}</div>` : ''}</td>
          <td><span class="wk" lang="ja">${esc(x[0] || x[1])}</span>${x[0] && x[1] ? ` <span class="wr">${esc(x[1])}</span>` : ''}</td><td lang="ja">${esc(x[2])}</td>
          <td class="n">${g[2]}σ·${g[3]}μ</td><td>${g[5] === 'unmarked' ? `<span class="pat">${esc(g[4])}</span>` : pitch(g[4], w.note, { n: g[2], m: g[3], id: w.id, raw: true })}</td><td>${nm}</td><td>${ser}</td></tr>`;
      }).join('')}</tbody></table>`;
  }

  // ---------- one lect ----------
  function corr(w) {
    if (!w.corr.length) return '<p class="muted">Too few matched nouns for a guess.</p>';
    return `<div class="corr">${w.corr.map(c => `<div class="cc">
      <div class="cc-h"><span class="cc-ps" title="Proto shape">*${shape(c.ps)}</span>${sys(c.sys)}
        <span class="cc-n">${c.n} words · A ${c.ns[0]} · B ${c.ns[1]} · C ${c.ns[2]}</span></div>
      <div class="cc-p">${c.pairs.map((p, i) => `<span><span class="cc-pl">${PAIRS[i]}</span>${verdict(p[0], p[1])}${p[1] ? `<span class="dp">${esc(p[1].split(', ').slice(0, 2).join(' '))}</span>` : ''}${lenTag(p[1])}</span>`).join('')}${clashTag(c.pairs.map(p => p[0]))}</div>
      <table class="cc-t">${c.cls.map(x => `<tr><td>${lab(x.l)}</td><td class="arr">→</td><td>${x.rx.slice(0, 4).map(r => {
        const [sh, pc] = r[1].split('・');
        return `<span class="rx">${pitch(r[0], w.note, { n: syl(sh), m: mor(sh), id: w.id, raw: true })}<small>${shape(sh)} · ${esc(pc || '')}</small></span>`;
      }).join('')}</td></tr>`).join('')}</table></div>`).join('')}</div>
      ${(w.cond || []).length ? `<div class="cnd"><b>Conditioned reflexes</b>${w.cond.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : ''}`;
  }
  function word(x) {
    const [kana, roma, gloss, ser, title, bad] = x;
    const s = ser ? (ser.length === 1 ? ser : 'm') : 'n';
    return `<li class="w" data-s="${s}" data-k="${esc((kana || roma) + '|' + gloss)}"><span class="wk" lang="ja">${esc(kana || roma)}</span>${kana && roma ? `<span class="wr">${esc(roma)}</span>` : ''}${gloss ? `<span class="wg" lang="ja">${esc(gloss)}</span>` : ''}${ser ? `<span class="tg-s t-${s}${bad ? ' bad' : ''}" title="${esc(tidy(title))}">${esc(ser)}</span>` : ''}</li>`;
  }
  function group(g, w, b) {
    let names;
    if (g.names === 'unmarked') names = '<span class="sl s-u">unmarked</span>';
    else if (g.names.length) names = g.names.map(n => `<span class="gn">${lab(n.l)}${n.from ? `<span class="from">← ${shape(n.from)}</span>` : ''}${n.part ? `<span class="part">+ part of ${esc(n.part)}</span>` : ''}</span>`).join('');
    else names = '<span class="s-none" title="No proto shape gives this group a name">—</span>';
    const tot = g.abc[0] + g.abc[1] + g.abc[2];
    const bar = tot ? `<span class="bar" title="Words with one series: A ${g.abc[0]} · B ${g.abc[1]} · C ${g.abc[2]}">${['A', 'B', 'C'].map((s, i) => g.abc[i] ? `<i class="b-${s}" style="flex:${g.abc[i]}"></i>` : '').join('')}</span>
      <span class="abc">${['A', 'B', 'C'].map((s, i) => g.abc[i] ? `<span class="k-${s}">${s} ${g.abc[i]}</span>` : '').join('')}</span>` : '';
    const many = g.w.length > 60;
    return `<article class="grp${g.names === 'unmarked' ? ' unmarked' : ''}">
      <header><div class="gnames">${names}</div><span class="gpat">${g.names === 'unmarked' ? `<span class="pat big">${esc(g.pat)}</span>` : pitch(g.pat, w.note, { n: b.s, m: b.m, id: w.id, raw: true })}</span>
        <div class="gstats"><span class="cnt">${num(g.n)}</span>${bar}</div></header>
      <ul class="ws${many ? ' clip' : ''}">${g.w.map(word).join('')}</ul>
      ${many ? `<button type="button" class="more">Show all ${num(g.w.length)} words</button>` : ''}</article>`;
  }

  async function lectData(code) {
    if (!cache.has(code)) cache.set(code, fetch(`data/accent/${code}.json?v=${DV}`).then(r => r.json()));
    return cache.get(code);
  }

  async function lect() {
    let L;
    try { L = await lectData(st.l); }
    catch (e) { cache.delete(st.l); $('#accMain').innerHTML = '<p class="muted">Could not load this lect’s data. Reload the page to try again.</p>'; return; }
    const w = L.works.find(x => x.id === st.s) || L.works[0], h = head(w);
    const blocks = w.blocks.filter(b => b.s > 0);
    const key = b => `${b.s}-${b.m}`;
    const sum = b => b.g.reduce((n, g) => n + g.n, 0);
    let cur = blocks.find(b => key(b) === st.len) || blocks.find(b => key(b) === '2-2') || blocks[0];
    const [isl, name] = split(L.place);
    const grid = `<table class="shp" aria-label="Word length (syllables × morae)"><tr><th></th>${[1, 2, 3, 4].map(m => `<th>${m}μ</th>`).join('')}</tr>
      ${[1, 2, 3].map(s => `<tr><th>${s}σ</th>${[1, 2, 3, 4].map(m => {
        const b = blocks.find(x => x.s === s && x.m === m);
        return b ? `<td><button type="button" data-len="${s}-${m}"><span class="c">${num(sum(b))}</span></button></td>` : `<td class="na">${m >= s ? '○' : ''}</td>`;
      }).join('')}</tr>`).join('')}</table>`;
    $('#accMain').innerHTML = `<div class="lect-in">
      <div class="lh"><div><h2 class="pg">${esc(name || isl)}${name ? `<span class="isl">${esc(isl)}</span>` : ''}</h2>
        <div class="muted">${esc(L.grp)} · <span class="mono">${esc(L.code)}</span></div></div>
        <div class="lh-sys" title="Guess for this source${h.two ? ', from its two-syllable nouns' : ''}">${sys(h.sys)}${h.two ? '<small>two-syllable nouns</small>' : ''}</div></div>
      ${L.works.length > 1 ? `<nav class="srcs">${L.works.map(x => `<a href="#l=${esc(L.code)}&s=${esc(x.id)}"${x === w ? ' aria-current="page"' : ''}>${esc(x.src)} <span class="n">${num(x.nouns)}</span></a>`).join('')}</nav>` : ''}
      <div class="facts">${h.pairs.map((v, i) => `<span><span class="fl">${PAIRS[i]}</span>${verdict(v)}</span>`).join('')}${clashTag(h.pairs)}${anyTag(w)}
        <span><span class="fl">Nouns</span><b>${num(w.nouns)}</b></span><span><span class="fl">Matched</span><b>${num(w.matched)}</b></span></div>
      <details class="cite"><summary>${esc(w.src)} <span class="mono">${esc(w.id)}</span></summary>
        <ul>${w.refs.map(r => `<li>${esc(r)}</li>`).join('')}</ul>${w.note ? `<p>Notation: ${esc(w.note)}</p>` : ''}</details>

      <h3 class="sec">Where each series goes <span class="n">by proto shape</span></h3>
      ${corr(w)}

      <h3 class="sec">Accent groups <span class="n">by word length in the lect</span></h3>
      <div class="lenbar">${grid}
        <div class="wf" role="group" aria-label="Words of series">
          <span class="fl">Words</span>${[['all', 'all'], ['A'], ['B'], ['C'], ['m', 'several'], ['n', 'unmatched']].map(([k, t]) =>
            `<button type="button" data-wf="${k}" aria-pressed="${st.wf === k}">${t ? esc(t) : lab(k)}</button>`).join('')}</div></div>
      <div id="panel"></div></div>`;
    const show = b => {
      cur = b; st.len = key(b); writeHash();
      $$('.shp button').forEach(x => x.setAttribute('aria-pressed', x.dataset.len === st.len));
      const nm = b.g.reduce((n, g) => n + g.w.filter(x => x[3]).length, 0);
      $('#panel').innerHTML = `<h4 class="ph">${b.s} syllable${b.s > 1 ? 's' : ''}, ${b.m} mora${b.m > 1 ? 'e' : ''} <span class="n">${num(sum(b))} nouns · ${num(nm)} matched · ${b.g.length} group${b.g.length > 1 ? 's' : ''}</span></h4>${b.g.map(g => group(g, w, b)).join('')}`;
      filter();
      if (st.hl) {
        const el = $$('#panel .w').find(x => x.dataset.k === st.hl);
        st.hl = '';
        if (el) {
          const ws = el.closest('.ws'); if (ws.classList.contains('clip')) { ws.classList.add('open'); const m = ws.nextElementSibling; if (m) { m.dataset.t = m.textContent; m.textContent = 'Show fewer'; } }
          el.classList.add('hl'); setTimeout(() => el.scrollIntoView({ block: 'center' }), 50);
        }
      }
    };
    $$('.shp button').forEach(x => x.addEventListener('click', () => show(blocks.find(b => key(b) === x.dataset.len))));
    $$('.wf button').forEach(x => x.addEventListener('click', () => { st.wf = x.dataset.wf; $$('.wf button').forEach(y => y.setAttribute('aria-pressed', y === x)); filter(); }));
    show(cur);
  }
  function filter() {
    $$('#panel .grp').forEach(g => {
      let n = 0;
      $$('.w', g).forEach(w => { const hit = st.wf === 'all' || w.dataset.s === st.wf; w.classList.toggle('out', !hit); if (hit) n++; });
      g.classList.toggle('none', !n);
    });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.more');
    if (b) {
      const ws = b.previousElementSibling, open = ws.classList.toggle('open');
      b.dataset.t = b.dataset.t || b.textContent; b.textContent = open ? 'Show fewer' : b.dataset.t;
    }
    const tr = e.target.closest('tr[data-go]');
    if (tr && !e.target.closest('a')) location.hash = tr.dataset.go;
  });

  async function route() {
    readHash();
    if (st.l && !IDX.lects.some(l => l.code === st.l)) st.l = '';
    markSidebar();
    document.title = (st.l ? IDX.lects.find(l => l.code === st.l).place + ' · ' : '') + 'Noun accent groups · xoj mjun';
    if (st.l) await lect(); else overviewShell();
    if (!st.hl) $('#accMain').scrollTop = 0;
  }
  window.addEventListener('hashchange', route);
  fetch('data/accent/index.json?v=' + DV).then(r => r.json()).then(d => { IDX = d; sidebar(); route(); },
    () => { $('#accMain').innerHTML = '<p class="muted">Could not load the data. Reload the page to try again.</p>'; });
})();

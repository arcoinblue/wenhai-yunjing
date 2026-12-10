// xoj mjun · Languages of Japan* (Japonic dialect areas without Ryūkyū and Amami, and Ainu).
// Data: data/dialects/ (areas.topo.json, meta.json, sources.json; ainu.json), built by tools/dialects/ (Ainu: tools/dialects/ainu/).
// Address: dialects.html#a=<prefecture:area>&by=<L2|L1|L0|src>&l=<ainu|both>&p=<m:municipality|r:region|i:island|g>
{
const DV = '4';   // data version: bump when b/data/dialects/ is rebuilt
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EN = { 東部方言: 'Eastern', 西部方言: 'Western', 九州方言: 'Kyūshū', 北海道方言: 'Hokkaidō', 東北方言: 'Tōhoku', 関東方言: 'Kantō', 東海東山方言: 'Tōkai-Tōsan',
  八丈方言: 'Hachijō', 北陸方言: 'Hokuriku', 近畿方言: 'Kinki', 中国方言: 'Chūgoku', 雲伯方言: 'Unpaku', 四国方言: 'Shikoku', 北奥羽方言: 'North Ōu', 南奥羽方言: 'South Ōu',
  東関東方言: 'East Kantō', 西関東方言: 'West Kantō', 越後方言: 'Echigo', 'ナヤシ方言（長野・山梨・静岡）': 'Nagano–Yamanashi–Shizuoka', 'ギア方言（岐阜・愛知）': 'Gifu–Aichi',
  東山陰方言: "East San'in", 東部中国方言: 'East Chūgoku', 西部中国方言: 'West Chūgoku', 豊日方言: 'Hōnichi', 肥筑方言: 'Hichiku', 薩隅方言: 'Satsugū' };
const COL = { 北海道方言: '#8fb6e3', 北奥羽方言: '#4f9aab', 南奥羽方言: '#8cc6cf', 東関東方言: '#86b45f', 西関東方言: '#b8d78f', 八丈方言: '#c7a1db', 越後方言: '#d2ad45',
  'ナヤシ方言（長野・山梨・静岡）': '#e7c766', 'ギア方言（岐阜・愛知）': '#f0dc98', 北陸方言: '#a88bcd', 近畿方言: '#e07f86', 東山陰方言: '#eaa265', 東部中国方言: '#f2c08f',
  西部中国方言: '#df8f5f', 雲伯方言: '#b98c95', 四国方言: '#6db7a6', 豊日方言: '#8f8cd9', 肥筑方言: '#b1afea', 薩隅方言: '#6f6bc2' };
const COL1 = { 北海道方言: '#8fb6e3', 東北方言: '#5fa9b8', 関東方言: '#9cc477', 八丈方言: '#c7a1db', 東海東山方言: '#e3c260', 北陸方言: '#a88bcd', 近畿方言: '#e07f86',
  中国方言: '#eaa265', 雲伯方言: '#b98c95', 四国方言: '#6db7a6', 九州方言: '#9e9be0' };
const COL0 = { 東部方言: '#7fb3c9', 西部方言: '#e59a7f', 九州方言: '#a39fe0' };
const SRC = ['#f3f6fa', '#d6e2f0', '#a9c1df', '#6f97c8', '#2f5f9c'], SRCB = [1, 10, 30, 80];
const LV = [['L3', 'sub-dialect area (区画図)', .7, .75], ['PG', 'group inside a prefecture', 1.4, .9], ['L2', 'sub-group', 2.2, 1], ['L1', 'dialect group', 3.3, 1], ['L0', 'East / West / Kyūshū', 5, 1]];
const KIND = { D: '辞書・語彙集', R: '書評等', F: '' };
const short = n => n.startsWith('（') ? '名称なし' : n.replace(/方言/g, '').replace(/（.*?）$/, '');
const hash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
const mshort = x => x.replace(/^(北海道|東京都|京都府|大阪府|.{2,3}県)(?=.)/, '');

const st = { a: '', by: 'L2', l: 'jp', p: '' };
let S = null, srcP = null;   // sources (loaded after the map)
const sf = { lv: 'all', kind: 'all', field: '', q: '', n: 150 };

Promise.all([fetch('data/dialects/areas.topo.json?v=' + DV).then(r => r.json()), fetch('data/dialects/meta.json?v=' + DV).then(r => r.json())]).then(([topo, meta]) => {
  $('#status').remove();
  const svg = d3.select('#map'), W = () => svg.node().clientWidth, H = () => svg.node().clientHeight;
  const dObj = topo.objects.dialects_raw, feats = topojson.feature(topo, dObj).features;
  const munis = topojson.feature(topo, topo.objects.munis).features;
  const splits = topojson.feature(topo, topo.objects.splits).features;
  const byKey = new Map(feats.map(f => [f.properties.key, f]));
  const proj = d3.geoConicConformal().rotate([-137, 0]).parallels([33, 43]), path = d3.geoPath(proj);
  const fit = () => proj.fitExtent([[14, 14], [W() - 14, H() - 14]], { type: 'FeatureCollection', features: feats });
  fit();
  const g = svg.append('g');
  const gF = g.append('g'), gM = g.append('g'), gP = g.append('g'), gL = g.append('g'), gS = g.append('g'), gH = g.append('g'), gA = g.append('g'), gT = g.append('g');
  const nsrc = k => S ? (S.byKey[k] || []).length : 0;
  const fillOf = p => {
    if (st.l === 'ainu') return 'var(--dl-mute)';
    if (st.by === 'src') { const n = nsrc(p.key); return SRC[SRCB.filter(b => n >= b).length]; }
    const c = d3.hsl(st.by === 'L2' ? COL[p.L2] : st.by === 'L1' ? COL1[p.L1] : COL0[p.L0]);
    c.l = Math.max(.3, Math.min(.9, c.l + ((((hash(p.key) % 5) + 5) % 5) - 2) * .035)); return c + '';
  };
  const fills = gF.selectAll('path').data(feats).join('path').attr('class', 'ar');
  const muniP = gM.append('path').datum(topojson.mesh(topo, topo.objects.munis, (a, b) => a !== b)).attr('class', 'lv muni');
  const prefP = gP.append('path').datum(topojson.mesh(topo, dObj, (a, b) => a !== b && a.properties.pref !== b.properties.pref)).attr('class', 'lv band');
  gL.append('path').datum(topojson.mesh(topo, dObj, (a, b) => a === b)).attr('class', 'lv').attr('stroke-width', .6).attr('opacity', .55);
  const pg = p => p.pgroup || p.key;
  const tests = { L3: (a, b) => a !== b,
    PG: (a, b) => a !== b && a.properties.pref === b.properties.pref && pg(a.properties) !== pg(b.properties) && (a.properties.pgroup || b.properties.pgroup),
    L2: (a, b) => a !== b && a.properties.L2 !== b.properties.L2, L1: (a, b) => a !== b && a.properties.L1 !== b.properties.L1, L0: (a, b) => a !== b && a.properties.L0 !== b.properties.L0 };
  for (const l of LV) gL.append('path').datum(topojson.mesh(topo, dObj, tests[l[0]])).attr('class', 'lv').attr('stroke-width', l[2]).attr('opacity', l[3]);
  const splitP = gS.selectAll('path').data(splits).join('path').attr('class', 'lv split');
  const hi = gH.selectAll('path').data(['sel-casing', 'sel']).join('path').attr('class', d => 'lv ' + d);   // a paper casing under an ink ring, as on the other maps
  const ann = gA.selectAll('g').data(meta.ann).join('g').attr('class', 'pt');
  ann.append('circle'); const annT = ann.append('text').attr('class', 'lab').text(d => d[0]);
  const subT = gT.append('g').selectAll('text').data(feats).join('text').attr('class', 'lab').text(d => short(d.properties.name));
  const grpT = gT.append('g').selectAll('text').data(Object.entries(meta.glab)).join('text').attr('class', 'lab g');
  let K = 1, cur = null;
  const ck = id => $('#' + id).checked;
  function paint() { fills.attr('fill', d => fillOf(d.properties)); }
  function draw() {
    fills.attr('d', path); paint();
    muniP.attr('d', path); prefP.attr('d', path); splitP.attr('d', path); gL.selectAll('path').attr('d', path);
    ann.attr('transform', d => `translate(${proj([d[1], d[2]])})`);
    subT.attr('x', d => proj(meta.lab[d.properties.key])[0]).attr('y', d => proj(meta.lab[d.properties.key])[1]);
    grpT.attr('x', d => proj(d[1])[0]).attr('y', d => proj(d[1])[1]);
    if (cur) hi.attr('d', path(cur));
    aDraw(); relabel();
  }
  function relabel() {
    const lv = st.by === 'L1' || st.by === 'L0' ? 'L1' : 'L2', sc = proj.scale(), lab = ck('cLab') && st.l !== 'ainu';
    grpT.text(d => { const [l, n] = d[0].split('|'); return l === lv ? short(n) : ''; }).attr('font-size', 13 / K).attr('stroke-width', 3 / K).style('display', K < 2.4 && lab ? null : 'none');
    subT.attr('font-size', 11 / K).attr('stroke-width', 2.6 / K).style('display', d => { if (!lab || K < 2.4) return 'none'; const a = meta.lab[d.properties.key][2] * sc * sc * K * K / 3300; return a > (K > 6 ? 40 : 220) ? null : 'none'; });
    splitP.style('display', ck('cSplit') && K >= 3 ? null : 'none');
    ann.style('display', ck('cAnn') && st.l !== 'ainu' ? null : 'none'); annT.style('display', K >= 3 ? null : 'none').attr('font-size', 11 / K).attr('stroke-width', 2.6 / K).attr('y', -9 / K);
    ann.select('circle').attr('r', 4 / K).attr('stroke-width', 1.5);
    prefP.style('display', ck('cPref') ? null : 'none'); muniP.style('display', ck('cMuni') ? null : 'none');
    aRelabel();
  }
  const zoom = d3.zoom().scaleExtent([1, 60]).on('zoom', e => { g.attr('transform', e.transform); if (Math.abs(e.transform.k - K) > 1e-6) { K = e.transform.k; relabel(); } });
  svg.call(zoom);
  $('#zin').onclick = () => svg.transition().call(zoom.scaleBy, 1.6);
  $('#zout').onclick = () => svg.transition().call(zoom.scaleBy, 1 / 1.6);
  $('#zfit').onclick = () => svg.transition().call(zoom.transform, d3.zoomIdentity);
  const zoomTo = (lon, lat, k) => { const [x, y] = proj([lon, lat]); svg.transition().duration(700).call(zoom.transform, d3.zoomIdentity.translate(W() / 2, H() / 2).scale(k).translate(-x, -y)); };
  const zoomFeat = (f, max = 40) => { const [[x0, y0], [x1, y1]] = path.bounds(f); const k = Math.min(max, .8 / Math.max((x1 - x0) / W(), (y1 - y0) / H()));
    svg.transition().duration(700).call(zoom.transform, d3.zoomIdentity.translate(W() / 2, H() / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2)); };
  const tip = $('#tip'), wrap = $('#mapwrap');
  const tipAt = (e, t) => { const r = wrap.getBoundingClientRect(); tip.hidden = false; tip.textContent = t;
    tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; };
  const tipOff = () => tip.hidden = true;
  fills.on('pointermove', (e, d) => st.l === 'ainu' ? tipOff() : tipAt(e, `${d.properties.pref}・${d.properties.name}` + (S ? `　${nsrc(d.properties.key)}` : '')))
    .on('pointerleave', tipOff).on('click', (e, d) => { if (st.l !== 'ainu') select(d.properties.key); });

  // ---------- address ----------
  function readHash() { const h = new URLSearchParams(location.hash.slice(1)); st.a = byKey.has(h.get('a')) ? h.get('a') : ''; st.by = ['L2', 'L1', 'L0', 'src'].includes(h.get('by')) ? h.get('by') : 'L2';
    st.l = ['ainu', 'both'].includes(h.get('l')) ? h.get('l') : 'jp'; st.p = st.l !== 'jp' && h.get('p') || ''; if (st.p) st.a = ''; if (st.l === 'ainu') st.a = ''; }
  function writeHash() { const h = new URLSearchParams(); if (st.l !== 'jp') h.set('l', st.l); if (st.a) h.set('a', st.a); if (st.p) h.set('p', st.p); if (st.by !== 'L2') h.set('by', st.by);
    const s = h.toString(); history.replaceState(null, '', s ? '#' + s : location.pathname); }

  // ---------- panel ----------
  const side = $('#side');
  const noteFor = p => meta.notes[p.key] || meta.notes[p.pref + ':*'] || '';
  const EMPTY = { jp: 'Click an area for its place in the scheme, its municipalities and the literature on it.',
    ainu: 'Click a dot, an outlined region or an inset for the Ainu literature on it. Wider regions and the works with no place are under “Ainu sources”.',
    both: 'Click an area for the Japonic dialect and its literature, or a dot, an outlined region or an inset for the Ainu literature.' };
  const empty = () => side.innerHTML = `<div class="empty">${EMPTY[st.l]}</div>`;
  function select(key, quiet) {
    st.a = key; if (key) st.p = ''; writeHash(); sf.n = 150; aMark();
    const f = byKey.get(key); cur = f || null; hi.attr('d', f ? path(f) : null);
    if (!f) { empty(); return; }
    panel(); if (!quiet) side.scrollTop = 0;
  }
  function panel() {
    const p = byKey.get(st.a).properties, m = meta.members[p.key] || { whole: [], part: [] }, n = noteFor(p);
    const pth = [p.L0, p.L1, p.L2 !== p.L1 ? p.L2 : null, p.pgroup].filter(Boolean).map(x => esc(x) + (EN[x] ? ` <i>${EN[x]}</i>` : '')).join(' › ');
    side.innerHTML = `<h2>${esc(p.name)}</h2><div class="path">${esc(p.pref)} · ${pth}</div>${n ? `<div class="note">${esc(n)}</div>` : ''}
      <details class="mu"${m.whole.length + m.part.length < 12 ? ' open' : ''}><summary>${m.whole.length} municipalities${m.part.length ? `, ${m.part.length} in part` : ''}</summary>
      <div class="chips">${m.whole.map(x => `<span>${esc(mshort(x))}</span>`).join('')}${m.part.map(x => `<span class="p" title="Part only; the line is traced">${esc(mshort(x))} (part)</span>`).join('')}</div></details>
      <div id="srcbox"></div>`;
    sources();
  }
  function sources() {
    const box = $('#srcbox'); if (!box) return;
    if (!S) { box.innerHTML = `<h3>Sources</h3><p class="muted">${srcP === false ? 'The source list could not be loaded.' : 'Loading the bibliography…'}</p>`; return; }
    const p = byKey.get(st.a).properties;
    const own = (S.byKey[p.key] || []).map(([i, l]) => [i, l]), pref = (S.byPref[p.pref] || []).map(i => [i, 'p']);
    const all = own.concat(pref);
    const fields = [...new Set(all.map(([i]) => S.E[i][7]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ja'));
    if (sf.field && !fields.includes(sf.field)) sf.field = '';
    const q = sf.q.trim().toLowerCase();
    const ok = ([i, l]) => { const e = S.E[i];
      if (sf.lv === 'area' && l === 'p' || sf.lv === 'pref' && l !== 'p') return false;
      if (sf.kind === 'dict' && e[0] !== 'D') return false;
      if (sf.kind === 'acc' && !e[9] && !/アクセント/.test(e[7])) return false;
      if (sf.field && e[7] !== sf.field) return false;
      if (q && !(e[2] + ' ' + e[3] + ' ' + e[4] + ' ' + e[11]).toLowerCase().includes(q)) return false;
      return true; };
    const yr = e => parseInt(e[1]) || 9999;
    const list = all.filter(ok).sort((a, b) => (a[1] === 'p') - (b[1] === 'p') || yr(S.E[a[0]]) - yr(S.E[b[0]]));
    const item = ([i, l]) => { const e = S.E[i];
      const tags = [KIND[e[0]] && `<span class="k">${esc(e[6] || KIND[e[0]])}</span>`, e[7] && e[7] !== '一般' && `<span>${esc(e[7])}</span>`, e[8] && `<span>${esc(e[8])}</span>`,
        e[9] && `<span>${esc(e[9])}</span>`, e[11] && `<span class="pl" title="Place, as given in the sheet">${esc(e[11])}</span>`].filter(Boolean).join('');
      return `<li><span class="y">${esc(e[1] || '—')}</span><div><div class="t">${esc(e[2])}</div><div class="a">${esc(e[3])}</div>
        ${e[4] || e[5] ? `<div class="in">${esc([e[4], e[5]].filter(Boolean).join(' · '))}${e[13] ? ` · ${esc(e[13])}` : ''}</div>` : ''}<div class="tg">${tags}</div></div></li>`; };
    const shown = list.slice(0, sf.n), a = shown.filter(x => x[1] !== 'p'), b = shown.filter(x => x[1] === 'p');
    const btn = (grp, v, t) => `<button type="button" data-g="${grp}" data-v="${v}" aria-pressed="${sf[grp] === v}">${t}</button>`;
    box.innerHTML = `<h3>Sources <span class="n">${own.length} on this area · ${pref.length} on ${esc(p.pref)} as a whole</span></h3>
      <div class="sf"><div class="seg">${btn('lv', 'all', 'All')}${btn('lv', 'area', 'This area')}${btn('lv', 'pref', 'Prefecture-wide')}</div>
      <div class="seg">${btn('kind', 'all', 'Any kind')}${btn('kind', 'dict', '辞書・語彙集')}${btn('kind', 'acc', 'アクセント')}</div>
      <div class="row"><select id="sfField" aria-label="Field"><option value="">Any field</option>${fields.map(x => `<option${x === sf.field ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>
      <input type="search" id="sfQ" placeholder="Title, author, place" value="${esc(sf.q)}" aria-label="Filter sources"></div></div>
      ${list.length ? '' : '<p class="muted">Nothing matches.</p>'}
      ${a.length ? `<div class="lvh">Placed in this area</div><ol class="src">${a.map(item).join('')}</ol>` : ''}
      ${b.length ? `<div class="lvh">${esc(p.pref)}, no closer place given</div><ol class="src">${b.map(item).join('')}</ol>` : ''}
      ${list.length > sf.n ? `<button type="button" class="btn more" id="sfMore">Show ${Math.min(300, list.length - sf.n)} more of ${list.length}</button>` : ''}`;
  }
  side.addEventListener('click', e => { const b = e.target.closest('button[data-g]'); if (b) { sf[b.dataset.g] = b.dataset.v; sf.n = 150; sources(); return; }
    if (e.target.id === 'sfMore') { sf.n += 300; sources(); } });
  side.addEventListener('change', e => { if (e.target.id === 'sfField') { sf.field = e.target.value; sf.n = 150; sources(); } });
  side.addEventListener('input', e => { if (e.target.id === 'sfQ') { sf.q = e.target.value; sf.n = 150; const pos = e.target.selectionStart; sources(); const i = $('#sfQ'); i.focus(); i.setSelectionRange(pos, pos); } });

  // ---------- Ainu (data/dialects/ainu.json, loaded after the map) ----------
  // A place is drawn as a dot on the present-day municipality it lies in (several places can share one dot); 沙流 and
  // 十勝 as dashed outlines of their municipalities; 樺太 and 千島 as the two insets; wider regions only in the sidebar.
  const gX = g.append('g').attr('class', 'ainu'), muniBy = new Map(munis.map(f => [f.properties.n, f])), ains = $('#insets');
  const rad = n => 3 + 2.3 * Math.sqrt(n), yr = s => parseInt(s) || 9999;
  let A = null, aReg, aRegHit, aRegT, aDots, aDotT, aInset = [];
  const asf = { q: '' };
  function anchor(f, hint) {
    const gm = f.geometry, parts = gm.type === 'MultiPolygon' ? gm.coordinates.map(c => ({ type: 'Polygon', coordinates: c })) : [gm];
    const best = hint && parts.find(p => d3.polygonContains(p.coordinates[0], hint)) || parts.reduce((a, b) => d3.geoArea(b) > d3.geoArea(a) ? b : a);
    const c = d3.geoCentroid(best); return d3.geoContains(best, c) ? c : d3.geoCentroid(f);
  }
  function prepAinu(d) {
    const byPlace = {}; d.E.forEach((e, i) => e[7].forEach(p => (byPlace[p] = byPlace[p] || []).push(i)));
    const M = new Map();
    for (const [k, p] of Object.entries(d.places)) {
      if (!p.muni || !byPlace[k]) continue;
      if (!M.has(p.muni)) M.set(p.muni, { n: p.muni, places: [], works: new Set() });
      const m = M.get(p.muni); m.places.push(k); byPlace[k].forEach(i => m.works.add(i)); if (p.hint) m.hint = p.hint;
    }
    for (const m of M.values()) { m.at = anchor(muniBy.get(m.n), m.hint); m.works = [...m.works]; }
    const R = new Map();
    for (const [k, r] of Object.entries(d.regions)) {
      const o = Object.assign({ k, works: byPlace[k] || [] }, r);
      if (r.munis) { const set = new Set(r.munis); o.geo = topojson.merge(topo, topo.objects.munis.geometries.filter(x => set.has(x.properties.n))); o.at = r.lab || d3.geoCentroid(o.geo); }
      R.set(k, o);
    }
    return { E: d.E, P: d.places, R, M, byPlace, general: d.E.map((e, i) => e[7].length ? -1 : i).filter(i => i >= 0), insets: d.insets };
  }
  const aValid = k => !!A && (k === 'g' || k.startsWith('m:') && A.M.has(k.slice(2)) || k.startsWith('r:') && A.R.has(k.slice(2)) || k.startsWith('i:') && !!A.byPlace[k.slice(2)]);
  function aBuild() {
    const regs = [...A.R.values()].filter(r => r.geo);
    aRegHit = gX.append('g').selectAll('path').data(regs).join('path').attr('class', 'a-hit')
      .on('click', (e, r) => aSelect('r:' + r.k)).on('pointermove', (e, r) => tipAt(e, `${r.k}　${r.works.length}`)).on('pointerleave', tipOff);
    aReg = gX.append('g').selectAll('path').data(regs).join('path').attr('class', 'lv a-reg');
    aRegT = gX.append('g').selectAll('text').data(regs).join('text').attr('class', 'lab a-regt').text(r => r.k);
    const ds = [...A.M.values()].sort((a, b) => b.works.length - a.works.length);
    aDots = gX.append('g').selectAll('circle').data(ds).join('circle').attr('class', 'a-dot')
      .on('click', (e, m) => aSelect('m:' + m.n)).on('pointermove', (e, m) => tipAt(e, `${m.places.join('・')}（${mshort(m.n)}）　${m.works.length}`)).on('pointerleave', tipOff);
    aDotT = gX.append('g').selectAll('text').data(ds).join('text').attr('class', 'lab a-dott').text(m => m.places.join('・'));
    // insets: fixed in a corner of the map, outside the zoom
    ains.innerHTML = '';
    aInset = [['sakhalin', '樺太', 'Sakhalin', 116, 176], ['kurils', '千島', 'Kurils', 196, 176]].map(([key, rk, en, w, h]) => {
      const ins = A.insets[key], [x0, y0, x1, y1] = ins.box, r = A.R.get(rk);
      const fig = d3.select(ains).append('figure').attr('class', 'inset ' + key);
      fig.append('figcaption').html(`<span lang="ja">${rk}</span> ${en} <span class="n">${r.works.length}</span>`).on('click', () => aSelect('r:' + rk));
      const sv = fig.append('svg').attr('viewBox', `0 0 ${w} ${h}`).attr('width', w).attr('height', h);
      const pj = d3.geoConicConformal().rotate([-(x0 + x1) / 2, 0]).parallels([y0 + .5, y1 - .5])
        .fitExtent([[4, 4], [w - 4, h - 4]], { type: 'MultiPoint', coordinates: [[x0, y0], [x1, y0], [x0, y1], [x1, y1], [(x0 + x1) / 2, y0], [(x0 + x1) / 2, y1]] });
      const ip = d3.geoPath(pj);
      if (key === 'sakhalin') { sv.append('path').attr('class', 'b50').attr('d', ip({ type: 'LineString', coordinates: [[x0, 50], [x1, 50]] }));
        sv.append('text').attr('class', 'b50t').attr('x', w - 6).attr('y', pj([x1, 50])[1] - 3).text('50°N'); }
      const land = sv.selectAll('path.l').data(ins.land).join('path').attr('class', d => 'l ' + (d.k === 'x' ? 'ctx' : 'own'))
        .attr('d', d => ip({ type: 'Polygon', coordinates: d.c }))
        .on('click', (e, d) => { if (d.k !== 'x') aSelect(d.k.startsWith('i:') && A.byPlace[d.k.slice(2)] ? d.k : 'r:' + rk); })
        .on('pointermove', (e, d) => { if (d.k === 'x') return tipOff(); const i = d.k.startsWith('i:') && A.byPlace[d.k.slice(2)];
          tipAt(e, i ? `${d.k.slice(2)}（${rk}）　${i.length}` : `${rk} ${en}　${r.works.length}`); }).on('pointerleave', tipOff);
      const isl = Object.entries(A.P).filter(([k, p]) => p.island && p.region === rk && A.byPlace[k]);
      const dot = sv.selectAll('g.d').data(isl).join('g').attr('class', 'd').attr('transform', ([, p]) => `translate(${pj(p.island)})`)
        .on('click', (e, [k]) => aSelect('i:' + k)).on('pointermove', (e, [k]) => tipAt(e, `${k}　${A.byPlace[k].length}`)).on('pointerleave', tipOff);
      dot.append('circle').attr('class', 'a-dot').attr('r', ([k]) => rad(A.byPlace[k].length));
      dot.append('text').attr('class', 'lab a-dott').attr('x', ([k]) => -rad(A.byPlace[k].length) - 3).style('text-anchor', 'end').text(([k]) => k);
      return { rk, land, dot };
    });
    aDraw(); relabel(); aMark();
  }
  function aDraw() {
    if (!aDots) return;
    aReg.attr('d', r => path(r.geo)); aRegHit.attr('d', r => path(r.geo));
    aRegT.attr('x', r => proj(r.at)[0]).attr('y', r => proj(r.at)[1]);
    aDots.attr('cx', m => proj(m.at)[0]).attr('cy', m => proj(m.at)[1]);
    aDotT.attr('x', m => proj(m.at)[0]).attr('y', m => proj(m.at)[1]);
  }
  function aRelabel() {
    const on = st.l !== 'jp';
    gX.style('display', on && aDots ? null : 'none'); ains.hidden = !(on && aDots && ck('cInset'));
    document.querySelector('.page.dl').classList.toggle('l-ainu', st.l === 'ainu');
    if (!aDots) return;
    const lab = ck('cLab');
    aDots.attr('r', m => rad(m.works.length) / K);
    aDotT.attr('font-size', 11 / K).attr('stroke-width', 2.6 / K).attr('dx', m => (rad(m.works.length) + 3) / K).style('display', lab && K >= 2 ? null : 'none');
    aRegT.attr('font-size', 13 / K).attr('stroke-width', 3 / K).style('display', lab ? null : 'none');
  }
  function aMark() {
    if (aDots) aDots.classed('on', m => st.p === 'm:' + m.n);
    for (const x of aInset) { x.land.classed('on', d => st.p === 'r:' + x.rk && d.k !== 'x' || st.p === d.k); x.dot.classed('on', ([k]) => st.p === 'i:' + k); }
    document.querySelectorAll('#ainuBox button[data-ap]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ap === st.p));
  }
  function aSelect(key, quiet) {
    if (!aValid(key)) key = '';
    st.p = key; if (key) st.a = ''; asf.q = ''; writeHash();
    cur = null;
    if (key.startsWith('m:')) cur = muniBy.get(key.slice(2));
    if (key.startsWith('r:') && A.R.get(key.slice(2)).geo) cur = A.R.get(key.slice(2)).geo;
    hi.attr('d', cur ? path(cur) : null); aMark();
    if (!key) { empty(); return; }
    aPanel(); if (!quiet) side.scrollTop = 0;
  }
  const aItem = i => { const e = A.E[i], url = /^https?:\/\//.test(e[8]) ? e[8] : '';
    const tags = [e[4] && `<span class="k">${esc(e[4])}</span>`, e[1] && `<span title="Short name used for it in the bibliography">${esc(e[1])}</span>`,
      ...e[7].map(p => `<span class="pl">${esc(p)}</span>`)].join('');
    return `<li><span class="y">${esc(e[2] || '—')}</span><div><div class="t">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(e[3])}</a>` : esc(e[3])}</div><div class="a">${esc(e[0])}</div>
      ${e[5] || e[6] ? `<div class="in">${esc([e[5], e[6]].filter(Boolean).join(' · '))}</div>` : ''}${e[8] && !url ? `<div class="in nt">${esc(e[8])}</div>` : ''}${tags ? `<div class="tg">${tags}</div>` : ''}</div></li>`; };
  function aPanel() {
    const k = st.p, t = k[0], name = k.slice(2), kana = n => (A.P[n] || A.R.get(n) || {}).kana;
    let h, sub, note = '', chips = '', lists;
    const also = r => [`Also for ${r.k}${r.en ? ` <i>${esc(r.en)}</i>` : ''}`, r.works, false];
    if (k === 'g') { h = 'No place given'; sub = 'Ainu · works whose 方言 column is empty: general works, and texts or speakers placed nowhere in the bibliography'; lists = [['', A.general, true]]; }
    else if (t === 'm') {
      const m = A.M.get(name); h = mshort(name); sub = 'Ainu · present-day municipality · 北海道';
      lists = m.places.map(p => [`${esc(p)} <span class="kana">${esc(kana(p))}</span>`, A.byPlace[p], true]);
      for (const r of A.R.values()) if ((r.munis || []).includes(name) || r.all) lists.push(also(r));
      if (m.places.length > 1) note = 'These places share one dot: the map puts each place on the present-day municipality it lies in.';
    } else if (t === 'i') {
      const p = A.P[name]; h = name; sub = `Ainu · island · ${p.region}`;
      lists = [['', A.byPlace[name], true], also(A.R.get(p.region))];
    } else {
      const r = A.R.get(name); h = name; sub = `Ainu · region${r.en ? ` · <i>${esc(r.en)}</i>` : ''}`; note = r.note || '';
      const inside = [...A.M.values()].filter(m => r.all || (r.munis || []).includes(m.n));
      const isl = Object.keys(A.P).filter(p => A.P[p].region === name && A.byPlace[p]);
      if (inside.length || isl.length) chips = `<div class="lvh">Places inside, with their own works</div><div class="chips a-chips">${inside.map(m => `<button type="button" data-ap="m:${esc(m.n)}">${esc(m.places.join('・'))} <span>${m.works.length}</span></button>`).join('')}${isl.map(p => `<button type="button" data-ap="i:${esc(p)}">${esc(p)} <span>${A.byPlace[p].length}</span></button>`).join('')}</div>`;
      lists = [['', r.works, true]];
      if (name !== '北海道' && !r.inset && A.R.get('北海道')) lists.push(also(A.R.get('北海道')));
    }
    const kn = t !== 'm' && kana(name);
    side.innerHTML = `<h2>${esc(h)}${kn ? ` <span class="kana">${esc(kn)}</span>` : ''}</h2><div class="path">${sub}</div>${note ? `<div class="note">${esc(note)}</div>` : ''}${chips}
      <h3>Sources <span class="n">${lists[0][1].length}${lists.length > 1 ? ' here' : ''}</span></h3>
      <div class="sf"><input type="search" id="asQ" placeholder="Title, author, place" value="${esc(asf.q)}" aria-label="Filter sources"></div><div id="asList"></div>`;
    aLists(lists);
  }
  let aLast = null;
  function aLists(lists) {
    aLast = lists = lists || aLast;
    const q = mapFold(asf.q.trim()), ok = i => { if (!q) return true; const e = A.E[i]; return mapFold([e[0], e[1], e[3], e[5], e[6], e[7].join(' ')].join(' ')).includes(q); };
    const ord = a => a.filter(ok).sort((x, y) => yr(A.E[x][2]) - yr(A.E[y][2]));
    $('#asList').innerHTML = lists.map(([hd, ix, open]) => { const l = ord(ix); if (!l.length && !open) return '';
      const body = l.length ? `<ol class="src">${l.map(aItem).join('')}</ol>` : '<p class="muted">Nothing matches.</p>';
      return open ? `${hd ? `<div class="lvh">${hd} <span class="n">${l.length}</span></div>` : ''}${body}`
        : `<details class="also"${q ? ' open' : ''}><summary>${hd} <span class="n">${l.length}</span></summary>${body}</details>`; }).join('');
  }
  side.addEventListener('input', e => { if (e.target.id === 'asQ') { asf.q = e.target.value; aLists(); } });
  side.addEventListener('click', e => { const b = e.target.closest('button[data-ap]'); if (b) { aSelect(b.dataset.ap); aZoom(b.dataset.ap); } });
  function aZoom(k) {
    if (k.startsWith('m:')) zoomFeat(muniBy.get(k.slice(2)), 8);
    else if (k.startsWith('r:') && A.R.get(k.slice(2)).geo) zoomFeat(A.R.get(k.slice(2)).geo, 8);
  }
  const hokkaido = { type: 'FeatureCollection', features: munis.filter(f => f.properties.n.startsWith('北海道')) };
  function setMode(l, move) {
    const was = st.l; st.l = l;
    if (l === 'ainu' && st.a) select('');
    if (l === 'jp' && st.p) { st.p = ''; cur = null; hi.attr('d', null); }
    document.querySelectorAll('input[name=l]').forEach(r => r.checked = r.value === l);
    $('#byBox').hidden = l === 'ainu'; $('#ainuBox').hidden = $('#legendA').hidden = $('#insetOpt').hidden = l === 'jp';
    writeHash(); paint(); relabel(); aMark();
    if (!st.a && !st.p) empty();
    if (move && was === 'jp' && l !== 'jp') zoomFeat(hokkaido, 8);
  }
  function loadAinu() {
    return fetch('data/dialects/ainu.json?v=' + DV).then(r => r.json()).then(d => {
      A = prepAinu(d); aBuild();
      const n = k => (A.R.get(k) || { works: [] }).works.length;
      $('#ainuRegs').innerHTML = ['北海道', '道南', '道東', '石狩', '樺太', '千島'].filter(k => A.R.has(k)).map(k => `<button type="button" data-ap="r:${k}">${k} <span>${n(k)}</span></button>`).join('')
        + `<button type="button" data-ap="g">No place given <span>${A.general.length}</span></button>`;
      $('#ainuN').textContent = `${A.E.length} works, ${A.E.length - A.general.length} with a place`;
      for (const m of A.M.values()) for (const p of m.places) INDEX.push({ k: 'Ainu', label: p, sub: mshort(m.n), f: mapFold(p + ' ' + (A.P[p].kana || '') + ' ' + m.n), ap: 'm:' + m.n });
      for (const r of A.R.values()) INDEX.push({ k: 'Ainu region', label: r.k, sub: r.en || '', f: mapFold(r.k + ' ' + (r.kana || '') + ' ' + (r.en || '')), ap: 'r:' + r.k });
      for (const p of Object.keys(A.P)) if (A.P[p].island && A.byPlace[p]) INDEX.push({ k: 'Ainu', label: p, sub: A.P[p].region, f: mapFold(p + ' ' + A.P[p].kana), ap: 'i:' + p });
      if (st.p) { const p = st.p; if (aValid(p)) { aSelect(p, true); if (/^[mr]:/.test(p) && cur) aZoom(p); else if (st.l === 'ainu') zoomFeat(hokkaido, 8); } else { st.p = ''; writeHash(); } }
    }).catch(err => { console.error(err); $('#ainuN').textContent = 'The Ainu data could not be loaded.'; });
  }
  $('#ainuBox').addEventListener('click', e => { const b = e.target.closest('button[data-ap]'); if (b && A) aSelect(b.dataset.ap); });

  // ---------- controls ----------
  $('#legend').innerHTML = LV.slice().reverse().map(l => `<svg viewBox="0 0 40 12"><line x1="1" x2="39" y1="6" y2="6" stroke="currentColor" stroke-width="${l[2]}" opacity="${l[3]}"/></svg><span>${l[1]}</span>`).join('') +
    `<svg viewBox="0 0 40 12"><line x1="1" x2="39" y1="6" y2="6" stroke="#b3361f" stroke-width="7" opacity=".26"/><line x1="1" x2="39" y1="6" y2="6" stroke="currentColor" stroke-width=".7"/></svg><span>prefecture boundary, under the dialect line</span>` +
    `<svg viewBox="0 0 40 12"><line x1="1" x2="39" y1="6" y2="6" stroke="#c8780a" stroke-width="1.6" stroke-dasharray="2 3"/></svg><span>municipality split by a traced line</span>` +
    `<span class="sw" id="srcsw">${SRC.map(c => `<i style="background:${c}"></i>`).join('')}</span><span>sources on the area: 0, 1–9, 10–29, 30–79, 80+</span>`;
  $('#legendAinu').innerHTML = [1, 5, 15].map(n => `<svg viewBox="0 0 40 24"><circle cx="20" cy="12" r="${rad(n)}" class="a-dot"/></svg><span>${n} work${n > 1 ? 's' : ''} on the places in one municipality</span>`).join('') +
    `<svg viewBox="0 0 40 12"><line x1="1" x2="39" y1="6" y2="6" class="a-reg"/></svg><span>region drawn from present-day municipalities (沙流, 十勝)</span>`;
  // search: dialect areas and present-day municipalities, in one results list (mapsearch.js)
  const areaName = k => { const f = k && byKey.get(k); return f ? f.properties.name : ''; };
  const INDEX = [
    ...[...byKey.values()].map(f => ({ k: 'area', label: f.properties.name, sub: f.properties.pref, f: mapFold(f.properties.name + ' ' + f.properties.pref), area: f.properties.key })),
    ...munis.map(f => ({ k: 'municipality', label: f.properties.n, sub: areaName(((meta.muni2[f.properties.n] || [])[0] || [])[0]), f: mapFold(f.properties.n), muni: f })),
  ];
  mapSearch($('#q'), $('#results'),
    s => INDEX.filter(x => x.f.includes(s)).sort((a, b) => (a.f.startsWith(s) ? 0 : 1) - (b.f.startsWith(s) ? 0 : 1) || a.label.length - b.label.length).slice(0, 12),
    h => {
      if (h.ap) { if (st.l === 'jp') setMode('ainu'); aSelect(h.ap); h.ap.startsWith('i:') || h.ap === 'r:樺太' || h.ap === 'r:千島' || h.ap === 'r:北海道' ? zoomFeat(hokkaido, 8) : aZoom(h.ap); return; }
      if (h.area && st.l === 'ainu') setMode('both');
      if (h.area) { select(h.area); zoomFeat(byKey.get(h.area)); return; }
      if (st.l === 'ainu') { const f = h.muni; zoomFeat(f); if (A && A.M.has(f.properties.n)) aSelect('m:' + f.properties.n); else { cur = f; hi.attr('d', path(f)); } return; }
      const f = h.muni, as = meta.muni2[f.properties.n] || []; zoomFeat(f);
      if (as.length) select(as[0][0]); cur = f; hi.attr('d', path(f));
    });
  mapEscape(() => { if (st.a) select(''); if (st.p) aSelect(''); });
  document.querySelectorAll('input[name=by]').forEach(r => r.addEventListener('change', () => { st.by = r.value; writeHash(); paint(); relabel(); }));
  document.querySelectorAll('input[name=l]').forEach(r => r.addEventListener('change', () => setMode(r.value, true)));
  ['cPref', 'cMuni', 'cSplit', 'cLab', 'cAnn', 'cInset'].forEach(id => $('#' + id).addEventListener('change', relabel));
  $('#flags').innerHTML = meta.flags.map((f, i) => `<button type="button" class="flag" data-i="${i}">${esc(f[0])}</button>`).join('') + `<p>${splits.length} present-day municipalities are split along traced lines.</p>`;
  $('#flags').addEventListener('click', e => { const b = e.target.closest('.flag'); if (b) { const f = meta.flags[+b.dataset.i]; zoomTo(f[1], f[2], f[3]); } });

  readHash(); document.querySelectorAll('input[name=by]').forEach(r => r.checked = r.value === st.by);
  const p0 = st.p; setMode(st.l); st.p = p0;
  draw(); if (st.a) { select(st.a, true); zoomFeat(byKey.get(st.a)); } else if (st.l === 'ainu' && !st.p) zoomFeat(hokkaido, 8);
  addEventListener('hashchange', () => { const a = st.a, by = st.by, l = st.l, p = st.p; readHash(); const np = st.p; st.p = p;
    if (l !== st.l) setMode(st.l); if (by !== st.by) { document.querySelectorAll('input[name=by]').forEach(r => r.checked = r.value === st.by); paint(); relabel(); }
    if (a !== st.a) select(st.a); if (np !== st.p && A) aSelect(np); });
  new ResizeObserver(() => { fit(); draw(); }).observe(svg.node());

  loadAinu();
  srcP = fetch('data/dialects/sources.json?v=' + DV).then(r => r.json()).then(d => { S = d; if (st.by === 'src') paint(); sources(); }).catch(() => { srcP = false; sources(); });
}).catch(err => { $('#status').textContent = 'Could not load the map data.'; console.error(err); });
}

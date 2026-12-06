// xoj mjun · Dialect areas of Japan. Data: data/dialects/ (areas.topo.json, meta.json, sources.json), built by tools/dialects/.
// Address: dialects.html#a=<prefecture:area>&by=<L2|L1|L0|src>
{
const DV = '2';   // data version: bump when b/data/dialects/ is rebuilt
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

const st = { a: '', by: 'L2' };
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
    relabel();
  }
  function relabel() {
    const lv = st.by === 'L1' || st.by === 'L0' ? 'L1' : 'L2', sc = proj.scale(), lab = ck('cLab');
    grpT.text(d => { const [l, n] = d[0].split('|'); return l === lv ? short(n) : ''; }).attr('font-size', 13 / K).attr('stroke-width', 3 / K).style('display', K < 2.4 && lab ? null : 'none');
    subT.attr('font-size', 11 / K).attr('stroke-width', 2.6 / K).style('display', d => { if (!lab || K < 2.4) return 'none'; const a = meta.lab[d.properties.key][2] * sc * sc * K * K / 3300; return a > (K > 6 ? 40 : 220) ? null : 'none'; });
    splitP.style('display', ck('cSplit') && K >= 3 ? null : 'none');
    ann.style('display', ck('cAnn') ? null : 'none'); annT.style('display', K >= 3 ? null : 'none').attr('font-size', 11 / K).attr('stroke-width', 2.6 / K).attr('y', -9 / K);
    ann.select('circle').attr('r', 4 / K).attr('stroke-width', 1.5);
    prefP.style('display', ck('cPref') ? null : 'none'); muniP.style('display', ck('cMuni') ? null : 'none');
  }
  const zoom = d3.zoom().scaleExtent([1, 60]).on('zoom', e => { g.attr('transform', e.transform); if (Math.abs(e.transform.k - K) > 1e-6) { K = e.transform.k; relabel(); } });
  svg.call(zoom);
  $('#zin').onclick = () => svg.transition().call(zoom.scaleBy, 1.6);
  $('#zout').onclick = () => svg.transition().call(zoom.scaleBy, 1 / 1.6);
  $('#zfit').onclick = () => svg.transition().call(zoom.transform, d3.zoomIdentity);
  const zoomTo = (lon, lat, k) => { const [x, y] = proj([lon, lat]); svg.transition().duration(700).call(zoom.transform, d3.zoomIdentity.translate(W() / 2, H() / 2).scale(k).translate(-x, -y)); };
  const zoomFeat = f => { const [[x0, y0], [x1, y1]] = path.bounds(f); const k = Math.min(40, .8 / Math.max((x1 - x0) / W(), (y1 - y0) / H()));
    svg.transition().duration(700).call(zoom.transform, d3.zoomIdentity.translate(W() / 2, H() / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2)); };
  const tip = $('#tip');
  fills.on('pointermove', (e, d) => { const r = svg.node().getBoundingClientRect(); tip.hidden = false;
    tip.textContent = `${d.properties.pref}・${d.properties.name}` + (S ? `　${nsrc(d.properties.key)}` : '');
    tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; })
    .on('pointerleave', () => tip.hidden = true).on('click', (e, d) => select(d.properties.key));

  // ---------- address ----------
  function readHash() { const h = new URLSearchParams(location.hash.slice(1)); st.a = byKey.has(h.get('a')) ? h.get('a') : ''; st.by = ['L2', 'L1', 'L0', 'src'].includes(h.get('by')) ? h.get('by') : 'L2'; }
  function writeHash() { const h = new URLSearchParams(); if (st.a) h.set('a', st.a); if (st.by !== 'L2') h.set('by', st.by); const s = h.toString(); history.replaceState(null, '', s ? '#' + s : location.pathname); }

  // ---------- panel ----------
  const side = $('#side');
  const noteFor = p => meta.notes[p.key] || meta.notes[p.pref + ':*'] || '';
  function select(key, quiet) {
    st.a = key; writeHash(); sf.n = 150;
    const f = byKey.get(key); cur = f || null; hi.attr('d', f ? path(f) : null);
    if (!f) { side.innerHTML = '<div class="empty">Click an area for its place in the scheme, its municipalities and the literature on it.</div>'; return; }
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

  // ---------- controls ----------
  $('#legend').innerHTML = LV.slice().reverse().map(l => `<svg viewBox="0 0 40 12"><line x1="1" x2="39" y1="6" y2="6" stroke="currentColor" stroke-width="${l[2]}" opacity="${l[3]}"/></svg><span>${l[1]}</span>`).join('') +
    `<svg viewBox="0 0 40 12"><line x1="1" x2="39" y1="6" y2="6" stroke="#b3361f" stroke-width="7" opacity=".26"/><line x1="1" x2="39" y1="6" y2="6" stroke="currentColor" stroke-width=".7"/></svg><span>prefecture boundary, under the dialect line</span>` +
    `<svg viewBox="0 0 40 12"><line x1="1" x2="39" y1="6" y2="6" stroke="#c8780a" stroke-width="1.6" stroke-dasharray="2 3"/></svg><span>municipality split by a traced line</span>` +
    `<span class="sw" id="srcsw">${SRC.map(c => `<i style="background:${c}"></i>`).join('')}</span><span>sources on the area: 0, 1–9, 10–29, 30–79, 80+</span>`;
  // search: dialect areas and present-day municipalities, in one results list (mapsearch.js)
  const areaName = k => { const f = k && byKey.get(k); return f ? f.properties.name : ''; };
  const INDEX = [
    ...[...byKey.values()].map(f => ({ k: 'area', label: f.properties.name, sub: f.properties.pref, f: mapFold(f.properties.name + ' ' + f.properties.pref), area: f.properties.key })),
    ...munis.map(f => ({ k: 'municipality', label: f.properties.n, sub: areaName(((meta.muni2[f.properties.n] || [])[0] || [])[0]), f: mapFold(f.properties.n), muni: f })),
  ];
  mapSearch($('#q'), $('#results'),
    s => INDEX.filter(x => x.f.includes(s)).sort((a, b) => (a.f.startsWith(s) ? 0 : 1) - (b.f.startsWith(s) ? 0 : 1) || a.label.length - b.label.length).slice(0, 12),
    h => {
      if (h.area) { select(h.area); zoomFeat(byKey.get(h.area)); return; }
      const f = h.muni, as = meta.muni2[f.properties.n] || []; zoomFeat(f);
      if (as.length) select(as[0][0]); cur = f; hi.attr('d', path(f));
    });
  mapEscape(() => { if (st.a) select(''); });
  document.querySelectorAll('input[name=by]').forEach(r => r.addEventListener('change', () => { st.by = r.value; writeHash(); paint(); relabel(); }));
  ['cPref', 'cMuni', 'cSplit', 'cLab', 'cAnn'].forEach(id => $('#' + id).addEventListener('change', relabel));
  $('#flags').innerHTML = meta.flags.map((f, i) => `<button type="button" class="flag" data-i="${i}">${esc(f[0])}</button>`).join('') + `<p>${splits.length} present-day municipalities are split along traced lines.</p>`;
  $('#flags').addEventListener('click', e => { const b = e.target.closest('.flag'); if (b) { const f = meta.flags[+b.dataset.i]; zoomTo(f[1], f[2], f[3]); } });

  readHash(); document.querySelectorAll('input[name=by]').forEach(r => r.checked = r.value === st.by);
  draw(); if (st.a) { select(st.a, true); zoomFeat(byKey.get(st.a)); }
  addEventListener('hashchange', () => { const a = st.a, by = st.by; readHash(); if (by !== st.by) { document.querySelectorAll('input[name=by]').forEach(r => r.checked = r.value === st.by); paint(); relabel(); } if (a !== st.a) select(st.a); });
  new ResizeObserver(() => { fit(); draw(); }).observe(svg.node());

  srcP = fetch('data/dialects/sources.json?v=' + DV).then(r => r.json()).then(d => { S = d; if (st.by === 'src') paint(); sources(); }).catch(() => { srcP = false; sources(); });
}).catch(err => { $('#status').textContent = 'Could not load the map data.'; console.error(err); });
}

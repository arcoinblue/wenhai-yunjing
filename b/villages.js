// xoj mjun · Ryukyuan villages: Okinawa, Miyako and Yaeyama by 間切, Amami to Yoron by municipality. Data: data/villages.json (built by tools/build_villages.py).
// Address: villages.html#m=<間切>&q=<search>&by=<kind|magiri|share|acc>&areas=0
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DV = '4';   // data version: bump when b/data/villages.json is rebuilt
  const KINDS = [['old', 'Old village'], ['M', 'Old village that took in yadui'], ['Y', 'Yadui 屋取'], ['y', 'Dependent yadui'],
    ['N', 'Recent village'], ['na', 'Village (no settlement data)'],
    ['az', 'Amami: 大字'], ['sk', 'Amami: settlement, not a 大字'], ['tw', 'Amami: newer town (町)']];
  const KL = Object.fromEntries(KINDS);
  const SHAPE = {
    old: '<circle class="f" r="4.3"/>',
    M: '<circle class="f" r="4.3"/><circle class="ring" r="7.4"/>',
    Y: '<path class="f" d="M0-6L6 0 0 6-6 0Z"/>',
    y: '<path class="f" d="M0-4.4L4.4 0 0 4.4-4.4 0Z"/>',
    N: '<path class="f" d="M0-5.8L5.2 3.6H-5.2Z"/>',
    na: '<circle class="f" r="3.4"/>',
    az: '<circle class="f" r="3.8"/>',
    sk: '<rect class="f" x="-3" y="-3" width="6" height="6"/>',
    tw: '<rect class="f" x="-3.2" y="-3.2" width="6.4" height="6.4"/>',
  };
  const icon = k => `<svg viewBox="-8 -8 16 16" aria-hidden="true"><g class="mk k-${k}">${SHAPE[k]}</g></svg>`;
  const ACC = { 0: 'class 0 (⓪)', 1: 'class 1 (①)', var: 'heard both ways', cmp: 'marked word by word', x: 'not known', '': 'no mark' };
  const ac = a => `<i class="ac ac-${a}" title="Accent: ${esc(ACC[a])}"></i>`;
  const shf = s => String(s || '').replace(/(^|\s)x$/, '').trim();   // the sheet writes x for a form or an accent that is not known
  const REGS_AM = ['奄美大島', '喜界島', '徳之島', '沖永良部島', '与論島'];
  const BINS = [[0, 's0', '0'], [0.1, 's1', 'under 10 %'], [0.25, 's2', '10–25 %'], [0.4, 's3', '25–40 %'], [2, 's4', '40 % or more']];
  const bin = s => s == null ? 'sx' : s === 0 ? 's0' : BINS.find(b => s < b[0])[1];
  // zoom presets: [label, lon0, lat0, lon1, lat1]
  const PRESETS = [['All', 122.9, 24.0, 130.1, 28.6], ['奄美大島', 129.12, 28.0, 129.75, 28.55], ['喜界', 129.88, 28.26, 130.06, 28.39],
    ['徳之島', 128.86, 27.65, 129.06, 27.9], ['沖永良部・与論', 128.38, 26.99, 128.73, 27.46], ['国頭', 127.82, 26.43, 128.34, 26.89], ['中頭', 127.66, 26.2, 128.02, 26.47],
    ['島尻', 127.62, 26.06, 127.86, 26.25], ['首里・那覇', 127.655, 26.19, 127.74, 26.245], ['伊平屋・伊是名', 127.86, 26.88, 128.05, 27.1],
    ['久米・慶良間', 126.68, 26.12, 127.5, 26.62], ['宮古', 124.6, 24.62, 125.5, 24.97], ['八重山', 123.65, 24.0, 124.36, 24.62]];

  let D = null, MI = {}, V = {};
  let st = { m: '', q: '', by: 'kind', areas: 1 };
  let svg = null, vb = null, hits = null;

  // ---------- address ----------
  function readHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    st.m = MI[h.get('m')] ? h.get('m') : ''; st.q = h.get('q') || ''; st.by = h.get('by') || 'kind'; st.areas = h.get('areas') === '0' ? 0 : 1;
  }
  function writeHash() {
    const h = new URLSearchParams();
    if (st.m) h.set('m', st.m);
    if (st.q) h.set('q', st.q);
    if (st.by !== 'kind') h.set('by', st.by);
    if (!st.areas) h.set('areas', '0');
    const s = h.toString();
    history.replaceState(null, '', s ? '#' + s : location.pathname);
  }

  // ---------- sidebar ----------
  const counts = n => KINDS.filter(([k]) => n[k]).map(([k]) => `<i class="b-${k}" style="flex:${n[k]}" title="${esc(KL[k])}: ${n[k]}"></i>`).join('');
  const total = n => Object.values(n).reduce((a, b) => a + b, 0);
  const plain = s => String(s || '').replace(/\s*(0\/1|1\/0|0|1|x)(?=$|[\s,(])/g, '').split(',')[0].trim();
  function sidebar() {
    const max = Math.max(...D.magiri.map(m => total(m.n)));
    $('#mlist').innerHTML = D.regions.map(rg => {
      const ms = D.magiri.filter(m => m.region === rg);
      if (!ms.length) return '';
      return `<div class="rg"><div class="rg-h">${esc(rg)}</div>${ms.map(m => `<a class="mi" href="#m=${encodeURIComponent(m.id)}" data-m="${esc(m.id)}">
        <span class="nm">${esc(m.name)}${m.shuri ? `<small>${esc(plain(m.shuri))}</small>` : m.former ? `<small class="fm">${esc(m.former)}</small>` : ''}</span><span class="n">${total(m.n)}</span>
        <span class="bar" style="width:${Math.max(18, 100 * total(m.n) / max)}%">${counts(m.n)}</span></a>`).join('')}</div>`;
    }).join('');
    $('#mlist').addEventListener('click', e => {
      const a = e.target.closest('.mi'); if (!a) return;
      e.preventDefault(); select(a.dataset.m === st.m ? '' : a.dataset.m, true);
    });
  }
  function markSidebar() {
    $$('#mlist .mi').forEach(a => a.classList.toggle('on', a.dataset.m === st.m));
    const on = $('#mlist .mi.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }

  // ---------- main ----------
  function shell() {
    const nv = D.vil.length, na = D.magiri.filter(isAm).length;
    $('#vilMain').innerHTML = `<div class="vin">
      <h2 class="pg">Villages and yadui <span class="n">${nv} places · ${D.magiri.length - na} 間切 · ${na} Amami municipalities</span></h2>
      <p class="muted lede">The villages of each 間切 with their names in Shuri (沖縄語辞典) and, for Okinawa, the kind of settlement
        (<i>The Linguistic Atlas of the Pacific Area</i>): old villages, yadui (屋取) and recent villages. From Amami to Yoron, today's 大字,
        older settlements and newer towns with their readings and administrative units. Choose a 間切 or municipality on the left or on the map
        for its villages; hover over a village for its name and where its position comes from.</p>
      <div class="mapbar">
        <label>Colour by <select id="by">
          <option value="kind">kind of settlement</option><option value="magiri">間切</option>
          <option value="share">share of yadui</option><option value="acc">accent of the name</option></select></label>
        <label class="ck"><input type="checkbox" id="areas"> 間切 areas</label>
        <span class="zoom">${PRESETS.map((p, i) => `<button type="button" class="btn sm" data-z="${i}">${esc(p[0])}</button>`).join('')}</span>
      </div>
      <div class="mapbox"><svg id="vmap" viewBox="${D.view.join(' ')}" role="img" aria-label="Map of the villages of Amami, Okinawa, Miyako and Yaeyama">
        <defs><linearGradient id="half"><stop offset="50%" stop-color="#fff"/><stop offset="50%" stop-color="#16202e"/></linearGradient>
        <pattern id="nodata" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#f3f6fa"/><line x1="0" y1="0" x2="0" y2="6" stroke="#c5cfdb" stroke-width="2"/></pattern></defs>
        <path class="land" d="${D.land}"/><g id="gA"></g><g id="gT"></g><g id="gM"></g><g id="gL"></g></svg>
        <div class="maptip" id="tip" hidden></div><div class="mapkey" id="key"></div></div>
      <div id="vt"></div>
      <p class="gen-names">Names for the land in 沖縄語辞典: ${D.general.map(g => `<b>${esc(g.t)}</b> <i>${esc(g.s)}</i> (${esc(g.note.replace(/を言う$/, ''))})`).join(' · ')}.</p>
    </div>`;
    svg = $('#vmap'); vb = D.view.slice();
    $('#gA').innerHTML = D.magiri.filter(m => m.area).map(m => `<path class="ar" data-m="${esc(m.id)}" d="${m.area}"/>`).join('');
    $('#gT').innerHTML = D.vil.filter(v => v.parent && V[v.parent]).map(v => {
      const p = V[v.parent]; return `<line class="tether" x1="${v.x}" y1="${v.y}" x2="${p.x}" y2="${p.y}"/>`;
    }).join('');
    $('#gM').innerHTML = D.vil.map(v => `<g class="mk k-${v.cls} a-${v.acc}" data-r="${v.row}" data-x="${v.x}" data-y="${v.y}">${SHAPE[v.cls]}</g>`).join('');
    $('#gL').innerHTML = D.labels.map(l => `<text class="rl lv${l.lv}" x="${l.x}" y="${l.y}" text-anchor="middle">${esc(l.t)}<tspan class="s" x="${l.x}" dy="1.15em">${esc(l.s)}</tspan></text>`).join('')
      + D.magiri.map(m => `<text class="ml" x="${m.lab[0]}" y="${m.lab[1]}" text-anchor="middle">${esc(m.name)}</text>`).join('')
      + D.vil.map(v => `<text class="vl" x="${v.x}" y="${v.y}" data-x="${v.x}">${esc(v.kanji || v.kana)}</text>`).join('');
    wireMap();
    $('#by').addEventListener('change', e => { st.by = e.target.value; writeHash(); paint(); });
    $('#areas').addEventListener('change', e => { st.areas = e.target.checked ? 1 : 0; writeHash(); paint(); });
    $$('.zoom .btn').forEach(b => b.addEventListener('click', () => { const p = PRESETS[+b.dataset.z]; fitLL(p[1], p[2], p[3], p[4]); }));
  }

  // ---------- map: view ----------
  const K = () => D.k * 100;
  function fit(x0, y0, x1, y1, pad = 0.08) {
    const r = svg.getBoundingClientRect(), asp = (r.width || 800) / (r.height || 600);
    let w = Math.max(x1 - x0, 4), h = Math.max(y1 - y0, 3);
    w *= 1 + 2 * pad; h *= 1 + 2 * pad;
    if (w / h < asp) w = h * asp; else h = w / asp;
    setVB([(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h]);
  }
  const fitLL = (lo0, la0, lo1, la1) => fit(lo0 * K(), -la1 * 100, lo1 * K(), -la0 * 100, 0.02);
  function setVB(v) { vb = v; svg.setAttribute('viewBox', v.map(n => n.toFixed(3)).join(' ')); sizeMarks(); }
  function scale() { const r = svg.getBoundingClientRect(); return Math.min(r.width / vb[2], r.height / vb[3]) || 1; }
  function sizeMarks() {
    const sc = scale(), w = vb[2], s = (w > 300 ? 0.5 : w > 150 ? 0.55 : w > 60 ? 0.75 : 1) / sc;
    $$('#gM .mk').forEach(g => g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) scale(${s.toFixed(4)})`));
    const fs = px => (px / sc).toFixed(3) + 'px', sw = (3 / sc).toFixed(3);
    $$('#gL text.rl').forEach(t => { t.style.fontSize = fs(t.classList.contains('lv0') ? 15 : 13); t.style.strokeWidth = sw;
      t.style.display = (t.classList.contains('lv0') ? w > 130 : w > 18 && w <= 60) ? '' : 'none'; });
    $$('#gL text.ml').forEach(t => { t.style.fontSize = fs(12.5); t.style.strokeWidth = sw; t.style.display = w <= 130 && w > 9 ? '' : 'none'; });
    const showV = w <= 16;
    $$('#gL text.vl').forEach(t => { t.style.display = showV ? '' : 'none';
      if (showV) { t.style.fontSize = fs(11.5); t.style.strokeWidth = sw; t.setAttribute('dx', (8 / sc).toFixed(3)); t.setAttribute('dy', (4 / sc).toFixed(3)); } });
  }
  function wireMap() {
    const toSvg = (cx, cy) => {
      const r = svg.getBoundingClientRect(), sc = scale();
      const ox = (r.width - vb[2] * sc) / 2, oy = (r.height - vb[3] * sc) / 2;
      return [vb[0] + (cx - r.left - ox) / sc, vb[1] + (cy - r.top - oy) / sc, sc];
    };
    const zoomAt = (x, y, f) => {
      const w = Math.min(D.view[2] * 1.3, Math.max(1.2, vb[2] * f)), h = vb[3] * w / vb[2];
      setVB([x - (x - vb[0]) * w / vb[2], y - (y - vb[1]) * h / vb[3], w, h]);
    };
    svg.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = toSvg(e.clientX, e.clientY); zoomAt(x, y, Math.exp(e.deltaY * 0.0015)); }, { passive: false });
    const ptrs = new Map(); let drag = null, pinch = null, moved = false;
    svg.addEventListener('pointerdown', e => {
      ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = false;
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), vb: vb.slice() }; drag = null; return; }
      drag = { x: e.clientX, y: e.clientY, vb: vb.slice() }; svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const [x, y] = toSvg((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); zoomAt(x, y, pinch.d / d); pinch.d = d; moved = true; return;
      }
      if (!drag) return;
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 4) { moved = true; svg.classList.add('drag'); }
      if (moved) { const sc = scale(); setVB([drag.vb[0] - (e.clientX - drag.x) / sc, drag.vb[1] - (e.clientY - drag.y) / sc, vb[2], vb[3]]); }
    });
    const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) { drag = null; svg.classList.remove('drag'); } };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    svg.addEventListener('click', e => {
      if (moved) return;
      const g = e.target.closest('.mk');
      if (g) { const v = V[g.dataset.r]; select(v.m, false, v.row); return; }
      const a = e.target.closest('.ar');
      if (a && st.areas) select(a.dataset.m === st.m ? '' : a.dataset.m, true);
    });
    const tip = $('#tip');
    svg.addEventListener('pointerover', e => {
      const g = e.target.closest('.mk'); if (!g) return;
      tip.innerHTML = tipHtml(V[g.dataset.r]); tip.hidden = false;
      const r = $('.mapbox').getBoundingClientRect(), cr = g.getBoundingClientRect();
      let x = cr.right - r.left + 10, y = cr.top - r.top - 6;
      if (x + 260 > r.width) x = cr.left - r.left - 262;
      tip.style.left = Math.max(4, x) + 'px'; tip.style.top = Math.max(4, Math.min(y, r.height - tip.offsetHeight - 4)) + 'px';
    });
    svg.addEventListener('pointerout', e => { if (e.target.closest('.mk')) tip.hidden = true; });
    new ResizeObserver(sizeMarks).observe(svg);
  }
  function tipHtml(v) {
    const m = MI[v.m], rel = v.rel && V[v.rel];
    if (v.adm) return `<div><b>${esc(v.kanji)}</b> ${esc(v.kana)}</div>
      <div class="ln">${esc(KL[v.cls].replace(/^Amami: /, ''))}</div>
      <div class="ln">${esc(v.adm)}${m.former ? ` (${esc(m.former)})` : ''}</div>
      ${v.shoho ? `<div class="ln">正保琉球国絵図 (1649): ${esc(v.shoho)}</div>` : ''}
      ${showIsl(v) ? `<div class="ln">${esc(v.isl)}</div>` : ''}
      <div class="ps">Position: ${esc(posTxt(v))}</div>`;
    const relTxt = v.cls === 'y' && rel ? `, of ${esc(rel.kanji || rel.kana)}` : '';
    return `<div><b>${esc(v.kanji || v.kana)}</b> ${v.kanji ? esc(v.kana) : ''}</div>
      <div><span class="sh">${esc(shf(v.shuri) || '—')}</span>${shf(v.shuri) ? ac(v.acc) : ''}</div>
      <div class="ln">${esc(KL[v.cls])}${relTxt}</div>
      <div class="ln">${esc(m.name)} · ${esc(m.region)}${v.isl !== '沖縄本島' ? ` · ${esc(v.isl)}` : ''}</div>
      ${v.note && !(v.cls === 'y' && rel) ? `<div class="ln">備考: ${esc(v.note)}</div>` : ''}
      <div class="ps">Position: ${esc(posTxt(v))}</div>`;
  }
  const isAm = m => REGS_AM.includes(m.region);
  const showIsl = v => v.isl !== '沖縄本島' && v.isl !== MI[v.m].region;
  const posTxt = v => (v.pos.startsWith('at ') ? `at its village (${v.pos.slice(3)})` : v.pos) + (v.moved ? '; moved off a shared point' : '');

  // ---------- map: paint ----------
  function paint() {
    $('#by').value = st.by; $('#areas').checked = !!st.areas;
    svg.classList.toggle('no-areas', !st.areas);
    ['magiri', 'share', 'acc'].forEach(b => svg.classList.toggle('by-' + b, st.by === b));
    $$('#gA .ar').forEach(a => {
      const m = MI[a.dataset.m];
      a.setAttribute('class', 'ar' + (st.by === 'magiri' ? ` c${m.col}` : st.by === 'share' ? ` ${bin(m.share)}` : '') + (a.dataset.m === st.m ? ' on' : ''));
    });
    if (st.by === 'magiri' || st.by === 'share') { if (!st.areas) { st.areas = 1; $('#areas').checked = true; svg.classList.remove('no-areas'); } }
    $$('#gM .mk').forEach(g => { g.classList.toggle('dim', !!hits && !hits.has(+g.dataset.r)); g.classList.toggle('hit', !!hits && hits.has(+g.dataset.r) && hits.size < 60); });
    key();
  }
  function key() {
    const k = $('#key');
    if (st.by === 'share') {
      const sw = c => `<svg viewBox="0 0 14 10"><rect width="14" height="10" class="${c}" stroke="#9aabc0"/></svg>`;
      k.innerHTML = `<div class="ttl">Yadui (Y + y) among a 間切's villages</div>${BINS.map(b => `<span>${sw(b[1])}${b[2]}</span>`).join('')}<span>${sw('sx')}no settlement data</span>`;
    } else if (st.by === 'acc') {
      k.innerHTML = `<div class="ttl">Accent of the name (沖縄語辞典)</div>${[['0', 'class 0 ⓪'], ['1', 'class 1 ①'], ['var', 'heard both ways'], ['cmp', 'a mark on each word'], ['x', 'not known']]
        .map(([a, t]) => `<span><svg viewBox="-8 -8 16 16" class="by-acc"><g class="mk k-old a-${a}"><circle class="f" r="5"/></g></svg>${t}</span>`).join('')}<div class="ln">Shapes as for kind of settlement</div>`;
    } else {
      k.innerHTML = `${st.by === 'magiri' ? '<div class="ttl">間切 (colours only tell neighbours apart)</div>' : ''}${KINDS.map(([c, t]) => `<span>${icon(c)}${esc(t)}</span>`).join('')}
        <span><svg viewBox="0 0 16 16"><line x1="1" y1="14" x2="15" y2="2" class="tether" stroke="#2a64a8" stroke-dasharray="3 2"/></svg>belongs to</span>`;
    }
  }

  // ---------- table ----------
  const sortNo = (a, b) => (+a.no || 999) - (+b.no || 999) || a.row - b.row;
  function rowHtml(v, withM) {
    const rel = v.rel && V[v.rel];
    const note = v.adm ? (v.shoho ? `${withM ? '正保: ' : ''}${esc(v.shoho)}` : '') : v.cls === 'y' && rel ? `of ${esc(rel.kanji || rel.kana)}` : esc(v.note);
    return `<tr data-r="${v.row}">${withM ? `<td class="jp">${esc(MI[v.m].name)}</td>` : `<td class="no">${esc(v.no)}</td>`}
      <td class="kd">${icon(v.cls)} ${esc(KL[v.cls].replace(/ 屋取$/, '').replace(/^Amami: /, ''))}</td>
      <td class="nm">${esc(v.kanji || '')}</td><td class="jp">${esc(v.kana)}</td>
      ${v.adm ? `<td class="jp">${esc(v.adm)}</td>` : `<td class="sh">${esc(shf(v.shuri))}${shf(v.shuri) ? ac(v.acc) : ''}</td>`}<td class="jp">${note}</td>
      <td class="jp">${showIsl(v) ? esc(v.isl) : ''}</td><td class="ps">${esc(posTxt(v))}</td></tr>`;
  }
  function table(hl) {
    const box = $('#vt');
    if (hits) {
      const vs = [...hits].map(r => V[r]).sort((a, b) => D.magiri.indexOf(MI[a.m]) - D.magiri.indexOf(MI[b.m]) || sortNo(a, b));
      box.innerHTML = `<div class="mh"><h3>“${esc(st.q)}”</h3><span class="rg">${vs.length} village${vs.length === 1 ? '' : 's'}</span></div>
        ${vs.length ? `<table class="vt"><thead><tr><th>間切</th><th>Kind</th><th>漢字</th><th>かな</th><th>Shuri / unit</th><th>備考 / 正保</th><th>Island</th><th>Position</th></tr></thead>
        <tbody>${vs.slice(0, 400).map(v => rowHtml(v, true)).join('')}</tbody></table>` : '<p class="muted">No village matches.</p>'}`;
    } else if (st.m) {
      const m = MI[st.m], vs = D.vil.filter(v => v.m === st.m).sort(sortNo), am = isAm(m);
      box.innerHTML = `<div class="mh"><h3>${esc(m.name)}</h3>${m.kana ? `<span class="rg">${esc(m.kana)}</span>` : ''}${m.former ? `<span class="rg">${esc(m.former)}</span>` : ''}
        ${m.shuri ? `<span class="sh">${esc(m.shuri)}</span>` : ''}<span class="rg">${esc(m.region)}</span>
        <span class="cnt">${KINDS.filter(([k]) => m.n[k]).map(([k, t]) => `<span title="${esc(t)}">${icon(k)}${m.n[k]}</span>`).join('')}
        ${m.share != null ? `<span>yadui ${Math.round(m.share * 100)} %</span>` : ''}</span></div>
        <table class="vt"><thead><tr><th class="no">${am ? '' : 'No.'}</th><th>Kind</th><th>漢字</th><th>かな</th><th>${am ? 'Administrative unit' : 'Shuri'}</th><th>${am ? '正保琉球国絵図 (1649)' : '備考'}</th><th>Island</th><th>Position</th></tr></thead>
        <tbody>${vs.map(v => rowHtml(v, false)).join('')}</tbody></table>`;
    } else {
      box.innerHTML = '';
    }
    $$('#vt tbody tr').forEach(tr => tr.addEventListener('click', () => {
      const v = V[tr.dataset.r]; fit(v.x - 2.5, v.y - 2, v.x + 2.5, v.y + 2, 0); flash(v.row);
    }));
    if (hl) { const tr = $(`#vt tr[data-r="${hl}"]`); if (tr) { tr.classList.add('hl'); tr.scrollIntoView({ block: 'nearest' }); } }
  }
  function flash(row) {
    const g = $(`#gM .mk[data-r="${row}"]`); if (!g) return;
    g.classList.add('hit'); setTimeout(() => { if (!(hits && hits.has(row) && hits.size < 60)) g.classList.remove('hit'); }, 1600);
  }

  // ---------- search ----------
  const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[ʔQ'\]]/g, '').toLowerCase();
  function search() {
    const q = st.q.trim();
    if (!q) { hits = null; return; }
    const fq = fold(q).replace(/\s+/g, '');
    hits = new Set(D.vil.filter(v => (v.kanji && v.kanji.includes(q)) || (v.kana && v.kana.includes(q)) || (v.adm && v.adm.includes(q))
      || fold(v.shuri).replace(/[\s\d/x,]+/g, ' ').split(' ').some(w => w && w.includes(fq))).map(v => v.row));
  }

  // ---------- state ----------
  function select(id, zoom, hl) {
    st.m = id || ''; writeHash(); markSidebar(); paint(); table(hl);
    if (zoom && st.m) { const b = MI[st.m].bb; fit(b[0], b[1], b[2], b[3]); }
  }
  function apply(first) {
    $('#vq').value = st.q; search(); markSidebar(); paint(); table();
    if (first) {
      if (st.m) { const b = MI[st.m].bb; fit(b[0], b[1], b[2], b[3]); } else fitLL(127.62, 26.06, 128.34, 26.89);
    }
  }
  let qt = 0;
  $('#vq').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => { st.q = e.target.value; writeHash(); search(); paint(); table(); }, 160); });
  window.addEventListener('hashchange', () => { readHash(); apply(false); });

  fetch(`data/villages.json?v=${DV}`).then(r => r.json()).then(d => {
    D = d; MI = Object.fromEntries(D.magiri.map(m => [m.id, m])); V = Object.fromEntries(D.vil.map(v => [v.row, v]));
    sidebar(); shell(); readHash(); apply(true);
  }).catch(err => { $('#vilMain').innerHTML = `<p class="muted">Could not load the data (${esc(err.message)}).</p>`; });
})();

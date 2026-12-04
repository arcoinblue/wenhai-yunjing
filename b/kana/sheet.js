// xoj mjun · kana notation as a sheet: every mora by two criteria. Data: sheet.json (tools/build_kana_sheet.py).
// Address: sheet.html#r=onset&c=vowel&glide=1  (r, c: onset | series | glide | vowel | vtype; the others: a value or empty = all)
(() => {
  const $ = s => document.querySelector(s);
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k' : String(n);
  // a criterion: its name, the values in order, and the value of a mora. A coarse criterion (series, vowel type)
  // belongs to a base one (onset, vowel), which stays a filter when the coarse one is on an axis.
  const DIMS = {
    onset: { name: 'Onset', base: 'onset' }, series: { name: 'Onset series', base: 'onset' },
    glide: { name: 'Glide', base: 'glide' }, vowel: { name: 'Vowel', base: 'vowel' }, vtype: { name: 'Vowel type', base: 'vowel' },
  };
  const BASES = ['onset', 'glide', 'vowel'];
  let D, S, st = { r: 'onset', c: 'vowel', f: { onset: '', glide: '1', vowel: '' }, empty: true, q: '' };

  function readHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (DIMS[h.get('r')]) st.r = h.get('r');
    if (DIMS[h.get('c')]) st.c = h.get('c');
    BASES.forEach(b => { if (h.has(b)) st.f[b] = h.get(b); });
  }
  function writeHash() {
    const h = new URLSearchParams({ r: st.r, c: st.c });
    filters().forEach(b => h.set(b, st.f[b]));
    history.replaceState(null, '', '#' + h.toString());
  }
  // the base criteria that are not themselves an axis
  const filters = () => BASES.filter(b => st.r !== b && st.c !== b);
  const label = (dim, v) => dim === 'onset' ? `${v.l}` : v.l;
  const head = (dim, v) => {
    const code = dim === 'series' || dim === 'vtype' ? '' : v.k.replace(/^Z+$/, '');
    const jp = v.jp ? `<span class="jp">${esc(v.jp)}</span>` : '';
    return `<span class="hl${dim === 'series' || dim === 'vtype' ? ' txt' : ''}">${esc(label(dim, v))}</span>${jp}${code ? `<small>${esc(code)}</small>` : ''}`;
  };

  function controls() {
    const opts = cur => Object.entries(DIMS).map(([k, d]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${d.name}</option>`).join('');
    $('#sRow').innerHTML = opts(st.r); $('#sCol').innerHTML = opts(st.c);
    $('#sFilters').innerHTML = filters().map(b => `<label>${DIMS[b].name} <select data-b="${b}"><option value="">all</option>${D[b].map(v =>
      `<option value="${esc(v.k)}"${st.f[b] === v.k ? ' selected' : ''}>${esc(v.l)}${/^Z/.test(v.k) ? '' : ' · ' + esc(v.k)}</option>`).join('')}</select></label>`).join('');
  }

  function draw() {
    const fs = filters();
    const rows = D[st.r], cols = D[st.c];
    const cell = new Map();
    let shown = 0;
    S.forEach(s => {
      if (fs.some(b => st.f[b] && s[b] !== st.f[b])) return;
      const k = s[st.r] + '|' + s[st.c];
      if (!cell.has(k)) cell.set(k, []);
      cell.get(k).push(s); shown++;
    });
    const rUse = new Set(), cUse = new Set();
    cell.forEach((v, k) => { const [a, b] = k.split('|'); rUse.add(a); cUse.add(b); });
    const R = st.empty ? rows.filter(v => rUse.has(v.k)) : rows, C = st.empty ? cols.filter(v => cUse.has(v.k)) : cols;
    const max = Math.max(1, ...S.map(s => s.n));
    const q = st.q;
    const hit = s => !q || [s.id, s.kana, s.roma, s.ipa].some(f => norm(f).includes(q));
    const block = s => `<a class="sb${s.n ? '' : ' none'}${hit(s) ? '' : ' dim'}" href="${s.id.slice(0, 2)}.html#${s.id}" title="${esc(`${s.id}  ${s.kana}  ${s.roma}  /${s.ipa}/ · ${s.n.toLocaleString()} words`)}"
      style="--h:${s.n ? (Math.log(s.n + 1) / Math.log(max + 1)).toFixed(3) : 0}"><span class="code">${s.id}</span><span class="kana">${esc(s.kana)}</span><span class="roma">${esc(s.roma)}</span><span class="ipa">/${esc(s.ipa)}/</span><span class="n">${s.n ? fmt(s.n) : ''}</span></a>`;
    // column groups: the series over onsets, the vowel type over vowels
    const grp = st.c === 'onset' ? v => v.s : st.c === 'vowel' ? v => v.g : null;
    const gname = st.c === 'onset' ? Object.fromEntries(D.series.map(v => [v.k, v.l])) : Object.fromEntries(D.vtype.map(v => [v.k, v.l]));
    let gh = '';
    if (grp) {
      let i = 0; gh = '<tr class="vg"><th></th>';
      while (i < C.length) { let j = i; while (j < C.length && grp(C[j]) === grp(C[i])) j++; gh += `<th colspan="${j - i}">${esc(gname[grp(C[i])] || '')}</th>`; i = j; }
      gh += '</tr>';
    }
    const rgrp = st.r === 'onset' ? v => v.s : st.r === 'vowel' ? v => v.g : null;
    let last = null;
    $('#sheet').innerHTML = `<thead>${gh}<tr class="vh"><th class="corner">${esc(DIMS[st.r].name)} ＼ ${esc(DIMS[st.c].name)}</th>${C.map(v => `<th scope="col">${head(st.c, v)}</th>`).join('')}</tr></thead>
      <tbody>${R.map(r => {
        const sep = rgrp && last !== null && rgrp(r) !== last ? ' class="sep"' : ''; if (rgrp) last = rgrp(r);
        return `<tr${sep}><th scope="row">${head(st.r, r)}</th>${C.map(c => {
          const xs = cell.get(r.k + '|' + c.k);
          return xs ? `<td${xs.length > 1 ? ' class="multi"' : ''}><div class="cellb">${xs.map(block).join('')}</div></td>` : '<td class="e">○</td>';
        }).join('')}</tr>`;
      }).join('')}</tbody>`;
    const ft = fs.filter(b => st.f[b]).map(b => `${DIMS[b].name.toLowerCase()} ${D[b].find(v => v.k === st.f[b])?.l ?? st.f[b]}`);
    $('#sNote').textContent = `${shown} of ${S.length} morae · ${R.length} × ${C.length}${ft.length ? ' · only ' + ft.join(', ') : ''}${fs.some(b => !st.f[b]) && [...cell.values()].some(x => x.length > 1) ? ' · a cell with several morae lists them all' : ''}`;
  }
  const norm = t => String(t || '').normalize('NFC').toLowerCase().replace(/[\/\[\]]/g, '');

  function refresh() { controls(); draw(); writeHash(); }
  function setAxis(which, v) {
    const other = which === 'r' ? 'c' : 'r', prev = st[which];
    st[which] = v;
    // the two axes cannot stand for the same thing (onset and onset series): the other axis takes this one's old criterion
    if (DIMS[st[other]].base === DIMS[v].base) st[other] = DIMS[prev].base !== DIMS[v].base ? prev : BASES.find(x => x !== DIMS[v].base);
    // a criterion that becomes a filter starts at "all", except the glide, which starts at none (one mora a cell)
    BASES.forEach(b => { if (st.r === b || st.c === b) st.f[b] = b === 'glide' ? '1' : ''; });
    refresh();
  }

  fetch('sheet.json?v=2').then(r => r.json()).then(d => {
    D = d;
    const ser = Object.fromEntries(d.onset.map(o => [o.k, o.s])), vt = Object.fromEntries(d.vowel.map(v => [v.k, v.g]));
    S = d.slots.map(([id, kana, roma, ipa, n, g, vv]) => ({ id, kana, roma, ipa, n, onset: id.slice(0, 2), series: ser[id.slice(0, 2)], glide: g, vowel: vv, vtype: vt[vv] }));
    readHash(); refresh();
    $('#sRow').addEventListener('change', e => setAxis('r', e.target.value));
    $('#sCol').addEventListener('change', e => setAxis('c', e.target.value));
    $('#sSwap').addEventListener('click', () => { [st.r, st.c] = [st.c, st.r]; refresh(); });
    $('#sFilters').addEventListener('change', e => { const b = e.target.dataset.b; if (b) { st.f[b] = e.target.value; draw(); writeHash(); } });
    $('#sEmpty').addEventListener('change', e => { st.empty = e.target.checked; draw(); });
    $('#q').addEventListener('input', e => { st.q = norm(e.target.value.trim()); draw(); });
    document.querySelectorAll('.seg button').forEach(b => {
      document.body.classList.toggle('hide-' + b.dataset.f, b.getAttribute('aria-pressed') !== 'true');
      b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); document.body.classList.toggle('hide-' + b.dataset.f, !on); });
    });
    addEventListener('hashchange', () => { readHash(); controls(); draw(); });
  }).catch(e => { $('#sheet').innerHTML = `<caption>The data couldn't be loaded (${esc(e.message)}).</caption>`; });
})();

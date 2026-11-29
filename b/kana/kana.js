(() => {
  const P = JSON.parse(document.getElementById('page-data').textContent);
  const $ = s => document.querySelector(s);
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const GROUPS = Object.keys(P.groups);
  const total = id => GROUPS.reduce((a, g) => a + ((P.cnt[id] || {})[g] || 0), 0);
  const fmt = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k' : String(n);
  const href = id => id.slice(0, 2) === P.cc ? '#' + id : id.slice(0, 2) + '.html#' + id;

  // ---------- blocks ----------
  const blocks = new Map();
  function block(s) {
    const b = document.createElement('button');
    const n = total(s.id);
    b.className = 'block' + (n ? '' : ' none');
    b.dataset.id = s.id;
    b.setAttribute('aria-selected', 'false');
    b.innerHTML = `<span class="code">${s.id}</span><span class="n">${n ? fmt(n) : ''}</span>
      <span class="kana">${esc(s.kana)}</span><span class="roma">${esc(s.roma)}</span><span class="ipa">/${esc(s.ipa)}/</span>`;
    b.title = `${s.id}  ${s.kana}  ${s.roma}  /${s.ipa}/  · ${n} words`;
    b.addEventListener('click', () => select(s.id, true));
    blocks.set(s.id, b);
    return b;
  }

  const host = $('#chart-host');
  const ids = Object.keys(P.slots).sort();
  if (P.flow) {
    P.rows.forEach(r => {
      const sec = document.createElement('div'); sec.className = 'flowrow';
      sec.innerHTML = `<h3>${esc(r.label)}</h3><div class="blocks"></div>`;
      ids.filter(id => id[2] === r.g).forEach(id => sec.lastChild.append(block(P.slots[id])));
      host.append(sec);
    });
  } else {
    const t = document.createElement('table'); t.className = 'chart'; t.id = 'chart';
    const th = t.createTHead();
    const vg = th.insertRow(); vg.className = 'vg'; vg.append(document.createElement('th'));
    let i = 0;
    while (i < P.cols.length) {
      let j = i; while (j < P.cols.length && P.cols[j].grp === P.cols[i].grp) j++;
      const c = document.createElement('th'); c.colSpan = j - i; c.textContent = P.vgroups[P.cols[i].grp] || ''; vg.append(c); i = j;
    }
    const vh = th.insertRow(); vh.className = 'vh'; vh.append(document.createElement('th'));
    P.cols.forEach(c => { const h = document.createElement('th'); h.scope = 'col'; h.innerHTML = `${esc(c.v)}<small>${c.vv}</small>`; vh.append(h); });
    const tb = t.createTBody();
    P.rows.forEach(r => {
      const tr = tb.insertRow();
      const h = document.createElement('th'); h.scope = 'row'; h.innerHTML = `${esc(r.label)}<small>${r.g}</small>`; tr.append(h);
      P.cols.forEach(c => {
        const td = tr.insertCell(); const s = P.slots[P.cc + r.g + c.vv];
        if (s) td.append(block(s)); else td.innerHTML = '<div class="empty" aria-hidden="true">○</div>';
      });
    });
    host.append(t);
    t.addEventListener('keydown', e => {
      const b = e.target.closest('.block'); if (!b) return;
      const d = {ArrowLeft:[0,-1], ArrowRight:[0,1], ArrowUp:[-1,0], ArrowDown:[1,0]}[e.key]; if (!d) return;
      e.preventDefault();
      let r = b.parentElement.parentElement.sectionRowIndex, c = b.parentElement.cellIndex; const body = t.tBodies[0];
      for (;;) {
        r += d[0]; c += d[1];
        if (r < 0 || r >= body.rows.length || c < 1 || c >= body.rows[0].cells.length) return;
        const nb = body.rows[r].cells[c].querySelector('.block');
        if (nb) { nb.focus(); select(nb.dataset.id, true); return; }
      }
    });
  }

  // ---------- detail ----------
  const det = $('#detail');
  let sel = null, grp = '';
  function word(e, id) {
    const toks = e.t;
    const k = toks.map(t => t[0] ? `<a class="tok${t[0] === id ? ' hit' : ''}" href="${href(t[0])}">${esc(t[1])}</a>` : esc(t[1])).join('');
    const r = toks.map(t => t[0] && t[2] ? `<a class="tok${t[0] === id ? ' hit' : ''}" href="${href(t[0])}">${esc(t[2])}</a>` : esc(t[2])).join('');
    const g = e.l.slice(0, 2);
    return `<li><span class="w">${k}</span><span class="r">${r}</span>${e.f ? `<span class="f">${esc(e.f)}</span>` : ''}
      <div class="g"><span>${esc(e.g)}</span><span class="lect" title="${esc(e.l)}"><i style="background:var(--${g})"></i>${esc(P.lects[e.l] || e.l)}</span></div></li>`;
  }
  function render() {
    if (!sel) { det.innerHTML = '<p class="ph">Select a block to see words from the dictionary that contain it. Syllables inside a word link to their own blocks.</p>'; return; }
    const s = P.slots[sel], c = P.cnt[sel] || {}, n = total(sel);
    const ex = (P.ex[sel] || []).filter(e => !grp || e.l.slice(0, 2) === grp);
    det.innerHTML = `
      <div class="d-head"><div class="d-kana">${esc(s.kana)}</div>
        <div class="d-meta"><div class="d-code"><span class="c">${sel.slice(0,2)}</span>·<span>${sel[2]}</span>·<span>${sel.slice(3)}</span></div>
        <div>${esc(s.roma)}</div><div class="ipa">/${esc(s.ipa)}/</div></div></div>
      <dl class="d-rows">
        <dt>C · G · V</dt><dd class="ipa">${esc(s.C)} · ${esc(s.G)} · ${esc(s.V || 'Ø')}</dd>
        ${s.alt.length ? `<dt>also</dt><dd class="k">${s.alt.map(esc).join('　')}</dd>` : ''}
        ${s.chart ? `<dt>chart</dt><dd class="k">${esc(s.chart)}</dd>` : ''}
        <dt>words</dt><dd>${n.toLocaleString()} in ${esc(P.ver)}</dd>
      </dl>
      ${n ? `<div class="chips"><button data-g="" aria-pressed="${!grp}">all</button>${GROUPS.map(g =>
          `<button data-g="${g}" aria-pressed="${grp === g}" ${c[g] ? '' : 'disabled'}><i style="background:var(--${g})"></i>${P.groups[g]} <span>${fmt(c[g] || 0)}</span></button>`).join('')}</div>
        <ul class="ex">${ex.map(e => word(e, sel)).join('')}</ul>
        ${ex.length ? '' : '<p class="ph">No sampled words for this group.</p>'}
        <p class="note">A sample of up to ${P.perGroup} words per group; counts are all words in the dictionary.</p>`
      : `<p class="ph">No word in the ${esc(P.ver)} dictionary uses this spelling.</p>`}`;
  }
  det.addEventListener('click', e => {
    const b = e.target.closest('.chips button'); if (b) { grp = b.dataset.g; render(); return; }
    const a = e.target.closest('a.tok');
    if (a && a.getAttribute('href').startsWith('#')) { e.preventDefault(); const id = a.getAttribute('href').slice(1); select(id, true); blocks.get(id)?.focus({preventScroll:true}); blocks.get(id)?.scrollIntoView({block:'nearest', behavior:'smooth'}); }
  });
  function select(id, push) {
    if (!P.slots[id]) return;
    if (sel) blocks.get(sel)?.setAttribute('aria-selected', 'false');
    sel = id; blocks.get(id)?.setAttribute('aria-selected', 'true');
    if (grp && !((P.cnt[id] || {})[grp])) grp = '';
    render();
    if (push) history.replaceState(null, '', '#' + id);
    if (push && matchMedia('(max-width:960px)').matches) det.scrollIntoView({behavior:'smooth', block:'nearest'});
  }
  window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (P.slots[h]) { select(h, false); blocks.get(h)?.scrollIntoView({block:'center'}); } });

  // ---------- toolbar ----------
  document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on);
    document.body.classList.toggle('hide-' + b.dataset.f, !on);
  }));
  const norm = t => String(t || '').normalize('NFC').toLowerCase().replace(/[\/\[\]]/g, '');
  $('#q').addEventListener('input', e => {
    const q = norm(e.target.value.trim());
    blocks.forEach((b, id) => { const s = P.slots[id];
      b.classList.toggle('dim', !!q && ![id, s.kana, s.roma, s.ipa, ...s.alt].some(f => norm(f).includes(q))); });
  });

  render();
  const h = location.hash.slice(1);
  if (P.slots[h]) { select(h, false); requestAnimationFrame(() => blocks.get(h)?.scrollIntoView({block:'center'})); }
})();

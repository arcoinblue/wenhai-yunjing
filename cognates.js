// Cognates: the Tangut words of two cognate databases, matched to characters. Data: data/cognates.json
// (tools/build_cognates.py). Links: cognates.html#ch=<character>, #q=<search>.
(() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let F = [], cur = null;
  const BY = new Map();                              // character -> indexes of the words it is matched to
  const LANG = () => (document.querySelector('input[name=lang]:checked') || {}).value || 'en';
  const gl = x => (LANG() === 'zh' ? x[3] || x[2] : x[2] || x[3]) || '';
  const DS = { R: 'Rgyalrongic', S: 'Sino-Tibetan' };
  const TAG = {
    one: '',
    several: '<span class="ctag" title="Two or more homophones are glossed this way">homophones</span>',
    'gloss?': '<span class="ctag q" title="The reading is in the dictionary; no character with it is glossed this way">gloss differs</span>',
    none: '<span class="ctag n">reading not found</span>',
  };
  const SHOWN = 8;                                   // candidates shown in the table for a word matched by reading only

  function loadOpts() {
    try {
      const o = JSON.parse(localStorage.getItem('wyj-opts') || '{}');
      const l = document.querySelector(`input[name=lang][value=${o.lang === 'zh' ? 'zh' : 'en'}]`); if (l) l.checked = true;
    } catch (e) { /* ignore */ }
  }
  function saveOpts() {
    try { const o = JSON.parse(localStorage.getItem('wyj-opts') || '{}'); o.lang = LANG(); localStorage.setItem('wyj-opts', JSON.stringify(o)); } catch (e) { /* ignore */ }
  }

  function table() {
    const q = $('#q').value.trim().toLowerCase(), R = $('#fR').checked, S = $('#fS').checked, U = $('#fU').checked, C = $('#fC').checked;
    let n = 0;
    $('#tb').innerHTML = F.map(r => {
      if ((r.d === 'R' && !R) || (r.d === 'S' && !S) || (!U && r.st !== 'one') || (C && !r.m.length)) return '';
      if (q && !(r.concept.toLowerCase().includes(q) || r.form.toLowerCase().includes(q) ||
        r.ch.some(c => c[0] === q || c[1].toLowerCase().includes(q)))) return '';
      n++;
      const unc = r.st === 'gloss?', lim = unc ? SHOWN : 99;
      const cs = r.ch.slice(0, lim).map(c => `<button type="button" class="chb${unc ? ' unc' : ''}" data-c="${c[0]}" aria-pressed="${cur === c[0]}" title="${esc(c[1] + ' ' + gl(c))}">${c[0]}</button>`).join('') +
        (r.ch.length > lim ? ` <span class="more">+${r.ch.length - lim}</span>` : '');
      return `<tr><td>${esc(r.concept)}</td><td class="fm">${esc(r.form)}</td><td class="cs">${cs}</td>` +
        `<td>${TAG[r.st]}${r.loan ? ' <span class="ctag n">loan</span>' : ''}</td><td class="num">${r.m.length || ''}</td><td class="ds">${DS[r.d]}</td></tr>`;
    }).join('') || '<tr><td colspan="6" class="muted">Nothing matches.</td></tr>';
    $('#count').textContent = `${n} word${n === 1 ? '' : 's'}`;
  }

  const ORDER = { R: ['East Rgyalrongic', 'West Rgyalrongic', 'Other Qiangic', 'Outside'], S: ['Sinitic', 'Tibetan', 'Burmish', 'rGyalrong', 'Qiangic'] };
  const FIRST = ['Old Chinese', 'Old Tibetan', 'Old Burmese'];
  const first = x => { const k = FIRST.findIndex(f => x[0].includes(f)); return k < 0 ? 9 : k; };
  function members(r) {
    const g = new Map();
    [...r.m].sort((a, b) => first(a) - first(b)).forEach(x => { (g.get(x[2]) || g.set(x[2], []).get(x[2])).push(x); });
    const ord = ORDER[r.d], rank = k => { const i = ord.indexOf(k); return i < 0 ? 99 : i; };
    return '<dl class="cgrp">' + [...g.keys()].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b)).map(k =>
      `<dt>${esc(k === 'Outside' ? 'Outside Qiangic' : k)}</dt><dd>${g.get(k).map(x =>
        `<span class="cf">${esc(x[1])}<i>${esc(x[0].replace(/^(Burmish|Sinitic|Tibetan|Kiranti|rGyalrong|Qiangic|Khroskyabs|Loloish|Naga|Tani|Chin|Mizo|Garo|Jingpho|Nungic|Bodic|Chepang|Deng|TibetoKinauri|Tibeto Kinauri) /, ''))}${x[3] ? ' ‘' + esc(x[3]) + '’' : ''}</i></span>`).join(' ')}</dd>`).join('') + '</dl>';
  }
  function entry(r) {
    const warn = r.st === 'gloss?'
      ? `<div class="cwarn">Uncertain: matched by reading only. ‘${esc(r.concept)}’ is not among this character's glosses (${r.ch.length} candidate${r.ch.length > 1 ? 's' : ''}).</div>`
      : r.st === 'several' ? `<div class="cwarn">One of ${r.ch.length} homophones glossed this way: ${r.ch.map(x => `<span class="tg">${x[0]}</span>`).join(' ')}</div>` : '';
    return `<div class="cent"><div class="hd"><b>${esc(r.concept)}</b> · their form <span class="fm">${esc(r.form)}</span></div>${warn}` +
      (r.m.length ? members(r) : '<span class="muted">No cognates recorded.</span>') + '</div>';
  }
  function panel() {
    const ids = BY.get(cur);
    if (!ids) { $('#cpanel').innerHTML = cur ? `<div class="big tg">${esc(cur)}</div><p class="muted">Not matched to a word in either database.</p>` : '<p class="muted">Select a character.</p>'; return; }
    const x = F[ids[0]].ch.find(c => c[0] === cur), R = ids.filter(i => F[i].d === 'R'), S = ids.filter(i => F[i].d === 'S');
    const n = S.reduce((a, i) => a + F[i].m.length, 0);
    $('#cpanel').innerHTML = `<div class="big tg">${cur}</div><div class="rd">${esc(x[1])}</div><div class="gl">${esc(gl(x))}</div>` +
      `<h2>Cognates<small>Rgyalrongic</small></h2>${R.length ? R.map(i => entry(F[i])).join('') : '<span class="muted">Not in the Rgyalrongic data.</span>'}` +
      (S.length ? `<details${R.length ? '' : ' open'}><summary>Wider Sino-Tibetan (${n} form${n === 1 ? '' : 's'})</summary>${S.map(i => entry(F[i])).join('')}</details>` : '');
  }
  function show(c, push) {
    cur = c; panel(); table();
    if (push) history.replaceState(null, '', '#ch=' + encodeURIComponent(c));
  }
  function fromHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get('q')) $('#q').value = h.get('q');
    return h.get('ch');
  }

  loadOpts();
  fetch('data/cognates.json?v=1').then(r => r.json()).then(d => {
    F = d.forms; F.forEach((r, i) => r.ch.forEach(c => { (BY.get(c[0]) || BY.set(c[0], []).get(c[0])).push(i); }));
    show(fromHash() || '𗊴');
  }).catch(e => { console.error(e); $('#tb').innerHTML = '<tr><td colspan="6" class="muted">Could not load data/cognates.json.</td></tr>'; });
  $('#tb').addEventListener('click', e => { const b = e.target.closest('.chb'); if (b) show(b.dataset.c, true); });
  ['q', 'fR', 'fS', 'fU', 'fC'].forEach(id => $('#' + id).addEventListener('input', table));
  document.querySelectorAll('input[name=lang]').forEach(el => el.addEventListener('change', () => { saveOpts(); panel(); table(); }));
  addEventListener('hashchange', () => { const c = fromHash(); if (c) show(c); else table(); });
})();

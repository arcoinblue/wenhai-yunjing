/* Search box with a results list, shared by the three area maps.
   mapSearch(input, list, find, pick): find(folded query) returns up to a dozen hits {k, label, sub};
   pick(hit) acts on the chosen one. Arrow keys move, Enter picks, Escape closes. */
window.mapFold = s => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
window.mapSearch = function (input, list, find, pick) {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let hits = [], cur = -1;
  const close = () => { list.hidden = true; cur = -1; };
  const choose = i => { const h = hits[i]; if (!h) return; close(); input.value = h.label; pick(h); };
  input.setAttribute('aria-autocomplete', 'list');
  input.addEventListener('input', () => {
    const s = window.mapFold(input.value.trim()); cur = -1;
    if (!s) { close(); return; }
    hits = find(s) || [];
    list.innerHTML = hits.length
      ? hits.map((h, i) => `<li><button type="button" data-i="${i}"><span class="k">${esc(h.k || '')}</span><span>${esc(h.label)} <span class="s">${esc(h.sub || '')}</span></span></button></li>`).join('')
      : '<li><span class="none">Nothing on the map matches that.</span></li>';
    list.hidden = false;
  });
  list.addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(+b.dataset.i); });
  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!list.hidden) { e.stopPropagation(); close(); } return; }
    if (list.hidden) return;
    const n = list.querySelectorAll('button');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!n.length) return;
      cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + n.length) % n.length;
      n.forEach((b, i) => b.classList.toggle('on', i === cur)); n[cur].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { e.preventDefault(); choose(cur < 0 ? 0 : cur); }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) close(); });
  /* Escape anywhere else (not in a text field) clears the map's selection, if the page listens for it */
};
window.mapEscape = function (fn) {
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
    if (document.querySelector('details.display[open]')) return;
    fn();
  });
};

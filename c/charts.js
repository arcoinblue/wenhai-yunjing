/* Random charts: draws c/data/charts.json (written from the Google Sheet "Charts" by c/tools/charts_sync.py,
   run hourly by .github/workflows/charts-sync.yml). One tab = one chart; the address keeps the open one (#name). */
(function () {
  var list = document.getElementById('views'), view = document.getElementById('view'), synced = document.getElementById('synced');
  var charts = [], SHEET = '';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function slug(name) { return encodeURIComponent(name.replace(/\s+/g, '_')); }
  function safeUrl(u) { return /^(https?:|mailto:)/i.test(u) ? u : null; }

  /* is this fill dark enough to want light text? */
  function dark(hex) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) < 120;
  }
  function styled(node, o) {
    if (o.b) node.style.fontWeight = '600';
    if (o.i) node.style.fontStyle = 'italic';
    var deco = (o.u ? 'underline ' : '') + (o.s ? 'line-through' : '');
    if (deco) node.style.textDecoration = deco.trim();
    return node;
  }
  function run(o) {
    var n = el(o.sup ? 'sup' : o.sub ? 'sub' : 'span', null, o.t);
    styled(n, o);
    /* a near-black run is the sheet's default ink: let it follow the page (light on the unlit side) */
    if (o.c) { if (dark(o.c)) n.className = 'ink'; else n.style.color = o.c; }
    return n;
  }

  function cell(o) {
    var td = el('td'), cls = [];
    if (o.rs) td.rowSpan = o.rs;
    if (o.cs) td.colSpan = o.cs;
    var text = o.r ? o.r.map(function (r) { return r.t; }).join('') : (o.v || '');
    var inner = td, href = o.a && safeUrl(o.a);
    if (href) { inner = el('a'); inner.href = href; inner.target = '_blank'; inner.rel = 'noopener'; td.appendChild(inner); }
    if (o.r) o.r.forEach(function (r) { inner.appendChild(run(r)); });
    else if (o.sup || o.sub) inner.appendChild(el(o.sup ? 'sup' : 'sub', null, text));
    else inner.textContent = text;
    styled(td, o);
    /* the fill goes in --bg: charts.css shows it as is with the lights on, and sinks it into the dark paper without */
    if (o.bg) { td.style.setProperty('--bg', o.bg); cls.push('bg'); if (dark(o.bg)) cls.push('dk'); if (/^#0[0-9a-f]0[0-9a-f]0[0-9a-f]$/i.test(o.bg)) cls.push('blk'); }
    /* a text colour from the sheet: near-black is the sheet's default ink and follows the page; others are kept */
    if (o.c && !dark(o.c) && (o.bg || o.c !== '#ffffff')) td.style.color = o.c;
    if (o.h) cls.push('h' + o.h);
    else if (text && /^[-+]?[\d.,]+%?$/.test(text)) cls.push('hr');
    if (o.va) cls.push('v' + o.va);
    if (o.w) cls.push('w');
    if (text.indexOf('\n') >= 0) cls.push('nl');
    if (o.rot) cls.push('rot');
    if (cls.length) td.className = cls.join(' ');
    return td;
  }

  function table(ch) {
    var t = el('table', 'ch'), n = ch.rows[0].length;
    if (ch.widths) {
      var cg = el('colgroup');
      for (var i = 0; i < n; i++) {
        var col = el('col');
        if (ch.widths[i]) col.style.width = Math.max(24, Math.min(480, ch.widths[i])) + 'px';
        cg.appendChild(col);
      }
      t.appendChild(cg);
    }
    var body = el('tbody');
    ch.rows.forEach(function (row, ri) {
      var tr = el('tr');
      if (ri < (ch.frozenRows || 0)) tr.className = 'fz';
      row.forEach(function (o, ci) {
        if (o === null) return;
        var td = cell(o);
        if (ci < (ch.frozenCols || 0)) td.classList.add('fzc');
        td.dataset.c = ci;
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
    t.appendChild(body);
    return t;
  }

  /* frozen rows and columns stick: their offsets are only known once the table is laid out */
  function stick(t, ch) {
    if (!(ch.frozenRows || ch.frozenCols)) return;
    var top = 0;
    Array.prototype.forEach.call(t.rows, function (tr, ri) {
      if (ri < (ch.frozenRows || 0)) {
        Array.prototype.forEach.call(tr.cells, function (td) { td.style.top = top + 'px'; });
        top += tr.getBoundingClientRect().height;
      }
    });
    if (ch.frozenCols) {
      var x0 = t.getBoundingClientRect().left;
      t.querySelectorAll('td.fzc').forEach(function (td) { td.style.left = '0px'; });
      t.querySelectorAll('td.fzc').forEach(function (td) {
        td.dataset.left = Math.round(td.getBoundingClientRect().left - x0 - 1);
      });
      t.querySelectorAll('td.fzc').forEach(function (td) { td.style.left = td.dataset.left + 'px'; });
    }
  }

  function current() {
    var h = location.hash.slice(1);
    try { h = decodeURIComponent(h); } catch (e) { return 0; }   // a malformed % escape: first chart
    for (var i = 0; i < charts.length; i++) if (decodeURIComponent(slug(charts[i].name)) === h) return i;
    return 0;
  }
  function show() {
    var i = current(), ch = charts[i];
    Array.prototype.forEach.call(list.children, function (a, j) {
      if (j === i) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    view.textContent = '';
    view.appendChild(el('h2', null, ch.name));
    var wrap = el('div', 'ch-wrap'), t = table(ch);
    var more = el('p', 'ch-more', 'The chart is wider than the window: scroll it sideways for the rest →');
    wrap.appendChild(t); view.appendChild(more); view.appendChild(wrap);
    stick(t, ch);
    more.hidden = wrap.scrollWidth <= wrap.clientWidth + 2;
    document.title = ch.name + ' · Random charts · The Back Pile';
  }

  function start(data) {
    charts = data.charts || []; SHEET = data.sheet || '';
    if (data.synced) {
      var d = new Date(data.synced);
      synced.textContent = 'Last change picked up from the sheet: ' +
        d.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + '.';
    }
    if (!charts.length) {
      view.textContent = '';
      view.appendChild(el('p', 'ch-empty', 'Nothing here yet: the sheet is empty. Whatever is put in it shows up here within the hour, one chart per tab.'));
      return;
    }
    charts.forEach(function (ch) {
      var a = el('a', null, ch.name); a.href = '#' + slug(ch.name); list.appendChild(a);
    });
    window.addEventListener('hashchange', show);
    show();
  }

  fetch('data/charts.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(start)
    .catch(function () { view.textContent = ''; view.appendChild(el('p', 'ch-empty', 'The charts could not be loaded.')); });
})();

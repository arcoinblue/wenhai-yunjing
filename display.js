/* Display settings shared by every page (all three sides): text size, and the fonts for Latin/IPA, Han and
   Japanese text. Loaded in <head> so the stored choice is applied before the page is drawn.

   The choice is kept in localStorage ("wyj-display") and applied as custom properties on <html>:
     --fz       text-size factor (site.css multiplies its font sizes by it)
     --u-serif  first families of --serif   (site.css)
     --u-cjk    first families of --cjk     (site.css)
     --u-jp     first families of --jp      (site.css; used on side B)
   Latin faces are bundled (fonts/, subsets declared in site.css). Han and Japanese web fonts are too large to
   bundle, so they come from Google Fonts, and only once a reader picks one: the default is the system's own font. */
(function () {
  var KEY = 'wyj-display';
  var SIZES = { 1: ['Normal', 1], 2: ['Large', 1.12], 3: ['Larger', 1.25] };
  var LATIN = {
    charis:  { name: 'Charis' },
    gentium: { name: 'Gentium Plus', stack: '"Wenhai Gentle", "Gentium Plus"' },
    andika:  { name: 'Andika (sans-serif)', stack: '"Wenhai Sans", "Andika"' }
  };
  var HAN = {
    sys:    { name: 'System font' },
    serif:  { name: 'Noto Serif 思源宋體', stack: '"Noto Serif TC", "Noto Serif SC"', g: ['Noto+Serif+TC:wght@400;600', 'Noto+Serif+SC:wght@400;600'] },
    sans:   { name: 'Noto Sans 思源黑體', stack: '"Noto Sans TC", "Noto Sans SC"', g: ['Noto+Sans+TC:wght@400;600', 'Noto+Sans+SC:wght@400;600'] },
    wenkai: { name: 'LXGW WenKai 霞鶩文楷', stack: '"LXGW WenKai TC"', g: ['LXGW+WenKai+TC:wght@400;700'] }
  };
  var JP = {
    sys:      { name: 'System font' },
    serif:    { name: 'Noto Serif JP', stack: '"Noto Serif JP"', g: ['Noto+Serif+JP:wght@400;600'] },
    shippori: { name: 'Shippori Mincho しっぽり明朝', stack: '"Shippori Mincho"', g: ['Shippori+Mincho:wght@400;600'] },
    ud:       { name: 'BIZ UDMincho BIZ UD明朝', stack: '"BIZ UDMincho"', g: ['BIZ+UDMincho:wght@400;700'] },
    klee:     { name: 'Klee One クレー', stack: '"Klee One"', g: ['Klee+One:wght@400;600'] }
  };
  var root = document.documentElement;
  var st = { z: '1', lat: 'charis', han: 'sys', jp: 'sys' };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (SIZES[saved.z]) st.z = String(saved.z);
    if (LATIN[saved.lat]) st.lat = saved.lat;
    if (HAN[saved.han]) st.han = saved.han;
    if (JP[saved.jp]) st.jp = saved.jp;
  } catch (e) { /* storage not allowed: defaults */ }

  var loaded = {};
  function webfont(families) {
    var need = (families || []).filter(function (f) { return !loaded[f]; });
    if (!need.length) return;
    need.forEach(function (f) { loaded[f] = 1; });
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + need.join('&family=') + '&display=swap';
    document.head.appendChild(l);
  }
  function setVar(name, value) { if (value) root.style.setProperty(name, value); else root.style.removeProperty(name); }
  function apply() {
    setVar('--fz', st.z === '1' ? '' : String(SIZES[st.z][1]));
    setVar('--u-serif', LATIN[st.lat].stack);
    setVar('--u-cjk', HAN[st.han].stack);
    setVar('--u-jp', JP[st.jp].stack);
    webfont(HAN[st.han].g);
    webfont(JP[st.jp].g);
  }
  apply();

  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } }
  /* pages that measure text (fitted charts, canvas maps) redo it on a resize */
  function relayout() {
    window.dispatchEvent(new Event('resize'));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { window.dispatchEvent(new Event('resize')); });
  }

  // ---- the menu ---------------------------------------------------------------------------
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function selectGroup(legend, key, opts) {
    var fs = el('fieldset', 'opts');
    fs.appendChild(el('legend', '', legend));
    var s = el('select');
    s.setAttribute('aria-label', legend);
    Object.keys(opts).forEach(function (k) {
      var o = el('option', '', opts[k].name);
      o.value = k; o.selected = st[key] === k;
      s.appendChild(o);
    });
    s.addEventListener('change', function () { st[key] = s.value; save(); apply(); relayout(); });
    fs.appendChild(s);
    return fs;
  }
  function sizeGroup() {
    var fs = el('fieldset', 'opts row');
    fs.appendChild(el('legend', '', 'Text size'));
    Object.keys(SIZES).forEach(function (k) {
      var lab = el('label'), r = el('input');
      r.type = 'radio'; r.name = 'wyj-size'; r.value = k; r.checked = st.z === k;
      r.addEventListener('change', function () { st.z = k; save(); apply(); relayout(); });
      lab.appendChild(r);
      lab.appendChild(document.createTextNode(' ' + SIZES[k][0]));
      fs.appendChild(lab);
    });
    return fs;
  }
  function build() {
    var menu = document.querySelector('details.display > .menu');
    if (!menu) {
      // pages without the Tangut font menu: add a Display menu to the header, or to the corner of a home page
      var d = el('details', 'display'), head = document.querySelector('header.site');
      d.appendChild(el('summary', '', 'Display'));
      menu = el('div', 'menu');
      d.appendChild(menu);
      if (head) head.insertBefore(d, head.querySelector('.lightswitch, .other-side'));
      else { d.classList.add('corner'); document.body.insertBefore(d, document.body.firstChild); }
    }
    menu.appendChild(sizeGroup());
    menu.appendChild(selectGroup('Text font (Latin, IPA)', 'lat', LATIN));
    menu.appendChild(selectGroup('Han font', 'han', HAN));
    if (document.body.classList.contains('side-b')) menu.appendChild(selectGroup('Japanese font', 'jp', JP));
    menu.appendChild(el('p', 'side-note', 'Han and Japanese web fonts are loaded from Google Fonts when chosen.'));

    function close(e) {
      document.querySelectorAll('details.display[open]').forEach(function (d) {
        if (e.type === 'keydown' ? e.key === 'Escape' : !d.contains(e.target)) d.open = false;
      });
    }
    document.addEventListener('click', close);
    document.addEventListener('keydown', close);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();

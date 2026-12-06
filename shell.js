/* Shared page shell, on every page with a controls column (all three sides).
   On a phone the controls column comes before the content, and on most pages it is long. So here the
   column keeps its title and its search box, and everything after them goes into an "Options" fold
   that starts closed on narrow screens. On wider screens the fold stays open and its summary is hidden,
   so nothing changes there. Elements are moved, not copied: their ids and listeners stay as they are. */
(function () {
  /* the rhyme tables go to one column at 1100px (tables.css), the other pages at 900px */
  var mq = window.matchMedia(document.body && document.body.classList.contains('tables-page') ? '(max-width: 1100px)' : '(max-width: 900px)');
  var KEEP = 'h1, .ctl, form, .stats, #stBest, nav#views, button.fold';

  function setup() {
    var col = document.querySelector('.controls');
    if (!col || col.querySelector('.opt-fold')) return;
    var root = col.querySelector('.side-in') || col;
    var rest = [], leading = true;
    Array.prototype.forEach.call(root.children, function (el) {
      if (leading && el.matches(KEEP)) return;
      leading = false;
      if (!el.matches('button.fold')) rest.push(el);
    });
    if (rest.length < 2) return;

    var fold = document.createElement('details');
    fold.className = 'opt-fold';
    var sum = document.createElement('summary');
    sum.textContent = 'Options';
    fold.appendChild(sum);
    rest.forEach(function (el) { fold.appendChild(el); });
    root.appendChild(fold);

    function sync() { fold.open = !mq.matches; fold.classList.toggle('wide', !mq.matches); }
    sync();
    if (mq.addEventListener) mq.addEventListener('change', sync); else mq.addListener(sync);
  }

  // The nav scrolls sideways on a phone: bring the current page's link into view.
  function showCurrent() {
    var nav = document.querySelector('.site nav'), a = nav && nav.querySelector('a[aria-current]');
    if (!a || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = Math.max(0, a.offsetLeft - nav.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2);
  }

  // Table cells and rows that open something on a click: make them reachable by Tab and Enter/Space too.
  var CLICKABLE = 'td[data-cell], .rn[data-row], .grid td.cell, tr[data-go], #vt tbody tr';
  function keyable(root) {
    Array.prototype.forEach.call(root.querySelectorAll(CLICKABLE), function (el) {
      if (el.hasAttribute('tabindex')) return;
      el.setAttribute('tabindex', '0');
      if (el.tagName !== 'TR' && el.tagName !== 'TD') el.setAttribute('role', 'button');
    });
  }
  function keys() {
    keyable(document);
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length) { keyable(document); return; }
    }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('keydown', function (e) {
      if ((e.key !== 'Enter' && e.key !== ' ') || e.target !== document.activeElement) return;
      if (!e.target.matches || !e.target.matches(CLICKABLE)) return;
      e.preventDefault(); e.target.click();
    });
  }

  // "Hover for …": where there is no hover (a phone), a tap on something with a title shows the title in a bubble.
  function taps() {
    if (!window.matchMedia('(hover: none)').matches) return;
    var tip = null, timer = 0;
    function hide() { if (tip) tip.hidden = true; }
    document.addEventListener('click', function (e) {
      var el = e.target.closest && e.target.closest('main [title], #panel [title], .detail [title]');
      if (!el || !el.title || el.closest('.site')) { hide(); return; }
      if (!tip) { tip = document.createElement('div'); tip.className = 'tap-tip'; tip.setAttribute('role', 'status'); document.body.appendChild(tip); }
      tip.textContent = el.title; tip.hidden = false;
      var r = el.getBoundingClientRect(), w = Math.min(300, window.innerWidth - 16);
      tip.style.maxWidth = w + 'px';
      var x = Math.max(8, Math.min(r.left, window.innerWidth - tip.offsetWidth - 8));
      var y = r.bottom + 6; if (y + tip.offsetHeight > window.innerHeight - 8) y = Math.max(8, r.top - tip.offsetHeight - 6);
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
      clearTimeout(timer); timer = setTimeout(hide, 6000);
    });
    window.addEventListener('scroll', hide, true);
  }

  /* a header nav wider than the window (side C has nine pages): mark it so site.css fades its cut-off edge,
     until it is scrolled to the end */
  function navHint() {
    var n = document.querySelector('.site nav');
    if (!n) return;
    var mark = function () { n.classList.toggle('more', n.scrollWidth > n.clientWidth + 1 && n.scrollLeft + n.clientWidth < n.scrollWidth - 4); };
    mark();
    window.addEventListener('resize', mark);
    n.addEventListener('scroll', mark, { passive: true });
  }

  function start() { setup(); showCurrent(); keys(); taps(); navHint(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

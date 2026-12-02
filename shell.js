/* Shared page shell, on every page with a controls column (all three sides).
   On a phone the controls column comes before the content, and on most pages it is long. So here the
   column keeps its title and its search box, and everything after them goes into an "Options" fold
   that starts closed on narrow screens. On wider screens the fold stays open and its summary is hidden,
   so nothing changes there. Elements are moved, not copied: their ids and listeners stay as they are. */
(function () {
  var mq = window.matchMedia('(max-width: 900px)');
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

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
})();

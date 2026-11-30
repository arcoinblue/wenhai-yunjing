/* Side C light switch: dark by default; the choice is remembered (if storage is allowed). Loaded in <head> to avoid a flash. */
(function () {
  var KEY = 'side-c-lights', on = false;
  try { on = localStorage.getItem(KEY) === '1'; } catch (e) {}
  var root = document.documentElement;
  root.classList.toggle('lights', on);
  function sync() {
    document.querySelectorAll('.lightswitch').forEach(function (b) {
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.title = on ? 'Lights off' : 'Lights on';
    });
  }
  document.addEventListener('DOMContentLoaded', function () {
    sync();
    document.querySelectorAll('.lightswitch').forEach(function (b) {
      b.addEventListener('click', function () {
        on = !on; root.classList.toggle('lights', on);
        try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
        sync();
      });
    });
  });
})();

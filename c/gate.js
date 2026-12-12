/* Side C lock: a simple password screen in front of every side C page.
   It keeps casual visitors out; it is NOT security (the data files and this repo stay public).

   To set or change the password, put the SHA-256 of  mjun-xoj/c:  followed by the password in HASH below.
   Either open any side C page with ?sethash at the end of the address (e.g. mjun-xoj.com/c/?sethash) and type the
   password there, or run in Terminal:   printf '%s' 'mjun-xoj/c:YOUR PASSWORD' | shasum -a 256
   Empty HASH = no lock. Changing HASH locks every browser again. Add ?lock to an address to lock this browser. */
(function () {
  var HASH = 'bad81f1387ea568071984ed39b52502695418849e8a8a482044a724e20eeddeb';
  var SALT = 'mjun-xoj/c:', KEY = 'side-c-key';
  var root = document.documentElement, q = location.search;

  function sha256(s) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(SALT + s)).then(function (b) {
      return Array.from(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    });
  }
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }

  if (/[?&]lock\b/.test(q)) { try { localStorage.removeItem(KEY); } catch (e) {} }
  var setting = /[?&]sethash\b/.test(q);
  if (!setting && (!HASH || stored() === HASH)) return;

  root.classList.add('c-locked');
  var css = document.createElement('style');
  css.textContent =
    'html.c-locked body > :not(.c-gate) { display: none !important; }' +
    '.c-gate { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; }' +
    '.c-gate form { width: 100%; max-width: 300px; text-align: center; }' +
    '.c-gate .mir { display: inline-block; transform: scaleX(-1); font: 600 34px/1 var(--cjk); letter-spacing: .2em;' +
    '  border: 2px solid var(--line); outline: 1px solid var(--line); outline-offset: -6px; padding: 14px 12px 14px 18px;' +
    '  writing-mode: vertical-rl; background: var(--white); margin-bottom: 22px; }' +
    '.c-gate input { width: 100%; padding: 7px 10px; border: 1px solid var(--hair); border-radius: var(--r);' +
    '  background: var(--white); color: var(--ink); font: var(--fs)/1.3 var(--serif); }' +
    '.c-gate input:focus { outline: none; border-color: var(--accent); }' +
    '.c-gate .msg { min-height: 1.4em; margin-top: 8px; font-size: var(--fs-s); color: var(--ink-2); word-break: break-all; }' +
    '.c-gate .msg.bad { color: var(--bad); }' +
    '.c-gate .msg code { user-select: all; color: var(--ink); }' +
    '.c-gate .back { display: block; margin-top: 18px; font-size: var(--fs-s); color: var(--ink-3); }';
  document.head.appendChild(css);

  document.addEventListener('DOMContentLoaded', function () {
    var g = document.createElement('div');
    g.className = 'c-gate';
    g.innerHTML = '<form autocomplete="off"><div class="mir">文海</div>' +
      '<input type="password" aria-label="Password" placeholder="' + (setting ? 'New password' : 'Password') + '">' +
      '<div class="msg" aria-live="polite">' + (setting ? 'Type a password and press Enter to get its hash for <code>c/gate.js</code>.' : '') + '</div>' +
      '<a class="back" href="../">← 文海</a></form>';
    document.body.insertBefore(g, document.body.firstChild);
    var f = g.querySelector('form'), inp = g.querySelector('input'), msg = g.querySelector('.msg');
    inp.focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!inp.value) return;
      sha256(inp.value).then(function (h) {
        if (setting) { msg.className = 'msg'; msg.innerHTML = 'Put this in HASH:<br><code>' + h + '</code>'; return; }
        if (h === HASH) {
          // Reload rather than reveal: maps and charts laid out while hidden behind the lock had no size to fit to.
          // Where the key cannot be kept (storage blocked), reveal the page in place instead of asking again.
          if (stored() !== h) { try { localStorage.setItem(KEY, h); } catch (err) {} }
          if (stored() === h) { location.reload(); return; }
          root.classList.remove('c-locked'); g.remove();
          window.dispatchEvent(new Event('resize'));
        } else {
          msg.className = 'msg bad'; msg.textContent = 'Wrong password'; inp.select();
        }
      });
    });
  });
})();

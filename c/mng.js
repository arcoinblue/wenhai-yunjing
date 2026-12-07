/* Mongolian (traditional script) for the side C writer (c/manchu.html, the Mongolian toggle).
   Romanization: a Manchu-style (Möllendorff-like) scheme that follows the letters of the script, not the sounds.
     vowels     a = a/e (one letter), u = o/u, v = ö/ü, i; e, o, ö, ü may also be typed and are read as a, u, v, v.
     velars     q = back k (ᠬ before a, o, u), g = back γ (dotted ᠭ), k = front k/g (one shape, before e, ö, ü, i);
                ki is also how a velar before i is written in back-vowel words (kitad = kitat).
     others     c = č, j = ǰ, x or š = š, y, ng, w, h (Galig ᠾ), k' (Galig ᠻ, loanword k), p, f, dz, ts', z or ž.
   Vowel harmony is not typed: a word with k, v (ö/ü) or a typed e is written front (ᠡ, front velars);
   any other word is written back (ᠠ). That decides the shapes of a, of the velars and of initial vowels.
   A hyphen before a lone final a (qar-a, kal-a) writes the detached vowel (MVS); before anything longer
   (kar-tvr) it writes the suffix apart (NNBSP). */
(function (root) {
  'use strict';
  const MVS = '᠎', NNBSP = ' ';
  // fixed letters
  const L = { i: 'ᠢ', u: 'ᠤ', o: 'ᠣ', v: 'ᠦ', n: 'ᠨ', ng: 'ᠩ', b: 'ᠪ', p: 'ᠫ', s: 'ᠰ', 'š': 'ᠱ', t: 'ᠲ', d: 'ᠳ',
    l: 'ᠯ', m: 'ᠮ', c: 'ᠴ', j: 'ᠵ', y: 'ᠶ', r: 'ᠷ', w: 'ᠸ', f: 'ᠹ', h: 'ᠾ', q: 'ᠬ', g: 'ᠭ',
    "k'": 'ᠻ', dz: 'ᠽ', "ts'": 'ᠼ', 'ž': 'ᡁ' };
  const PUNCT = { ',': '᠂', '.': '᠃', ';': '᠂', ':': '᠄' };
  const APOS = /[’ʼ῾ʻ‘`´]/g;

  // one word -> [[script, latin, ok]]; latin is the scheme's own spelling (e→a, o→u, ö ü→v, x→š, z→ž)
  function segs(word) {
    const w = word.normalize('NFC').toLowerCase().replace(APOS, "'").replace(/[öü]/g, 'v').replace(/x/g, 'š')
      .replace(/(^|[^d])z/g, '$1ž');
    const front = /[ev]|k(?![i'])/.test(w);         // k before i is also back (kitat)
    const A = front ? 'ᠡ' : 'ᠠ';
    const out = [];
    for (let i = 0; i < w.length; i++) {
      const ch = w[i], nx = w[i + 1];
      if (ch === '-' || ch === ' ') { out.push([/^[ae]$/.test(w.slice(i + 1)) ? MVS : NNBSP, '-', 1]); continue; }
      if (ch === 'n' && nx === 'g') { out.push([L.ng, 'ng', 1]); i++; continue; }
      if (ch === 't' && nx === 's' && w[i + 2] === "'") { out.push([L["ts'"], "ts'", 1]); i += 2; continue; }
      if (ch === 'd' && nx === 'z') { out.push([L.dz, 'dz', 1]); i++; continue; }
      if (ch === 'k' && nx === "'") { out.push([L["k'"], "k'", 1]); i++; continue; }
      if (ch === 'a' || ch === 'e') { out.push([A, 'a', 1]); continue; }
      if (ch === 'o') { out.push([L.o, 'u', 1]); continue; }      // typed o stays ᠣ (loanwords: kino)
      if (ch === 'k') { out.push([/[aeiouv]/.test(nx || '') ? 'ᠬ' : 'ᠭ', 'k', 1]); continue; }   // front velar
      if (L[ch]) { out.push([L[ch], ch, 1]); continue; }
      out.push([ch, ch, 0]);
    }
    return out;
  }
  function wordToScript(w) { return segs(w).map(x => x[0]).join(''); }
  function toScript(text) {
    return text.replace(/[A-Za-zÀ-žūšžŪŠŽöüÖÜ'’ʼ῾ʻ‘`´\-]+|[,.;:]/g, m => PUNCT[m] || wordToScript(m));
  }
  // the scheme's spelling of what was typed
  function romanize(word) { return segs(word).map(x => x[1]).join(''); }

  const API = { segs, wordToScript, toScript, romanize, PUNCT };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.MNG = API;
})(typeof window !== 'undefined' ? window : this);

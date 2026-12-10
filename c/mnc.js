/* Manchu on side C: romanization <-> script, the grammatical words, and the word / sentence parser.
   Used by manchu.js (the page) and by node for tests: MNC.init(lexRows) first, then MNC.parse(text).
   Romanization: Möllendorff (ū, š), with v = ū and x = š as typing shortcuts. The loanword letters
   (k' g' h' ts' dz ž sy c'y jy) are typed as written; z alone is ž.
   Grammar after L. M. Gorelova, Manchu Grammar (Brill 2002), cited by section and page; references that
   begin "Roth Li" are to G. Roth Li, Manchu: A Textbook for Reading Documents (Hawai‘i 2000). */
(function (root) {
  'use strict';

  // ------------------------------------------------------------------ letters --------
  const L2U = { a: 'ᠠ', e: 'ᡝ', i: 'ᡳ', o: 'ᠣ', u: 'ᡠ', 'ū': 'ᡡ', n: 'ᠨ', ng: 'ᠩ',
    k: 'ᡴ', g: 'ᡤ', h: 'ᡥ', b: 'ᠪ', p: 'ᡦ', s: 'ᠰ', 'š': 'ᡧ', t: 'ᡨ', d: 'ᡩ',
    l: 'ᠯ', m: 'ᠮ', c: 'ᠴ', j: 'ᠵ', y: 'ᠶ', r: 'ᡵ', f: 'ᡶ', w: 'ᠸ' };
  // loanword letters (Möllendorff): k' g' h' ts' dz ž, and the vowel y of sy, c'y, jy (SIBE IY, U+185F)
  const LOAN = { "k'": 'ᠺ', "g'": 'ᡬ', "h'": 'ᡭ', "ts'": 'ᡮ', dz: 'ᡯ', 'ž': 'ᡰ', "c'": 'ᡱ', jy: 'ᡷ', y_: 'ᡟ' };
  const U2L = {};
  for (const k in L2U) U2L[L2U[k]] = k;
  Object.assign(U2L, {            // read back: loanword letters, Mongolian and Sibe look-alikes
    'ᠺ': "k'", 'ᡬ': "g'", 'ᡭ': "h'", 'ᡮ': "ts'", 'ᡯ': 'dz', 'ᡰ': 'ž', 'ᡱ': "c'",
    'ᡷ': 'j', 'ᡟ': 'y', 'ᡲ': 'j', 'ᠢ': 'i', 'ᠤ': 'u', 'ᠦ': 'u', 'ᠥ': 'o',
    'ᠭ': 'g', 'ᠬ': 'h', 'ᠷ': 'r', 'ᠹ': 'f', 'ᠻ': 'h', 'ᠳ': 't', 'ᠱ': 'š',
    'ᡪ': 'j', 'ᡢ': 'k', 'ᡣ': 'k', 'ᡞ': 'i', 'ᠡ': 'e' });
  const PUNCT_U = { ',': '᠈', '.': '᠉', ';': '᠈', ':': '᠉' };
  const PUNCT_L = { '᠈': ',', '᠉': '.', '᠂': ',', '᠃': '.' };
  const VOW = /[aeiouū]/;
  const MANCHU_RE = /[᠀-᢯]/;
  const IGNORE_U = /[᠋-᠏‌‍]/g;          // FVS, MVS, ZWJ/ZWNJ
  const APOS = /[’ʼ῾ʻ‘`´]/g;

  function norm(s) {
    return s.normalize('NFC').toLowerCase().replace(APOS, "'")
      .replace(/v/g, 'ū').replace(/x/g, 'š')
      .replace(/(^|[^d])z/g, '$1ž')          // Norman's z for the loan letter ž (zung 容 = žung); dz stays
      .replace(/ū/g, 'ū').replace(/š/g, 'š').replace(/ž/g, 'ž')
      .replace(/[ūû]/g, 'ū').replace(/[ŝ]/g, 'š');
  }
  // one romanized word -> letters: [[script, latin, ok]]. Loanword letters: k' g' h' ts' dz ž (z alone = ž),
  // and y after s, c' or j with no vowel after it (sy, c'y, jy) is the vowel ᡟ; j before that y is ᡷ.
  function segs(w) {
    w = norm(w); const out = [];
    const yv = i => w[i] === 'y' && !VOW.test(w[i + 1] || '');
    for (let i = 0; i < w.length; i++) {
      const ch = w[i], nx = w[i + 1];
      if (ch === 'n' && nx === 'g') { out.push([L2U.ng, 'ng', 1]); i++; continue; }
      if (ch === 't' && nx === 's' && w[i + 2] === "'") { out.push([LOAN["ts'"], "ts'", 1]); i += 2; continue; }
      if (ch === 'd' && nx === 'z') { out.push([LOAN.dz, 'dz', 1]); i++; continue; }
      if (/[kghc]/.test(ch) && nx === "'") { out.push([LOAN[ch + "'"], ch + "'", 1]); i++; continue; }
      if (ch === 'ž' || ch === 'z') { out.push([LOAN['ž'], 'ž', 1]); continue; }
      if (ch === 'j' && yv(i + 1)) { out.push([LOAN.jy, 'j', 1]); continue; }
      if (ch === 'y' && yv(i) && i > 0 && (w[i - 1] === 's' || w[i - 1] === 'j' || (w[i - 1] === "'" && w[i - 2] === 'c'))) { out.push([LOAN.y_, 'y', 1]); continue; }
      if (L2U[ch]) { out.push([L2U[ch], ch, 1]); continue; }
      if (ch === '-' || ch === ' ') { out.push([' ', '-', 1]); continue; }
      out.push([ch, ch, 0]);
    }
    return out;
  }
  function wordToScript(w) {
    const sg = segs(w);
    return { s: sg.map(x => x[0]).join(''), bad: sg.map((x, i) => x[2] ? -1 : i).filter(i => i >= 0), segs: sg };
  }
  // a whole romanized text -> script (word by word; "-i" after a word becomes NNBSP + i)
  function toScript(text) {
    return norm(text).replace(/[a-zūšž'\-]+|[,.;:]/g, m => PUNCT_U[m] || wordToScript(m).s);
  }
  function scriptToRoman(text) {
    text = text.replace(/ᡴ᠋/g, 'ᠺ').replace(/ᡤ'/g, 'ᡬ').replace(/ᡥ'/g, 'ᡭ').replace(IGNORE_U, '');
    let o = '';
    for (const ch of text) {
      if (U2L[ch] != null) o += U2L[ch];
      else if (PUNCT_L[ch]) o += PUNCT_L[ch];
      else if (ch === ' ') o += '-';
      else o += ch;
    }
    return o;
  }
  // syllables (for display): V, CV, VC, CVC… after the usual Manchu rules; ng and the digraphs stay whole
  function letters(w) {
    const out = [];
    for (let i = 0; i < w.length; i++) {
      if (w[i] === 'n' && w[i + 1] === 'g') { out.push('ng'); i++; } else out.push(w[i]);
    }
    return out;
  }

  // ------------------------------------------------------------- vowel harmony -------
  // masculine a ū o, feminine e, neutral i u. The suffix vowel follows the last non-neutral vowel:
  // e -> e; o (last vowel o) -> o; a ū (or o not last) -> a; only i/u -> e.  (Gorelova III.2, III.6.4, pp. 89–99, 117–23)
  function harmony(stem) {
    const v = stem.replace(/[^aeiouū]/g, '');
    if (!v) return 'e';
    if (/e/.test(v)) return 'e';
    if (v[v.length - 1] === 'o') return 'o';
    if (/[aūo]/.test(v)) return 'a';
    return 'e';
  }
  const HV = { a: 0, e: 1, o: 2 };

  // ------------------------------------------------------------- verb endings -------
  // [forms (a/e/o variants or one), label, slot, extra]. slot: fin(ite), part(iciple), conv(erb), imp(erative).
  // `r` = built on the imperfect stem (ji -> jide-, je -> jete-, o -> ojo-, bi -> bisi-, n-stems -> -nde-).
  const END = [
    [['mbi'], 'IMPF', 'fin', { d: 'imperfect finite: present, future, habitual', ref: 'IV.5.8.1, pp. 286–8' }],
    [['mbihe'], 'IMPF.PST', 'part', { d: 'past imperfect: used to, was doing', ref: 'IV.5.8.1, p. 292' }],
    [['mbihebi'], 'IMPF.PST', 'fin', { d: 'past imperfect', ref: 'IV.5.8.1, p. 292' }],
    [['mbime'], 'CONV', 'conv', { d: 'converb: while, and at the same time', ref: 'IV.5.7.1, pp. 272–3' }],
    [['habi', 'hebi', 'hobi'], 'PST', 'fin', { p: 'h', d: 'past finite (perfect participle + copula bi)', ref: 'IV.5.8.1, pp. 290–1' }],
    [['kabi', 'kebi', 'kobi'], 'PST', 'fin', { p: 'k', d: 'past finite', ref: 'IV.5.8.1, pp. 290–1' }],
    [['ngkabi', 'ngkebi', 'ngkobi'], 'PST', 'fin', { p: 'ngk', d: 'past finite', ref: 'IV.5.8.1, p. 290' }],
    [['ha', 'he', 'ho'], 'PFV', 'part', { p: 'h', d: 'perfect participle; also a past finite form', ref: 'IV.5.6.1, pp. 254–7' }],
    [['ka', 'ke', 'ko'], 'PFV', 'part', { p: 'k', d: 'perfect participle (-ka class)', ref: 'IV.5.6.1, p. 256' }],
    [['ngka', 'ngke', 'ngko'], 'PFV', 'part', { p: 'ngk', d: 'perfect participle (-ngka class)', ref: 'IV.5.6.1, pp. 255–6' }],
    [['habihe', 'hebihe', 'hobihe'], 'PLUP', 'part', { p: 'h', d: 'pluperfect: had done (perfect participle + bihe, written together)', ref: 'IV.5.8.1, p. 292; Roth Li pp. 266, 358' }],
    [['kabihe', 'kebihe', 'kobihe'], 'PLUP', 'part', { p: 'k', d: 'pluperfect, written together', ref: 'IV.5.8.1, p. 292' }],
    [['ngkabihe', 'ngkebihe', 'ngkobihe'], 'PLUP', 'part', { p: 'ngk', d: 'pluperfect, written together', ref: 'IV.5.8.1, p. 292' }],
    [['habihebi', 'hebihebi', 'hobihebi'], 'PLUP', 'fin', { p: 'h', d: 'pluperfect with the copula bi (V-ha bihebi), written together', ref: 'IV.5.8.1, p. 292' }],
    [['hakūbihe', 'hekūbihe', 'hokūbihe'], 'NEG.PLUP', 'part', { d: 'negative pluperfect: had not done (V-hakū bihe), written together', ref: 'IV.5.8.1, pp. 291–2; Roth Li p. 359' }],
    [['rakūbihe'], 'NEG.IMPF.PST', 'part', { r: 1, d: 'negative past imperfect: was not doing, used not to (V-rakū bihe), written together', ref: 'Roth Li p. 359' }],
    [['hakū', 'hekū', 'hokū'], 'NEG.PFV', 'part', { d: 'negative perfect participle: did not', ref: 'IV.5.6.4, p. 261' }],
    [['kakū', 'kekū', 'kokū'], 'NEG.PFV', 'part', { p: 'k', d: 'negative perfect participle', ref: 'IV.5.6.4, p. 261' }],
    [['hakūbi', 'hekūbi', 'hokūbi'], 'NEG.PST', 'fin', { d: 'negative past finite', ref: 'IV.5.8.1, p. 291' }],
    [['hakūn', 'hekūn', 'hokūn'], 'NEG.PFV.Q', 'fin', { d: 'question with negative perfect: didn’t…?', ref: 'IV.5.10, p. 325' }],
    [['ra', 're', 'ro'], 'IPFV', 'part', { r: 1, d: 'imperfect participle; also a future/present finite form', ref: 'IV.5.6.1, pp. 254–7' }],
    [['rakū'], 'NEG.IPFV', 'part', { r: 1, d: 'negative imperfect participle: does not, will not', ref: 'IV.5.6.4, pp. 260–1' }],
    [['rkū'], 'NEG.IPFV', 'part', { r: 1, d: 'negative imperfect participle, contracted (sarkū)', ref: 'IV.5.6.4, pp. 260–1' }],
    [['rakūn'], 'NEG.IPFV.Q', 'fin', { r: 1, d: 'question with negative imperfect: doesn’t…?', ref: 'IV.5.10, p. 325' }],
    [['rahū'], 'APPR', 'fin', { r: 1, d: 'apprehensive: lest, I fear that', ref: 'IV.5.8.3, pp. 307–8' }],
    [['rao', 'reo', 'roo'], 'IMP.POL', 'fin', { r: 1, d: 'polite imperative / request (participle + interrogative o)', ref: 'IV.5.8.2.2, pp. 302–3' }],
    [['me'], 'IPFV.CVB', 'conv', { d: 'imperfect converb: -ing, and; links to the next verb', ref: 'IV.5.7.1, pp. 267–73' }],
    [['fi'], 'PFV.CVB', 'conv', { d: 'perfect converb: having done, and then; because', ref: 'IV.5.7.2, pp. 276–8' }],
    [['mpi', 'pi'], 'PFV.CVB', 'conv', { d: 'perfect converb in -mpi/-pi (some verbs only)', ref: 'IV.5.7.2, p. 276' }],
    [['ci'], 'COND', 'conv', { d: 'conditional converb: if, when; also topic (X-ci)', ref: 'IV.5.7.3, pp. 278–80' }],
    [['cibe'], 'CONC', 'conv', { d: 'concessive converb: although, even if', ref: 'IV.5.7.4, pp. 280–1' }],
    [['hai', 'hei', 'hoi'], 'DUR.CVB', 'conv', { d: 'durative converb: keep on doing', ref: 'IV.5.7.5, pp. 281–2' }],
    [['tala', 'tele', 'tolo'], 'TERM.CVB', 'conv', { d: 'terminal converb: until', ref: 'IV.5.7.6, pp. 282–3' }],
    [['nggala', 'nggele', 'nggolo'], 'ANT.CVB', 'conv', { d: 'before (doing)', ref: 'IV.5.7.7, pp. 283–4' }],
    [['tai', 'tei', 'toi'], 'CVB.INT', 'conv', { d: 'converb in -tai: firmly, to the end', ref: 'IV.5.7.6, p. 283' }],
    [['ki'], 'OPT', 'fin', { d: 'optative: let me / let us; wish (with se-: want to)', ref: 'IV.5.8.2.1, pp. 293–5' }],
    [['kini'], 'IMP.3', 'fin', { d: 'imperative of the third person: let him / may it', ref: 'IV.5.8.2.2, pp. 300–1' }],
    [['cina'], 'IMP.POL', 'fin', { d: 'polite imperative: please; why not (-ci + na)', ref: 'IV.5.8.2.2, pp. 301–2' }],
    [['su'], 'IMP', 'fin', { irr: 1, d: 'imperative in -su (a few verbs: bisu, oso, gaisu, baisu)', ref: 'IV.5.8.2.2, pp. 296–300' }],
    [[''], 'IMP', 'fin', { d: 'imperative: the bare stem', ref: 'IV.5.1, p. 233; IV.5.8.2.2' }],
  ];
  // derivational suffixes of verb stems, tried only when the derived verb is not in the dictionary
  const DERIV = [
    [['bu'], 'CAUS/PASS', 'causative or passive', 'IV.5.5, pp. 246–50'],
    [['mbu'], 'CAUS/PASS', 'causative or passive', 'IV.5.5, p. 249'],
    [['ndu', 'nu'], 'RECP', 'reciprocal / joint action', 'IV.5.5, pp. 250–2'],
    [['ca', 'ce', 'co'], 'ASSOC', 'joint action of several', 'IV.5.4, pp. 243, 250–1'],
    [['nji'], 'VEN', 'come to do', 'IV.5.3, p. 240'],
    [['na', 'ne', 'no'], 'AND', 'go to do', 'IV.5.3, pp. 239–40'],
    [['ša', 'še', 'šo'], 'FREQ', 'repeated / continued action', 'IV.5.4, pp. 242–3'],
    [['ta', 'te', 'to'], 'ITER', 'iterative / continued action', 'IV.5.4, pp. 243–4'],
    [['ja', 'je', 'jo'], 'DUR', 'durative', 'IV.5.4, pp. 242–3'],
  ];
  // irregular verbs: imperfect stem (before -re, -rakū…), perfect, imperatives
  const IRR = {
    bimbi: { ip: 'bisi', imp: ['bisu'] },
    ombi: { ip: 'ojo', imp: ['oso'] },
    jembi: { ip: 'jete', perf: ['jeke'], imp: ['jefu'] },
    jimbi: { ip: 'jide', imp: ['jio'] },
    gaimbi: { ip: 'gaija', imp: ['gaisu'] },
    baimbi: { imp: ['baisu'] },
    benjimbi: { imp: ['benju'] },
    gajimbi: { imp: ['gaji', 'gaju'] },
    bahambi: { perf: ['baha'] },
    sambi: { neg: ['sarkū'] },
    genembi: {}, sembi: {}, bumbi: {},
  };

  // ------------------------------------------------------------- grammatical words ---
  // c: CASE, PTL (sentence-final / predicative particle), NEG, Q, EXCL, POST, CNJ, PRON, AUX, ADV
  // g: gloss in the interlinear line; gov: what it takes before it; ref: Gorelova section and pages
  const G = (f, c, g, d, ref, extra) => Object.assign({ f, c, g, d, ref }, extra || {});
  const GRAM = [
    // case markers (written apart, except i after a vowel)
    G('be', 'CASE', 'ACC', 'accusative: marks the direct object; after a participle it makes a clause the object', 'IV.2.8, pp. 166–75'),
    G('de', 'CASE', 'DAT', 'dative-locative: to, at, in, for; after a participle: when, as (X-ra de)', 'IV.2.8, pp. 182–9'),
    G('i', 'CASE', 'GEN', 'genitive (of); also instrumental (with, by means of). After a vowel it is joined to the word (abkai)', 'IV.2.8, pp. 175–82'),
    G('ni', 'CASE', 'GEN', 'genitive after a word ending in -ng', 'IV.2.8, pp. 175–82'),
    G('ni', 'Q', 'Q', 'interrogative / exclamatory particle at the end of a sentence; after akū often -n', 'IV.9, pp. 377–8'),
    G('ci', 'CASE', 'ABL', 'ablative: from; in comparisons: than', 'IV.2.8, pp. 190–3; IV.2.6.1, p. 157'),
    G('deri', 'CASE', 'ABL.PROL', 'from, through, by way of', 'IV.2.8, pp. 193–4'),
    // copula and predicative particles
    G('bi', 'PTL', 'COP', 'copula after a nominal predicate: is, there is (the existential verb bi- is a separate word)', 'IV.9, pp. 368–9', { alt: 'PRON' }),
    G('kai', 'PTL', 'EMPH', 'sentence-final particle of certainty: indeed, surely; can stand in for the copula', 'IV.9, p. 369'),
    G('dere', 'PTL', 'PROB', 'sentence-final particle of supposition: probably, it must be; also in unreal conditions', 'IV.9, pp. 370–1', { alt: 'N' }),
    G('aise', 'PTL', 'perhaps', 'sentence-final particle of conjecture: perhaps, I suppose', 'Roth Li p. 366'),
    G('ayoo', 'PTL', 'I.fear', 'sentence-final particle of fear or doubt: I fear that, probably; ayoo sembi: to be afraid that', 'IV.5.8.3, p. 308; Roth Li pp. 361, 366'),
    G('dabala', 'PTL', 'only', 'restrictive sentence-final particle: only, merely, that is all; after an imperfect participle', 'IV.9, pp. 371–2'),
    G('inu', 'PTL', 'COP.AFF', 'at the end of a sentence: affirmative copula (it is indeed); elsewhere the adverb also, too', 'IV.9, pp. 369–70'),
    G('inu', 'ADV', 'also', 'also, too; even; yes (adverb)', 'IV.9, p. 370'),
    G('waka', 'NEG', 'NEG.COP', 'negates a nominal predicate: is not', 'IV.9, pp. 372–4'),
    G('akū', 'NEG', 'NEG.EXIST', 'there is not, without; after a participle it negates it (gene-he akū: did not go)', 'IV.9, pp. 372–3'),
    G('akūn', 'NEG', 'NEG.EXIST.Q', 'is there not…? isn’t it…?', 'IV.9, p. 378'),
    G('unde', 'NEG', 'not.yet', 'not yet; after an imperfect participle (naka-ra unde: has not yet stopped)', 'IV.9, p. 374'),
    G('ume', 'NEG', 'PROH', 'prohibitive: do not; with the imperfect participle of the next verb (ume gene-re)', 'IV.9, p. 374; IV.5.8.2.3, p. 304'),
    G('umai', 'NEG', 'not.at.all', 'not at all; opens a negation closed by akū', 'IV.9, pp. 374–5'),
    G('bikai', 'PTL', 'COP.EMPH', 'composite copula: bi + kai', 'IV.9, p. 375'),
    G('wajiha', 'PTL', 'that.is.all', 'that is all, it will be fine; after a conditional (X-ci uthai wajiha)', 'IV.9, p. 372'),
    // interrogative and exclamatory particles
    G('o', 'Q', 'Q', 'interrogative particle after verbs and copulas (ombi-o); often joined', 'IV.9, pp. 376–7'),
    G('nio', 'Q', 'Q', 'interrogative particle', 'IV.5.10, p. 324'),
    G('na', 'Q', 'Q', 'interrogative / exclamatory particle after nouns and verbs', 'IV.9, pp. 375–6'),
    G('nu', 'Q', 'Q', 'interrogative particle', 'IV.4.4, p. 222'),
    G('jiye', 'EXCL', 'EXCL', 'exclamatory particle (old)', 'IV.9, p. 379'),
    G('jiya', 'EXCL', 'EXCL', 'exclamatory particle (old)', 'IV.9, p. 379'),
    G('ya', 'EXCL', 'EXCL', 'exclamatory particle (inu ya: exactly!); also the pronoun which', 'IV.9, p. 379', { alt: 'PRON' }),
    // restrictive / distributive
    G('dari', 'PTL', 'every', 'each, every (with words of time: biyadari every month)', 'IV.9, pp. 379–80'),
    G('tome', 'POST', 'every', 'each, every (after a noun)', 'IV.9, p. 379'),
    G('canggi', 'PTL', 'only', 'only, just', 'IV.9, p. 371'),
    G('teile', 'POST', 'only', 'only; takes the genitive i', 'IV.8.1, p. 351', { gov: 'GEN' }),
    G('saka', 'PTL', 'just', 'rather, somewhat (after an adjective); just as (after a perfect participle)', 'IV.2.6, p. 156; IV.8.3, p. 367'),
    // postpositions
    G('adali', 'POST', 'like', 'like, the same as; takes the genitive i', 'IV.8.1, p. 345', { gov: 'GEN' }),
    G('gese', 'POST', 'like', 'like, as; takes the genitive i', 'IV.8.1, p. 345', { gov: 'GEN' }),
    G('baru', 'POST', 'toward', 'to, towards; takes the genitive i', 'IV.8.1, pp. 345, 347', { gov: 'GEN' }),
    G('emgi', 'POST', 'with', 'with, together with; takes the genitive i', 'IV.8.1, pp. 349–50', { gov: 'GEN' }),
    G('sasa', 'POST', 'with', 'together with; takes the genitive i', 'IV.8.1, pp. 349–50', { gov: 'GEN' }),
    G('funde', 'POST', 'instead.of', 'in place of, for; takes the genitive i', 'IV.8.1, p. 345', { gov: 'GEN' }),
    G('jalin', 'POST', 'for', 'because of, for the sake of; after a participle: in order to', 'IV.8.1, p. 345; IV.8.3, p. 363', { gov: 'GEN' }),
    G('jalinde', 'POST', 'for', 'for the sake of; because', 'IV.8.1, p. 190', { gov: 'GEN' }),
    G('dele', 'POST', 'on', 'on top of; takes the genitive i', 'IV.8.1, pp. 346–7', { gov: 'GEN' }),
    G('dergi', 'POST', 'above', 'above, over; takes the genitive i', 'IV.8.1, pp. 346–7', { gov: 'GEN' }),
    G('dergide', 'POST', 'on', 'on, above; takes the genitive i', 'IV.8.1, p. 347', { gov: 'GEN' }),
    G('dorgi', 'POST', 'inside', 'inside, among; takes the genitive i', 'IV.8.1, p. 348', { gov: 'GEN' }),
    G('dorgide', 'POST', 'inside', 'inside; takes the genitive i', 'IV.8.1, pp. 346–7', { gov: 'GEN' }),
    G('dolo', 'POST', 'inside', 'inside, within', 'IV.8.1', { gov: 'GEN' }),
    G('fejergi', 'POST', 'under', 'under, below; takes the genitive i', 'IV.8.1, pp. 346–7', { gov: 'GEN' }),
    G('fejile', 'POST', 'under', 'under, below; takes the genitive i', 'IV.8.1, pp. 346–7', { gov: 'GEN' }),
    G('hanci', 'POST', 'near', 'near, close to; takes the genitive i', 'IV.8.1, pp. 346–7', { gov: 'GEN' }),
    G('julergi', 'POST', 'in.front', 'in front of, south of; takes the genitive i', 'IV.8.1', { gov: 'GEN' }),
    G('ninggude', 'POST', 'on.top', 'on top of; takes the genitive i', 'IV.8.1, pp. 345, 347', { gov: 'GEN' }),
    G('sidende', 'POST', 'between', 'between, in the interval of; takes the genitive i', 'IV.8.1, pp. 346–7', { gov: 'GEN' }),
    G('songkoi', 'POST', 'according.to', 'according to; takes the genitive i; after a participle: as', 'IV.8.1, p. 346; IV.8.3, p. 363', { gov: 'GEN' }),
    G('tule', 'POST', 'outside', 'outside; takes the genitive i', 'IV.8.1, pp. 345, 347', { gov: 'GEN' }),
    G('tulergi', 'POST', 'outside', 'outside; takes the genitive i', 'IV.8.1, p. 347', { gov: 'GEN' }),
    G('tulgiyen', 'POST', 'besides', 'besides, apart from; takes the ablative ci', 'IV.8.1, pp. 192–3, 346', { gov: 'ABL' }),
    G('amala', 'POST', 'after', 'behind, after; takes the ablative ci; also a conjunction after', 'IV.8.1, pp. 346, 348, 361', { gov: 'ABL' }),
    G('amargi', 'POST', 'behind', 'behind, north of', 'IV.8.1, p. 348'),
    G('amasi', 'POST', 'back', 'back, backward; henceforth; takes the ablative ci', 'IV.8.1, pp. 346, 348', { gov: 'ABL' }),
    G('julesi', 'POST', 'forward', 'forward, toward the front; takes the ablative ci', 'IV.8.1', { gov: 'ABL' }),
    G('otolo', 'POST', 'until', 'until, up to; takes the dative de (from the verb o-)', 'IV.5.7.7, pp. 283–4; IV.8.1, pp. 345–6', { gov: 'DAT' }),
    G('isitala', 'POST', 'until', 'up to, until; takes the dative de', 'IV.8.1, pp. 283, 345–7', { gov: 'DAT' }),
    G('acame', 'POST', 'according.to', 'in accordance with; takes the dative de', 'IV.8.1, p. 346', { gov: 'DAT' }),
    G('aisilame', 'POST', 'helping', 'in accordance with; takes the dative de', 'IV.8.1, p. 346', { gov: 'DAT' }),
    G('dahame', 'POST', 'since', 'according to (takes be); after a participle + be: because, since', 'IV.8.1, pp. 345–6; IV.8.3, pp. 364–5', { gov: 'ACC' }),
    G('onggolo', 'POST', 'before', 'before (in time); after an imperfect participle: before doing', 'IV.5.7.7, pp. 283–4'),
    G('jakade', 'POST', 'before', 'in front of, in the presence of, near, by; takes the genitive i (ejen i jakade)', 'IV.8.3, pp. 363–4; Roth Li p. 356', { gov: 'GEN' }),
    G('manggi', 'CNJ', 'after', 'after (doing), once; follows a perfect participle', 'IV.8.1, p. 351; IV.8.3, p. 361'),
    G('jakade', 'CNJ', 'when', 'when, since, because (after an imperfect participle); in the presence of (after i)', 'IV.8.3, pp. 363–4'),
    G('nakū', 'CNJ', 'as.soon.as', 'as soon as, after; after an imperative', 'IV.8.3, p. 367'),
    G('anggala', 'CNJ', 'rather.than', 'instead of, rather than; sere anggala: not only…but', 'IV.8.1, p. 359; IV.8.3, p. 362'),
    G('gojime', 'CNJ', 'although', 'although, but; after a participle', 'IV.8.2, p. 358'),
    G('turgunde', 'CNJ', 'because', 'because, since', 'IV.8.2, p. 358'),
    G('erinde', 'CNJ', 'when', 'at the time when', 'IV.8.2, p. 357'),
    G('fonde', 'CNJ', 'when', 'when, at the time', 'IV.8.2, p. 357'),
    G('bade', 'CNJ', 'if', 'if, when, since (after a participle)', 'IV.8.2, pp. 353–4, 357–8'),
    G('dade', 'CNJ', 'besides', 'besides, moreover; in addition to', 'IV.8.2, pp. 356–7'),
    G('tetendere', 'CNJ', 'since', 'since, if indeed; after a conditional converb', 'IV.8.3, p. 367'),
    // conjunctions and sentence connectives
    G('aika', 'CNJ', 'if', 'if, whether (with -ci / oci / ohode)', 'IV.8.2, pp. 354, 358'),
    G('aikabade', 'CNJ', 'if', 'if, in case', 'IV.8.2, pp. 353, 358'),
    G('akūci', 'CNJ', 'otherwise', 'otherwise, or else', 'IV.8.2, p. 357'),
    G('bai', 'CNJ', 'but', 'but; just, merely', 'IV.8.2, p. 357'),
    G('damu', 'CNJ', 'but/only', 'but, only', 'IV.8.2, p. 352'),
    G('eici', 'CNJ', 'or', 'or; eici … eici: either … or', 'IV.8.2, p. 357'),
    G('eicibe', 'CNJ', 'anyway', 'in any case, although', 'IV.8.2, p. 358'),
    G('geli', 'CNJ', 'also', 'also, again, and', 'IV.8.2, p. 356'),
    G('jai', 'CNJ', 'and', 'and, next, again', 'IV.8.2, p. 471'),
    G('kemuni', 'ADV', 'still', 'still, yet; and', 'IV.8.2, p. 471'),
    G('hono', 'ADV', 'still', 'still, even', 'IV.8.2, p. 356'),
    G('uthai', 'CNJ', 'then', 'then, at once; it is precisely', 'IV.8.2, p. 357'),
    G('udu', 'CNJ', 'although', 'although (with -cibe / seme); as a pronoun: how many', 'IV.8.2, pp. 355–6, 360'),
    G('udu', 'PRON', 'how.many', 'how many, several', 'IV.4.4'),
    G('ereni', 'CNJ', 'therefore', 'by this, therefore', 'IV.8.2, p. 359'),
    G('ele', 'CNJ', 'the.more', 'ele … ele: the more … the more; also all', 'IV.8.2, p. 359; IV.4.6, p. 224'),
    G('tuttu', 'ADV', 'so', 'so, thus (that way); tuttu ofi: therefore', 'IV.8.2, pp. 355, 358–9'),
    G('uttu', 'ADV', 'so', 'so, thus (this way)', 'IV.8.2, pp. 355, 358–9'),
    G('ainci', 'ADV', 'probably', 'probably, perhaps', 'IV.9, p. 370'),
    G('teni', 'ADV', 'only.then', 'only then, just now', 'IV.6'),
    G('umesi', 'ADV', 'very', 'very', 'IV.6'),
    G('ambula', 'ADV', 'greatly', 'greatly, much', 'IV.6'),
    // grammaticalised forms of bi-, o-, se- used as conjunctions / topic markers
    G('oci', 'CNJ', 'TOP', 'topic: as for; if (conditional of o-)', 'IV.8.3, pp. 365, 403, 410–1'),
    G('ocibe', 'CNJ', 'although', 'although (concessive of o-)', 'IV.8.3, p. 365'),
    G('ofi', 'CNJ', 'because', 'because, being (perfect converb of o-)', 'IV.8.3, pp. 365–6'),
    G('ohode', 'CNJ', 'if/when', 'if, when (o-ho + de)', 'IV.8.3, pp. 359–60'),
    G('ojorode', 'CNJ', 'when', 'when (o-joro + de)', 'IV.8.3, p. 365'),
    G('seme', 'CNJ', 'QUOT', 'saying, that (quotative); so that; although (udu … seme)', 'IV.8.3, pp. 358, 509–10, 528'),
    G('seci', 'CNJ', 'TOP', 'if one says; as for (topic)', 'IV.8.3, pp. 365, 410'),
    G('secibe', 'CNJ', 'although', 'although (concessive of se-)', 'IV.8.3, p. 365'),
    G('sehede', 'CNJ', 'if/when', 'if, when (se-he + de)', 'IV.8.3, p. 365'),
    G('serede', 'CNJ', 'when', 'when (se-re + de)', 'IV.8.3, p. 365'),
    G('sere', 'CNJ', 'called', 'called, so-called (imperfect participle of se-); marks a topic', 'IV.8.3, pp. 402, 412, 434', { nom: 1 }),
    G('serengge', 'CNJ', 'TOP', 'as for, what is called (se-re-ngge)', 'IV.8.3, pp. 427, 432–3', { nom: 1 }),
    G('sehengge', 'CNJ', 'TOP', 'what was said, as for (se-he-ngge)', 'IV.8.3, pp. 427, 432–3', { nom: 1 }),
    G('bici', 'CNJ', 'if', 'if there is; if (conditional of bi-)', 'IV.8.3, pp. 358–9, 365–6'),
    G('bicibe', 'CNJ', 'although', 'although (concessive of bi-)', 'IV.8.3, pp. 360, 365'),
    G('bime', 'CNJ', 'and', 'and, while (imperfect converb of bi-)', 'IV.8.3, p. 365'),
    G('bimbime', 'CNJ', 'however', 'and yet, however', 'IV.8.2, p. 357'),
    G('bifi', 'CNJ', 'being', 'being, having been (perfect converb of bi-)', 'IV.8.3, p. 365'),
    G('bihede', 'CNJ', 'if/when', 'if, when (bi-he + de)', 'IV.8.3, p. 365'),
    G('bisirede', 'CNJ', 'when', 'when (bisi-re + de)', 'IV.8.3, p. 365'),
    G('ningge', 'PTL', 'NR', 'the one (who / which): substantivizer', 'IV.2.4.1, pp. 153–4'),
    // pronouns (Gorelova IV.4, pp. 214–30)
    ...pronouns(),
  ];
  function pronouns() {
    const P = [];
    const para = (base, gl, forms) => {
      const labs = ['', 'GEN', 'DAT', 'ACC', 'ABL', 'POSS'];
      forms.forEach((f, k) => { if (f) (Array.isArray(f) ? f : [f]).forEach(x => P.push(G(x, 'PRON', gl + (labs[k] ? '.' + labs[k] : ''), (labs[k] ? labs[k].toLowerCase() + ' of ' : '') + base + ' (' + gl + ')', 'IV.4.1–4.3, pp. 214–9', { base }))); });
    };
    para('bi', '1SG', ['bi', 'mini', 'minde', 'mimbe', 'minci', 'miningge']);
    para('si', '2SG', ['si', 'sini', 'sinde', 'simbe', 'sinci', 'siningge']);
    para('i', '3SG', ['i', 'ini', 'inde', 'imbe', 'inci', 'iningge']);
    para('be', '1PL.EXCL', ['be', 'meni', 'mende', 'membe', 'menci', 'meningge']);
    para('muse', '1PL.INCL', ['muse', 'musei', 'musede', 'musebe', 'museci', 'museingge']);
    para('suwe', '2PL', ['suwe', 'suweni', 'suwende', 'suwembe', 'suwenci', 'suweningge']);
    para('ce', '3PL', ['ce', 'ceni', 'cende', 'cembe', 'cenci', 'ceningge']);
    para('ere', 'this', ['ere', 'erei', 'ede', ['ebe', 'erebe'], 'ereci', 'ereingge']);
    para('tere', 'that', ['tere', 'terei', 'tede', ['tebe', 'terebe'], 'tereci', 'tereingge']);
    para('ese', 'these', ['ese', 'esei', 'esede', 'esebe', 'eseci']);
    para('tese', 'those', ['tese', 'tesei', 'tesede', 'tesebe', 'teseci']);
    para('we', 'who', ['we', 'wei', 'wede', 'webe', 'weci', 'weingge']);
    para('ai', 'what', ['ai', 'aii', 'aide', 'aibe', 'aici']);
    P.push(G('ya', 'PRON', 'which', 'which, who (interrogative)', 'IV.4.4, pp. 219–23'));
    P.push(G('yaya', 'PRON', 'every', 'every, any', 'IV.4.5, p. 223'));
    P.push(G('beye', 'PRON', 'self', 'self, body; one’s own', 'IV.4.7, pp. 225–7'));
    P.push(G('ainu', 'PRON', 'why', 'why', 'IV.4.4, p. 221'));
    P.push(G('adarame', 'PRON', 'how', 'how', 'IV.4.4, p. 221'));
    P.push(G('absi', 'PRON', 'how', 'how!, where to', 'IV.4.4, p. 221'));
    P.push(G('aibi', 'PRON', 'where', 'where is', 'IV.4.4, p. 221'));
    P.push(G('aibide', 'PRON', 'where', 'where (at)', 'IV.4.4, p. 221'));
    P.push(G('aibici', 'PRON', 'from.where', 'from where', 'IV.4.4, p. 221'));
    P.push(G('aika', 'PRON', 'if', 'if; anything', 'IV.4.5'));
    return P;
  }
  const GRAMX = new Map();                      // form -> [entries]
  for (const g of GRAM) { if (!GRAMX.has(g.f)) GRAMX.set(g.f, []); GRAMX.get(g.f).push(g); }

  // auxiliaries that join the verb before them into one block (Gorelova IV.5.9, pp. 309–22)
  const AUXV = { bimbi: 'be', ombi: 'become/may', sembi: 'say', acambi: 'should', mutembi: 'can', jabdumbi: 'manage',
    wajimbi: 'finish', bahanambi: 'know.how', tuwambi: 'try', mutebumbi: 'can', ojorakū: 'must.not' };

  const CONS = {
    PROG: ['progressive / durative', 'V-me bi, V-me bihe: an action going on, or habitual (bi- as auxiliary)', 'IV.5.9, pp. 309–13'],
    PERF: ['perfect', 'V-ha bi: a completed action with its result', 'IV.5.8.1, pp. 290–1; IV.5.9'],
    PLUP: ['pluperfect', 'V-ha bihe, V-habi bihe: had done; bihe may take the copula again (V-ha bihebi, V-ha bihe kai)', 'IV.5.8.1, p. 292; Roth Li p. 358'],
    NEGPST: ['negative past', 'V-hakū bihe: had not done; V-rakū bihe: was not doing, did not use to; V-hakū bi, V-rakū bi: the negative with the copula', 'Roth Li p. 359; IV.5.6.4'],
    PSTPROG: ['past progressive', 'V-me bihe, V-me bihebi: was doing, used to do; the source of V-mbihe', 'IV.5.8.1, p. 292; Roth Li p. 358'],
    NEG: ['negation', 'V-ha akū: did not; V-ra akū: does not; V-ra unde: not yet', 'IV.9, pp. 372–4; IV.5.6.4'],
    MOD: ['modal', 'V-ci ombi: may, can; V-ci acambi: should; V-ci ojorakū: must not; V-rakū oci ojorakū: must', 'IV.5.9, pp. 309–22'],
    AUX: ['auxiliary', 'V-me mutembi: can; V-me jabdumbi: manage, have time to; V-me wajimbi: finish; V-me bahanambi: know how to', 'IV.5.9, pp. 310–2'],
    DES: ['desiderative', 'V-ki sembi: want to, intend to (optative + se- “to say”)', 'IV.5.8.2.1, pp. 293–5; IV.5.9, p. 319'],
    PROH: ['prohibitive', 'ume V-re: do not (ume + imperfect participle)', 'IV.5.8.2.3, p. 304'],
    RES: ['resultative', 'V-fi bi, V-fi bihe: the action is done and its result stands (ejefi bi: it is recorded)', 'Roth Li pp. 358–9'],
    CONT: ['continuative', 'V-hai bi, V-hai bihe: the action has kept on up to now, or kept on in the past (erehei bi)', 'IV.5.7.5, pp. 281–2; Roth Li pp. 358–9'],
    SUB: ['subordinate predicate', 'a participle or converb with a form of bi-, o- or se- as a clause link: V-ha bime, V-ra oci, V-rakū ofi, V-ha seme, V-ra onggolo, V-me ohode…', 'IV.5.9, pp. 313–21'],
  };
  // ------------------------------------------------------------- lexicon -------------
  let LEX = new Map();            // headword -> row [hw, ko, cn, notes?]
  let VSTEM = new Map();          // verb stem -> [lemma]
  let IPSTEM = new Map();         // imperfect stem (jide, jete, ojo, bisi, -nde) -> lemma
  let PHR = new Map();            // first word -> [[words…], hw]
  let FORMOF = new Map();         // form -> [[lemma, label]]
  let LOOSE = new Map();          // u/ū-blind key -> [headwords]
  const loose = w => w.replace(/ū/g, 'u').replace(/(.)\1/g, '$1');
  function init(rows) {
    LEX = new Map(); VSTEM = new Map(); IPSTEM = new Map(); PHR = new Map(); FORMOF = new Map(); LOOSE = new Map();
    for (const r of rows) {
      const hw = r[0];
      if (!LEX.has(hw)) LEX.set(hw, r); else { const o = LEX.get(hw); if (!o[3] && r[3]) LEX.set(hw, r); }
      if (hw.includes(' ')) {
        const ws = hw.split(' ');
        if (!PHR.has(ws[0])) PHR.set(ws[0], []);
        PHR.get(ws[0]).push([ws, hw]);
        continue;
      }
      add(LOOSE, loose(hw), hw);
      if (/mbi$/.test(hw) && hw.length > 3) {
        const st = hw.slice(0, -3);
        add(VSTEM, st, hw);
        const n = r[3] || {};
        (n.stem || []).forEach(s => add(VSTEM, s, hw));
        (n.impf || []).forEach(x => { if (/^nd/.test(x)) add(IPSTEM, st + 'nd' + x[2], hw); else if (x === 'tere') add(IPSTEM, st + 'te', hw); else if (x === 'dere') add(IPSTEM, st + 'de', hw); });
        (n.ipart || []).forEach(f => add(IPSTEM, f.replace(/r[aeo]$/, ''), hw));
      }
      if (r[3] && r[3].of) for (const [lem, lab] of r[3].of) add(FORMOF, hw, [lem, FLAB[lab] || lab]);
    }
    for (const lem in IRR) {
      const st = lem.slice(0, -3), x = IRR[lem];
      if (x.ip) add(IPSTEM, x.ip, lem);
      add(VSTEM, st, lem);
    }
    for (const [k, v] of PHR) v.sort((a, b) => b[0].length - a[0].length);
  }
  function add(m, k, v) { if (!m.has(k)) m.set(k, []); const a = m.get(k); if (!a.some(x => JSON.stringify(x) === JSON.stringify(v))) a.push(v); }
  const FLAB = { PERF: 'PFV', 'IMPF.PART': 'IPFV', PAST: 'PST', 'NEG.PERF': 'NEG.PFV', 'PERF.CONV': 'PFV.CVB', 'IMPF.CONV': 'IPFV.CVB',
    'PERF.INT': 'PFV.Q', INT: 'Q', NEG: 'NEG.IPFV', 'PAST.COND': 'PST.COND' };
  const lex = w => LEX.get(w);
  // short gloss in the chosen language: first sense, first item
  function gloss(hw, lang, seen) {
    const r = LEX.get(hw); if (!r) return '';
    const cut = t => t.replace(/^[\s。.]+/, '').replace(/^\[[^\]]*\]\s*/, '').replace(/^\d+\.\s*/, '').replace(/^[\s,，]+/, '').split(/[,，;；]\s*/)[0].replace(/\s*\([^)]*\)\s*$/, '').trim();
    const real = g => /[가-힣㐀-鿿]/.test(g);
    const ko = r[1] || '', zh = r[2] || '';
    // "= agūra", "= abkai tura alin [지명] 天柱山", "= gesuhe = gelaha 다시 깨어났다": a variant of other headwords;
    // each whole run of Manchu words after a "=" is a target, what follows the last one is the entry's own gloss
    const targets = []; let rest = ko, m;
    while ((m = rest.match(/^=\s*([a-zūšž' ,]*[a-zūšž'])\s*/i))) { targets.push(...m[1].toLowerCase().split(/\s*,\s*/)); rest = rest.slice(m[0].length); }
    const own = cut(rest);
    const first = lang === 'zh' ? cut(zh) || own : own;
    if (first && (real(first) || !targets.length)) return first;
    if (targets.length) {                        // nothing of its own: the gloss of what it is a variant of
      seen = seen || new Set([hw]);
      for (const t of targets) {
        if (seen.has(t)) continue; seen.add(t);
        const g = gloss(t, lang, seen); if (g && real(g)) return g;
      }
    }
    return cut(zh) || first || (targets.length ? '= ' + (targets.find(t => t !== hw) || targets[0]) : ko.replace(/^\[([^\]]*)\]\s*$/, '$1').trim());
  }

  // particles the dictionary splits off its own headwords (the `seg` note: ba+be, bi+o, bi+dere)
  const SEGCL = { be: ['ACC', 'accusative, written together', 'IV.2.8, pp. 166–75'], de: ['DAT', 'dative-locative, written together', 'IV.2.8, pp. 182–9'],
    ci: ['ABL', 'ablative, written together', 'IV.2.8, pp. 190–3'], i: ['GEN', 'genitive / instrumental, written together', 'IV.2.8, pp. 175–82'],
    deri: ['ABL.PROL', 'from, through, written together', 'IV.2.8, pp. 193–4'], o: ['Q', 'interrogative particle, written together', 'IV.9, pp. 376–7'],
    ni: ['Q', 'interrogative / exclamatory particle, written together', 'IV.9, pp. 377–8'], kai: ['EMPH', 'particle of certainty, written together', 'IV.9, p. 369'],
    dere: ['PROB', 'particle of supposition, written together', 'IV.9, pp. 370–1'] };
  // Is a headword only the verb form `a`? Its Korean gloss says: none at all (the entry has only the 淸文鑑 Chinese), or a
  // gloss that ends as that form would in Korean (gene 가라; genembio 가느냐?; banjire 사는, 살아갈; bici ~이 있다면).
  // Most of the comma items have to end so: dasame 거듭하여, 재차, 다시 한번 is an adverb; duha 창자 is no participle.
  function koItems(ko) {
    return (ko || '').replace(/^=\s*[a-zūš' ]+/, '').replace(/\[[^\]]*\]/g, '').split(/[,;，；]\s*/)
      .map(x => x.replace(/\([^)]*\)/g, '').trim()).filter(x => /[가-힣]/.test(x));
  }
  function formish(ko, a) {
    if (/^=\s*[a-zūš']+(?<!mbi)(\s|$)/.test(ko || '')) return false;      // "= funggaha": a variant of another word
    const its = koItems(ko);
    if (!its.length) return true;
    const lab = a.lab || '', q = a.m.some(m => m.t === 'clit' && m.lab === 'Q');
    const jong = it => { const c = it[it.length - 1]; return c >= '가' && c <= '힣' ? (c.charCodeAt(0) - 0xAC00) % 28 : -1; };
    let test;
    if (q) test = it => /[?？]$/.test(it) || /(냐|까|가|나|니|지)$/.test(it.replace(/[?？!.\s]+$/, ''));
    else if (a.m.length === 1 && a.m[0].lab === 'IMP' || /^IMP(\.|$)/.test(lab)) test = it => /(라|오|요|렴|려므나)$/.test(it);
    else if (lab === 'OPT') test = it => /(자|라|요|다)$/.test(it);
    else if (/CVB|COND|CONC|CONV/.test(lab)) test = it => /(며|면|서|고|여|게|도록|지만|려고|니|도|까지)$/.test(it) || /[하되]어$/.test(it);
    else if (/^NEG/.test(lab)) test = it => /(않|못|없|말|아니|안 |모르)/.test(it) && (/다$/.test(it) || /(는|던)$/.test(it) || jong(it) === 4 || jong(it) === 8);
    else if (lab === 'PFV') test = it => /[았었였했렸졌났갔왔됐]다$/.test(it) || /던$/.test(it) || (jong(it) === 4 && !/는$/.test(it) && it.length > 1 && (/\s/.test(it) || /[한은인된운온난른린진힌긴]$/.test(it)));
    else if (lab === 'IPFV') test = it => /다$/.test(it) || /는$/.test(it) || (jong(it) === 8 && it.length > 1 && (/\s/.test(it) || /[할을일될울올날를릴질힐길갈]$/.test(it)));
    else test = it => /(다|요|오)$/.test(it);
    const hit = its.filter(it => test(it.replace(/[!.~\s]+$/, ''))).length;
    return hit > 0 && hit * 2 >= its.length;
  }

  // ------------------------------------------------------------- Chinese in Manchu letters; names ---
  // The Manchu spellings of the Mandarin syllables, built here from the conventions of Qing transcription (the full
  // table of equivalences is in Roth Li, pp. 377–81): oo = ao, eo = ou, -iy- and -uw- between vowels, ioi = ü,
  // gi ki hi and ji ci si both for pinyin ji qi xi, dz ts' ž and the syllables sy jy c'y, g' k' h' before a and o,
  // ū after g k h. HAN: Manchu syllable -> the pinyin syllables it may stand for.
  const HAN = (() => {
    const SYL = { '': 'a ai an ang ao e ei en eng er o ou', b: 'a ai an ang ao ei en eng i ian iao ie in ing o u',
      p: 'a ai an ang ao ei en eng i ian iao ie in ing o ou u', m: 'a ai an ang ao e ei en eng i ian iao ie in ing iu o ou u',
      f: 'a an ang ei en eng o ou u', d: 'a ai an ang ao e ei en eng i ian iao ie ing iu ong ou u uan ui un uo',
      t: 'a ai an ang ao e eng i ian iao ie ing ong ou u uan ui un uo',
      n: 'a ai an ang ao e ei en eng i ian iang iao ie in ing iu ong ou u uan uo ü üe',
      l: 'a ai an ang ao e ei eng i ia ian iang iao ie in ing iu ong ou u uan un uo ü üe',
      g: 'a ai an ang ao e ei en eng ong ou u ua uai uan uang ui un uo', k: 'a ai an ang ao e en eng ong ou u ua uai uan uang ui un uo',
      h: 'a ai an ang ao e ei en eng ong ou u ua uai uan uang ui un uo',
      j: 'i ia ian iang iao ie in ing iong iu u uan ue un', q: 'i ia ian iang iao ie in ing iong iu u uan ue un',
      x: 'i ia ian iang iao ie in ing iong iu u uan ue un',
      zh: 'a ai an ang ao e ei en eng i ong ou u ua uai uan uang ui un uo', ch: 'a ai an ang ao e en eng i ong ou u ua uai uan uang ui un uo',
      sh: 'a ai an ang ao e ei en eng i ou u ua uai uan uang ui un uo', r: 'an ang ao e en eng i ong ou u uan ui un uo',
      z: 'a ai an ang ao e ei en eng i ong ou u uan ui un uo', c: 'a ai an ang ao e en eng i ong ou u uan ui un uo',
      s: 'a ai an ang ao e en eng i ong ou u uan ui un uo',
      y: 'a an ang ao e i in ing ong ou u uan ue un', w: 'a ai an ang ei en eng o u' };
    const INI = { '': [''], zh: ['j'], ch: ['c'], sh: ['š'], r: ['ž'], z: ['dz'], c: ["ts'", 'ts'], j: ['g', 'j'], q: ['k', 'c'], x: ['h', 's'] };
    const Y = { a: ['ya'], an: ['yan'], ang: ['yang'], ao: ['yoo', 'yao'], e: ['ye', 'iye'], i: ['i'], in: ['in'], ing: ['ing'], ong: ['yung'], ou: ['io', 'yeo'],
      u: ['ioi', 'yu'], uan: ['yuwan'], ue: ['yuwei', 'yuwe', 'yo'], un: ['yūn', 'yun'] };
    const W = { a: ['wa'], ai: ['wai'], an: ['wan'], ang: ['wang'], ei: ['wei', 'ui'], en: ['wen'], eng: ['ung'], o: ['o', 'wo'], u: ['u'] };
    const APICAL = { zh: ['jy'], ch: ["c'y", 'cy'], sh: ['ši'], r: ['ži'], z: ['dzi', 'dz', 'dzy'], c: ["ts'i", 'tsi', "ts'y", 'tsy'], s: ['sy'] };
    const PAL = { i: ['i'], ia: ['iya'], ian: ['iyan'], iang: ['iyang'], iao: ['iyoo', 'iyao'], ie: ['iye', 'iyai'], in: ['in'], ing: ['ing'], iong: ['iong', 'iyung'],
      iu: ['io'], u: ['ioi'], uan: ['iowan'], ue: ['iowei', 'iyo'], un: ['iyūn', 'iyun'] };
    const FIN = { ao: ['oo', 'ao'], ou: ['eo'], ong: ['ung'], er: ['el'], ia: ['iya'], ian: ['iyan'], iang: ['iyang'], iao: ['iyoo', 'iyao'], ie: ['iye'], iu: ['io'],
      ua: ['uwa'], uai: ['uwai'], uan: ['uwan'], uang: ['uwang'], uo: ['o', 'uwe'], 'ü': ['ioi'], 'üe': ['iowei', 'iyo'] };
    const map = new Map();
    const put = (mn, py) => { if (!map.has(mn)) map.set(mn, []); if (!map.get(mn).includes(py)) map.get(mn).push(py); };
    for (const ini in SYL) for (const f of SYL[ini].split(' ')) {
      const py = (ini + f).replace('ü', 'ü');
      if (ini === 'y') { Y[f].forEach(x => put(x, py)); continue; }
      if (ini === 'w') { W[f].forEach(x => put(x, py)); continue; }
      if (f === 'i' && APICAL[ini]) { APICAL[ini].forEach(x => put(x, py)); continue; }
      if (/^[jqx]$/.test(ini)) { for (const c of INI[ini]) for (const x of PAL[f]) put(c + x, py); continue; }
      const velar = /^[gkh]$/.test(ini);
      let fs = FIN[f] || [f];
      if (velar && f === 'e') fs = ['e', 'o'];                                   // 河 ho, 哥 g'o
      if (velar && /^u/.test(f)) fs = fs.concat(fs.map(x => x.replace(/^u/, 'ū')));  // hū, hūwang, gūwa, hūi
      if (/^[fm]$/.test(ini) && f === 'eng') fs = ['eng', 'ung'];                // fung, mung
      if (ini === 'l' && f === 'i') fs = ['i', 'ii'];                            // lii 李 in early texts
      for (const c of INI[ini] || [ini]) for (const x of fs) {
        put(c + x, py);
        if (velar && /^[ao]/.test(x)) put(c + "'" + x, py);
      }
    }
    return map;
  })();
  // a word wholly made of such syllables, in the fewest syllables: ciyanši -> [ciyan, ši]; null if it is not
  function hanSyl(w) {
    const n = w.length, best = new Array(n + 1).fill(null); best[0] = [];
    for (let i = 0; i < n; i++) {
      if (!best[i]) continue;
      for (let j = i + 1; j <= Math.min(n, i + 8); j++) {
        if (!HAN.has(w.slice(i, j))) continue;
        if (!best[j] || best[j].length > best[i].length + 1) best[j] = best[i].concat(w.slice(i, j));
      }
    }
    const sy = best[n];
    if (!sy || !sy.length) return null;
    // plain open syllables are as likely a Manchu or Mongol name (bosihi, cahadai): a word of several syllables
    // counts only if one of them has a shape that Chinese transcription gives (-iy-, -uw-, oo, eo, io, -ng, dz, ts, ž, sy, jy, g')
    // (-ng before g or k is as often the Manchu -ngga, -nggū: dayangga)
    return sy.length === 1 || sy.some((x, k) => /iy|[uū]w|oo|eo|io|dz|ts|ž|sy$|jy$|'/.test(x) || /ng$/.test(x) && !/^[gk]/.test(sy[k + 1] || '')) ? sy : null;
  }
  // how often each headword is read in the SSWJ corpus (c/data/mnc/freq.json): breaks ties between analyses of equal weight
  let FREQ = new Map();
  function initFreq(f) { FREQ = new Map(Object.entries(f || {})); }
  const byScore = (a, b) => a.s - b.s || (FREQ.get(b.lemma) || 0) - (FREQ.get(a.lemma) || 0);
  // proper names (c/data/mnc/names.json): name -> where it was found
  let NAMES = new Map();
  const NAMESRC = { l: '滿文老檔 (Manwen Laodang)', e: 'Eminent Chinese of the Ch‘ing Period' };
  function initNames(rows) { NAMES = new Map(); for (const r of rows || []) NAMES.set(r[0], r[1] || ''); }

  // ------------------------------------------------------------- one word ------------
  // An analysis: { lemma, pos, m: [{f, t:'root'|'der'|'inf'|'clit', lab, d, ref}], s: score (lower is better), via }
  function analyseWord(w) {
    const out = [];
    const push = a => { if (!out.some(b => b.key === a.key)) out.push(a); };
    // 1. grammatical words
    for (const g of GRAMX.get(w) || []) push({ key: 'g:' + g.f + g.c + g.g, lemma: g.base || w, pos: g.c, gram: g, m: [{ f: w, t: 'root', lab: g.g }], s: 0 });
    // 2. dictionary headword, weighed against the verb forms the word could be (3.)
    const r = LEX.get(w);
    const isForm = FORMOF.get(w);
    const VF = verbForms(w);
    for (const lem in IRR) if ((IRR[lem].perf || []).includes(w)) VF.push({ key: 'v:' + lem + ':pf:' + w, lemma: lem, pos: 'V', slot: 'part', lab: 'PFV', m: [{ f: w, t: 'root', lab: 'PFV', d: 'irregular perfect participle', ref: 'IV.5.6.1, pp. 254–7' }], s: 0.3 });
    for (const lem in IRR) if ((IRR[lem].imp || []).includes(w)) VF.push({ key: 'v:' + lem + ':imp:' + w, lemma: lem, pos: 'V', slot: 'fin', lab: 'IMP', m: [{ f: w, t: 'root', lab: 'IMP', d: 'irregular imperative', ref: 'IV.5.8.2.2, pp. 296–300' }], s: 0.3 });
    const strongForm = isForm && isForm.some(x => !/^(IMP|CAUS|PASS|PASS\/CAUS|FEM|VAR)$/.test(x[1]));
    // a headword that is only a form of a verb (araha 造作, genembio 가느냐?, → tuwambi) yields to the analysed form;
    // one with a meaning of its own (šolo, sure, dasame) stays a word
    let verbal = false;
    if (r && !/mbi$/.test(w)) {
      const best = VF.filter(a => a.s <= 1.35).sort((a, b) => a.s - b.s)[0];
      const none = !koItems(r[1]).length && !/^=/.test(r[1] || '');
      if (/^→/.test(r[1] || '')) verbal = true;
      else if (best) verbal = best.slot === 'nom' || formish(r[1], best);
      else if (/ngge$/.test(w)) verbal = none;
      else verbal = none || /(다|라|자|오|요)[?!.]?$/.test(koItems(r[1])[0] || '') && /[?？~\s]/.test(r[1]);
      // gene 가라, obu: the bare stem as an imperative is the reading of such a headword
      const imps = VF.filter(a => a.m.length === 1 && a.m[0].lab === 'IMP');
      if (imps.length && (none || formish(r[1], imps[0]))) { verbal = true; for (const a of imps) a.s = Math.min(a.s, 1.3); }
    }
    if (r) push({ key: 'l:' + w, lemma: w, pos: /mbi$/.test(w) ? 'V' : 'N', m: [{ f: w, t: 'root' }], s: strongForm ? 1.5 : verbal ? 1.45 : 0.2, hwform: verbal });
    // a headword the dictionary itself divides (babe = ba+be, bio = bi+o): the first part and its particles
    const sg = r && r[3] && r[3].seg ? r[3].seg.split('+') : null;
    if (sg && sg.length > 1 && sg.join('') === w && sg.slice(1).every(x => SEGCL[x])) {
      const B = analyseWord(sg[0]);
      const b = (/^(kai|dere|o)$/.test(sg[1]) && B.find(a => a.pos !== 'CASE' && a.pos !== 'PRON' && a.s < 1)) || B[0];
      if (b.pos !== 'UNK') push({ key: 's:' + sg.join('-'), lemma: b.lemma, pos: b.pos, gram: b.gram, lab: b.lab, slot: b.slot,
        m: b.m.concat(sg.slice(1).map(x => ({ f: x, t: 'clit', lab: SEGCL[x][0], d: SEGCL[x][1], ref: SEGCL[x][2] }))), s: 0.15, via: 'dict' });
    }
    // waka-o, inu-o: the interrogative o joined to a predicative word
    if (w.length > 3 && w.endsWith('o')) for (const g of GRAMX.get(w.slice(0, -1)) || []) if (/^(NEG|PTL)$/.test(g.c))
      push({ key: 'g:' + g.f + g.c + '-o', lemma: g.f, pos: g.c, gram: g, m: [{ f: g.f, t: 'root', lab: g.g }, { f: 'o', t: 'clit', lab: 'Q', d: CLIT[0][3], ref: CLIT[0][4] }], s: 0.1 });
    // 3. verb forms
    // 4. headwords the dictionary calls forms of another word (oho, baha, agese): confirm the analysis or add it
    for (let [lem, lab] of isForm || []) {
      if (/CAUS|PASS|FEM|VAR/.test(lab)) continue;           // derived words are words of their own
      const up = FORMOF.get(lem); if (up && up[0] && !/CAUS|PASS/.test(up[0][1])) lem = up[0][0];   // biheni -> bihe -> bimbi
      const same = VF.filter(a => a.lemma === lem).sort((a, b) => a.m.length - b.m.length || a.s - b.s);
      // the dictionary's label, or failing that the simplest regular analysis of the same verb (okini: o-kini, not o-ki-ni)
      const b = same.find(a => a.lab === lab && !a.m.some(m => m.t === 'clit')) || same.find(a => a.lab === lab && lab !== 'OPT') || same.sort((a, b) => a.s - b.s)[0];
      if (b) { b.s = Math.min(b.s, lab === 'IMP' ? 1.0 : 0.4); b.via = 'dict'; continue; }
      const pos = /mbi$/.test(lem) ? 'V' : 'N';
      const rt = pos === 'V' ? lem.slice(0, -3) : lem;
      const tail = w.startsWith(rt) ? w.slice(rt.length) : '';
      push({ key: 'f:' + lem + lab, lemma: lem, pos, lab, m: tail ? [{ f: rt, t: 'root' }, { f: tail, t: 'inf', lab: lab }] : [{ f: w, t: 'root', lab }], s: lab === 'IMP' ? 1.6 : 0.4, via: 'dict' });
    }
    for (const a of VF) push(a);
    // 5. noun + plural / case. A headword glossed as just that (julgei 옛날의, sunjacingge 다섯째인 것) is shown divided
    const KOCASE = { GEN: /의$/, DAT: /(에|에서|에게)$/, ACC: /[을를]$/, ABL: /(부터|에서|보다)$/, NR: /것$/, 'GEN.NR': /것$/ };
    for (const a of nounForms(w)) {
      const re = a.m.length === 2 && KOCASE[a.m[1].lab];
      if (r && re && !(a.m[1].lab === 'NR' && VF.some(v => v.slot === 'nom' && v.s <= 1.35)) && (r[1] || '').replace(/\([^)]*\)/g, '').split(/[,;.]\s*/).some(x => re.test(x.trim()) || /속격|여격|대격|탈격/.test(x))) { a.s = 0.15; a.via = 'dict'; }
      push(a);
    }
    // a proper name: an alternative beside a weak analysis, the reading when there is nothing better
    if (NAMES.has(w)) push({ key: 'name:' + w, lemma: w, pos: 'NAME', m: [{ f: w, t: 'root', lab: 'NAME',
      d: 'proper name; found in ' + [...NAMES.get(w)].map(c => NAMESRC[c] || c).join(', ') }], s: 2.5 });
    out.sort(byScore);
    // a spelling variant (u/ū, o/ū): fusihun ~ fusihūn
    if (!out.length) for (const hw of LOOSE.get(loose(w)) || []) push({ key: 'x:' + hw, lemma: hw, pos: /mbi$/.test(hw) ? 'V' : 'N', m: [{ f: w, t: 'root' }], s: 3, variant: hw });
    out.sort(byScore);
    // a word of Chinese written by its syllables (ciyanši 僉事 qian shi, tsanjiyang 參將 can jiang): a reading of last resort
    if (!out.length) {
      const sy = hanSyl(w);
      if (sy) out.push({ key: 'zh:' + w, lemma: w, pos: 'ZH', py: sy.map(x => HAN.get(x)[0]).join(' '), s: 5,
        m: sy.map(x => ({ f: x, t: 'root', lab: HAN.get(x).join(' / '), d: 'Chinese syllable in Manchu letters (pinyin)', ref: 'Roth Li pp. 377–81' })) });
    }
    if (!out.length) out.push({ key: 'u', lemma: w, pos: 'UNK', m: [{ f: w, t: 'root' }], s: 9 });
    return out;
  }

  const CLIT = [    // outer clitics, tried before the verb ending: [form, label, may follow slot]
    ['o', 'Q', /fin|part|imp/, 'interrogative particle written together with the verb (ombio)', 'IV.9, pp. 376–7'],
    ['nio', 'Q', /fin|part/, 'interrogative particle nio written together (jimbinio)', 'IV.5.10, p. 324; Roth Li p. 367'],
    ['ni', 'Q', /fin|part/, 'interrogative / exclamatory particle written together (biheni)', 'IV.9, pp. 377–8'],
    ['na', 'Q', /fin|part/, 'interrogative particle written together (jihena)', 'IV.9, pp. 375–6'],
    ['n', 'Q', /neg/, 'ni reduced to -n after a negative (generakūn)', 'IV.9, p. 378'],
    ['dere', 'PROB', /fin|part/, 'particle of supposition written together with the verb (ombidere)', 'IV.9, pp. 370–1'],
    ['kai', 'EMPH', /fin|part/, 'particle of certainty written together with the verb (ombikai, henduhebihekai)', 'IV.9, p. 369; Roth Li p. 266'],
    ['de', 'DAT', /part|ng/, 'participle + dative: when, as, if (bisirede, ohode)', 'IV.5.6.2, pp. 257–8'],
    ['be', 'ACC', /part|ng/, 'participle + accusative: the clause as object', 'IV.5.6.2, pp. 257–8'],
    ['i', 'GEN', /part|ng/, 'participle + genitive / instrumental', 'IV.5.6.2, pp. 257–8'],
    ['ci', 'ABL', /part|ng/, 'participle + ablative: than doing, from', 'IV.5.6.2, pp. 257–8'],
  ];
  function verbForms(w) {
    const res = [];
    // peel up to two clitics: case (after -ngge or a participle), then Q
    const layers = [[w, []]];
    for (let k = 0; k < 2; k++) {
      for (const [x, cl] of layers.slice()) for (const c of CLIT) {
        if (x.length > c[0].length + 1 && x.endsWith(c[0]) && !cl.some(z => z[0] === c[0] || (z[1] === 'Q' && c[1] === 'Q')) && !(cl.length && c[1] === 'Q')) layers.push([x.slice(0, -c[0].length), [c, ...cl]]);
      }
    }
    for (const [x0, cl] of layers) {
      // nominaliser -ngge after a participle
      const ng = [[x0, null]];
      if (x0.endsWith('ngge') && x0.length > 5) ng.push([x0.slice(0, -4), ['ngge', 'NR', 'nominaliser: the one who / that which; also marks a topic', 'IV.5.6.5, pp. 263–7']]);
      for (const [x, nr] of ng) for (const e of END) for (let vi = 0; vi < e[0].length; vi++) {
        const suf = e[0][vi], X = e[3];
        if (!x.endsWith(suf)) continue;
        const st = x.slice(0, x.length - suf.length);
        if (!st || (suf === '' && st.length < 2)) continue;
        // clitic constraints
        const slot = e[2], neg = /^NEG/.test(e[1]);
        if (nr && slot !== 'part') continue;
        let bad = false;
        for (const c of cl) {
          const ok = c[2].test(slot) || (c[2].source === 'neg' && neg) || (nr && c[2].test('ng'));
          if (!ok || (c[0] === 'n' && !/kū$/.test(suf))) bad = true;
        }
        if (bad) continue;
        if (suf === '' && (cl.length || nr)) continue;
        for (const [lem, how, pen, ders] of stemLemmas(st, X, suf)) {
          const info = LEX.get(lem);
          const notes = (info && info[3]) || {};
          let s = 1 + pen - (how === 'ip' ? 0.05 : 0);
          // harmony and the perfect class
          if (e[0].length === 3) {
            const hst = how === 'ip' ? st : st;
            // -ra/-re/-ro: a stem ending in i or u takes -re (gūni-re, donji-re, sabu-re) though its perfect is -ha
            const lastV = (hst.match(/[aeiouū](?=[^aeiouū]*$)/) || [''])[0];
            const want = X.r && /[iu]/.test(lastV) ? HV.e : HV[harmony(hst)];
            // a stem with only i and u takes -ha or -he, verb by verb (isinjiha, iliha; jihe, buhe): III.2, pp. 94–9
            const neutral = !X.r && !/[aeoū]/.test(hst) && vi < 2;
            const known = (notes.perf || []).filter(c => /^(ngk|k|h)[aeo]$/.test(c) && suf.startsWith(c));
            if (how === 'hap') s += vi === 0 ? 0 : 3;
            else if (neutral) s += known.length || !(notes.perf || []).some(c => suf[0] === c[0] && c.length === 2 && !suf.startsWith('ngk')) ? 0 : 0.6;
            else if (vi !== want) s += 1.2;
          }
          if (X.p) {
            const cls = notes.perf || [];
            if (cls.length) { if (!cls.some(c => c.startsWith(X.p === 'ngk' ? 'ngk' : X.p) && (X.p !== 'k' || !c.startsWith('ngk')))) s += 1.5; else s -= 0.3; }
            else if (X.p !== 'h') s += 1.4;
            const pf = st + suf.slice(0, X.p.length + 1);
            if (how !== 'hap' && IRR[lem] && IRR[lem].perf && !IRR[lem].perf.includes(pf)) s += 1;
          }
          if (X.r) { if (how !== 'ip' && IPSTEM.has(lem.slice(0, -3) + 'X')) s += 0; if (how !== 'ip' && hasIP(lem)) s += 0.7; }
          if (X.irr && !(IRR[lem] && IRR[lem].imp && IRR[lem].imp.includes(x))) continue;
          if (suf === 'rkū' && !(IRR[lem] && IRR[lem].neg && IRR[lem].neg.includes(x))) s += 2;
          if (suf === '') { s += 0.8; if (IRR[lem] && IRR[lem].imp) s += 1; }
          if (/^(mpi|pi)$/.test(suf) && !(notes.pconv || []).includes(suf)) s += 1.5;
          const m = [{ f: how === 'ip' ? st : st.slice(0, st.length - (ders || []).reduce((n, d) => n + d.f.length, 0)), t: 'root' }];
          for (const d of ders || []) m.push(d);
          if (suf) m.push({ f: suf, t: 'inf', lab: e[1], d: X.d, ref: X.ref, slot });
          else m[m.length - 1].lab = 'IMP';
          if (nr) m.push({ f: 'ngge', t: 'inf', lab: 'NR', d: nr[2], ref: nr[3] });
          for (const c of cl.slice().reverse()) m.push({ f: c[0], t: 'clit', lab: c[1], d: c[3], ref: c[4] });
          s += 0.3 * cl.length + (nr ? 0.1 : 0);
          res.push({ key: 'v:' + lem + ':' + m.map(z => z.f + (z.lab || '')).join('-'), lemma: lem, pos: 'V', slot: nr ? 'nom' : slot, lab: e[1], neg, m, s });
        }
      }
    }
    return res;
  }
  function hasIP(lem) { const n = (LEX.get(lem) || [])[3] || {}; return !!(IRR[lem] && IRR[lem].ip) || (n.impf || []).some(x => /^nd|tere|dere/.test(x)); }
  // verb stem -> [lemma, 'st'|'ip', penalty, derivational morphs]
  function stemLemmas(st, X, suf) {
    const out = [];
    if (X.r && IPSTEM.has(st)) for (const lem of IPSTEM.get(st)) out.push([lem, 'ip', 0, null]);
    // baha- + -ha is baha: bahakū, bahabi, bahangge belong to bahambi, not to bambi
    if (suf && /^ha/.test(suf)) for (const lem of VSTEM.get(st + 'ha') || []) {
      const n = (LEX.get(lem) || [])[3] || {};
      if ((n.pform || []).concat((IRR[lem] || {}).perf || []).includes(st + 'ha')) out.push([lem, 'hap', -0.4, null]);
    }
    for (const lem of VSTEM.get(st) || []) out.push([lem, 'st', 0, null]);
    if (!out.length) {     // a derived verb not in the dictionary: arabu- -> ara-mbi + bu
      for (const d of DERIV) for (const f of d[0]) {
        if (st.length > f.length + 1 && st.endsWith(f)) {
          const b = st.slice(0, -f.length);
          for (const lem of VSTEM.get(b) || []) out.push([lem, 'st', 0.9, [{ f, t: 'der', lab: d[1], d: d[2], ref: d[3] }]]);
        }
      }
    }
    return out;
  }
  const NSUF = [
    ['sa', 'PL', 'plural (persons)', 'IV.2.1.1, pp. 134–7'], ['se', 'PL', 'plural (persons)', 'IV.2.1.1, pp. 134–7'], ['so', 'PL', 'plural (persons)', 'IV.2.1.1, pp. 134–7'],
    ['ta', 'PL', 'plural (kin terms)', 'IV.2.1.1, p. 134'], ['te', 'PL', 'plural (kin terms)', 'IV.2.1.1, p. 134'],
    ['si', 'PL', 'plural', 'IV.2.1.1, p. 134'], ['ri', 'PL', 'plural', 'IV.2.1.1, pp. 134, 136'],
  ];
  const NCASE = [
    ['i', 'GEN', 'genitive / instrumental, written together after a vowel', 'IV.2.8, pp. 175–82'],
    ['ni', 'GEN', 'genitive after -ng', 'IV.2.8, pp. 175–82'],
    ['ngge', 'NR', 'the one of / that which is (substantive suffix)', 'IV.2.4.1, pp. 153–4'],
    ['ingge', 'GEN.NR', 'that of (genitive + -ngge)', 'IV.2.4.1, pp. 153–4'],
    ['de', 'DAT', 'dative-locative, written together', 'IV.2.8, pp. 182–9'],
    ['be', 'ACC', 'accusative, written together', 'IV.2.8, pp. 166–75'],
    ['ci', 'ABL', 'ablative, written together', 'IV.2.8, pp. 190–3'],
    ['dari', 'every', 'every (with words of time)', 'IV.9, pp. 379–80'],
    ['kan', 'DIM', 'diminutive: rather, a little', 'IV.2.5, p. 155; p. 150'], ['ken', 'DIM', 'diminutive', 'IV.2.5'], ['kon', 'DIM', 'diminutive', 'IV.2.5'],
  ];
  function nounForms(w) {
    const res = [];
    const tryN = (base, ms, pen) => {
      const r = LEX.get(base);
      if (r && (FORMOF.has(base) && FORMOF.get(base).some(x => /PFV|IPFV|NEG/.test(x[1])) || /^→/.test(r[1] || '') || !r[1] && verbForms(base).some(a => a.s <= 1.05))) pen += 0.6;
      if (r && !/mbi$/.test(base)) res.push({ key: 'n:' + base + ':' + ms.map(m => m.f).join('-'), lemma: base, pos: 'N', m: [{ f: base, t: 'root' }, ...ms], s: pen });
      const gw = GRAMX.get(base);
      if (gw && !r) for (const g of gw) if (g.c === 'PRON') res.push({ key: 'n:' + base + ':' + ms.map(m => m.f).join('-'), lemma: base, pos: 'PRON', gram: g, m: [{ f: base, t: 'root', lab: g.g }, ...ms], s: pen + 0.3 });
    };
    for (const c of NCASE) {
      if (!(w.length > c[0].length + 1 && w.endsWith(c[0]))) continue;
      const b = w.slice(0, -c[0].length);
      if (c[0] === 'i' && /n$/.test(b) && !/ng$/.test(b) && LEX.get(b)) tryN(b, [{ f: 'i', t: 'clit', lab: 'GEN', d: 'genitive written together after -n, where it is usually written apart (gurun i)', ref: c[3] }], 2.4);
      if (c[0] === 'i' && !VOW.test(b[b.length - 1])) continue;          // i joins only after a vowel
      if (c[0] === 'ngge' && VOW.test(b[b.length - 1]) && !LEX.get(b)) tryN(b + 'n', [{ f: 'ngge', t: 'clit', lab: c[1], d: c[2] + '; a final -n drops before it (amuran → amurangge)', ref: c[3] }], 1.3);
      if (c[0] === 'ni' && !b.endsWith('ng')) continue;
      if (/^k[aeo]n$/.test(c[0]) && !LEX.get(b)) tryN(b + 'n', [{ f: c[0], t: 'der', lab: c[1], d: c[2] + '; a final -n drops before it (narhūn → narhūkan)', ref: c[3] }], 1.8);
      const mc = { f: c[0], t: c[0] === 'kan' || c[0] === 'ken' || c[0] === 'kon' ? 'der' : 'clit', lab: c[1], d: c[2], ref: c[3] };
      tryN(b, [mc], c[0] === 'i' || c[0] === 'ngge' ? 1.1 : 1.6);
      for (const p of NSUF) if (b.length > p[0].length + 1 && b.endsWith(p[0])) tryN(b.slice(0, -p[0].length), [{ f: p[0], t: 'inf', lab: p[1], d: p[2], ref: p[3] }, mc], 2.2);
    }
    for (const p of NSUF) if (w.length > p[0].length + 1 && w.endsWith(p[0])) {
      const b = w.slice(0, -p[0].length);
      if (LEX.get(b) && /[aeou]$/.test(b) || /n$/.test(b)) tryN(b, [{ f: p[0], t: 'inf', lab: p[1], d: p[2], ref: p[3] }], 1.9);
      if (/n$/.test(b + 'n')) tryN(b + 'n', [{ f: p[0], t: 'inf', lab: p[1], d: 'plural; a final -n drops before it (amban → ambasa)', ref: p[3] }], 2.0);
    }
    return res;
  }

  // ------------------------------------------------------------- tokens --------------
  // text (script or romanization, or both) -> tokens {w (romanized, normalized), raw, sp (script), brk (clause break after), joined}
  function tokenize(text) {
    const toks = [];
    const t = text.replace(/ᡴ᠋/g, 'ᠺ').replace(/ᡤ'/g, 'ᡬ').replace(/ᡥ'/g, 'ᡭ').replace(IGNORE_U, '').replace(APOS, "'");
    const re = /([᠀-᢯ ]+)|([A-Za-zÀ-ž'ūšžŪŠŽ̄̌\-]+)|([,.;:!?᠈᠉᠂᠃，。、！？]+)|(\n)/g;
    let m;
    while ((m = re.exec(t))) {
      if (m[3] || m[4]) { if (toks.length) toks[toks.length - 1].brk = m[3] ? (/[.!?᠉᠃。！？]/.test(m[3]) ? 2 : 1) : 2; if (toks.length && m[3]) toks[toks.length - 1].p = m[3]; continue; }
      if (m[1]) {
        const parts = m[1].split(' ');
        parts.forEach((p, k) => { if (!p) return; const r = scriptToRoman(p); toks.push({ w: norm(r), raw: p, sp: p, joined: k > 0 }); });
      } else {
        const parts = m[2].split('-');
        parts.forEach((p, k) => { if (!p) return; const w = norm(p); toks.push({ w, raw: p, sp: wordToScript(w).s, joined: k > 0 }); });
      }
    }
    return toks;
  }

  // ------------------------------------------------------------- the sentence --------
  // options: { phrases, verbs, clitics }
  function parse(text, opt) {
    opt = Object.assign({ phrases: true, verbs: true, clitics: true }, opt || {});
    const T = tokenize(text);
    T.forEach(t => { t.an = analyseWord(t.w); t.pick = 0; });
    // clause positions
    let start = true;
    T.forEach((t, i) => { t.first = start; start = !!t.brk; t.last = !!t.brk || i === T.length - 1; });
    context(T);
    if (opt.picks) for (const i in opt.picks) { const t = T[i]; if (!t) continue; const k = t.an.findIndex(a => a.key === opt.picks[i]); if (k >= 0) { t.pick = k; t.manual = true; } }
    // units: [from, to) over tokens, with a kind
    const U = [];
    for (let i = 0; i < T.length;) {
      let u = null;
      if (opt.phrases) u = phraseAt(T, i);
      if (!u) u = { a: i, b: i + 1, kind: 'w' };
      U.push(u); i = u.b;
    }
    let G2 = U;
    if (opt.verbs) G2 = groupVerbs(T, G2);
    if (opt.clitics) G2 = attachClitics(T, G2);
    return { T, U: G2 };
  }
  // pick the reading of ambiguous grammatical words from their place in the clause
  function context(T) {
    const isNom = t => { const a = t && t.an[t.pick]; return !!a && (!['CASE', 'PTL', 'Q', 'EXCL', 'CNJ'].includes(a.pos) || a.gram && (a.gram.g === 'NR' || a.gram.nom)) && !(a.pos === 'V' && /CVB|COND|CONC/.test(a.lab || '')); };
    T.forEach((t, i) => {
      const prev = t.first ? null : T[i - 1], next = t.last ? null : T[i + 1];
      const choose = f => { const k = t.an.findIndex(f); if (k >= 0) t.pick = k; };
      const gpos = p => choose(a => a.gram && a.pos === p);
      const pa = prev && an(prev);
      const afterPart = !!pa && (pa.pos === 'V' && (pa.slot === 'part' || /^(PFV|IPFV|NEG\.PFV|NEG\.IPFV)$/.test(pa.lab || '')) || /^(akū|unde|waka|sere|sehe)$/.test(prev.w));
      const plain = () => { let k = t.an.findIndex(a => !a.gram && a.m.length > 1 && a.pos === 'N'); if (k < 0) k = t.an.findIndex(a => !a.gram && a.pos !== 'UNK'); if (k >= 0) t.pick = k; };
      switch (t.w) {
        // amban be, aha be at the head of a clause: "we, your servants" (Roth Li p. 351), not amban + accusative
        case 'be': if (prev && /^(amban|aha)$/.test(prev.w) && selfRef(T, i - 1)) gpos('PRON');
          else if (prev && isNom(prev)) gpos('CASE'); else gpos('PRON'); break;
        // conjunctions made of a noun + de are conjunctions after a participle; elsewhere the noun (harangga ba-de, tasha erin-de)
        case 'bade': case 'erinde': case 'fonde': case 'turgunde': if (afterPart) gpos('CNJ'); else plain(); break;
        case 'jakade': if (afterPart) gpos('CNJ'); else gpos('POST'); break;
        // anggala after a numeral counts persons (juwan ilan anggala); acame / aisilame are postpositions only after de
        case 'anggala': if (prev && NUMW.test(prev.w)) plain(); else gpos('CNJ'); break;
        case 'acame': case 'aisilame': if (prev && prev.w === 'de') gpos('POST'); else choose(a => a.pos === 'V'); break;
        case 'bi': if (prev && an(prev).pos === 'V' && /^(PFV\.CVB|DUR\.CVB)$/.test(an(prev).lab || '') && (t.last || /^(kai|dere|dabala|ni|o)$/.test(next ? next.w : ''))) gpos('PTL');
          else if (prev && !(an(prev).pos === 'V' && /CVB|COND|CONC/.test(an(prev).lab || '') && !/^IPFV\.CVB$/.test(an(prev).lab) ) && (t.last || /^(kai|dere|dabala|ni|o|inu|kai)$/.test(next ? next.w : ''))) gpos('PTL');
          else if (prev && an(prev).pos === 'V' && an(prev).lab === 'IPFV.CVB' && (t.last || /^(kai|dere|dabala|ni|o)$/.test(next ? next.w : ''))) gpos('PTL');
          else if (prev && isNom(prev) && t.last) gpos('PTL'); else gpos('PRON'); break;
        case 'i': if (prev && (t.joined || isNom(prev))) gpos('CASE'); else gpos('PRON'); break;
        case 'ni': if (prev && /ng$/.test(prev.w) && !t.last) gpos('CASE'); else gpos('Q'); break;
        case 'inu': if (t.last && prev) gpos('PTL'); else gpos('ADV'); break;
        case 'dere': if (t.last && prev) gpos('PTL'); else choose(a => a.pos === 'N'); break;
        case 'ya': if (prev && t.last) gpos('EXCL'); else gpos('PRON'); break;
        case 'na': case 'o': case 'nu': if (prev && t.last) gpos('Q'); else choose(a => !a.gram); break;
        case 'udu': if (next && /^(cibe|seme|bicibe|ocibe|secibe)$/.test(T.slice(i + 1).find(x => /cibe$|^seme$/.test(x.w))?.w || '')) gpos('CNJ'); else gpos('PRON'); break;
      }
      // a word before a case marker is not a finite verb (turi-i: bean, not 'stay!')
      if (next && next.an[0] && next.an.some(a => a.pos === 'CASE') && /^(be|de|i|ci|deri)$/.test(next.w) && an(t).pos === 'V' && /fin/.test(an(t).slot || '')) {
        const k = t.an.findIndex(a => a.pos === 'N' || a.pos === 'PRON'); if (k >= 0) t.pick = k;
      }
      // after a genitive (X i / X-i) a noun reading beats a participle of the same weight (yasai faha)
      if (prev && (prev.w === 'i' || an(prev).m.some(m => m.lab === 'GEN')) && an(t).pos === 'V') {
        const k = t.an.findIndex(a => a.pos === 'N' && a.m.length === 1 && a.s <= an(t).s + 1.3);
        if (k >= 0) t.pick = k;
      }
      // an unknown word before seme / sembi / sere…: an ideophone (ler seme)
      const seNext = x => x && /^se(me|mbi|re|he|fi|ci)$/.test(x.w);
      if (/^(UNK|ZH)$/.test(an(t).pos) && next && (seNext(next) || next.w === t.w && seNext(T[i + 2]) || prev && prev.w === t.w && seNext(next))) {
        t.an.unshift({ key: 'i:' + t.w, lemma: LEX.has(t.w + ' seme') ? t.w + ' seme' : t.w, pos: 'IDEO', m: [{ f: t.w, t: 'root', lab: 'IDEO' }], s: 2,
          gram: { c: 'IDEO', g: 'IDEO', d: 'ideophone (sound or manner word), used with seme / sembi', ref: 'IV.7, pp. 334–44' } });
        t.pick = 0;
      }
      // a bare stem is an imperative at the end of its clause or before se- (šolo šangna sehe); elsewhere the noun it also is
      {
        const a = an(t), imp = k => { const x = t.an[k]; return x.pos === 'V' && x.m.length === 1 && x.m[0].lab === 'IMP'; };
        const slotImp = t.last || (next && /^se(me|mbi|re|he|fi|ci|hebi|hengge|rengge)$/.test(next.w)) || (next && /^(bai|nakū)$/.test(next.w));
        if (imp(t.pick) && !slotImp) { const k = t.an.findIndex(x => x.pos !== 'V' && x.pos !== 'UNK' && !x.hwform); if (k >= 0) t.pick = k; }
        else if (a.hwform && slotImp) { const k = t.an.findIndex((x, k) => imp(k)); if (k >= 0) t.pick = k; }
      }
      // after ume (in the same clause) the first word that can be an imperfect participle is the verb
      if (prev && !t.first) {
        let j = i - 1; while (j >= 0 && !T[j].brk && T[j].w !== 'ume') j--;
        if (j >= 0 && T[j].w === 'ume' && !T.slice(j + 1, i).some(x => x.proh)) { let k = t.an.findIndex(a => a.pos === 'V' && a.lab === 'IPFV'); if (k < 0 && t.last) k = t.an.findIndex(a => a.pos === 'V' && a.m[0].lab === 'IMP'); if (k >= 0) { t.pick = k; t.proh = j; } }
      }
      // before unde: imperfect participle; before akū: a participle
      if (next && next.w === 'unde') { const k = t.an.findIndex(a => a.pos === 'V' && a.lab === 'IPFV'); if (k >= 0) t.pick = k; }
    });
  }
  const NUMW = /^(emu|juwe|ilan|duin|sunja|ninggun|nadan|jakūn|uyun|juwan|tofohon|orin|gūsin|dehi|susai|ninju|nadanju|jakūnju|uyunju|tanggū|minggan|tumen|udu|ududu|geren)$/;
  // is amban / aha at i the writer's word for himself? at the head of the clause, or after a connective, an adverb or a converb
  function selfRef(T, i) {
    if (T[i].first) return true;
    const p = T[i - 1], a = p.an[p.pick];
    if (/^(ofi|oci|jalin|dahame|manggi|jakade|turgunde|bade|uttu|tuttu|te|ne|damu|jai|geli)$/.test(p.w)) return true;
    return ['CNJ', 'ADV'].includes(a.pos) || (a.pos === 'V' && /CVB|COND|CONC|CONV/.test(a.lab || ''));
  }
  function phraseAt(T, i) {
    const cands = PHR.get(T[i].w); if (!cands) return null;
    for (const [ws, hw] of cands) {
      if (i + ws.length > T.length) continue;
      if (ws.some((x, k) => (GRAMX.get(x) || []).some(g => /CASE|PTL|Q|EXCL|NEG/.test(g.c)) && !(k === 0 && ws.length > 2))) continue;
      if (/^(bi|bihe|bimbi|bihebi|ombi|oho)$/.test(ws[ws.length - 1])) continue;
      if (ws.every(x => /^(bihe|bici|bicibe|bime|bifi|bisire|oci|ocibe|ofi|ohode|seme|sere|sehe|seci)$/.test(x))) continue;      // bihe bici: left to the verb complex
      let ok = true;
      for (let k = 0; k < ws.length; k++) {
        const t = T[i + k];
        if (k < ws.length - 1 && (t.brk)) { ok = false; break; }
        if (t.w === ws[k]) continue;
        // the last word may be inflected: ... arambi ~ araha
        if (k === ws.length - 1 && /mbi$/.test(ws[k]) && t.an.some(a => a.pos === 'V' && a.lemma === ws[k])) continue;
        ok = false; break;
      }
      if (ok) {
        const last = T[i + ws.length - 1];
        if (last.w !== ws[ws.length - 1]) last.pick = last.an.findIndex(a => a.pos === 'V' && a.lemma === ws[ws.length - 1]);
        return { a: i, b: i + ws.length, kind: 'phr', hw };
      }
    }
    return null;
  }
  const an = t => t.an[t.pick];
  function auxOf(t) {
    const a = an(t);
    if (a.pos === 'V' && AUXV[a.lemma]) return a.lemma;
    if (a.pos === 'PTL' && t.w === 'bi') return 'bimbi';
    if (a.gram && /^(bici|bicibe|bime|bifi|bihede|bisirede|oci|ocibe|ofi|ohode|ojorode|seme|seci|sehede)$/.test(t.w)) return null;
    return null;
  }
  // verb complexes: V-me/V-fi + bi-, V-ha + bi/akū, V-ci + o-/aca-, V-me + mute-/jabdu-/waji-, V-ki + se-, ume + V-re, V-re + unde
  function groupVerbs(T, U) {
    const out = [];
    for (let k = 0; k < U.length; k++) {
      let u = U[k];
      const t = T[u.b - 1], a = an(t);
      // ume + V
      if (u.kind === 'w' && t.w === 'ume' && U[k + 1] && !t.brk) {
        const n = U[k + 1], na = an(T[n.b - 1]);
        if (na.pos === 'V') { u = { a: u.a, b: n.b, kind: 'v', head: n.b - 1, why: 'PROH' }; k++; }
      }
      if (an(T[u.b - 1]).pos === 'V' || u.kind === 'v') {
        // extend with auxiliaries / negation
        for (;;) {
          const nx = U[k + 1]; if (!nx || T[u.b - 1].brk || nx.kind !== 'w') break;
          const prevA = an(T[u.b - 1]), nt = T[nx.a], na = an(nt);
          let join = false, why = '';
          const lab = prevA.lab || '';
          const auxBi = (nt.w === 'bi' && na.pos === 'PTL') || (nt.w !== 'bi' && na.lemma === 'bimbi');
          const biPast = /^bihe(bi|ni|o|kai)?$/.test(nt.w) || (na.lemma === 'bimbi' && /^(PFV|PST)$/.test(na.lab || ''));
          if (lab === 'IPFV.CVB' && auxBi) { join = true; why = biPast ? 'PSTPROG' : 'PROG'; }
          else if (/^(PFV|PST)$/.test(lab) && biPast && prevA.lemma !== 'bimbi') { join = true; why = 'PLUP'; }
          else if (/^NEG\.(PFV|IPFV)$/.test(lab) && auxBi) { join = true; why = 'NEGPST'; }
          else if (u.kind === 'v' && /^(akū|unde)$/.test(T[u.b - 1].w) && biPast) { join = true; why = 'NEGPST'; }
          else if (lab === 'PFV.CVB' && ((nt.w === 'bi' && na.pos === 'PTL') || nt.w === 'bihe')) { join = true; why = 'RES'; }
          else if (lab === 'DUR.CVB' && ((nt.w === 'bi' && na.pos === 'PTL') || nt.w === 'bihe')) { join = true; why = 'CONT'; }
          else if (lab === 'COND' && nt.w === 'acame') { join = true; why = 'MOD'; }
          else if (/^PFV$/.test(lab) && auxBi) { join = true; why = 'PERF'; }
          else if (/PFV|IPFV/.test(lab) && /^(akū|unde)$/.test(nt.w) && prevA.pos === 'V') { join = true; why = 'NEG'; }
          else if (lab === 'COND' && (na.lemma === 'ombi' || na.lemma === 'acambi' || /^(ojorakū|ombi|acambi|acara|acarakū|ojoro|oci)$/.test(nt.w))) { join = true; why = 'MOD'; }
          else if (lab === 'IPFV.CVB' && (/^(mutembi|jabdumbi|wajimbi|bahanambi|mutebumbi)$/.test(na.lemma) || /^(mute|jabdu|waji|bahana)/.test(nt.w))) {
            const k = nt.an.findIndex(x => x.pos === 'V' && /^(mutembi|jabdumbi|wajimbi|bahanambi|mutebumbi)$/.test(x.lemma));
            if (k >= 0) { nt.pick = k; join = true; why = 'AUX'; }
          }
          else if (T[u.b - 1].w === 'oci' && (na.lemma === 'ombi' || /^(ombi|ojorakū|ojoro|oho)$/.test(nt.w))) { join = true; why = 'MOD'; }
          else if (lab === 'OPT' && na.lemma === 'sembi' || lab === 'OPT' && /^se(mbi|me|ci|cibe|re|he|hede|rede|fi)$/.test(nt.w)) { join = true; why = 'DES'; }
          else if ((/^(PFV|IPFV|NEG\.IPFV|NEG\.PFV)$/.test(lab) || lab === 'IPFV.CVB') && /^(bime|bici|bicibe|bihei|oci|ocibe|ofi|ohode|ojorode|bihede|bisirede|seci|secibe|sehede|serede)$/.test(nt.w)) { join = true; why = 'SUB'; }
          else if (/^(PFV|IPFV|NEG\.IPFV|NEG\.PFV)$/.test(lab) && nt.w === 'seme') { join = true; why = 'SUB'; }
          else if (lab === 'IPFV' && nt.w === 'onggolo') { join = true; why = 'SUB'; }
          else if (lab === 'NEG.IPFV' && na.lemma === 'ombi') { join = true; why = 'MOD'; }
          if (!join) break;
          u = { a: u.a, b: nx.b, kind: 'v', head: u.head != null ? u.head : u.a, why: (u.why ? u.why + '+' : '') + why };
          k++;
        }
        if (u.kind === 'w' && an(T[u.a]).pos === 'V') u = Object.assign({}, u, { kind: 'v1', head: u.a });
      }
      out.push(u);
    }
    return out;
  }
  // case markers and sentence particles lean on the unit before them
  const LEAN = new Set(['CASE', 'PTL', 'Q', 'EXCL']);   // ningge (PTL NR) leans too
  function attachClitics(T, U) {
    const out = [];
    for (const u of U) {
      const t = T[u.a], a = an(t);
      const prev = out[out.length - 1];
      if (u.kind === 'w' && prev && !T[prev.b - 1].brk && (LEAN.has(a.pos) || (a.pos === 'NEG' && /^(waka|akū)$/.test(t.w) && t.last))) {
        if (a.pos === 'PTL' && t.w === 'bi' && !t.last) { out.push(u); continue; }
        prev.cl = (prev.cl || []).concat([u.a]);
        prev.b = u.b;
        continue;
      }
      out.push(Object.assign({}, u));
    }
    return out;
  }

  const API = { CONS, L2U, LOAN, segs, U2L, norm, wordToScript, toScript, scriptToRoman, letters, harmony, END, DERIV, IRR, GRAM, GRAMX, init, initNames, initFreq, freq: w => FREQ.get(w) || 0, hanSyl, HAN, lex, gloss,
    analyseWord, tokenize, parse, MANCHU_RE, FORMOF: () => FORMOF, PHR: () => PHR };
  root.MNC = API;
  if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);

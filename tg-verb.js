// Verb complexes of the parser: a verb root with the prefixes and suffixes of the Tangut verbal template,
// after Mathieu Beaudouin, Grammar of Tangut (Grammaire du tangoute, 2023), ch. 21 (tab. 21.1 “Maximal template
// of the Tangut verb”) and ch. 23–27:
//   1 orientation / TAM preverb · 2 negation · 3 modal · (4 incorporated noun) · 5 ROOT · 6 person · 7 FUT · 8 IFR · 9 TESTIM
// Works on the parser's units ({ s, e, k: 'c' | 'w' | 'x' | 'n' }); a verb complex becomes one unit
// { s, e, k: 'v', m: [{ s, e, k, ri, role: 'p' | 'r' | 'l' | 's' }] }.
(function (root) {
  // ---- prefixes ----------------------------------------------------------------------------------------
  // slot: 1 series-1 preverb, 1.5 series-2 (irrealis) preverb, 2 negation, 3 modal, 0 superlative (alone).
  // after: only when another prefix comes before it (the character is mostly something else on its own).
  const PRE = {
    '𗈪': { slot: 1, g: 'PFV:UP', d: 'series-1 preverb ·a- “upwards”: perfective (or imperative); also the imperfective interrogative ·a- (§23.4, §26.3.1)' },
    '𗱢': { slot: 1, g: 'PFV:DOWN', d: 'series-1 preverb nja¹- “downwards”: perfective (or imperative) (§23.5)' },
    '𗋚': { slot: 1, g: 'PFV:OUT', d: 'series-1 preverb ·wjɨ²- centrifugal: perfective (or imperative) (§23.6)' },
    '𘙌': { slot: 1, g: 'PFV:IN', d: 'series-1 preverb kjɨ¹- centripetal: perfective (or imperative) (§23.7)' },
    '𘙇': { slot: 1, g: 'PFV:DIR', d: 'series-1 preverb rjɨr²- andative (unspecified orientation): perfective (or imperative) (§23.8)' },
    '𗞞': { slot: 1, g: 'PFV', d: 'series-1 generic preverb dja²-: perfective (or imperative) (§23.2)' },
    '𗌽': { slot: 1, g: 'PFV:AUTOB', d: 'series-1 preverb djɨ²-: perfective, autobenefactive (§23.3)' },
    '𗭊': { slot: 1.5, g: 'OPT:UP', d: 'series-2 (irrealis) preverb ·jij¹- “upwards”: optative; perfective interrogative; continuative (§23.4, §24.4.2, §26.3.2)' },
    '𘀆': { slot: 1.5, g: 'OPT:DOWN', d: 'series-2 (irrealis) preverb njij²- “downwards”: optative; perfective interrogative (§23.5, §26.3.2)' },
    '𗘯': { slot: 1.5, g: 'OPT:OUT', d: 'series-2 (irrealis) preverb ·wjij²- centrifugal: optative; perfective interrogative (§23.6, §26.3.2)' },
    '𘊐': { slot: 1.5, g: 'OPT:IN', d: 'series-2 (irrealis) preverb kjij¹- centripetal: optative; perfective interrogative (§23.7, §26.3.2)' },
    '𗏺': { slot: 1.5, g: 'OPT:DIR', d: 'series-2 (irrealis) preverb rjijr²- andative: optative; perfective interrogative (§23.8, §26.3.2)' },
    '𘗐': { slot: 1.5, alt: 3, g: 'OPT', d: 'series-2 generic preverb djij²-: optative / hortative; perfective interrogative (§23.2.6, §25.1.2)' },
    '𗅋': { slot: 2, g: 'NEG', d: 'mji¹-: standard (imperfective) negation (§26.2.1)' },
    '𗷝': { slot: 2, g: 'NEG.PFV', d: 'mjij²-: perfective negation (§26.2.2)' },
    '𘖑': { slot: 2, g: 'NEG.MOD', d: 'mjɨ¹-: modal negation, before modal verbs and modal preverbs (§26.2.3)' },
    '𘅇': { slot: 2, g: 'PROHIB', d: 'tji¹-: prohibitive (§26.2.4)' },
    '𗉘': { slot: 3, after: true, g: 'EXP', d: 'tśʰjɨ¹-: experiential modal (a “potential” for Jacques 2014), only after interrogation or negation (§25.1.1)' },
    '𘓁': { slot: 3, conc: true, g: 'CONC', d: 'ljɨ̣¹-: concessive “even, although”; a clitic “also, even” elsewhere (§25.1.3)' },
    '𘂆': { slot: 3, after: true, g: 'tsjɨ¹', d: 'tsjɨ¹-: a rare modal(?) preverb of unclear function (§25.1.5); also the 2DU suffix' },
    '𗋸': { slot: 3, g: 'PROB', d: 'mja¹-: probable / eventual, “may well”, often with apprehension (§25.1.4)' },
    '𗩾': { slot: 0, g: 'SUPL', d: 'zji²-: superlative, before stative verbs; takes all the prefix positions on its own (§21.2)' },
  };
  // ---- suffixes ----------------------------------------------------------------------------------------
  // weak: the character is just as often something else here (a pronoun, the next verb's preverb).
  const SUF = {
    '𗟻': { slot: 5.5, g: 'CAUS', d: '-pʰji¹: causative (a suffix or a clitic, §21.2)' },
    '𗧓': { slot: 6, weak: 1, g: '1SG', d: '-ŋa²: 1st person singular index; also the pronoun “I” (§27)' },
    '𘉞': { slot: 6, g: '2SG', d: '-nja²: 2nd person singular index (the pronoun is 𘀍 nja²) (§27)' },
    '𘙌': { slot: 6, weak: 2, g: '1DU', d: '-kjɨ¹: 1st person dual index; also the preverb kjɨ¹- (§27)' },
    '𘂆': { slot: 6, weak: 2, g: '2DU', d: '-tsjɨ¹: 2nd person dual index (§27)' },
    '𗐱': { slot: 6, g: '12PL', d: '-nji²: 1st / 2nd person plural index (§27)' },
    '𗗟': { slot: 7, g: 'FUT', d: '-·jij¹: future (§24.2.5)' },
    '𗭪': { slot: 8, g: 'IFR', d: '-sji²: inferential (formerly “perfective”); also a nominaliser (§25.2.1)' },
    '𗫶': { slot: 9, g: 'TESTIM', d: '-djij²: testimonial (formerly “durative”) (§25.2.2)' },
  };
  // light verbs: a noun or verb + “do” is one predicate (§19.5.6)
  const LV = { '𘃡': 'LV', '𗉵': 'LV', '𗣬': 'LV[ʙ]' };
  // never a verb root: case markers and other nominal or clause clitics
  const CLITIC = new Set([...'𗀔𗅁𗅉𗑠𗖌𗖵𗗂𗗙𗙼𗫂𗯴𗳒𗸒𘂤𘂧𘃞𘄢𘅍𘆄𘇂𘋩𘏚𘑶𘔼𘕿𘝨𗇋𗦇𗏣']);
  // copulas and existential verbs are predicates even with no affix (§19.2, §19.4)
  const COPEX = { '𘟂': 'COP', '𗅔': 'NEG.COP', '𗿷': 'EX.V', '𗁁': 'EX.V', '𘟣': 'EX.V', '𘂬': 'EX.V.on', '𗋐': 'EX.V.in', '𗤋': 'NEG.EX.V' };
  // auxiliaries after the (non-finite) root take the person suffixes: “go₁ … can-12PL” (§19.5.5)
  const AUX = { '𗩱': 'can', '𗧠': 'want' };
  // what may follow a verb complex and shows that a weak suffix belongs to it: the quotative “say”, the
  // verbal enclitics (§25.1.6–8) and the clause-linking “then”, “when” (§17)
  const AFTER = new Set([...'𘘣𘃞𘄢𗗂𘉒𗌭𘅍𘝨𘓁']);

  // units (with their text) → units with verb complexes
  function group(U, text) {
    const T = U.map(u => (u.k === 'c' || u.k === 'w') ? text(u) : null);
    const one = k => (U[k] && U[k].k === 'c') ? T[k] : null;
    const isRoot = k => T[k] != null && (U[k].k === 'w' || !(PRE[T[k]] || SUF[T[k]] || CLITIC.has(T[k])));
    const out = [];
    for (let i = 0; i < U.length;) {
      const v = at(i);
      if (v) { out.push(v.u); i = v.next; } else { out.push(U[i]); i++; }
    }
    return out;

    function at(i) {
      if (T[i] == null) return null;
      // prefixes, in template order (two orientation preverbs may follow each other, §23.1.5)
      const pre = []; let j = i, last = -1, n1 = 0;
      for (; one(j) && PRE[one(j)]; j++) {
        const p = PRE[one(j)];
        if (p.after && !pre.length) break;
        if (p.slot === 0) { if (pre.length) break; pre.push(j); j++; break; }
        let sl = p.slot;
        if (sl <= 1.5 && (n1 >= 2 || last > 1)) sl = p.alt || 0;      // 𘗐 djij² is also the hortative of slot 3
        if (!sl) break;
        if (sl <= 1.5) n1++;
        else if (sl <= last) break;
        pre.push(j); last = sl;
      }
      if (!isRoot(j)) return null;          // a chain of prefixes must end on a root
      // a light verb after the root: one predicate with a preverb before it (PFV-N=do); with no preverb the
      // light verb is the root itself (“what do-FUT”)
      const rt = [j]; let k = j + 1;
      if (one(k) && LV[one(k)]) { if (pre.length) rt.push(k++); else return null; }
      const aux = one(k) && AUX[one(k)] && !AUX[T[j]] ? k++ : -1;
      // suffixes, in template order
      const suf = []; let ls = 5, strong = false;
      for (; one(k) && SUF[one(k)]; k++) {
        const c = one(k), s = SUF[c];
        if (s.slot <= ls) break;
        if (s.weak && !weakOk(c, k)) break;
        suf.push(k); ls = s.slot; strong = true;
      }
      if (!pre.length && !strong && !(COPEX[T[j]] && U[j].k === 'c' && aux < 0)) return null;
      // the concessive ljɨ̣¹- standing first is mostly the clitic “also, even” of the word before; as a preverb it
      // comes after another preverb or goes with the testimonial (§25.1.3)
      if (pre.length && PRE[one(pre[0])].conc && !suf.some(x => one(x) === '𗫶')) return null;
      const ks = [...pre, ...rt, ...(aux >= 0 ? [aux] : []), ...suf];
      const m = ks.map(x => ({ s: U[x].s, e: U[x].e, k: U[x].k, ri: U[x].ri || 0,
        role: pre.includes(x) ? 'p' : suf.includes(x) ? 's' : x === j ? 'r' : x === aux ? 'a' : 'l' }));
      return { u: { s: U[i].s, e: U[k - 1].e, k: 'v', m }, next: k };
    }
    function later(k, slot) { const c = one(k); return !!(c && SUF[c] && SUF[c].slot > slot && !SUF[c].weak); }
    // a weak suffix is taken when the verb ends there: at the end of the text or before “say” or a verbal
    // enclitic (otherwise 𗧓 is mostly the pronoun “I” of the next clause, 𘙌 the next verb's preverb)
    function weakOk(c, k) {
      if (later(k + 1, SUF[c].slot)) return true;
      const nx = T[k + 1];
      return nx == null || AFTER.has(nx);
    }
  }

  // the user's call: U[i] is a verb root; take the prefixes right before it and the suffixes right after it in
  // template order, without the checks above. → { u, a, b } (the units a … b-1 become u), or null with no affix.
  function force(U, i, text) {
    const one = k => (U[k] && U[k].k === 'c') ? text(U[k]) : null;
    if (!U[i] || (U[i].k !== 'c' && U[i].k !== 'w')) return null;
    let a = i;
    while (a > 0 && PRE[one(a - 1)] && i - a < 4) a--;
    let b = i + 1, ls = 5;
    if (LV[one(b)]) b++;
    while (SUF[one(b)] && SUF[one(b)].slot > ls) { ls = SUF[one(b)].slot; b++; }
    if (a === i && b === i + 1) return null;
    const m = U.slice(a, b).map((x, n) => ({ s: x.s, e: x.e, k: x.k, ri: x.ri || 0,
      role: a + n < i ? 'p' : a + n === i ? 'r' : LV[one(a + n)] && a + n === i + 1 ? 'l' : 's' }));
    return { u: { s: U[a].s, e: U[b - 1].e, k: 'v', m }, a, b };
  }

  // ---- labels ------------------------------------------------------------------------------------------
  function morphs(v, text, after) {   // after: the unit that follows the block
    return v.m.map((x, n) => {
      const t = text(x), nx = v.m[n + 1] ? text(v.m[n + 1]) : '';
      if (x.role === 'p') {
        const p = PRE[t];
        return { ...x, t, g: t === '𗈪' && nx === '𗉘' ? 'INTRG' : p.g, d: p.d };
      }
      if (x.role === 's') return { ...x, t, g: SUF[t].g, d: SUF[t].d };
      if (x.role === 'l') return { ...x, t, g: LV[t], d: 'light verb “do” (§19.5.6)' };
      if (x.role === 'e') {
        const G = root.TGG, e = G && G.E[t], nx = v.m[n + 1] ? null : after;
        return { ...x, t, g: e ? G.label(t, nx) : t, d: e ? `${e.d} (§${e.s})` : '', sep: e ? e.a : '=' };
      }
      if (x.role === 'a') return { ...x, t, d: 'auxiliary, after a non-finite verb (§19.5.5)' };
      return { ...x, t };
    });
  }
  root.TGV = { group, force, morphs, PRE, SUF, LV, CLITIC, COPEX, AUX };
  if (typeof module !== 'undefined') module.exports = root.TGV;
})(typeof window !== 'undefined' ? window : globalThis);

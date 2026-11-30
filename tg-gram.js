// Grammatical words of the parser, after Mathieu Beaudouin, Grammar of Tangut (Grammaire du tangoute, 2023),
// ch. 10–19 and 24–27. Each entry: c category, g gloss label (Leipzig), d description, s section, r reading (GHC, for
// checking), and how it attaches: a '=' enclitic or '-' suffix on the word before it; host 'v' only after a verb,
// 'num' only after a numeral. lab: show the label instead of the dictionary gloss in the parse.
// Clitics in the grammar's own examples: 𗗙 =·jij¹ 54 of 56 attached, 𗫂 =tja¹ 31 of 34, 𘂤 =kʰa¹ 21 of 22; but the
// postpositions 𗅁 ·u² (1 of 21), 𗅉 (3 of 13), 𘇂 and the indefinite 𗖌 (1 of 26) stand apart, so they don't attach.
(function (root) {
  const E = {};
  const add = (c, list) => list.forEach(([t, r, g, d, s, o]) => { E[t] = { c, r, g, d, s, ...(o || {}) }; });
  const CL = { a: '=', lab: 1 }, SUF = { a: '-', lab: 1 };

  add('case', [
    ['𘝦𘃡', 'dźjɨ·wji¹', 'ERG', 'ergative: the agent of a prototypically transitive verb', '14.4', CL],
    ['𗗙', '·jij¹', 'GEN', 'genitive inside a noun phrase; antiergative (ANTIERG) on an argument of the verb: object, recipient, beneficiary', '12.3, 14.5', { ...CL, ctx: 'gen' }],
    ['𗑠', 'rjir²', 'ASSC', 'associative “with”: accompaniment, the verb indexes both participants; also comparison', '14.6', CL],
    ['𘋩', 'do²', 'TERM', 'terminative “to, until”; also a dative-like recipient or beneficiary “for”', '16.2, 14.7', CL],
    ['𗳒', 'ŋwu²', 'INS', 'instrumental “with, by means of”; after a verb, manner', '15.3', CL],
    ['𗸒', 'su¹', 'COMP', 'comparative of superiority: B=su¹ A “A more than B”', '15.4', CL],
    ['𗖵', 'bju¹', 'REF', 'referential “according to, based on”', '15.5', CL],
    ['𘔼', 'nio̠w¹', 'CAUS', 'causal “because of”; after a verb, a reason or what came before', '15.6', CL],
  ]);
  add('locative case', [
    ['𘕿', 'ɣa²', 'LOC', 'general locative “at”; in time, general localisation', '16.4', CL],
    ['𗀔', 'tśʰja̠¹', 'SUPE', 'superessive “on”; in time, a precise moment', '16.5', CL],
    ['𗯴', 'kʰju¹', 'SUBE', 'subessive “under”; in time, times of the day', '16.6', CL],
    ['𘂤', 'kʰa¹', 'INTESS', 'interessive “in, among”; in time, “during”, simultaneity or opposition', '16.7', CL],
    ['𗏣', 'rjijr²', 'DIR', 'directional “toward”; as a noun, “side”', '16.3', CL],
    ['𗅁', '·u²', 'INE', 'inessive postposition “in, inside”; in time, an interval. Written as a separate word', '16.8', { lab: 1 }],
    ['𘇂', 'gu²', 'MEDIOE', 'medioessive postposition “in the middle of, among”', '16.9', { lab: 1 }],
    ['𗙼', '·ju²', 'ANTE', 'antessive postposition “in front of, before”', '16.10', { lab: 1 }],
    ['𗅉', 'nio̠w¹', 'POSTE', 'postposition: abessive “out of”; in time, postessive “after”', '16.11, 17.1.3', { lab: 1 }],
  ]);
  add('temporal', [
    ['𘅍', 'zjịj¹', 'TIME[ᴀ]', '“when”, perfective: after the event', '17.1.1', CL],
    ['𘝨', 'zjọ²', 'TIME[ʙ]', '“while, when”, imperfective', '17.1.2', CL],
  ]);
  add('topic', [['𗫂', 'tja¹', 'TOP', 'topic', '5.5.2', CL]]);
  add('number', [
    ['𘆄', 'njɨ²', 'PL', 'plural, mostly of humans and pronouns', '11.2.1', SUF],
    ['𗖌', 'gjɨ²', 'INDF', 'indefinite “a, some”, after the noun; takes no counter', '12.5', { lab: 1 }],
    ['𗣫', 'tsəj¹', 'DIM', 'diminutive(?) “little”, after the noun', '11.2.3', SUF],
    ['𗡪', 'tsew²', 'ORDN', 'ordinal: nine-ORDN “ninth”', '12.6.7', { ...SUF, host: 'num' }],
    ['𗰣', 'zjịj¹', 'APPROX', 'after a numeral, “about”; before a noun, “how many”', '12.6.6, 12.2.3', { ...CL, host: 'num' }],
    ['𘈒', 'dzjij²', 'OVER', 'after a numeral, “more than”; before a noun, “another”', '12.6.6, 12.2.2', { ...CL, host: 'num' }],
  ]);
  add('nominaliser', [
    ['𗇋', 'mjijr²', 'NMLS:A', 'subject / agent: “one who V-s”', '13.3.3', CL],
    ['𗦇', 'lew²', 'NMLS:N.A', 'object or other non-agent, “what is V-ed”; also deontic “must be”; as a noun, “thing”', '13.3.4', CL],
    ['𘏚', 'tjị²', 'NMLS:LOC', 'locative, “the place where one V-s”', '13.3.5', CL],
  ]);
  add('sentence-final', [
    ['𘃞', 'ljɨ¹', 'EXCLAM', 'exclamative / assertive enclitic', '25.1.8', CL],
    ['𘄢', '·ja̠¹', 'INTRG.RTH', 'rhetorical question; as a word, “yes”', '25.1.7', CL],
    ['𘉒', 'mo²', 'HYP', 'hypothetical: condition, supposition, polite suggestion', '25.1.6', { ...CL, host: 'v' }],
    ['𗗂', 'mo²', 'HYP', 'after a verb, hypothetical; between nouns or clauses, “or”', '25.1.6', { ...CL, host: 'v' }],
    ['𘘣', '·jɨ²', 'QUOT', '“say”: closes reported speech (opened by 𘒣 dạ²)', '6.4.4, 22.2.3', { lab: 1 }],
  ]);
  add('pronoun', [
    ['𗧓', 'ŋa²', '1SG', '“I”; after a verb, the 1SG suffix', '10.2.1'],
    ['𘘮', 'mjo²', '1SG.HUM', '“I”, humble', '10.2.1'],
    ['𗧅', 'ɣjɨr¹', '1SG.SOV', '“I”, of a sovereign', '10.2.1'],
    ['𘕜𘉑', 'gja²mjɨ¹', '1DU.INCL', '“we two” (inclusive)', '10.2.1'],
    ['𗧦𘉑', 'gjɨ²mjɨ¹', '1DU.EXCL', '“we two” (exclusive)', '10.2.1'],
    ['𘕜𗣊', 'gja²mji²', '1PL.INCL', '“we” (inclusive)', '10.2.1'],
    ['𗧦𗣊', 'gjɨ²mji²', '1PL.EXCL', '“we” (exclusive)', '10.2.1'],
    ['𘀍', 'nja²', '2SG', '“you”', '10.2.2'],
    ['𗍳', 'nji²', '2.HON', '“you”, honorific', '10.2.2'],
    ['𘀍𘉑', 'nja²mjɨ¹', '2DU', '“you two”', '10.2.2'],
    ['𘀍𗣊', 'nja²mji²', '2PL', '“you” (plural)', '10.2.2'],
    ['𗳱', 'tʰja²', '3', 'anaphoric 3rd person “he, she, it”', '10.3.1'],
    ['𘉑', 'mjɨ¹', 'others', '“the others, other people”', '10.3.2'],
    ['𘝵', '·jij¹', 'REFL', 'reflexive “self”', '10.3.3', { lab: 1 }],
    ['𘑶', 'tsjij¹', 'ANTIREFL', 'anti-reflexive “someone other than the subject”', '10.3.4', { lab: 1 }],
    ['𘎆', 'dźjwɨ¹', 'RECP', 'reciprocal “each other”', '10.3.5', { lab: 1 }],
  ]);
  add('demonstrative', [
    ['𘌽', 'tʰjɨ²', 'DEMPR', 'proximal “this”; as a pronoun, “this one”', '10.4.1, 12.2.1'],
    ['𗋕', 'tʰja¹', 'DEMDS', 'distal “that”; as a pronoun, “that one”', '10.4.2, 12.2.1'],
    ['𗉘', 'tśʰjɨ¹', 'DEM', '“this”; after a negation or interrogation, the prefix EXP', '10.4.3, 25.1.1'],
  ]);
  add('interrogative', [
    ['𗖶', 'sjwɨ¹', 'who', '“who”', '10.5.2'],
    ['𘕣', '·wa²', 'what', '“what, which” (non-human); also a determiner', '10.5, 12.2.3'],
    ['𘝶', 'tʰjij²', 'how', '“how, why”, before a verb', '18.6'],
    ['𗰓', 'ljọ²', 'where', '“where”; also “how”', '18.6.1'],
  ]);
  add('quantifier', [
    ['𗱕', 'rjur¹', 'all', '“all the”, before the noun', '12.2.5'],
    ['𗫔', '·ji¹', 'many', '“many (of the)”', '12.2.5'],
    ['𘍾', 'gji²', 'a.few', '“(a unit of) a few”', '12.2.5'],
    ['𗄊', 'zji²', 'all', 'adverbial “all”, after the noun', '18.1.2'],
  ]);
  add('conjunction', [
    ['𗓱', 'tjij¹', 'if', 'opens the protasis of a condition', '6.4.5'],
    ['𗌭', 'ku¹', 'then', 'opens the apodosis; also “and then” between clauses', '6.4.5'],
    ['𘓁', 'ljɨ̣¹', 'CONJ', 'links two clauses with no shared participant; also “also, even”; as a verb prefix, CONC', '6.4.6, 25.1.3'],
    ['𘒣', 'dạ²', 'words', 'opens reported speech, closed by 𘘣 ·jɨ² QUOT', '6.4.4'],
  ]);
  add('copula', [
    ['𘟂', 'ŋwu²', 'COP', '“be” (identity, class)', '19.4.1'],
    ['𗅔', 'nja²', 'NEG.COP', '“not be”', '19.4.2'],
  ]);
  add('existential', [
    ['𗿷', 'dźjij²', 'EX.V', 'animate existential “there is (someone); have”', '19.2.2'],
    ['𗁁', '·wjij²', 'EX.V', 'immovable inanimate existential', '19.2.1'],
    ['𘟣', 'dju¹', 'EX.V', 'general or quantified existential', '19.2.3'],
    ['𘂬', '·o¹', 'EX.V.on', '“be on, attached to” a support', '19.2.5'],
    ['𗋐', 'tśʰju¹', 'EX.V.in', '“be in, contained”', '19.2.4'],
    ['𗤋', 'mjij¹', 'NEG.EX.V', '“there is not”', '19.2.6'],
  ]);
  add('auxiliary', [
    ['𗩱', 'njwi²', 'can', 'auxiliary “be able to”, after a non-finite verb; takes the person suffixes', '19.5.5'],
    ['𗧠', 'kiẹj²', 'want', 'auxiliary “want, wish”, after a non-finite verb', '19.5.5'],
  ]);
  add('light verb', [
    ['𘃡', '·wji¹', 'LV:do[ᴀ]', 'light verb “do”: noun or verbal noun + do', '19.5.6'],
    ['𗣬', '·wjo¹', 'LV:do[ʙ]', 'stem B of the light verb', '19.5.6'],
  ]);
  add('numeral', [
    ['𘈩', 'lew¹', 'one', '“one, first, the same”', '12.6.1'], ['𗍫', 'njɨ̠¹', 'two', '', '12.6.2'], ['𘕕', 'sọ¹', 'three', '', '12.6.2'],
    ['𗥃', 'ljɨ̠r¹', 'four', '', '12.6.2'], ['𗏁', 'ŋwə¹', 'five', '', '12.6.2'], ['𗤁', 'tśʰjiw¹', 'six', '', '12.6.2'],
    ['𗒹', 'śjạ¹', 'seven', '', '12.6.2'], ['𘉋', '·jar¹', 'eight', '', '12.6.2'], ['𗢭', 'gjɨ̠¹', 'nine', '', '12.6.2'],
    ['𗰗', 'ɣạ²', 'ten', '', '12.6.2'], ['𗰭', 'śja¹', 'ten', '', '12.6.2'], ['𘊝', '·jir²', 'hundred', '', '12.6.2'],
    ['𗡞', 'tụ¹', 'thousand', '', '12.6.2'], ['𗕑', 'kʰjɨ²', 'ten.thousand', '', '12.6.2'],
  ]);
  const NUM = new Set(Object.keys(E).filter(t => E[t].c === 'numeral'));

  // the grammar entry for a unit's text: this lexicon, then the verbal prefixes and suffixes of tg-verb.js
  function entry(t) {
    if (E[t]) return E[t];
    const V = root.TGV;
    if (V && V.PRE[t]) return { c: 'verbal prefix', g: V.PRE[t].g, d: V.PRE[t].d };
    if (V && V.SUF[t]) return { c: 'verbal suffix', g: V.SUF[t].g, d: V.SUF[t].d };
    return null;
  }

  // enclitics and suffixes onto the word before them. A verb complex takes them into its morphemes (role 'e');
  // anything else becomes a phrase { k: 'p', m: [host 'h', clitics 'e'] }.
  function attach(U, text) {
    const out = [];
    for (const u of U) {
      const t = (u.k === 'c' || u.k === 'w') ? text(u) : null, e = t && E[t];
      const h = out[out.length - 1];
      if (e && e.a && h && ['c', 'w', 'v', 'p'].includes(h.k) && hostOk(e, h)) {
        const m = { s: u.s, e: u.e, k: u.k, ri: u.ri || 0, role: 'e' };
        if (h.k === 'v' || h.k === 'p') { h.m.push(m); h.e = u.e; }
        else out[out.length - 1] = { s: h.s, e: u.e, k: 'p', m: [{ s: h.s, e: h.e, k: h.k, ri: h.ri || 0, role: 'h' }, m] };
        continue;
      }
      out.push(u);
    }
    return out;
    function hostOk(e, h) {
      if (e.host === 'v') return h.k === 'v';
      if (e.host === 'num') { const ht = h.k === 'p' ? null : [...text(h)]; return !!ht && NUM.has(ht[ht.length - 1]); }
      if (h.k === 'c' && E[text(h)] && E[text(h)].a) return false;    // no host: a clitic standing alone
      return true;
    }
  }

  // the label of a clitic in its context: 𗗙 is ANTIERG before a verb, GEN before anything else
  function label(t, next) {
    const e = E[t];
    if (!e) return null;
    if (e.ctx === 'gen') return next && next.k === 'v' ? 'ANTIERG' : 'GEN';
    return e.g;
  }
  root.TGG = { E, entry, attach, label, NUM };
  if (typeof module !== 'undefined') module.exports = root.TGG;
})(typeof window !== 'undefined' ? window : globalThis);

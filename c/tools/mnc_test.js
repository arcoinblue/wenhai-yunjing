/* Regression test for the Manchu parser (c/mnc.js):  node c/tools/mnc_test.js  [--update]
   mnc_cases.txt holds sentences ("> …") each followed by the expected analysis, one line:
   units separated by " | ", {kind …} around phrases and verb complexes, morphemes with [LABEL], <lemma> after verbs,
   ?? after a word that was not found. --update rewrites the expected lines from what the parser gives now.
   The sentences are examples from Gorelova, Manchu Grammar, and Roth Li, Manchu: A Textbook for Reading Documents
   (grammatical points, and the memorials B-1, B-2 and B-5). */
const fs = require('fs'), path = require('path');
const M = require(path.join(__dirname, '..', 'mnc.js'));
M.init(require(path.join(__dirname, '..', 'data', 'mnc', 'lex.json')).w);
// the page loads these too: proper names, and corpus counts that break ties
for (const [f, init] of [['names.json', d => M.initNames(d.n)], ['freq.json', d => M.initFreq(d.f)]]) {
  const p = path.join(__dirname, '..', 'data', 'mnc', f); if (fs.existsSync(p)) init(JSON.parse(fs.readFileSync(p, 'utf8')));
}
const file = path.join(__dirname, 'mnc_cases.txt');
const an = t => t.an[t.pick];
function show(s) {
  const P = M.parse(s);
  return P.U.map(u => {
    const ws = [];
    for (let i = u.a; i < u.b; i++) {
      const a = an(P.T[i]);
      ws.push(a.m.map(m => m.f + (m.lab ? '[' + m.lab + ']' : '')).join('-') + (a.pos === 'V' ? '<' + a.lemma + '>' : '') + (a.pos === 'UNK' ? '??' : ''));
    }
    return u.kind !== 'w' ? '{' + u.kind + (u.why ? ':' + u.why : '') + ' ' + ws.join(' ') + '}' : ws.join(' ');
  }).join(' | ');
}
const lines = fs.readFileSync(file, 'utf8').split('\n');
const update = process.argv.includes('--update');
const out = []; let n = 0, bad = 0;
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  if (!l.startsWith('> ')) { if (!(i && lines[i - 1].startsWith('> '))) out.push(l); continue; }
  const got = show(l.slice(2)), want = (lines[i + 1] || '').trim();
  n++; out.push(l, '  ' + got);
  if (got !== want && !update) { bad++; console.log(l + '\n  want ' + want + '\n  got  ' + got + '\n'); }
}
if (update) { fs.writeFileSync(file, out.join('\n')); console.log(n + ' cases written'); }
else { console.log(bad ? bad + ' of ' + n + ' cases differ' : n + ' cases pass'); process.exit(bad ? 1 : 0); }

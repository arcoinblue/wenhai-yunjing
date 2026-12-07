// xoj mjun · tone shifts (provisional): the mainland tone systems side by side at one moment, after Part I of
// de Boer 2010, The historical development of Japanese tone. One table of eight slots; a system spans the slots
// of the systems that have not split off from it yet. Patterns: one letter per syllable (H high, L low, M mid,
// R rise, F fall), the case particle after the dash; ? = not given in the book. Phrase-initial pitches.
// S: the states (patterns of the 14 classes, then the phonological analysis); M: the moments
// [title, date, text, columns [first slot, slots, name, state, note, 1 = splits off here]].
(() => {
const ROWS=['1.1','1.2','1.3','2.1','2.2','2.3','2.4','2.5','3.1','3.2','3.4','3.5','3.6','3.7'];
const GROUPS={0:'Monosyllabic nouns',3:'Disyllabic nouns',8:'Trisyllabic nouns'};
const PH0='L R H LL LH HH HL HR LLL LLH HHH HHL HLL HLH';
const PHG='Ø Ø H ØØ ØØ ØH HØ HØ ØØØ ØØØ ØØH ØHØ HØØ HØØ';
const PHM='ØØ ØH ØH HØ HØ ØØØ ØØH ØØH ØHØ HØØ HØØ';
const PHK='Ø H L ØØ HØ HØ LØ LH ØØØ LHØ ØHØ HØØ LØØ LHØ';
const S={
EN:['L-L R-L H-L LL-L LH-L HH-L HL-L HR-L LLL-L LLH-L HHH-L HHL-L HLL-L HLH-L',PH0],
EG:['L-L L-H H-L LL-L LH-H HH-L HL-L HL-H LLL-L LLH-H HHH-L HHL-L HLL-L HLH-H',PH0],
EC:['L-L L-H H-L LL-L LH-L HH-L HL-L HL-H LLL-L LLH-L HHH-L HHL-L HLL-L HLH-L',PH0],
G2:['L-L L-M H-L LL-L LM-M MH-L HL-L HL-M LLL-L LLM-M MMH-L MHL-L HLL-L HLM-M',PH0],
G3:['L-L L-L H-L LL-L LL-L LH-L HL-L HL-L LLL-L LLL-L LLH-L LHL-L HLL-L HLL-L',PHG],
GM:['L-H L-H H-L LH-H LH-H LH-L HL-L HL-L LHH-H LHH-H LHH-L LHL-L HLL-L HLL-L',PHG],
KG:['H-L H-L L-H LH-L LH-L LL-H LL-H LL-H LLH-L LLH-L LLL-H LLL-H LLL-H LLL-H','A A B A A B B B A A B B B B'],
N2:['L-L R-L H-L LL-L LH-L MH-L HL-L HL-H LLL-L LLH-L MMH-L MHL-L HLL-L HLH-L','L R H LL LH ØH HL HR LLL LLH ØØH ØHL HLL HLH'],
N3:['L-L R-L H-L LL-L LH-L LH-L HL-L HL-H LLL-L LLH-L LHH-L LHL-L HLL-L HLH-L','Ø R H ØØ LH ØH HØ HR ØØØ ØLH ØØH ØHØ HØØ HØH'],
N4:['L-H R-L H-L LH-H LH-L LH-L HL-L HL-H LHH-H LLH-L LHH-L LHL-L HLL-L HLH-L','Ø R H ØØ LH ØH HØ HR ØØØ ØLH ØØH ØHØ HØØ HØH'],
N5:['L-H R-L H-L LH-H LH-L LH-L HL-L HL-H LHH-H LHH-L LHH-L LHL-L HLL-L HLH-L','Ø R H ØØ ØH ØH HØ HR ØØØ ØØH ØØH ØHØ HØØ HØH'],
NM:['L-H H-L H-L LH-H LH-L LH-L HL-L HL-L LHH-H LHH-L LHH-L LHL-L HLL-L HLL-L','Ø H H '+PHM],
C2:['L-L L-M H-L LL-L LH-L MH-L HL-L HL-M LLL-L LLH-L MMH-L MHL-L HLL-L HLH-L','L R H LL LH ØH HL HR LLL LLH ØØH ØHL HLL HLH'],
C3:['L-L L-L H-L LL-L LH-L LH-L HL-L HL-L LLL-L LLH-L LHH-L LHL-L HLL-L HLH-L','Ø Ø H ØØ LH ØH HØ HØ ØØØ ØLH ØØH ØHØ HØØ HØH'],
C4:['L-H L-H H-L LH-H LH-L LH-L HL-L HL-L LHH-H LLH-L LHH-L LHL-L HLL-L HLH-L','Ø Ø H ØØ LH ØH HØ HØ ØØØ ØLH ØØH ØHØ HØØ HØH'],
C5:['L-H L-H H-L LH-H LH-L LH-L HL-L HL-L LHH-H LHH-L LHH-L LHL-L HLL-L HLH-L','Ø Ø H ØØ ØH ØH HØ HØ ØØØ ØØH ØØH ØHØ HØØ HØH'],
CM:['L-H L-H H-L LH-H LH-L LH-L HL-L HL-L LHH-H LHH-L LHH-L LHL-L HLL-L HLL-L','Ø Ø H '+PHM],
K1:['H-H F-L R-H HH-H HL-L HL-L LH-H LH-L HHH-H LHL-L HHL-L HLL-L LHH-H LHL-L',PHK],
KM:['H-H F-L R-H HH-H HL-L HL-L LL-H LH-L HHH-H LHL-L HLL-L HLL-L LLL-H LHL-L','Ø H L ØØ HØ HØ LØ LH ØØØ LHØ HØØ HØØ LØØ LHØ'],
KO:['H-H H-L L-H HH-H HL-L HL-L LH-H LH-L HHH-H LHL-L HHL-L HLL-L LHH-H LHL-L',PHK],
NZ:['L-L H-L H-L LH-H LH-L LH-L HL-L ML-H LHH LHF LHF LHL HLL MLH','Ø H H ØØ ØH ØH HØ HR ØØØ ØØH ØØH ØHØ HØØ HØH'],
NG:['H-H H-L L-L LH-H LH-L LH-L LL-L LL-H LHH LHF LHF LHL LLL LLH',''],
TA:['? ? ? HH-H HL-L HL-L HH-H HL-L HHH HHL HHL HLL HHH HHL','']};
const cS=[7,1,'Chūrin','EC','Shikoku'];
const M=[
['One system','Early Yayoi, north Kyūshū','Proto-Japanese as it arrives in Japan: a register tone language in which every syllable is high or low, with a rising tone on some monosyllables and final syllables. The particle is low after every noun.',
 [[0,8,'Proto-Japanese','EN','Nairin type']]],
['Gairin splits off','Yayoi period','The oldest split. In north Kyūshū the particle turns high after any rising noun, so the fall after 1.2, 2.2, 2.5, 3.2 and 3.7 disappears. Migrants later carry this type to Izumo, the Tōkai coast and Tōhoku.',
 [[0,2,'Gairin','EG','incl. future Kagoshima',1],[2,6,'Nairin','EN','']]],
['Chūrin splits off','Heian period','Outside central Japan monosyllables are short, so the rise of 1.2 slides onto the particle; 2.5 does the same. In central Japan long monosyllables keep the particle low. Shikoku gets a column of its own because the later changes reach it late.',
 [[0,2,'Gairin','EG','incl. future Kagoshima'],[2,1,'Chūrin','EC','Honshū',1],[3,4,'Nairin','EN','central Japan'],[7,1,'Chūrin','EC','Shikoku',1]]],
['Gairin highs polarise','west Japan','A high before a fall is kept and sharpened. A high with no fall after it sags to mid. Nothing has merged yet.',
 [[0,2,'Gairin','G2','incl. future Kagoshima'],[2,1,'Chūrin','EC','Honshū'],[3,4,'Nairin','EN','central Japan'],cS]],
['Gairin becomes restricted','before the 10th century','Mid sinks to low and counts as toneless. Only an H before a fall is left. 1.2 merges with 1.1, 2.2 with 2.1, 3.2 with 3.1, 2.5 with 2.4 and 3.7 with 3.6. The Ryūkyūs are settled from a dialect at this stage.',
 [[0,2,'Gairin','G3','incl. future Kagoshima'],[2,1,'Chūrin','EC','Honshū'],[3,4,'Nairin','EN','central Japan'],cS]],
['Kagoshima turns to word tone','after the restriction','In south-west Kyūshū the place of the fall stops mattering. Toneless classes take melody A, with a fall before the last syllable of the phrase; classes with an H take melody B, with a final rise.',
 [[0,1,'Kagoshima','KG','word tone',1],[1,1,'Gairin','G3',''],[2,1,'Chūrin','EC','Honshū'],[3,4,'Nairin','EN','central Japan'],cS]],
['H restriction reaches central Japan','late 13th to 14th century','Spreading east from dialect to dialect, the restriction arrives in the centre. An H not followed by L sags to mid and stops counting: 2.3, 3.4 and 3.5 keep one H each. Shikoku is not yet affected.',
 [[0,1,'Kagoshima','KG','word tone'],[1,1,'Gairin','G3',''],[2,1,'Chūrin','C2','Honshū'],[3,4,'Nairin','N2','central Japan'],cS]],
['Anticipation and phrase-initial low','14th century','Toneless syllables rise in anticipation of the H, except the first syllable of a phrase. Level-low words are now simply toneless. In Chūrin, 1.2 joins 1.1 and 2.5 joins 2.4. Gairin dialects such as Ōita and Izumo get the same pitch rules.',
 [[0,1,'Kagoshima','KG','word tone'],[1,1,'Gairin','GM','type A'],[2,1,'Chūrin','C3','Honshū'],[3,4,'Nairin','N3','central Japan'],cS]],
['Analogical rise','mid 14th century','The rise after the first syllable spreads by analogy to words with no H at all. A little distinctive L remains in 2.2 and 3.2.',
 [[0,1,'Kagoshima','KG','word tone'],[1,1,'Gairin','GM','type A'],[2,1,'Chūrin','C4','Honshū'],[3,4,'Nairin','N4','central Japan'],cS]],
['Kyōto shifts left','mid to late 14th century','In the capital every pitch moves one syllable to the left. The low that followed an initial H lands on the first syllable and becomes a new low register. Final rises and second highs turn into a single H, so 1.2, 2.5 and 3.7 survive as classes.',
 [[0,1,'Kagoshima','KG','word tone'],[1,1,'Gairin','GM','type A'],[2,1,'Chūrin','C4','Honshū'],[3,3,'Nairin','N4','around Kyōto'],[6,1,'Kyōto','K1','as in Bumō-ki',1],cS]],
['The last L goes; the edges go their own way','15th century onward','In Nairin and Chūrin the last distinctive L is lost: 2.2 merges with 2.3 and 3.2 with 3.4. Nozaki on Noto Island stays at this stage. On the border with Kyōto, Tarui-type dialects adopt the shift but refuse the low register: 2.4 and 3.6 lose their H instead.',
 [[0,1,'Kagoshima','KG','word tone'],[1,1,'Gairin','GM','type A'],[2,1,'Chūrin','C5','Honshū'],[3,1,'Nairin','N5',''],[4,1,'Noto','NZ','Nozaki',1],[5,1,'Tarui','TA','group 2c',1],[6,1,'Kyōto','K1','as in Bumō-ki'],cS]],
['The shift reaches Shikoku','after about 1530','Kōchi takes over the leftward shift, possibly straight from an unrestricted Chūrin system. The result matches Kyōto, and 3.2 gets a regular low register.',
 [[0,1,'Kagoshima','KG','word tone'],[1,1,'Gairin','GM','type A'],[2,1,'Chūrin','C5','Honshū'],[3,1,'Nairin','N5',''],[4,1,'Noto','NZ','Nozaki'],[5,1,'Tarui','TA','group 2c'],[6,1,'Kyōto','K1','as in Bumō-ki'],[7,1,'Kōchi','KO','Shikoku',1]]],
['Today','after the 17th century','Tōkyō-type dialects give up the final rise and the second H: Nairin 1.2 joins 1.3, 2.5 joins 2.4, 3.7 joins 3.6. Kyōto delays the rise in 2.4 and 3.6 and moves the H of 3.4 forward. Most of Noto lowers every phrase-initial syllable.',
 [[0,1,'Kagoshima','KG','word tone'],[1,1,'Gairin','GM','type A'],[2,1,'Chūrin','CM','Tōkyō'],[3,1,'Nairin','NM','Nagoya, Totsukawa'],[4,1,'Noto','NG','general type'],[5,1,'Tarui','TA','group 2c'],[6,1,'Kyōto','KM','modern'],[7,1,'Kōchi','KO','Shikoku']]]];

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let mi = 0, timer = null;
const st = k => { const s = S[k]; return { p: s[0].split(' '), h: s[1] ? s[1].split(' ') : null }; };
// circles as on the accent pages (accent.css .pc): one per syllable, the particle small after a thin gap
function circles(p) {
  let out = '', part = false;
  for (const c of p) {
    if (c === '-') { out += '<span class="pj"></span>'; part = true; continue; }
    out += `<i class="pc${part ? ' pp' : ''} pc-${c}"></i>`;
  }
  return `<span class="pcs">${out}</span>`;
}
const words = p => [...p].map(c => ({ H: 'high', L: 'low', M: 'mid', R: 'rising', F: 'falling', '-': 'then particle' }[c])).join(' ');
const cover = (m, slot) => M[m][3].find(c => slot >= c[0] && slot < c[0] + c[1]);
const grp = r => r < 3 ? [0, 3] : r < 8 ? [3, 8] : [8, 14];
function mergedWith(s, r) {
  const g = grp(r), k = j => s.p[j] + '|' + (s.h ? s.h[j] : '');
  if (s.p[r] === '?') return '';
  for (let j = g[0]; j < r; j++) if (k(j) === k(r)) return ROWS[j];
  return '';
}
function render() {
  const m = M[mi], cols = m[3];
  $('mt').textContent = m[0]; $('mn').textContent = (mi + 1) + ' / ' + M.length;
  $('md').textContent = m[1]; $('mx').textContent = m[2];
  [...$('moments').children].forEach((a, i) => a.classList.toggle('on', i === mi));
  const prev = cols.map(c => mi ? cover(mi - 1, c[0]) : null);
  let h = '<colgroup><col class="k">' + '<col>'.repeat(8) + '</colgroup><thead><tr><th scope="col">Class</th>';
  cols.forEach((c, i) => {
    const from = c[5] && prev[i] ? `<span class="from">from ${esc(prev[i][2])}</span>` : '';
    h += `<th scope="col" colspan="${c[1]}"${c[5] ? ' class="new"' : ''}>${esc(c[2])}<small>${c[4] ? esc(c[4]) : '&nbsp;'}</small>${from}</th>`;
  });
  h += '</tr></thead><tbody>';
  const ss = cols.map(c => st(c[3])), ps = prev.map(p => p ? st(p[3]) : null);
  ROWS.forEach((row, r) => {
    if (GROUPS[r]) h += `<tr class="g"><th colspan="9" scope="colgroup">${GROUPS[r]}</th></tr>`;
    h += `<tr><th scope="row">${row}</th>`;
    cols.forEach((c, i) => {
      const s = ss[i], p = s.p[r], q = ps[i], nw = c[5] ? ' new' : '';
      if (p === '?') { h += `<td colspan="${c[1]}" class="na${nw}" title="Not given in Part I">–</td>`; return; }
      const chg = q && q.p[r] !== '?' && (q.p[r] !== p || (s.h && q.h && q.h[r] !== s.h[r]));
      const ph = s.h ? (s.h[r].length > 1 ? '/' + s.h[r] + '/' : s.h[r]) : '', mg = mergedWith(s, r);
      h += `<td colspan="${c[1]}" class="${chg ? 'chg' : ''}${nw}" title="${esc(c[2])} ${row}: ${words(p)}">${circles(p)}<small>${ph}${mg ? ` <b>= ${mg}</b>` : ''}${!ph && !mg ? '&nbsp;' : ''}</small></td>`;
    });
    h += '</tr>';
  });
  $('tb').innerHTML = h + '</tbody>';
}
function go(i, keep) { mi = (i + M.length) % M.length; render(); if (!keep) history.replaceState(null, '', '#m=' + (mi + 1)); }
function stop() { clearInterval(timer); timer = null; $('play').textContent = 'Play'; }
$('moments').innerHTML = M.map((m, i) => `<a href="#m=${i + 1}"><span>${i + 1}. ${esc(m[0])}</span></a>`).join('');
$('moments').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); stop(); go([...$('moments').children].indexOf(a)); });
$('prev').onclick = () => { stop(); go(mi - 1); };
$('next').onclick = () => { stop(); go(mi + 1); };
$('play').onclick = () => {
  if (timer) return stop();
  $('play').textContent = 'Pause';
  if (mi === M.length - 1) go(0);
  timer = setInterval(() => { if (mi >= M.length - 1) return stop(); go(mi + 1); }, 2400);
};
document.addEventListener('keydown', e => {
  if (e.target.closest('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight') $('next').click();
  if (e.key === 'ArrowLeft') $('prev').click();
});
function fromHash() { const m = location.hash.match(/m=(\d+)/); go(m ? Math.min(M.length, Math.max(1, +m[1])) - 1 : 0, true); }
window.addEventListener('hashchange', () => { stop(); fromHash(); });
$('key').innerHTML = [['L', 'low'], ['H', 'high'], ['M', 'mid; in Noto, high only in casual speech'], ['R', 'rise'], ['F', 'fall'], ['H-L', 'noun, then particle']]
  .map(k => `<span class="pc-key">${circles(k[0])} ${k[1]}</span>`).join('') + '<span class="pc-key"><i class="sw"></i> changed at this moment</span>';
fromHash();
})();

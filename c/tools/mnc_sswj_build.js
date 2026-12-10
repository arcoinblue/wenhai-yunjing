// Word counts and example sentences from the SSWJ corpus: Chung & Choi, sswj_zh_ma_aligned v2.0 (CC BY 4.0),
// the Manchu–Chinese Four Books and Five Classics of the Qianlong court (御製翻譯四書五經).
// usage: node c/tools/mnc_sswj_build.js <folder of sswj_zh_ma_aligned_v2.0>
// writes c/data/mnc/freq.json (headword -> count) and c/data/mnc/ex/<letter>.json (headword -> examples)
const fs = require('fs'), path = require('path');
const dir = process.argv[2], C = path.join(__dirname, '..');
const M = require(C + '/mnc.js');
M.init(require(C + '/data/mnc/lex.json').w);
M.initNames(JSON.parse(fs.readFileSync(C + '/data/mnc/names.json', 'utf8')).n);
function parseCSV(t) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const table = f => { const R = parseCSV(fs.readFileSync(path.join(dir, f), 'utf8')); return R.slice(1).map(r => Object.fromEntries(R[0].map((k, i) => [k, r[i]]))); };
const S = table('sentences.csv'), FL = new Set(table('sentence_flags.csv').map(r => r.sentence_id));
const FA = table('fascicles.csv'), BK = Object.fromEntries(table('books.csv').map(b => [b.book_id, b]));
const PG = Object.fromEntries(table('pages.csv').map(p => [p.page_id, +p.page_no]));
const letterOf = w => { const c = (w[0] || '').replace('ū', 'u').replace('š', 's').replace('ž', 'z'); return /[a-z]/.test(c) ? c : '_'; };

const freq = new Map(), ex = new Map();
let n = 0;
for (const s of S) {
  if (!s.zh || !s.mnc || !(+s.n_mnc_words > 0)) continue;
  let P; try { P = M.parse(s.mnc.replace(/\//g, ' ')); } catch (e) { continue; }
  n++;
  const len = +s.n_mnc_words, good = !FL.has(s.sentence_id) && len >= 4 && len <= 16 && s.zh.length <= 40;
  const seen = new Set();
  for (const t of P.T) {
    const a = t.an[t.pick];
    if (!a || /^(UNK|ZH|NAME)$/.test(a.pos)) continue;
    const hw = M.lex(a.lemma) ? a.lemma : M.lex(t.w) ? t.w : null;
    if (!hw || seen.has(hw)) continue;
    seen.add(hw);
    freq.set(hw, (freq.get(hw) || 0) + 1);
    if (!good) continue;
    const L = ex.get(hw) || []; ex.set(hw, L);
    const book = s.sentence_id.replace(/_.*/, '').replace(/\d+$/, '');
    // three examples from different books, the shortest first met in each
    const k = L.findIndex(x => x.book === book);
    const item = { book, len, row: [s.sentence_id, s.mnc.replace(/\s*\/\s*/g, ' '), s.zh, t.raw, s.first_page_id ? PG[s.first_page_id] || 0 : 0] };
    if (k >= 0) { if (len < L[k].len) L[k] = item; }
    else if (L.length < 3) L.push(item);
  }
}
const out = C + '/data/mnc/ex';
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) fs.unlinkSync(path.join(out, f));
const by = {};
for (const [hw, L] of ex) { const l = letterOf(hw); (by[l] = by[l] || {})[hw] = L.sort((a, b) => a.len - b.len).map(x => x.row); }
for (const l in by) fs.writeFileSync(`${out}/${l}.json`, JSON.stringify(by[l]));
const fasc = Object.fromEntries(FA.map(f => [f.fascicle_id, [decodeURIComponent(f.commons_url.replace(/^.*\/wiki\//, '')), BK[f.book_id].title_zh]]));
fs.writeFileSync(C + '/data/mnc/freq.json', JSON.stringify({ v: 1, src: 'sswj_zh_ma_aligned v2.0 (Chung & Choi, CC BY 4.0)', sentences: n, f: Object.fromEntries([...freq].sort((a, b) => b[1] - a[1])), fasc }));
console.log('sentences', n, 'headwords counted', freq.size, 'with examples', ex.size);

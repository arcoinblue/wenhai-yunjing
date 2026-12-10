// Build c/data/mnc/names.json from the Laodang file: words of the Manchu line that the Korean translation keeps in
// Latin letters are proper names. Only the names are taken (they are words of the Manchu text), none of the translation.
const fs = require('fs');
// usage: node c/tools/mnc_names_build.js <repo root> <laodang.csv> [c/tools/mnc_names_eccp.txt]
const root = process.argv[2], csvPath = process.argv[3], extra = process.argv[4];
const M = require(root + '/c/mnc.js');
M.init(require(root + '/c/data/mnc/lex.json').w);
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
const rows = parseCSV(fs.readFileSync(csvPath, 'utf8')).slice(1);
const cnt = new Map();
for (const [mn, ko] of rows) {
  const lat = new Set((ko.match(/[A-Za-z][A-Za-z']*/g) || []).map(x => M.norm(x)).filter(x => x !== 'unk'));
  for (const w of M.norm(mn.replace(/<unk>/g, ' ')).split(/[^a-zūšž']+/)) if (w && lat.has(w)) cnt.set(w, (cnt.get(w) || 0) + 1);
}
const out = new Map(); let skipDict = 0, skipShort = 0;
for (const [w] of cnt) {
  if (w.length < 3) { skipShort++; continue; }                 // i, mu, ku: parts of Chinese place names
  if (M.lex(w)) { skipDict++; continue; }                       // a word of the dictionary keeps its dictionary reading
  out.set(w, 'l');
}
if (extra && fs.existsSync(extra)) for (const w of fs.readFileSync(extra, 'utf8').split(/\s+/).filter(Boolean)) {
  const k = M.norm(w); if (k.length < 3 || M.lex(k)) continue;
  out.set(k, (out.get(k) || '') + 'e');
}
const n = [...out].sort((a, b) => a[0] < b[0] ? -1 : 1);
fs.writeFileSync(root + '/c/data/mnc/names.json', JSON.stringify({ v: 1, src: { l: '滿文老檔 (Manwen Laodang)', e: "Eminent Chinese of the Ch'ing Period (1943)" }, n }).replace(/\],\[/g, '],\n['));
console.log('names in text', cnt.size, 'kept', n.length, 'dictionary words left out', skipDict, 'short left out', skipShort);

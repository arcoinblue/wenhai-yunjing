'use strict';
const SRC = {
  verbinator:{name:'Verbinator', full:'Hill, Tibetan Verb Dictionary (Verbinator 2000)'},
  hopkins:{name:'Hopkins', full:'Hopkins Tenses 2015'},
  btc:{name:'BTC', full:'bod rgya tshig mdzod chen mo'},
  dagyig:{name:'Dag yig', full:'Dag yig gsar bsgrigs'},
  negi:{name:'Negi', full:'Negi, Tibetan–Sanskrit Dictionary'},
  bialek:{name:'Bialek', full:'Bialek, Old Tibetan verbs'},
  cdtd:{name:'CDTD', full:'Comparative Dictionary of Tibetan Dialects, Vol. 2: Verbs (2018)'},
  coblin:{name:'Coblin 1976', full:'Coblin 1976, Notes on Tibetan Verbal Morphology, appendix'},
  jacques:{name:'Jacques 2012', full:'Jacques 2012, An Internal Reconstruction of Tibetan Stem Alternations'},
  lim:{name:'LIM', full:'LIM Verb Valency'},
};
const ORDER = Object.keys(SRC);
const STEMS = [['pres','Present'],['past','Past'],['fut','Future'],['imp','Imperative']];
const ROLE = {pres:'present',past:'past',fut:'future',imp:'imperative',hw:'headword',see:'cross-ref'};
const ROOTS = ['ཀ','ཁ','ག','ང','ཅ','ཆ','ཇ','ཉ','ཏ','ཐ','ད','ན','པ','ཕ','བ','མ','ཙ','ཚ','ཛ','ཝ','ཞ','ཟ','འ','ཡ','ར','ལ','ཤ','ས','ཧ','ཨ'];
const GROUPS = {WAT:'Western Archaic Tibetan',WIT:'Western Innovative Tibetan',CT:'Central Tibetan',ST:'Southern Tibetan',HT:'Hor Tibetan',KT:'Kham Tibetan',AT:'Amdo Tibetan'};

let IDX = null, LEMMA = new Map(), KEYS = [], DIAL = {}, BO2W = {}, W2BO = {};
const shardCache = new Map();
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function norm(s){
  s = (s||'').replace(/[’‘ʼʾ`´]/g,"'").trim().replace(/^[\/|,;. ]+|[\/|,;. ]+$/g,'').replace(/\s+/g,' ');
  s = s.replace(/ (pa|ba|po|bo)$/,'');
  return s.toLowerCase();
}
function normBo(s){
  s = s.replace(/[\s།-༒]+/g,'་').replace(/^་+|་+$/g,'');
  s = s.replace(/་(པ|བ|པོ|བོ)$/,'');
  return s;
}
const isBo = s => /[ༀ-࿿]/.test(s);

async function init(){
  const [idx, dl] = await Promise.all([fetch('data/index.json').then(r=>r.json()), fetch('data/dialects.json').then(r=>r.json())]);
  IDX = idx;
  for (const l of idx.lemmas) LEMMA.set(l[0], {id:l[0], gloss:l[1], srcs:l[2]?l[2].split(','):[], shard:l[3], root:l[4]});
  KEYS = Object.keys(idx.index).sort();
  for (const d of dl) DIAL[d.code] = d;
  for (const [b,w] of Object.entries(idx.bo)) { BO2W[b]=w; W2BO[w]=b; }
  try { $('#optBo').checked = localStorage.getItem('tv-bo') !== '0'; } catch(e) {}
  applyBo();
  for (const c of idx.classes||[]) CLS.set(c[0], c);
  renderBrowse(0);
  renderClasses();
  route();
}
function applyBo(){ document.body.classList.toggle('hide-bo', !$('#optBo').checked); }

async function shard(n){
  if (!shardCache.has(n)) shardCache.set(n, fetch(`data/l/${String(n).padStart(2,'0')}.json`).then(r=>r.json()));
  return shardCache.get(n);
}
async function getLemma(id){
  const meta = LEMMA.get(id); if (!meta) return null;
  const sh = await shard(meta.shard);
  return {L: sh.L[id], uni: sh.uni};
}

/* ---------- search ---------- */
function resolveKey(q){
  if (isBo(q)) { const b = normBo(q); return BO2W[b] || null; }
  return norm(q);
}
function lookup(q){
  const k = resolveKey(q);
  if (k && IDX.index[k]) return {key:k, hits:IDX.index[k]};
  return {key:k, hits:null};
}
function roleSummary(roles){
  const by = {};
  for (const r of roles){ const [role,src,x] = r.split('|'); (by[role] ||= new Set()).add(SRC[src]?.name + (x?' (x-ref)':'')); }
  return Object.entries(by).sort((a,b)=>Object.keys(ROLE).indexOf(a[0])-Object.keys(ROLE).indexOf(b[0]))
    .map(([role,s])=>`<b>${ROLE[role]||role}</b> in ${[...s].join(', ')}`).join('; ');
}
function glossSearch(q){
  const t = q.toLowerCase(); const out=[];
  for (const m of LEMMA.values()) if (m.gloss && m.gloss.toLowerCase().includes(t)) out.push(m);
  return out.slice(0,200);
}
function prefixKeys(p, n=12){
  let lo=0, hi=KEYS.length;
  while(lo<hi){ const mid=(lo+hi)>>1; if (KEYS[mid]<p) lo=mid+1; else hi=mid; }
  const out=[]; for (let i=lo;i<KEYS.length && out.length<n && KEYS[i].startsWith(p);i++) out.push(KEYS[i]);
  return out;
}

/* ---------- rendering helpers ---------- */
function boOf(w, uni){ return (uni && uni[w]) || W2BO[norm(w)] || ''; }
function form(f, uni, hitKey){
  const w = f.f; const bo = boOf(w, uni);
  const isHit = hitKey && keyVariants(w).includes(hitKey);
  const sig = f.s ? `<span class="s">${esc(f.s)}</span>` : '';
  const link = w.startsWith('*') ? esc(w) : `<a href="#/q/${encodeURIComponent(w)}">${esc(w)}</a>`;
  return `<span class="f${isHit?' hit':''}"><span class="w">${link}</span>${sig}${bo?`<span class="t">${esc(bo)}</span>`:''}</span>`;
}
function keyVariants(f){
  const m = f.match(/^(.*)\(([^)]*)\)(.*)$/);
  if (m) return [...keyVariants(m[1]+m[3]), ...keyVariants(m[1]+m[2]+m[3])];
  return [norm(f)];
}
function toks(s, uni){
  return esc(s).replace(/\{\{(.*?)\}\}/g, (_,w)=>{
    const bo = boOf(w.replace(/&#39;/g,"'").replace(/&amp;/g,'&'), uni);
    return `<a class="tok" href="#/q/${encodeURIComponent(w)}">${w}</a>${bo?`<span class="tok-bo">${esc(bo)}</span>`:''}`;
  });
}
function trTag(tr){
  if (!tr) return '';
  return tr.split('/').filter(Boolean).map(t=>`<span class="tag">${t==='tr'?'transitive':t==='intr'?'intransitive':esc(t)}</span>`).join('');
}

/* ---------- conjugation classes (data/index.json: classes, cls; c/tools/verb_classes.py) ---------- */
const CSHORT = {"'bd":"'· b · d", "'o":"'-o-", inv:'one stem', s:'-s', "'":"'-", "'s":"'-, -s", other:'other', few:'–'};
const CGROUP = {b:'b- future: Coblin I–IV', d:'d- future: Coblin V–VIII', bd:'Future prefix not shown', x:'Outside Coblin’s eight'};
let CLS = new Map();
const cshort = id => CSHORT[id] || id;
const clabel = id => (CLS.get(id)||[])[2] || id;
const clink = (id, text, title) => `<a class="cls" href="#/c/${encodeURIComponent(id)}" title="${esc(title||clabel(id))}">${esc(text||cshort(id))}</a>`;
function recClass(r){
  const c = r.cls; if (!c) return '<span class="note">–</span>';
  const why = [clabel(c.id)].concat(c.variant?['by another spelling than the best-attested one']:[], c.two?['voiced present and future, voiceless perfect and imperative']:[], c.notes||[]).join(' · ');
  return clink(c.id, cshort(c.id) + ((c.notes||[]).length?'*':''), `${why} — from ${c.forms.filter(Boolean).join(', ')}`);
}
function classLine(L){
  const ids = (L.cls||[]).filter(i=>i!=='few'); if (!ids.length) return '';
  const cob = [...new Set(L.recs.filter(r=>r.src==='coblin'&&r.para).map(r=>r.para))];
  return `<p class="clsline"><span class="k">Class</span> ${ids.map(i=>clink(i, clabel(i))).join(' ')}${cob.length?` <span class="note">Coblin’s own: ${cob.map(esc).join(', ')}</span>`:''}</p>`;
}
function renderClasses(){
  if (!IDX.classes) return;
  let h = '', g = null;
  for (const c of IDX.classes){
    if (c[1]!==g){ g = c[1]; h += `<h4>${esc(CGROUP[g])}</h4>`; }
    h += `<a href="#/c/${encodeURIComponent(c[0])}"><span>${esc(c[2])}</span><span class="n">${c[5]}</span></a>`;
  }
  $('#clist').innerHTML = h;
}
function showClass(id){
  const c = CLS.get(id);
  if (!c){ $('#view').innerHTML = `<div class="card">No class “${esc(id)}”.</div>`; return; }
  curLemma = null;
  const ids = []; for (const [lid, v] of Object.entries(IDX.cls)) if (v.includes(id)) ids.push(lid);
  const rank = new Map([...LEMMA.keys()].map((k,i)=>[k,i])); ids.sort((a,b)=>rank.get(a)-rank.get(b));
  const parts = id.split('/').filter(p=>CLS.has(p) && p!==id);
  let h = `<div class="card"><h1 class="lemma"><span>${esc(c[2])}</span></h1>`;
  if (c[3]) h += `<p class="formula">${esc(c[3])} <span class="note">present · perfect · future</span></p>`;
  if (c[4]) h += `<p>${esc(c[4])}</p>`;
  if (id.includes('/')) h += `<p class="note">The stems fit each of these paradigms; the spelling cannot decide between them. ${parts.map(p=>`${clink(p, clabel(p))} <span class="formula">${esc(CLS.get(p)[3])}</span>`).join(' · ')}</p>`;
  h += `<p class="note">${ids.length} verbs. The class is read from the best-attested form of each stem in Hill’s lexicon (or, failing that, the first source that gives three stems); other sources may give the verb another class, shown in the table on its page. A verb with homonyms is listed under each of their classes.</p></div>`;
  h += `<div class="card results">` + ids.map(l=>{ const m = LEMMA.get(l); return `<div class="row"><a href="#/v/${encodeURIComponent(l)}"><b>${esc(l)}</b></a> <span class="bo tok-bo">${esc(W2BO[l]||'')}</span> <span>${esc(m?.gloss||'')}</span></div>`; }).join('') + '</div>';
  $('#view').innerHTML = h;
  document.title = c[2] + ' · Tibetan verbs · The Back Pile';
}

function paradigmTable(L, uni, hitKey){
  const rows = L.recs.filter(r => r.stems && Object.keys(r.stems).length);
  if (!rows.length) return '';
  let h = `<table class="para"><thead><tr><th>Source</th>${STEMS.map(s=>`<th>${s[1]}</th>`).join('')}<th>Class</th></tr></thead><tbody>`;
  for (const r of rows){
    const label = SRC[r.src].name + (r.hom?` ${r.hom}`:'') + (r.src==='cdtd'?` ${r.n}`: r.src==='coblin' && r.para ? ` ${r.para}` : r.src==='jacques' && r.conj ? ` conj. ${r.conj}`:'');
    h += `<tr><td class="src"><a href="#src-${r.src}">${esc(label)}</a></td>` +
      STEMS.map(([k])=>`<td>${(r.stems[k]||[]).map(f=>form(f,uni,hitKey)).join('') || '<span class="note">–</span>'}</td>`).join('') + `<td class="clscol">${recClass(r)}</td></tr>`;
  }
  return `<div class="scroll">${h}</tbody></table></div>`;
}

function detail(r, uni){
  const kv = (k,v) => v ? `<div class="k">${esc(k)}</div><div>${v}</div>` : '';
  switch(r.src){
    case 'verbinator':
      return `<div class="rec"><div class="vkv">${r.lines.filter(l=>l[1]).map(([k,v])=>kv(k||'—', toks(v,uni))).join('')}</div></div>`;
    case 'hopkins':
      return `<div class="rec"><div class="vkv">${kv('Order in source','future · present · past · imperative')}${kv('Listed under', r.hws.map(h=>toks('{{'+h+'}}',uni)).join(' · '))}</div></div>`;
    case 'btc': case 'dagyig':
      return `<div class="rec">${trTag(r.tr)}<div class="botext">${esc(r.text_bo||'')}</div></div>`;
    case 'negi': case 'bialek':
      return `<div class="rec">${trTag(r.tr)}<div>${toks(r.text||'',uni)}</div></div>`;
    case 'cdtd': {
      let h = `<div class="rec"><div class="vkv">${kv('Entry', `No. ${r.n}, p. ${r.page}`)}${kv('Headword', esc(r.head))}${kv('Transitivity', trTag(r.tr))}${kv('Gloss', esc(r.gloss))}${kv('cf.', (r.cf||[]).map(esc).join('; '))}</div>`;
      if (r.dial && r.dial.length){
        h += `<table class="dial" style="margin-top:10px"><tbody>`;
        let last='';
        for (const d of r.dial){
          const codes = d.d.map(c=>{const x=DIAL[c]; return x?`<abbr title="${esc(x.name)} (${esc(x.area)})">${esc(c)}</abbr>`:esc(c);}).join(', ');
          h += `<tr><td class="g">${d.g!==last?`<abbr title="${esc(GROUPS[d.g]||'')}">${d.g}</abbr>`:''}</td><td class="d">${codes}</td><td class="ipa">${esc(d.f)}</td></tr>`;
          last=d.g;
        }
        h += `</tbody></table><p class="note">Dialect forms only; CDTD’s glosses and quoted dictionary citations are not reproduced. Codes like cEA / ncA are CDTD’s verb classes; see <a href="#" data-open="srcs">Sources</a> or the CDTD short guide, p. 118.</p>`;
      }
      return h + '</div>';
    }
    case 'coblin':
      return `<div class="rec"><div class="vkv">${kv('Paradigm', esc(r.para||''))}${kv('Status', esc(r.reg||''))}${kv('Stem', esc(r.stem))}${kv('Gloss', esc(r.gloss))}${kv('Exceptional features', esc(r.note))}</div></div>`;
    case 'jacques':
      return `<div class="rec"><div class="vkv">${kv('Table', esc(r.table)+', p. '+r.page)}${kv('Conjugation', esc(r.conj||''))}${kv('Gloss', esc(r.gloss))}${kv('Note', esc(r.note||''))}</div></div>`;
    case 'lim':
      return `<div class="rec"><div class="vkv">${kv('Headword', toks('{{'+r.hw+'}}',uni))}</div>${r.lines.map(l=>`<div>${toks(l,uni)}</div>`).join('')}</div>`;
  }
  return '';
}

async function showLemma(id, hitKey, others){
  const meta = LEMMA.get(id);
  if (!meta){ $('#view').innerHTML = `<div class="card">No entry “${esc(id)}”.</div>`; return; }
  $('#view').innerHTML = '<p class="loading">Loading…</p>';
  const {L, uni} = await getLemma(id);
  curLemma = id; if (meta.root!==browseRoot || $('#browse').open) renderBrowse(meta.root);
  const bo = boOf(id, uni);
  let h = '';
  if (hitKey && hitKey !== id){
    const roles = (IDX.index[hitKey]||{})[id];
    if (roles) h += `<div class="found"><b>${esc(hitKey)}</b> → ${roleSummary(roles)}</div>`;
  }
  if (others && others.length)
    h += `<p class="note">Also found as: ${others.map(o=>`<a href="#/v/${encodeURIComponent(o.id)}/${encodeURIComponent(hitKey)}">${esc(o.id)}</a> (${roleSummary(o.roles).replace(/<[^>]+>/g,'')})`).join('; ')}</p>`;
  h += `<div class="card"><h1 class="lemma"><span>${esc(id)}</span>${bo?`<span class="bo">${esc(bo)}</span>`:''}</h1>${meta.gloss?`<p class="gloss">${esc(meta.gloss)}</p>`:''}${classLine(L)}`;
  h += `<div style="margin-top:14px">${paradigmTable(L, uni, hitKey||id)}</div></div>`;
  if (L.xrefs && L.xrefs.length){
    h += `<h2>Cross-references</h2><div class="card">${L.xrefs.map(x=>`<div>${SRC[x.src].name}: ${toks('{{'+x.from+'}}',uni)} — ${esc(x.type)} ${toks('{{'+x.to+'}}',uni)}</div>`).join('')}</div>`;
  }
  h += '<h2>Source entries</h2>';
  for (const s of ORDER){
    const rs = L.recs.filter(r=>r.src===s);
    if (!rs.length) continue;
    h += `<details class="src" id="src-${s}" open><summary>${esc(SRC[s].full)} <span class="note">${rs.length>1?rs.length+' entries':''}</span></summary><div class="body">${rs.map(r=>detail(r,uni)).join('')}</div></details>`;
  }
  $('#view').innerHTML = h;
  document.title = id + ' · Tibetan verbs · The Back Pile';
}

async function showQuery(q){
  $('#q').value = q;
  const {key, hits} = lookup(q);
  if (hits){
    const ids = Object.keys(hits);
    ids.sort((a,b)=> (b===key)-(a===key) || hits[b].length-hits[a].length);
    // open the clearly best verb directly; list the others above it
    const strong = id => new Set(hits[id].map(r=>r.split('|')[1])).size;
    if (ids.length === 1 || (strong(ids[0]) >= 3 && ids.slice(1).every(id=>strong(id) <= 1)))
      return showLemma(ids[0], key, ids.slice(1).map(id=>({id, roles:hits[id]})));
    let h = `<div class="card results"><p class="note">“${esc(key)}” occurs in ${ids.length} verbs:</p>`;
    for (const id of ids){
      const m = LEMMA.get(id);
      h += `<div class="row"><a href="#/v/${encodeURIComponent(id)}/${encodeURIComponent(key)}"><b>${esc(id)}</b></a> <span class="bo tok-bo">${esc(W2BO[id]||'')}</span> <span>${esc(m?.gloss||'')}</span><span class="r">${roleSummary(hits[id])}</span></div>`;
    }
    $('#view').innerHTML = h + '</div>';
    return;
  }
  const g = isBo(q) ? [] : glossSearch(q.trim());
  const near = key ? prefixKeys(key, 20) : [];
  let h = `<div class="card"><p>No verb form <b>${esc(key||q)}</b> found.</p>`;
  if (near.length) h += `<p class="note">Forms starting with “${esc(key)}”: ${near.map(k=>`<a href="#/q/${encodeURIComponent(k)}">${esc(k)}</a>`).join(', ')}</p>`;
  h += '</div>';
  if (g.length){
    h += `<div class="card results"><p class="note">Glosses containing “${esc(q)}” (${g.length}${g.length===200?'+':''}):</p>` +
      g.map(m=>`<div class="row"><a href="#/v/${encodeURIComponent(m.id)}"><b>${esc(m.id)}</b></a> <span class="bo tok-bo">${esc(W2BO[m.id]||'')}</span> <span>${esc(m.gloss)}</span></div>`).join('') + '</div>';
  }
  $('#view').innerHTML = h;
}

/* ---------- browse + sources: panels in the left column ---------- */
let browseRoot = 0, curLemma = null;
function renderBrowse(root){
  if (root!=null && root!=='') browseRoot = +root;
  $('#letters').innerHTML = ROOTS.map((c,i)=>`<button type="button" data-root="${i}" class="${i===browseRoot?'on':''}" title="${i+1}">${c}</button>`).join('');
  let h = '';
  for (const m of LEMMA.values()) if (m.root===browseRoot)
    h += `<a href="#/v/${encodeURIComponent(m.id)}"${m.id===curLemma?' aria-current="true"':''} title="${esc(m.gloss||'')}">${esc(m.id)} <span class="tok-bo">${esc(W2BO[m.id]||'')}</span></a>`;
  $('#vlist').innerHTML = h || '<p class="muted">No verbs.</p>';
  const cur = $('#vlist [aria-current]'); if (cur && $('#browse').open) cur.scrollIntoView({block:'nearest'});
}
$('#letters').addEventListener('click', e=>{ const b=e.target.closest('button[data-root]'); if (b) renderBrowse(b.dataset.root); });
let srcsLoaded = false;
async function loadSources(){
  if (srcsLoaded) return; srcsLoaded = true;
  try { $('#srcsBody').innerHTML = await fetch('data/verbs-sources.html').then(r=>r.text()); }
  catch(e){ srcsLoaded = false; $('#srcsBody').innerHTML = '<p>Could not load the sources.</p>'; }
}
$('#srcs').addEventListener('toggle', ()=>{ if ($('#srcs').open) loadSources(); });
function openPanel(id){
  const d = $('#'+id); d.open = true;
  if (id==='srcs') loadSources();
  d.scrollIntoView({block:'start', behavior:'smooth'});
}
document.addEventListener('click', e=>{ const a=e.target.closest('[data-open]'); if (a){ e.preventDefault(); openPanel(a.dataset.open); } });

function showHome(){
  const n = LEMMA.size, k = KEYS.length;
  curLemma = null;
  $('#view').innerHTML = `<div class="card"><p>Search ${n.toLocaleString()} verbs by any of ${k.toLocaleString()} attested stem forms. Type a form in Wylie (<a href="#/q/bklags">bklags</a>, <a href="#/q/btang">btang</a>, <a href="#/q/'khrud">'khrud</a>, <a href="#/q/zos">zos</a>) or Tibetan script (<a href="#/q/${encodeURIComponent('བསྒྲུབས')}">བསྒྲུབས</a>), or an English word to search the glosses.</p>
  <p class="note">Each verb page gathers the four stems from every source, with Tibetan script, source sigla, CDTD dialect forms and the full source entries. Turn on <b>Lhasa homophones</b> to find forms that sound like a Wylie syllable (<a href="#/h/cod">cod</a>). <a href="#" data-open="browse">Browse by root letter</a>, <a href="#" data-open="byclass">by conjugation class</a> and <a href="#" data-open="srcs">Sources</a> are in the left column.</p></div>`;
  document.title = 'Tibetan verbs · The Back Pile';
}

function route(){
  let h = location.hash.replace(/^#\/?/,'');
  try { h = decodeURIComponent(h); } catch (e) { h = ''; }   // a malformed % escape: show the start page
  $('#sugg').hidden = true;
  const [p, a, b] = (()=>{ const i=h.indexOf('/'); if(i<0) return [h]; const rest=h.slice(i+1); const j=rest.indexOf('/'); return j<0?[h.slice(0,i),rest]:[h.slice(0,i),rest.slice(0,j),rest.slice(j+1)]; })();
  if (p==='v') return showLemma(a, b ? norm(b) : null);
  if (p==='q') return showQuery(a);
  if (p==='c') return showClass(b!=null ? a+'/'+b : a);
  if (p==='h'){ if(!$('#optHomo').checked){ $('#optHomo').checked=true; applyHomo(); } return showHomo(a); }
  if (p==='browse'){ renderBrowse(a); openPanel('browse'); }
  if (p==='about') openPanel('srcs');
  showHome();
}


/* ---------- homophone search (approximate Lhasa, Wylie input) ---------- */
// JS port of tools/lhasa.py
const LH_CONS = ['tsh','ts','dz','kh','ng','ch','ny','th','ph','zh','sh','k','g','c','j','t','d','n','p','b','m','w','z',"'",'y','r','l','s','h'];
const LH_VOW = new Set(['a','e','i','o','u']);
const CAN = {y:new Set(['k','kh','g','p','ph','b','m','h']), r:new Set(['k','kh','g','t','th','d','p','ph','b','m','s','h','n','sh','r']), l:new Set(['k','g','b','r','s','z'])};
const VOICELESS = new Set(['k','kh','c','ch','t','th','p','ph','ts','tsh','sh','s','h']);
const SONOR = new Set(['ng','ny','n','m','w','y','r','l',"'"]);
function lhTok(s){
  const t=[]; let i=0;
  while(i<s.length){
    if (s[i]==='.'){ t.push('.'); i++; continue; }
    if (LH_VOW.has(s[i])){ t.push(s[i]); i++; continue; }
    const c = LH_CONS.find(c=>s.startsWith(c,i)); if (!c) return null;
    t.push(c); i+=c.length;
  }
  return t;
}
function lhParse(syl){
  if (!/^[a-z'.]+$/.test(syl)) return null;
  const t = lhTok(syl); if (!t) return null;
  const vi = t.findIndex(x=>LH_VOW.has(x)); if (vi<0) return null;
  let pre = t.slice(0,vi); const post = t.slice(vi+1).filter(x=>x!=='.');
  if (post.some(x=>LH_VOW.has(x)) || post.length>2) return null;
  const dot = pre.includes('.'); pre = pre.filter(x=>x!=='.');
  let P=null,S=null,R=null,sub=null,lh=false;
  const can=(r,s)=> s==='w' || (CAN[s] && CAN[s].has(r));
  const sj = x => ['y','r','l','w'].includes(x);
  let c = pre.slice();
  if (c.length>=2 && c[c.length-1]==='h' && c[c.length-2]==='l') c = c.slice(0,-2).concat(['lh']);
  const n=c.length;
  if (!n) R='a';
  else if (n===1) R=c[0];
  else if (n===2){
    if (sj(c[1]) && can(c[0],c[1]) && !dot){ R=c[0]; sub=c[1]; }
    else if (['r','l','s'].includes(c[0]) && c[0]!==c[1]){ S=c[0]; R=c[1]; }
    else { P=c[0]; R=c[1]; }
  } else if (n===3){
    if (sj(c[2]) && can(c[1],c[2])){ R=c[1]; sub=c[2]; if (['r','l','s'].includes(c[0])) S=c[0]; else P=c[0]; }
    else { P=c[0]; S=c[1]; R=c[2]; }
  } else if (n===4){ [P,S,R,sub]=c; }
  else return null;
  if (R==='lh'){ R='l'; lh=true; }
  return {P,S,R,sub,lh,v:t[vi],s1:post[0]||'',s2:post[1]||''};
}
function lhOnset(p){
  const {P,S,R,sub}=p; let on=null, extra=[];
  if (R==='a'||R==="'") on="'";
  else if (sub==='y'){ if (['k','kh','p','ph'].includes(R)) on='c'; else if (['g','b'].includes(R)) on='j'; else if (R==='m') on='ny'; else if (R==='h'){on='h';extra=['sh'];} }
  else if (sub==='r'){
    if (['k','kh','t','th','p','ph'].includes(R)) on='tr'; else if (['g','d','b'].includes(R)) on='dr'; else if (R==='s') on='s';
    else if (R==='h'){ on='sh'; extra=['h','r','tr']; } else if (R==='m') on='m'; else if (R==='n') on='n'; else if (R==='sh') on='sh'; else on='r';
  }
  else if (sub==='l'){ on = R==='z'?'d':'l'; if (R==='z') extra=['l']; }
  else if (P==='d' && R==='b' && !S){ on='w'; extra=['b']; }
  else on = {k:'k',kh:'k',g:'g',ng:'ng',c:'c',ch:'c',j:'j',ny:'ny',t:'t',th:'t',d:'d',n:'n',p:'p',ph:'p',b:'b',m:'m',ts:'ts',tsh:'ts',dz:'dz',w:'w',zh:'sh',z:'z',y:'y',r:'r',l:'l',sh:'sh',s:'s',h:'h'}[R];
  if (P==='d' && R==='b' && sub==='y'){ on='y'; extra=['j']; }
  if (p.lh) on='l';
  let tone='L';
  if (p.lh || VOICELESS.has(R) || R==='a' || (sub==='r' && ['k','kh','t','th','p','ph','s','h'].includes(R)) || (sub==='y' && ['k','kh','p','ph'].includes(R)) || (sub==='l' && ['k','r','s'].includes(R))) tone='H';
  else if (SONOR.has(R) && (P||S) && R!=="'") tone='H';
  if (on==='w' && P==='d') tone='L';
  return {on, extra, tone};
}
const FRONTV = {a:'ɛ',o:'ö',u:'ü',e:'e',i:'i'};
function lhasa(w){
  const p = lhParse(w); if (!p) return null;
  const o = lhOnset(p); if (!o.on) return null;
  const v = ['d','n','l','s'].includes(p.s1) ? FRONTV[p.v] : p.v;
  const coda = {g:'k',ng:'ng',d:'d',n:'n',b:'p',m:'m',"'":'',r:'r',l:'l',s:'s','':''}[p.s1];
  if (coda===undefined) return null;
  return {ons:[o.on,...o.extra], v, coda, tone:o.tone};
}
// matching
const H_PAIRS = [['k','g'],['c','j'],['t','d'],['p','b'],['ts','dz'],['s','z'],['tr','dr']];
const PAIR = {}; for (const [a,b] of H_PAIRS){ PAIR[a]=b; PAIR[b]=a; }
const CODA_GRP = {k:'ʔ',d:'ʔ',ng:'N',n:'N','':'O',l:'O',s:'O',r:'R',p:'p',m:'m'};
const VNEAR = {o:'ö','ö':'o',u:'ü','ü':'u',a:'ɛ','ɛ':'a'};
function hDist(q, f, opt){
  // onset
  let d=0;
  const qo=q.ons[0], fons=f.ons;
  if (fons[0]===qo || (fons.includes(qo) && fons[0]!==qo && (d+=1))) {}
  else if (opt.voice && fons.some(o=>PAIR[qo]===o)) d+=1;
  else if (opt.voice && q.ons.slice(1).some(o=>fons.includes(o))) d+=1;
  else return -1;
  // vowel
  if (q.v!==f.v){
    if (opt.vowel && (VNEAR[q.v]===f.v || (q.v==='e'&&f.v==='ɛ') || (q.v==='ɛ'&&f.v==='e'))) d+=1;
    else return -1;
  }
  // coda
  const gq=CODA_GRP[q.coda], gf=CODA_GRP[f.coda];
  if (gq!==gf){
    const loose = (gq==='O'&&(gf==='R'||gf==='ʔ')) || (gf==='O'&&(gq==='R'||gq==='ʔ'));
    if (opt.coda && loose) d+=1; else return -1;
  }
  return d;
}
const IPA_ON = {k:'k',g:'g',ng:'ŋ',c:'tɕ',j:'dʑ',ny:'ɲ',t:'t',d:'d',n:'n',p:'p',b:'b',m:'m',ts:'ts',dz:'dz',s:'s',z:'z',sh:'ɕ',y:'j',l:'l',r:'r',h:'h',w:'w',"'":'',tr:'ʈʂ',dr:'ɖʐ'};
function showHomo(q){
  $('#q').value = q;
  let w = q.trim();
  if (isBo(w)) w = BO2W[normBo(w)] || '';
  w = w.toLowerCase().replace(/[’‘ʼʾ`´]/g,"'").replace(/\s+/g,'');
  const r = w && lhasa(w);
  if (!r){ $('#view').innerHTML = `<div class="card">“${esc(q)}” is not a single Wylie syllable I can read. <span class="note">Type one syllable in Wylie, e.g. cod, gcod, kyab, sgrub, bstan.</span></div>`; return; }
  const opt = {voice:$('#optTone').checked, vowel:$('#optVow').checked, coda:$('#optCoda').checked};
  const tiers = [new Map(), new Map(), new Map(), new Map()];
  let nForms=0;
  for (const [k, ph] of Object.entries(IDX.ph)){
    const [onS, v, c, disp] = ph.split('|');
    const f = {ons:onS.split('/'), v, coda:c};
    const d = hDist(r, f, opt); if (d<0 || d>3) continue;
    nForms++;
    for (const [lid, roles] of Object.entries(IDX.index[k]||{})){
      const rs = [...new Set(roles.map(x=>x.split('|')[0]).filter(x=>x!=='see'))];
      if (!rs.length) continue;
      const T = tiers[d];
      if (!T.has(lid)) T.set(lid, []);
      T.get(lid).push({k, disp, rs, n:new Set(roles.map(x=>x.split('|')[1])).size});
    }
  }
  // a verb appears only in its closest tier
  for (let d=1; d<tiers.length; d++) for (const lid of [...tiers[d].keys()]) if (tiers.slice(0,d).some(T=>T.has(lid))) tiers[d].delete(lid);
  const order = ['pres','past','fut','imp','hw'];
  const rowsOf = T => [...T.entries()].map(([lid, fs])=>{
    fs.sort((a,b)=>Math.min(...a.rs.map(x=>order.indexOf(x)))-Math.min(...b.rs.map(x=>order.indexOf(x))) || b.n-a.n);
    return {lid, fs, score:Math.max(...fs.map(f=>f.n)) + (fs.some(f=>f.rs.includes('pres'))?100:0)};
  }).sort((a,b)=>b.score-a.score || a.lid.localeCompare(b.lid));
  const rowHtml = rr => {
    const m = LEMMA.get(rr.lid);
    return `<div class="row"><div class="lem"><a href="#/v/${encodeURIComponent(rr.lid)}"><b>${esc(rr.lid)}</b></a> <span class="tok-bo">${esc(W2BO[rr.lid]||'')}</span><span class="g">${esc((m&&m.gloss)||'')}</span></div><div>` +
      rr.fs.map(f=>`<a class="chip" href="#/v/${encodeURIComponent(rr.lid)}/${encodeURIComponent(f.k)}"><b>${esc(f.k)}</b><span class="tok-bo">${esc(W2BO[f.k]||'')}</span><span class="ipa">${esc(f.disp)}</span><span class="role">${f.rs.map(x=>ROLE[x]||x).join(', ')}</span></a>`).join('') + '</div></div>';
  };
  const rd = (IPA_ON[r.ons[0]]||'') + ({a:'a',e:'e',i:'i',o:'o',u:'u','ɛ':'ɛ','ö':'ø','ü':'y'}[r.v]) + ({k:'ʔ',d:'ʔ',ng:'̃',n:'̃',p:'p',m:'m',r:'(r)',l:'ː',s:'',' ':''}[r.coda]||'') + (r.tone==='H'?'˥':'˩');
  let h = `<div class="card hres"><p class="parsed"><b>${esc(w)}</b> ${W2BO[w]?`<span class="tok-bo">${esc(W2BO[w])}</span>`:''} ≈ <span class="ipa">${esc(rd)}</span> · onset class <b>${esc(r.ons[0])}</b>, vowel <b>${esc(r.v)}</b>, coda <b>${esc(r.coda||'∅')}</b></p>
    <p class="note">${nForms} matching forms. Readings are approximate Lhasa (˥ high, ˩ low tone).</p>`;
  const titles = ['Same sound', 'One difference', 'Two differences', 'Three differences'];
  const hints = ['', '(tone/voicing, vowel fronting, or coda r / glottal vs open)', '', ''];
  tiers.forEach((T,d)=>{
    if (!T.size) return;
    h += `<h2>${titles[d]} <span class="note">${T.size} verbs ${hints[d]}</span></h2>` + rowsOf(T).map(rowHtml).join('');
  });
  if (!tiers.some(T=>T.size)) h += '<p>No verb forms sound like this.</p>';
  $('#view').innerHTML = h + '</div>';
  document.title = w + ' (homophones) · Tibetan verbs · The Back Pile';
}
function applyHomo(){
  const on = $('#optHomo').checked;
  document.body.classList.toggle('homo-on', on);
  $('#optToneL').hidden = !on;
  $('#q').placeholder = on ? 'One Wylie syllable: cod, kyab…' : 'bklags, btang, བཀླགས…';
  $('#hint').textContent = on ? 'Finds every verb form spelled differently that would sound the same in Lhasa Tibetan (cod → gcod, dpyod, spyod…).' : 'Any stem works (present, past, future, imperative). English words search the glosses.';
}

/* ---------- suggestions ---------- */
let sel = -1;
function suggest(){
  const v = $('#q').value; const ul = $('#sugg');
  if (!v.trim() || !IDX || $('#optHomo').checked){ ul.hidden = true; return; }
  const k = resolveKey(v);
  let keys = [];
  if (isBo(v)){ const b = normBo(v); keys = Object.keys(BO2W).filter(x=>x.startsWith(b)).slice(0,12).map(x=>BO2W[x]); }
  else if (k) keys = prefixKeys(k, 12);
  if (!keys.length){ ul.hidden = true; return; }
  sel = -1;
  ul.innerHTML = keys.map(key=>{
    const lem = Object.keys(IDX.index[key]||{});
    const roles = [...new Set(lem.flatMap(l=>IDX.index[key][l].map(r=>ROLE[r.split('|')[0]])))].join(', ');
    return `<li data-k="${esc(key)}"><span class="k">${esc(key)}</span><span class="tok-bo">${esc(W2BO[key]||'')}</span><span class="r">${roles} → ${lem.slice(0,3).map(esc).join(', ')}${lem.length>3?'…':''}</span></li>`;
  }).join('');
  ul.hidden = false;
}
$('#q').addEventListener('input', suggest);
$('#q').addEventListener('keydown', e=>{
  const items = [...$('#sugg').querySelectorAll('li')];
  if ($('#sugg').hidden || !items.length) return;
  if (e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault(); sel = (sel + (e.key==='ArrowDown'?1:-1) + items.length) % items.length;
    items.forEach((li,i)=>li.classList.toggle('on', i===sel));
  } else if (e.key==='Enter' && sel>=0){ e.preventDefault(); go(items[sel].dataset.k); }
  else if (e.key==='Escape') $('#sugg').hidden = true;
});
$('#sugg').addEventListener('mousedown', e=>{ const li=e.target.closest('li'); if(li){ e.preventDefault(); go(li.dataset.k); } });
$('#q').addEventListener('blur', ()=>setTimeout(()=>$('#sugg').hidden=true,150));
function go(q){ location.hash = ($('#optHomo').checked ? '#/h/' : '#/q/') + encodeURIComponent(q); }
$('#sform').addEventListener('submit', e=>{ e.preventDefault(); const v=$('#q').value.trim(); if(v) go(v); });
$('#optBo').addEventListener('change', ()=>{ try { localStorage.setItem('tv-bo', $('#optBo').checked?'1':'0'); } catch(e) {} applyBo(); });
$('#optHomo').addEventListener('change', ()=>{ applyHomo(); const v=$('#q').value.trim(); if (v) go(v); });
for (const id of ['#optTone','#optVow','#optCoda']) $(id).addEventListener('change', ()=>{ const v=$('#q').value.trim(); if (v && $('#optHomo').checked) showHomo(v); });
window.addEventListener('hashchange', route);
init().catch(() => { $('#view').innerHTML = '<p class="muted">Could not load the data. Reload the page to try again.</p>'; });

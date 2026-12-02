/* Side C: Tibetic languages map (c/tibetic.html). Data: data/tibetic.json, built from Maps 4 and 7 of Tournadre & Suzuki 2023
   and their indexes, with language-level Glottolog 5.4 entries where a group, dialect or unit matches one. The minority-languages view lays
   Map X.1 of the same book over it, grouped by language family as marked by hand. */
"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const NS='http://www.w3.org/2000/svg';
const tc=s=>s&&s===s.toUpperCase()?s.toLowerCase().replace(/(^|[\s\-(])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()).replace(/\bAnd\b/g,'and'):s;
const svg=$('#map'), wrap=$('#mapwrap'), panel=$('#panel'), tip=$('#tip');
let W=1,H=1, view={x:0,y:0,w:1,h:1}, mode='L', sel=null;
const L=new Map(), A=new Map(), X=new Map(), N=new Map(), B=new Map(), ADM=[], DIAL={}, GROUP={}, NT={}, GL={}, XG={}, NG={}, BG={};
const M=k=>k==='L'?L:k==='A'?A:k==='N'?N:k==='B'?B:X;
const OG=k=>k==='N'?NG:k==='B'?BG:XG;   // an overlay view's groups
const isOv=k=>k==='X'||k==='N'||k==='B';   // overlay views, drawn over the greyed-out languages map
const ovFill=r=>r.fill||XG[r.group].colour;   // layer letter (or the first letter of an id) -> its regions
const SECT=['Central section','South-Eastern section','North-Eastern section','Eastern section','North-Western section','Western section','South-Western section','Southern section'];
const sectColour={};

fetch('data/tibetic.json?v=4').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(init).catch(e=>{
  $('#status').textContent='The map data could not be loaded ('+e.message+'). Reload the page to try again.';
});

function init(recs){
  for(const r of recs){
    if(r.t==='meta'){W=r.w;H=r.h}
    else if(r.t==='L')L.set(r.id,r); else if(r.t==='A')A.set(r.id,r);
    else if(r.t==='adm'){r.name=r.name.replace(/\s*\/[^/]+\/\s*$/,'');r.province=tc(r.province);if(r.level!=='county/district'&&r.level!=='prefecture')r.name=tc(r.name);ADM[r.i]=r} else if(r.t==='dial')DIAL[r.code]=r;
    else if(r.t==='group')GROUP[r.no]=r; else if(r.t==='nt')NT[r.code]=r; else if(r.t==='glang')GL[r.code]=r;
    else if(r.t==='X')X.set(r.id,r); else if(r.t==='xgroup')XG[r.name]=r;
    else if(r.t==='N')N.set(r.id,r); else if(r.t==='ngroup')NG[r.name]=r;
    else if(r.t==='B')B.set(r.id,r); else if(r.t==='bgroup')BG[r.name]=r;
  }
  for(const r of L.values()) r.rings=null;
  // representative colour per section = fill of its largest plain dialect area
  for(const r of [...L.values()].filter(r=>r.kind==='dialect').sort((a,b)=>a.area-b.area)){
    sectColour[GROUP[DIAL[r.tib[0]].group].section]=r.fill;
  }
  draw(); buildSearch();
  $('#status').remove();
  fit(false);
  const start=[...L.values()].find(r=>r.kind==='dialect'&&r.tib[0]==='5.3');
  route(); if(isOv(mode))frameAll(M(mode)); if(!sel&&start&&mode==='L') select('L',[start.id],[start.lp[0],start.lp[1]],false); else if(!sel) render();
  addEventListener('hashchange',route); addEventListener('resize',()=>fit(false,true));
}

/* ---------- drawing ---------- */
function el(tag,attrs,parent){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e}
function lingFill(r){
  if(r.kind==='uninhabited')return 'var(--tm-void)';
  if(r.kind.startsWith('nontibetic')||r.kind.startsWith('tibetospheric'))return 'var(--tm-nt)';
  return r.fill;
}
function draw(){
  const gL=$('#layerL'), gA=$('#layerA'), gT=$('#labels');
  const big=[...L.values()].sort((a,b)=>b.area-a.area);
  for(const r of big){
    el('path',{d:r.d,'fill-rule':'evenodd',fill:lingFill(r),class:'reg','data-id':r.id},gL);
    if(r.kind==='enclave'||r.kind.startsWith('tibetospheric')) el('path',{d:r.d,'fill-rule':'evenodd',fill:'url(#dots)',class:'ov'},gL);
    if(r.kind==='mixed') el('path',{d:r.d,'fill-rule':'evenodd',fill:'url(#stripes)',class:'ov'},gL);
  }
  for(const r of [...A.values()].sort((a,b)=>b.area-a.area)){
    el('path',{d:r.d,'fill-rule':'evenodd',fill:r.adm==null?'var(--tm-nt)':r.fill,class:'reg','data-id':r.id},gA);
  }
  for(const r of L.values()){
    const t=mapLabel(r); if(!t)continue;
    const plain=r.kind==='dialect'||r.kind==='mixed'||r.kind==='enclave'||r.kind==='group';
    r.lab=el('text',{x:r.lp[0],y:r.lp[1],class:plain?'c':'n','data-layer':'L'},gT); r.lab.textContent=t; r.labLen=t.length;
  }
  for(const r of A.values()){
    if(r.adm==null)continue;
    const t=shortName(ADM[r.adm].name);
    r.lab=el('text',{x:r.lp[0],y:r.lp[1],class:'c','data-layer':'A'},gT); r.lab.textContent=t; r.labLen=t.length;
  }
  // minority languages of the Eastern Tibetosphere (Map X.1), coloured by language group
  const gX=$('#layerX');
  for(const r of [...X.values()].sort((a,b)=>b.area-a.area)){
    el('path',{d:r.d,'fill-rule':'evenodd',fill:XG[r.group].colour,class:'reg xr','data-id':r.id},gX);
    r.lab=el('text',{x:r.lp[0],y:r.lp[1],class:'c','data-layer':'X'},gT); r.lab.textContent=r.no; r.labLen=String(r.no).length;
  }
  // Sino-Tibetan languages of Nepal: the most spoken mother tongue per municipality (2021 census)
  const gN=$('#layerN');
  for(const r of [...N.values()].sort((a,b)=>b.area-a.area)){
    el('path',{d:r.d,'fill-rule':'evenodd',fill:r.fill,class:'reg xr','data-id':r.id},gN);
    if(r.hat) el('path',{d:r.d,'fill-rule':'evenodd',fill:'url(#stripes)',class:'ov'},gN);
    r.lab=el('text',{x:r.lp[0],y:r.lp[1],class:'c','data-layer':'N'},gT); r.lab.textContent=r.no; r.labLen=String(r.no).length;
  }
  // languages of Bhutan (Nepali left out); labelled by name
  const gB=$('#layerB');
  for(const r of [...B.values()].sort((a,b)=>b.area-a.area)){
    el('path',{d:r.d,'fill-rule':'evenodd',fill:r.fill,class:'reg xr','data-id':r.id},gB);
    r.lab=el('text',{x:r.lp[0],y:r.lp[1],class:'c','data-layer':'B'},gT); r.lab.textContent=r.name; r.labLen=r.name.length; r.byName=true;
  }
}
const shortName=n=>n.replace(/\s+((Tibetan|Hui|Tu|Salar|Mongolian|Mongol|Lisu|Naxi|Yughur|Trung|Yi|Qiang|Nung|and)\s+)*(Autonomous\s+)?(County|District|City|Prefecture|Special zone|Town|county)$/,'')||n;
function mapLabel(r){
  if(r.kind==='uninhabited'||r.kind.endsWith('_unlab'))return '';
  if(r.kind==='group')return '';
  if(r.kind==='tibetospheric')return r.non.join(' ');
  return r.codes[0]||'';
}

/* ---------- view (pan / zoom) ---------- */
const scale=()=>wrap.clientWidth/view.w;
function setView(v){
  const asp=wrap.clientHeight/wrap.clientWidth;
  const maxW=Math.max(W,H/asp)*1.08, minW=W/45;
  v.w=Math.min(maxW,Math.max(minW,v.w)); v.h=v.w*asp;
  v.x=Math.min(W-v.w*0.15,Math.max(-v.w*0.85,v.x)); v.y=Math.min(H-v.h*0.15,Math.max(-v.h*0.85,v.y));
  view=v; svg.setAttribute('viewBox',`${v.x} ${v.y} ${v.w} ${v.h}`); queueLabels();
}
function fit(_,keepCentre){
  const asp=wrap.clientHeight/wrap.clientWidth;
  if(keepCentre){const cx=view.x+view.w/2,cy=view.y+view.h/2;const w=view.w;setView({x:cx-w/2,y:cy-w*asp/2,w});return}
  const w=Math.max(W,H/asp)*1.02; setView({x:(W-w)/2,y:(H-w*asp)/2,w});
}
function zoomAt(f,cx,cy){
  const r=wrap.getBoundingClientRect(); cx=cx??r.left+r.width/2; cy=cy??r.top+r.height/2;
  const px=view.x+(cx-r.left)/r.width*view.w, py=view.y+(cy-r.top)/r.height*view.h;
  const w=view.w*f; const k=w/view.w;
  setView({x:px-(px-view.x)*k,y:py-(py-view.y)*k,w});
}
function frame(bb){
  const asp=wrap.clientHeight/wrap.clientWidth, pad=2.6;
  let w=Math.max((bb[2]-bb[0])*pad,(bb[3]-bb[1])*pad/asp,W/9);
  setView({x:(bb[0]+bb[2])/2-w/2,y:(bb[1]+bb[3])/2-w*asp/2,w});
}
function frameAll(map){let bb=[1e9,1e9,-1e9,-1e9];for(const r of map.values())bb=[Math.min(bb[0],r.bb[0]),Math.min(bb[1],r.bb[1]),Math.max(bb[2],r.bb[2]),Math.max(bb[3],r.bb[3])];const asp=wrap.clientHeight/wrap.clientWidth,w=Math.max((bb[2]-bb[0])*1.12,(bb[3]-bb[1])*1.12/asp);setView({x:(bb[0]+bb[2])/2-w/2,y:(bb[1]+bb[3])/2-w*asp/2,w})}
let lq=0;
function queueLabels(){ if(!lq) lq=requestAnimationFrame(()=>{lq=0;updateLabels()}) }
function updateLabels(){
  const s=scale(), fs=11/s, g=$('#labels');
  g.setAttribute('font-size',fs); g.setAttribute('stroke-width',2.6/s);
  for(const [k,m] of [['L',L],['A',A],['X',X],['N',N],['B',B]]) for(const r of m.values()){
    if(!r.lab)continue;
    const on=k===mode && (isOv(k)&&!r.byName ? r.lp[2]*s>4.5 : r.lp[2]*s>Math.max(7.5,r.labLen*3.5));
    r.lab.style.display=on?'':'none';
  }
}
const ptrs=new Map(); let moved=0, pinch=0;
svg.addEventListener('pointerdown',e=>{svg.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);if(ptrs.size===1)moved=0;svg.classList.add('drag');tip.hidden=true});
svg.addEventListener('pointermove',e=>{
  if(!ptrs.has(e.pointerId)){hover(e);return}
  const p=ptrs.get(e.pointerId), dx=e.clientX-p[0], dy=e.clientY-p[1];
  if(ptrs.size===1){moved+=Math.abs(dx)+Math.abs(dy); const k=view.w/wrap.clientWidth; setView({x:view.x-dx*k,y:view.y-dy*k,w:view.w})}
  ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptrs.size===2){const [a,b]=[...ptrs.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoomAt(pinch/d,(a[0]+b[0])/2,(a[1]+b[1])/2);pinch=d;moved=99}
});
function endPtr(e){
  const had=ptrs.has(e.pointerId); ptrs.delete(e.pointerId); if(ptrs.size<2)pinch=0; if(!ptrs.size)svg.classList.remove('drag');
  if(had&&e.type==='pointerup'&&moved<5&&!ptrs.size){
    const t=document.elementFromPoint(e.clientX,e.clientY); const id=t&&t.dataset&&t.dataset.id;
    if(id) select(id[0],[id],toMap(e.clientX,e.clientY),false);
  }
}
svg.addEventListener('pointerup',endPtr); svg.addEventListener('pointercancel',endPtr);
svg.addEventListener('pointerleave',()=>{tip.hidden=true});
svg.addEventListener('wheel',e=>{e.preventDefault();zoomAt(Math.exp(e.deltaY*0.0016),e.clientX,e.clientY)},{passive:false});
$('#zin').onclick=()=>zoomAt(1/1.5); $('#zout').onclick=()=>zoomAt(1.5); $('#zfit').onclick=()=>fit(false);
function toMap(cx,cy){const r=wrap.getBoundingClientRect();return [view.x+(cx-r.left)/r.width*view.w, view.y+(cy-r.top)/r.height*view.h]}
function hover(e){
  const id=e.target.dataset&&e.target.dataset.id; if(!id||e.pointerType==='touch'){tip.hidden=true;return}
  const r=wrap.getBoundingClientRect(); tip.textContent=title(id); tip.hidden=false;
  tip.style.left=Math.min(e.clientX-r.left,r.width-200)+'px'; tip.style.top=(e.clientY-r.top)+'px';
}

/* ---------- geometry lookup ---------- */
function rings(r){ if(!r.rings) r.rings=r.d.split('M').filter(Boolean).map(s=>s.replace('Z','').trim().split(' ').map(p=>p.split(',').map(Number))); return r.rings }
function contains(r,x,y){
  const b=r.bb; if(x<b[0]||x>b[2]||y<b[1]||y>b[3])return false; let inside=false;
  for(const ring of rings(r)) for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [xi,yi]=ring[i],[xj,yj]=ring[j]; if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
  } return inside;
}
function regionAt(map,pt){ if(!pt)return null; let best=null; for(const r of map.values()) if(contains(r,pt[0],pt[1])&&(!best||r.area<best.area))best=r; return best }

/* ---------- naming ---------- */
const dname=c=>DIAL[c]?`${c} ${DIAL[c].name}`:c;
function title(id){
  if(isOv(id[0])){const r=M(id[0]).get(id);return r.byName?r.name:`${r.no} ${r.name}`}
  if(id[0]==='A'){const r=A.get(id);return r.adm==null?'Outside the administrative index':ADM[r.adm].name}
  const r=L.get(id);
  switch(r.kind){
    case 'dialect': return dname(r.tib[0]);
    case 'mixed': return r.tib.map(dname).join(' + ');
    case 'enclave': return r.tib.map(dname).concat(r.non.map(c=>NT[c].name)).join(' + ');
    case 'tibetospheric': return [...new Set(r.non)].map(c=>NT[c].name).join(', ');
    case 'nontibetic': return [...new Set(r.non)].map(c=>NT[c].name).join(', ');
    case 'group': return `Group ${r.group} ${GROUP[r.group].name} (unnumbered area)`;
    case 'uninhabited': return 'Uninhabited';
    case 'tibetospheric_unlab': return 'Tibetospheric area (unlabelled)';
    default: return 'Non-Tibetic area (unlabelled)';
  }
}
function swatch(id){
  if(isOv(id[0]))return ovFill(M(id[0]).get(id));
  if(id[0]==='A'){const r=A.get(id);return r.adm==null?'var(--tm-nt)':r.fill}
  return lingFill(L.get(id));
}

/* ---------- selection + panel ---------- */
function select(layer,ids,pt,zoom){
  sel={layer,ids,pt}; if(layer!==mode)setMode(layer,true);
  const g=$('#sel'); g.textContent=''; const map=M(layer);
  ids.forEach((id,i)=>{const r=map.get(id); if(!r)return;
    if(i===0||ids.length>1){el('path',{d:r.d,class:'casing'},g);el('path',{d:r.d,class:'ring'},g)}});
  // dashed outline of the unit / area from the other layer under the clicked point
  const other=layer==='L'?A:L, o=pt?regionAt(other,pt):null; sel.other=o?o.id:null;
  if(o&&ids.length===1&&!isOv(layer)) el('path',{d:o.d,class:'also'},g);
  if(zoom){let bb=[1e9,1e9,-1e9,-1e9];ids.forEach(id=>{const b=map.get(id).bb;bb=[Math.min(bb[0],b[0]),Math.min(bb[1],b[1]),Math.max(bb[2],b[2]),Math.max(bb[3],b[3])]});frame(bb)}
  render();
}
const HASH={L:'#languages',A:'#administrative',X:'#minorities',N:'#nepal',B:'#bhutan'};
function setMode(m,quiet){
  mode=m; $('#layerL').classList.toggle('hidden',m==='A'); $('#layerL').classList.toggle('faded',isOv(m));
  $('#layerA').classList.toggle('hidden',m!=='A'); $('#layerX').classList.toggle('hidden',m!=='X'); $('#layerN').classList.toggle('hidden',m!=='N'); $('#layerB').classList.toggle('hidden',m!=='B');
  $('#view-languages').setAttribute('aria-pressed',m==='L'); $('#view-administrative').setAttribute('aria-pressed',m==='A'); $('#view-minorities').setAttribute('aria-pressed',m==='X'); $('#view-nepal').setAttribute('aria-pressed',m==='N'); $('#view-bhutan').setAttribute('aria-pressed',m==='B');
  const h=HASH[m]; if(location.hash!==h){try{history.replaceState(null,'',h)}catch(e){location.hash=h}}
  queueLabels();
  if(!quiet){ const pt=sel&&sel.pt, r=pt&&regionAt(M(m),pt); if(r){select(m,[r.id],pt,false)} else {sel=null;$('#sel').textContent='';render();if(isOv(m))frameAll(M(m))} }
}
function route(){const m=location.hash==='#administrative'?'A':location.hash==='#minorities'?'X':location.hash==='#nepal'?'N':location.hash==='#bhutan'?'B':'L'; if(m!==mode)setMode(m,false)}
$('#view-languages').onclick=()=>setMode('L',false); $('#view-administrative').onclick=()=>setMode('A',false); $('#view-minorities').onclick=()=>setMode('X',false); $('#view-nepal').onclick=()=>setMode('N',false); $('#view-bhutan').onclick=()=>setMode('B',false);

const row=(k,v,cls)=>v?`<dt>${esc(k)}</dt><dd${cls?` class="${cls}"`:''}>${v}</dd>`:'';
function glCard(code,basis){
  const g=GL[code]; if(!g)return '';
  return `<div class="card gl"><div class="eyebrow">Glottolog · language</div><b><a href="https://glottolog.org/resource/languoid/id/${esc(code)}" target="_blank" rel="noopener">${esc(g.name)}</a></b> <span class="code">${esc(code)}${g.iso?' · '+esc(g.iso):''}</span>
  <dl>${row('Classification',esc(g.cls.slice(1).join(' › ')))}${row('Status',esc(g.aes))}${row('Described by',esc(g.med))}${row('Countries',esc(g.countries))}${row('Also called',esc(g.alt.join(', ')))}${row('Matched by',basis?esc(basis):'')}</dl></div>`;
}
const dialGl=d=>d.gl||GROUP[d.group].gl;
function ntCard(c){const n=NT[c];return `<div class="card"><div class="code">${esc(c)}</div><b>${esc(n.name)}</b><dl>${row('Branch',esc(n.branch))}${row('Phylum',esc(n.phylum))}${row('Status',n.sphere==='enclave'?'Tibetospheric enclave inside the Tibetic area':n.sphere==='adjacent'?'Tibetospheric, adjacent to the Tibetic area':'Outside the Tibetosphere')}</dl></div>`+(n.gl||[]).map(c=>glCard(c,'name')).join('')}
function dialCard(c){
  const d=DIAL[c], g=GROUP[d.group];
  return `<div class="card"><div class="code">${esc(c)}</div><b>${esc(d.name)}</b>
  <div class="chips" style="margin:6px 0"><span class="chip"><span class="sw" style="background:${sectColour[g.section]||'#999'}"></span>${esc(g.section)}</span><span class="chip">Group ${g.no} · ${esc(g.name)}</span></div>
  <dl>${row('Way of life',esc(d.wol))}${row('Mixed areas',d.mixed.length?esc(d.mixed.join(', ')):'')}${row('Index square',esc(d.loc))}${row('Source','Map 4 index, p. '+d.page)}</dl></div>`+(dialGl(d)?glCard(dialGl(d)[0],dialGl(d)[1]):'');
}
function overlapList(r,label,note){
  const other=r.id[0]==='L'?A:L; const items=r.over.map(([id,f])=>({id,f,o:other.get(id)})).filter(x=>x.o&&(x.id[0]==='L'||x.o.adm!=null));
  if(!items.length)return '';
  return `<section><h3>${label}</h3><ul class="list">${items.map(x=>`<li><button type="button" data-go="${x.id}"><span class="sw" style="background:${swatch(x.id)}"></span><span>${esc(title(x.id))}</span><span class="pct">${x.f>=0.995?'100':Math.max(1,Math.round(x.f*100))}%</span></button></li>`).join('')}</ul><p class="note">${note}</p></section>`;
}
function lingPanel(r){
  let h='', eyebrow='Language area';
  if(r.kind==='dialect'){eyebrow='Tibetic dialect'; h=`<h2>${esc(DIAL[r.tib[0]].name)}</h2>`+dialCard(r.tib[0])}
  else if(r.kind==='mixed'){eyebrow='Mixed Tibetic area'; h=`<h2>${esc(r.tib.map(c=>DIAL[c].name).join(' + '))}</h2><p class="note">Speakers of these dialects live side by side here.</p>`+r.tib.map(dialCard).join('')}
  else if(r.kind==='enclave'){eyebrow='Tibetic + non-Tibetic enclave'; h=`<h2>${esc(r.tib.map(c=>DIAL[c].name).concat(r.non.map(c=>NT[c].name)).join(' + '))}</h2><p class="note">A Tibetospheric language is spoken here alongside a Tibetic dialect.</p>`+r.tib.map(dialCard).join('')+r.non.map(ntCard).join('')}
  else if(r.kind==='tibetospheric'){const u=[...new Set(r.non)];eyebrow='Tibetospheric languages'; h=`<h2>${esc(u.map(c=>NT[c].name).join(', '))}</h2>`+(u.length>1?'<p class="note">The source map draws no limits between these languages, so they share one area.</p>':'')+u.map(ntCard).join('')}
  else if(r.kind==='nontibetic'){const u=[...new Set(r.non)];eyebrow='Non-Tibetic languages'; h=`<h2>${esc(u.map(c=>NT[c].name).join(', '))}</h2>`+u.map(ntCard).join('')}
  else if(r.kind==='group'){const g=GROUP[r.group];eyebrow='Tibetic dialect group'; h=`<h2>${esc(g.name)}</h2><p class="note">This area has the colour of group ${g.no} (${esc(g.section)}) but carries no dialect number on the source map.</p>`+(g.gl?glCard(g.gl[0],g.gl[1]):'')}
  else if(r.kind==='uninhabited'){eyebrow='No language area'; h='<h2>Uninhabited</h2><p class="note">Shown as uninhabited on the source map.</p>'}
  else {eyebrow='Non-Tibetic area'; h=`<h2>${esc(title(r.id))}</h2><p class="note">This area carries no code on the source map.</p>`}
  const at=sel.other&&A.get(sel.other); let here='';
  if(at&&at.adm!=null) here=`<section><h3>Where you clicked</h3>${admCard(ADM[at.adm],at.id)}</section>`;
  return `<div><div class="eyebrow">${eyebrow}</div>${h}</div>`+here+overlapList(r,'Administrative units in this area','Share of this language area that lies in each unit, measured on the map.');
}
function path(a){return [a.country,a.province&&a.province!==a.name?a.province:'',a.prefecture&&a.prefecture!==a.name?a.prefecture:''].filter(Boolean).map(esc).join(' › ')}
function admCard(a,id){
  return `<div class="card">${a.tib?`<div class="native sm">${esc(a.tib)}</div>`:''}<b>${esc(a.name)}</b><div class="note">${path(a)}</div>${id?`<ul class="list" style="margin-top:4px"><li><button type="button" data-go="${id}" style="grid-template-columns:minmax(0,1fr)"><span>Open this unit →</span></button></li></ul>`:''}</div>`;
}
function admPanel(r){
  if(r.adm==null){
    return `<div><div class="eyebrow">Administrative unit</div><h2>Outside the index</h2><p class="note">The source lists only units where Tibetic languages are spoken. This area is not one of them.</p></div>`+overlapList(r,'Languages in this area','Share of this area covered by each language area, measured on the map.');
  }
  const a=ADM[r.adm];
  const chips=[`<span class="chip">${esc(a.level==='county/district'?(a.country==='China'?'County level':'District'):a.level)}</span>`];
  if(a.hq)chips.push('<span class="chip">Prefecture seat</span>');
  if(a.few)chips.push('<span class="chip">Few native Tibetic speakers</span>');
  if(a.letter)chips.push(`<span class="chip">Map letter ${esc(a.letter)}</span>`);
  const at=sel.other&&L.get(sel.other); let here='';
  if(at) here=`<section><h3>Where you clicked</h3><ul class="list"><li><button type="button" data-go="${at.id}"><span class="sw" style="background:${swatch(at.id)}"></span><span>${esc(title(at.id))}</span><span class="pct">open</span></button></li></ul></section>`;
  return `<div><div class="eyebrow">Administrative unit</div>${a.tib?`<div class="native">${esc(a.tib)}</div>`:''}<h2>${esc(a.name)}</h2><p class="note">${path(a)}</p></div>
  <div class="chips">${chips.join('')}</div>
  <dl>${row('Wylie',esc(a.wylie),'code')}${row(a.country==='China'?'Chinese':'Local script',a.native?`<span class="native sm">${esc(a.native)}</span>`:'')}${row('Romanised',esc(a.roman))}${row('Also',esc(a.alt))}${row('Index square',esc(a.grid))}${row('Source','Map 7 index, p. '+a.page)}</dl>`
  +here+overlapList(r,'Languages and dialects in this unit','Share of the unit covered by each language area, measured on the map.');
}
function pctList(items){
  return `<ul class="list">${items.map(([id,f])=>`<li><button type="button" data-go="${id}"><span class="sw" style="background:${swatch(id)}"></span><span>${esc(title(id))}</span><span class="pct">${f>=0.995?'100':Math.max(1,Math.round(f*100))}%</span></button></li>`).join('')}</ul>`;
}
function xPanel(r){
  const k=r.id[0], nep=k==='N', col=ovFill(r);
  const lo=r.over.filter(([id])=>L.has(id)), ao=r.overA.filter(([id])=>A.has(id)&&A.get(id).adm!=null);
  return `<div><div class="eyebrow">${k==='B'?'Language of Bhutan':nep?'Language of Nepal · 2021 census, no. '+r.no:'Minority language · Map X.1, no. '+r.no}</div><h2>${esc(r.name)}</h2></div>
  <div class="chips"><button type="button" class="chip" data-og="${r.id[0]}" data-xg="${esc(r.group)}" style="cursor:pointer"><span class="sw" style="background:${OG(k)[r.group].colour}"></span>${esc(r.group)}</button></div>
  ${r.note?`<p class="note">${esc(r.note)}</p>`:''}${nep?'<p class="note">Shown where this is the most spoken mother tongue of the municipality, which is not everywhere it is spoken.</p>':''}`
  +(r.gl?glCard(r.gl[0],'name'):'')
  +(lo.length?`<section><h3>On the languages map here</h3>${pctList(lo)}<p class="note">Share of this language's area lying in each area of the languages view.</p></section>`:'')
  +(ao.length?`<section><h3>Administrative units</h3>${pctList(ao)}</section>`:'');
}
function homePanel(){
  if(mode==='B') return `<div><div class="eyebrow">Bhutan view</div><h2>Languages of Bhutan</h2><p class="note">The ${B.size} Sino-Tibetan languages of the source map, laid over the languages map in its colours. Nepali is left out. Dots on the source map are drawn as small areas.</p></div>
  <section><h3>Groups</h3><div class="legend">${Object.values(BG).map(g=>`<button type="button" data-og="B" data-xg="${esc(g.name)}"><span class="sw" style="background:${g.colour}"></span>${esc(g.name)} <span class="pct">${[...B.values()].filter(r=>r.group===g.name).length}</span></button>`).join('')}</div></section>
  <p class="note">The grouping is this site’s, not the source map’s. Click an area, or search for a language name.</p>`;
  if(mode==='N') return `<div><div class="eyebrow">Nepal view</div><h2>Sino-Tibetan languages of Nepal</h2><p class="note">The ${N.size} Sino-Tibetan languages that are the most spoken mother tongue of at least one municipality in the 2021 census, laid over the languages map. Indo-European languages are left out. Striped areas are striped on the source map.</p></div>
  <section><h3>Branches</h3><div class="legend">${Object.values(NG).map(g=>`<button type="button" data-og="N" data-xg="${esc(g.name)}"><span class="sw" style="background:${g.colour}"></span>${esc(g.name)} <span class="pct">${[...N.values()].filter(r=>r.group===g.name).length}</span></button>`).join('')}</div></section>
  <p class="note">Click a coloured area, or search for a language name.</p>`;
  if(mode==='X') return `<div><div class="eyebrow">Minority languages view</div><h2>Minority languages of the Eastern Tibetosphere</h2><p class="note">The ${X.size} languages of Map X.1, laid over the languages map and coloured by language group.</p></div>
  <section><h3>Groups</h3><div class="legend">${Object.values(XG).map(g=>`<button type="button" data-og="X" data-xg="${esc(g.name)}"><span class="sw" style="background:${g.colour}"></span>${esc(g.name)} <span class="pct">${[...X.values()].filter(r=>r.group===g.name).length}</span></button>`).join('')}</div></section>
  <p class="note">Click a coloured area, or search for a language name.</p>`;
  if(mode==='L') return `<div><div class="eyebrow">Languages view</div><h2>308 Tibetic dialects in 76 groups, and their neighbours</h2><p class="note">Colours follow the eight sections of the family. Dotted areas are Tibetospheric languages; grey areas are other language families.</p></div>
  <section><h3>Sections</h3><div class="legend">${SECT.map(s=>`<button type="button" data-sect="${esc(s)}"><span class="sw" style="background:${sectColour[s]}"></span>${esc(s.replace(' section',''))}</button>`).join('')}</div></section>
  <p class="note">Click an area on the map, or search for a name or a code such as 26.5.</p>`;
  return `<div><div class="eyebrow">Administrative view</div><h2>Counties and districts where Tibetic languages are spoken</h2><p class="note">Six countries, coloured by prefecture-level unit as on the source map. Grey areas are outside the index.</p></div><p class="note">Click a unit to see its names in Tibetan and the local language, and the dialects mapped inside it.</p>`;
}
function render(){
  if(!sel){panel.innerHTML=homePanel();return}
  if(sel.ids.length>1){
    panel.innerHTML=`<div><div class="eyebrow">${sel.ids.length} areas highlighted</div><h2>${esc(sel.label||'Selection')}</h2></div><ul class="list">${sel.ids.map(id=>`<li><button type="button" data-go="${id}"><span class="sw" style="background:${swatch(id)}"></span><span>${esc(title(id))}</span><span class="pct"></span></button></li>`).join('')}</ul>`;return}
  const id=sel.ids[0]; panel.innerHTML=(id[0]==='L'?lingPanel(L.get(id)):id[0]==='A'?admPanel(A.get(id)):xPanel(M(id[0]).get(id)))+`<p class="note"><button type="button" class="chip" data-clear="1" style="cursor:pointer">Clear selection</button></p>`;
  panel.parentElement.scrollTop=0;
}
panel.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b)return;
  if(b.dataset.go){const id=b.dataset.go;const r=M(id[0]).get(id);select(id[0],[id],[r.lp[0],r.lp[1]],true)}
  else if(b.dataset.sect){const s=b.dataset.sect;const ids=[...L.values()].filter(r=>r.tib&&r.tib.length&&GROUP[DIAL[r.tib[0]].group].section===s).sort((a,b)=>b.area-a.area).map(r=>r.id);sel=null;select('L',ids,null,true);sel.label=s;render()}
  else if(b.dataset.xg){const n=b.dataset.xg,k=b.dataset.og||'X';const ids=[...M(k).values()].filter(r=>r.group===n).sort((a,b)=>b.area-a.area).map(r=>r.id);sel=null;select(k,ids,null,true);sel.label=n+' languages';render()}
  else if(b.dataset.clear){sel=null;$('#sel').textContent='';render()}
});

/* ---------- search ---------- */
let INDEX=[];
const fold=s=>s.normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase();
function buildSearch(){
  const byCode={};
  for(const r of L.values()){ for(const c of (r.tib||[]).concat(r.non||[])) (byCode[c]=byCode[c]||[]).push(r.id) }
  for(const d of Object.values(DIAL)) INDEX.push({k:'dialect',label:`${d.code} ${d.name}`,sub:'Group '+GROUP[d.group].name,layer:'L',ids:byCode[d.code]||[],f:fold(d.code+' '+d.name)});
  for(const g of Object.values(GROUP)){const ids=[...L.values()].filter(r=>r.tib&&r.tib.some(c=>DIAL[c].group===g.no)).map(r=>r.id);INDEX.push({k:'group',label:`Group ${g.no} ${g.name}`,sub:g.section,layer:'L',ids,f:fold('group '+g.no+' '+g.name)})}
  for(const n of Object.values(NT)) if(byCode[n.code]) INDEX.push({k:'language',label:n.name,sub:n.phylum,layer:'L',ids:byCode[n.code],f:fold(n.name+' '+n.code)});
  for(const r of B.values()) INDEX.push({k:'bhutan',label:r.name,sub:r.group,layer:'B',ids:[r.id],f:fold(r.name+' '+r.group)});
  for(const r of N.values()) INDEX.push({k:'nepal',label:`${r.no} ${r.name}`,sub:r.group,layer:'N',ids:[r.id],f:fold(r.name+' '+r.group)});
  for(const r of X.values()) INDEX.push({k:'minority',label:`${r.no} ${r.name}`,sub:r.group,layer:'X',ids:[r.id],f:fold(r.name+' '+r.group+(r.note||''))});
  for(const r of A.values()) if(r.adm!=null){const a=ADM[r.adm];INDEX.push({k:'unit',label:a.name,sub:a.prefecture||a.province||a.country,layer:'A',ids:[r.id],f:fold([a.name,a.alt,a.roman,a.wylie,a.native,a.tib].join(' '))})}
}
const q=$('#q'), res=$('#results'); let hits=[], cur=-1;
q.addEventListener('input',()=>{
  const s=fold(q.value.trim()); cur=-1;
  if(!s){res.hidden=true;return}
  hits=INDEX.filter(x=>x.ids.length&&x.f.includes(s)).sort((a,b)=>(a.f.startsWith(s)?0:1)-(b.f.startsWith(s)?0:1)||a.label.length-b.label.length).slice(0,12);
  res.innerHTML=hits.length?hits.map((x,i)=>`<li><button type="button" data-i="${i}"><span class="k">${x.k}</span><span>${esc(x.label)} <span class="note">${esc(x.sub||'')}</span></span></button></li>`).join(''):'<li><span class="note" style="padding:6px 8px;display:block">Nothing on the map matches that.</span></li>';
  res.hidden=false;
});
function choose(i){const x=hits[i]; if(!x)return; res.hidden=true; q.value=x.label; const ids=[...x.ids].sort((a,b)=>M(x.layer).get(b).area-M(x.layer).get(a).area); sel=null; select(x.layer,ids,null,true); if(ids.length>1){sel.label=x.label;render()} }
res.addEventListener('click',e=>{const b=e.target.closest('button');if(b)choose(+b.dataset.i)});
q.addEventListener('keydown',e=>{
  if(res.hidden)return; const n=res.querySelectorAll('button');
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();cur=(cur+(e.key==='ArrowDown'?1:-1)+n.length)%n.length;n.forEach((b,i)=>b.classList.toggle('on',i===cur));n[cur]&&n[cur].scrollIntoView({block:'nearest'})}
  else if(e.key==='Enter'){e.preventDefault();choose(cur<0?0:cur)} else if(e.key==='Escape'){res.hidden=true}
});
document.addEventListener('click',e=>{if(!e.target.closest('.search'))res.hidden=true});

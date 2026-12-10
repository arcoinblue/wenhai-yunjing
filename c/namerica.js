/* Side C: native languages north of Mexico (c/namerica.html). Data: data/namerica.json, built by tools/namerica/
   from a two-page, hand-coloured map of the languages north of Mexico: both pages traced, fitted to one polyconic
   projection and merged into a single map over Natural Earth land, with language-level Glottolog entries. */
"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const NS='http://www.w3.org/2000/svg';
const svg=$('#map'), wrap=$('#mapwrap'), panel=$('#panel'), tip=$('#tip');
let W=1,H=1, view={x:0,y:0,w:1,h:1}, mode='L', sel=null, META={};
const R=new Map(), GL={}, FAM={};
const famColour=n=>FAM[n]?FAM[n].colour:'#888';
const fillOf=r=>mode==='F'?famColour(r.fam):r.fill;

fetch('data/namerica.json?v=2').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(init).catch(e=>{
  $('#status').textContent='The map data could not be loaded ('+e.message+'). Reload the page to try again.';
});

let BASE={};
function init(recs){
  for(const r of recs){
    if(r.t==='meta'){W=r.w;H=r.h;META=r}
    else if(r.t==='R')R.set(r.id,r);
    else if(r.t==='glang')GL[r.code]=r;
    else if(r.t==='fam')FAM[r.name]=r;
    else BASE[r.t]=r.d;
  }
  draw(); buildSearch();
  $('#status').remove();
  fit();
  route(); renderLegend(); if(!sel) render();
  addEventListener('hashchange',route); addEventListener('resize',()=>fit(true));
}

/* ---------- drawing ---------- */
function el(tag,attrs,parent){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e}
function draw(){
  el('path',{d:BASE.land||'',class:'land'},$('#base'));
  const g=$('#layer'), gT=$('#labels');
  for(const r of [...R.values()].sort((a,b)=>b.area-a.area)){
    r.el=el('path',{d:r.d,'fill-rule':'evenodd',class:'reg','data-id':r.id,style:'fill:'+r.fill},g);
  }
  el('path',{d:BASE.lake||'',class:'lake'},$('#over'));
  el('path',{d:BASE.border||'',class:'border'},$('#over'));
  for(const r of R.values()){
    const t=r.name.replace(' (unnamed)','');
    r.lab=el('text',{x:r.lp[0],y:r.lp[1]},gT); r.lab.textContent=t; r.labLen=t.length;
    if(r.no){r.num=el('text',{x:r.lp[0],y:r.lp[1],class:'no'},gT); r.num.textContent=r.no}
  }
}
function recolour(){ for(const r of R.values()) r.el.style.fill=fillOf(r) }

/* ---------- view (pan / zoom) ---------- */
const scale=()=>wrap.clientWidth/view.w;
function setView(v){
  const asp=wrap.clientHeight/wrap.clientWidth;
  const full=Math.max(W,H/asp)*1.02;
  v.w=Math.min(full*1.06,Math.max(full/40,v.w)); v.h=v.w*asp;
  v.x=Math.min(W-v.w*0.15,Math.max(-v.w*0.85,v.x)); v.y=Math.min(H-v.h*0.15,Math.max(-v.h*0.85,v.y));
  view=v; svg.setAttribute('viewBox',`${v.x} ${v.y} ${v.w} ${v.h}`); queueLabels();
}
function fit(keepCentre){
  const asp=wrap.clientHeight/wrap.clientWidth;
  if(keepCentre){const cx=view.x+view.w/2,cy=view.y+view.h/2,w=view.w;setView({x:cx-w/2,y:cy-w*asp/2,w});return}
  const w=Math.max(W,H/asp)*1.02; setView({x:(W-w)/2,y:(H-w*asp)/2,w});
}
function zoomAt(f,cx,cy){
  const r=wrap.getBoundingClientRect(); cx=cx??r.left+r.width/2; cy=cy??r.top+r.height/2;
  const px=view.x+(cx-r.left)/r.width*view.w, py=view.y+(cy-r.top)/r.height*view.h;
  const asp=wrap.clientHeight/wrap.clientWidth, full=Math.max(W,H/asp)*1.02;   // from 1× to 40×, as on the other maps
  const w=Math.min(full,Math.max(full/40,view.w*f)); const k=w/view.w;
  setView({x:px-(px-view.x)*k,y:py-(py-view.y)*k,w});
}
function frame(bb){
  const asp=wrap.clientHeight/wrap.clientWidth, pad=2.4;
  const w=Math.max((bb[2]-bb[0])*pad,(bb[3]-bb[1])*pad/asp,W/14);
  setView({x:(bb[0]+bb[2])/2-w/2,y:(bb[1]+bb[3])/2-w*asp/2,w});
}
let lq=0;
function queueLabels(){ if(!lq) lq=requestAnimationFrame(()=>{lq=0;updateLabels()}) }
function updateLabels(){
  const s=scale(), g=$('#labels');
  g.setAttribute('font-size',11/s); g.setAttribute('stroke-width',2.6/s);
  for(const r of R.values()){
    const room=r.lp[2]*s, name=room>r.labLen*6.4, num=!name&&r.num&&room>15;
    r.lab.style.display=name?'':'none';
    if(r.num) r.num.style.display=num?'':'none';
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
    if(id) select([id],false); else clearSel();
  }
}
svg.addEventListener('pointerup',endPtr); svg.addEventListener('pointercancel',endPtr);
svg.addEventListener('pointerleave',()=>{tip.hidden=true});
svg.addEventListener('wheel',e=>{e.preventDefault();zoomAt(Math.exp(e.deltaY*0.0016),e.clientX,e.clientY)},{passive:false});
$('#zin').onclick=()=>zoomAt(1/1.6); $('#zout').onclick=()=>zoomAt(1.6); $('#zfit').onclick=()=>fit();
svg.addEventListener('dblclick',e=>{e.preventDefault();zoomAt(1/1.6,e.clientX,e.clientY)});
function hover(e){
  const id=e.target.dataset&&e.target.dataset.id; if(!id||e.pointerType==='touch'){tip.hidden=true;return}
  const r=R.get(id), b=wrap.getBoundingClientRect();
  tip.innerHTML=`<b>${esc(r.name)}</b>${r.no?` <span>· no. ${r.no}</span>`:''}<br>${esc(r.fam)}`; tip.hidden=false;
  tip.style.left=Math.min(e.clientX-b.left,b.width-200)+'px'; tip.style.top=(e.clientY-b.top)+'px';
}

/* ---------- selection + panel ---------- */
function select(ids,zoom,label){
  sel={ids,label}; const g=$('#sel'); g.textContent='';
  for(const id of ids){const r=R.get(id); el('path',{d:r.d,class:'casing'},g); el('path',{d:r.d,class:'ring'},g)}
  svg.classList.toggle('picking',ids.length>1);
  for(const r of R.values()) r.el.classList.toggle('dim',ids.length>1&&!ids.includes(r.id));
  if(zoom){let bb=[1e9,1e9,-1e9,-1e9];ids.forEach(id=>{const b=R.get(id).bb;bb=[Math.min(bb[0],b[0]),Math.min(bb[1],b[1]),Math.max(bb[2],b[2]),Math.max(bb[3],b[3])]});frame(bb)}
  render();
}
function clearSel(){sel=null;$('#sel').textContent='';for(const r of R.values())r.el.classList.remove('dim');render()}
const HASH={L:'#languages',F:'#families'};
function setMode(m){
  mode=m; $('#view-languages').checked=m==='L'; $('#view-families').checked=m==='F';
  const h=HASH[m]; if(location.hash!==h){try{history.replaceState(null,'',h)}catch(e){location.hash=h}}
  recolour(); render();
}
function route(){setMode(location.hash==='#families'?'F':'L')}
$('#view-languages').onclick=()=>setMode('L'); $('#view-families').onclick=()=>setMode('F');

const row=(k,v,cls)=>v?`<dt>${esc(k)}</dt><dd${cls?` class="${cls}"`:''}>${v}</dd>`:'';
const km2=n=>n>=10000?Math.round(n/1000).toLocaleString('en')+' 000':n.toLocaleString('en');
function glCard(code,shared){
  const g=GL[code]; if(!g)return '';
  return `<section class="gl"><h3>Glottolog</h3><b><a href="https://glottolog.org/resource/languoid/id/${esc(code)}" target="_blank" rel="noopener">${esc(g.name)}</a></b> <span class="code">${esc(code)}${g.iso?' · '+esc(g.iso):''}</span>
  <dl>${row('Level',g.level!=='language'?esc(g.level):'')}${row('Classification',esc(g.cls.join(' › ')))}${row('Status',esc(g.aes))}${row('Described by',esc(g.med))}${row('Countries',esc(g.countries))}</dl>
  ${shared.length?`<p class="note">The same entry is matched to ${shared.map(id=>`<button type="button" class="lnk" data-go="${id}">${esc(R.get(id).name)}</button>`).join(', ')}.</p>`:''}</section>`;
}
const UNLABELLED=new Set(['Kwalhioqua-Clatskanie','Chimariko','Esselen','Nanticoke-Conoy']);
const swatch=id=>fillOf(R.get(id));
function list(items){
  return `<ul class="list">${items.map(([id,v])=>`<li><button type="button" data-go="${id}"><span class="sw" style="background:${swatch(id)}"></span><span>${esc(R.get(id).name)}</span><span class="pct">${v}</span></button></li>`).join('')}</ul>`;
}
function regPanel(r){
  const fam=FAM[r.fam], kin=[...R.values()].filter(x=>x.fam===r.fam&&x.id!==r.id).sort((a,b)=>b.area-a.area);
  const shared=r.gl?[...R.values()].filter(x=>x.gl===r.gl&&x.id!==r.id).map(x=>x.id):[];
  const nb=(r.nb||[]).filter(([id])=>R.has(id));
  return `<div><h2>${esc(r.name)}</h2><div class="path">${r.fam==='Isolate'?'Language isolate':r.fam==='Unclassifiable'?'Unclassified language':'Language area'}</div></div>
  <div class="chips"><button type="button" class="chip" data-fam="${esc(r.fam)}"><span class="sw" style="background:${fam?fam.colour:'#888'}"></span>${esc(r.fam)}</button>${r.no?`<span class="chip">No. ${r.no} on the source map</span>`:''}</div>
  <dl>${row('Area on the map','≈ '+km2(r.area)+' km²')}</dl>`
  +(r.name==='Pawnee'?'<p class="note">Coloured as Wichita, its Caddoan neighbour: the scan colours Pawnee differently on its two pages, which is a slip.</p>':'')
  +(UNLABELLED.has(r.name)?'<p class="note">Drawn and coloured on the source map but not named there; the name is supplied from the area’s position and family colour.</p>':'')
  +(r.name==='Taos'?'<p class="note">“Toas” in the source map’s list.</p>':'')
  +(r.name==='Baja California (unnamed)'?'<p class="note">The source colours the rest of the peninsula with the Yuman languages but names nothing there; matched to Cochimí.</p>':'')
  +(r.name==='Central Siberian Yupik'?'<p class="note">St Lawrence Island, named but left uncoloured on the source map.</p>':'')
  +(r.gl?glCard(r.gl,shared):'<p class="note">No single Glottolog language matches this area.</p>')
  +(nb.length?`<section><h3>Neighbours <span class="n">shared border</span></h3>${list(nb.map(([id,k])=>[id,'≈ '+k+' km']))}</section>`:'')
  +(kin.length&&kin.length<40?`<section><h3>${esc(r.fam)} <span class="n">${kin.length+1} on the map</span></h3>${list(kin.map(x=>[x.id,'']))}</section>`:'');
}
function homePanel(){
  return `<div class="empty">Click an area for its language, family, Glottolog entry and neighbours. ${mode==='L'?'Colours are those of the source map':'Each family has one colour'}; numbered areas carry the source map’s numbers when there is no room for a name. Click a family in the legend to light up all its languages.</div>`;
}
function render(){
  if(!sel){panel.innerHTML=homePanel();return}
  if(sel.ids.length>1){
    panel.innerHTML=`<div><h2>${esc(sel.label||'Selection')}</h2><div class="path">${sel.ids.length} language areas</div></div>${list(sel.ids.map(id=>[id,R.get(id).no?'no. '+R.get(id).no:'']))}<p class="clear"><button type="button" data-clear="1">Clear selection</button> · or press Esc</p>`;return}
  panel.innerHTML=regPanel(R.get(sel.ids[0]))+`<p class="clear"><button type="button" data-clear="1">Clear selection</button> · or press Esc</p>`;
  panel.scrollTop=0;
}
const famIds=n=>[...R.values()].filter(r=>r.fam===n).sort((a,b)=>b.area-a.area).map(r=>r.id);
function renderLegend(){
  const fams=Object.values(FAM).sort((a,b)=>(a.name==='Isolate'||a.name==='Unclassifiable')-(b.name==='Isolate'||b.name==='Unclassifiable')||b.n-a.n||a.name.localeCompare(b.name));
  $('#legend').innerHTML=`<div class="legend-box"><h2>Families <span class="n">${fams.length}</span></h2><div class="legend">${fams.map(f=>`<button type="button" data-fam="${esc(f.name)}"><span class="sw" style="background:${f.colour}"></span>${esc(f.name)} <span class="pct">${f.n}</span></button>`).join('')}</div></div>`;
}
const onPick=e=>{
  const b=e.target.closest('button'); if(!b)return;
  if(b.dataset.go){select([b.dataset.go],true)}
  else if(b.dataset.fam){const n=b.dataset.fam;select(famIds(n),true,n)}
  else if(b.dataset.clear)clearSel();
};
panel.addEventListener('click',onPick); $('#legend').addEventListener('click',onPick);
mapEscape(()=>{if(sel)clearSel()});

/* ---------- search ---------- */
let INDEX=[];
function buildSearch(){
  for(const r of R.values()){
    const g=r.gl&&GL[r.gl];
    INDEX.push({k:r.no?'no. '+r.no:'language',label:r.name,sub:r.fam,ids:[r.id],f:mapFold([r.name,r.fam,r.no?'no '+r.no:'',g?g.name:'',r.gl||'',g&&g.iso||''].join(' '))});
  }
  for(const f of Object.values(FAM)) INDEX.push({k:'family',label:f.name,sub:f.n+' languages',ids:famIds(f.name),f:mapFold(f.name+' family'),fam:1});
}
mapSearch($('#q'),$('#results'),
  s=>INDEX.filter(x=>x.f.includes(s)).sort((a,b)=>(a.f.startsWith(s)?0:1)-(b.f.startsWith(s)?0:1)||(a.fam||0)-(b.fam||0)||a.label.length-b.label.length).slice(0,12),
  x=>select(x.ids,true,x.ids.length>1?x.label:undefined));

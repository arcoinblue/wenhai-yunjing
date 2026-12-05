/* Side C: Chinese dialects map (c/sinitic.html). Data in data/sinitic/, built by tools/sinitic/. */

{
const GROUPS=[['官话',['东北官话','北京官话','冀鲁官话','胶辽官话','中原官话','兰银官话','江淮官话','西南官话']],['晋语',['晋语']],['吴语',['吴语']],['徽语',['徽语']],['赣语',['赣语']],['湘语',['湘语']],['闽语',['闽语']],['粤语',['粤语']],['平话和土话',['平话和土话']],['客家话',['客家话']]];
const REG=GROUPS.flatMap(g=>g[1]);
const topOf=r=>r&&r.endsWith('官话')?'官话':r;
// hue, saturation, lightness (light theme) per 区 / group
const HSL={东北官话:[47,.80,.66],北京官话:[55,.78,.70],冀鲁官话:[38,.78,.64],胶辽官话:[30,.75,.70],中原官话:[27,.80,.62],兰银官话:[43,.62,.62],江淮官话:[52,.85,.76],西南官话:[19,.78,.64],
 晋语:[78,.40,.58],吴语:[212,.50,.70],徽语:[250,.38,.72],赣语:[140,.38,.66],湘语:[188,.45,.64],闽语:[166,.45,.62],粤语:[348,.55,.74],平话和土话:[24,.22,.62],客家话:[282,.36,.70]};
const DL=[0,.075,-.075,.13,-.12],DH=[0,3,-3,6,-6];
const NOTE={川西片:'城区居民以汉族为主，日常多用西南官话；乡村以藏、彝、羌等少数民族为主 (B1-10 §3.3).',竹柞片:'B1-9 provisionally puts this area in 江淮官话; B1-10 also lists 竹山, 竹溪, 白河, 平利 in 湖广片 鄂西小片.',未分片:'B1-10: 神农架林区, 赣州市区 and 信丰县 are 西南官话 but not assigned to any 片.',南疆片:'塔什库尔干 is left off the Chinese-dialect plates (mainly Tajik-speaking).',桂南片:'B1-22: many listed counties are not purely 平话 — only some townships, or two-dialect areas.',桂北片:'B1-22: many listed counties are not purely 平话 — only some townships, or two-dialect areas.',湘南片:'B1-22: mostly two-dialect areas of 土话 and 西南官话.',粤北片:'B1-22 (平话和土话) / B1-17 (客家话) — check the group: both plates have a 粤北片.'};
const SUBN={湘南小片:'官话与土话并用 — a two-dialect area (B1-10 §3.6).',天津小片:'Old Tianjin speech centred on the old city (B1-3).',站话小片:'Scattered pockets in 11 counties; squares placed as on B1-1.'};
const STX={whole:['Whole county','Listed once; one lect.'],split:['Several lects','Listed under more than one group, 片 or 小片. Main stripe = county-seat lect where the atlas says so.'],tie:['Listed equally','Listed under more than one lect on an equal footing (no county-seat hint); no lect is called main.'],partial:['Partly listed','Only part of the county is on a plate; the rest is grey.'],enclave:['Pockets only','Only small pockets are listed.'],inferred:['Inferred','Not in the atlas lists, but every neighbour is in the same 片.'],none:['No dialect listed','Not on any B1 plate — mostly minority-language areas.']};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id),fig=$('mapwrap'),tip=$('tip');
let topo,ctx,meta,feats,mode='pian',focus=null,plate=null,sel=null,k=1,proj,path,zoom,bf=1,dark=false,T=d3.zoomIdentity,kc=1,zt=0,mn=null,mnSel=null,mnDia=null,cbox=null,coast=null;
const PK=new Map(),admCol=new Map();
const isDark=()=>!document.documentElement.classList.contains('lights');

/* ---- 简体 / 繁體. The data is simplified; data/sinitic/s2t.json (tools/sinitic/s2t.py, OpenCC s2tw) gives the
   traditional form of each run of Han characters: whole runs where the phrase differs from character by character,
   single characters otherwise. Text in the controls, legends, panel, tooltip and search list is swapped as it is
   written (an observer on the page), so the rest of the code keeps working with the simplified keys; canvas
   labels go through Tz(). ---- */
let S2T=null,script='s';
const HANR=/[㐀-鿿豈-﫿]+/g,tcache=new Map();
const toT=s=>{s=String(s??'');if(!S2T)return s;let r=tcache.get(s);if(r===undefined){r=s.replace(HANR,m=>S2T.p[m]??[...m].map(ch=>S2T.c[ch]??ch).join(''));tcache.set(s,r)}return r};
const Tz=s=>script==='t'?toT(s):s;
const ORIG=new WeakMap(),ATTR=['title','aria-label'];
function convNode(n){
 if((n.nodeType===3?n.parentElement:n)?.closest?.('[data-keep]'))return;
 if(n.nodeType===3){const o=ORIG.get(n);
  if(script==='t'){if(o&&n.data===o.t)return;const t=toT(n.data);if(t!==n.data){ORIG.set(n,{s:n.data,t});n.data=t}else ORIG.delete(n)}
  else if(o){if(n.data===o.t)n.data=o.s;ORIG.delete(n)}return}
 if(n.nodeType!==1)return;let m=ORIG.get(n);
 for(const a of ATTR){const v=n.getAttribute(a);if(v==null)continue;const o=m&&m[a];
  if(script==='t'){if(o&&v===o.t)continue;const t=toT(v);if(t!==v){if(!m)ORIG.set(n,m={});m[a]={s:v,t};n.setAttribute(a,t)}}
  else if(o){if(v===o.t)n.setAttribute(a,o.s);delete m[a]}}}
function convTree(root){if(!root)return;convNode(root);if(root.nodeType!==1)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);while(w.nextNode())convNode(w.currentNode)}
const PAGE=document.querySelector('.page.sn');
new MutationObserver(ms=>{if(script!=='t')return;for(const m of ms){if(m.type==='childList')m.addedNodes.forEach(convTree);else convNode(m.target)}})
 .observe(PAGE,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTR});
function setScript(v,quiet){script=v==='t'?'t':'s';try{localStorage.setItem('sn-script',script)}catch(e){}
 document.querySelectorAll('input[name=sc]').forEach(r=>r.checked=r.value===script);
 PAGE.lang=script==='t'?'zh-Hant':'zh-Hans';if(!quiet){convTree(PAGE);requestPaint()}}
try{if(localStorage.getItem('sn-script')==='t')script='t'}catch(e){}
document.querySelectorAll('input[name=sc]').forEach(r=>{r.checked=r.value===script;r.onchange=()=>setScript(r.value)});
function shade(r,v,mute){const b=HSL[r];if(!b)return 'var(--sn-nm)';let [h,s,l]=b;v=Math.max(0,v||0);h+=DH[v%5];l+=DL[v%5];if(mute)s*=.45;
 if(dark){l=.22+(l-.5)*.6;s*=.85}return d3.hsl(h,s,Math.min(.92,Math.max(.12,l)))+''}
const kOf=e=>e?(PK.get(e[0]+'|'+e[1])??0):0;
const colE=e=>!e?'var(--sn-nm)':mode==='reg'?shade(e[0],0):shade(e[0],kOf(e),e[1]==='未分片');
function fill(f){const p=f.properties;
 if(mode==='adm')return admCol.get(p.pfc)||'var(--sn-nm)';
 if(p.st==='none'||!p.m||p.st==='enclave')return 'var(--sn-nm)';
 if(p.st==='inferred')return {i:colE(p.m)};
 if(!$('oMix').checked||p.st==='whole')return colE(p.m);
 if(p.st==='partial')return {s:[colE(p.m),'var(--sn-nm)']};
 const ok=p.o.filter(e=>!/少量|少数|岛|村庄|一带|移民村|也有|部分居民|一些村镇|零散|城区也通行/.test(e[4]||'')||/除外|以外/.test(e[4]||''));
 const cs=[...new Set([colE(p.m),...ok.map(colE)])];
 return cs.length>1?{s:cs.slice(0,3)}:colE(p.m)}
const stOf=p=>p.st==='split'&&p.t?'tie':p.st;
function inPlate(p){if(!plate)return true;return [p.m,...(p.o||[])].some(e=>e&&e[3]===plate)}
function matches(p){if(!inPlate(p))return false;if(!focus)return true;const es=[p.m,...(p.o||[])].filter(Boolean);
 if(mode==='adm')return p.pv===focus;
 return es.some(e=>topOf(e[0])===focus||e[0]===focus||e[0]+'|'+e[1]===focus||e[0]+'|'+e[1]+'|'+e[2]===focus)}

function sw(c){return `<svg viewBox="0 0 34 16"><rect width="34" height="16" fill="${c}"/></svg>`}
function legend(){const L=$('legend');
 if(mode==='adm'){const pv=d3.groups(feats,f=>f.properties.pv);
  L.innerHTML=pv.map(([p,fs])=>`<button class="lg p" data-f="${esc(p)}" aria-pressed="${focus===p}">${sw(admCol.get(fs[0].properties.pfc))}${esc(p)}<span class="ct">${fs.length}</span></button>`).join('');}
 else{
  const pianRows=r=>meta.pian.filter(x=>x.r===r).map(x=>{const key=r+'|'+x.p;return `<button class="lg p" data-f="${key}" aria-pressed="${focus===key}">${sw(shade(r,x.k,x.p==='未分片'))}${x.p}<span class="ct">${x.n}</span></button>`+
    x.subs.map(([s,c])=>`<button class="lg s" data-f="${key}|${s}" aria-pressed="${focus===key+'|'+s}"><svg viewBox="0 0 34 16"><rect width="34" height="16" fill="${shade(r,x.k)}"/><path d="M0 8H34" stroke="var(--sn-pian)" stroke-dasharray="3 2"/></svg>${s}<span class="ct">${c}</span></button>`).join('')}).join('');
  const cnt=r=>d3.sum(meta.pian.filter(x=>x.r===r),x=>x.n);
  L.innerHTML=GROUPS.map(([g,rs])=>{
   if(rs.length===1){const r=rs[0];return `<details class="rg" ${focus&&focus.startsWith(r)?'open':''}><summary><span class="lg r" role="button" tabindex="0" data-f="${r}" aria-pressed="${focus===r}">${sw(shade(r,0))}${r}<span class="ct">${cnt(r)}</span></span></summary>${pianRows(r)}</details>`}
   return `<details class="rg" open><summary><span class="lg r" role="button" tabindex="0" data-f="${g}" aria-pressed="${focus===g}"><svg viewBox="0 0 34 16">${rs.map((r,i)=>`<rect x="${i*34/rs.length}" width="${34/rs.length+.5}" height="16" fill="${shade(r,0)}"/>`).join('')}</svg>${g}<span class="ct">${d3.sum(rs,cnt)}</span></span></summary>`+
    rs.map(r=>`<details class="rg sub2" ${focus&&focus.startsWith(r)?'open':''}><summary><span class="lg r" role="button" tabindex="0" data-f="${r}" aria-pressed="${focus===r}" style="font-weight:700;margin-top:2px">${sw(shade(r,0))}${r}<span class="ct">${cnt(r)}</span></span></summary>${pianRows(r)}</details>`).join('')+'</details>'}).join('')}
 L.querySelectorAll('[data-f]').forEach(b=>{const go=ev=>{ev.preventDefault();ev.stopPropagation();focus=focus===b.dataset.f?null:b.dataset.f;legend();restyle()};b.onclick=go;b.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' ')go(ev)}});pills()}

function statusLegend(){const a=shade('中原官话',0),b=shade('江淮官话',2),c=shade('吴语',0);
 const st=(cs)=>'<g>'+[0,8,16,24,32].map((x,i)=>`<path d="M${x-8} 16L${x+8} 0" stroke="${cs[i%cs.length]}" stroke-width="5.7"/>`).join('')+'</g>';
 const sws={whole:`<rect width="34" height="16" fill="${a}"/>`,split:`<rect width="34" height="16" fill="${a}"/>`+st([a,c]),tie:`<rect width="34" height="16" fill="${a}"/>`+st([a,c]),partial:`<rect width="34" height="16" fill="${a}"/>`+st([a,'var(--sn-nm)']),enclave:'<rect width="34" height="16" fill="var(--sn-nm)"/><circle cx="17" cy="8" r="4" fill="var(--accent)" stroke="var(--paper)"/>',inferred:`<rect width="34" height="16" fill="var(--sn-nm)"/><rect width="34" height="16" fill="${a}" opacity=".55"/>`,none:'<rect width="34" height="16" fill="var(--sn-nm)"/>'};
 const cnt=d3.rollup(feats,v=>v.length,f=>stOf(f.properties));
 $('stl').innerHTML=Object.entries(STX).map(([s,[t,d]])=>`<svg viewBox="0 0 34 16" style="overflow:hidden">${sws[s]}</svg><span><b>${t}</b> · ${cnt.get(s)||0}<br><span style="color:var(--ink-2)">${d}</span></span>`).join('')}

/* ---- Drawing. The map is painted on a canvas (2,889 counties as separate SVG shapes were slow, most of all in
   Safari). A full paint draws everything as vectors; while a zoom or pan is moving, the last full paint is
   reused as a picture and the sharp paint follows when the gesture pauses (or every frame, if painting is fast).
   Hover and selection outlines live on a second canvas on top, so moving the mouse never repaints the map. ---- */
let cv,cx,ov,ox,snap,sx2,snapT=null,W=0,H=0,dpr=1,G=null,raf=0,idle=0,paintMs=99,hov=null,hovKind=null,css={},groups=[],pcache=new Map();
const hc=document.createElement('canvas').getContext('2d');   // hit tests, in map coordinates
const V=n=>css[n]??(css[n]=getComputedStyle(fig).getPropertyValue(n).trim());
const C_=c=>typeof c==='string'&&c.startsWith('var(')?V(c.slice(4,-1)):c;
function tile(key,w,fn){let p=pcache.get(key);if(!p){const t=document.createElement('canvas');t.width=t.height=w*2;const g=t.getContext('2d');g.scale(2,2);fn(g);p=cx.createPattern(t,'repeat');p.w=w;pcache.set(key,p)}return p}
function styleOf(d,k){if(typeof d==='string')return C_(d);let p;
 if(d.s){const cs=d.s.map(C_),w=cs.length*5;p=tile('s'+cs.join('|'),w,g=>cs.forEach((c,i)=>{g.fillStyle=c;g.fillRect(i*5,0,5,w)}));p.setTransform(new DOMMatrix().rotate(45).scale(.5/k))}
 else if(d.i){const c=C_(d.i);p=tile('i'+c,6,g=>{g.fillStyle=V('--sn-nm');g.fillRect(0,0,6,6);g.globalAlpha=.55;g.fillStyle=c;g.fillRect(0,0,6,6);g.globalAlpha=.35;g.fillStyle=V('--ink');g.beginPath();g.arc(3,3,.7,0,7);g.fill()});p.setTransform(new DOMMatrix().scale(.5/k))}
 else{const c=C_(d.e);p=tile('e'+c,5,g=>{g.globalAlpha=.13;g.fillStyle=c;g.fillRect(0,0,5,5);g.globalAlpha=1;g.beginPath();g.arc(2.5,2.5,.8,0,7);g.fill()});p.setTransform(new DOMMatrix().scale(.5/k))}
 return p}

function draw(){W=fig.clientWidth;H=fig.clientHeight;dpr=Math.min(2,window.devicePixelRatio||1);bf=Math.max(.6,Math.min(1,Math.min(W,H*1.3)/900));dark=isDark();css={};pcache.clear();
 const cov={type:'FeatureCollection',features:feats.filter(f=>f.properties.m)};
 proj=d3.geoConicEqualArea().parallels([25,47]).rotate([-105,0]).fitExtent([[16,16],[W-56,H-16]],cov);path=d3.geoPath(proj).digits(2);
 if(!cv){cv=document.createElement('canvas');cv.id='map';ov=document.createElement('canvas');ov.id='ovl';fig.insertBefore(ov,fig.firstChild);fig.insertBefore(cv,ov);cx=cv.getContext('2d');ox=ov.getContext('2d');
  snap=document.createElement('canvas');sx2=snap.getContext('2d');
  fig.addEventListener('pointermove',e=>{if(!raf2)raf2=requestAnimationFrame(()=>{raf2=0;hover(e)})});fig.addEventListener('pointerleave',()=>{tip.hidden=true;hov=null;overlay()});
  fig.addEventListener('click',e=>{if(e.target.closest('.zoom,.pills'))return;const h=hit(e);if(!h)return;if(h.k==='c')select(h.o);else if(h.k==='l')selectLang(h.o,false,$('oDe').checked&&h.d>=0?h.d:null);else{const d=h.o,f=d.id?feats.find(f=>f.properties.id===d.id):feats.find(f=>d3.geoContains(f,d.c));if(f)select(f)}})}
 for(const c of [cv,ov,snap]){c.width=W*dpr;c.height=H*dpr;c.style.width=W+'px';c.style.height=H+'px'}
 const P=o=>new Path2D(path(o)||''),o=ctx.objects,Cc=topo.objects.c,m=(a,i)=>a.properties.m?a.properties.m[i]:'∅',tg=a=>a.properties.m?topOf(a.properties.m[0]):'∅';
 for(const f of feats){f.p2=P(f);f.bb=path.bounds(f);f.xy=f.properties.c?proj(f.properties.c):null;f.lab=f.properties.n.replace(/(各族|[一-鿿]{1,2}族)+自治(县|旗)$/,'$2').replace(/^(.{2,})[县市区旗]$/,'$1')}
 G={land:P(topojson.feature(ctx,o.w_countries)),sea:P(topojson.feature(ctx,o.w_ocean)),lakes:P(topojson.feature(ctx,o.w_lakes)),rivers:P(topojson.feature(ctx,o.w_rivers)),nat:P(topojson.feature(ctx,o.w_border)),
  cty:P(topojson.mesh(topo,Cc)),
  mv:P(topojson.mesh(topo,Cc,(a,b)=>a!==b&&a.properties.pv!==b.properties.pv)),
  ms:P(topojson.mesh(topo,Cc,(a,b)=>a!==b&&a.properties.m&&b.properties.m&&m(a,0)===m(b,0)&&m(a,1)===m(b,1)&&m(a,2)!==m(b,2))),
  mp:P(topojson.mesh(topo,Cc,(a,b)=>a!==b&&a.properties.m&&b.properties.m&&m(a,0)===m(b,0)&&m(a,1)!==m(b,1))),
  mr:P(topojson.mesh(topo,Cc,(a,b)=>a!==b&&tg(a)===tg(b)&&m(a,0)!==m(b,0))),
  mg:P(topojson.mesh(topo,Cc,(a,b)=>a!==b&&tg(a)!==tg(b))),coast:P(coast)};
 for(const d of meta.pts)d.xy=proj(d.c);for(const x of meta.pian)x.xy=proj(x.pt);for(const x of meta.regs)x.xy=proj(x.pt);
 prepMn();
 if(!zoom){zoom=d3.zoom().scaleExtent([1,40]).on('zoom',e=>{T=e.transform;k=T.k;frame()})
   .on('start',()=>{tip.hidden=true;fig.classList.add('moving')}).on('end',()=>{fig.classList.remove('moving');paintSoon(0)});
  zs().call(zoom).on('dblclick.zoom',null)}
 zoom.extent([[0,0],[W,H]]).translateExtent([[-W*.2,-H*.2],[W*1.2,H*1.2]]);
 restyle();if(sel)select(sel,true);if(mnSel)selectLang(mnSel,true);if(plate)zoomPlate(false)}
let raf2=0;
const zs=()=>d3.select(fig);
function setT(c,T){c.setTransform(dpr*T.k,0,0,dpr*T.k,dpr*T.x,dpr*T.y)}
function paintSoon(ms){clearTimeout(idle);idle=setTimeout(()=>{paint();overlay()},ms)}
// one animation frame of a gesture: sharp if painting is fast enough, otherwise the last paint moved and stretched
function frame(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;
 if(paintMs<22||!snapT){paint()}else{const s=T.k/snapT.k;cx.setTransform(1,0,0,1,0,0);cx.fillStyle=V('--sn-sea');cx.fillRect(0,0,cv.width,cv.height);
  cx.imageSmoothingQuality='low';cx.drawImage(snap,(T.x-s*snapT.x)*dpr,(T.y-s*snapT.y)*dpr,cv.width*s,cv.height*s);paintSoon(130)}
 overlay()})}
function requestPaint(){if(!cv)return;clearTimeout(idle);if(!raf)raf=requestAnimationFrame(()=>{raf=0;paint();overlay()})}

function paint(){const t0=performance.now(),c=cx,on=mn&&$('oMn').checked,L=(w,col,dash,a)=>{c.lineWidth=w/k;c.strokeStyle=C_(col);c.setLineDash(dash?dash.map(v=>v/k):[]);c.globalAlpha=a??1};
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle=V('--sn-sea');c.fillRect(0,0,cv.width,cv.height);setT(c,T);c.lineJoin='round';
 c.fillStyle=V('--sn-land');c.fill(G.land);L(.5,'var(--sn-pv)');c.stroke(G.land);c.fillStyle=V('--sn-sea');c.fill(G.sea);
 const ca=+$('oOp').value/100;for(const g of groups){c.globalAlpha=ca*(g.dim?.16:1);c.fillStyle=styleOf(g.d,k);c.fill(g.p)}
 L(.4,'var(--sn-cty)',null,ca);c.stroke(G.cty);c.globalAlpha=1;c.fillStyle=V('--sn-sea');c.fill(G.lakes);
 if($('oCo').checked){L(4,'var(--sn-coast)',null,.2);c.stroke(G.coast);L(1.15,'var(--sn-coast)');c.stroke(G.coast);L(.6,'var(--sn-coast)',null,.7);c.stroke(G.lakes)}   // a soft wash under a crisp line
 if($('oRv').checked){L(.8,'var(--sn-river)');c.stroke(G.rivers)}
 L(.8,'var(--sn-pv)',[4,3],mode==='adm'?1:.55);c.stroke(G.mv);
 if(mode==='pian'){if($('oSub').checked){L(.7,'var(--sn-pian)',[3,2],.85);c.stroke(G.ms)}L(1.1,'var(--sn-pian)');c.stroke(G.mp)}
 if(mode!=='adm'){L(1.8,'var(--sn-reg)');c.stroke(G.mr)}
 L(2.4,'var(--ink)',null,.8);c.stroke(G.mg);L(2.6,'var(--sn-reg)',null,.75);c.stroke(G.nat);c.globalAlpha=1;c.setLineDash([]);
 if(on){const de=$('oDe').checked,far=k<2.5,ms=6.5*bf/Math.sqrt(k)/Math.max(1,Math.sqrt(k)/2),halo=V('--sn-halo'),selc=V('--sn-sel');
  const vx0=-T.x/k,vy0=-T.y/k,vx1=(W-T.x)/k,vy1=(H-T.y)/k;
  for(const l of mn.langs){const b=l.eb;if(b[2]<vx0||b[0]>vx1||b[3]<vy0||b[1]>vy1)continue;   // off screen
   const me=mnSel===l,a=mnSel&&!me?.28:1,col=C_(mcol(l)),split=de&&l.de;
   if(split){   // one envelope per dialect: the language's own envelope only as a faint dashed line
    L(.7,col,[3,3],a*(me?.6:.3));c.stroke(l.pe);
    l.de.forEach((p,i)=>{const on=me&&mnDia===i,off=me&&mnDia!=null&&!on,dc=dcol(l,i);
     if(on){c.globalAlpha=1;c.fillStyle=styleOf({e:dc},k)}else{c.globalAlpha=a*(off?.4:1)*(far?.22:.1);c.fillStyle=dc}c.fill(p);
     L(on?2:me?1.3:1,dc,null,a*(off?.45:1)*(me||!far?1:.85));c.stroke(p)})}
   else{
   if(me){c.globalAlpha=1;c.fillStyle=styleOf({e:mcol(l)},k)}else{c.globalAlpha=a*(far?.2:.07);c.fillStyle=col}c.fill(l.pe);   // a flat tint; the dotted fill only for the selected language (pattern fills are slow)
   L(me?1.6:.7,col,null,a*(me?1:far?.7:.35));c.stroke(l.pe)}
   c.globalAlpha=a;if(l.pp){if(l.dp)l.dp.forEach((dpth,i)=>{c.globalAlpha=a*(me&&mnDia!=null&&mnDia!==i?.35:1);c.fillStyle=dcol(l,i);c.fill(dpth)});else{c.fillStyle=col;c.fill(l.pp)}c.globalAlpha=a;if(me||k>=2){L(me?1.3:.6,me?selc:halo,null,a);c.stroke(l.pp)}}
   if(l.pxy.length){c.fillStyle=col;c.strokeStyle=me?selc:halo;c.lineWidth=1/(k*ms);for(const q of l.pxy){c.save();c.translate(q[0],q[1]);c.scale(ms,ms);c.fill(l.sh);c.stroke(l.sh);c.restore()}}}
  c.globalAlpha=1;
  if(de){c.setTransform(dpr,0,0,dpr,0,0);c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.font=`600 ${11*bf}px ${V('--cjk')||'serif'}`;c.lineWidth=3*bf;c.strokeStyle=halo;
   for(const l of mn.langs){if(!l.de||mnSel&&mnSel!==l)continue;l.dl.forEach((d,i)=>{if(!d||(d.w*k<70&&!(mnSel===l&&d.w*k>=24)))return;const x=d.c[0]*k+T.x,y=d.c[1]*k+T.y;if(x<-40||y<-20||x>W+40||y>H+20)return;
    const s=Tz(l.dia[i].replace(/方言/g,''));c.globalAlpha=mnSel===l&&mnDia!=null&&mnDia!==i?.5:1;c.fillStyle=dcol(l,i,true);c.strokeText(s,x,y);c.fillText(s,x,y)})}
   c.globalAlpha=1;c.textBaseline='alphabetic';setT(c,T)}}
 if($('oPt').checked&&mode!=='adm'){for(const d of meta.pts){const s=(d.kind==='plate'?7:5)*bf/Math.sqrt(k)/Math.max(1,Math.sqrt(k)/2),[x,y]=d.xy;c.beginPath();
   if(d.kind==='plate'){c.rect(x-s/2,y-s/2,s,s);c.fillStyle=shade(d.r,1);L(.8,'var(--sn-reg)')}else{c.arc(x,y,s/2,0,7);c.fillStyle=shade(d.r,4);L(.9,'var(--paper)')}c.fill();c.stroke()}}
 if($('oLb').checked){c.setTransform(dpr,0,0,dpr,0,0);c.textAlign='center';c.lineJoin='round';c.strokeStyle=V('--sn-halo');c.lineWidth=3*bf;const fam=V('--cjk')||'serif',sx=p=>[p[0]*k+T.x,p[1]*k+T.y];
  const txt=(s,p,dy)=>{const [x,y]=sx(p);if(x<-40||y<-20||x>W+40||y>H+20)return;s=Tz(s);c.strokeText(s,x,y+(dy||0));c.fillText(s,x,y+(dy||0))};
  if(k>=6){c.font=`${9*bf*Math.min(1.6,k/6)}px ${fam}`;c.fillStyle=V('--ink-2');for(const f of feats)if(f.xy)txt(f.lab,f.xy)}
  if(k>=1.8){c.fillStyle=V('--ink');for(const x of meta.pian)if(x.p!=='未分片'){c.font=`700 ${Math.min(13,9+x.a/8)*bf}px ${fam}`;txt(x.p,x.xy,k<3?13*bf:0)}}
  if(k<5){c.font=`700 ${13*bf*k/Math.max(1,k*.8)}px ${fam}`;c.fillStyle=V('--ink');c.globalAlpha=k>2.2?.45:1;for(const x of meta.regs)txt(x.r,x.xy);c.globalAlpha=1}}
 sx2.setTransform(1,0,0,1,0,0);sx2.drawImage(cv,0,0);snapT=T;fig.dataset.paint=(performance.now()-t0).toFixed(1);paintMs=paintMs>90?performance.now()-t0:paintMs*.7+(performance.now()-t0)*.3}

function overlay(){if(!ov)return;ox.setTransform(1,0,0,1,0,0);ox.clearRect(0,0,ov.width,ov.height);setT(ox,T);ox.lineJoin='round';
 if(hov&&hovKind==='c'){ox.lineWidth=1.4/k;ox.strokeStyle=V('--sn-sel');ox.stroke(hov.p2)}
 if(hov&&hovKind==='l'&&hov!==mnSel){ox.lineWidth=1.6/k;ox.strokeStyle=C_(mcol(hov));ox.stroke(hov.pe);if(hov.pp){ox.lineWidth=1.2/k;ox.strokeStyle=V('--sn-sel');ox.stroke(hov.pp)}}
 if(sel){ox.lineWidth=5.5/k;ox.strokeStyle=V('--sn-halo');ox.stroke(sel.p2);ox.lineWidth=2.2/k;ox.strokeStyle=V('--ink');ox.stroke(sel.p2)}}   // halo casing under an ink ring, as on the other maps
// what is under the pointer: a pocket marker, a minority language (its areas, with a few pixels of slack, or a symbol), or a county
function hit(e){const r=fig.getBoundingClientRect(),x=(e.clientX-r.left-T.x)/k,y=(e.clientY-r.top-T.y)/k,sc=1/Math.sqrt(k)/Math.max(1,Math.sqrt(k)/2);
 if($('oPt').checked&&mode!=='adm')for(const d of meta.pts){const s=(d.kind==='plate'?7:5)*bf*sc;if(Math.abs(x-d.xy[0])<s/2+1/k&&Math.abs(y-d.xy[1])<s/2+1/k)return {k:'p',o:d}}
 if(mn&&$('oMn').checked){const ms=6.5*bf*sc,pad=5/k;hc.lineWidth=9/k;
  for(const l of mn.langs)for(const q of l.pxy)if(Math.hypot(x-q[0],y-q[1])<ms*.9)return {k:'l',o:l};
  for(const l of mn.langs)if(l.pp&&x>=l.bb[0]-pad&&x<=l.bb[2]+pad&&y>=l.bb[1]-pad&&y<=l.bb[3]+pad&&(hc.isPointInPath(l.pp,x,y)||hc.isPointInStroke(l.pp,x,y)))return {k:'l',o:l,d:l.dp?l.dp.findIndex(q=>hc.isPointInPath(q,x,y)):-1}}
 for(const f of feats){const b=f.bb;if(x>=b[0][0]&&x<=b[1][0]&&y>=b[0][1]&&y<=b[1][1]&&hc.isPointInPath(f.p2,x,y))return {k:'c',o:f}}
 return null}
function hover(e){if(fig.classList.contains('moving')||e.target.closest&&e.target.closest('.zoom,.pills')){if(hov){hov=null;tip.hidden=true;overlay()}return}const h=hit(e),o=h?h.o:null;fig.style.cursor=h?'pointer':'';
 if(!h){tip.hidden=true}else if(h.k==='c')showTip(e,o);
 else if(h.k==='l')showTip(e,null,`<b>${esc(o.zh)}</b> ${esc(o.en)}<br>${h.d>=0?`<b>${esc(o.dia[h.d])}</b><br>`:''}${esc(o.fam)} · plate ${esc(o.plates.join(', '))}<br><span style="color:var(--ink-3)">${mnCount(o)}</span>`);
 else showTip(e,null,`<b>${esc(o.s||o.p)}</b><br>${esc(o.r)} · ${esc(o.pl)}${o.n?'<br>in '+esc(o.n):''}<br><span style="color:var(--ink-2)">${esc(o.a)}</span>`);
 const kind=h&&h.k!=='p'?h.k:null,ho=kind?o:null;if(ho!==hov){hov=ho;hovKind=kind;overlay()}}

/* ---- Minority languages (少数民族语言卷). The atlas draws most of them as scattered areas or point symbols.
   Each language is one object: its areas and symbols highlight and select together, inside a dotted
   envelope (this site's, not the atlas's) that carries the language when zoomed out. ---- */
const SH={circle:'M0,-.55A.55,.55 0 1,0 0,.55A.55,.55 0 1,0 0,-.55Z',diamond:'M0,-.68L.68,0L0,.68L-.68,0Z',square:'M-.5,-.5H.5V.5H-.5Z',up:'M0,-.66L.62,.48H-.62Z',down:'M0,.66L.62,-.48H-.62Z',hex:'M0,-.6L.52,-.3V.3L0,.6L-.52,.3V-.3Z'};
const MFAM={Bodish:[326,.74,.62,SH.circle],Qiangic:[268,.58,.68,SH.down],Loloish:[14,.78,.60,SH.hex],Jingpho:[48,.80,.58,SH.up],Burmish:[28,.50,.44,SH.diamond],Bai:[160,.30,.72,SH.circle],'Kam-Tai':[150,.60,.42,SH.square],Austroasiatic:[232,.50,.66,SH.hex],'Hmong-Mien':[176,.62,.48,SH.circle],Turkic:[208,.78,.60,SH.diamond],
 Mongolic:[100,.52,.52,SH.square],Tungusic:[188,.55,.50,SH.down],Korean:[300,.40,.74,SH.circle],'Indo-European':[130,.45,.40,SH.diamond],Austronesian:[60,.85,.50,SH.square],Tujia:[84,.45,.45,SH.circle],Mixed:[40,.10,.90,SH.diamond]};
// colours are worked out when the data is built (tools/sinitic/minority/merge.py); on the light page they are darkened a little
function mcol(l){if(!l.col)return 'var(--ink)';if(dark)return l.col;const c=d3.hcl(l.col);c.l-=12;c.c+=6;return c+''}
// a dialect's shade of its language's colour; set wider apart while each dialect has its own envelope (strong: darker, for text)
function dcol(l,i,strong){const c=d3.hcl(mcol(l)),n=l.dia.length,t=n>1?i/(n-1)-.5:0;
 if($('oDe').checked&&n>1){c.h+=t*Math.min(150,40*n);c.l=Math.max(38,Math.min(84,c.l+(i%2?10:-8)));c.c=Math.max(c.c,38)}   // hues spread up to 150° around the language's
 else{c.l=Math.max(34,Math.min(88,c.l+t*30));c.h+=(i%2?9:-9)*(n>2?1:.5)}
 if(strong){c.l=dark?Math.max(c.l,68):Math.min(c.l,46);c.c=Math.max(c.c,40)}return c+''}
const ringD=r=>'M'+r.map(p=>{const q=proj(p);return q[0].toFixed(1)+','+q[1].toFixed(1)}).join('L')+'Z';
function prepMn(){if(!mn)return;for(const l of mn.langs){l.pe=new Path2D(l.env.map(ringD).join(''));
  l.de=l.denv?l.denv.map(rs=>new Path2D(rs.map(ringD).join(''))):null;
  // where a dialect's name goes: the middle of its largest area (w: that area's width on the map, to hide names of small ones)
  l.dl=l.denv?l.dia.map((_,i)=>{let best=null;l.patches.forEach((r,j)=>{if(l.pd[j]!==i)return;const q=r.map(p=>proj(p)),x0=d3.min(q,v=>v[0]),x1=d3.max(q,v=>v[0]),y0=d3.min(q,v=>v[1]),y1=d3.max(q,v=>v[1]),A=(x1-x0)*(y1-y0);
   if(!best||A>best.A){const cc=[(x0+x1)/2,(y0+y1)/2],pp=new Path2D(ringD(r));best={A,w:Math.max(x1-x0,y1-y0),c:hc.isPointInPath(pp,cc[0],cc[1])?cc:q[Math.floor(q.length/2)]}}});
   if(best){const env=l.denv[i].flat().map(p=>proj(p));best.w=Math.max(best.w,d3.max(env,v=>v[0])-d3.min(env,v=>v[0]))}return best}):null;l.pp=l.patches.length?new Path2D(l.patches.map(ringD).join('')):null;l.pxy=l.pts.map(c=>proj(c));l.dp=l.dia?l.dia.map((_,i)=>new Path2D(l.patches.filter((r,j)=>l.pd[j]===i).map(ringD).join(''))):null;l.sh=new Path2D(MFAM[l.fam][3]);
  const box=rs=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const r of rs)for(const p of r){const q=proj(p);if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1]}return [x0,y0,x1,y1]};l.bb=box(l.patches);l.eb=box(l.env)}}
const mnCount=l=>[l.patches.length?l.patches.length+(l.patches.length>1?' separate areas':' area'):'',l.pts.length?l.pts.length+(l.pts.length>1?' point symbols':' point symbol'):''].filter(Boolean).join(' + ');
// which counties a language is drawn in (centre of each area or symbol), worked out once
function mnIndex(){if(!mn||cbox)return;cbox=feats.map(f=>d3.geoBounds(f));const byC=new Map();
 const find=p=>{for(let i=0;i<feats.length;i++){const b=cbox[i];if(p[0]>=b[0][0]&&p[0]<=b[1][0]&&p[1]>=b[0][1]&&p[1]<=b[1][1]&&d3.geoContains(feats[i],p))return feats[i]}};
 for(const l of mn.langs){l.cty=new Map();const cs=[...l.patches.flatMap(r=>[[d3.mean(r,p=>p[0]),d3.mean(r,p=>p[1])],...(r.length>24?r.filter((p,i)=>i%6===0):[])]),...l.pts];
  for(const c of cs){const f=find(c);if(!f)continue;l.cty.set(f,1);const id=f.properties.id;if(!byC.has(id))byC.set(id,new Set());byC.get(id).add(l)}}
 mn.byC=byC}
function mnLegend(){const B=$('mnl');if(!B||!mn)return;
 B.innerHTML=d3.groups(mn.langs,l=>l.fam).map(([fam,ls])=>`<div class="lgh">${esc(fam)}</div>`+ls.map(l=>`<button class="lg p" data-l="${l.id}" aria-pressed="${mnSel===l}"><svg viewBox="-9 -5 18 10" style="border:0;background:none">${l.patches.length?`<rect x="-9" y="-5" width="18" height="10" rx="3" fill="${mcol(l)}"/>`:`<path d="${MFAM[l.fam][3]}" transform="scale(8.5)" fill="${mcol(l)}" stroke="var(--sn-halo)" stroke-width=".12"/>`}</svg>${esc(l.zh)} <span class="en">${esc(l.en)}</span><span class="ct">${l.patches.length||''}${l.patches.length&&l.pts.length?'+':''}${l.pts.length?l.pts.length+'◆':''}</span></button>`+(l.dia&&$('oDe').checked?l.dia.map((d,i)=>`<button class="lg s" data-l="${l.id}" data-d="${i}" aria-pressed="${mnSel===l&&mnDia===i}"><svg viewBox="0 0 34 16"><rect width="34" height="16" fill="${dcol(l,i)}" opacity=".35"/><rect x="1" y="1" width="32" height="14" rx="5" fill="none" stroke="${dcol(l,i)}" stroke-width="2"/></svg>${esc(d)}<span class="ct">${l.pd.filter(x=>x===i).length}</span></button>`).join(''):'')).join('')).join('');
 B.querySelectorAll('button').forEach(b=>b.onclick=()=>{const l=mn.langs.find(x=>x.id===b.dataset.l),d=b.dataset.d!=null?+b.dataset.d:null;if(mnSel===l&&mnDia===d){clearLang();return}if(!$('oMn').checked){$('oMn').checked=true;restyle()}selectLang(l,false,d);
  const pts=(d!=null&&l.denv[d].length?l.denv[d]:l.env).flat().map(p=>proj(p));zoomTo([[d3.min(pts,q=>q[0]),d3.min(pts,q=>q[1])],[d3.max(pts,q=>q[0]),d3.max(pts,q=>q[1])]],9)})}
function clearLang(){mnSel=null;mnDia=null;mnLegend();requestPaint();pills()}
function selectLang(l,quiet,d){mnIndex();mnSel=l;mnDia=d??null;sel=null;mnLegend();requestPaint();overlay();pills();
 const cs=[...l.cty].sort((a,b)=>b[1]-a[1]);
 $('panel').innerHTML=XBTN+`<div><h2 lang="zh">${esc(l.zh)}</h2><div class="path">Minority language · ${esc(l.en)} · ${esc(l.fam)} · plate ${esc(l.plates.join(', '))}</div></div>`+
  `<div><span class="badge">${l.patches.length>1?'Dispersed':l.patches.length?'One area':'Point symbols'}</span> <span class="note">Drawn on the plate as ${mnCount(l)}${l.km2>40?` (about ${d3.format(',')(Math.round(l.km2/100)*100)} km² of colour)`:''}. They are one object here; the dotted outline is this site’s envelope, not the atlas’s.</span></div>`+
  (l.dia?`<div><h3>Dialects</h3>${l.dia.map((d,i)=>`<button type="button" class="lect dia" data-d="${i}" aria-pressed="${mnDia===i}" style="--c:${dcol(l,i)}">${esc(d)}<small>${l.pd.filter(x=>x===i).length} areas${l.denv?` · ${l.denv[i].length} ${l.denv[i].length===1?'envelope':'envelopes'}`:''}</small></button>`).join('')}${$('oDe').checked?'':'<p class="note">Click a dialect, or turn on “Dialect envelopes”, to outline each one on the map.</p>'}</div>`:'')+
  (l.id==='zang'?`<div class="lect" style="--c:${mcol(l)}">For Tibetan’s 76 groups and 308 dialects, <a href="tibetic.html">open The Tibetosphere →</a><small>卫藏 / 康 / 安多 here follow plate C1-25.</small></div>`:'')+
  `<div><h3>Drawn in ${cs.length} ${cs.length===1?'county':'counties'}</h3><div class="chips">${cs.slice(0,60).map(([f,n])=>`<button class="chipbtn" data-id="${esc(f.properties.id)}">${esc(f.properties.n)}${n>1?` <small>${n}</small>`:''}</button>`).join('')}</div></div>`+CLEAR;
 $('panel').querySelectorAll('.chipbtn').forEach(b=>b.onclick=()=>{const g=feats.find(x=>x.properties.id===b.dataset.id);select(g);zoomTo(path.bounds(g),7)});
 $('panel').querySelectorAll('.dia').forEach(b=>b.onclick=()=>{const i=+b.dataset.d;if(mnDia===i){selectLang(l,true,null);return}if(!$('oDe').checked){$('oDe').checked=true;restyle();mnLegend()}selectLang(l,true,i);const pts=l.denv[i].flat().map(p=>proj(p));if(pts.length)zoomTo([[d3.min(pts,q=>q[0]),d3.min(pts,q=>q[1])],[d3.max(pts,q=>q[0]),d3.max(pts,q=>q[1])]],9)});
 if(!quiet&&window.innerWidth<900)$('panel').scrollIntoView({behavior:'smooth',block:'nearest'})}

// counties that share a fill are painted as one shape
function restyle(){if(!cv)return;const by=new Map();
 for(const f of feats){const d=fill(f),dim=!matches(f.properties),key=JSON.stringify(d)+dim;let g=by.get(key);if(!g)by.set(key,g={d,dim,p:new Path2D()});g.p.addPath(f.p2)}
 groups=[...by.values()];$('mnbox').classList.toggle('off',!(mn&&$('oMn').checked));requestPaint()}

const CLEAR='<p class="clear"><button type="button" data-clear="1">Clear selection</button> · or press Esc</p>';
const XBTN='<button type="button" class="x" data-clear="1" aria-label="Clear selection" title="Clear selection (Esc)">×</button>';
/* what is picked, as pills on the map, each with an ×: the selected county or language (and dialect),
   an isolated legend entry, and a plate */
function pills(){const B=$('pills');if(!B)return;const out=[];
 if(sel)out.push(['sel','County',sel.properties.n]);
 if(mnSel)out.push(['sel','Language',mnSel.zh+(mnDia!=null?' · '+mnSel.dia[mnDia]:'')]);
 if(focus)out.push(['focus',mode==='adm'?'Province':'Showing',focus.split('|').join(' › ')]);
 if(plate)out.push(['plate','Plate',plate+' '+(meta.plates.find(x=>x.id===plate)||{}).t]);
 B.innerHTML=out.map(([k,t,v])=>`<span class="pill"><span class="t">${esc(t)}</span><span class="v">${esc(v)}</span><button type="button" data-x="${k}" aria-label="Clear: ${esc(t)} ${esc(v)}" title="Clear">×</button></span>`).join('');
 B.hidden=!out.length}
const EMPTY='<div class="empty">Click a county for every lect the atlas lists for it, with the plate and its wording, or a minority language’s area or symbol. Click a legend entry to isolate a group, 片, 小片 or language.</div>';
function clearSel(){if(mnSel)clearLang();sel=null;overlay();$('panel').innerHTML=EMPTY;pills()}
function lectLine(e){return `${esc(e[0])} › <b style="display:inline">${esc(e[1])}</b>${e[2]?' › '+esc(e[2]):''}`}
function showTip(ev,f,html){if(fig.classList.contains('moving'))return;const r=fig.getBoundingClientRect();
 if(!html){const p=f.properties,st=stOf(p);html=`<b>${esc(p.n)}</b><br>${esc(p.pf)} · ${esc(p.pv)}<br>`+(p.m?lectLine(p.m)+(p.o.length?`<br>+ ${p.o.slice(0,4).map(e=>esc(e[0]==p.m[0]?e[1]+(e[2]?' '+e[2]:''):e[0]+' '+e[1])).join(', ')}${p.o.length>4?' …':''}`:''):'<span style="color:var(--ink-2)">no Chinese dialect listed</span>')+(st!=='whole'&&st!=='none'?`<br><span class="badge">${STX[st][0]}</span>`:'')}
 tip.innerHTML=html;let x=ev.clientX-r.left+14,y=ev.clientY-r.top+14;if(x+270>r.width)x-=290;if(y+130>r.height)y-=140;x=Math.max(16,x);y=Math.max(16,y);tip.style.left=(x-12)+'px';tip.style.top=(y-12)+'px';tip.hidden=false}

/* ---- Sources: titles from the site owner's reading list that name this county, its prefecture or its province
   (data/sinitic/sources.json, built by tools/sinitic/sources.py). Titles stay as written (data-keep). ---- */
let SRC=null,srcP=null,srcN=60,srcQ='';
const cjkOf=s=>{const i=String(s||'').search(/[㐀-鿿]/);return i<0?String(s||''):s.slice(i)};
function sources(){const box=$('srcbox');if(!box||!sel)return;
 if(!SRC){box.innerHTML=`<h3>Sources</h3><p class="note">${srcP===false?'The source list could not be loaded.':'Loading the source list…'}</p>`;return}
 const p=sel.properties,q=srcQ.trim().toLowerCase(),ok=i=>!q||(SRC.E[i][0]+' '+SRC.E[i][2]).toLowerCase().includes(q);
 const self=p.pfc===p.id,own=(SRC.byC[p.id]||[]).concat(self?SRC.byPf[p.id]||[]:[]),pf=self?[]:SRC.byPf[p.pfc]||[],pv=SRC.byPv[p.id.slice(0,2)]||[];
 const secs=[[own,`Naming ${p.n}`],[pf,`${p.pf}, no closer place named`],[pv,`${p.pv}, no closer place named`]];
 const total=secs.reduce((n,x)=>n+x[0].length,0);let left=srcN,more=0;
 const item=i=>{const e=SRC.E[i];return `<li><div class="t">${esc(e[0])}</div><div class="in">${esc(cjkOf(e[1]))}${e[2]&&e[2]!==e[1]?' › '+esc(e[2]):''}${e[3]?` · ［${esc(e[3])}］`:''}${e[5]?' · <i>historical</i>':''}${e[4]?' · <i title="The title names no place; placed by its heading in the list">by heading</i>':''}</div></li>`};
 const body=secs.map(([ids,t])=>{const m=ids.filter(ok);if(!m.length)return '';const sh=m.slice(0,Math.max(0,left));left-=sh.length;more+=m.length-sh.length;
  return sh.length?`<div class="lvh">${esc(t)} <span class="n">${m.length}</span></div><ol class="src" data-keep>${sh.map(item).join('')}</ol>`:''}).join('');
 const had=document.activeElement&&document.activeElement.id==='srcq',pos=had?document.activeElement.selectionStart:0;
 box.innerHTML=`<h3>Sources <span class="n">${own.length} on the county · ${secs[1][0].length} prefecture-wide · ${pv.length} province-wide</span></h3>`+
  (total?`<input type="search" id="srcq" placeholder="Filter titles" value="${esc(srcQ)}" aria-label="Filter sources" data-keep>`:'<p class="note">No title in the list names this county, its prefecture or its province.</p>')+
  (total&&!body?'<p class="note">Nothing matches.</p>':body)+(more?`<p class="clear"><button type="button" id="srcmore">Show ${Math.min(more,200)} more</button> · ${more} not shown</p>`:'');
 if(had){const i=$('srcq');if(i){i.focus();i.setSelectionRange(pos,pos)}}}
$('panel').addEventListener('input',e=>{if(e.target.id==='srcq'){srcQ=e.target.value;srcN=60;sources()}});
$('panel').addEventListener('click',e=>{if(e.target.id==='srcmore'){srcN+=200;sources()}});
function select(f,quiet){if(mnSel)clearLang();mnIndex();sel=f;const p=f.properties,st=stOf(p);overlay();pills();
 const ml=mn&&mn.byC.get(p.id)?[...mn.byC.get(p.id)]:[];
 const es=[p.m,...p.o].filter(Boolean);
 $('panel').innerHTML=XBTN+`<div><h2 lang="zh">${esc(p.n)}</h2><div class="path">County · ${esc(p.pf)} · ${esc(p.pv)} · <span class="code">${esc(p.id)}</span></div></div><div><span class="badge">${STX[st][0]}</span> <span class="note">${STX[st][1]}</span>`+
  es.map((e,i)=>`<div class="lect" style="--c:${colE(e)}">${i===0&&(st==='split'||st==='partial')?'<span class="main">main</span>':''}${i===0&&st==='tie'?'<span class="main">listed equally</span>':''}${lectLine(e)}<small>${esc(e[3])}${e[4]?' · “'+esc(e[4])+'”':''}</small>${NOTE[e[1]]&&!(e[1]==='粤北片')?`<small>${esc(NOTE[e[1]])}</small>`:''}${SUBN[e[2]]?`<small>${esc(SUBN[e[2]])}</small>`:''}</div>`).join('')+
  '</div>'+(ml.length?`<div><h3>Minority languages drawn here</h3><div class="chips">${ml.map(l=>`<button class="chipbtn ml" data-l="${l.id}" style="--c:${mcol(l)}">${esc(l.zh)} <small>${esc(l.en)}</small></button>`).join('')}</div></div>`:'')+(p.m&&p.m[2]?`<div><h3>Same 小片</h3><div class="chips">${feats.filter(g=>g!==f&&g.properties.m&&g.properties.m[0]===p.m[0]&&g.properties.m[1]===p.m[1]&&g.properties.m[2]===p.m[2]).slice(0,40).map(g=>`<button class="chipbtn" data-id="${esc(g.properties.id)}">${esc(g.properties.n)}</button>`).join('')}</div></div>`:'')+'<div id="srcbox"></div>'+CLEAR;srcN=60;srcQ='';sources();
 $('panel').querySelectorAll('.chipbtn').forEach(b=>b.onclick=()=>{if(b.dataset.l){selectLang(mn.langs.find(x=>x.id===b.dataset.l));return}const g=feats.find(x=>x.properties.id===b.dataset.id);select(g);zoomTo(path.bounds(g),6)});
 if(!quiet&&window.innerWidth<900)$('panel').scrollIntoView({behavior:'smooth',block:'nearest'})}

function zoomTo([[x0,y0],[x1,y1]],max){const W=fig.clientWidth,H=fig.clientHeight,s=Math.min(max||8,.85/Math.max((x1-x0)/W,(y1-y0)/H));
 zs().transition().duration(700).call(zoom.transform,d3.zoomIdentity.translate(W/2,H/2).scale(Math.max(1,s)).translate(-(x0+x1)/2,-(y0+y1)/2))}
function zoomPlate(){const P=meta.plates.find(x=>x.id===plate);if(!P){zs().transition().call(zoom.transform,d3.zoomIdentity);return}
 const [a,b,c,d]=P.b,pts=[[a,b],[c,b],[a,d],[c,d]].map(q=>proj(q));zoomTo([[d3.min(pts,q=>q[0]),d3.min(pts,q=>q[1])],[d3.max(pts,q=>q[0]),d3.max(pts,q=>q[1])]],12)}
function plates(){$('plates').innerHTML=`<button type="button" data-p="" aria-pressed="${!plate}"><b>All</b></button>`+meta.plates.map(x=>`<button type="button" data-p="${x.id}" aria-pressed="${plate===x.id}" title="${esc(x.t)}"><b>${x.id.replace('B1-','')}</b>${esc(x.t)}</button>`).join('');
 $('plates').querySelectorAll('button').forEach(b=>b.onclick=()=>{plate=b.dataset.p||null;plates();restyle();zoomPlate()});pills()}

document.querySelectorAll('input[name=by]').forEach(b=>b.onchange=()=>{mode=b.value;focus=null;legend();restyle();if(sel)select(sel,true)});
['oSub','oMix','oPt','oRv','oLb','oMn','oCo'].forEach(id=>$(id).onchange=restyle);
$('oDe').onchange=()=>{if($('oDe').checked&&!$('oMn').checked)$('oMn').checked=true;restyle();mnLegend();if(mnSel)selectLang(mnSel,true,mnDia)};
// the × on each pill
$('pills').addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x;
 if(x==='sel')clearSel();else if(x==='focus'){focus=null;legend();restyle()}else if(x==='plate'){plate=null;plates();restyle()}});
['mousedown','touchstart','pointerdown','dblclick','wheel'].forEach(t=>$('pills').addEventListener(t,e=>e.stopPropagation(),{passive:true}));
// opacity of the Chinese dialect layer: half while the minority layer is over it, full without it, until the slider is moved by hand
let opSet=false;const opShow=()=>{$('oOpV').textContent=$('oOp').value+'%'};
$('oOp').oninput=()=>{opSet=true;opShow();requestPaint()};
$('oMn').addEventListener('change',()=>{if(!opSet){$('oOp').value=$('oMn').checked?50:100;opShow();requestPaint()}});
$('zin').onclick=()=>zs().transition().call(zoom.scaleBy,1.6);$('zout').onclick=()=>zs().transition().call(zoom.scaleBy,1/1.6);$('zfit').onclick=()=>{plate=null;plates();restyle();zs().transition().call(zoom.transform,d3.zoomIdentity)};
$('panel').addEventListener('click',e=>{if(e.target.closest('[data-clear]'))clearSel()});
mapEscape(()=>{if(sel||mnSel)clearSel();else if(focus){focus=null;legend();restyle()}else if(plate){plate=null;plates();restyle()}});
// search: counties and minority languages, in one results list (mapsearch.js)
let INDEX=[];
function buildSearch(){const both=s=>s+' '+toT(s);
 INDEX=feats.map(f=>({k:'county',label:f.properties.n,sub:f.properties.pf+' · '+f.properties.pv,f:mapFold(both(f.properties.n+' '+f.properties.pf)),feat:f}))
  .concat(mn?mn.langs.map(l=>({k:'language',label:l.zh,sub:l.en,f:mapFold(both(l.zh+' '+(l.dia||[]).join(' '))+' '+l.en+' '+l.fam),lang:l})):[])}
mapSearch($('q'),$('results'),
 s=>INDEX.filter(x=>x.f.includes(s)).sort((a,b)=>(a.f.startsWith(s)?0:1)-(b.f.startsWith(s)?0:1)||(a.k==='language'?0:1)-(b.k==='language'?0:1)||a.label.length-b.label.length).slice(0,12).map(x=>({...x,label:Tz(x.label),sub:Tz(x.sub)})),
 h=>{if(h.lang){if(!$('oMn').checked){$('oMn').checked=true;restyle()}selectLang(h.lang);return}select(h.feat);zoomTo(path.bounds(h.feat),7)});
const reTheme=()=>{if(!feats)return;const d=isDark();if(d!==dark){dark=d;draw();legend();statusLegend();mnLegend()}};
new MutationObserver(reTheme).observe(document.documentElement,{attributes:true,attributeFilter:['class']});

Promise.all(['cn.topo.json','ctx.topo.json','meta.json','minority.json','coast.json','s2t.json'].map(u=>fetch('data/sinitic/'+u+'?v=12').then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json()}))).then(([a,b,c,m,co,st])=>{
 topo=a;ctx=b;meta=c;mn=m;coast=co;S2T=st;setScript(script,true);for(const [,ls] of d3.groups(mn.langs,l=>l.fam))ls.forEach((l,i)=>l.fi=i);feats=topojson.feature(topo,topo.objects.c).features;dark=isDark();
 for(const x of meta.pian)PK.set(x.r+'|'+x.p,x.k);
 const pv=[...new Set(feats.map(f=>f.properties.pv))];
 for(const [p,fs] of d3.groups(feats,f=>f.properties.pv)){const hue=(pv.indexOf(p)*47)%360;[...new Set(fs.map(f=>f.properties.pfc))].forEach((c,i)=>admCol.set(c,d3.hsl(hue,.35+.15*(i%3)/2,.74+.1*((i*7)%4)/3)+''))}
 buildSearch();
 srcP=fetch('data/sinitic/sources.json?v=1').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(d=>{SRC=d;sources()}).catch(()=>{srcP=false;sources()});
 $('status').remove();$('panel').innerHTML=EMPTY;plates();legend();statusLegend();draw();mnLegend();pills();if(script==='t')convTree(PAGE);
 const ro=new ResizeObserver(()=>{clearTimeout(ro.t);ro.t=setTimeout(draw,150)});ro.observe(fig);
}).catch(err=>{const l=$('status');if(l)l.textContent='Could not load map data: '+err.message;console.error(err)});
}

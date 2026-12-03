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
let topo,ctx,meta,feats,mode='pian',focus=null,plate=null,sel=null,k=1,svg,gz,proj,path,zoom,bf=1,dark=false,T=d3.zoomIdentity,kc=1,zt=0,mn=null,mnSel=null,cbox=null;
const PK=new Map(),admCol=new Map();
const isDark=()=>!document.documentElement.classList.contains('lights');
function shade(r,v,mute){const b=HSL[r];if(!b)return 'var(--sn-nm)';let [h,s,l]=b;v=Math.max(0,v||0);h+=DH[v%5];l+=DL[v%5];if(mute)s*=.45;
 if(dark){l=.22+(l-.5)*.6;s*=.85}return d3.hsl(h,s,Math.min(.92,Math.max(.12,l)))+''}
const kOf=e=>e?(PK.get(e[0]+'|'+e[1])??0):0;
const colE=e=>!e?'var(--sn-nm)':mode==='reg'?shade(e[0],0):shade(e[0],kOf(e),e[1]==='未分片');
const pats=new Set();
function pat(id,html,w,rot){if(!pats.has(id)){pats.add(id);const pt=svg.select('defs').append('pattern').attr('id',id).attr('class','pt').attr('patternUnits','userSpaceOnUse').attr('width',w).attr('height',w).html(html);if(rot)pt.attr('data-r',1)}return `url(#${id})`}
function stripe(cs){cs=cs.filter(Boolean);const id='s'+(dark?'d':'')+cs.join('_').replace(/[^\w]/g,'');const w=cs.length*5;
 return pat(id,cs.map((c,i)=>`<rect x="${i*5}" width="5" height="${w}" fill="${c}"/>`).join(''),w,1)}
function fill(f){const p=f.properties;
 if(mode==='adm')return admCol.get(p.pfc)||'var(--sn-nm)';
 if(p.st==='none'||!p.m||p.st==='enclave')return 'var(--sn-nm)';
 if(p.st==='inferred'){const c=colE(p.m);return pat('i'+(dark?'d':'')+c.replace(/[^\w]/g,''),`<rect width="6" height="6" fill="var(--sn-nm)"/><rect width="6" height="6" fill="${c}" opacity=".55"/><circle cx="3" cy="3" r=".7" fill="var(--ink)" opacity=".35"/>`,6)}
 if(!$('oMix').checked||p.st==='whole')return colE(p.m);
 if(p.st==='partial')return stripe([colE(p.m),'var(--sn-nm)']);
 const ok=p.o.filter(e=>!/少量|少数|岛|村庄|一带|移民村|也有|部分居民|一些村镇|零散|城区也通行/.test(e[4]||'')||/除外|以外/.test(e[4]||''));
 const cs=[...new Set([colE(p.m),...ok.map(colE)])];
 return cs.length>1?stripe(cs.slice(0,3)):colE(p.m)}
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
 L.querySelectorAll('[data-f]').forEach(b=>{const go=ev=>{ev.preventDefault();ev.stopPropagation();focus=focus===b.dataset.f?null:b.dataset.f;legend();restyle()};b.onclick=go;b.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' ')go(ev)}})}

function statusLegend(){const a=shade('中原官话',0),b=shade('江淮官话',2),c=shade('吴语',0);
 const st=(cs)=>'<g>'+[0,8,16,24,32].map((x,i)=>`<path d="M${x-8} 16L${x+8} 0" stroke="${cs[i%cs.length]}" stroke-width="5.7"/>`).join('')+'</g>';
 const sws={whole:`<rect width="34" height="16" fill="${a}"/>`,split:`<rect width="34" height="16" fill="${a}"/>`+st([a,c]),tie:`<rect width="34" height="16" fill="${a}"/>`+st([a,c]),partial:`<rect width="34" height="16" fill="${a}"/>`+st([a,'var(--sn-nm)']),enclave:'<rect width="34" height="16" fill="var(--sn-nm)"/><circle cx="17" cy="8" r="4" fill="var(--accent)" stroke="var(--paper)"/>',inferred:`<rect width="34" height="16" fill="var(--sn-nm)"/><rect width="34" height="16" fill="${a}" opacity=".55"/>`,none:'<rect width="34" height="16" fill="var(--sn-nm)"/>'};
 const cnt=d3.rollup(feats,v=>v.length,f=>stOf(f.properties));
 $('stl').innerHTML=Object.entries(STX).map(([s,[t,d]])=>`<svg viewBox="0 0 34 16" style="overflow:hidden">${sws[s]}</svg><span><b>${t}</b> · ${cnt.get(s)||0}<br><span style="color:var(--ink-2)">${d}</span></span>`).join('')}

function draw(){const W=fig.clientWidth,H=fig.clientHeight;bf=Math.max(.6,Math.min(1,Math.min(W,H*1.3)/900));dark=isDark();
 const cov={type:'FeatureCollection',features:feats.filter(f=>f.properties.m)};
 proj=d3.geoConicEqualArea().parallels([25,47]).rotate([-105,0]).fitExtent([[16,16],[W-56,H-16]],cov);path=d3.geoPath(proj).digits(2);
 d3.select(fig).select('svg').remove();pats.clear();
 svg=d3.select(fig).insert('svg',':first-child').attr('id','map').attr('viewBox',`0 0 ${W} ${H}`).attr('width',W).attr('height',H);svg.append('defs');gz=svg.append('g');
 const o=ctx.objects;
 gz.append('path').datum(topojson.feature(ctx,o.w_countries)).attr('d',path).attr('fill','var(--sn-land)').attr('stroke','var(--sn-pv)').attr('stroke-width',.5).attr('vector-effect','non-scaling-stroke');
 gz.append('path').datum(topojson.feature(ctx,o.w_ocean)).attr('d',path).attr('fill','var(--tm-sea)');
 gz.append('g').attr('id','cty').selectAll('path').data(feats).join('path').attr('class','cty').attr('d',path)
  .on('pointermove',(e,f)=>showTip(e,f)).on('pointerleave',()=>tip.hidden=true).on('click',(e,f)=>select(f));
 gz.append('path').datum(topojson.feature(ctx,o.w_lakes)).attr('d',path).attr('fill','var(--tm-sea)').attr('pointer-events','none');
 gz.append('g').attr('id','rv').selectAll('path').data(topojson.feature(ctx,o.w_rivers).features).join('path').attr('class','rv').attr('d',path);
 const C=topo.objects.c,m=(a,i)=>a.properties.m?a.properties.m[i]:'∅',tg=a=>a.properties.m?topOf(a.properties.m[0]):'∅';
 gz.append('path').attr('id','mv').attr('class','mv').datum(topojson.mesh(topo,C,(a,b)=>a!==b&&a.properties.pv!==b.properties.pv));
 gz.append('path').attr('id','ms').attr('class','ms').datum(topojson.mesh(topo,C,(a,b)=>a!==b&&a.properties.m&&b.properties.m&&m(a,0)===m(b,0)&&m(a,1)===m(b,1)&&m(a,2)!==m(b,2)));
 gz.append('path').attr('id','mp').attr('class','mp').datum(topojson.mesh(topo,C,(a,b)=>a!==b&&a.properties.m&&b.properties.m&&m(a,0)===m(b,0)&&m(a,1)!==m(b,1)));
 gz.append('path').attr('id','mr').attr('class','mr').datum(topojson.mesh(topo,C,(a,b)=>a!==b&&tg(a)===tg(b)&&m(a,0)!==m(b,0)));
 gz.append('path').attr('id','mg').attr('class','mg').datum(topojson.mesh(topo,C,(a,b)=>a!==b&&tg(a)!==tg(b)));
 gz.append('path').attr('class','nat').datum(topojson.feature(ctx,o.w_border));
 gz.selectAll('#mv,#ms,#mp,#mr,#mg,.nat').attr('d',path);
 drawMn();
 gz.append('path').attr('id','selp').attr('class','selp');
 gz.append('g').attr('id','pt').selectAll('g').data(meta.pts).join('g')
  .html(d=>d.kind==='plate'?`<rect fill="${shade(d.r,1)}" stroke="var(--sn-reg)" stroke-width=".8"/>`:`<circle fill="${shade(d.r,4)}" stroke="var(--paper)" stroke-width=".9"/>`)
  .on('pointermove',(e,d)=>showTip(e,null,`<b>${esc(d.s||d.p)}</b><br>${esc(d.r)} · ${esc(d.pl)}${d.n?'<br>in '+esc(d.n):''}<br><span style="color:var(--ink-2)">${esc(d.a)}</span>`)).on('pointerleave',()=>tip.hidden=true)
  .on('click',(e,d)=>{const f=d.id?feats.find(f=>f.properties.id===d.id):feats.find(f=>d3.geoContains(f,d.c));if(f)select(f)});
 const lb=gz.append('g').attr('id','lb');
 lb.append('g').attr('id','lc').selectAll('text').data(feats.filter(f=>f.properties.c)).join('text').attr('class','c').attr('text-anchor','middle').attr('fill','var(--ink-2)').attr('x',f=>proj(f.properties.c)[0]).attr('y',f=>proj(f.properties.c)[1])
  .text(f=>f.properties.n.replace(/(各族|[一-鿿]{1,2}族)+自治(县|旗)$/,'$2').replace(/^(.{2,})[县市区旗]$/,'$1'));
 lb.append('g').attr('id','lp').selectAll('text').data(meta.pian.filter(x=>x.p!=='未分片')).join('text').attr('class','p').attr('text-anchor','middle').attr('font-weight',700).attr('x',d=>proj(d.pt)[0]).attr('y',d=>proj(d.pt)[1]).attr('font-size',d=>(Math.min(13,9+d.a/8)/13).toFixed(3)+'em').text(x=>x.p);
 lb.append('g').attr('id','lr').selectAll('text').data(meta.regs).join('text').attr('class','r').attr('text-anchor','middle').attr('font-weight',700).attr('x',d=>proj(d.pt)[0]).attr('y',d=>proj(d.pt)[1]).attr('fill','var(--sn-reg)').attr('letter-spacing','.2em').text(x=>x.r);
 gz.select('#pt').selectAll('g').each(d=>{d.xy=proj(d.c)});
 // Zoom lives on the map box. Panning only moves the SVG as one composited layer (no repaint);
 // a change of scale stretches that layer and is redrawn sharp once the gesture pauses.
 if(!zoom){zoom=d3.zoom().scaleExtent([1,40]).on('zoom',e=>{T=e.transform;applyT();if(T.k!==kc){clearTimeout(zt);zt=setTimeout(commit,140)}})
   .on('start',()=>{tip.hidden=true;fig.classList.add('moving')}).on('end',()=>fig.classList.remove('moving'));
  zs().call(zoom).on('dblclick.zoom',null)}
 zoom.extent([[0,0],[W,H]]).translateExtent([[-W*.2,-H*.2],[W*1.2,H*1.2]]);
 restyle();commit();if(sel)select(sel,true);if(mnSel)selectLang(mnSel,true);if(plate)zoomPlate(false)}

const zs=()=>d3.select(fig);
function applyT(){svg.style('transform',`translate(${T.x}px,${T.y}px) scale(${T.k/kc})`)}
function commit(){clearTimeout(zt);kc=k=T.k;gz.attr('transform',`scale(${kc})`);applyT();scaleBits()}

function scaleBits(){svg.selectAll('pattern.pt').attr('patternTransform',function(){return (this.dataset.r?'rotate(45) ':'')+`scale(${1/k})`});
 gz.select('#pt').selectAll('g').each(function(d){const [x,y]=d.xy,s=(d.kind==='plate'?7:5)*bf/Math.sqrt(k)/Math.max(1,Math.sqrt(k)/2);const g=d3.select(this);
  g.select('rect').attr('x',x-s/2).attr('y',y-s/2).attr('width',s).attr('height',s);g.select('circle').attr('cx',x).attr('cy',y).attr('r',s/2)});
 // label sizes are set on the three groups and inherited, not on each of ~3,000 texts
 const lb=gz.select('#lb').attr('stroke-width',3*bf/k);
 lb.select('#lr').attr('display',k<5?null:'none').attr('font-size',13*bf/Math.max(1,k*.8)).attr('opacity',k>2.2?.45:1);
 lb.select('#lp').attr('display',k>=1.8?null:'none').attr('font-size',13*bf/k).attr('transform',k<3?`translate(0,${13*bf/k})`:null);
 lb.select('#lc').attr('display',k>=6?null:'none').attr('font-size',9*bf/k);
 const ms=6.5*bf/Math.sqrt(k)/Math.max(1,Math.sqrt(k)/2);
 gz.select('#mn').classed('far',k<2.5).selectAll('g.mp').attr('transform',d=>`translate(${d.xy[0]},${d.xy[1]}) scale(${ms})`)}

/* ---- Minority languages (少数民族语言卷). The atlas draws most of them as scattered areas or point symbols.
   Each language is one object: its areas and symbols highlight and select together, inside a dotted
   envelope (this site's, not the atlas's) that carries the language when zoomed out. ---- */
const SH={circle:'M0,-.55A.55,.55 0 1,0 0,.55A.55,.55 0 1,0 0,-.55Z',diamond:'M0,-.68L.68,0L0,.68L-.68,0Z',square:'M-.5,-.5H.5V.5H-.5Z',up:'M0,-.66L.62,.48H-.62Z',down:'M0,.66L.62,-.48H-.62Z',hex:'M0,-.6L.52,-.3V.3L0,.6L-.52,.3V-.3Z'};
const MFAM={Bodish:[326,.74,.62,SH.circle],Qiangic:[268,.58,.68,SH.down],Loloish:[14,.78,.60,SH.hex],Jingpho:[48,.80,.58,SH.up],Burmish:[28,.50,.44,SH.diamond],Bai:[160,.30,.72,SH.circle],'Kam-Tai':[150,.60,.42,SH.square],Austroasiatic:[232,.50,.66,SH.hex],'Hmong-Mien':[176,.62,.48,SH.circle],Turkic:[208,.78,.60,SH.diamond],
 Mongolic:[100,.52,.52,SH.square],Tungusic:[188,.55,.50,SH.down],Korean:[300,.40,.74,SH.circle],'Indo-European':[130,.45,.40,SH.diamond],Austronesian:[60,.85,.50,SH.square],Tujia:[84,.45,.45,SH.circle],Mixed:[40,.10,.90,SH.diamond]};
const MDH=[0,-26,30,-14,44,16,-38,8,-20,36,-8,22],MDL=[0,.10,-.07,.13,-.11,.05,.02,-.14,.16,-.04,.08,-.09];
function mcol(l){if(l.fam==='Mixed')return 'var(--ink)';const [h,s,L]=MFAM[l.fam];return d3.hsl(h+MDH[l.fi%12],s,Math.min(.9,L+MDL[l.fi%12]))+''}
const ringD=r=>'M'+r.map(p=>{const q=proj(p);return q[0].toFixed(1)+','+q[1].toFixed(1)}).join('L')+'Z';
function drawMn(){if(!mn)return;
 const L=gz.append('g').attr('id','mn').selectAll('g').data(mn.langs).join('g').attr('class','ml').style('--c',mcol);
 L.append('path').attr('class','env').attr('d',l=>l.env.map(ringD).join(''))
  .attr('fill',l=>{const c=mcol(l);return pat('mn'+l.id,`<rect width="5" height="5" fill="${c}" opacity=".13"/><circle cx="2.5" cy="2.5" r=".8" fill="${c}"/>`,5)});
 L.filter(l=>l.patches.length).append('path').attr('class','pa').attr('d',l=>l.patches.map(ringD).join(''));
 L.selectAll('g.mp').data(l=>l.pts.map(c=>({l,xy:proj(c)}))).join('g').attr('class','mp')
  .html(d=>`<circle class="hit" r="1.3"/><path d="${MFAM[d.l.fam][3]}"/>`);
 L.filter(l=>l.patches.length).append('path').attr('class','hit').attr('d',l=>l.patches.map(ringD).join(''));
 L.on('pointermove',(e,l)=>showTip(e,null,`<b>${esc(l.zh)}</b> ${esc(l.en)}<br>${esc(l.fam)} · plate ${esc(l.plates.join(', '))}<br><span style="color:var(--ink-3)">${mnCount(l)}</span>`))
  .on('pointerleave',()=>tip.hidden=true).on('click',(e,l)=>selectLang(l))}
const mnCount=l=>[l.patches.length?l.patches.length+(l.patches.length>1?' separate areas':' area'):'',l.pts.length?l.pts.length+(l.pts.length>1?' point symbols':' point symbol'):''].filter(Boolean).join(' + ');
// which counties a language is drawn in (centre of each area or symbol), worked out once
function mnIndex(){if(!mn||cbox)return;cbox=feats.map(f=>d3.geoBounds(f));const byC=new Map();
 const find=p=>{for(let i=0;i<feats.length;i++){const b=cbox[i];if(p[0]>=b[0][0]&&p[0]<=b[1][0]&&p[1]>=b[0][1]&&p[1]<=b[1][1]&&d3.geoContains(feats[i],p))return feats[i]}};
 for(const l of mn.langs){l.cty=new Map();const cs=[...l.patches.flatMap(r=>[[d3.mean(r,p=>p[0]),d3.mean(r,p=>p[1])],...(r.length>24?r.filter((p,i)=>i%6===0):[])]),...l.pts];
  for(const c of cs){const f=find(c);if(!f)continue;l.cty.set(f,1);const id=f.properties.id;if(!byC.has(id))byC.set(id,new Set());byC.get(id).add(l)}}
 mn.byC=byC}
function mnLegend(){const B=$('mnl');if(!B||!mn)return;
 B.innerHTML=d3.groups(mn.langs,l=>l.fam).map(([fam,ls])=>`<div class="mnf">${esc(fam)}</div>`+ls.map(l=>`<button class="lg p" data-l="${l.id}" aria-pressed="${mnSel===l}"><svg viewBox="-9 -5 18 10" style="border:0;background:none">${l.patches.length?`<rect x="-9" y="-5" width="18" height="10" rx="3" fill="${mcol(l)}"/>`:`<path d="${MFAM[l.fam][3]}" transform="scale(8.5)" fill="${mcol(l)}" stroke="var(--sn-halo)" stroke-width=".12"/>`}</svg>${esc(l.zh)} <span class="en">${esc(l.en)}</span><span class="ct">${l.patches.length||''}${l.patches.length&&l.pts.length?'+':''}${l.pts.length?l.pts.length+'◆':''}</span></button>`).join('')).join('');
 B.querySelectorAll('button').forEach(b=>b.onclick=()=>{const l=mn.langs.find(x=>x.id===b.dataset.l);if(mnSel===l){clearLang();return}if(!$('oMn').checked){$('oMn').checked=true;restyle()}selectLang(l);
  const pts=l.env.flat().map(p=>proj(p));zoomTo([[d3.min(pts,q=>q[0]),d3.min(pts,q=>q[1])],[d3.max(pts,q=>q[0]),d3.max(pts,q=>q[1])]],9)})}
function clearLang(){mnSel=null;gz.select('#mn').classed('pick',false).selectAll('g.ml').classed('on',false);mnLegend()}
function selectLang(l,quiet){mnIndex();mnSel=l;sel=null;gz.select('#selp').attr('d',null);
 gz.select('#mn').classed('pick',true).selectAll('g.ml').classed('on',d=>d===l);mnLegend();
 const cs=[...l.cty].sort((a,b)=>b[1]-a[1]);
 $('panel').innerHTML=`<div><div class="eyebrow">Minority language · plate ${esc(l.plates.join(', '))}</div><h2 lang="zh">${esc(l.zh)}</h2><p class="ad">${esc(l.en)} · ${esc(l.fam)}</p></div>`+
  `<div><span class="badge">${l.patches.length>1?'Dispersed':l.patches.length?'One area':'Point symbols'}</span> <span class="note">Drawn on the plate as ${mnCount(l)}${l.km2>40?` (about ${d3.format(',')(Math.round(l.km2/100)*100)} km² of colour)`:''}. They are one object here; the dotted outline is this site’s envelope, not the atlas’s.</span></div>`+
  (l.id==='zang'?`<div class="lect" style="--c:${mcol(l)}">Tibetan is shown here as the atlas draws it. For its 76 groups and 308 dialects, <a href="tibetic.html">open The Tibetosphere →</a><small>The 卫藏 / 康 / 安多 division of plate C1-25 is not in this preview.</small></div>`:'')+
  `<div><h3>Drawn in ${cs.length} ${cs.length===1?'county':'counties'}</h3><div class="chips">${cs.slice(0,60).map(([f,n])=>`<button class="chipbtn" data-id="${esc(f.properties.id)}">${esc(f.properties.n)}${n>1?` <small>${n}</small>`:''}</button>`).join('')}</div></div>`;
 $('panel').querySelectorAll('.chipbtn').forEach(b=>b.onclick=()=>{const g=feats.find(x=>x.properties.id===b.dataset.id);select(g);zoomTo(path.bounds(g),7)});
 if(!quiet&&window.innerWidth<900)$('panel').scrollIntoView({behavior:'smooth',block:'nearest'})}

function restyle(){if(!gz)return;gz.selectAll('path.cty').attr('fill',fill).classed('dim',f=>!matches(f.properties));
 gz.select('#pt').attr('display',$('oPt').checked&&mode!=='adm'?null:'none');gz.select('#rv').attr('display',$('oRv').checked?null:'none');
 gz.select('#lb').attr('display',$('oLb').checked?null:'none');gz.select('#mp').attr('display',mode==='pian'?null:'none');gz.select('#ms').attr('display',mode==='pian'&&$('oSub').checked?null:'none');
 gz.select('#mr').attr('display',mode==='adm'?'none':null);const on=mn&&$('oMn').checked;gz.select('#mn').attr('display',on?null:'none');gz.select('#cty').attr('opacity',on?.5:null);$('mnbox').classList.toggle('off',!on);gz.select('#mv').attr('opacity',mode==='adm'?1:.55)}

function lectLine(e){return `${esc(e[0])} › <b style="display:inline">${esc(e[1])}</b>${e[2]?' › '+esc(e[2]):''}`}
function showTip(ev,f,html){if(fig.classList.contains('moving'))return;const r=fig.getBoundingClientRect();
 if(!html){const p=f.properties,st=stOf(p);html=`<b>${esc(p.n)}</b><br>${esc(p.pf)} · ${esc(p.pv)}<br>`+(p.m?lectLine(p.m)+(p.o.length?`<br>+ ${p.o.slice(0,4).map(e=>esc(e[0]==p.m[0]?e[1]+(e[2]?' '+e[2]:''):e[0]+' '+e[1])).join(', ')}${p.o.length>4?' …':''}`:''):'<span style="color:var(--ink-2)">no Chinese dialect listed</span>')+(st!=='whole'&&st!=='none'?`<br><span class="badge">${STX[st][0]}</span>`:'')}
 tip.innerHTML=html;let x=ev.clientX-r.left+14,y=ev.clientY-r.top+14;if(x+270>r.width)x-=290;if(y+130>r.height)y-=140;tip.style.left=(x-12)+'px';tip.style.top=(y-12)+'px';tip.hidden=false}

function select(f,quiet){if(mnSel)clearLang();mnIndex();sel=f;const p=f.properties,st=stOf(p);gz.select('#selp').attr('d',path(f));
 const ml=mn&&mn.byC.get(p.id)?[...mn.byC.get(p.id)]:[];
 const es=[p.m,...p.o].filter(Boolean);
 $('panel').innerHTML=`<div><div class="eyebrow">County</div><h2 lang="zh">${esc(p.n)}</h2><p class="ad">${esc(p.pf)} · ${esc(p.pv)} · <span class="code">${esc(p.id)}</span></p></div><div><span class="badge">${STX[st][0]}</span> <span class="note">${STX[st][1]}</span>`+
  es.map((e,i)=>`<div class="lect" style="--c:${colE(e)}">${i===0&&(st==='split'||st==='partial')?'<span class="main">main</span>':''}${i===0&&st==='tie'?'<span class="main">listed equally</span>':''}${lectLine(e)}<small>${esc(e[3])}${e[4]?' · “'+esc(e[4])+'”':''}</small>${NOTE[e[1]]&&!(e[1]==='粤北片')?`<small>${esc(NOTE[e[1]])}</small>`:''}${SUBN[e[2]]?`<small>${esc(SUBN[e[2]])}</small>`:''}</div>`).join('')+
  '</div>'+(ml.length?`<div><h3>Minority languages drawn here</h3><div class="chips">${ml.map(l=>`<button class="chipbtn ml" data-l="${l.id}" style="--c:${mcol(l)}">${esc(l.zh)} <small>${esc(l.en)}</small></button>`).join('')}</div></div>`:'')+(p.m&&p.m[2]?`<div><h3>Same 小片</h3><div class="chips">${feats.filter(g=>g!==f&&g.properties.m&&g.properties.m[0]===p.m[0]&&g.properties.m[1]===p.m[1]&&g.properties.m[2]===p.m[2]).slice(0,40).map(g=>`<button class="chipbtn" data-id="${esc(g.properties.id)}">${esc(g.properties.n)}</button>`).join('')}</div></div>`:'');
 $('panel').querySelectorAll('.chipbtn').forEach(b=>b.onclick=()=>{if(b.dataset.l){selectLang(mn.langs.find(x=>x.id===b.dataset.l));return}const g=feats.find(x=>x.properties.id===b.dataset.id);select(g);zoomTo(path.bounds(g),6)});
 if(!quiet&&window.innerWidth<900)$('panel').scrollIntoView({behavior:'smooth',block:'nearest'})}

function zoomTo([[x0,y0],[x1,y1]],max){const W=fig.clientWidth,H=fig.clientHeight,s=Math.min(max||8,.85/Math.max((x1-x0)/W,(y1-y0)/H));
 zs().transition().duration(700).call(zoom.transform,d3.zoomIdentity.translate(W/2,H/2).scale(Math.max(1,s)).translate(-(x0+x1)/2,-(y0+y1)/2))}
function zoomPlate(){const P=meta.plates.find(x=>x.id===plate);if(!P){zs().transition().call(zoom.transform,d3.zoomIdentity);return}
 const [a,b,c,d]=P.b,pts=[[a,b],[c,b],[a,d],[c,d]].map(q=>proj(q));zoomTo([[d3.min(pts,q=>q[0]),d3.min(pts,q=>q[1])],[d3.max(pts,q=>q[0]),d3.max(pts,q=>q[1])]],12)}
function plates(){$('plates').innerHTML=`<button type="button" data-p="" aria-pressed="${!plate}"><b>All</b></button>`+meta.plates.map(x=>`<button type="button" data-p="${x.id}" aria-pressed="${plate===x.id}" title="${esc(x.t)}"><b>${x.id.replace('B1-','')}</b>${esc(x.t)}</button>`).join('');
 $('plates').querySelectorAll('button').forEach(b=>b.onclick=()=>{plate=b.dataset.p||null;plates();restyle();zoomPlate()})}

document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{mode=b.dataset.m;focus=null;document.querySelectorAll('.seg button').forEach(x=>x.setAttribute('aria-pressed',x===b));legend();restyle();if(sel)select(sel,true)});
['oSub','oMix','oPt','oRv','oLb','oMn'].forEach(id=>$(id).onchange=restyle);
$('zin').onclick=()=>zs().transition().call(zoom.scaleBy,1.7);$('zout').onclick=()=>zs().transition().call(zoom.scaleBy,1/1.7);$('zfit').onclick=()=>{plate=null;plates();restyle();zs().transition().call(zoom.transform,d3.zoomIdentity)};
$('q').addEventListener('change',e=>{const [n,pf]=e.target.value.split(' · ').map(s=>s.trim());if(!n)return;
 const f=feats.find(f=>f.properties.n===n&&(!pf||f.properties.pf===pf))||feats.find(f=>f.properties.n.startsWith(n))||feats.find(f=>f.properties.n.includes(n));if(f){select(f);zoomTo(path.bounds(f),7)}});
const reTheme=()=>{if(!feats)return;const d=isDark();if(d!==dark){dark=d;draw();legend();statusLegend();mnLegend()}};
new MutationObserver(reTheme).observe(document.documentElement,{attributes:true,attributeFilter:['class']});

Promise.all(['cn.topo.json','ctx.topo.json','meta.json','minority.json'].map(u=>fetch('data/sinitic/'+u+'?v=6').then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json()}))).then(([a,b,c,m])=>{
 topo=a;ctx=b;meta=c;mn=m;for(const [,ls] of d3.groups(mn.langs,l=>l.fam))ls.forEach((l,i)=>l.fi=i);feats=topojson.feature(topo,topo.objects.c).features;dark=isDark();
 for(const x of meta.pian)PK.set(x.r+'|'+x.p,x.k);
 const pv=[...new Set(feats.map(f=>f.properties.pv))];
 for(const [p,fs] of d3.groups(feats,f=>f.properties.pv)){const hue=(pv.indexOf(p)*47)%360;[...new Set(fs.map(f=>f.properties.pfc))].forEach((c,i)=>admCol.set(c,d3.hsl(hue,.35+.15*(i%3)/2,.74+.1*((i*7)%4)/3)+''))}
 $('names').innerHTML=feats.map(f=>`<option value="${esc(f.properties.n)} · ${esc(f.properties.pf)}">`).join('');
 $('status').remove();$('panel').innerHTML='<p class="note">Click a county to see every lect the atlas lists for it, with the plate and its wording. Click the legend to isolate a group, 片 or 小片.</p>';plates();legend();statusLegend();draw();mnLegend();
 const ro=new ResizeObserver(()=>{clearTimeout(ro.t);ro.t=setTimeout(draw,150)});ro.observe(fig);
}).catch(err=>{const l=$('status');if(l)l.textContent='Could not load map data: '+err.message;console.error(err)});
}

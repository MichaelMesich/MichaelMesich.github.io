/*!
 * First Round Consolation — connected bracket view (display only)
 * Drawing code ported from first_round_consolation_stage1_integrated.html (renderCombined, zoom, route highlight).
 * It only draws; results still come from FRCEngine and are saved by Club Hub.
 */
(function(root){'use strict';
const CSS=`.frcv .bracket-scale-holder{position:relative;flex:none}.frcv .connected-canvas{position:relative;min-width:max-content}
.frcv .match{border:1px solid var(--m-border,#c9d6e6);border-radius:10px;background:var(--m-bg,#fff);color:var(--text,#14243a);padding:9px;box-shadow:0 1px 2px #0f22400f;min-height:91px;box-sizing:border-box}
.frcv .match.ready{border-color:var(--m-ready,#2478d2);border-width:2px;padding:8px;background:var(--m-ready-bg,#f1f7ff)}.frcv .match.done{border-color:var(--m-done,#c3cedb);background:var(--m-done-bg,#f7f9fc)}
.frcv .match small{display:block;color:var(--text2,#667b96);margin-bottom:6px;font-size:12px}
.frcv .slot{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:4px;border-radius:5px;font-size:13px}
.frcv .slot.win{background:var(--win-bg,#fff1c7);color:var(--win-text,#3d2b00);font-weight:750;}.frcv .slot span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:140px}
.frcv .slot button{padding:3px 7px;font-size:11px;border:0;border-radius:6px;background:var(--primary,#1a56a8);color:var(--on-primary,#fff);cursor:pointer;font-weight:700}
.frcv .match.st-O{background:var(--st-O,#eceff4);border-color:var(--st-O-b,#a9b6c8)}.frcv .match.st-M{background:var(--st-M,#e2ecf9);border-color:var(--st-M-b,#8fb0dc)}.frcv .match.st-C{background:var(--st-C,#fbeadf);border-color:var(--st-C-b,#e0ad8c)}
.frcv .match.ready{border-color:var(--m-ready,#2478d2)!important;border-width:2px;padding:8px;box-shadow:0 0 0 3px color-mix(in srgb,var(--m-ready,#2478d2) 25%,transparent)}
.frcv .match.done .slot:not(.win){color:var(--text2,#5a6b82)}.frcv .scroll{background:var(--br-bg,transparent);border-radius:12px;padding:6px}.frcv .match{box-shadow:0 1px 3px #0f22401f}
.frcv .connected-canvas .slot span{max-width:calc(100% - 46px)}.frcv .connected-canvas .match{position:absolute;width:215px;z-index:2;min-height:88px;margin:0}
.frcv .connected-canvas .round-label{position:absolute;top:9px;font-size:12px;font-weight:750;letter-spacing:.05em;text-transform:uppercase;color:var(--text2,#49617d)}
.frcv .match{cursor:default}.frcv .match:focus-visible{outline:4px solid var(--focus,#e5a321);outline-offset:3px}
.frcv .match.route-focus{outline:3px solid var(--focus,#e5a321);outline-offset:2px;z-index:5}.frcv .match.route-dim{opacity:.38}
.frcv .connector-lines{position:absolute;inset:0;z-index:1;pointer-events:none}
.frcv .connector-lines path.route-dim{opacity:.1}.frcv .connector-lines path.route-focus{stroke-width:5}
.frcv .connector-lines path.route-halo{stroke:var(--bg,#fff);stroke-width:6;opacity:.95}.frcv .connector-lines path.route-halo.route-focus{stroke-width:9}
.frcv .spdot,.spdot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-left:4px;vertical-align:middle;border:1px solid #0003}
.frcv .prizebox .spdot{margin:0 5px 0 0}
.frcv.compact .frcv-legend,.frcv.compact [data-fit],.frcv.compact [data-zl],.frcv.compact label{display:none!important}
.frcv .match.me-card{outline:3px solid var(--focus,#e5a321);outline-offset:2px;z-index:6}
.frcv .me-hl{background:var(--hl,#ffe08a)!important;color:var(--hl-text,#2a1d00)!important}
.frcv .scroll{overflow:auto}
.frcv .prizebox{position:absolute;width:215px;z-index:3;box-sizing:border-box;border:2px solid var(--gold,#d9a521);background:var(--gold-bg,#fffbea);border-radius:10px;padding:8px 10px;font-size:12.5px;line-height:1.35;color:var(--text,#3a2a00);box-shadow:0 2px 8px #0001}
.frcv .prizebox h5{margin:0 0 4px;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--gold-text,#8a6400)}
.frcv .prizebox .pr{display:flex;justify-content:space-between;gap:6px}.frcv .prizebox .pr b{white-space:nowrap}
.frcv .prizebox .who{color:var(--text2,#5b4a1a);font-size:12px;margin:0 0 4px 0;white-space:normal;overflow-wrap:anywhere;line-height:1.3}.frcv .prizebox .pnote{color:var(--gold-text,#8a5a00);font-size:11px;font-style:italic;margin:-2px 0 5px 0;line-height:1.25}
.frcv .prizebox .who.won{color:var(--text,#14532d);font-weight:700}
body.dark .frcv{--line-main:#8fc1ff;--line-cons:#f0a37f;--line-cond:#c39cf0}body.dark .frcv path[stroke="#3677b7"]{stroke:#78aee8}body.dark .frcv path[stroke="#bd6d4b"]{stroke:#e89a74}body.dark .frcv path[stroke="#7840b2"]{stroke:#b58be6}`;
function ensureCss(){if(document.getElementById('frcv-css'))return;const st=document.createElement('style');st.id='frcv-css';st.textContent=CSS;document.head.appendChild(st)}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* render(container, state, evaluated, nameOf(slot)->string, {readOnly, onWin(matchId, playerIndex)}) */
/* Friendly names for matches and for slots still waiting on an earlier result (shared with Club Hub). */
function matchLabel(state,id){const [st,k,j]=id.split('-'),r=+k,n=+j+1,R=state.rounds,SE=state.format==='se';
 if(st==='O')return (SE?'R1':'Opening')+' #'+n;
 const L=(R[st]||[]).length,pre=SE?'':(st==='M'?'Main ':'Cons. ');
 if(r===L-1)return pre+'Final';if(r===L-2)return pre+'Semi #'+n;return pre+'R'+(SE?r+2:r+1)+' #'+n}
function waitingLabel(state,spec,nameOf){if(!spec)return 'TBD';
 if(spec.conditional){const who=(nameOf&&nameOf(spec.player))||('Seed '+(spec.player+1));return who+' if they lose '+matchLabel(state,spec.conditional)+', else BYE'}
 if(spec.id)return (spec.kind==='L'?'Loser of ':'Winner of ')+matchLabel(state,spec.id);return 'TBD'}
function render(container,state,v,nameOf,opts){
 ensureCss();opts=opts||{};
 const rounds=state.rounds,nodes=state.nodes,RO=!!opts.readOnly;
 let selectedMatch=null,manualZoom=root.__frcvZoom??null;
 container.classList.add('frcv');if(opts.compact)container.classList.add('compact');
 container.innerHTML=`<p class="frcv-legend" style="margin:0 0 6px;font-size:.88rem;color:var(--text2,#53677f)">${state.format==='se'?'Winners advance along the lines — one loss and you are out.':`<b style="color:var(--line-main,#2163a5)">Solid</b> = winner advances (blue Main, <span style="color:var(--line-cons,#aa542d)">orange Consolation</span>); <b>dashed</b> = loser drops to Consolation; <b style="color:var(--line-cond,#7840b2)">dotted</b> = conditional first-loss entry.`}</p>
  <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:6px 0 10px"><button type="button" class="light" data-fit>Fit to window</button><label style="display:flex;align-items:center;gap:6px;margin:0;color:var(--text,#18304e)">Zoom <input type="range" min="30" max="130" step="5" value="100" data-zoom style="width:160px"></label><span data-zl class="muted"></span></div>
  <div class="scroll" data-host></div>`;
 const H=container.querySelector('[data-host]'),Z={label:container.querySelector('[data-zl]'),range:container.querySelector('[data-zoom]')};
 const display=s=>nameOf(s);
 const DOTS=opts.dots||null,LEN=opts.lengths||null;
 function addPrizes(pz){if(!pz)return;const canvas=H.querySelector('.connected-canvas');if(!canvas)return;
  // Directly below each final: route lines enter the final from the side, so the space under it is clear.
  let need=parseFloat(canvas.style.height);
  for(const [st,title] of [['C','Consolation prizes'],['M','Main prizes']]){const items=pz[st];if(!items||!items.length)continue;
   const lv=rounds[st],fid=lv[lv.length-1][0],card=canvas.querySelector(`.match[data-match="${fid}"]`);if(!card)continue;
   const box=document.createElement('div');box.className='prizebox';
   box.innerHTML=`<h5>🏆 ${esc(title)}</h5>`+items.map(it=>`<div class="pr"><span>${it.dot||''}${esc(it.label)}</span><b>${esc(it.amount)}</b></div><div class="who${it.won?' won':''}">${String(it.who||'TBD').split(', ').map(esc).join('<br>')}</div>${it.note?`<div class="pnote">${esc(it.note)}</div>`:''}`).join('');
   const top=parseFloat(card.style.top)+(card.offsetHeight||94)+16;
   box.style.left=(card.dataset.ol!=null?card.dataset.ol+'px':card.style.left);box.style.top=top+'px';canvas.appendChild(box);
   need=Math.max(need,top+(box.offsetHeight||(30+items.length*34))+20);}
  canvas.style.height=need+'px';
 }
function renderCombined(v,display){
const mCount=rounds.M.length,cCount=rounds.C.length,step=242,cardW=215,cardH=92,rowH=112,openingX=cCount*step+30,positions={};
const maxLeaf=Math.max((rounds.M[0]||[]).length,(rounds.C[0]||[]).length,rounds.O[0].length);let height=130+maxLeaf*rowH,width=(cCount+mCount)*step+cardW+70;
if(!opts.hideDone){rounds.O[0].forEach((id,j)=>positions[id]={x:openingX,y:100+(j+.5)*rowH-cardH/2});
for(const [stage,levels,sign] of [['M',rounds.M,1],['C',rounds.C,-1]]){
levels.forEach((rr,k)=>{const desired=rr.map((id,j)=>{const n=nodes[id];const feeds=[n.a,n.b].filter(Boolean).flatMap(q=>q.id&&positions[q.id]?[positions[q.id].y+cardH/2]:[]);return {id,cy:feeds.length?feeds.reduce((a,b)=>a+b,0)/feeds.length:100+(j+.5)*2**k*rowH}});
for(let j=1;j<desired.length;j++)desired[j].cy=Math.max(desired[j].cy,desired[j-1].cy+cardH+13);
for(let j=desired.length-2;j>=0;j--)desired[j].cy=Math.min(desired[j].cy,desired[j+1].cy-cardH-13);
desired.forEach(({id,cy})=>positions[id]={x:openingX+sign*(k+1)*step,y:cy-cardH/2});});}
}else{
 const allDone=ids=>ids.length>0&&ids.every(id=>v[id]&&v[id].state==='done');
 const keepM=rounds.M.map((rr,k)=>!(allDone(rr)&&k<rounds.M.length-2)),keepC=rounds.C.map((rr,k)=>!(allDone(rr)&&k<rounds.C.length-2));
 const keepO=rounds.O[0].length>0&&!(allDone(rounds.O[0])&&rounds.M.length>=2);
 const VC=rounds.C.map((rr,k)=>[rr,k]).filter(([,k])=>keepC[k]),VM=rounds.M.map((rr,k)=>[rr,k]).filter(([,k])=>keepM[k]);
 const cols=[...VC.slice().reverse().map(([rr])=>rr),...(keepO?[rounds.O[0]]:[]),...VM.map(([rr])=>rr)];
 const colX=new Map();cols.forEach((rr,ci)=>colX.set(rr,30+ci*step));
 const place=(rr,leaf)=>{const desired=rr.map((id,j)=>{const n=nodes[id];const feeds=leaf?[]:[n.a,n.b].filter(Boolean).flatMap(q=>q.id&&positions[q.id]?[positions[q.id].y+cardH/2]:[]);return {id,cy:feeds.length?feeds.reduce((a,b)=>a+b,0)/feeds.length:100+(j+.5)*rowH}});
  for(let j=1;j<desired.length;j++)desired[j].cy=Math.max(desired[j].cy,desired[j-1].cy+cardH+13);
  desired.forEach(({id,cy})=>positions[id]={x:colX.get(rr),y:cy-cardH/2})};
 if(keepO)place(rounds.O[0],true);
 VM.forEach(([rr],i)=>place(rr,!keepO&&i===0));VC.forEach(([rr],i)=>place(rr,!keepO&&i===0));
 const minY=Math.min(...Object.values(positions).map(p=>p.y));Object.values(positions).forEach(p=>p.y+=100-minY+0);
 width=30+(cols.length-1)*step+cardW+40;height=Math.max(...Object.values(positions).map(p=>p.y+cardH+30),300);
}
const actualHeight=Math.max(height,...Object.values(positions).map(p=>p.y+cardH+30));const canvas=document.createElement('div');canvas.className='connected-canvas';canvas.style.width=width+'px';canvas.style.height=actualHeight+'px';
const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','connector-lines');svg.setAttribute('width',width);svg.setAttribute('height',actualHeight);svg.setAttribute('aria-hidden','true');
function line(a,b,color,sourceKind,targetIndex,conditional=false){if(!positions[a]||!positions[b])return;const A=positions[a],B=positions[b],right=B.x>A.x,x1=right?A.x+cardW:A.x,x2=right?B.x:B.x+cardW,y1=A.y+(sourceKind==='W'?46:sourceKind==='L'?74:cardH/2),y2=B.y+(targetIndex===0?46:targetIndex===1?74:cardH/2);
// Separate the vertical lanes so unrelated routes don't visually merge.
const sourceNumber=Number(a.split('-').at(-1))||0;
const mid=(x1+x2)/2+((sourceNumber%5)-2)*9;
const d=`M ${x1} ${y1} H ${mid} V ${y2} H ${x2}`;
for(const halo of [true,false]){const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',d);path.setAttribute('fill','none');path.setAttribute('stroke',halo?'#fff':color);path.setAttribute('stroke-width',halo?'6':'2.8');path.setAttribute('stroke-linejoin','round');if(!halo&&(sourceKind==='L'||conditional))path.setAttribute('stroke-dasharray',conditional?'2 5':'9 5');if(!halo&&conditional)path.setAttribute('stroke-linecap','round');path.dataset.from=a;path.dataset.to=b;if(halo)path.classList.add('route-halo');svg.appendChild(path)}}
for(const stage of ['M','C']){const levels=rounds[stage];levels.forEach((rr,k)=>rr.forEach(id=>{const n=nodes[id];for(const [idx,slot] of [n.a,n.b].entries()){if(slot&&slot.id&&positions[slot.id])line(slot.id,id,stage==='M'?'#3677b7':'#bd6d4b',slot.kind||'W',idx);if(slot&&slot.conditional&&positions[slot.conditional])line(slot.conditional,id,'#7840b2','L',idx,true)}}))}
canvas.appendChild(svg);
for(const [stage,levels] of [['C',rounds.C],['O',rounds.O],['M',rounds.M]]){
levels.forEach((rr,k)=>{if(!rr.length||!positions[rr[0]])return;const label=document.createElement('div');label.className='round-label';const first=positions[rr[0]];label.style.left=first.x+'px';label.textContent=(state.format==='se'?(stage==='O'?'ROUND 1':(k===rounds.M.length-1?'FINAL':k===rounds.M.length-2?'SEMIFINAL':'ROUND '+(k+2))):stage==='O'?'OPENING ROUND':(stage==='M'?'MAIN':'CONSOLATION')+' · ROUND '+(k+1))+(LEN&&LEN[stage==='C'?'cons':'main']?' · '+LEN[stage==='C'?'cons':'main']+' pts':'');canvas.appendChild(label);
rr.forEach(id=>{const m=v[id],p=positions[id],box=document.createElement('div');box.className='match st-'+String(id)[0]+' '+(m.ready?'ready':m.state==='done'?'done':'');box.style.left=p.x+'px';box.style.top=p.y+'px';box.dataset.match=id;let lines='';for(const [slotIndex,slot] of [m.a,m.b].entries()){const spec=[nodes[id].a,nodes[id].b][slotIndex];const pendingLabel=slot.state==='pending'?waitingLabel(state,spec,i=>display({state:'known',id:i})):null;const won=slot.state==='known'&&slot.id===m.winner;lines+='<div class="slot '+(won?'win':'')+'"><span title="'+esc(display(slot))+'">'+esc(pendingLabel||display(slot))+(slot.state==='known'&&DOTS?DOTS(slot.id,stage):'')+'</span>'+(!RO&&m.ready&&slot.state==='known'?'<button type="button" data-win="'+id+'" data-player="'+slot.id+'">Won</button>':'')+'</div>'}box.innerHTML='<small>'+esc(matchLabel(state,id))+(nodes[id].a&&nodes[id].a.conditional||nodes[id].b&&nodes[id].b.conditional?' · conditional entry':'')+(m.bye?' · bye':m.ready?' · ready':m.state==='done'?' · complete':' · waiting')+'</small>'+lines;canvas.appendChild(box)})})}
H.replaceChildren(canvas);applyBracketZoom();highlightRoutes();
}
function spreadX(canvas,fx){canvas.querySelectorAll('.match,.prizebox,.round-label').forEach(el=>{if(el.dataset.ol==null){el.dataset.ol=parseFloat(el.style.left)||0;el.dataset.ow=el.classList.contains('round-label')?0:(el.offsetWidth||215)}el.style.left=(+el.dataset.ol*fx)+'px';if(+el.dataset.ow)el.style.width=(+el.dataset.ow*fx)+'px'});
 const svg=canvas.querySelector('.connector-lines');if(svg){svg.style.transformOrigin='0 0';svg.style.transform=fx!==1?'scaleX('+fx+')':'';if(fx!==1)svg.querySelectorAll('path').forEach(p=>p.setAttribute('vector-effect','non-scaling-stroke'))}}
function applyBracketZoom(){const host=H;if(host.dataset.printLocked)return;const canvas=host.querySelector('.connected-canvas');if(!canvas)return;if(canvas.dataset.bw==null)canvas.dataset.bw=parseFloat(canvas.style.width);const bw=+canvas.dataset.bw,height=parseFloat(canvas.style.height);const available=Math.max(260,host.clientWidth-12);let fit=Math.min(1,available/bw),fx=1;if(opts.fitHeight){const availH=Math.max(240,window.innerHeight-host.getBoundingClientRect().top-10);fit=Math.min(1.6,available/bw,availH/height);if(manualZoom===null)fx=Math.min(1.9,Math.max(1,(available-4)/(bw*fit)))}
 spreadX(canvas,fx);const width=bw*fx;canvas.style.width=width+'px';const scale=manualZoom===null?fit:manualZoom;let holder=host.querySelector('.bracket-scale-holder');if(!holder){holder=document.createElement('div');holder.className='bracket-scale-holder';canvas.replaceWith(holder);holder.appendChild(canvas)}holder.style.width=(width*scale)+'px';holder.style.height=(height*scale)+'px';canvas.style.transform='scale('+scale+')';canvas.style.transformOrigin='top left';Z.label.textContent=Math.round(scale*100)+'%'+(manualZoom===null?' (fit)':'');Z.range.value=Math.max(30,Math.min(130,Math.round(scale*100/5)*5))}

function highlightRoutes(){const root=H;if(!root)return;const paths=[...root.querySelectorAll('path[data-from]')],cards=[...root.querySelectorAll('.match[data-match]')];const related=new Set(selectedMatch?[selectedMatch]:[]);if(selectedMatch){for(const p of paths){if(p.dataset.from===selectedMatch||p.dataset.to===selectedMatch){related.add(p.dataset.from);related.add(p.dataset.to)}}}for(const p of paths){const active=!selectedMatch||p.dataset.from===selectedMatch||p.dataset.to===selectedMatch;p.classList.toggle('route-focus',!!selectedMatch&&active);p.classList.toggle('route-dim',!!selectedMatch&&!active)}for(const c of cards){c.classList.toggle('route-focus',!!selectedMatch&&c.dataset.match===selectedMatch);c.classList.toggle('route-dim',!!selectedMatch&&!related.has(c.dataset.match))}}

 renderCombined(v,display);
 addPrizes(opts.prizes);applyBracketZoom();
 container.querySelector('[data-fit]').onclick=()=>{manualZoom=null;root.__frcvZoom=null;applyBracketZoom()};
 Z.range.oninput=e=>{manualZoom=Number(e.target.value)/100;root.__frcvZoom=manualZoom;applyBracketZoom()};
 H.addEventListener('click',e=>{const b=e.target.closest('button[data-win]');
  if(b){if(!RO&&opts.onWin)opts.onWin(b.dataset.win,Number(b.dataset.player));return}
  });
 const onResize=()=>{if(!document.body.contains(H)){window.removeEventListener('resize',onResize);return}if(manualZoom===null)applyBracketZoom()};window.addEventListener('resize',onResize);
 return {highlightName(q){q=(q||'').trim().toLowerCase();H.querySelectorAll('.slot').forEach(sl=>sl.classList.toggle('me-hl',!!q&&sl.textContent.toLowerCase().includes(q)))},
  // exact player highlight (touch screens): marks every slot with that name and returns the latest match card
  highlightPlayer(name){let last=null;H.querySelectorAll('.match').forEach(c=>c.classList.remove('me-card'));
   H.querySelectorAll('.slot').forEach(sl=>{const sp=sl.querySelector('span');const on=!!name&&sp&&sp.title===name;sl.classList.toggle('me-hl',on);if(on){const c=sl.closest('.match');c.classList.add('me-card');last=c}});
   if(last)last.scrollIntoView({behavior:'smooth',block:'center',inline:'center'});return last},
  zoomBy(f){const cur=manualZoom??(parseFloat(Z.range.value)/100);manualZoom=Math.max(.3,Math.min(1.6,cur*f));root.__frcvZoom=manualZoom;applyBracketZoom()},
  fit(){manualZoom=null;root.__frcvZoom=null;applyBracketZoom()}};
}
root.FRCView={render,matchLabel,waitingLabel};
})(typeof globalThis!=='undefined'?globalThis:this);

/*!
 * Club Hub — printable First Round Consolation bracket (SVG), designed for handwriting.
 * US Letter landscape up to 32 players, 11x17 above. Wide opening-round boxes for full names,
 * compact later rounds; dashed lines only for first-loss drops into Consolation.
 */
(function(root){'use strict';
const DPI=96;
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function svg(state,o){
 o=o||{};const N=state.nodes,R=state.rounds,big=state.n>32;
 const W=(big?17:11)*DPI,H=(big?11:8.5)*DPI,M=0.28*DPI;
 const Rc=R.C.length,Rm=R.M.length;
 const cols=[];for(let r=Rc-1;r>=0;r--)cols.push(['C',r]);cols.push(['O',0]);for(let r=0;r<Rm;r++)cols.push(['M',r]);
 const wt=cols.map(c=>c[0]==='O'?1.55:1),unit=(W-2*M)/wt.reduce((a,b)=>a+b,0);
 const cx=[];let acc=M;wt.forEach(w=>{cx.push([acc,w*unit]);acc+=w*unit});
 const hasCond=Object.values(N).some(x=>x.a&&x.a.conditional);const top=(hasCond?1.1:0.98)*DPI,bot=H-0.22*DPI;
 const Y={},X={},BW={},SH={};
 const O=R.O[0]||[],pitch=(bot-top)/Math.max(1,O.length);
 O.forEach((k,i)=>Y[k]=top+pitch*(i+.5));
 const feed=k=>[N[k].a,N[k].b].filter(s=>s&&s.id).map(s=>s.id);
 for(const st of ['M','C'])R[st].forEach(level=>{let last=top-pitch/2;level.forEach(k=>{const f=feed(k).filter(x=>Y[x]!=null);Y[k]=f.length?f.reduce((a,x)=>a+Y[x],0)/f.length:last+pitch;last=Y[k]})});
 const shO=Math.min(0.27*DPI,(pitch-0.1*DPI)/2),shX=Math.min(0.25*DPI,shO);
 cols.forEach(([st,r],ci)=>{const [x0,w]=cx[ci],bw=w*0.84;(R[st][r]||[]).forEach(k=>{X[k]=x0+(w-bw)/2;BW[k]=bw;SH[k]=st==='O'?shO:shX})});
 const G=0.03*DPI,out=[],SY={},v=o.v||null,names=o.names||null;
 const nameAt=(k,side)=>{if(!names)return null;const s=N[k][side];if(s&&s.player!=null&&!s.conditional)return names[s.player];
  if(v&&v[k]){const q=v[k][side];if(q&&q.state==='known')return names[q.id]}return null};
 const fs=Math.max(8,Math.min(12,shX*0.5));
 Object.keys(N).forEach(k=>{const nd=N[k];if(X[k]==null)return;const x=X[k],y=Y[k],bw=BW[k],sh=SH[k],ya=y-G/2-sh,yb=y+G/2,isO=k[0]==='O';
  out.push(`<rect x="${x-3}" y="${ya-3}" width="${bw+6}" height="${2*sh+G+6}" rx="6" fill="#e3e8ef" stroke="#7d8a9c" stroke-width="1"/>`);
  [['a',ya],['b',yb]].forEach(([side,yy])=>{const s=nd[side],bye=s==null;
   const mv=v&&v[k],q=mv&&mv[side],done=mv&&mv.state==='done'&&!mv.bye&&q&&q.state==='known',won=done&&q.id===mv.winner,lost=done&&!won;
   out.push(`<rect x="${x}" y="${yy}" width="${bw}" height="${sh}" rx="3" fill="${bye?'#eeeeee':won?'#dcdcdc':'#fff'}" stroke="#222" stroke-width="${won?2.2:1.1}"/>`);
   if(won)out.push(`<text x="${x+bw-5}" y="${yy+sh*0.7}" font-size="${Math.max(9,sh*0.55)}" text-anchor="end" font-weight="800">✔</text>`);
   const ty=yy+sh*0.68;
   if(bye){out.push(`<text x="${x+5}" y="${ty}" font-size="${fs-1}" fill="#777">BYE</text>`);return}
   const nm=nameAt(k,side),seed=s.player!=null&&!s.conditional?s.player+1:null;
   if(seed!=null&&!names)out.push(`<text x="${x+4}" y="${ty}" font-size="${fs-1}" font-weight="700" fill="#555">${seed}</text>`);
   if(nm!=null){const lbl=(isO&&seed!=null?seed+'. ':'')+nm;out.push(`<text x="${x+5}" y="${ty}" font-size="${isO?fs+1:fs}" font-weight="${won?800:600}" fill="${lost?'#888':'#000'}" textLength="${Math.min(bw-(won?22:10),lbl.length*(isO?fs+1:fs)*0.56)}" lengthAdjust="spacingAndGlyphs">${esc(lbl)}</text>`)}
  });
  if(nd.a&&nd.a.conditional){const p=nd.a.player;const who=names?`${p+1}. ${names[p]}`:`Seed ${p+1}`;
   out.push(`<text x="${x+bw}" y="${ya-6}" font-size="8" text-anchor="end" fill="#333" font-style="italic">${esc(who)} if they lose first Main match, else BYE</text>`)}
  SY[k]=[ya+sh/2,yb+sh/2]});
 Object.keys(N).forEach(k=>{const nd=N[k];if(X[k]==null)return;[nd.a,nd.b].forEach((s,si)=>{
  if(s&&s.conditional&&X[s.conditional]!=null){const src=s.conditional,ty=SY[k][si],right=X[k]>X[src];
   const srcTop=Y[src]-G/2-SH[src]-3,sx=X[src]+BW[src]*0.25,yTop=Math.min(srcTop,ty)-9,tx=right?X[k]-3:X[k]+BW[k]+3,ex=right?tx-8:tx+8;
   out.push(`<path d="M${sx},${srcTop} L${sx},${yTop} L${ex},${yTop} L${ex},${ty} L${tx},${ty}" fill="none" stroke="#333" stroke-width="1.4" stroke-dasharray="1.5 3.5" stroke-linecap="round"/>`);return}
  if(!s||!s.id||X[s.id]==null)return;
  const src=s.id,ty=SY[k][si],sy=Y[src],right=X[k]>X[src];const sx=right?X[src]+BW[src]+3:X[src]-3,tx=right?X[k]-3:X[k]+BW[k]+3,mx=(sx+tx)/2,L=s.kind==='L';
  out.push(`<path d="M${sx},${sy} L${mx},${sy} L${mx},${ty} L${tx},${ty}" fill="none" stroke="${L?'#555':'#222'}" stroke-width="1.1"${L?' stroke-dasharray="5 3"':''}/>`)})});
 const rl=(st,r,n)=>r===n-1?'Final':r===n-2?'Semifinal':'Rd '+(r+1);
 cols.forEach(([st,r],ci)=>{const SE=o.format==='se';const l=SE?(st==='O'?(Rm===0?'Final':Rm===1?'Semifinal':'Round 1'):(r===Rm-1?'Final':r===Rm-2?'Semifinal':'Round '+(r+2))):st==='O'?'Opening Round':(st==='C'?'Cons. ':'Main ')+rl(st,r,st==='C'?Rc:Rm);
  out.push(`<text x="${cx[ci][0]+cx[ci][1]/2}" y="${M+59}" font-size="8.5" text-anchor="middle" fill="#555" font-weight="700" letter-spacing=".6">${esc(l.toUpperCase())}</text>`)});
 const L=o.lengths;
 out.push(`<text x="${M}" y="${M+20}" font-size="19" font-weight="800">${esc(o.title||((o.format==='se'?'Single Elimination':'First Round Consolation')+' — '+state.n+' players'))}</text>`);
 out.push(`<text x="${M}" y="${M+40}" font-size="12" fill="#333">${esc((o.sub?o.sub+'  ·  ':'')+(o.format==='se'?(L?`${L.main} point matches`:'____ point matches'):L?`Main ${L.main} pts  ·  Consolation ${L.cons} pts`:'Main ____ pts  ·  Consolation ____ pts')+'  ·  Report results at bgclubhub.com')}</text>`);
 out.push(`<text x="${W-M}" y="${M+20}" font-size="12.5" text-anchor="end">${o.date?'Date: '+esc(o.date):'Date: ______________'}</text>`);
 out.push(`<text x="${W-M}" y="${M+40}" font-size="12.5" text-anchor="end">Director: ${o.director?esc(o.director):'________________________'}</text>`);
 out.push(`<g font-size="8.5" fill="#333"><text x="${W/2}" y="${H-5}" text-anchor="middle">${o.format==='se'?'Winners advance along the lines  ·  one loss and you are out':'Solid line: winner advances   ·   Dashed line: loser drops to Consolation   ·   Dotted line: conditional entry (first Main loss)'}</text></g>`);
 out.push(`<line x1="${M}" y1="${M+47}" x2="${W-M}" y2="${M+47}" stroke="#000" stroke-width="1.6"/>`);
 const pw=o.format==='se'?unit:cx[0][1];
 const card=(x,title,items)=>{const rh=0.42*DPI,h=0.28*DPI+rh*items.length,y=bot-h;
  out.push(`<rect x="${x}" y="${y}" width="${pw}" height="${h}" rx="6" fill="#fff" stroke="#000" stroke-width="1.6"/>`);
  out.push(`<text x="${x+7}" y="${y+17}" font-size="11" font-weight="800">${esc(title)}</text>`);
  items.forEach((it,i)=>{const yy=y+0.28*DPI+rh*i;
   if(it.dot)out.push(`<circle cx="${x+11}" cy="${yy+8}" r="3.8" fill="${it.dot}" stroke="#000" stroke-width=".5"/>`);
   out.push(`<text x="${x+(it.dot?19:7)}" y="${yy+11.5}" font-size="10" font-weight="600">${esc(it.label)}</text>`);
   out.push(`<text x="${x+12}" y="${yy+rh-6}" font-size="12">$</text>`);
   if(it.amount!=null&&it.amount!=='')out.push(`<text x="${x+24}" y="${yy+rh-7}" font-size="12" font-weight="700">${esc(it.amount)}</text>`);
   else out.push(`<line x1="${x+22}" y1="${yy+rh-5}" x2="${x+pw-8}" y2="${yy+rh-5}" stroke="#666"/>`)})};
 const P=o.prizes||(o.format==='se'?{cons:[],main:[{label:'1st place'},{label:'2nd place'},{label:'Side Pool A',dot:'#d9a521'},{label:'Side Pool B',dot:'#2f7fc0'}]}:null)||{cons:[{label:'1st place'},{label:'R2 SP losers',dot:'#7b3fb3'}],main:[{label:'1st place'},{label:'2nd place'},{label:'Side Pool A',dot:'#d9a521'},{label:'Side Pool B',dot:'#2f7fc0'},{label:'R2 SP winners',dot:'#7b3fb3'}]};
 if(P.cons&&P.cons.length)card(cx[0][0],'Consolation',P.cons);
 if(P.main&&P.main.length)card(W-M-pw,o.format==='se'?'Prizes':'Main prizes',P.main);
 return {svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Segoe UI, Helvetica, Arial, sans-serif">${out.join('')}</svg>`,
  page:big?'17in 11in':'11in 8.5in',W,H};
}
const api={svg};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PrintBracket=api;
})(typeof globalThis!=='undefined'?globalThis:this);

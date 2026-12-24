/*!
 * First Round Consolation — bracket engine (module)
 * Source: first_round_consolation_stage1_integrated.html
 * The bracket rules below (nextPow, buildTree, OPTIMAL_LAYOUTS, fallbackLayout, scoreSlots, evalAll)
 * are copied VERBATIM from that file. Only the wrapper (inputs/outputs) is new; no rule changes.
 * Players are identified by their index in seed order (0 = seed 1). With an odd field the LAST seed
 * receives the opening bye, exactly as in the original.
 */
(function(root){'use strict';
let nodes={},results={};
const nextPow=n=>2**Math.ceil(Math.log2(Math.max(2,n)));const ref=(id,kind='W')=>({id,kind});const direct=id=>({player:id});
function buildTree(prefix,entries,layout=null){const size=nextPow(entries.length),r=Math.log2(size),out=[];// Place entrants across distinct first-round pairs before filling second slots.
// This prevents empty-vs-empty matches, which previously blocked 12-player draws.
const positions=[];const pairs=size/2,extra=Math.max(0,entries.length-pairs);
const doublePairs=new Set(Array.from({length:extra},(_,i)=>Math.ceil((i+1)*pairs/extra)-1));
for(let i=0;i<pairs;i++){positions.push(i*2);if(doublePairs.has(i))positions.push(i*2+1)}
let current=Array(size).fill(null);
if(layout){const regular=entries.slice(0,-1);const special=entries[entries.length-1];let j=0;for(const pos of layout.slots){current[pos]=pos===layout.special?special:regular[j++]}if(j!==regular.length)throw Error('Invalid optimized bracket mapping');}
else positions.forEach((pos,i)=>current[pos]=entries[i]);for(let k=0;k<r;k++){const arr=[];for(let j=0;j<current.length;j+=2){let id=prefix+'-'+k+'-'+j/2;nodes[id]={id,stage:prefix,round:k,a:current[j],b:current[j+1]};arr.push(id)}out.push(arr);current=arr.map(id=>ref(id))}return out}

const OPTIMAL_LAYOUTS={"5":{"M":{"slots":[0,1,2],"special":0},"C":{"slots":[0,1,2],"special":0},"expectedWait":1.5,"exact":true},"7":{"M":{"slots":[0,1,2,3],"special":0},"C":{"slots":[0,1,2,3],"special":0},"expectedWait":1.5,"exact":true},"9":{"M":{"slots":[0,1,2,4,6],"special":0},"C":{"slots":[0,1,2,4,6],"special":0},"expectedWait":2.5,"exact":true},"11":{"M":{"slots":[0,1,2,3,4,6],"special":0},"C":{"slots":[0,1,2,3,4,6],"special":0},"expectedWait":3.0,"exact":true},"13":{"M":{"slots":[0,1,2,3,4,5,6],"special":0},"C":{"slots":[0,1,2,3,4,5,6],"special":4},"expectedWait":2.5,"exact":true},"15":{"M":{"slots":[0,1,2,3,4,5,6,7],"special":0},"C":{"slots":[0,1,2,3,4,5,6,7],"special":0},"expectedWait":2.0,"exact":true},"17":{"M":{"slots":[0,1,2,4,6,8,10,12,14],"special":0},"C":{"slots":[0,1,2,4,6,8,10,12,14],"special":0},"expectedWait":3.5,"exact":true},"19":{"M":{"slots":[0,1,2,3,4,6,8,10,12,14],"special":0},"C":{"slots":[0,1,2,3,4,6,8,10,12,14],"special":0},"expectedWait":4.5,"exact":true},"21":{"M":{"slots":[0,1,2,3,4,5,6,8,10,12,14],"special":0},"C":{"slots":[0,1,2,3,4,5,6,8,10,12,14],"special":4},"expectedWait":4.0,"exact":true},"23":{"M":{"slots":[0,1,2,3,4,5,6,7,8,10,12,14],"special":0},"C":{"slots":[0,1,2,3,4,5,6,7,8,10,12,14],"special":0},"expectedWait":3.5,"exact":true},"25":{"M":{"slots":[1,3,5,6,7,8,9,10,11,12,13,14,15],"special":15},"C":{"slots":[1,3,5,6,7,8,9,10,11,12,13,14,15],"special":7},"expectedWait":3.5,"exact":true},"27":{"M":{"slots":[1,3,4,5,6,7,8,9,10,11,12,13,14,15],"special":15},"C":{"slots":[1,3,4,5,6,7,8,9,10,11,12,13,14,15],"special":15},"expectedWait":3.5,"exact":true},"29":{"M":{"slots":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],"special":15},"C":{"slots":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],"special":3},"expectedWait":3.0,"exact":true},"31":{"M":{"slots":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],"special":15},"C":{"slots":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],"special":15},"expectedWait":2.5,"exact":true}};

function fallbackLayout(count,kind){
  // Deterministic bounded candidate search for fields outside the exhaustive table.
  const size=nextPow(count),half=size/2,extra=count-half;
  const bases=[];
  for(let shift=0;shift<Math.min(half,32);shift++){
    const paired=new Set(Array.from({length:Math.max(0,extra)},(_,i)=>Math.floor((i+.5)*half/Math.max(1,extra)+shift)%half));
    const slots=[];for(let i=0;i<half;i++){slots.push(2*i);if(paired.has(i))slots.push(2*i+1)}
    if(slots.length===count)bases.push(slots);
  }
  let best=null,bestScore=Infinity;
  for(const slots of bases){for(const special of slots){if(!slots.includes(special^1))continue;
    const active=scoreSlots(slots,special,kind==='M'?0:2,false);
    if(kind==='M'&&active.firstSpecial!==2)continue;
    const absent=kind==='C'?scoreSlots(slots,special,2,true):null;
    const score=kind==='M'?active.wait*100+active.end:((active.wait+absent.wait)*50+Math.max(active.end,absent.end));
    if(score<bestScore){bestScore=score;best={slots:[...slots],special}}}}
  if(!best)throw Error('No valid fallback layout');return best;
}

function scoreSlots(slots,special,specialReady,absent){
 const size=nextPow(slots.length),leaf=Array(size).fill(null);for(const pos of slots)if(!(absent&&pos===special))leaf[pos]={time:pos===special?specialReady:1,hasSpecial:pos===special};
 let wait=0,firstSpecial=null;
 for(let width=size;width>1;width/=2){for(let i=0;i<width/2;i++){const a=leaf[i*2],b=leaf[i*2+1];if(!a||!b)leaf[i]=a||b;else{const time=Math.max(a.time,b.time)+1;wait+=Math.abs(a.time-b.time);if(firstSpecial===null&&(a.hasSpecial||b.hasSpecial))firstSpecial=time;leaf[i]={time,hasSpecial:a.hasSpecial||b.hasSpecial}}}}
 return {wait,end:leaf[0]?.time||0,firstSpecial};
}

function evalAll(){const cache={},busy=new Set();function slot(s){if(!s)return {state:'empty',id:null};if(s.conditional){const match=resolve(s.conditional);if(match.state==='pending')return {state:'pending',id:null};if(match.state==='empty')return {state:'empty',id:null};const loser=match.loser;if(loser===s.player)return {state:'known',id:s.player};return {state:'empty',id:null}}if(s.player!==undefined)return {state:'known',id:s.player};const match=resolve(s.id);if(match.state==='pending')return {state:'pending',id:null};let id=s.kind==='L'?match.loser:match.winner;return id===null?{state:'empty',id:null}:{state:'known',id}}
function resolve(id){if(cache[id])return cache[id];if(busy.has(id))throw Error('Circular bracket dependency');busy.add(id);const n=nodes[id],a=slot(n.a),b=slot(n.b);let state='pending',winner=null,loser=null,bye=false,ready=false;const known=a.state==='known'&&b.state==='known';if(known){if(a.id===b.id)throw Error('Self pairing');const selected=results[id];if(selected===a.id||selected===b.id){winner=selected;loser=selected===a.id?b.id:a.id;state='done'}else ready=true}else if(a.state!=='pending'&&b.state!=='pending'){if(a.state==='known'||b.state==='known'){winner=a.state==='known'?a.id:b.id;state='done';bye=true}else state='empty'}const v={id,a,b,state,winner,loser,bye,ready};cache[id]=v;busy.delete(id);return v}Object.keys(nodes).forEach(resolve);return cache}

/* ---- wrapper: equivalent of generate() without the page ---- */
function create(playerCount){
  const n=Math.floor(playerCount);
  if(!(n>=4&&n<=64))throw Error('First Round Consolation needs 4 to 64 players.');
  nodes={};results={};const rounds={};
  const openingBye=n%2?n-1:null;
  const entries=[];for(let i=0;i+1<n-(openingBye!==null?1:0);i+=2){const id='O-0-'+i/2;nodes[id]={id,stage:'O',round:0,a:direct(i),b:direct(i+1)};entries.push(id)}
  rounds.O=[entries];
  const mainEntries=entries.map(id=>ref(id));if(openingBye!==null)mainEntries.push(direct(openingBye));
  const selected=openingBye!==null?(OPTIMAL_LAYOUTS[n]||null):null;
  const mainLayout=openingBye!==null?(selected?selected.M:fallbackLayout(mainEntries.length,'M')):null;
  rounds.M=buildTree('M',mainEntries,mainLayout);
  const consEntries=entries.map(id=>ref(id,'L'));let conditionalId=null;
  if(openingBye!==null){const target=rounds.M[0].find(id=>{const nd=nodes[id];return [nd.a,nd.b].some(s=>s&&s.player===openingBye)});conditionalId=target;consEntries.push({conditional:target,player:openingBye})}
  const consLayout=openingBye!==null?(selected?selected.C:fallbackLayout(consEntries.length,'C')):null;
  rounds.C=buildTree('C',consEntries,consLayout);
  const layoutInfo=openingBye===null?'even':(selected?'optimal':'searched');
  return JSON.parse(JSON.stringify({n,nodes,rounds,openingBye,conditionalId,layoutInfo}));
}
function evaluate(state,res){nodes=state.nodes;results=res||{};try{return evalAll()}finally{nodes={};results={}}}
/* Which players are on which side, how far they got, and final placings. */
function summary(state,res){
  const v=evaluate(state,res),n=state.n;
  const w=Array(n).fill(0),l=Array(n).fill(0),byes=Array(n).fill(0);
  if(state.openingBye!==null)byes[state.openingBye]++;
  const firstPlayed=Array(n).fill(null);   // 'W' or 'L' from each player's first PLAYED match
  const reach={M:Array(n).fill(-1),C:Array(n).fill(-1)}; // highest round index reached in each bracket
  const order=Object.values(state.nodes).sort((a,b)=>({O:0,M:1,C:1}[a.stage]-{O:0,M:1,C:1}[b.stage])||(a.round-b.round));
  for(const nd of order){const m=v[nd.id];
    for(const s of [m.a,m.b])if(s.state==='known'&&nd.stage!=='O')reach[nd.stage][s.id]=Math.max(reach[nd.stage][s.id],nd.round);
    if(m.state!=='done')continue;
    if(m.bye){byes[m.winner]++;continue}
    w[m.winner]++;l[m.loser]++;
  }
  // first played match per player = earliest-round played result involving them (opening, then Main round order)
  const played=order.filter(nd=>{const m=v[nd.id];return m.state==='done'&&!m.bye});
  for(const nd of played){const m=v[nd.id];if(firstPlayed[m.winner]===null)firstPlayed[m.winner]='W';if(firstPlayed[m.loser]===null)firstPlayed[m.loser]='L'}
  const final=st=>{const r=state.rounds[st];return v[r[r.length-1][0]]};
  const mf=final('M'),cf=final('C');
  const placing={main1:mf.state==='done'?mf.winner:null,main2:mf.state==='done'&&!mf.bye?mf.loser:null,
                 cons1:cf.state==='done'?cf.winner:null,cons2:cf.state==='done'&&!cf.bye?cf.loser:null};
  const status=Array.from({length:n},(_,i)=>l[i]>=2?'Eliminated':l[i]===1?'Consolation':'Main');
  const anyPlayed=played.length>0,complete=mf.state==='done'&&cf.state==='done';
  return {v,w,l,byes,firstPlayed,reach,placing,status,anyPlayed,complete,
    ready:Object.values(v).filter(x=>x.ready).map(x=>x.id)};
}
const api={create,evaluate,summary,OPTIMAL_LAYOUTS,version:'stage1-integrated'};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FRCEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);

/*!
 * Club Hub — Continuous Entry Single Elimination engine with rebuys (independent module). v2.0
 * Entries are paired as they arrive; winners move up a level and meet the next winner at that level.
 * A player may rebuy (enter again) any time they are knocked out, until the director closes entries.
 *
 * Closing entries splits the field so nobody rides a chain of byes:
 *   Before closing there are no byes, so every live entry (or live match) stands for a complete group of
 *   1, 2, 4, 8… entries. At close the biggest full bracket that fits (8, 16, 32…) becomes the MAIN event,
 *   filled with the biggest / oldest groups. The groups left over become a separate OVERFLOW event with
 *   its own prize pool (byes are allowed there). A single leftover entry can't make an event: it is REFUNDED.
 *
 * Everything is derived from an ordered event log (so Undo = remove the last event):
 *   {t:'in', p:playerIndex}   {t:'win', m:matchId, w:playerIndex}   {t:'close'}
 * derive(log, nPlayers) -> {entries, matches, flights:{main,over}, refund, closed, complete, places, placing, ...}
 * Results in v use PLAYER indexes so ClubStats (ratings, master points) works unchanged.
 */
(function(root){'use strict';
const PAYOUT_TIERS=[{min:1,pct:[100]},{min:9,pct:[70,30]},{min:17,pct:[50,25,12.5,12.5]},{min:33,pct:[40,20,10,10,5,5,5,5]}];
function payoutPct(entries,tiers){tiers=tiers||PAYOUT_TIERS;let t=null;for(const x of tiers)if(entries>=x.min)t=x;return t?t.pct.slice():[]}
const pow2floor=x=>{let p=1;while(p*2<=x)p*=2;return x>=1?p:0};
/* Counter for directors: how far from a full bracket. */
function branchInfo(E){const lo=pow2floor(E),hi=E<=1?2:(lo===E?E:lo*2);
  return {entries:E,full:E>=2&&lo===E,main:lo>=2?lo:0,overflow:E>=2?E-lo:0,toFill:hi-E,next:hi}}
function derive(log,n){
  log=log||[];const entries=[],matches=[],byId={},Q={},alive=new Map(),errors=[];let closed=false,seq=0,refund=null;
  const q=(f,L)=>{const a=Q[f]||(Q[f]=[]);return a[L]||(a[L]=[])};
  const pair=(f,L)=>{const A=q(f,L);while(A.length>=2){const a=A.shift(),b=A.shift();const k=matches.filter(m=>m.level===L&&(m.flight==='over')===(f==='over')).length;
    const m={id:`${f==='over'?'O':'L'}${L}-${k}`,level:L,a,b,winner:null,loser:null,seq:seq++,flight:f==='pre'?null:f};matches.push(m);byId[m.id]=m;entries[a].match=m.id;entries[b].match=m.id}};
  const pending=f=>matches.filter(m=>m.winner==null&&(!f||m.flight===f||(f==='pre'&&m.flight==null)));
  const aliveIn=f=>[...alive.values()].filter(e=>entries[e].flight===f);
  const settle=f=>{let moved=true;const A=Q[f]||[];
    while(moved){moved=false;if(aliveIn(f).length<2)break;
      for(let L=0;L<A.length;L++){const W=q(f,L);
        const lowerBusy=pending(f).some(m=>m.level<L)||A.slice(0,L).some(x=>x&&x.length);if(lowerBusy)break;
        if(W.length===1&&!pending(f).some(m=>m.level===L)){const e=W.shift();entries[e].byes.push(L);entries[e].level=L+1;q(f,L+1).push(e);pair(f,L+1);moved=true;break}}}};
  const doClose=()=>{closed=true;const E=entries.length;if(E<2)return;
    const units=[];pending('pre').forEach(m=>units.push({es:[m.a,m.b],size:2**(m.level+1),old:Math.min(...entries[m.a].members,...entries[m.b].members),m}));
    (Q.pre||[]).forEach((A,L)=>(A||[]).forEach(e=>units.push({es:[e],size:2**L,old:Math.min(...entries[e].members),L})));
    units.sort((x,y)=>y.size-x.size||x.old-y.old);let room=pow2floor(E);
    units.forEach(u=>{u.f=u.size<=room?'main':'over';if(u.f==='main')room-=u.size});
    const over=units.filter(u=>u.f==='over');
    if(over.length===1&&over[0].size===1){over[0].f='refund'}
    units.forEach(u=>{u.es.forEach(e=>entries[e].members.forEach(x=>entries[x].flight=u.f));if(u.m)u.m.flight=u.f});
    matches.forEach(m=>{if(!m.flight)m.flight=entries[m.a].flight});
    Q.pre=[];
    units.filter(u=>!u.m).forEach(u=>{const e=u.es[0];if(u.f==='refund'){refund=e;entries[e].out={refund:true,level:-1,at:-1};alive.delete(entries[e].p);return}q(u.f,u.L).push(e)});
    ['main','over'].forEach(f=>{(Q[f]||[]).forEach((_,L)=>pair(f,L));settle(f)})};
  log.forEach((ev,i)=>{
    if(ev.t==='in'){if(closed){errors.push({i,msg:'Entries are closed'});return}
      if(!(ev.p>=0&&ev.p<n)){errors.push({i,msg:'Unknown player'});return}
      if(alive.has(ev.p)){errors.push({i,msg:'Player is still in'});return}
      const no=entries.filter(e=>e.p===ev.p).length;const e={idx:entries.length,p:ev.p,no,rebuy:no>0,level:0,byes:[],out:null,match:null,at:i,flight:'pre',members:[entries.length]};
      entries.push(e);alive.set(ev.p,e.idx);q('pre',0).push(e.idx);pair('pre',0)}
    else if(ev.t==='win'){const m=byId[ev.m];if(!m||m.winner!=null){errors.push({i,msg:'No such open match'});return}
      const W=entries[m.a].p===ev.w?m.a:entries[m.b].p===ev.w?m.b:null;if(W==null){errors.push({i,msg:'Winner not in match'});return}
      const Lo=W===m.a?m.b:m.a,f=closed?m.flight:'pre';m.winner=W;m.loser=Lo;m.done=i;
      entries[Lo].out={level:m.level,at:i,by:entries[W].p};alive.delete(entries[Lo].p);entries[W].members.push(...entries[Lo].members);
      entries[W].level=m.level+1;entries[W].match=null;entries[Lo].match=null;q(f,m.level+1).push(W);pair(f,m.level+1);if(closed)settle(f)}
    else if(ev.t==='close'){if(closed)return;doClose()}
  });
  const open=pending(),E=entries.length;
  const fl=f=>{const es=entries.filter(e=>e.flight===f),al=aliveIn(f);const done=closed&&es.length>0&&!pending(f).length&&al.length===1;
    const champ=done?al[0]:null,ranked=es.filter(e=>e.out&&!e.out.refund).sort((x,y)=>y.out.level-x.out.level||y.out.at-x.out.at);
    const places=[],seen=new Set();if(champ!=null){places.push(champ);seen.add(entries[champ].p)}
    if(done)for(const e of ranked){if(seen.has(e.p))continue;seen.add(e.p);places.push(e.idx)}
    return {entries:es.length,complete:done,places,pct:payoutPct(es.length),levels:Math.max(0,...es.map(e=>e.out?e.out.level+1:e.level+1))}};
  const flights=closed?{main:fl('main'),over:fl('over')}:null;
  const complete=closed&&E>=2&&!open.length&&flights.main.complete&&(!flights.over.entries||flights.over.complete);
  const places=flights?flights.main.places:[];
  const levels=[];matches.forEach(m=>{(levels[m.level]=levels[m.level]||[]).push(m.id)});
  const v={};matches.forEach(m=>{v[m.id]={id:m.id,state:m.winner!=null?'done':'pending',ready:m.winner==null,bye:false,
    a:{state:'known',id:entries[m.a].p},b:{state:'known',id:entries[m.b].p},
    winner:m.winner!=null?entries[m.winner].p:null,loser:m.loser!=null?entries[m.loser].p:null}});
  const w=Array(n).fill(0),l=Array(n).fill(0);matches.forEach(m=>{if(m.winner!=null){w[entries[m.winner].p]++;l[entries[m.loser].p]++}});
  const placing={main1:complete?entries[places[0]].p:null,main2:complete&&places[1]!=null?entries[places[1]].p:null,cons1:null,cons2:null};
  const queues=[];['pre','main','over'].forEach(f=>(Q[f]||[]).forEach((A,L)=>{queues[L]=(queues[L]||[]).concat(A||[])}));
  return {format:'ce',version:'2.0',n,entries,matches,queues:Array.from({length:queues.length},(_,L)=>queues[L]||[]),alive:[...alive.values()],closed,complete,
    places,placing,flights,refund,branch:branchInfo(closed?E-(refund!=null?1:0):E),errors,
    v,w,l,rounds:{O:[[]],M:[matches.filter(m=>m.winner!=null).sort((x,y)=>x.done-y.done).map(m=>m.id)],C:[]},levelCount:Math.max(levels.length,queues.length),ready:open.map(m=>m.id),
    canEnter:p=>!closed&&!alive.has(p)};
}
/* What closing right now would do (for the director's preview). */
function previewClose(log,n){const D=derive((log||[]).concat([{t:'close'}]),n);
  return {main:D.flights?D.flights.main.entries:0,over:D.flights?D.flights.over.entries:0,refund:D.refund!=null?D.entries[D.refund].p:null,
    overByes:D.entries.filter(e=>e.flight==='over'&&e.byes.length).map(e=>({p:e.p,byes:e.byes.length}))}}
const api={derive,previewClose,branchInfo,payoutPct,PAYOUT_TIERS,version:'2.0'};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CEEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);

/*!
 * Club Hub — tournament statistics (all formats): master points and Hub Rating (FIBS formula).
 * Format engines report results; this file turns them into points and rating changes.
 */
(function(root){'use strict';
const MP_DEFAULTS={play:1,mainWin:3,consWin:2,main1:5,main2:3,cons1:3};
/* Played matches in play order: Opening, then round by round (Main and Consolation of the same round together). */
function playedMatches(state,v){
  const out=[],R=Math.max(state.rounds.M.length,state.rounds.C.length);
  const push=(st,k)=>(state.rounds[st][k]||[]).forEach(id=>{const m=v[id];if(m&&m.state==='done'&&!m.bye)out.push({id,stage:st,round:k,winner:m.winner,loser:m.loser})});
  push('O',0);for(let k=0;k<R;k++){push('M',k);push('C',k)}
  return out;
}
/* Master points per player index. sum = format summary.
   Bonus points go to every PAID place on a sliding scale (Main: +5, +3, +2, +2, +1, +1, +1, +1; Consolation: +3, +2, +1, +1).
   paid = {main:k, cons:k} paid places in each bracket (default Main 2 + Consolation 1 = the classic three prizes).
   A format may instead supply sum.mpBonus = [{p, pts, label}] (continuous entry does, for Main and Overflow). */
const MAIN_LADDER=[5,3,2,2,1,1,1,1],CONS_LADDER=[3,2,1,1];
function masterPoints(state,sum,settings,paid){
  const S=Object.assign({},MP_DEFAULTS,settings||{}),n=sum.w.length,ms=playedMatches(state,sum.v);
  const rows=Array.from({length:n},()=>({play:S.play,mainWins:0,consWins:0,bonus:0,bonusFor:[],total:0}));
  ms.forEach(m=>{if(m.stage==='C')rows[m.winner].consWins++;else rows[m.winner].mainWins++});
  const add=(i,pts,label)=>{if(i==null||!rows[i]||!pts)return;rows[i].bonus+=pts;rows[i].bonusFor.push(label+' +'+pts)};
  if(Array.isArray(sum.mpBonus))sum.mpBonus.forEach(b=>add(b.p,b.pts,b.label));
  else{const P=sum.placing,pd=Object.assign({main:2,cons:1},paid||{});
    const mainL=[S.main1,S.main2,...MAIN_LADDER.slice(2)],consL=[S.cons1,...CONS_LADDER.slice(1)];
    if(pd.main>=1)add(P.main1,mainL[0],'Main winner');if(pd.main>=2)add(P.main2,mainL[1],'Main runner-up');
    if(pd.cons>=1)add(P.cons1,consL[0],'Consolation winner');if(pd.cons>=2)add(P.cons2,consL[1],'Consolation runner-up')}
  rows.forEach(r=>{r.total=r.play+r.mainWins*S.mainWin+r.consWins*S.consWin+r.bonus});
  return rows;
}
/* FIBS: Pu=1/(10^(D*sqrt(N)/2000)+1); winner gains 4*K*sqrt(N)*P, loser loses 4*K*sqrt(N)*P
   (P=Pu if favourite wins, 1-Pu if underdog wins); K=max(1,5-(experience after match)/100). */
function fibs(rw,rl,N,expW,expL){
  const D=Math.abs(rw-rl),pu=1/(Math.pow(10,D*Math.sqrt(N)/2000)+1),P=rw>=rl?pu:1-pu,base=4*Math.sqrt(N)*P;
  const kW=Math.max(1,5-(expW+N)/100),kL=Math.max(1,5-(expL+N)/100);
  return {gain:base*kW,loss:base*kL};
}
/* start: {idx:{r,exp}} for rated players (others skipped). lengths {main,cons}. Returns per idx {before,after,delta,expBefore,exp,matches}. */
function rateTournament(state,v,start,lengths){
  const cur={};Object.keys(start).forEach(k=>{cur[k]={r:start[k].r,exp:start[k].exp,before:start[k].r,expBefore:start[k].exp,matches:0}});
  playedMatches(state,v).forEach(m=>{const W=cur[m.winner],L=cur[m.loser];if(!W||!L)return;
    const N=m.stage==='C'?lengths.cons:lengths.main,ch=fibs(W.r,L.r,N,W.exp,L.exp);
    W.r+=ch.gain;L.r-=ch.loss;W.exp+=N;L.exp+=N;W.matches++;L.matches++});
  const out={};Object.keys(cur).forEach(k=>{const c=cur[k];const after=Math.round(c.r*100)/100;out[k]={before:c.before,after,delta:Math.round((after-c.before)*100)/100,expBefore:c.expBefore,exp:c.exp,matches:c.matches}});
  return out;
}
/* Starting experience: imported/established ratings count as experienced (400); default/new players start at 0. */
const startExp=m=>m&&m.ratingExp!=null?m.ratingExp:(m&&(m.ratingSource==='import'||m.ratingSource==='play')?400:0);
const api={MP_DEFAULTS,MAIN_LADDER,CONS_LADDER,playedMatches,masterPoints,fibs,rateTournament,startExp};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ClubStats=api;
})(typeof globalThis!=='undefined'?globalThis:this);

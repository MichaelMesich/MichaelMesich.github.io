/*!
 * Club Hub — shared tournament money (all formats)
 * Prize pools are 100% return. Club fee is separate (per player) and the director stipend comes out of it.
 * Format engines only report placings / sides; this file turns them into dollars.
 */
(function(root){'use strict';
const floorTo=(x,rt)=>Math.floor(x/rt+1e-9)*rt;
const DEFAULTS={entry:15,roundTo:5,pct:{main1:50,main2:25,cons1:25},r2spFee:0,clubFee:0,stipend:0,
  feesSubmitted:false,feesSubmittedAt:null,feesSubmittedAmt:0,paid:{},r2sp:[]};
function withDefaults(m){m=Object.assign({},DEFAULTS,m||{});m.pct=Object.assign({},DEFAULTS.pct,m.pct||{});
  m.paid=m.paid||{};m.r2sp=Array.isArray(m.r2sp)?m.r2sp:[];m.roundTo=m.roundTo===1?1:5;return m}

/* Main prizes: every place except the first is rounded DOWN; first place gets the remainder (rounded down);
   anything still left (only when the pool isn't a multiple of the rounding) is reported as leftover. */
function mainPrizes(n,m,places){ // places: [{key,label,pct}] first entry = top prize
  const pool=n*m.entry,rt=m.roundTo,out=[];let used=0;
  places.slice(1).forEach(p=>{const amt=floorTo(pool*p.pct/100,rt);out.push({...p,amount:amt});used+=amt});
  const top=floorTo(pool-used,rt);out.unshift({...places[0],amount:top});used+=top;
  return {pool,prizes:out,leftover:Math.round((pool-used)*100)/100};
}

/* FRC Round 2 SP: split by headcount between first-played winners (Main) and losers (Consolation);
   each side's share goes to the SP player who gets furthest in that bracket; ties split equally. */
function round2SP(m,sum){
  const ent=m.r2sp.filter(i=>i>=0&&i<sum.w.length),pool=ent.length*m.r2spFee,rt=m.roundTo;
  const res={pool,entrants:ent.length,sides:{W:{players:[],share:null,collect:null,each:null,clinched:false},L:{players:[],share:null,collect:null,each:null,clinched:false}},pending:[],leftover:0};
  if(!ent.length||!(m.r2spFee>0))return res;
  ent.forEach(i=>{const f=sum.firstPlayed[i];if(f==='W')res.sides.W.players.push(i);else if(f==='L')res.sides.L.players.push(i);else res.pending.push(i)});
  if(res.pending.length)return res; // shares known once every SP player has played their first match
  const nW=res.sides.W.players.length;
  const wShare=nW===ent.length?pool:nW===0?0:floorTo(pool*nW/ent.length,rt);
  res.sides.W.share=wShare;res.sides.L.share=pool-wShare;
  for(const [k,br,outAt] of [['W','M',1],['L','C',2]]){
    const sd=res.sides[k];if(!sd.players.length)continue;
    const alive=sd.players.filter(i=>sum.l[i]<outAt);
    const score=i=>sum.reach[br][i]*2+(sum.l[i]<outAt?1:0);
    if(alive.length>1)continue; // still being decided
    let best=-1;sd.players.forEach(i=>{best=Math.max(best,score(i))});
    const top=sd.players.filter(i=>score(i)===best);
    sd.collect=top;sd.clinched=true;sd.each=floorTo(sd.share/top.length,rt);
    res.leftover+=sd.share-sd.each*top.length;
  }
  return res;
}

function clubFees(n,m){
  const gross=n*m.clubFee,net=gross-m.stipend,sub=!!m.feesSubmitted,amt=m.feesSubmittedAmt||0;
  let state;if(!(net>0))state='none';else if(sub&&Math.abs(amt-net)>0.005)state='changed';else if(sub)state='submitted';else state='due';
  return {gross,stipend:m.stipend,net,state,submittedAmt:amt};
}

/* Full FRC money summary. sum = FRCEngine.summary(...) */
function frc(n,money,sum){
  const m=withDefaults(money);
  const main=mainPrizes(n,m,[{key:'main1',label:'Main 1st',pct:m.pct.main1},{key:'main2',label:'Main 2nd',pct:m.pct.main2},{key:'cons1',label:'Consolation 1st',pct:m.pct.cons1}]);
  main.prizes.forEach(p=>{p.player=sum?sum.placing[p.key]:null});
  const r2=sum?round2SP(m,sum):{pool:m.r2sp.length*m.r2spFee,entrants:m.r2sp.length,sides:null,pending:[]};
  const fees=clubFees(n,m);
  const owed=n=>{let t=0;main.prizes.forEach(p=>{if(p.player===n)t+=p.amount});
    if(r2.sides)for(const k of ['W','L']){const s=r2.sides[k];if(s.collect&&s.collect.includes(n))t+=s.each}return t};
  const collected=n*m.entry+m.r2sp.length*m.r2spFee+n*m.clubFee;
  return {m,main,r2,fees,owed,collected,pctOk:Math.abs(m.pct.main1+m.pct.main2+m.pct.cons1-100)<0.001};
}
const api={DEFAULTS,withDefaults,mainPrizes,round2SP,clubFees,frc,floorTo};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TournamentMoney=api;
})(typeof globalThis!=='undefined'?globalThis:this);

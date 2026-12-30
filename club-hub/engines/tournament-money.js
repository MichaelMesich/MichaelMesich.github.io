/*!
 * Club Hub — shared tournament money (all formats)
 * Prize pools are 100% return, plus any added money (club or sponsor) in the main prize pool. Club fee is separate (per player) and the director stipend comes out of it.
 * Format engines only report placings / sides; this file turns them into dollars.
 */
(function(root){'use strict';
const floorTo=(x,rt)=>Math.floor(x/rt+1e-9)*rt;
const DEFAULTS={entry:15,added:0,roundTo:5,pct:{main1:50,main2:25,cons1:25},spAFee:20,spBFee:0,r2spFee:20,clubFee:0,stipend:0,
  feesSubmitted:false,feesSubmittedAt:null,feesSubmittedAmt:0,paid:{},spA:[],spB:[],r2sp:[],free:[]};
function withDefaults(m){m=Object.assign({},DEFAULTS,m||{});m.pct=Object.assign({},DEFAULTS.pct,m.pct||{});
  m.paid=m.paid||{};for(const k of ['spA','spB','r2sp','free'])m[k]=Array.isArray(m[k])?m[k]:[];
  const fr=new Set(m.free);for(const k of ['spA','spB','r2sp'])m[k]=m[k].filter(i=>!fr.has(i)); /* free players can't enter pools */m.roundTo=m.roundTo===1?1:5;return m}

/* Main prizes: every place except the first is rounded DOWN; first place gets the remainder (rounded down);
   anything still left (only when the pool isn't a multiple of the rounding) is reported as leftover. */
function mainPrizes(n,m,places){ // places: [{key,label,pct}] first entry = top prize
  const added=Math.max(0,+m.added||0),entries=n*m.entry,pool=entries+added,rt=m.roundTo,out=[];let used=0;
  places.slice(1).forEach(p=>{const amt=floorTo(pool*p.pct/100,rt);out.push({...p,amount:amt});used+=amt});
  const top=floorTo(pool-used,rt);out.unshift({...places[0],amount:top});used+=top;
  return {pool,entries,added,prizes:out,leftover:Math.round((pool-used)*100)/100};
}

/* Finishing groups in one bracket, best first; players eliminated in the same round share a group.
   Only meaningful once that bracket's final has been played. */
function finishGroups(sum,br){
  const outAt=br==='M'?1:2,n=sum.w.length,score=i=>sum.reach[br][i]*2+(sum.l[i]<outAt?1:0);
  const inB=[...Array(n).keys()].filter(i=>sum.reach[br][i]>=0).sort((a,b)=>score(b)-score(a));
  const g=[];inB.forEach(i=>{const last=g[g.length-1];if(last&&score(last[0])===score(i))last.push(i);else g.push([i])});return g;
}
/* Assign bracket prizes to PAYING players. A free-play finisher is skipped and the prize passes down to the
   next-best paying finisher in that bracket; players tied in a group split it. */
function assignPrizes(prizes,sum,free,rt){
  const fr=new Set(free);
  for(const br of ['M','C']){
    const mine=prizes.filter(p=>p.bracket===br);if(!mine.length)continue;
    const finalDone=br==='M'?sum.placing.main1!=null:sum.placing.cons1!=null;
    if(!finalDone)continue;
    const groups=finishGroups(sum,br).map(g=>g.filter(i=>!fr.has(i))).filter(g=>g.length);
    mine.forEach((p,k)=>{const g=groups[k];if(!g){p.players=[];p.unclaimed=true;return}
      p.players=g;p.each=floorTo(p.amount/g.length,rt);p.split=p.amount-p.each*g.length;
});
    // note who was skipped (free players finishing in paid places)
    const rawTop=finishGroups(sum,br).slice(0,mine.length).flat().filter(i=>fr.has(i));if(rawTop.length)mine.forEach(p=>p.skippedFree=rawTop);
  }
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

/* Side Pool A / B (FRC): winner-take-all for the entrant who finishes highest in the MAIN bracket
   (furthest round; the champion beats the runner-up); ties split equally. If no entrant reached Main
   (all lost their opening match), the pool goes to the entrant who gets furthest in Consolation. */
function sidePool(entrants,fee,m,sum){
  const ent=entrants.filter(i=>i>=0&&i<sum.w.length),pool=ent.length*fee,rt=m.roundTo;
  const res={pool,entrants:ent.length,collect:null,each:null,leftover:0,bracket:null};
  if(!ent.length||!(fee>0))return res;
  const pick=(br,outAt)=>{const inB=ent.filter(i=>sum.reach[br][i]>=0);if(!inB.length)return null;
    const alive=inB.filter(i=>sum.l[i]<outAt);if(alive.length>1)return 'pending';
    const score=i=>sum.reach[br][i]*2+(sum.l[i]<outAt?1:0);let best=-1;inB.forEach(i=>{best=Math.max(best,score(i))});
    return inB.filter(i=>score(i)===best)};
  if(ent.some(i=>sum.firstPlayed[i]==null&&sum.reach.M[i]<0))return res; // someone hasn't played the opening yet
  let top=pick('M',1),br='M';
  if(top===null){top=pick('C',2);br='C'}
  if(!top||top==='pending')return res;
  res.collect=top;res.bracket=br;res.each=floorTo(pool/top.length,rt);res.leftover=pool-res.each*top.length;return res;
}
function clubFees(n,m){
  const gross=n*m.clubFee,net=gross-m.stipend,sub=!!m.feesSubmitted,amt=m.feesSubmittedAmt||0;
  let state;if(!(net>0))state='none';else if(sub&&Math.abs(amt-net)>0.005)state='changed';else if(sub)state='submitted';else state='due';
  return {gross,stipend:m.stipend,net,state,submittedAmt:amt};
}

/* Full FRC money summary. sum = FRCEngine.summary(...) */
function frc(n,money,sum){
  const m=withDefaults(money),paying=n-m.free.filter(i=>i>=0&&i<n).length;
  const main=mainPrizes(paying,m,[{key:'main1',label:'Main 1st',pct:m.pct.main1,bracket:'M'},{key:'main2',label:'Main 2nd',pct:m.pct.main2,bracket:'M'},{key:'cons1',label:'Consolation 1st',pct:m.pct.cons1,bracket:'C'}]);
  main.prizes=main.prizes.filter((p,i)=>i===0||p.pct>0); // formats without a place (e.g. no Consolation) just set its % to 0
  main.paying=paying;main.free=n-paying;
  main.prizes.forEach(p=>{p.players=null});
  if(sum)assignPrizes(main.prizes,sum,m.free,m.roundTo);
  main.prizes.forEach(p=>{p.player=p.players&&p.players.length===1?p.players[0]:null});
  const r2=sum?round2SP(m,sum):{pool:m.r2sp.length*m.r2spFee,entrants:m.r2sp.length,sides:null,pending:[]};
  const spA=sum?sidePool(m.spA,m.spAFee,m,sum):{pool:m.spA.length*m.spAFee,entrants:m.spA.length,collect:null};
  const spB=sum?sidePool(m.spB,m.spBFee,m,sum):{pool:m.spB.length*m.spBFee,entrants:m.spB.length,collect:null};
  const fees=clubFees(n,m);
  const owed=n=>{let t=0;main.prizes.forEach(p=>{if(p.players&&p.players.includes(n))t+=p.each});
    if(r2.sides)for(const k of ['W','L']){const s=r2.sides[k];if(s.collect&&s.collect.includes(n))t+=s.each}
    for(const sp of [spA,spB])if(sp.collect&&sp.collect.includes(n))t+=sp.each;return t};
  const collected=paying*m.entry+m.spA.length*m.spAFee+m.spB.length*m.spBFee+m.r2sp.length*m.r2spFee+n*m.clubFee;
  return {m,main,r2,spA,spB,fees,owed,collected,pctOk:Math.abs(m.pct.main1+m.pct.main2+m.pct.cons1-100)<0.001};
}
const api={DEFAULTS,withDefaults,mainPrizes,finishGroups,assignPrizes,round2SP,sidePool,clubFees,frc,floorTo};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TournamentMoney=api;
})(typeof globalThis!=='undefined'?globalThis:this);

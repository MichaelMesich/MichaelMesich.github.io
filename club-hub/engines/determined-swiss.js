/*!
 * Club Hub — Determined Swiss engine (independent module).
 * Carried over VERBATIM from Backgammon Determined Swiss Tournament Manager v1.12.0 (format idea by Steve Reichelt;
 * digital implementation by Michael Mesich). Pairing, records, status, leaders, payouts and the correction cascade are
 * unchanged — only UI code was left out. Do not edit the rules here; change the source manager and re-copy.
 * Data: players [{id,name,seed,sp20,sp2,withdrawn}], winners {"r-m": playerId}, R = 3|4|5.
 */
(function(root){'use strict';
const ceil2=n=>Math.ceil(n/2);
const P=pid=>({t:'p',pid}), BYE={t:'bye'}, TBD={t:'tbd'};
const REF=(k,r,m)=>({t:'ref',k,r,m});
function orderedPlayers(ps){return ps.slice().sort((a,b)=>(a.seed-b.seed)||(a.id-b.id));}
function rosterCheck(ps){
  const issues=[],n=ps.length,seen={};
  if(n<4)issues.push('Roster has '+n+' player'+(n===1?'':'s')+'; 4 or more players are required.');
  ps.forEach(p=>{
    const nm=String(p.name||'').trim().toLowerCase();
    if(!nm)issues.push('Player #'+p.id+' has no name.');
    else if(nm==='bye')issues.push('"BYE" is a reserved name (player #'+p.id+').');
    else if(seen[nm])issues.push('Duplicate name: "'+p.name.trim()+'".');
    else seen[nm]=1;
  });
  return {ok:issues.length===0,issues};
}
function pairUp(list){const out=[];for(let i=0;i<list.length;i+=2)out.push([list[i],i+1<list.length?list[i+1]:BYE]);return out;}
function parseTok(t){if(t==='BYE')return BYE;const m=/^([WL])(\d+)\.(\d+)$/.exec(t);return m?REF(m[1],+m[2],+m[3]):null;}
function resolve(s,rounds){
  if(s.t==='p')return {pid:s.pid};
  if(s.t==='bye')return {bye:true};
  if(s.t==='tbd')return {wait:true,label:'Waiting for Round 2 to finish'};
  const label=(s.k==='W'?'Winner':'Loser')+' of R'+s.r+' M'+s.m;
  const src=rounds[s.r-1]&&rounds[s.r-1][s.m-1];
  if(!src)return {missing:true,label};
  if(src.winner==null)return {wait:true,label,from:src.id};
  if(s.k==='W')return {pid:src.winner};
  const lo=src.winner===src.a.pid?src.b:src.a;
  if(lo.pid==null)return {missing:true,label};
  return {pid:lo.pid};
}
function makeMatch(r,m,sa,sb,rounds,winners,ctx){
  const a=resolve(sa,rounds),b=resolve(sb,rounds);
  const id=r+'-'+m,mt={id,r,m,a,b,winner:null,auto:false,status:'Waiting'};
  const ent=winners[id];
  if(a.bye||b.bye){
    const o=a.bye?b:a;
    if(o.pid!=null){mt.winner=o.pid;mt.auto=true;mt.status='BYE – Advanced';}
  }else if(a.pid!=null&&b.pid!=null){
    if(ent==null)mt.status='Ready';
    else if(ent===a.pid||ent===b.pid){mt.winner=ent;mt.status='Complete';}
    else mt.status='Check entry';
  }else if(ent!=null)mt.status='Check entry';
  const wd=ctx&&ctx.wd;
  if(wd&&wd.size){
    const aw=a.pid!=null&&wd.has(a.pid),bw=b.pid!=null&&wd.has(b.pid);
    if(a.bye||b.bye){const o=a.bye?b:a;if(o.pid!=null&&wd.has(o.pid))mt.void=true;}
    else if(a.pid!=null&&b.pid!=null&&ent==null){
      if(aw&&bw){mt.winner=(ctx.rank[a.pid]<=ctx.rank[b.pid])?a.pid:b.pid;mt.auto=true;mt.void=true;mt.status='Voided';}
      else if(aw||bw){mt.winner=aw?b.pid:a.pid;mt.auto=true;mt.forfeit=aw?a.pid:b.pid;mt.status='Forfeit – Advanced';}
    }
  }
  return mt;
}
function r2Struct(n){
  const k=ceil2(n),items=[];
  for(let j=1;j<=k;j++)items.push({k:'W',j});
  for(let j=1;j<=(n%2?k-1:k);j++)items.push({k:'L',j});
  if(items.length%2)items.push({k:'BYE'});
  const r2=[];
  for(let x=0;x<items.length;x+=2){
    const a=items[x],b=items[x+1],bye=a.k==='BYE'||b.k==='BYE';
    r2.push({i:r2.length+1,a,b,bye,origin:[a,b].filter(s=>s.k!=='BYE').map(s=>s.j),type:bye?'BYE':(a.k===b.k?a.k+b.k:'WL')});
  }
  return r2;
}
function r3Plan(n){
  const k=ceil2(n),odd=n%2===1,r2=r2Struct(n),problems=[];
  const E={WW:[2,1],LL:[1,0],WL:[1.5,0.5],BYE:[1]};
  const slots=[];
  r2.forEach(m=>{
    slots.push({tok:'W2.'+m.i,kind:'W',i:m.i,e:E[m.type][0],origin:m.origin});
    if(!m.bye)slots.push({tok:'L2.'+m.i,kind:'L',i:m.i,e:E[m.type][1],origin:m.origin});
  });
  let pairs=[];
  if(n===4)pairs=[['W2.1','L2.2'],['L2.1','W2.2']];
  else if(n===5)pairs=[['L2.1','W2.2'],['L2.2','W2.3'],['W2.1','BYE']];
  else if(n===6)pairs=[['W2.1','W2.2'],['L2.1','W2.3'],['L2.2','L2.3']];
  else{
    const list=slots.slice().sort((a,b)=>(b.e-a.e)||(a.i-b.i)||((a.kind==='W'?0:1)-(b.kind==='W'?0:1)));
    let byeSlot=null;
    if(odd){
      const risky=s=>(s.kind==='W'&&r2[s.i-1].bye)||s.origin.indexOf(k)>=0;
      let idx=list.length-1;
      for(let x=list.length-1;x>=0;x--){if(!risky(list[x])){idx=x;break;}}
      byeSlot=list.splice(idx,1)[0];
    }
    while(list.length){
      const A=list.shift();
      let j=list.findIndex(s=>s.i!==A.i&&!s.origin.some(o=>A.origin.indexOf(o)>=0));
      if(j<0)j=list.findIndex(s=>s.i!==A.i);
      if(j<0)j=0;
      const B=list.splice(j,1)[0];
      pairs.push([A.tok,B.tok]);
    }
    if(byeSlot)pairs.push([byeSlot.tok,'BYE']);
  }
  const used={},to={},r1={};
  pairs.forEach((pr,x)=>pr.forEach(t=>{if(t!=='BYE'){used[t]=(used[t]||0)+1;to[t]=x+1;}}));
  slots.forEach(s=>{if(used[s.tok]!==1)problems.push('Round 3 slot '+s.tok+' is used '+(used[s.tok]||0)+' times (expected once).');});
  const nb=pairs.filter(p=>p.indexOf('BYE')>=0).length;
  if(nb!==(odd?1:0))problems.push('Round 3 has '+nb+' BYE match(es); expected '+(odd?1:0)+'.');
  if(pairs.length!==k)problems.push('Round 3 has '+pairs.length+' matches; expected '+k+'.');
  r2.forEach(m=>[m.a,m.b].forEach(it=>{if(it.k!=='BYE'){(r1[it.j]=r1[it.j]||{})[it.k]=m.i;}}));
  return {k,odd,r2,slots,pairs,to,r1,problems};
}
/* Rounds 4+ use the same slot method as Round 3: every match gives a winner slot and a loser slot with an expected-wins score. */
function nextSlots(r,pairs,byTok){
  const out=[];
  pairs.forEach((pr,x)=>{
    const a=pr[0]==='BYE'?null:byTok[pr[0]],b=pr[1]==='BYE'?null:byTok[pr[1]],i=x+1;
    if(!a||!b){const A=a||b;if(!A)return;out.push({tok:'W'+r+'.'+i,kind:'W',i,e:A.e+1,origin:A.origin,risk:true,bye:true});return;}
    const avg=(a.e+b.e)/2,origin=a.origin.concat(b.origin.filter(o=>a.origin.indexOf(o)<0)),risk=!!(a.risk||b.risk);
    out.push({tok:'W'+r+'.'+i,kind:'W',i,e:avg+1,origin,risk,bye:false});
    out.push({tok:'L'+r+'.'+i,kind:'L',i,e:avg,origin,risk,bye:false});
  });
  return out;
}
function planRound(slots,odd){
  const list=slots.slice().sort((a,b)=>(b.e-a.e)||(a.i-b.i)||((a.kind==='W'?0:1)-(b.kind==='W'?0:1)));
  let byeSlot=null;
  if(odd){
    let idx=list.length-1;for(let x=list.length-1;x>=0;x--){if(!list[x].risk){idx=x;break;}}byeSlot=list.splice(idx,1)[0];
  }
  const pairs=[];
  const ov=(A,B)=>{let c=0;for(const o of B.origin)if(A.origin.indexOf(o)>=0)c++;return c;};
  while(list.length){
    const A=list.shift();
    let j=-1;
    j=list.findIndex(s=>s.i!==A.i&&ov(A,s)===0);
    if(j<0){let best=Infinity;list.forEach((s,x)=>{if(s.i!==A.i){const c=ov(A,s);if(c<best){best=c;j=x;}}});}
    if(j<0)j=0;
    const B=list.splice(j,1)[0];
    pairs.push([A.tok,B.tok]);
  }
  if(byeSlot)pairs.push([byeSlot.tok,'BYE']);
  return pairs;
}
const PLAN_CACHE={};
function planAll(n,R){
  const ck=n+'|'+R;if(PLAN_CACHE[ck])return PLAN_CACHE[ck];
  const pl=planAllRaw(n,R);PLAN_CACHE[ck]=pl;return pl;
}
function planAllRaw(n,R){
  const pl=r3Plan(n),k=pl.k;
  pl.byRound={3:pl.pairs};
  if(R>3){
    let byTok={};
    pl.slots.forEach(s=>{byTok[s.tok]=Object.assign({risk:(s.kind==='W'&&pl.r2[s.i-1].bye)||(pl.odd&&s.origin.indexOf(k)>=0)},s);});
    let prev=nextSlots(3,pl.pairs,byTok);
    for(let r=4;r<=R;r++){
      const pairs=planRound(prev,pl.odd);
      pl.byRound[r]=pairs;
      pairs.forEach((pr,x)=>pr.forEach(t=>{if(t!=='BYE')pl.to[t]=x+1;}));
      const used={};pairs.forEach(pr=>pr.forEach(t=>{if(t!=='BYE')used[t]=(used[t]||0)+1;}));
      prev.forEach(sl=>{if(used[sl.tok]!==1)pl.problems.push('Round '+r+' slot '+sl.tok+' is used '+(used[sl.tok]||0)+' times (expected once).');});
      if(pairs.length!==pl.k)pl.problems.push('Round '+r+' has '+pairs.length+' matches; expected '+pl.k+'.');
      const bt={};prev.forEach(sl=>bt[sl.tok]=sl);
      prev=nextSlots(r,pairs,bt);
    }
  }
  return pl;
}
function r3r(pl,tok){const x=pl.to[tok];if(!x)return '—';const rr=(+/^[WL](\d+)/.exec(tok)[1])+1;const pr=(pl.byRound&&pl.byRound[rr]||pl.pairs)[x-1];return 'R'+rr+' M'+x+(pr&&pr.indexOf('BYE')>=0?' (BYE)':'');}
function nextTxt(pl,i){return i?'R2 M'+i+' / '+r3r(pl,'W2.'+i)+' if win, '+r3r(pl,'L2.'+i)+' if lose':'—';}
function buildTournament(players,winners,R){
  R=normR(R);
  const ord=orderedPlayers(players),n=ord.length,k=ceil2(n);
  const rounds=[];for(let q=0;q<R;q++)rounds.push([]);const notes=[];
  const ctx={wd:new Set(players.filter(p=>p.withdrawn).map(p=>p.id)),rank:{}};ord.forEach((p,i)=>{ctx.rank[p.id]=i;});
  const add=(ri,specs)=>specs.forEach((sp,i)=>rounds[ri].push(makeMatch(ri+1,i+1,sp[0],sp[1],rounds,winners,ctx)));
  const s1=[];for(let i=0;i<n;i+=2)s1.push([P(ord[i].id),i+1<n?P(ord[i+1].id):BYE]);
  add(0,s1);
  const wl=[],ll=[],m=n%2?k-1:k;
  for(let i=1;i<=k;i++)wl.push(REF('W',1,i));
  for(let i=1;i<=m;i++)ll.push(REF('L',1,i));
  add(1,pairUp(wl.concat(ll)));
  const plan=planAll(n,R);
  for(let r=3;r<=R;r++)add(r-1,plan.byRound[r].map(pr=>pr.map(parseTok)));
  const warnings=plan.problems.slice();
  const hadBye=new Set(),met=new Set();
  const seeRound=ri=>rounds[ri].forEach(x=>{if(x.a.bye&&x.b.pid!=null)hadBye.add(x.b.pid);if(x.b.bye&&x.a.pid!=null)hadBye.add(x.a.pid);if(x.a.pid!=null&&x.b.pid!=null){met.add(x.a.pid+'|'+x.b.pid);met.add(x.b.pid+'|'+x.a.pid);}});
  seeRound(0);seeRound(1);
  for(let ri=2;ri<R;ri++){
    rounds[ri].forEach(x=>{
      if((x.a.bye&&hadBye.has(x.b.pid))||(x.b.bye&&hadBye.has(x.a.pid)))warnings.push('Round '+(ri+1)+' BYE (match '+x.id+') went to a player who already had a BYE. This can happen with an odd number of players. It is allowed (a BYE counts as a win); to avoid it, add or remove one player before play starts.');
      if(x.a.pid!=null&&x.b.pid!=null&&met.has(x.a.pid+'|'+x.b.pid))x.rematch=true;
    });
    seeRound(ri);
  }
  if(R===4&&n<16)notes.push('4 rounds works best with 16 or more players. With '+n+' players some repeat opponents are possible in the later rounds; they are flagged “rematch”.');
  if(R===5&&n<32)notes.push('5 rounds works best with 32 or more players. With '+n+' players some repeat opponents are likely in the later rounds; they are flagged “rematch”.');
  const matches=[].concat(...rounds);
  return {rounds,matches,notes,fallback:false,warnings,plan,R};
}
function computeRecords(players,t){
  const rec={};players.forEach(p=>rec[p.id]={w:0,l:0,b:0});
  t.matches.forEach(m=>{
    if(m.winner==null||m.void)return;
    if(rec[m.winner]){rec[m.winner].w++;if(m.a.bye||m.b.bye)rec[m.winner].b++;}
    const lo=m.winner===m.a.pid?m.b:m.a;
    if(lo.pid!=null&&rec[lo.pid])rec[lo.pid].l++;
  });
  return rec;
}
function statusOf(check,t){
  if(!check.ok)return 'Check roster';
  if(t.matches.some(m=>m.status==='Check entry'))return 'Check winner entries';
  if(!t.matches.some(m=>m.status==='Complete'))return 'Not Started';
  if(t.matches.every(m=>m.winner!=null))return 'Complete';
  return 'In Progress';
}
function leadersOf(list,rec){
  if(!list.length)return [];
  let mw=-1;list.forEach(p=>{mw=Math.max(mw,rec[p.id].w);});
  const top=list.filter(p=>rec[p.id].w===mw);
  let ml=Infinity;top.forEach(p=>{ml=Math.min(ml,rec[p.id].l);});
  return top.filter(p=>rec[p.id].l===ml).map(p=>p.id);
}
const normR=r=>(+r===4?4:+r===5?5:3);
const stdPct=R=>Math.round(1000/(R-1))/10;
function winFrac(R){return 1/(R-1);}
function winAmtDef(T){return T.entry*winFrac(T.numRounds);}
function winAmtMax(T){const n=(T.players||[]).length;if(n>=2)return Math.floor(T.entry*n/(T.numRounds*ceil2(n))*100)/100;return Math.floor(T.entry*200/T.numRounds)/100;}
function winSafe(e,R){return Math.floor(2*e*5/(R*6)*100)/100;}
function winOver(T){return T.winAmt!=null&&T.winAmt>winAmtMax(T)+0.004;}
function winAmtNow(T){return (T.winAmt==null)?winAmtDef(T):Math.min(winAmtMax(T),Math.max(1,T.winAmt));}
function computePayouts(players,rec,status,entry,spEntry,anyResult,R,spEntryB,voidN,rt,wp){
  R=R||3;rt=rt===5?5:1;const n=players.length,pool=n*entry,totalMatches=R*ceil2(n)-(voidN||0);
  const fl=x=>rt>1?Math.floor(x/rt+1e-9)*rt:Math.trunc(x);
  const custom=(wp!=null&&Number.isFinite(+wp)&&+wp>0);
  const affordable=Math.floor(pool/Math.max(1,totalMatches)*100+1e-9)/100;
  const winExact=custom?Math.min(+wp,affordable):entry*winFrac(R);let win=winExact;
  if(custom&&+wp>affordable+1e-9){win=fl(affordable);if(!(win>0))win=affordable;}
  if(!custom){const near=Math.round(winExact/rt)*rt;win=(near*totalMatches<=pool+1e-9)?near:fl(winExact);if(!(win>0))win=winExact;}
  const bonusPool=Math.max(0,pool-totalMatches*win);
  const complete=status==='Complete';
  const lead=anyResult?leadersOf(players,rec):[];
  const sole=lead.length===1;
  const lead2=sole?leadersOf(players.filter(p=>p.id!==lead[0]),rec):[];
  const bonusShare=lead.length?(sole&&lead2.length?fl(bonusPool*0.6):fl(bonusPool/lead.length)):0;
  const bonusShare2=lead2.length?fl(bonusPool*0.4/lead2.length):0;
  const bonusOf=id=>lead.includes(id)?bonusShare:(lead2.includes(id)?bonusShare2:0);
  const spPlayers=players.filter(p=>p.sp20),spPlayersB=players.filter(p=>p.sp2);
  const spPoolA=spPlayers.length*spEntry,spPoolB=spPlayersB.length*(spEntryB||0),spPool=spPoolA+spPoolB;
  const spLead=anyResult?leadersOf(spPlayers,rec):[],spLeadB=anyResult?leadersOf(spPlayersB,rec):[];
  const spShare=spLead.length?fl(spPoolA/spLead.length):0,spShareB=spLeadB.length?fl(spPoolB/spLeadB.length):0;
  const per={};
  let total=0,winsTotal=0;
  players.forEach(p=>{
    const mw=rec[p.id].w*win;
    const bonus=complete?bonusOf(p.id):0;
    const sp=complete&&spLead.includes(p.id)?spShare:0,spB=complete&&spLeadB.includes(p.id)?spShareB:0;
    per[p.id]={win:mw,bonus,sp,spB,total:mw+bonus+sp+spB,projBonus:bonusOf(p.id),projSp:spLead.includes(p.id)?spShare:0,projSpB:spLeadB.includes(p.id)?spShareB:0};
    total+=per[p.id].total;winsTotal+=mw;
  });
  const bonusRem=lead.length?bonusPool-bonusShare*lead.length-bonusShare2*lead2.length:0;
  const spRem=(spLead.length?spPoolA-spShare*spLead.length:0)+(spLeadB.length?spPoolB-spShareB*spLeadB.length:0);
  return {per,total,win,winExact,rt,pool,totalMatches,bonusPool,spPool,spPoolA,spPoolB,lead,lead2,spLead,spLeadB,bonusShare,bonusShare2,spShare,spShareB,complete,remainder:bonusRem+spRem,winsTotal,
    verified:complete&&Math.abs(total+bonusRem+spRem-(pool+spPool))<0.005};
}
function cleanWinners(players,winners,R){
  const w=Object.assign({},winners),removed=[];
  for(let i=0;i<R+4;i++){
    const t=buildTournament(players,w,R);
    const bad=t.matches.filter(m=>m.status==='Check entry'&&w[m.id]!=null).map(m=>m.id);
    if(!bad.length)break;
    bad.forEach(id=>{delete w[id];removed.push(id);});
  }
  return {winners:w,removed};
}

/* ---- Club Hub wrapper (no rule changes): one call that derives everything the Hub needs ---- */
function derive(T){
  const players=T.players||[],R=normR(T.numRounds),check=rosterCheck(players);
  const t=check.ok?buildTournament(players,T.winners||{},R):{rounds:Array.from({length:R},()=>[]),matches:[],notes:[],warnings:[],plan:null,R};
  const rec=computeRecords(players,t),status=statusOf(check,t),anyResult=t.matches.some(m=>m.status==='Complete');
  const pay=computePayouts(players,rec,status,+T.entry||0,+T.sp20Entry||0,anyResult,R,+T.sp2Entry||0,t.matches.filter(m=>m.void).length,T.roundTo===5?5:1,T.winAmt);
  const sb=!!T.showByes;
  const standings=players.slice().sort((a,b)=>(rec[b.id].w-rec[a.id].w)||(sb?((rec[a.id].b||0)-(rec[b.id].b||0)):0)||(rec[a.id].l-rec[b.id].l)||String(a.name).localeCompare(String(b.name),undefined,{sensitivity:'base'}));
  const rank={};standings.forEach(p=>{rank[p.id]=1+standings.filter(q=>rec[q.id].w>rec[p.id].w||(rec[q.id].w===rec[p.id].w&&((sb&&(rec[q.id].b||0)<(rec[p.id].b||0))||((!sb||(rec[q.id].b||0)===(rec[p.id].b||0))&&rec[q.id].l<rec[p.id].l)))).length;});
  const integrity=!(status==='Complete')||t.matches.some(m=>m.void)||players.every(p=>rec[p.id].w+rec[p.id].l===R);
  return {check,t,rec,status,pay,standings,rank,anyResult,integrity,n:players.length,R};
}
const api={version:'1.12.0',derive,orderedPlayers,rosterCheck,buildTournament,cleanWinners,computeRecords,statusOf,leadersOf,computePayouts,
  planAll,r2Struct,r3Plan,r3r,nextTxt,normR,winAmtDef,winAmtMax,winOver,winAmtNow,stdPct,ceil2};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DSEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);

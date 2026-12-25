/*!
 * Club Hub — Single Elimination engine (independent module).
 * Same interface as the First Round Consolation engine: create(n), evaluate(state, results), summary(state, results).
 * Bracket size is the next power of two; byes go to the top seeds using standard seeding (1 v 16, 8 v 9, …).
 * Round 1 matches are "O-0-j"; later rounds are "M-r-j" (the last one is the Final). There is no Consolation.
 */
(function(root){'use strict';
function order(P){let o=[1];while(o.length<P){const m=o.length*2+1;o=o.flatMap(s=>[s,m-s])}return o}
function create(n){
  if(!(n>=2&&n<=128))throw new Error('Single elimination needs 2 to 128 players.');
  let P=1;while(P<n)P*=2;const seeds=order(P),nodes={},O=[],M=[];
  for(let j=0;j<P/2;j++){const id='O-0-'+j,s1=seeds[2*j],s2=seeds[2*j+1];
    nodes[id]={id,stage:'O',round:0,a:s1<=n?{player:s1-1}:null,b:s2<=n?{player:s2-1}:null};O.push(id)}
  let prev=O;for(let r=0;prev.length>1;r++){const lvl=[];for(let j=0;j<prev.length/2;j++){const id=`M-${r}-${j}`;
    nodes[id]={id,stage:'M',round:r,a:{id:prev[2*j],kind:'W'},b:{id:prev[2*j+1],kind:'W'}};lvl.push(id)}M.push(lvl);prev=lvl}
  return {n,format:'se',nodes,rounds:{O:[O],M,C:[]},openingBye:null,conditionalId:null,layoutInfo:'se'};
}
function evaluate(state,results){
  results=results||{};const v={},N=state.nodes;
  const order=[...state.rounds.O[0],...state.rounds.M.flat()];
  for(const id of order){const nd=N[id];
    const slot=s=>{if(s==null)return {state:'empty',id:null};if(s.player!=null)return {state:'known',id:s.player};
      const src=v[s.id];if(src.state==='done'&&src.winner!=null)return {state:'known',id:src.winner};if(src.state==='done'&&src.winner==null)return {state:'empty',id:null};return {state:'pending',id:null}};
    const a=slot(nd.a),b=slot(nd.b),m={id,a,b,state:'pending',winner:null,loser:null,bye:false,ready:false};
    if(a.state==='empty'&&b.state==='empty'){m.state='done';m.bye=true}
    else if(a.state==='known'&&b.state==='empty'){m.state='done';m.bye=true;m.winner=a.id}
    else if(b.state==='known'&&a.state==='empty'){m.state='done';m.bye=true;m.winner=b.id}
    else if(a.state==='known'&&b.state==='known'){const r=results[id];
      if(r===a.id||r===b.id){m.state='done';m.winner=r;m.loser=r===a.id?b.id:a.id}else m.ready=true}
    v[id]=m}
  return v;
}
function summary(state,results){
  const v=evaluate(state,results),n=state.n,w=Array(n).fill(0),l=Array(n).fill(0),byes=Array(n).fill(0),fp=Array(n).fill(null),reach=Array(n).fill(0);
  const ids=[...state.rounds.O[0],...state.rounds.M.flat()];
  for(const id of ids){const m=v[id],lvl=id[0]==='O'?0:+id.split('-')[1]+1;
    [m.a,m.b].forEach(s=>{if(s.state==='known')reach[s.id]=Math.max(reach[s.id],lvl)});
    if(m.state!=='done'||m.winner==null)continue;
    if(m.bye){byes[m.winner]++;continue}
    w[m.winner]++;l[m.loser]++;if(fp[m.winner]==null)fp[m.winner]='W';if(fp[m.loser]==null)fp[m.loser]='L'}
  const fin=state.rounds.M.length?state.rounds.M[state.rounds.M.length-1][0]:state.rounds.O[0][0],F=v[fin];
  const complete=F.state==='done'&&F.winner!=null;
  const placing={main1:complete?F.winner:null,main2:complete&&!F.bye?F.loser:null,cons1:null,cons2:null};
  const status=Array.from({length:n},(_,i)=>placing.main1===i?'Champion':placing.main2===i?'Runner-up':l[i]?'Out':'Still in');
  return {v,w,l,byes,firstPlayed:fp,reach:{M:reach,C:Array(n).fill(-1)},placing,status,anyPlayed:w.some(x=>x>0),complete,ready:ids.filter(id=>v[id].ready)};
}
const api={create,evaluate,summary,version:'1.0'};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SEEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);

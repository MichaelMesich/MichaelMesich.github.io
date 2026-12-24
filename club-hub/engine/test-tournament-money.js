const M=require('./engines/tournament-money.js'),E=require('./engines/first-round-consolation.js');
const exp={4:[30,15,15],5:[45,15,15],6:[50,20,20],7:[55,25,25],8:[60,30,30],9:[75,30,30],10:[80,35,35],11:[85,40,40],12:[90,45,45],14:[110,50,50],16:[120,60,60],18:[140,65,65],20:[150,75,75],24:[180,90,90],32:[240,120,120]};
let bad=0;
for(const [n,e] of Object.entries(exp)){const r=M.frc(+n,{},null);const got=r.main.prizes.map(p=>p.amount);if(got.join()!==e.join()||r.main.leftover!==0){bad++;console.log('n',n,got,r.main.leftover)}}
// R2SP: simulate random full tournaments; pool fully assigned when complete
let seed=7;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
for(let n=4;n<=32;n++)for(let r=0;r<30;r++){const s=E.create(n),res={};
  for(;;){const v=E.evaluate(s,res);const rd=Object.values(v).filter(x=>x.ready);if(!rd.length)break;const m=rd[Math.floor(rnd()*rd.length)];res[m.id]=rnd()<.5?m.a.id:m.b.id}
  const ent=[...Array(n).keys()].filter(()=>rnd()<.5);const sum=E.summary(s,res);
  const out=M.frc(n,{r2spFee:10,r2sp:ent},sum);
  if(ent.length){const t=(out.r2.sides.W.collect?out.r2.sides.W.each*out.r2.sides.W.collect.length:0)+(out.r2.sides.L.collect?out.r2.sides.L.each*out.r2.sides.L.collect.length:0)+out.r2.leftover;
    if(Math.abs(t-ent.length*10)>0.001){bad++;console.log('r2 not fully paid',n,t,ent.length*10,JSON.stringify(out.r2.sides))}
    // collectors must be on correct side
    for(const i of out.r2.sides.W.collect||[])if(sum.firstPlayed[i]!=='W'){bad++;console.log('side err')}
    // main champion must be W-side collector if SP
    if(ent.includes(sum.placing.main1)&&!(out.r2.sides.W.collect||[]).includes(sum.placing.main1)){bad++;console.log('champ not collecting',n)}
    if(ent.includes(sum.placing.cons1)&&sum.firstPlayed[sum.placing.cons1]==='L'&&!(out.r2.sides.L.collect||[]).includes(sum.placing.cons1)){bad++;console.log('cons champ not collecting',n)}
  }
  const tot=out.main.prizes.reduce((a,p)=>a+p.amount,0)+out.main.leftover;if(tot!==n*15){bad++;console.log('main total')}
}
// example from chat: 8 SP @10, 5 W 3 L -> 50/30
console.log('bad',bad);

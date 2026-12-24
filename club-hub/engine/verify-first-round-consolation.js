const fs=require('fs');const p=JSON.parse(fs.readFileSync('frc_pieces.json','utf8'));
const E=require('./engines/first-round-consolation.js');
let js=p.full.replace("function update(){","function update(){return;");
js+=";globalThis.__T={get nodes(){return nodes},get rounds(){return rounds},get openingBye(){return openingBye},get conditionalId(){return conditionalId},evalAll,setResults(r){results=r},generate};";
const els={};const el=()=>({value:'',checked:false,textContent:'',innerHTML:'',hidden:false,disabled:false,style:{},addEventListener(){},click(){},replaceChildren(){},querySelector(){return null}});
globalThis.document={getElementById:id=>els[id]||(els[id]=el()),addEventListener(){},createElement:()=>el()};
globalThis.window={addEventListener(){}};globalThis.alert=m=>{throw Error('alert:'+m)};
new Function(js)();const T=globalThis.__T;
let seed=12345;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
let checks=0,fails=0;
for(let n=4;n<=64;n++){
  document.getElementById('names');document.getElementById('title');els.names.value=Array.from({length:n},(_,i)=>'P'+i).join('\n');els.title.value='t';
  T.generate();
  const s=E.create(n);
  const same=JSON.stringify(T.nodes)===JSON.stringify(s.nodes)&&JSON.stringify(T.rounds)===JSON.stringify(s.rounds)&&T.openingBye===s.openingBye&&T.conditionalId===s.conditionalId;
  checks++;if(!same){fails++;console.log('STRUCTURE MISMATCH n='+n)}
  const runs=n<=32?40:10;
  for(let r=0;r<runs;r++){
    const res={};
    for(let step=0;step<500;step++){
      T.setResults({...res});const a=T.evalAll();const b=E.evaluate(s,res);
      checks++;if(JSON.stringify(a)!==JSON.stringify(b)){fails++;console.log('STATE MISMATCH n='+n);break}
      const ready=Object.values(b).filter(x=>x.ready);if(!ready.length)break;
      const m=ready[Math.floor(rnd()*ready.length)];res[m.id]=rnd()<.5?m.a.id:m.b.id;
    }
    const sm=E.summary(s,res);
    if(!sm.complete){fails++;console.log('did not complete n='+n)}
    // every player >=2 played matches; placings distinct
    for(let i=0;i<n;i++)if(sm.w[i]+sm.l[i]<2){fails++;console.log('player <2 matches n='+n);break}
    const pl=[sm.placing.main1,sm.placing.main2,sm.placing.cons1];if(new Set(pl).size!==3||pl.includes(null)){fails++;console.log('placing issue n='+n,pl)}
  }
}
console.log('checks',checks,'fails',fails);

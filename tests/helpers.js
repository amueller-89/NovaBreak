'use strict';
const {Duel,RULES}=require('../engine/duel.js');
const {scoreRun}=require('../engine/scores.js');
const tick=RULES.step;
function advance(d,seconds){
  for(let i=0;i<Math.round(seconds/tick);i++) d.step(tick);
}
function start(){
  const d=new Duel();
  while(d.state==='intro')d.step(tick);
  return d;
}
function fight(boss,phase=0,emit){
  const d=new Duel(emit,{boss,phase});
  while(d.state==='intro')d.step(RULES.step);
  return d;
}
function step(d,n){
  for(let i=0;i<n;i++)d.step(RULES.step);
}
module.exports={Duel,RULES,scoreRun,tick,advance,start,fight,step};

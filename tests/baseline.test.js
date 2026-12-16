'use strict';
// Fixed input changes from both-phase clears on 6e1d5b5, before extraction.
// Each row is [step, horizontal, vertical, optional immediate action].
// Hash observable outcomes at every step, not implementation-specific state.
const test=require('node:test');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {Duel,RULES}=require('../combat.js');
const {scoreRun}=require('../scores.js');

for(const boss of ['oni','vesper','redline','deadair']){
  test(boss+' reproduces the original clear tick for tick',()=>{
    const {inputs,steps,expected}=require('./fixtures/'+boss+'.json');
    const hash=createHash('sha256');
    let i=0,x=0,y=0;
    const hits=[],phases=[];
    const d=new Duel((name,e)=>{
      hash.update(JSON.stringify([i,name,e?.kind,e?.cue,e?.index,e?.channel,e?.success]));
      if(name==='hurt')hits.push(i);
      if(name==='phaseBreak'||name==='intro')phases.push(i);
    },{boss});
    let next=0;
    for(;i<steps;i++){
      if(inputs[next]?.[0]===i){
        const [,dx,dy,action]=inputs[next++];
        x=dx;y=dy;
        if(action)d.act(action);
      }
      d.step(RULES.step,x,y);
      hash.update(JSON.stringify([d.phase,d.state,d.p.hp,d.b.hp,d.shots.length,d.returns.length,
        Math.round(d.p.x*100),Math.round(d.p.y*100),Math.round(d.elapsed*120)]));
    }
    assert.equal(d.state,'won');
    const actual={hits,phases,stats:d.stats,score:scoreRun(d),digest:hash.digest('hex')};
    assert.deepEqual(actual,expected);
  });
}

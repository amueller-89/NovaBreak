'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,scoreRun,step}=require('../helpers.js');
const {playStage}=require('../pilot.js');

for(const boss of ['redline','deadair']){
  test(boss+' can be cleared through both phases with regular and precise timing',()=>{
    for(const threshold of [34,42]){
      const d=playStage(boss,threshold);
      assert.equal(d.state,'won');
      assert.equal(d.phase,1);
      assert.ok(scoreRun(d).total>0);
      assert.ok(d.stats.parries>20);
      if(threshold===42)assert.ok(d.stats.perfect<d.stats.parries);
    }
  });
  test(boss+' practice loops without accumulating shots or stalling',()=>{
    const stations=[];
    const d=new Duel((name,e)=>{if(name==='station')stations.push(e.channel)},{boss,phase:1,invulnerable:true});
    step(d,120*(boss==='deadair'?140:110));
    assert.ok(d.stage.tick>12000);
    assert.ok(d.shots.length<300);
    assert.equal(d.p.hp,3);
    if(boss==='deadair'){
      assert.equal(new Set(stations).size,3);
      assert.ok(stations.every((ch,i)=>ch!==stations[i-1]));
    }
  });
}

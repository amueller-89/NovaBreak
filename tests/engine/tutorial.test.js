'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const TutorialDuel=require('../../engine/tutorial.js');
const {Duel,RULES,score}=require('../../engine/duel.js');
const {scoreRun}=require('../../engine/scores.js');

function play(i,taps=[],walk=false){
  const d=new TutorialDuel(i);
  while(!d.outcome&&d.tick<900){
    const n=d.tick;
    if(taps.includes(n))d.press(d.special?.kind||(i===8?'roll':'parry'),i===8?1:0,0);
    const sideways=walk&&n>=310&&n<334;
    d.step(RULES.step,sideways?1:0,0);
  }
  assert.ok(d.outcome);
  assert.equal(d.practice,true);
  assert.equal(scoreRun(d),null);
  assert.equal(d.timeline,null);
  return d;
}
test('dojo reuses the aimed opening and only restores Burns in lesson two',()=>{
  const blue=new TutorialDuel(0),mixed=new TutorialDuel(1);
  for(const d of [blue,mixed]){
    assert.deepEqual(d.events,score(0).slice(0,3));
    for(const e of d.events){d.index++;d.event(e)}
    assert.deepEqual(d.shots.filter(s=>s.r===11).map(s=>s.dodge),[false,false,d===mixed]);
  }
  assert.equal(blue.tuning.dodge,0);
  assert.equal(mixed.tuning.dodge,30);
  assert.equal(play(1,[158,280,365]).cause,'dodge');
  assert.equal(new Duel().tuning.lives,3);
});
test('both Ring drills keep the same count-in, beat grid and timing',()=>{
  const a=new TutorialDuel(3),b=new TutorialDuel(4);
  assert.deepEqual([a.mode,b.mode],['story','standard']);
  assert.deepEqual(a.events,b.events);
  assert.deepEqual(a.tuning,b.tuning);
  assert.deepEqual(a.events[0].args[0],[0,2,4,7,8]);
});
test('every lesson has a short clean route and fails on the first hit',()=>{
  const opening=[158,280,365],rings=[158,210,265,350,375];
  const routes=[opening,opening,[138,180,222],rings,rings,[192],[205],[180,296,414],[100]];
  assert.equal(routes.length,TutorialDuel.lessons.length);
  for(const [index,taps] of routes.entries()){
    const d=play(index,taps,index===1);
    assert.equal(d.outcome,'pass',d.lesson);
    assert.equal(d.stats.hits,0);
    const failure=play(index);
    assert.equal(failure.outcome,'hit',d.lesson);
    assert.equal(failure.stats.hits,1);
  }
  assert.deepEqual(new TutorialDuel(7).events.map(e=>e.args[0]),['vault','vault','redirect']);
});
test('walking to safety without a roll or evading the gold beam does not pass',()=>{
  for(const index of [5,8]){
    const d=new TutorialDuel(index);
    while(!d.outcome&&d.tick<500){
      const walk=index===5?d.t>1.45:d.t>.6&&d.t<1.38;
      d.step(RULES.step,walk?1:0);
    }
    assert.equal(d.outcome,'miss');
  }
});
test('Quick Parries accepts three even taps with a little timing variation',()=>{
  for(const a of [-10,0,10])for(const b of [-10,0,10])for(const c of [-10,0,10]){
    const d=play(2,[138+a,180+b,222+c]);
    assert.equal(d.outcome,'pass');
    assert.equal(d.stats.parries,3);
  }
  assert.equal(play(2,[138,180]).outcome,'hit');
});

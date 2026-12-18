'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,RULES,tuneValues}=require('../../engine/duel.js');
const {scoreRun}=require('../../engine/scores.js');

function practice(tuning,boss='oni'){
  const d=new Duel(undefined,{boss,practice:true,tuning});
  while(d.state==='intro')d.step(RULES.step);
  return d;
}
function advance(d,ticks){
  for(let i=0;i<ticks;i++)d.step(RULES.step);
}
function series(d){
  for(let i=0;i<100;i++)d.fire(640,240,0,180);
  return d.shots.map(a=>a.dodge);
}

test('hitbox radius controls edge contact immediately and only in practice',()=>{
  const ranked=new Duel(undefined,{tuning:{core:7}});
  assert.equal(ranked.p.core,18);
  assert.equal(tuneValues({core:-1}).core,3);
  assert.equal(tuneValues({core:100}).core,32);
  const d=practice({core:7});
  d.fire(d.p.x+29,d.p.y,0,0,8);
  advance(d,1);
  assert.equal(d.p.hp,3);
  d.tune({core:21});
  advance(d,1);
  assert.equal(d.p.hp,2);
  assert.equal(d.tuning.reach,42);
  d.tune({core:13});
  d.phaseStart(1);
  assert.equal(d.p.core,13);
});
test('the pilot circle must fit between lane and beam edges',()=>{
  for(const core of [7,21]){
    const hp=core===7?3:2;
    const d=practice({core});
    d.event({type:'lanes',args:[RULES.step]});
    d.p.x+=d.lanes.width/2+15;
    advance(d,1);
    assert.equal(d.p.hp,hp);
    const beam=practice({core});
    beam.special={kind:'redirect',angle:Math.PI/2,left:RULES.step};
    beam.p.x+=45;
    advance(beam,1);
    assert.equal(beam.p.hp,hp);
    const train=practice({core},'redline');
    train.p.y=540;
    assert.equal(train.stage.unsafe(train.p),core===21);
  }
});
test('the legacy 15% pattern repeats across retries and ignores practice settings',()=>{
  const ranked=new Duel(undefined,{tuning:{dodge:100,damage:300,miss:1000}});
  const pattern=series(ranked);
  assert.equal(pattern.filter(Boolean).length,15);
  assert.deepEqual(pattern,series(new Duel()));
  ranked.tune({dodge:0});
  assert.deepEqual(ranked.tuning,tuneValues());
  ranked.phaseStart(1);
  assert.deepEqual(series(ranked),pattern);
  assert.equal(ranked.cooldown.parry,RULES.cooldown.parry);
});
test('all four bosses accept independent practice shares from 0 to 100',()=>{
  for(const [id,dodge] of Object.entries({oni:0,vesper:37,redline:50,deadair:100})){
    const d=practice({dodge},id);
    assert.equal(series(d).filter(Boolean).length,dodge);
    d.phaseStart(1);
    assert.equal(series(d).filter(Boolean).length,dodge);
    d.state='won';
    assert.equal(scoreRun(d),null);
  }
});
test('a dodge-only orb passes through a parry and hurts, but a roll avoids it',()=>{
  for(const action of ['parry','roll']){
    const d=practice({dodge:100});
    d.fire(d.p.x,d.p.y,0,0);
    d.act(action);advance(d,1);
    assert.equal(d.p.hp,action==='roll'?3:2);
    assert.equal(d.returns.length,0);
    assert.equal(d.stats.parries,0);
    if(action==='parry')assert.equal(d.cause,'dodge');
  }
});
test('a closer red orb cannot steal a parry from a cyan orb',()=>{
  const d=practice({dodge:100});
  d.fire(d.p.x,d.p.y-32,0,0);
  d.tune({dodge:0});
  d.fire(d.p.x,d.p.y-35,0,0);
  d.act('parry');advance(d,1);
  assert.equal(d.stats.parries,1);
  assert.equal(d.shots.length,1);
  assert.equal(d.shots[0].dodge,true);
  assert.equal(d.p.cd.parry,0);
});
test('100% dodge-only affects all TV shots but preserves rhythm rings and scales',()=>{
  const d=practice({dodge:100,speed:175});
  const moth=practice({dodge:100,speed:175},'vesper');
  moth.event({type:'scales',args:[1,0]});
  assert.ok(moth.shots.length&&moth.shots.every(a=>a.scale&&!a.dodge&&Math.abs(Math.hypot(a.vx,a.vy)-285)<.01));
  d.event({type:'rhythm',args:[[0]]});
  while(d.rhythm.time<d.rhythm.beats[0]-.01)d.step(RULES.step);
  d.act('parry');advance(d,3);
  assert.equal(d.stats.perfect,1);
  const air=practice({dodge:100,speed:175},'deadair');
  advance(air,145);
  assert.ok(air.shots.length&&air.shots.every(a=>a.channel!==undefined&&a.dodge));
});
test('parry lockout and active window are separate, success still resets immediately',()=>{
  const d=practice({window:90,miss:800});
  d.act('parry');advance(d,12);
  assert.equal(d.p.action,null);
  assert.equal(d.act('parry'),false);
  advance(d,85);
  d.fire(d.p.x,d.p.y-30,0,0);
  assert.equal(d.act('parry'),true);
  advance(d,1);
  assert.equal(d.p.cd.parry,0);
  d.tune({miss:0,window:200});
  assert.equal(d.cooldown.parry,.2);
});
test('practice changes movement, roll recovery, projectile velocity, reach and damage',()=>{
  const d=practice({move:50,speed:150,roll:350,reach:68,damage:200,dodge:0});
  d.step(RULES.step,1,0);
  assert.ok(Math.abs(d.p.x-640-142*RULES.step)<1e-6);
  d.fire(d.p.x,d.p.y-72,0,180);
  assert.equal(d.shots[0].vx,270);
  d.act('parry');advance(d,1);
  assert.equal(d.returns[0].damage,14);
  while(d.freeze>0)d.step(RULES.step);
  d.act('roll');
  assert.equal(d.p.cd.roll,.35);
  assert.deepEqual(tuneValues({move:null,miss:Infinity,dodge:300,damage:-5}),{...tuneValues(),dodge:100,damage:25});
});
test('practice lives determine defeat and the phase refill without changing ranked health',()=>{
  assert.equal(tuneValues({lives:0}).lives,1);
  assert.equal(tuneValues({lives:200}).lives,9);
  assert.equal(tuneValues({lives:3.9}).lives,4);
  const ranked=new Duel(undefined,{tuning:{lives:7}});
  assert.equal(ranked.p.hp,3);
  ranked.phaseStart(1);
  assert.equal(ranked.p.hp,3);
  const single=practice({lives:1});
  single.hurt('shot');
  assert.equal(single.state,'lost');
  for(const boss of ['oni','vesper','redline','deadair']){
    const d=practice({lives:4},boss);
    d.hurt('shot');
    assert.equal(d.p.hp,3);
    d.tune({lives:6});
    assert.equal(d.p.hp,5);
    d.setInfiniteHealth(true);
    d.p.guard=0;d.hurt('shot');
    assert.equal(d.p.hp,5);
    d.setInfiniteHealth(false);
    d.phaseStart(1,null,true);
    assert.deepEqual([d.p.hp,d.stats.hits],[6,2]);
    for(let i=0;i<5;i++){d.p.guard=0;d.hurt('shot')}
    d.tune({lives:1});
    assert.deepEqual([d.p.hp,d.state],[1,'fight']);
    d.p.guard=0;d.hurt('shot');
    assert.equal(d.state,'lost');
    d.tune({lives:9});
    assert.equal(d.p.hp,0);
  }
});

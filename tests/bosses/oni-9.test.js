'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,tick,advance}=require('../helpers.js');
const {play}=require('../pilot.js');
const Timeline=require('../../engine/timeline.js');

test('Oni-9 phase two accepts L, L, K on successive flashes before the next lane dodge',()=>{
  const impacts=[];
  const d=new Duel((event,s)=>{
    if(event==='impact'&&(s.kind==='vault'||impacts.length)){
      assert.ok(s.success);
      impacts.push({kind:s.kind,time:d.t});
    }
  },{phase:1,invulnerable:true});
  for(let i=0;i<20/tick;i++){
    d.step(tick);
    if(impacts.length&&d.lanes)break;
    if(d.special?.cued&&!d.p.action)assert.ok(d.act(d.special.kind));
  }
  assert.ok(d.lanes);
  assert.deepEqual(impacts.map(s=>s.kind),['vault','vault','redirect']);
  for(let i=1;i<impacts.length;i++){
    const gap=impacts[i].time-impacts[i-1].time;
    assert.ok(Math.abs(gap-2*60/132)<tick);
  }
});
test('Oni-9 cues the nameplate once during the extended entrance and retries start on the same fan',()=>{
  const events=[];
  const first=new Duel(name=>events.push(name));
  const retry=new Duel(name=>events.push(name),{retry:true});
  assert.equal(retry.state,'fight');
  assert.equal(new Duel(undefined,{phase:1,retry:true}).state,'fight');
  assert.equal(first.act('parry'),false);
  advance(first,4);
  assert.equal(first.state,'intro');
  assert.equal(first.elapsed,0);
  assert.deepEqual(events,['intro','oniEyes','oniArm','oniArm','oniSlam']);
  advance(first,2.6);
  assert.equal(first.state,'fight');
  advance(retry,first.elapsed);
  advance(first,.5);
  advance(retry,.5);
  assert.ok(first.shots.length);
  assert.deepEqual(first.shots,retry.shots);
  assert.equal(first.elapsed,retry.elapsed);
});
test('the winning hit clears the field before the first short circuit',()=>{
  const d=new Duel(undefined,{phase:1,retry:true});
  d.fire(200,100,0,20);
  d.event({type:'lanes',args:[.4]});
  d.event({type:'special',args:['vault',.6]});
  d.returns.push({x:d.b.x,y:d.b.y,damage:d.b.hp},{x:640,y:530,damage:20});
  d.step(tick);
  assert.equal(d.state,'dying');
  assert.equal(d.shots.length+d.returns.length,0);
  assert.equal(d.lanes,null);
  assert.equal(d.special,null);
  advance(d,3);
  assert.equal(d.state,'won');
  assert.equal(d.stats.hits,0);
  assert.equal(d.elapsed,tick);
});
test('attack scores loop with bounded live shot counts',()=>{
  for(const phase of [0,1]){
    const d=new Duel();
    d.phaseStart(phase);
    d.p.guard=90;
    const length=d.events.at(-1).time;
    advance(d,d.intro+length*2+10);
    assert.equal(d.state,'fight');
    assert.ok(Math.abs(d.t-10)<.05);
    assert.ok(d.shots.length<500);
  }
});
test('even perfect stationary parries fail against lanes',()=>{
  const log=new Timeline({inspect:true});
  const d=play(false,25,'oni',log);
  assert.equal(d.state,'lost');
  assert.deepEqual(log.hits.map(hit=>hit[1]),['shot','lanes','shot']);
});
test('a moving pilot can clear both phases with perfect or ordinary parries',()=>{
  for(const timing of [34,55]){
    const d=play(true,timing);
    assert.equal(d.phase,1);
    assert.equal(d.state,'won');
    assert.ok(d.stats.counters>=4&&d.stats.rolls>=3&&d.stats.parries>10);
    if(timing===55)assert.ok(d.stats.perfect<d.stats.parries/2);
  }
});

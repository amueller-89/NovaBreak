'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,tick,advance}=require('../helpers.js');
const {play}=require('../pilot.js');
const Timeline=require('../../engine/timeline.js');
const Patterns=require('../../engine/patterns.js');
const PatternDuel=require('../../engine/pattern-duel.js');
const {publicProfile}=Patterns.adapters.oni;

test('Oni-9 Story preserves Original and Standard variations stay local to their Slots',()=>{
  const original=Patterns.original('oni');
  const story=publicProfile('story'),standard=publicProfile('standard');
  assert.deepEqual(story,original);
  for(const p of [story,standard])Patterns.validate('oni',0,'profile',p);
  assert.deepEqual(standard.phases[0].slots.slice(0,3),original.phases[0].slots.slice(0,3));
  assert.deepEqual(standard.phases[1].slots[3],original.phases[1].slots[3]);
  for(const [n,phase] of standard.phases.entries()){
    for(const [i,s] of phase.slots.entries()){
      assert.deepEqual(s.phrase,original.phases[n].slots[i].phrase);
      assert.equal(Patterns.warning(phase,i),Patterns.warning(original.phases[n],i));
      if(!s.type)continue;
      assert.notDeepEqual(s.pool[0].moves,s.pool[1].moves);
      for(const p of s.pool)assert.equal(p.duration,s.phrase.duration);
    }
  }
  standard.phases[0].slots[3].pool[0].moves.length=0;
  assert.deepEqual(publicProfile('story'),original);
  assert.ok(publicProfile('standard').phases[0].slots[3].pool[0].moves.length);
});

test('Oni-9 Standard repeats each seed and redraws through the normal Loop decisions',()=>{
  const pattern=PatternDuel.pack(publicProfile('standard'));
  for(const phase of [0,1]){
    function run(seed){
      const timeline=new Timeline();
      const d=new PatternDuel(undefined,{boss:'oni',pattern,phase,retry:true,seed,timeline,infiniteHealth:true});
      const first=d.events;
      d.p.guard=40;
      advance(d,first.at(-1).time+tick);
      assert.equal(d.loop,1);
      assert.deepEqual(timeline.decisions.map(([,id])=>id),[0,1].flatMap(loop=>
        d.arrangement.slots.flatMap((s,i)=>s.type?[phase+'/'+loop+'/'+i]:[])));
      return [first,d.events];
    }
    assert.deepEqual(run(42),run(42));
    assert.notDeepEqual(run(11)[0],run(29)[0]);
  }
});

test('Oni-9 public Loops leave both count-ins, every Ring and every counter playable',()=>{
  // Seeds 11 and 29 draw opposite candidates in every Slot on the first Loop.
  for(const [mode,seed] of [['story',0],['standard',11],['standard',29],['standard',42]]){
    const pattern=PatternDuel.pack(publicProfile(mode));
    for(const phase of [0,1]){
      const rhythms=[],impacts=[];
      const d=new PatternDuel((type,e)=>{
        if(type==='rhythm')rhythms.push(e);
        if(type==='impact')impacts.push(e.success);
      },{boss:'oni',pattern,phase,retry:true,seed,infiniteHealth:true});
      for(let i=0;i<36/tick&&!d.loop;i++){
        const {special:s,rhythm:r,lanes:l}=d;
        if(s?.cued&&!d.p.action)d.act(s.kind);
        if(r&&r.beats[r.index]-r.time<=tick)d.act('parry');
        const dx=l&&l.left<.68&&l.left>.42?(l.origin>640?-1:1):0;
        if(dx&&l.left<.64&&!d.p.action&&Math.abs(d.p.x-l.origin)<60)d.act('roll');
        d.step(tick,dx,0);
        if(d.lanes?.left<=0){
          const gap=Math.abs(d.p.x-l.origin);
          const edge=l.width/2+d.p.core;
          assert.ok(gap>=edge&&gap<=l.spacing-edge);
        }
      }
      assert.equal(d.loop,1);
      assert.equal(d.stats.rolls,phase?3:2);
      assert.deepEqual(impacts,Array(phase?8:3).fill(true));
      assert.deepEqual(rhythms.map(r=>r.count),[2,2]);
      assert.deepEqual(rhythms.map(r=>r.results.length),phase?[6,7]:[5,5]);
      for(const r of rhythms)assert.ok(!r.results.includes('miss'));
    }
  }
});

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

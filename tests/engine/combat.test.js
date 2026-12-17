'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,scoreRun,tick,advance,start}=require('../helpers.js');

test('three hits kill, a burst cannot take multiple hearts at once',()=>{
  const d=start();
  const bullet=()=>d.fire(d.p.x,d.p.y,0,0);
  bullet();bullet();d.step(tick);
  assert.equal(d.p.hp,2);
  bullet();d.step(tick);
  assert.equal(d.state,'fight');
  advance(d,1.5);
  assert.deepEqual([d.p.hp,d.state],[1,'fight']);
  advance(d,1.5);
  bullet();d.step(tick);
  assert.deepEqual([d.p.hp,d.state,d.stats.hits],[0,'lost',3]);
});
test('successful deflections reset immediately and closer ones hit harder',()=>{
  for(const [range,expected] of [[48,7],[30,11]]){
    const d=start();
    d.fire(d.p.x,d.p.y-range,Math.PI/2,120);
    assert.ok(d.act('parry'));
    d.step(tick);
    assert.equal(d.p.cd.parry,0);
    assert.equal(d.stats.parries,1);
    assert.equal(d.shots.length,0);
    advance(d,.4);
    assert.equal(d.b.max-d.b.hp,expected);
    assert.equal(d.p.hp,3);
  }
});
test('whiffing a parry commits the pilot to recovery',()=>{
  const d=start();
  d.act('parry');advance(d,.22);
  assert.equal(d.act('parry'),false);
  advance(d,.26);
  assert.ok(d.act('parry'));
});
test('one tap returns only the nearest bullet, and the next one can hit',()=>{
  const d=start(),{x,y}=d.p;
  d.fire(x,y-38,Math.PI/2,360);
  d.fire(x,y-22,Math.PI/2,360);
  const trailing=d.shots[0];
  d.act('parry');d.step(tick);
  assert.deepEqual(d.shots,[trailing]);
  assert.equal(d.returns.length,1);
  assert.equal(d.p.guard,0);
  advance(d,.16);
  assert.equal(d.p.hp,2);
  assert.equal(d.stats.parries,1);
});
test('a second tap can reflect the trailing shot immediately after hit stop',()=>{
  const d=start(),{x,y}=d.p;
  for(const distance of [30,39])d.fire(x,y-distance,Math.PI/2,180);
  d.act('parry');d.step(tick);
  while(d.freeze>0)d.step(tick);
  assert.ok(d.act('parry'));
  d.step(tick);
  assert.equal(d.stats.parries,2);
  assert.equal(d.shots.length,0);
  assert.equal(d.returns.length,2);
});
test('two simultaneous hits still need two defenses',()=>{
  const d=start();
  for(const dx of [-10,10])d.fire(d.p.x+dx,d.p.y,0,0);
  d.act('parry');d.step(tick);
  assert.equal(d.p.hp,2);
  assert.equal(d.stats.parries,1);
});
function rhythmTest(){
  const d=start();
  d.events=[{time:10,type:'loop',args:[]}];
  d.event({type:'rhythm',args:[[0,1,2,5]]});
  return d;
}
test('movement and a perfectly timed roll cannot evade a cyan ring',()=>{
  const d=rhythmTest();
  while(d.rhythm.time<d.rhythm.beats[0]-.1)d.step(tick,1,0);
  d.act('roll');
  advance(d,.2);
  assert.equal(d.p.hp,2);
  assert.equal(d.cause,'beat');
  assert.equal(d.p.action,'roll');
});
test('one press only catches the first beat and a miss never stops the clock',()=>{
  const d=rhythmTest();
  advance(d,.88);
  d.act('parry');
  advance(d,.36);
  assert.deepEqual(d.rhythm.results,['perfect','miss']);
  assert.ok(Math.abs(d.rhythm.time-1.24)<tick);
  assert.equal(d.p.hp,2);
});
test('early, on-beat and late taps all chain without drifting',()=>{
  const d=rhythmTest(),r=d.rhythm;
  for(const [i,offset] of [-.068,0,.056,-.02].entries()){
    while(r.time<r.beats[i]+offset)d.step(tick,-1,0);
    assert.ok(d.act('parry'));
  }
  advance(d,.1);
  assert.deepEqual(r.results,['parry','perfect','parry','perfect']);
  assert.equal(d.p.hp,3);
  assert.equal(d.stats.parries,4);
});
test('roll avoids damage but cannot reflect, and respects movement bounds',()=>{
  const d=start();
  d.step(tick,-1,0);
  d.fire(d.p.x,d.p.y,0,0);
  d.act('roll');advance(d,.25);
  assert.equal(d.p.hp,3);
  assert.equal(d.returns.length,0);
  assert.ok(d.p.x<480);
  assert.equal(d.act('roll'),false);
  for(let i=0;i<300;i++)d.step(tick,-1,1);
  assert.equal(d.p.x,38);
  assert.equal(d.p.y,618);
});
for(const kind of ['redirect','vault']){
  test(kind+' only counters the matching attack at impact',()=>{
    for(const [action,early] of [[kind,false],[kind,true],['parry',false],[kind==='vault'?'redirect':'vault',false],['roll',false]]){
      const d=start();
      d.event({type:'special',args:[kind,.4]});
      if(!early)advance(d,.26);
      d.act(action);advance(d,.85);
      const success=action===kind&&!early;
      assert.equal(d.stats.counters,Number(success));
      assert.equal(d.p.hp,success||action==='roll'?3:2);
      assert.equal(d.b.max-d.b.hp,success?20:0);
    }
  });
}
for(const [boss,land] of [['oni',2.1],['vesper',2.1],['redline',2.15],['deadair',2.55]]){
  test(boss+' holds the nameplate and a press releases only the opening pose',()=>{
    const watch=skipAt=>{
      const cues=[];
      const d=new Duel((name,e)=>cues.push(e?.cue||name),{boss});
      advance(d,land-tick);
      assert.equal(d.releaseNameplate(),false);
      advance(d,tick);
      assert.ok(Math.abs(d.entryTime-land)<1e-8);
      if(skipAt){
        advance(d,skipAt-land);
        assert.equal(d.releaseNameplate(),true);
        assert.equal(d.releaseNameplate(),false);
        assert.ok(d.intro>0&&d.intro<1.5);
      }else{
        advance(d,3.7-land);
        const pose=d.entryTime;
        advance(d,1.3);
        assert.ok(Math.abs(d.entryTime-pose)<1e-8);
        assert.ok(Math.abs(d.intro-1.5)<.03);
      }
      while(d.state==='intro')d.step(tick);
      assert.equal(d.elapsed,0);
      assert.equal(d.releaseNameplate(),false);
      return cues;
    };
    const full=watch();
    assert.deepEqual(watch(land),full);
    assert.deepEqual(watch(4.5),full);
    const jump=new Duel(undefined,{boss,phase:1});
    assert.equal(jump.releaseNameplate(),false);
    assert.equal(jump.intro,2);
  });
}
test('all four endings show the defeated boss before results',()=>{
  for(const boss of ['oni','vesper','redline','deadair']){
    const d=new Duel(undefined,{boss,retry:true});
    assert.equal(d.defeatLabel,'');
    d.phaseStart(1,null,true);
    d.returns.push({x:d.b.x,y:d.b.y,damage:d.b.hp});
    d.step(tick);
    assert.equal(d.state,'dying');
    assert.equal(d.defeatLabel,'');
    advance(d,3.5);
    assert.equal(d.state,'won');
    assert.equal(d.defeatLabel,d.definition.defeated);
    d.state='lost';
    assert.equal(d.defeatLabel,'');
  }
});
for(const boss of ['oni','vesper','redline','deadair']){
  test(boss+' breaks phase in place, regroups safely and finishes on victory',()=>{
    const events=[];
    const d=new Duel(name=>events.push(name),{boss});
    while(d.state==='intro')d.step(tick);
    d.p.x=240;
    d.hurt('shot');
    d.fire(200,200,0,30);
    if(boss==='oni')d.event({type:'lanes',args:[1]});
    d.event({type:'special',args:['redirect',1]});
    assert.ok(d.special);
    const finish=()=>d.returns.push({x:d.b.x,y:d.b.y,damage:d.b.hp});
    finish();
    while(d.freeze>0)d.step(tick);
    d.step(tick);
    assert.equal(d.state,'transition');
    assert.equal(d.p.x,240);
    assert.equal(d.b.hp,0);
    assert.equal(d.shots.length+d.returns.length,0);
    if(boss==='oni')assert.equal(d.lanes,null);
    assert.equal(d.special,null);
    assert.equal(d.rhythm,null);
    const elapsed=d.elapsed;
    advance(d,.5);
    assert.ok(d.p.x>240&&d.p.x<640);
    assert.equal(d.p.hp,2);
    assert.equal(d.act('parry'),false);
    advance(d,.55);
    if(boss==='redline'){
      assert.equal(d.state,'transition');
      assert.equal(d.p.hp,2);
      advance(d,.9);
      assert.equal(events.filter(x=>x==='railLanding').length,1);
    }
    if(boss==='deadair'){
      assert.equal(d.state,'transition');
      assert.equal(d.p.hp,2);
      advance(d,.9);
    }
    if(boss==='oni'){
      assert.equal(d.state,'transition');
      assert.equal(d.p.hp,2);
      assert.equal(d.b.hp,0);
      assert.equal(events.filter(x=>x==='oniCharge').length,1);
      advance(d,.9);
    }else if(boss==='vesper'){
      assert.equal(d.state,'transition');
      assert.equal(d.p.hp,2);
      assert.equal(events.filter(x=>x==='vesperStroke').length,1);
      advance(d,.9);
      assert.equal(events.filter(x=>x==='vesperStroke').length,3);
      assert.ok(Math.abs(d.intro-1.45)<tick*1.1);
    }
    assert.equal(d.phase,1);
    assert.equal(d.state,'intro');
    assert.equal(d.p.x,640);
    assert.equal(d.p.hp,3);
    assert.equal(d.stats.hits,1);
    assert.equal(d.b.hp,d.b.max);
    assert.ok(d.change.time>1);
    while(d.state==='intro')d.step(tick);
    assert.equal(d.change,null);
    assert.equal(d.elapsed,elapsed);
    assert.equal(d.shots.length,0);
    assert.equal(events.includes('shatter'),false);
    finish();d.step(tick);
    if(boss==='redline'){
      assert.equal(d.state,'dying');
      advance(d,2.4);
    }
    if(boss==='deadair'){
      assert.equal(d.state,'dying');
      advance(d,2.95);
    }
    if(boss==='oni'){
      assert.equal(d.state,'dying');
      assert.equal(events.at(-1),'oniShort');
      const winningTime=d.elapsed;
      assert.equal(d.act('roll'),false);
      advance(d,2.4);
      assert.equal(events.filter(x=>x==='oniBlast').length,11);
      assert.equal(events.includes('shatter'),false);
      advance(d,.16);
      assert.equal(d.elapsed,winningTime);
    }else if(boss==='vesper'){
      assert.equal(d.state,'dying');
      advance(d,2.4);
    }
    assert.equal(d.state,'won');
    assert.equal(events.filter(x=>x==='phaseBreak').length,1);
    assert.equal(events.filter(x=>x==='shatter').length,boss==='vesper'||boss==='deadair'?0:1);
  });
}
test('infinite health records each hit through a full practice loop without losing hearts',()=>{
  let feedback=0;
  const d=new Duel(name=>{if(name==='hurt')feedback++},{phase:1,infiniteHealth:true});
  assert.equal(d.phase,1);
  advance(d,36);
  assert.equal(d.state,'fight');
  assert.equal(d.p.hp,3);
  assert.ok(d.stats.hits>2);
  assert.equal(feedback,d.stats.hits);
  d.state='won';assert.equal(scoreRun(d),null);
  const practice=new Duel(undefined,{practice:true});
  practice.hurt('shot');
  assert.equal(practice.p.hp,2);
  practice.state='won';assert.equal(scoreRun(practice),null);
});
test('infinite health keeps hit recovery and preserves the last heart when toggled',()=>{
  const d=new Duel(undefined,{practice:true});
  while(d.state==='intro')d.step(tick);
  d.events=[];
  d.hurt('shot');
  advance(d,1.5);
  d.hurt('shot');
  assert.equal(d.p.hp,1);
  d.infiniteHealth=true;
  advance(d,1.5);
  d.fire(d.p.x,d.p.y,0,0);
  d.step(tick);
  assert.equal(d.stats.hits,3);
  assert.equal(d.shots.length,0);
  assert.ok(d.freeze>0&&d.p.guard>0);
  assert.equal(d.p.hp,1);
  assert.equal(d.state,'fight');
  d.infiniteHealth=false;
  d.hurt('shot');
  assert.equal(d.stats.hits,3);
  advance(d,1.5);
  d.hurt('shot');
  assert.equal(d.state,'lost');
});
test('infinite health keeps roll protection and missed Ring feedback across phases',()=>{
  const events=[];
  const d=new Duel(name=>events.push(name),{boss:'redline',infiniteHealth:true});
  while(d.state==='intro')d.step(tick);
  d.stage.combo=4;
  assert.ok(d.act('roll'));
  d.hurt('shot');
  assert.equal(d.stats.hits,0);
  d.hurt('spark');
  assert.equal(d.stage.combo,0);
  assert.equal(d.freeze,0);
  assert.ok(d.p.guard>0);
  assert.equal(d.stats.hits,1);
  assert.equal(events.filter(name=>name==='hurt').length,1);
  d.phaseStart(1);
  assert.equal(d.infiniteHealth,true);
  assert.equal(d.stats.hits,1);
  assert.equal(d.p.hp,3);
});

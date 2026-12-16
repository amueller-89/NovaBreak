'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,RULES}=require('../combat.js');
const {sidestep,defend}=require('./pilot.js');
const tick=RULES.step;
function advance(d,seconds){
  for(let i=0;i<Math.round(seconds/tick);i++) d.step(tick);
}
function start(){
  const d=new Duel();
  while(d.state==='intro')d.step(tick);
  return d;
}

test('two hits kill, a burst cannot take both hearts at once',()=>{
  const d=start();
  const bullet=()=>d.fire(d.p.x,d.p.y,0,0);
  bullet();bullet();d.step(tick);
  assert.equal(d.p.hp,1);
  bullet();d.step(tick);
  assert.equal(d.state,'fight');
  advance(d,1.5);
  assert.equal(d.state,'lost');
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
    assert.equal(d.p.hp,2);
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
  assert.equal(d.p.hp,1);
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
  assert.equal(d.p.hp,1);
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
  assert.equal(d.p.hp,1);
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
  assert.equal(d.p.hp,1);
});
test('early, on-beat and late taps all chain without drifting',()=>{
  const d=rhythmTest(),r=d.rhythm;
  for(const [i,offset] of [-.068,0,.056,-.02].entries()){
    while(r.time<r.beats[i]+offset)d.step(tick,-1,0);
    assert.ok(d.act('parry'));
  }
  advance(d,.1);
  assert.deepEqual(r.results,['parry','perfect','parry','perfect']);
  assert.equal(d.p.hp,2);
  assert.equal(d.stats.parries,4);
});
test('roll avoids damage but cannot reflect, and respects movement bounds',()=>{
  const d=start();
  d.step(tick,-1,0);
  d.fire(d.p.x,d.p.y,0,0);
  d.act('roll');advance(d,.25);
  assert.equal(d.p.hp,2);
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
      assert.equal(d.p.hp,success||action==='roll'?2:1);
      assert.equal(d.b.max-d.b.hp,success?20:0);
    }
  });
}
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
test('all four endings show the defeated boss before results',()=>{
  for(const [boss,label] of [['oni','Oni-9 defeated'],['vesper','Vesper defeated'],['redline','Redline defeated'],['deadair','Dead Air defeated']]){
    const d=new Duel(undefined,{boss,retry:true});
    assert.equal(d.defeatLabel,'');
    d.phaseStart(1,null,true);
    d.returns.push({x:d.b.x,y:d.b.y,damage:d.b.hp});
    d.step(tick);
    assert.equal(d.state,'dying');
    assert.equal(d.defeatLabel,'');
    advance(d,3.5);
    assert.equal(d.state,'won');
    assert.equal(d.defeatLabel,label);
    d.state='lost';
    assert.equal(d.defeatLabel,'');
  }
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
test('Vesper opens on one bell, skips retries and keeps the first Call on time',()=>{
  const events=[];
  const d=new Duel(name=>events.push(name),{boss:'vesper'});
  const retry=new Duel(name=>events.push(name),{boss:'vesper',retry:true});
  assert.equal(retry.state,'fight');
  assert.equal(d.intro,6.5);
  advance(d,2.08);
  assert.deepEqual(events,['intro']);
  advance(d,.04);
  assert.deepEqual(events,['intro','vesperOpen']);
  assert.equal(d.act('parry'),false);
  while(d.state==='intro')d.step(tick);
  assert.equal(d.elapsed,0);
  advance(d,.63);
  advance(retry,.63);
  assert.deepEqual(d.rhythm,retry.rhythm);
  assert.deepEqual(events,['intro','vesperOpen','duet','chime','duet','chime']);
  const jump=new Duel(undefined,{boss:'vesper',phase:1});
  assert.equal(jump.intro,2);
  assert.ok(jump.practice);
  assert.equal(new Duel(undefined,{boss:'vesper',phase:1,retry:true}).state,'fight');
});
test('Vesper seals the cocoon after a last bell with combat and score time stopped',()=>{
  const events=[];
  const d=new Duel(name=>events.push(name),{boss:'vesper',phase:1,retry:true});
  advance(d,1);
  assert.ok(d.rhythm);
  d.fire(200,100,0,20);
  d.event({type:'special',args:['vault',.6]});
  d.returns.push({x:d.b.x,y:d.b.y,damage:d.b.hp},{x:640,y:530,damage:20});
  d.step(tick);
  const wonAt=d.elapsed;
  assert.equal(d.state,'dying');
  assert.equal(events.at(-1),'vesperFall');
  assert.equal(d.shots.length+d.returns.length,0);
  assert.equal(d.special,null);
  assert.equal(d.rhythm,null);
  advance(d,.9);
  assert.equal(d.act('roll'),false);
  assert.equal(events.includes('vesperBell'),false);
  advance(d,.1);
  assert.equal(events.at(-1),'vesperBell');
  advance(d,1.4-tick);
  assert.equal(d.state,'dying');
  d.step(tick);
  assert.equal(d.state,'won');
  assert.equal(d.elapsed,wonAt);
  assert.equal(events.filter(x=>x==='vesperBell').length,1);
  assert.equal(events.includes('shatter'),false);
  assert.equal(events.includes('oniBlast'),false);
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
    assert.equal(d.p.hp,1);
    assert.equal(d.act('parry'),false);
    advance(d,.55);
    if(boss==='redline'){
      assert.equal(d.state,'transition');
      assert.equal(d.p.hp,1);
      advance(d,.9);
      assert.equal(events.filter(x=>x==='railLanding').length,1);
    }
    if(boss==='deadair'){
      assert.equal(d.state,'transition');
      assert.equal(d.p.hp,1);
      advance(d,.9);
    }
    if(boss==='oni'){
      assert.equal(d.state,'transition');
      assert.equal(d.p.hp,1);
      assert.equal(d.b.hp,0);
      assert.equal(events.filter(x=>x==='oniCharge').length,1);
      advance(d,.9);
    }else if(boss==='vesper'){
      assert.equal(d.state,'transition');
      assert.equal(d.p.hp,1);
      assert.equal(events.filter(x=>x==='vesperStroke').length,1);
      advance(d,.9);
      assert.equal(events.filter(x=>x==='vesperStroke').length,3);
      assert.ok(Math.abs(d.intro-1.45)<tick*1.1);
    }
    assert.equal(d.phase,1);
    assert.equal(d.state,'intro');
    assert.equal(d.p.x,640);
    assert.equal(d.p.hp,2);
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
// Use only ordinary movement and action inputs, sampled at 30 Hz.
function play(roll,threshold,boss='oni'){
  const d=new Duel(undefined,{boss});
  for(let i=0;i<120*100;i++){
    const {p,special:s,lanes:l,rhythm:r}=d;
    if(i%4===0){
      const action=defend(d,threshold);
      if(roll&&l&&l.left<.65&&l.left>.25&&Math.abs(p.x-l.origin)<75)d.act('roll');
      else if(s&&s.left<.15)d.act(s.kind);
      else if(r&&r.beats[r.index]-r.time<=(threshold>50?.08:.03))
        d.act(r.slots?.[r.index].key==='K'?'redirect':'parry');
      else if(action&&(action!=='roll'||roll||boss==='vesper'))d.act(action);
    }
    const moving=roll&&l&&l.left<.7&&l.left>.5;
    // Use Vesper's call to recenter before the next fan.
    const center=r?.melody&&r.time<2&&Math.abs(p.x-640)>3;
    const dx=moving?(l.origin>640?-1:1):center?Math.sign(640-p.x):roll||boss==='vesper'?sidestep(d):0;
    d.step(tick,dx,0);
    if(['won','lost'].includes(d.state))break;
  }
  return d;
}
test('even perfect stationary parries fail against lanes',()=>{
  const d=play(false,25);
  assert.equal(d.state,'lost');
  assert.equal(d.cause,'lanes');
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
test('infinite health records each hit through a full practice loop without losing hearts',()=>{
  const {scoreRun}=require('../scores.js');
  let feedback=0;
  const d=new Duel(name=>{if(name==='hurt')feedback++},{phase:1,infiniteHealth:true});
  assert.equal(d.phase,1);
  advance(d,36);
  assert.equal(d.state,'fight');
  assert.equal(d.p.hp,2);
  assert.ok(d.stats.hits>2);
  assert.equal(feedback,d.stats.hits);
  d.state='won';assert.equal(scoreRun(d),null);
  const practice=new Duel(undefined,{practice:true});
  practice.hurt('shot');
  assert.equal(practice.p.hp,1);
  practice.state='won';assert.equal(scoreRun(practice),null);
});
test('infinite health keeps hit recovery and preserves the last heart when toggled',()=>{
  const d=new Duel(undefined,{practice:true});
  while(d.state==='intro')d.step(tick);
  d.events=[];
  d.hurt('shot');
  assert.equal(d.p.hp,1);
  d.infiniteHealth=true;
  advance(d,1.5);
  d.fire(d.p.x,d.p.y,0,0);
  d.step(tick);
  assert.equal(d.stats.hits,2);
  assert.equal(d.shots.length,0);
  assert.ok(d.freeze>0&&d.p.guard>0);
  assert.equal(d.p.hp,1);
  assert.equal(d.state,'fight');
  d.infiniteHealth=false;
  d.hurt('shot');
  assert.equal(d.stats.hits,2);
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
  assert.equal(d.p.hp,2);
});

for(const phase of [0,1]){
  test(`Vesper phase ${phase+1} rests for two counts before each Echo`,()=>{
    const calls=[],answers=[],warnings=[],cracks=[];
    const d=new Duel((event,data)=>{
      if(event==='chime')calls.push([data.key,d.elapsed]);
      if(event==='echo')answers.push([data.key,d.elapsed]);
      if(event==='crack')cracks.push(answers.length);
      if(event==='warn'||event==='scales')warnings.push(event);
    },{boss:'vesper',phase});
    const phrase=phase?'JJ-K--JJ':'J-J-K-J-';
    advance(d,d.intro+3);
    assert.equal(d.p.hp,2);
    assert.equal(d.shots.length,0);
    assert.deepEqual(calls.map(([key])=>key),[...phrase.replaceAll('-','')]);
    assert.deepEqual(answers,[]);
    const repeats=phase?2:1;
    const reply=phase?phrase+'--'+phrase:phrase;
    const r=d.rhythm;
    for(const [i,key] of [...reply].entries()){
      while(r.time<2.89+i*.25)d.step(tick);
      if(key!=='-')assert.ok(d.act(key==='J'?'parry':'redirect'));
    }
    advance(d,2.7);
    assert.equal(answers.length,calls.length*repeats);
    answers.forEach(([key,t],i)=>{
      const [called,at]=calls[i%calls.length];
      assert.equal(key,called);
      const delay=i<calls.length?2.5:5;
      assert.ok(Math.abs(t-at-delay)<tick*1.1);
    });
    if(phase)assert.ok(Math.abs(answers[5][1]-answers[4][1]-.75)<tick*1.1);
    assert.deepEqual(cracks,[answers.length]);
    assert.equal(d.stats.perfect,phase?8:3);
    assert.equal(d.stats.counters,repeats);
    assert.equal(d.lensBreak,1);
    assert.deepEqual(warnings,[]);
  });
  for(const miss of phase?[2,7]:[2]){
    test(`Vesper phase ${phase+1} punishes a miss on note ${miss+1} with three counterable beams after the duet`,()=>{
      const impacts=[];
      const extra=phase?2.5:0;
      const d=new Duel((event,data)=>{
        if(event==='scales'||event==='warn')assert.ok(d.t>=5.1+extra);
        if(event==='impact'){
          assert.equal(data.kind,'redirect');
          assert.ok(data.success);
          assert.ok(d.shots.some(s=>s.scale));
          impacts.push(d.t);
        }
      },{boss:'vesper',phase});
      advance(d,d.intro+3);
      const r=d.rhythm;
      const expected=phase?'JJKJJJJKJJ':'JJKJ';
      for(const [i,due] of r.beats.entries()){
        while(r.time<due-.01)d.step(tick);
        assert.ok(d.act(expected[i]==='K'&&i!==miss?'redirect':'parry'));
      }
      // Step into the gap, then tap once per white flash.
      for(let i=0;i<360&&d.t<7.5+extra;i++){
        if(d.special?.cued&&!d.p.action)assert.ok(d.act('redirect'));
        d.step(tick,d.t>=4.95+extra&&d.t<(phase?5:5.2)+extra?-1:0);
      }
      assert.deepEqual(r.results,[...expected].map((key,i)=>i===miss?'miss':key==='K'?'redirect':'perfect'));
      assert.equal(d.p.hp,1);
      assert.equal(d.lensBreak,0);
      assert.equal(impacts.length,3);
      for(let i=1;i<3;i++)assert.ok(Math.abs(impacts[i]-impacts[i-1]-.75)<tick*1.1);
    });
  }
  test(`Vesper phase ${phase+1} follows the vault with a live fan before the next call`,()=>{
    let impact,launch,parry,nextCall;
    const d=new Duel((event,data)=>{
      if(event==='impact'&&data.kind==='vault'){
        assert.ok(data.success);
        impact=d.elapsed;
      }
      if(impact&&event==='ring'&&!launch)launch=d.elapsed;
      if(launch&&event==='counter'&&data.kind==='perfect')parry=d.elapsed;
      if(launch&&event==='duet')nextCall=d.elapsed;
    },{boss:'vesper',phase,invulnerable:true});
    for(let i=0;i<120*32&&!nextCall;i++){
      if(d.special?.kind==='vault'&&d.special.cued&&!d.p.action)d.act('vault');
      if(launch&&!parry&&d.shots.some(s=>Math.hypot(s.x-d.p.x,s.y-d.p.y)-s.r<25)){
        assert.equal(d.p.guard,0);
        assert.ok(d.act('parry'));
      }
      const live=d.shots;
      d.step(tick);
      if(nextCall)assert.equal(live.length,0,'the next call must wait for the remaining shots');
    }
    assert.ok(launch>impact&&launch-impact<.06);
    assert.ok(parry-impact>.56&&parry-impact<.95);
    assert.ok(nextCall>parry);
  });
}
test('Vesper loops both scores, swaps the lead wing and keeps practice unranked',()=>{
  for(const phase of [0,1]){
    const calls=[];
    const d=new Duel((e,r)=>{
      if(e!=='duet')return;
      calls.push(r.side);
      assert.ok(r.melody.some(n=>n.key==='K'));
      assert.ok(r.melody.some(n=>n.key==='J'));
      assert.deepEqual(r.slots,phase?[...r.melody,...r.melody]:r.melody);
      if(phase)r.melody.forEach((_,i)=>assert.equal(r.beats[i+r.melody.length],r.beats[i]+2.5));
    },{boss:'vesper',phase,invulnerable:true});
    advance(d,d.intro+(phase?56:46));
    assert.deepEqual(calls,[1,1,1,-1,1]);
    assert.equal(d.p.hp,2);
    assert.ok(d.practice);
  }
});
test('both Vesper phases can be cleared with perfect or ordinary timing',()=>{
  for(const timing of [34,55]){
    const d=play(false,timing,'vesper');
    assert.equal(d.state,'won');
    assert.equal(d.phase,1);
    assert.ok(d.stats.counters>=6);
    if(timing===55)assert.ok(d.stats.perfect<d.stats.parries/2);
  }
});

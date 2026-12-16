'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,RULES}=require('../combat.js');
const {scoreRun}=require('../scores.js');
const {sidestep,defend}=require('./pilot.js');
const count=40; // 90 BPM eighth notes at 120 Hz
const opening=12*count;

function fight(boss,phase=0,emit){
  const d=new Duel(emit,{boss,phase});
  while(d.state==='intro')d.step(RULES.step);
  return d;
}
function step(d,n){
  for(let i=0;i<n;i++)d.step(RULES.step);
}
function steer(d){
  const s=d.stage;
  if(!s.crossing)return 0;
  const delta=330+s.safe*130-d.p.y;
  return Math.abs(delta)>3?Math.sign(delta):0;
}
function clearOpening(d){
  for(let i=0;i<opening;i++)d.step(RULES.step,0,steer(d));
  assert.equal(d.p.hp,2);
}
test('Redline retry skips the reveal and preserves both Crossings and the count-in',()=>{
  const events=[];
  const d=new Duel(name=>events.push(name),{boss:'redline'});
  const retry=new Duel(name=>events.push(name),{boss:'redline',retry:true});
  assert.equal(retry.state,'fight');
  step(d,2.15*120);
  assert.deepEqual(events,['intro','railBeacon','railRush','railBrake','railTitle']);
  step(d,4.35*120);
  assert.equal(d.state,'fight');
  assert.equal(d.elapsed,0);
  assert.equal(events.at(-1),'railPull');
  for(const duel of [d,retry]){
    clearOpening(duel);
    step(duel,3*count+1);
  }
  assert.deepEqual(retry.stage,d.stage);
  assert.deepEqual(retry.rhythm,d.rhythm);
  assert.equal(events.filter(name=>name==='spark').length,2);
});
test('Redline catches the skid once, then derails with combat and the clock stopped',()=>{
  const events=[];
  const d=new Duel(name=>events.push(name),{boss:'redline',retry:true});
  const finish=()=>{
    d.stage.dir=-1;
    d.returns.push({x:d.b.x,y:d.b.y,damage:d.b.hp});
    step(d,1);
    events.length=0;
  };
  clearOpening(d);
  finish();
  const time=d.elapsed;
  assert.equal(d.change.dir,-1);
  step(d,1.9*120);
  assert.equal(d.phase,1);
  assert.equal(d.stage.dir,-1);
  assert.deepEqual(events,['railGrind','railStrain','railLanding','intro']);
  step(d,1.5*120);
  if(d.state==='intro'&&d.intro<1e-8)step(d,1);
  assert.equal(events.at(-1),'railGrip');
  assert.equal(d.elapsed,time);
  assert.equal(d.state,'fight');
  step(d,2*count);
  d.act('roll');
  d.fire(200,150,0,200);
  finish();
  assert.equal(d.state,'dying');
  assert.equal(d.death.dir,-1);
  assert.equal(d.p.railRoll,null);
  assert.equal(d.rhythm,null);
  assert.equal(d.stage.crossing,false);
  assert.equal(d.stage.hot,false);
  assert.equal(d.shots.length+d.returns.length,0);
  const end=d.elapsed,tick=d.stage.tick;
  assert.equal(d.act('parry'),false);
  step(d,2.4*120-1);
  assert.deepEqual(events,['railGrind','railStrain','railSnap','railCrash','railRupture']);
  step(d,1);
  assert.equal(d.state,'won');
  assert.equal(events.at(-1),'shatter');
  assert.ok(Math.abs(d.death.time+d.death.resultsDelay-3.5)<RULES.step);
  assert.equal(d.stage.tick,tick);
  assert.equal(d.elapsed,end);
  assert.equal(scoreRun(d),null);
});
test('Redline enters safely, then teaches two Crossings before counting in',()=>{
  const events=[];
  const d=new Duel(name=>events.push(name),{boss:'redline'});
  while(d.state==='intro'){
    assert.equal(d.stage.tick,0);
    assert.equal(d.rhythm,null);
    d.step(RULES.step);
  }
  for(let i=0;i<opening;i++){
    d.step(RULES.step);
    const first=i<6*count;
    assert.equal(d.stage.safe,first?1:2);
    assert.equal(d.stage.hot,i>=(first?4:9.25)*count);
    assert.equal(d.stage.prompt(d),null);
    assert.equal(d.rhythm,null);
    assert.equal(d.special,null);
    assert.equal(d.shots.length,0);
    if(i%(6*count)===count){
      d.p.vy=first?-1:1;
      assert.ok(d.act('roll'));
    }
  }
  assert.deepEqual(events.filter(e=>['crossing','depart','pulse','spark'].includes(e)),
    ['crossing','depart','crossing','depart']);
  assert.equal(d.p.hp,2);
  assert.equal(d.p.y,590);
  step(d,1);
  assert.equal(d.stage.crossing,false);
  assert.equal(d.rhythm.time,0);
  assert.equal(d.rhythm.beats[0],1);
  assert.equal(d.stage.prompt(d),'parry');
});
test('the opening Crossings punish staying on the starting track',()=>{
  const d=fight('redline');
  step(d,4*count);
  assert.equal(d.p.hp,2);
  step(d,1);
  assert.equal(d.cause,'rail');
  assert.equal(d.p.hp,1);
  step(d,opening-4*count-1);
  assert.equal(d.p.hp,1);
});
for(const phase of [0,1]){
  test('Redline phase '+(phase+1)+' keeps six tap pairs running through lane changes',()=>{
    for(const offset of [-8,0,4]){
      const pulses=[];
      const d=fight('redline',phase,(event,e)=>{
        if(event==='pulse')pulses.push(e.key||'-');
      });
      const s=d.stage;
      if(!phase)clearOpening(d);
      let moves=0;
      for(let i=0;i<24*count;i++){
        const step=(i-offset)/count;
        if(Number.isInteger(step)&&step>=3&&step<=19&&step%3!==2){
          assert.ok(d.act('parry'));
        }
        // Change tracks with a roll during the parry sequence.
        if(s.crossing&&s.unsafe(d.p)&&!d.p.railRoll&&s.warning<.67){
          d.p.vy=steer(d);
          assert.ok(d.act('roll'));
          moves++;
        }
        d.step(RULES.step);
      }
      assert.equal(moves,phase?5:3);
      assert.equal(d.p.hp,2);
      assert.equal(d.stats.parries,12);
      if(!offset)assert.equal(d.stats.perfect,12);
      assert.equal(pulses.join(''),'---'+'JJ-'.repeat(6)+'---');
    }
  });
}
test('Redline rings land on the clacks through both runs and after the fan break',()=>{
  const clacks=[],rings=[];
  let tick=0;
  const d=new Duel((name,e)=>{
    if(name==='pulse'&&e.key==='J')clacks.push(tick);
    if(name==='spark')rings.push(tick);
  },{boss:'redline',invulnerable:true});
  while(d.state==='intro')d.step(RULES.step);
  for(;tick<opening+84*count;tick++)d.step(RULES.step);
  const expected=[];
  for(const start of [0,24,60]){
    for(let i=3;i<21;i+=3)expected.push(opening+(start+i)*count,opening+(start+i+1)*count);
  }
  assert.deepEqual(clacks,expected);
  assert.deepEqual(rings,clacks);
});
test('Redline can roll and parry on the same tick in either order',()=>{
  for(const order of [['roll','parry'],['parry','roll']]){
    const d=fight('redline');
    clearOpening(d);
    step(d,3*count);
    assert.equal(d.stage.safe,1);
    const y=d.p.y;
    d.p.vy=-1;
    for(const act of order)assert.ok(d.act(act));
    step(d,4);
    assert.equal(d.stats.perfect,1);
    assert.ok(d.p.railRoll);
    step(d,20);
    assert.equal(d.p.y,y-130);
    assert.equal(d.p.railRoll,null);
    assert.equal(d.p.cd.parry,0);
    step(d,count-24);
    assert.ok(d.act('parry'));
    step(d,18);
    assert.equal(d.stats.parries,2);
  }
});
test('a roll from between lane centers travels exactly 130 units in either direction',()=>{
  for(const dy of [-1,1]){
    const d=fight('redline');
    d.p.y=450;
    d.p.vy=dy;
    d.act('roll');
    step(d,24);
    assert.equal(d.p.y,450+130*dy);
  }
});
test('correct parries cannot save a stationary pilot on Redline',()=>{
  const d=fight('redline');
  clearOpening(d);
  for(let i=0;i<24*count&&d.state==='fight';i++){
    if(i%count===0&&i>=3*count&&i/count%3<2)d.act('parry');
    d.step(RULES.step);
  }
  assert.equal(d.cause,'rail');
  assert.equal(d.state,'lost');
  assert.ok(d.stats.perfect>=5);
});
test('rolling through a ring without a tap still misses',()=>{
  const d=fight('redline');
  clearOpening(d);
  step(d,3*count-4);
  d.p.vy=-1;
  d.act('roll');
  step(d,17);
  assert.equal(d.cause,'spark');
});
test('Dead Air opens on Neon, with the same first Fans on retry or phase jump',()=>{
  for(const phase of [0,1]){
    const events=[];
    const options={boss:'deadair',phase};
    const d=new Duel((name,e)=>events.push(e.cue??name),options);
    const retry=new Duel(undefined,{...options,retry:true});
    assert.equal(retry.state,'fight');
    assert.equal(d.intro,phase?2:6.5);
    while(d.state==='intro')d.step(RULES.step);
    assert.deepEqual(events,phase?['intro']:['intro','tube','tube','tube','lights','mic','lock']);
    assert.equal(d.stage.tick,0);
    assert.equal(d.elapsed,0);
    assert.equal(d.stage.channel,1);
    step(d,120);step(retry,120);
    assert.deepEqual(d.shots,retry.shots);
    assert.deepEqual(d.stage,retry.stage);
  }
});
test('Dead Air recovers on Neon and signs off without another Snap, shatter or score time',()=>{
  const events=[];
  const d=fight('deadair',0,(name,e)=>events.push([e.cue??name,e.channel]));
  d.infiniteHealth=true;
  step(d,796);
  assert.equal(d.stage.channel,2);
  const finish=()=>{
    events.length=0;
    d.returns.push({x:d.b.x,y:d.b.y,damage:d.b.hp});
    step(d,1);
    assert.equal(d.shots.length+d.returns.length,0);
    return d.elapsed;
  };
  const phaseTime=finish();
  step(d,227);
  assert.equal(d.phase,0);
  step(d,1);
  assert.equal(d.phase,1);
  assert.equal(d.stage.channel,1);
  assert.deepEqual(events.map(e=>e[0]),['hit','phaseBreak','roll','roll','wind','lock','intro']);
  while(d.state==='intro')step(d,1);
  assert.equal(d.elapsed,phaseTime);
  assert.equal(d.stage.tick,0);
  step(d,120);
  const end=finish(),tick=d.stage.tick;
  assert.equal(d.act('parry'),false);
  step(d,353);
  assert.equal(d.state,'dying');
  step(d,1);
  assert.equal(d.state,'won');
  assert.equal(d.death.resultsDelay,.55);
  assert.equal(d.stage.tick,tick);
  assert.equal(d.elapsed,end);
  assert.equal(scoreRun(d),null);
  assert.deepEqual(events.map(e=>e[0]),['stationBeat','hit','cut','wind','miss','off','off','drop','off','line','dot']);
  assert.deepEqual(events.filter(e=>e[0]==='off').map(e=>e[1]),[0,2,1]);
});
test('all three TVs fire concurrently with a single live channel',()=>{
  const d=fight('deadair');
  step(d,99);
  assert.equal(d.rhythm,null);
  assert.deepEqual(new Set(d.shots.map(a=>a.channel)),new Set([0,1,2]));
  assert.equal(new Set(d.shots.filter(a=>d.liveShot(a)).map(a=>a.channel)).size,1);
});
test('ghost shots pass through the pilot, never stealing a parry',()=>{
  const d=fight('deadair');
  step(d,1);
  const a={x:d.p.x,y:d.p.y,vx:0,vy:0,r:8,age:0,channel:0};
  d.shots=[a];
  step(d,1);
  assert.equal(d.p.hp,2);
  d.shots.push({...a,y:a.y-30,channel:1});
  d.act('parry');
  step(d,1);
  assert.deepEqual(d.shots,[a]);
  assert.equal(d.stats.parries,1);
  assert.equal(d.p.hp,2);
});
test('snap holds the entire simulation for one second, then promotes existing orbs',()=>{
  const events=[];
  const d=new Duel((name,e)=>{
    if(['station','snap'].includes(name))events.push([name,e.channel]);
  },{boss:'deadair',invulnerable:true});
  while(d.state==='intro')d.step(RULES.step);
  step(d,640);
  const s=d.stage;
  assert.equal(s.channel,1);
  const a=d.shots.find(a=>a.channel===2&&a.y<500&&a.x>200&&a.x<1080);
  assert.ok(a&&!d.liveShot(a));
  const snapshot=()=>JSON.stringify([d.elapsed,d.t,d.p,d.b,d.shots,d.returns,s.tick]);
  const before=snapshot();
  for(let i=0;i<120;i++)d.step(RULES.step,1,1);
  assert.equal(snapshot(),before);
  assert.equal(s.snapTicks,120);
  assert.equal(s.channel,1);
  assert.equal(d.act('parry'),false);
  step(d,1);
  assert.deepEqual(events,[['station',1],['snap',undefined],['station',2]]);
  assert.ok(d.shots.includes(a)&&d.liveShot(a));
  assert.ok(d.p.guard>.25);
  assert.equal(s.snapTicks,0);
});
test('Dead Air resumes gameplay and music together one second after every Snap',()=>{
  let tick=0;
  const events=[];
  const d=new Duel((name,e)=>{
    if(['snap','station','tuneIn'].includes(name)||name==='stationBeat'&&e.step===0){
      events.push([tick,name,e.channel]);
    }
  },{boss:'deadair',retry:true,infiniteHealth:true});
  for(;tick<120*19;tick++)d.step(RULES.step);
  const expected=[[0,'station',1],[0,'stationBeat',1]];
  let snap=640;
  for(const [ch,length] of [[2,480],[0,648],[2,480]]){
    expected.push([snap,'snap',undefined],[snap+96,'tuneIn',undefined],
      [snap+120,'station',ch],[snap+120,'stationBeat',ch]);
    snap+=120+length;
  }
  assert.deepEqual(events,expected);
});
test('a switch gives a short grace period, then only the new TV can hurt',()=>{
  const d=fight('deadair');
  d.stage.age=640;
  d.stage.tick=640;
  const a={x:d.p.x,y:d.p.y,vx:0,vy:0,r:8,age:0,channel:1};
  d.shots=[a,{...a,channel:2}];
  step(d,120+30);
  assert.equal(d.p.hp,2);
  step(d,9);
  assert.equal(d.p.hp,1);
  assert.ok(d.shots.includes(a));
});
for(const boss of ['redline','deadair']){
  test(boss+' can be cleared through both phases with regular and precise timing',()=>{
    for(const threshold of [34,42]){
      const d=new Duel(undefined,{boss});
      for(let i=0;i<120*140&&d.state!=='won'&&d.state!=='lost';i++){
        const {p,special:s,rhythm:r}=d;
        const live={p,shots:d.shots.filter(a=>d.liveShot(a))};
        if(!p.action&&i%4===0){
          if(s&&s.left<.15)d.act(s.kind);
          else if(r&&r.beats[r.index]-r.time<.024)d.act('parry');
          else{
            const action=defend(live,threshold);
            if(action)d.act(action);
          }
        }
        d.step(RULES.step,sidestep(live),steer(d));
      }
      assert.equal(d.state,'won');
      assert.equal(d.phase,1);
      assert.equal(scoreRun(d),null);
      assert.ok(d.stats.parries>20);
      if(threshold===42)assert.ok(d.stats.perfect<d.stats.parries);
    }
  });
  test(boss+' practice loops without accumulating shots or stalling',()=>{
    const stations=[];
    const d=new Duel((name,e)=>{if(name==='station')stations.push(e.channel)},{boss,phase:1,invulnerable:true});
    step(d,120*(boss==='deadair'?130:110));
    assert.ok(d.stage.tick>12000);
    assert.ok(d.shots.length<300);
    assert.equal(d.p.hp,2);
    if(boss==='deadair'){
      assert.equal(new Set(stations).size,3);
      assert.ok(stations.every((ch,i)=>ch!==stations[i-1]));
    }
  });
}

'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,RULES,scoreRun,fight,step}=require('../helpers.js');
const {steer,defend}=require('../pilot.js');
const Patterns=require('../../engine/patterns.js');
const PatternDuel=require('../../engine/pattern-duel.js');

const count=40; // 90 BPM eighth notes at 120 Hz
const opening=12*count;

test('Redline Story keeps the fixed opening and both modes leave Original intact',()=>{
  const {publicProfile}=Patterns.adapters.redline;
  const original=Patterns.original('redline');
  for(const mode of ['story','standard']){
    const profile=publicProfile(mode);
    Patterns.validate('redline',0,'profile',profile);
    if(mode==='story')assert.deepEqual(profile.phases[0].slots.slice(0,3),original.phases[0].slots.slice(0,3));
    profile.phases.forEach(({slots,opening,hp},n)=>{
      const base=original.phases[n];
      assert.equal(hp,base.hp);
      assert.equal(opening,base.opening);
      assert.deepEqual(slots.slice(0,opening),base.slots.slice(0,opening));
    });
    const copy=publicProfile(mode);
    assert.deepEqual(profile,copy);
    Patterns.candidates(profile.phases[1].slots[0])[0].moves.length=0;
    assert.deepEqual(publicProfile(mode),copy);
  }
  assert.deepEqual(Patterns.original('redline'),original);
});

test('recorded Redline profiles keep the old phase two notes and Crossings',()=>{
  for(const [mode,version] of [['story',2037490301],['standard',1789018754]]){
    assert.equal(PatternDuel.builtIn('redline',mode,version).hash,version);
  }
  for(const [mode,version] of [['story',58516779],['standard',1914890854]]){
    const profile=PatternDuel.builtIn('redline',mode,version);
    assert.equal(profile.hash,version);
    const [taps,cross]=Patterns.candidates(profile.profile.phases[1].slots[0])[0].moves;
    assert.equal(taps.notes,'JJ-'.repeat(6));
    assert.equal(cross.repeat,5);
  }
});

test('Switchback marks the final track a second before each fakeout passes',()=>{
  const changes=[],passes=[];
  const d=new PatternDuel(name=>{
    if(name==='railSwitch')changes.push([d.stage.tick,d.stage.safe]);
    if(name==='depart')passes.push([d.stage.tick,d.stage.safe]);
  },{boss:'redline',phase:1,mode:'story',retry:true});
  const s=d.stage;
  for(let i=0;i<48*count;i++){
    if(i%count===0){
      const pos=i/count%24;
      if(pos>=3&&pos<=19&&pos%3<2){
        const action=pos%3?'redirect':'parry';
        assert.equal(s.prompt(d),action);
        assert.ok(d.act(action));
      }
    }
    d.step(RULES.step,0,steer(d));
  }
  assert.deepEqual(passes.map(([,lane])=>lane),[1,0,2,0,1,0,1,2,1,0]);
  assert.deepEqual(changes,[passes[3],passes[4]].map(([t,lane])=>[t-120,lane]));
  assert.equal(d.stats.hits,0);
  assert.equal(d.stats.parries,12);
  assert.equal(d.stats.counters,12);
});

test('K works mid-roll and on the same tick in either order. J cannot answer it',()=>{
  for(const order of [['roll','redirect'],['redirect','roll'],['roll','parry']]){
    const d=new PatternDuel(undefined,{boss:'redline',phase:1,mode:'story',retry:true});
    for(let i=0;i<3*count;i++)d.step(RULES.step,0,steer(d));
    assert.ok(d.act('parry'));
    step(d,count);
    for(const action of order)assert.ok(d.press(action,0,-1));
    step(d,16);
    assert.ok(d.p.railRoll);
    const success=order.includes('redirect');
    assert.equal(d.stats.counters,success?1:0);
    assert.equal(d.stats.hits,success?0:1);
  }
});

for(const phase of [0,1]){
  test('phase '+(phase+1)+' cues a five-track sweep once and allows walking every change',()=>{
    for(const mode of ['story','standard']){
      const cues=[],tells=[];
      const d=new PatternDuel(name=>{
        const s=d.stage;
        if(name==='railSweep')cues.push(s.tick);
        if(name==='crossing'&&s.sweep!==undefined)tells.push([s.tick,s.safe]);
      },{boss:'redline',phase,mode,retry:true,seed:4});
      const start=phase?0:opening;
      for(let i=0;i<start+48*count;i++){
        const r=d.rhythm;
        if(r&&r.beats[r.index]-r.time<=RULES.step+1e-8)d.act(d.stage.prompt(d));
        d.step(RULES.step,0,steer(d));
      }
      assert.equal(d.stats.hits,0);
      assert.equal(cues.length,1);
      assert.deepEqual(tells,[0,1,2,1,0].map((lane,i)=>[cues[0]+3*count*i,lane]));
    }
  });
  test('Redline Standard phase '+(phase+1)+' draws repeatable, playable joins on the clack grid',()=>{
    const pattern=PatternDuel.pack(Patterns.adapters.redline.publicProfile('standard'));
    const joins=new Set(),start=phase?0:opening;
    const taps=[3,4,6,7,9,10,12,13,15,16,18,19];
    const expected=[...taps,...taps.map(t=>t+24),63,64,66].map(t=>start+t*count);
    for(let seed=0;seed<32;seed++){
      const clacks=[],rings=[],opts={boss:'redline',pattern,phase,seed,retry:true};
      const d=new PatternDuel((name,e)=>{
        if(name==='pulse'&&['J','K'].includes(e.key))clacks.push(d.tick-1);
        if(name==='spark')rings.push(d.tick-1);
      },opts);
      assert.deepEqual(d.sequence,new PatternDuel(undefined,opts).sequence);
      const loop=d.sequence.slice(-3);
      // Tap seven ticks early for regular returns so phase one lasts past the break.
      for(let i=0;i<start+67*count;i++){
        const s=d.stage,beat=(i-start)/count;
        if(s.crossing&&s.unsafe(d.p)&&!d.p.cd.roll&&s.warning<.8)
          assert.ok(d.press('roll',0,steer(d)));
        // Slip through the Fans with two horizontal rolls and pick off nearby Orbs.
        if(beat===48)assert.equal(s.crossings,phase?10:8);
        if(beat===48||beat===51)assert.ok(d.press('roll',phase&&beat===51?-1:1,0));
        if(d.special&&d.special.left<.15&&!d.p.action)d.act(d.special.kind);
        else if(s.break&&!d.p.action&&defend(d,30)==='parry')d.act('parry');
        else if(d.rhythm&&d.rhythm.beats[d.rhythm.index]-d.rhythm.time<8.5*RULES.step)d.act(s.prompt(d));
        d.step(RULES.step);
      }
      assert.equal(d.stats.hits,0);
      assert.equal(d.stats.counters,phase?14:1);
      assert.equal(d.loop,1);
      assert.equal(d.sequence.length,3);
      assert.deepEqual(rings,clacks);
      assert.deepEqual(clacks,expected);
      // Count distinct timings and spreads, independent of the Phrase IDs.
      const keys=[...loop,d.sequence[0]].map(({p})=>p.moves.find(m=>m.kind==='cross')?.at??
        p.moves.filter(m=>m.kind==='fan').map(m=>m.spread).join(','));
      assert.notEqual(keys[0],keys[1]);
      for(let i=0;i<3;i++)joins.add(keys[i]+'/'+keys[i+1]);
    }
    assert.equal(joins.size,6+9+9); // Run to Run, Run to break, break to Run
  });
}

function clearOpening(d){
  for(let i=0;i<opening;i++)d.step(RULES.step,0,steer(d));
  assert.equal(d.p.hp,3);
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
  assert.equal(scoreRun(d).ms,Math.round(end*1000));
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
  assert.equal(d.p.hp,3);
  assert.equal(d.p.y,590);
  step(d,1);
  assert.equal(d.stage.crossing,false);
  assert.equal(d.rhythm.time,0);
  assert.equal(d.rhythm.beats[0],1);
  assert.equal(d.stage.prompt(d),'parry');
});
test('the opening cars hit in opposite horizontal order, leaving clear track behind',()=>{
  for(const [lane,ticks] of [[0,[168,193,218]],[2,[218,193,168]]]){
    for(const [i,x] of [100,640,1180].entries()){
      const d=fight('redline'),s=d.stage;
      d.p.x=x;d.p.y=330+130*lane;
      step(d,ticks[i]-1);
      assert.equal(d.p.hp,3);
      assert.equal(s.carriage(1),null);
      assert.equal(s.contact(d.p),false);
      step(d,1);
      assert.equal(d.cause,'rail');
      assert.equal(s.contact(d.p),true);
      assert.equal(d.p.hp,2);
      step(d,20);
      assert.equal(s.hot,true);
      assert.equal(s.contact(d.p),false);
    }
  }
});
test('the Core can enter a red track behind the passing carriage',()=>{
  const d=fight('redline');
  d.p.x=100;d.p.y=460;
  step(d,190);
  for(let i=0;i<49;i++)d.step(RULES.step,0,-1);
  assert.ok(d.stage.hot&&d.stage.unsafe(d.p));
  assert.equal(d.stats.hits,0);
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
      assert.equal(d.p.hp,3);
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

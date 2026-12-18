'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,tick,advance}=require('../helpers.js');
const {play}=require('../pilot.js');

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
  for(const fight of [d,retry]){
    const x=fight.p.x;
    fight.step(tick,1);
    assert.ok(fight.p.x>x);
    advance(fight,1-tick);
    assert.equal(fight.elapsed,0);
    assert.equal(fight.rhythm,null);
    advance(fight,.19);
    assert.equal(fight.rhythm,null);
    advance(fight,.39);
    assert.equal(fight.rhythm.call,0);
    advance(fight,.05);
    assert.equal(fight.rhythm.call,1);
  }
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
  advance(d,.1);
  assert.equal(d.rhythm,null);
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
for(const phase of [0,1]){
  test(`Vesper phase ${phase+1} waits for the full duet before taking lethal damage`,()=>{
    const hits=[];
    const d=new Duel((name,shot)=>{
      if(name==='hit')hits.push(shot.damage);
    },{boss:'vesper',phase,retry:true});
    d.b.hp=1;
    d.p.x=40;
    d.p.y=620;
    advance(d,4);
    const r=d.rhythm;
    for(const [i,due] of r.beats.entries()){
      while(r.time<due-.01&&d.state==='fight')d.step(tick);
      assert.equal(d.state,'fight');
      assert.ok(d.act(r.slots[i].key==='K'?'redirect':'parry'));
    }
    while(r.time+tick<r.end&&d.state==='fight')d.step(tick);
    assert.equal(d.b.hp,1);
    assert.equal(r.index,phase?10:4);
    assert.deepEqual(hits,[]);
    if(phase)assert.ok(d.returns.length,'a distant final return is still flying');
    const resumed=Duel.restore(d.capture());
    d.step(tick);
    resumed.step(tick);
    assert.deepEqual(hits,[phase?128:53]);
    assert.equal(d.b.hp,0);
    assert.equal(d.returns.length,0);
    assert.equal(d.state,phase?'dying':'transition');
    assert.equal(resumed.state,d.state);
  });
  test(`Vesper phase ${phase+1} rests for two counts before each Echo`,()=>{
    const calls=[],answers=[],warnings=[],cracks=[];
    const d=new Duel((event,data)=>{
      if(event==='chime')calls.push([data.key,d.elapsed]);
      if(event==='echo')answers.push([data.key,d.elapsed]);
      if(event==='crack')cracks.push(answers.length);
      if(event==='warn'||event==='scales')warnings.push(event);
    },{boss:'vesper',phase});
    const phrase=phase?'JJ-K--JJ':'J-J-K-J-';
    advance(d,d.intro+4);
    assert.equal(d.p.hp,3);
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
    assert.equal(d.lensBreak,d.goldSide);
    assert.deepEqual(warnings,[]);
  });
  for(const miss of phase?[2,7]:[2]){
    test(`Vesper phase ${phase+1} punishes a miss on note ${miss+1} with three counterable beams after the duet`,()=>{
      const impacts=[],hits=[];
      const extra=phase?2.5:0;
      const d=new Duel((event,data)=>{
        if(event==='hit')hits.push(data.damage);
        if(event==='scales'||event==='warn')assert.ok(d.t>=5.1+extra);
        if(event==='impact'){
          assert.equal(data.kind,'redirect');
          assert.ok(data.success);
          assert.ok(d.shots.some(s=>s.scale));
          impacts.push(d.t);
        }
      },{boss:'vesper',phase});
      advance(d,d.intro+4);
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
      assert.equal(d.p.hp,2);
      assert.equal(hits[0],phase?108:33,'only the missed K loses its damage');
      assert.equal(d.lensBreak,0);
      assert.equal(impacts.length,3);
      for(let i=1;i<3;i++)assert.ok(Math.abs(impacts[i]-impacts[i-1]-.75)<tick*1.1);
    });
  }
  test(`Vesper phase ${phase+1} follows the vault with a live fan before the next call`,()=>{
    const vaults=[];
    let launch,parry,nextCall;
    const d=new Duel((event,data)=>{
      if(event==='impact'&&data.kind==='vault'){
        assert.ok(data.success);
        vaults.push(d.elapsed);
      }
      if(vaults.length&&event==='ring'&&!launch)launch=d.elapsed;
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
      if(launch===d.elapsed&&!d.freeze)assert.equal(d.shots.length,phase?26:22);
      if(nextCall)assert.equal(live.length,0,'the next call must wait for the remaining shots');
    }
    assert.equal(vaults.length,phase?2:1);
    const [impact,second]=vaults;
    assert.ok(launch>impact&&launch-impact<.06);
    assert.ok(parry-impact>.56&&parry-impact<.95);
    assert.ok(nextCall>parry);
    if(phase){
      assert.ok(Math.abs(second-impact-1.25)<tick);
      assert.ok(parry<second&&second<nextCall);
    }
  });
}
test('Vesper phase two brings the far Orb into the second L Tell on either wing',()=>{
  const vaults=[],parries=[];
  const d=new Duel((name,e)=>{
    if(name==='impact'&&e.kind==='vault'){
      assert.ok(e.success);
      vaults.push(d.elapsed);
    }
    if(vaults.length%2&&name==='counter'&&['parry','perfect'].includes(e.kind)){
      assert.ok(d.special.cued);
      parries.push(d.elapsed);
    }
    if(vaults.length%2&&name==='hurt')assert.fail('J then L should clear the overlap');
  },{boss:'vesper',phase:1,retry:true,invulnerable:true});
  for(let i=0;i<120*57&&vaults.length<4;i++){
    const s=d.special;
    if(s?.kind==='vault'){
      if(s.left<.05&&!d.p.action)d.press('vault');
      else if(vaults.length%2&&d.shots.some(a=>!a.dodge&&Math.hypot(a.x-d.p.x,a.y-d.p.y)-a.r<35)){
        d.press('parry');
      }
    }
    // The Fan follows Vesper's movement, independent of the gold lens.
    const target=d.b.x>640?360:920;
    d.step(tick,Math.abs(target-d.p.x)>2?Math.sign(target-d.p.x):0);
  }
  assert.equal(vaults.length,4);
  assert.equal(parries.length,2);
  parries.forEach((time,i)=>{
    const gap=vaults[2*i+1]-time;
    assert.ok(gap>0&&gap<.1);
  });
});
test('Vesper lets a final Fan return land before starting a new Call',()=>{
  const d=new Duel(undefined,{boss:'vesper',retry:true});
  d.b.hp=1;
  d.returns.push({x:d.p.x,y:d.p.y,damage:7});
  advance(d,.4);
  assert.equal(d.state,'transition');
  assert.equal(d.index,0);
});
test('Vesper keeps gold on the right in phase one and draws at every phase two windup',()=>{
  for(const phase of [0,1]){
    const calls=[];
    const d=new Duel((e,r)=>{
      if(e!=='duet')return;
      calls.push(r.side);
      assert.ok(r.melody.some(n=>n.key==='K'));
      assert.ok(r.melody.some(n=>n.key==='J'));
      assert.deepEqual(r.slots,phase?[...r.melody,...r.melody]:r.melody);
      if(phase)r.melody.forEach((_,i)=>assert.equal(r.beats[i+r.melody.length],r.beats[i]+2.5));
    },{boss:'vesper',phase,seed:2,invulnerable:true});
    advance(d,d.intro+(phase?57:47));
    assert.deepEqual(calls,phase?[1,-1,-1,1,1]:[1,1,1,1,1]);
    assert.equal(d.p.hp,3);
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

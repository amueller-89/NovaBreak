'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel}=require('../../engine/duel.js');
const {BOSSES}=require('../../engine/registry.js');
const Patterns=require('../../engine/patterns.js');
const PatternDuel=require('../../engine/pattern-duel.js');
const Library=require('../../dev/pattern-library.js');
const Timeline=require('../../engine/timeline.js');
const Recording=require('../../engine/recording.js');
const Replay=require('../../engine/replay.js');
const {scoreRun}=require('../../engine/scores.js');

function trial(profile,opts={},params={}){
  return new PatternDuel(undefined,{boss:profile.boss,retry:true,infiniteHealth:true,seed:42,
    timeline:new Timeline({record:true,build:'test'}),pattern:PatternDuel.pack(profile,params),...opts});
}
function simulate(d,ticks){
  for(let i=0;i<ticks;i++)d.step(1/120);
}
function roundTrip(d){
  const tape=Recording.parse(JSON.stringify(d.timeline.tape(d)),'test');
  const r=new Replay(tape,'test');
  assert.equal(r.duel.tick,d.tick);
  assert.deepEqual(r.duel.stats,d.stats);
  return r;
}
for(const boss in BOSSES){
  test(boss+' profile matches shipped input clear, cues, damage and score isolation',()=>{
    const profile=Patterns.original(boss);
    const {inputs,steps,expected}=require('../fixtures/'+boss+'.json');
    const original=[],custom=[];
    const sink=out=>(name,e)=>out.push([name,e?.kind,e?.index,e?.channel,e?.damage]);
    const d=new Duel(sink(original),{boss,practice:true});
    const p=new PatternDuel(sink(custom),{boss,pattern:PatternDuel.pack(profile),timeline:new Timeline({record:true,build:'test'})});
    let x=0,y=0,j=0;
    for(let i=0;i<steps;i++){
      if(inputs[j]?.[0]===i){
        const [,u,v,a]=inputs[j++];x=u;y=v;
        if(a){d.act(a);p.act(a)}
      }
      d.step(1/120,x,y);p.step(1/120,x,y);
      assert.equal(p.b.hp,d.b.hp);
      assert.equal(p.p.hp,d.p.hp);
      if(custom.length||original.length)assert.deepEqual(custom,original);
      custom.length=original.length=0;
    }
    assert.equal(p.state,'won');
    assert.deepEqual(p.stats,expected.stats);
    assert.equal(scoreRun(p),null);
    roundTrip(p);
  });
  for(const phase of [0,1]){
    test(boss+' phase '+(phase+1)+' matches through the loop seam with no player responses',()=>{
      const profile=Patterns.original(boss);
      const opts={boss,practice:true,infiniteHealth:true,retry:true,phase};
      const events=[],cues=[];
      const d=new Duel(name=>events.push(name),opts);
      const p=new PatternDuel(name=>cues.push(name),{...opts,pattern:PatternDuel.pack(profile)});
      for(let i=0;i<15000;i++){
        d.step(1/120);p.step(1/120);
        assert.equal(p.shots.length,d.shots.length);
        assert.equal(p.stats.hits,d.stats.hits);
        assert.equal(p.stage?.safe,d.stage?.safe);
        assert.equal(p.stage?.nextChannel,d.stage?.nextChannel);
        if(cues.length||events.length)assert.deepEqual(cues,events);
        if(i%120===0)assert.deepEqual(p.shots,d.shots);
        cues.length=events.length=0;
      }
      assert.ok(p.loop>=2);
    });
  }
}
test('isolated double L into K, off-grid Tell durations and tick-exact count-in survive a seek and takeover',()=>{
  const profile=Patterns.original('oni');
  const d=trial(profile,{phase:1},{scope:'phrase',index:3,lead:.5});
  const events=d.events.filter(e=>e.type==='special');
  assert.deepEqual(events.map(e=>e.args[0]),['vault','vault','redirect']);
  assert.ok(Math.abs(events[2].time+events[2].args[1]-events[0].time-events[0].args[1]-8*30/132)<1e-10);
  profile.phases[1].slots.length=0;
  simulate(d,60);assert.equal(d.t,0);
  simulate(d,340);
  const r=roundTrip(d);
  assert.equal(r.seek(100).special.kind,'vault');
  const branch=r.branch(185);
  simulate(branch,200);
  assert.equal(branch.practice,true);
  roundTrip(branch);
});
test('weighted choices are seeded, announced before a Snap, pinned by seek and preserved by branching',()=>{
  const profile=Patterns.original('deadair');
  const f=profile.phases[0];
  const pool=f.slots.slice(0,3).map((s,i)=>({...s.phrase,types:'live',weight:i+1}));
  f.slots=f.slots.slice(0,3).map(s=>({...s,type:'live',pool:structuredClone(pool)}));
  const run=seed=>{const d=trial(profile,{seed});simulate(d,5400);return d};
  const d=run(0);
  const decisions=d.timeline.decisions;
  assert.ok(decisions.length>6);
  assert.deepEqual(decisions,run(0).timeline.decisions);
  assert.notDeepEqual(decisions,run(10).timeline.decisions);
  for(let i=1;i<decisions.length;i++)assert.notEqual(decisions[i][2],decisions[i-1][2]);
  const r=roundTrip(d);
  const at=r.seek(0).stage.limit+10;
  const s=r.seek(at).stage;
  assert.ok(s.switching&&!s.held);
  assert.equal(r.seek(at+180).stage.channel,s.nextChannel);
  const branch=r.branch(at);
  simulate(branch,5400-at);
  assert.deepEqual(branch.timeline.decisions,decisions);
  roundTrip(branch);
});
test('reject invalid pattern data, over-budget repeats, bad pools, impossible joins and modified replays',()=>{
  const profile=Patterns.original('oni');
  const check=fn=>{
    const value=structuredClone(profile);
    fn(value.phases[0].slots);
    assert.throws(()=>trial(value));
  };
  check(s=>s[0].phrase.moves[0].kind='constructor');
  check(s=>s[0].phrase.duration=0);
  check(s=>s[3].phrase.moves[0].repeat=10000);
  check(s=>s[0].type='missing');
  check(s=>s[0].phrase.moves.push({kind:'L',at:.4,tell:.9},{kind:'K',at:1,tell:1}));
  const d=trial(profile);
  simulate(d,240);
  const tape=d.timeline.tape(d);
  tape.initial.practice=false;
  assert.throws(()=>Recording.parse(JSON.stringify(tape),'test'));
  tape.initial.practice=true;
  tape.initial.pattern.profile.phases[0].hp=50;
  assert.throws(()=>Recording.parse(JSON.stringify(tape),'test'));
});
test('local edits fork just the changed Phrase and global edits revise all profiles together',()=>{
  const l=new Library(),profile=Patterns.original('oni');
  const save=(data,every)=>l.save('profile','oni',0,data,{every});
  const a=save({...profile,name:'A'}),b=save({...profile,name:'B'});
  const [opening,lanes]=profile.phases[0].slots.map(s=>s.phrase.name);
  const edit=structuredClone(b.data);
  const slots=o=>o.phases[0].slots;
  slots(edit)[0].phrase.name='Local';
  slots(edit)[1].phrase.name='Global';
  l.state.defaults.oni=a.data.id;
  save(edit,new Set([slots(edit)[1].phrase.id]));
  const [first,second]=l.state.rows;
  assert.equal(first.revision,2);
  assert.equal(first.old.phases[0].slots[1].phrase.name,lanes);
  assert.equal(slots(first.data)[1].phrase.name,'Global');
  assert.equal(slots(second.data)[1].phrase.id,slots(first.data)[1].phrase.id);
  assert.notEqual(slots(second.data)[0].phrase.id,slots(first.data)[0].phrase.id);
  assert.equal(slots(first.data)[0].phrase.name,opening);
  assert.equal(slots(second.data)[0].phrase.name,'Local');
  assert.equal(l.current('oni').data.id,a.data.id);
  first.archived=true;
  assert.equal(l.current('oni'),undefined);
  assert.ok(l.fallback.has('oni'));
  assert.equal(slots(Patterns.original('oni'))[1].phrase.name,lanes);
});
test('import preserves embedded links within the copy and cannot change local defaults',()=>{
  const l=new Library(),profile=Patterns.original('vesper');
  l.save('profile','vesper',0,profile);
  l.save('profile','vesper',0,profile);
  const imported=l.parse(l.bundle());
  const first=o=>o.data.phases[1].slots[0].phrase.id;
  assert.notEqual(first(imported[0]),first(l.state.rows[0]));
  assert.equal(first(imported[0]),first(imported[1]));
  assert.notEqual(imported[0].data.id,imported[1].data.id);
  assert.deepEqual(l.state.defaults,{});
  assert.throws(()=>l.parse(l.bundle().replace('duet','script')));
});
test('a failed global change cannot leave a linked random pool or revision half updated',()=>{
  const l=new Library(),profile=Patterns.original('oni');
  const p=profile.phases[0].slots[0].phrase;
  p.types='opening';
  const pool=structuredClone(profile);
  Object.assign(pool.phases[0].slots[0],{type:'opening',pool:[structuredClone(p)]});
  l.save('profile','oni',0,pool);
  const local=l.save('profile','oni',0,profile);
  const edited=structuredClone(local.data);
  edited.phases[0].slots[0].phrase.types='';
  const before=structuredClone(l.state);
  assert.throws(()=>l.save('profile','oni',0,edited,{every:new Set([p.id])}),/pool/);
  assert.deepEqual(l.state,before);
});
test('a missing default falls back per boss and storage failure keeps export available',async()=>{
  const lib=new Library();
  const red=lib.save('profile','redline',0,Patterns.original('redline'));
  lib.state.defaults={oni:'missing',redline:red.data.id};
  assert.equal(lib.current('oni'),undefined);
  assert.ok(lib.fallback.has('oni'));
  assert.equal(lib.current('redline'),red);
  lib.db={transaction(){throw Error('quota')}};
  assert.equal(await lib.write(),false);
  assert.equal(lib.memory,true);
  assert.deepEqual(lib.parse(lib.bundle())[0].data.phases[0].hp,red.data.phases[0].hp);
});
test('custom Redline clacks and Ring judgements share the same tap positions',()=>{
  const profile=Patterns.original('redline');
  const events=[];
  profile.phases[1].slots[0].phrase.moves[0].notes='--JJ-J';
  const d=new PatternDuel((k,v)=>{if(k==='pulse'&&v.key==='J')events.push(v.n)},
    {boss:'redline',phase:1,retry:true,infiniteHealth:true,pattern:PatternDuel.pack(profile)});
  simulate(d,1);
  assert.deepEqual(d.rhythm.taps,[2,3,5]);
  assert.equal(d.stage.patternTaps,'--JJ-J');
  simulate(d,420);
  assert.deepEqual(events,[5,6,8]);
});
test('adjacent Ks in a Vesper Echo work with separate presses and survive rewind',()=>{
  const profile=Patterns.original('vesper');
  profile.phases[0].slots[0].phrase.moves[0].notes='KK------';
  const d=trial(profile,{},{scope:'phrase'});
  simulate(d,372);
  assert.equal(d.press('redirect'),true);
  simulate(d,30);
  assert.deepEqual(d.rhythm.results,['redirect']);
  assert.equal(d.p.cd.redirect,0);
  assert.equal(d.press('redirect'),true);
  simulate(d,20);
  assert.deepEqual(d.rhythm.results,['redirect','redirect']);
  assert.equal(d.p.cd.redirect,0);
  assert.equal(d.stats.hits,0);
  const r=roundTrip(d);
  assert.equal(r.seek(400).p.cd.redirect,0);
  assert.deepEqual(r.seek(422).rhythm.results,['redirect','redirect']);
});
test('successful beam K clears its own cooldown while a missed K and a successful L keep theirs',()=>{
  const d=new Duel(undefined,{retry:true});
  assert.equal(d.press('redirect'),true);
  simulate(d,30);
  assert.equal(d.press('redirect'),false);
  assert.ok(d.p.cd.redirect>0);
  simulate(d,60);
  for(const kind of ['redirect','vault']){
    d.event({type:'special',args:[kind,.5]});
    simulate(d,50);
    assert.equal(d.press(kind),true);
    simulate(d,10);
    assert.equal(d.special,null);
    assert.equal(d.p.cd[kind]>0,kind==='vault');
    simulate(d,12);
  }
  assert.equal(d.stats.counters,2);
});
for(const boss of Object.keys(BOSSES)){
  for(const scope of ['phrase','context','neighbors']){
    test(boss+' '+scope+' ends with three active seconds and no new attacks or switches',()=>{
      const profile=Patterns.original(boss);
      const d=trial(profile,{},{scope,index:1});
      for(let ticks=0;!d.tailTicks&&ticks<6500;ticks++)simulate(d,1);
      assert.equal(d.tailTicks,360);
      const {tick,elapsed,attackId}=d;
      const station=d.stage?.station;
      const shots=d.shots.length;
      assert.equal(d.press('roll',0,-1),true);
      simulate(d,359);
      assert.equal(d.completed,false);
      assert.equal(d.tailTicks,1);
      simulate(d,1);
      assert.equal(d.completed,true);
      assert.ok(Math.abs(d.elapsed-elapsed-3)<1e-8);
      assert.equal(d.attackId,attackId);
      assert.equal(d.loop,0);
      assert.equal(d.stage?.station,station);
      assert.equal(d.held,false);
      if(shots)assert.ok(d.shots.length<shots);
      const r=roundTrip(d);
      assert.equal(r.seek(tick+100).tailTicks,260);
      const branch=r.branch(tick+100);
      simulate(branch,260);
      assert.equal(branch.completed,true);
    });
  }
}
test('Oni opening Fans can hit after the authored break and hit freezes preserve active time',()=>{
  const d=trial(Patterns.original('oni'),{},{scope:'phrase'});
  simulate(d,350);
  assert.ok(d.tailTicks>0);
  const hits=d.stats.hits;
  simulate(d,50);
  assert.ok(d.stats.hits>hits);
  const {tick,elapsed}=d;
  while(!d.completed&&d.tick<900)simulate(d,1);
  assert.ok(d.completed);
  assert.ok(Math.abs(d.elapsed-5.7)<=1/120+1e-8);
  assert.ok(d.tick>5.7*120);
  assert.ok(d.elapsed>elapsed&&d.tick>tick);
  roundTrip(d);
});
test('old Phrase recordings, phase tests and full fights keep their previous loop boundaries',()=>{
  const profile=Patterns.original('oni');
  for(const settings of [{scope:'phrase',version:1},{scope:'phase'},{scope:'full'}]){
    const d=trial(profile,{},settings);
    for(let i=0;i<5000&&!d.loop;i++)simulate(d,1);
    assert.equal(d.loop,1);
    assert.equal(d.tailTicks,undefined);
    roundTrip(d);
  }
});

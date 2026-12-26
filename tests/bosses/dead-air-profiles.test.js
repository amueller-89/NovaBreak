'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../../engine/patterns.js');
const PatternDuel=require('../../engine/pattern-duel.js');
const {step,tick}=require('../helpers.js');
const {defend,sidestep}=require('../pilot.js');
const boss='deadair';
const {publicProfile}=P.adapters[boss];
function start(mode,phase,seed,emit){
  return new PatternDuel(emit,{boss,phase,seed,retry:true,infiniteHealth:true,
    pattern:PatternDuel.pack(publicProfile(mode))});
}
const dial=d=>d.sequence.map(s=>s.p.channel).join('');

test('Dead Air Story preserves Original and Standard returns independent validated copies',()=>{
  const original=P.original(boss);
  assert.deepEqual(publicProfile('story'),original);
  for(const mode of ['story','standard']){
    const profile=publicProfile(mode);
    P.validate(boss,0,'profile',profile);
    for(const [n,phase] of profile.phases.entries()){
      assert.equal(phase.hp,original.phases[n].hp);
      for(const slot of phase.slots)for(const p of P.candidates(slot)){
        const station=original.phases[n].slots.find(s=>s.phrase.channel===p.channel).phrase;
        assert.equal(p.duration,station.duration);
        assert.deepEqual(p.moves,station.moves);
      }
    }
    P.candidates(profile.phases[0].slots[1])[0].moves[0].gap=99;
    assert.notDeepEqual(profile,publicProfile(mode));
  }
  assert.deepEqual(P.original(boss),original);
});

for(const phase of [0,1]){
  test('Standard phase '+(phase+1)+' varies both side TVs without repeating a Live channel',()=>{
    const orders=new Set();
    for(let seed=0;seed<64;seed++){
      const d=start('standard',phase,seed);
      const order=dial(d);
      assert.equal(order,dial(start('standard',phase,seed)));
      assert.match(order,phase?/^1[02][012]{2}(02|20)$/:/^1(02|20)1(02|20)$/);
      assert.doesNotMatch(order,/(.)\1/);
      orders.add(order);
    }
    assert.ok(phase?orders.size>4:orders.size===4);
  });
  for(const mode of ['story','standard']){
    test(mode+' phase '+(phase+1)+' keeps NEXT through every Snap and Loop join',()=>{
      const cues=[];
      const d=start(mode,phase,42,(name,e)=>{
        if(name==='station'||name==='stationBeat'&&!e.step)cues.push([name,e.channel]);
      });
      step(d,1);
      const s=d.stage;
      for(let i=0;i<12;i++){
        if(mode==='story')assert.equal(dial(d),'120210');
        const live=s.channel,next=s.nextChannel;
        assert.equal(s.liveChannels.length,phase+1);
        const preview=s.nextChannels(d);
        assert.equal(preview.length,phase+1);
        assert.notDeepEqual([...preview].sort(),[...s.liveChannels].sort());
        assert.notEqual(next,live);
        assert.deepEqual(cues.splice(0),[['station',live],['stationBeat',live]]);
        step(d,s.limit-1);
        assert.equal(s.nextChannel,next);
        const shots=d.shots.filter(a=>a.channel===next);
        assert.ok(shots.length);
        const clock=d.elapsed;
        step(d,180);
        assert.ok(Math.abs(d.elapsed-clock-1.5)<1e-8);
        assert.equal(s.channel,live);
        assert.equal(s.nextChannel,next);
        step(d,1);
        assert.equal(s.channel,next);
        assert.deepEqual(s.liveChannels,preview);
        assert.ok(shots.some(a=>d.shots.includes(a)&&d.liveShot(a)));
        assert.ok(d.p.guard>.28);
      }
      assert.equal(d.loop,2);
    });
  }
}
test('Second Set discards the next Loop reserved just before a phase break',()=>{
  const d=start('standard',0,42);
  step(d,1);
  for(let i=0;i<5;i++)step(d,d.stage.limit+180);
  assert.ok(d.upcoming);
  d.returns.push({x:d.b.x,y:d.b.y,damage:d.b.hp});
  step(d,420);
  assert.equal(d.phase,1);
  assert.equal(d.stage.channel,1);
  assert.ok(!d.upcoming);
});
test('both public profiles can be cleared through PatternDuel using ordinary inputs',()=>{
  for(const mode of ['story','standard']){
    const d=new PatternDuel(undefined,{boss,seed:0,retry:true,pattern:PatternDuel.pack(publicProfile(mode))});
    for(let i=0;i<18000&&!['won','lost'].includes(d.state);i++){
      const live={p:d.p,shots:d.shots.filter(a=>d.liveShot(a))};
      if(i%4===0&&!d.p.action){
        const action=defend(live,34);
        if(action)d.act(action);
      }
      d.step(tick,sidestep(live),0);
    }
    assert.equal(d.state,'won',mode);
  }
});

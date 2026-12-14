'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,RULES}=require('../combat.js');
const {scoreRun}=require('../scores.js');
const {sidestep,defend}=require('./pilot.js');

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
  if(!s.rail||s.break||s.bar<0||s.pos>=4)return 0;
  const lane=s.phase?s.safe:s.track===1?2:1;
  const delta=330+lane*130-d.p.y;
  return Math.abs(delta)>3?Math.sign(delta):0;
}
const actions={J:'parry',R:'parry',K:'redirect',L:'vault'};
for(const boss of ['redline','deadair']){
  for(const phase of [0,1]){
    test(boss+' phase '+(phase+1)+' accepts early, exact and late presses without losing the beat',()=>{
      for(const offset of [-8,0,4]){
        const pulses=[],specials=[],bonuses=[];
        const d=fight(boss,phase,(event,e)=>{
          if(event==='pulse')pulses.push(d.stage.tick);
          if(event==='impact')specials.push([e.kind,e.success]);
          if(event==='coupler'||event==='blackout')bonuses.push(event);
        });
        // Use the displayed eight-count score, never the collision radius.
        const end=(boss==='redline'?2:3)*16*36;
        for(let i=0;i<end;i++){
          const s=d.stage;
          if(i>0&&(i-offset)%36===0){
            const key=s.notes[(i-offset)/36%16-s.first];
            if(actions[key])assert.ok(d.act(actions[key]),key+' on tick '+i);
          }
          d.step(RULES.step,0,steer(d));
        }
        assert.equal(d.p.hp,2);
        assert.equal(d.stage.tick,end);
        assert.deepEqual(pulses,Array.from({length:end/36},(_,i)=>i*36));
        if(!offset)assert.equal(d.stats.parries,d.stats.perfect);
        if(phase&&boss==='redline'){
          assert.deepEqual(specials,[['redirect',true],['vault',true],['redirect',true],['vault',true]]);
          assert.deepEqual(bonuses,['coupler','coupler']);
        }
        if(phase&&boss==='deadair'){
          assert.deepEqual(bonuses,['blackout','blackout','blackout']);
          assert.equal(d.stage.off.size,3);
        }
      }
    });
  }
  test(boss+' can be cleared with ordinary inputs but stays unranked across both phases',()=>{
    for(const early of [false,true]){
      const d=fight(boss);
      for(let i=0;i<120*100&&d.state!=='won'&&d.state!=='lost';i++){
        const {p,special:s,rhythm:r}=d;
        if(!p.action&&i%4===0){
          if(s&&s.left<.15)d.act(s.kind);
          else if(r&&r.beats[r.index]-r.time<=(early?.08:.03))d.act('parry');
          else {
            const action=defend(d,early?61:25);
            if(action)d.act(action);
          }
        }
        d.step(RULES.step,sidestep(d),steer(d));
      }
      assert.equal(d.state,'won');
      assert.equal(d.phase,1);
      assert.equal(d.practice,true);
      assert.equal(scoreRun(d),null);
      assert.ok(d.stats.parries>20&&d.stats.counters>=5);
      if(early)assert.ok(d.stats.perfect<d.stats.parries/2);
    }
  });
  test(boss+' practice loops without letting live bullets accumulate',()=>{
    const d=new Duel(undefined,{boss,phase:1,invulnerable:true});
    step(d,120*110);
    assert.ok(d.stage.bar>20);
    assert.ok(d.shots.length<100);
    assert.equal(d.p.hp,2);
    assert.equal(scoreRun(d),null);
  });
}
test('Redline gives four warning counts, and standing on either occupied rail hurts',()=>{
  for(const key of ['track','tail','safe']){
    const d=fight('redline',1);
    step(d,1);
    d.p.y=330+d.stage[key]*130;
    step(d,143);
    assert.equal(d.p.hp,2);
    step(d,1);
    assert.equal(d.p.hp,key==='safe'?2:1);
    if(key!=='safe')assert.equal(d.cause,'rail');
  }
});
test('a roll can reach the open track but cannot replace a spark parry',()=>{
  const d=fight('redline',1);
  d.step(RULES.step,0,-1);
  assert.ok(d.act('roll'));
  step(d,210);
  assert.equal(d.p.hp,2);
  assert.ok(d.act('roll'));
  step(d,20);
  assert.equal(d.cause,'spark');
});
test('Dead Air freezes harmless hollow shots and releases only the featured TV',()=>{
  const d=fight('deadair');
  step(d,73);
  assert.ok(d.stage.frozen&&d.stage.drop);
  assert.equal(d.shots.length,0);
  assert.equal(new Set(d.stage.holds.map(a=>a.channel)).size,3);
  const a=d.stage.holds.find(a=>a.y>=304);
  d.p.x=a.x;d.p.y=a.y;
  step(d,71);
  assert.equal(d.p.hp,2);
  step(d,1);
  assert.ok(d.shots.length>0);
  assert.ok(d.stage.holds.every(a=>a.channel!==d.stage.channel));
  assert.equal(d.stage.drop,false);
});
test('a replay retraces a recorded column even if the pilot moves',()=>{
  const d=fight('deadair',1);
  step(d,145);
  const first=d.shots.find(a=>a.column==='0/0');
  d.p.x=800;
  step(d,144);
  const copy=d.shots.find(a=>a.back&&a.column===first.column);
  assert.ok(copy);
  assert.equal(copy.vx,-first.vx);
  assert.equal(copy.vy,-first.vy);
  assert.equal(copy.x,640);
  assert.equal(d.stage.off.size,0);
});
test('Redline stops asking for a roll as soon as the player is clear',()=>{
  const d=fight('redline');
  step(d,1);
  const s=d.stage;
  assert.equal(s.prompt(d),'roll');
  d.p.y=330+s.safeLane(d.p)*130;
  assert.equal(s.prompt(d),null);
  step(d,144);
  assert.equal(s.prompt(d),'parry');
  assert.equal(d.p.hp,2);
});
test('Redline never visibly crosses a clear lane while changing tracks',()=>{
  const d=new Duel(undefined,{boss:'redline',phase:1,invulnerable:true});
  while(d.state==='intro')d.step(RULES.step);
  for(let i=0;i<36*16*3;i++){
    step(d,1);
    const {stage:s,b}=d;
    if(s.break||s.opacity===0||b.y<200)continue;
    assert.equal(b.y,330+130*s.track);
  }
});
test('Dead Air locks the target at the snap and gives two counts each to hold and track',()=>{
  const events=[],pulses=[];
  const d=fight('deadair',0,(event,e)=>{
    if(event==='pulse')pulses.push(e);
    if(['snap','station','broadcast'].includes(event))events.push([event,pulses.length]);
  });
  step(d,72);
  assert.equal(d.stage.anchor,null);
  d.p.x=580;
  step(d,1);
  assert.equal(d.stage.anchor.x,580);
  step(d,72);
  assert.equal(d.stage.prompt(d),'parry');
  const a=d.shots.find(a=>a.column==='0/0');
  assert.equal(a.beatTick,216);
  step(d,71);
  assert.ok(d.act('parry'));
  step(d,1);
  assert.equal(d.stats.perfect,1);
  assert.deepEqual(events,[['snap',2],['station',3],['broadcast',4],['broadcast',6]]);
  assert.deepEqual(pulses.filter(p=>p.drop).map(p=>p.step),[2,3]);
  assert.equal(pulses[6].key,'J');
});

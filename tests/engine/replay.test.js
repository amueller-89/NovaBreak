'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,RULES}=require('../../engine/duel.js');
const Timeline=require('../../engine/timeline.js');
const Replay=require('../../engine/replay.js');
const Recording=require('../../engine/recording.js');
const {scoreRun}=require('../../engine/scores.js');
const fingerprint=require('../../tools/version.js');
const simulation=fingerprint();
function start(options={}){
  return new Duel(undefined,{timeline:new Timeline({record:true,build:'test',simulation}),...options});
}
const save=d=>d.timeline.tape(d);
const load=t=>new Replay(Recording.parse(JSON.stringify(t),simulation),simulation,{inspect:true});
const step=d=>d.step(RULES.step);
test('200 ms of observed inputs extend Review without changing the fatal tick or takeover',()=>{
  const d=start();
  while(d.state!=='lost'&&d.tick<6000)step(d);
  const hit=d.tick,old=save(d),log=d.timeline;
  assert.equal(load(old).duration,hit);
  log.beginLoss(d,1000);
  log.observeLoss(999,'parry');
  log.observeLoss(1016.7,'parry');
  log.observeLoss(1025,'move',-1,0);
  log.observeLoss(1027,'move',-1,0);
  log.observeLoss(1050,'pause');
  log.observeLoss(1090,'redirect');
  log.observeLoss(1200,'vault');
  log.observeLoss(1200.1,'roll');
  const tape=save(d),reader=load(tape);
  assert.deepEqual(tape.afterHit,[[17,'parry'],[25,'move',-1,0],[90,'redirect'],[200,'vault']]);
  assert.deepEqual({...tape,format:1,afterHit:undefined},{...old,afterHit:undefined});
  assert.equal(reader.duration,hit+24);
  reader.seek(hit-1);
  for(let i=0;i<=24;i++){
    assert.ok(reader.step());
    assert.equal(reader.tick,hit+i);
    assert.equal(reader.duel.tick,hit);
    assert.equal(reader.inputsAtCursor().parry,i===2?0:undefined);
    assert.equal(reader.inputsAtCursor().left,i>=3?0:undefined);
  }
  assert.equal(reader.inputsAtCursor().vault,0);
  assert.equal(reader.step(),false);
  assert.deepEqual(reader.seek(hit+2).capture(),d.capture());
  assert.deepEqual(reader.inputsAtCursor(),{parry:0});
  assert.throws(()=>reader.branch(hit+1),/Rewind/);
  const branch=reader.branch(hit-1);
  branch.setInfiniteHealth(true);
  step(branch);
  assert.equal(save(branch).afterHit,undefined);
  assert.equal(load(save(branch)).duel.state,'fight');
  assert.deepEqual(tape,save(d));
});
test('post-hit metadata is bounded, loss-only and cannot inject commands',()=>{
  const d=start();
  const invalid=data=>assert.throws(()=>load(data),/invalid/);
  invalid({...save(d),format:2,afterHit:[]});
  while(d.state!=='lost'&&d.tick<6000)step(d);
  d.timeline.beginLoss(d,0);
  const t=save(d);
  assert.equal(load(t).duration,d.tick+24);
  for(const afterHit of [null,[[201,'roll']],[[-1,'parry']],[[20,'parry'],[1,'vault']],
    [[0,'takeControl']],[[1,'move',0,3]],[[1,'roll',1,1]],Array(513).fill([10,'parry'])]){
    invalid({...t,afterHit});
  }
  invalid({...t,format:1});
  invalid({...t,hits:[]});
});
test('compatibility excludes art, copy and audio but includes simulation code and metadata',()=>{
  const base=fingerprint(()=>'-');
  assert.equal(base,fingerprint(f=>/audio|text|view|motion/.test(f)?'changed':'-'));
  assert.notEqual(base,fingerprint(f=>f.includes('attacks')?'changed':'-'));
  const {BOSSES}=require('../../engine/registry.js');
  assert.notEqual(base,fingerprint(()=>'-',{...BOSSES,oni:{...BOSSES.oni,hp:[1,2]}}));
});
for(const boss of ['oni','vesper','redline','deadair']){
  test(boss+' seeks through a complete clear in either direction and preserves its original',()=>{
    const d=start({boss}),{inputs,steps}=require('../fixtures/'+boss+'.json');
    let n=0,x=0,y=0;
    const states=new Map();
    for(let i=0;i<steps;i++){
      if(i%509===0||i%240===0||d.change&&i%27===0)states.set(i,d.capture());
      if(inputs[n]?.[0]===i){
        const [,a,b,k]=inputs[n++];x=a;y=b;if(k)d.act(k);
      }
      d.step(RULES.step,x,y);
    }
    const original=save(d),reader=load(original);
    for(const [tick,state] of [...states].reverse())assert.deepEqual(reader.seek(tick).capture(),state);
    assert.deepEqual(reader.seek(steps).capture(),d.capture());
    assert.equal(scoreRun(reader.duel),null);
    const branch=reader.branch(1891);
    branch.setBossHP(900);branch.tune({window:190});branch.setInfiniteHealth(true);
    for(let i=0;i<600;i++)step(branch);
    assert.equal(branch.practice,true);
    assert.deepEqual(load(save(branch)).duel.capture(),branch.capture());
    assert.deepEqual(reader.tape,original);
  });
  test(boss+' death can be rewound and resumed',()=>{
    const d=start({boss});
    while(d.state!=='lost'&&d.tick<6000)step(d);
    assert.equal(d.state,'lost');
    const reader=load(save(d));
    assert.throws(()=>reader.branch(d.tick));
    const a=reader.branch(d.tick-1);
    assert.equal(a.p.hp,1);
    a.setInfiniteHealth(true);step(a);
    assert.equal(a.p.hp,1);
    assert.equal(reader.seek(d.tick).state,'lost');
  });
}
test('randomized test encounter reproduces choices, pending draws and branching',()=>{
  const fight=new Duel().fight;
  const before=fight.hover;
  fight.hover=d=>{
    if(d.tick%61===1){
      d.pending=[d.choose('move',['fan','ring']),d.choose('lane',[350,640,930])];
      d.b.x=d.pending[1];
    }
  };
  try{
    function run(seed){
      const d=start({seed,retry:true,infiniteHealth:true});
      for(let i=0;i<1000;i++)step(d);
      return save(d);
    }
    const t=run(0),reader=load(t);
    assert.notDeepEqual(t.decisions,run(1).decisions);
    const d=reader.branch(502);
    while(d.tick<1000)step(d);
    assert.deepEqual(save(d).decisions,t.decisions);
    assert.deepEqual(load(save(d)).duel.capture(),d.capture());
    t.decisions[0][2]='other';
    assert.throws(()=>load(t),/diverged/);
  }finally{if(before)fight.hover=before;else delete fight.hover}
});
test('buffered actions survive a checkpoint and same-tick commands stay ordered',()=>{
  const d=start({retry:true,infiniteHealth:true});
  while(d.tick<237)step(d);
  d.press('parry');d.press('roll',1,0);
  while(d.tick<240)step(d);
  const state=d.capture();
  assert.ok(state.buffer);
  d.clearBuffer();d.press('vault');step(d);
  const reader=load(save(d));
  assert.deepEqual(reader.seek(240).capture(),state);
  const a=reader.branch(240);
  assert.deepEqual(a.buffer,state.buffer);
  assert.deepEqual(load(save(a)).duel.capture(),a.capture());
});
test('bad files fail before playback and changed commands flag a precise interval',()=>{
  const d=start({retry:true});for(let i=0;i<250;i++)step(d);
  const t=save(d);
  for(const x of [{format:0},{simulation:'wrong'},{commands:[[1,'constructor']]},{commands:[[0,'move',3,2]]},
    {commands:[[1,'act','roll'],[0,'act','roll']]},{ticks:1e12},{unexpected:1},{initial:null}]){
    assert.throws(()=>load({...t,...x}));
  }
  assert.throws(()=>Recording.parse('{',simulation));
  assert.throws(()=>load({...t,commands:[[1,'move',1,0]]}),/0–240/);
});
test('a long practice run thins snapshots and still seeks exactly',()=>{
  const d=start({boss:'redline',infiniteHealth:true});
  const states=[];
  while(d.tick<40000){
    if([231,37821,39170,39999].includes(d.tick))states.push(d.capture());
    if(d.tick%401===0)d.press('roll',0,1);
    step(d);
  }
  assert.ok(d.timeline.snapshots.length<160);
  const r=load(save(d));
  for(const s of states)assert.deepEqual(r.seek(s.tick).capture(),s);
});
test('a session without storage retains ten recent runs and separate explicit saves',async()=>{
  const Library=require('../../dev/library.js');
  const lib=new Library();
  const saved=await lib.add(save(start()),true);
  assert.equal(lib.temporary,true);
  for(let i=0;i<13;i++)await lib.add(save(start({seed:i})));
  assert.equal(lib.rows.length,11);
  assert.equal(lib.rows[9].tape.initial.seed,3);
  assert.equal(lib.rows[10],saved);
  lib.remove(saved.id);
  assert.equal(lib.rows.length,10);
});
test('import budgets reject oversized data and excessive same-tick commands',()=>{
  const t=save(start());
  assert.throws(()=>Recording.parse(' '.repeat(Recording.maxBytes+1),simulation),/size/);
  assert.throws(()=>load({...t,commands:Array(257).fill([0,'clearBuffer'])}),/invalid/);
});
test('a tampered hit fails in its original interval even on a long run',()=>{
  const d=start({infiniteHealth:true,retry:true});
  while(d.tick<3200)step(d);
  const t=save(d);
  t.hits[0][1]='changed';
  const end=Math.ceil(t.hits[0][0]/240)*240;
  assert.throws(()=>load(t),new RegExp((end-240)+'–'+end));
});
test('the inspector reports the actual stage roll window',()=>{
  for(const boss of ['oni','redline']){
    const d=start({boss,retry:true});
    d.press('roll',0,-1);
    const duration=d.p.railRoll?.duration??d.p.duration;
    step(d);
    const reader=load(save(d));
    const roll=reader.log.events.find(e=>e.type==='accepted'&&e.action==='roll');
    assert.equal(roll.window,duration);
  }
});
test('input display follows sampled movement, raw presses and same-tick actions across seeks',()=>{
  const d=start({retry:true});
  while(d.tick<239)step(d);
  d.press('parry');
  d.step(RULES.step,-1,1);
  assert.equal(d.press('parry'),false);
  d.press('redirect');
  d.step(RULES.step,-1,1);
  d.act('vault');
  d.step(RULES.step,0,0);
  d.press('roll');
  const r=load(save(d));
  assert.deepEqual(r.inputsAtCursor(),{roll:0});
  r.seek(240);
  assert.deepEqual(r.inputsAtCursor(),{left:0,down:0,parry:0,redirect:0});
  r.step();
  assert.deepEqual(r.inputsAtCursor(),{vault:0});
  assert.deepEqual(r.inputsAtCursor(18),{vault:0,parry:1,redirect:1});
  r.seek(238);
  assert.deepEqual(r.inputsAtCursor(18),{});
  r.step();
  assert.deepEqual(r.inputsAtCursor(),{left:0,down:0,parry:0});
  r.seek(242);
  assert.deepEqual(r.inputsAtCursor(),{roll:0});
});
test('previous K rule stays exact on replay, seek and takeover',()=>{
  const text=require('node:fs').readFileSync(require.resolve('../fixtures/vesper-legacy-k.nbr'),'utf8');
  const current='a92a101fe293b80c36407ac2';
  const tape=Recording.parse(text,current);
  const reader=new Replay(tape,current);
  assert.ok(reader.duel.p.cd.redirect>0);
  assert.ok(reader.seek(510).p.cd.redirect>0);
  const branch=reader.branch(480);
  for(let i=480;i<530;i++){
    if(i===492)branch.press('redirect');
    step(branch);
  }
  assert.ok(branch.p.cd.redirect>0);
  const fork=save(branch);
  assert.equal(fork.simulation,tape.simulation);
  assert.deepEqual(new Replay(fork,current).duel.stats,branch.stats);
  assert.throws(()=>Recording.parse(text,'other'),/version/);
});
test('a roll between movement samples shows its recorded direction on the press tick',()=>{
  const d=start({retry:true});
  step(d);
  d.press('roll',0,-1);
  step(d);
  const r=load(save(d));
  r.seek(1);
  assert.deepEqual(r.inputsAtCursor(),{roll:0,up:0});
  r.seek(2);
  assert.deepEqual(r.inputsAtCursor(),{});
});
test('recorded lives rewind with their tuning, including upgrades from older tapes',()=>{
  const d=start({practice:true,retry:true,tuning:{lives:8}});
  step(d);
  d.tune({lives:5});
  step(d);
  const tape=save(d),reader=load(tape);
  assert.equal(reader.seek(0).p.hp,8);
  assert.equal(reader.seek(2).p.hp,5);
  for(const bad of [0,10,1.5,undefined]){
    const copy=structuredClone(tape);
    copy.initial.tuning.lives=bad;
    assert.throws(()=>load(copy),/invalid/);
  }
  for(const name of ['vesper-legacy-k','vesper-legacy-lives']){
    const text=require('node:fs').readFileSync(require.resolve('../fixtures/'+name+'.nbr'),'utf8');
    const old=load(JSON.parse(text));
    const fork=old.branch(300);
    fork.tune({...fork.tuning,lives:7});
    for(let i=0;i<200;i++)step(fork);
    assert.equal(load(save(fork)).duel.p.hp,7);
  }
});

test('a ranked two-heart death stays exact after the default change, including takeover',()=>{
  const tape=require('node:fs').readFileSync(require.resolve('../fixtures/oni-legacy-health.nbr'),'utf8');
  const reader=load(JSON.parse(tape));
  assert.equal(reader.duel.state,'lost');
  assert.equal(reader.seek(0).p.hp,2);
  assert.equal(reader.duel.p.core,21);
  const old=reader.branch(300);
  assert.equal(old.p.hp,1);
  assert.equal(old.p.core,21);
  while(old.tick<reader.tape.ticks)step(old);
  assert.equal(load(save(old)).duel.state,'lost');
  const current=start({retry:true});
  while(current.tick<reader.tape.ticks)step(current);
  assert.deepEqual([current.p.core,current.stats.hits,current.p.hp],[18,1,2]);
  step(current);
  assert.deepEqual([current.state,current.stats.hits,current.p.hp],['fight',2,1]);
  assert.equal(load(save(current)).duel.p.hp,1);
});

test('Space direction grace survives a checkpoint, import, rewind and takeover',()=>{
  for(const boss of ['oni','redline']){
    const d=start({boss,retry:true,infiniteHealth:true});
    while(d.tick<238)step(d);
    d.press('roll',0,0,true);
    step(d);step(d);
    const pending=d.capture();
    d.step(RULES.step,0,-1);
    for(let i=0;i<32;i++)step(d);
    const tape=save(d),reader=load(tape);
    assert.deepEqual(reader.duel.capture(),d.capture());
    assert.deepEqual(reader.seek(240).capture(),pending);
    const branch=reader.branch(240);
    branch.step(RULES.step,-1,0);
    assert.ok(branch.p.x<d.p.x);
    assert.deepEqual(load(save(branch)).duel.capture(),branch.capture());
    for(const args of [['roll',1,0,true],['parry',0,0,true],['roll',0,0,1]]){
      assert.throws(()=>load({...tape,commands:[[238,'press',...args]]}),/invalid/);
    }
  }
});

'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,RULES}=require('../../engine/duel.js');
const Timeline=require('../../engine/timeline.js');
const {scoreRun}=require('../../engine/scores.js');
const build='test-version';
const step=(d,n)=>{for(let i=0;i<n;i++)d.step(RULES.step,d.moveX,d.moveY)};
const compare=(d,copy)=>assert.deepEqual(copy.capture(),d.capture());

for(const boss of ['oni','vesper','redline','deadair']){
  test(boss+' records and reproduces both phases, including every hit',()=>{
    const timeline=new Timeline({build,record:true,inspect:true});
    const d=new Duel(undefined,{boss,timeline});
    const {inputs,steps}=require('../fixtures/'+boss+'.json');
    let next=0,x=0,y=0;
    for(let i=0;i<steps;i++){
      if(inputs[next]?.[0]===i){
        const [,dx,dy,name]=inputs[next++];
        x=dx;y=dy;
        if(name)d.act(name);
      }
      d.step(RULES.step,x,y);
    }
    const tape=timeline.tape(d);
    assert.equal(tape.ticks,steps);
    assert.equal(tape.hits.length,d.stats.hits);
    assert.ok(timeline.events.some(e=>e.type==='attack'&&e.attack.startsWith(boss+'/')));
    assert.equal(d.state,'won');
    const copy=Timeline.replay(tape,build);
    compare(d,copy);
    assert.equal(scoreRun(copy),null);
    assert.throws(()=>Timeline.replay(tape,'other'),/build mismatch/);
    tape.hits.push([100,'unexpected']);
    assert.throws(()=>Timeline.replay(tape,build),/diverged/);
  });
  test(boss+' can resume the same snapshot twice with no shared state',()=>{
    const d=new Duel(undefined,{boss,retry:true,infiniteHealth:true});
    step(d,{oni:360,vesper:210,redline:630,deadair:660}[boss]);
    if(boss==='deadair')assert.ok(d.stage.switching&&!d.held);
    if(boss==='vesper')assert.ok(d.rhythm.slots);
    const snapshot=d.capture();
    for(let i=0;i<2;i++){
      const a=Duel.restore(snapshot),b=Duel.restore(snapshot);
      assert.notEqual(a.shots,b.shots);
      assert.equal(a.inspection,true);
      if(a.stage)assert.equal(Object.getPrototypeOf(a.stage),Object.getPrototypeOf(d.stage));
      const reference=i?b:d;
      for(let t=0;t<1200;t++){
        for(const run of [reference,a]){
          if(t%33===0)run.press('parry');
          if(t%127===0)run.press('roll',0,1);
          run.step(RULES.step,t%100<50?1:-1,0);
        }
      }
      compare(reference,a);
      if(i)compare(d,a);
    }
  });
}

test('Dead Air replay preserves a wind-up when the pilot edits both timings mid-Snap',()=>{
  const timeline=new Timeline({build,record:true});
  const d=new Duel(undefined,{boss:'deadair',retry:true,timeline,infiniteHealth:true,
    tuning:{airInactive:100,airWindup:300}});
  step(d,660);
  d.tune({airInactive:0,airWindup:500});
  step(d,10);
  assert.equal(d.stage.windup,36);
  const Recording=require('../../engine/recording.js');
  const tape=Recording.parse(JSON.stringify(timeline.tape(d)),build);
  const copy=Timeline.replay(tape,build);
  compare(d,copy);
  step(copy,500);
  assert.equal(copy.stage.inactive,0);
  assert.equal(copy.stage.windup,60);
  assert.ok(copy.stage.winding);
});

test('live input replay includes title dismissal, buffered rolls, clears and practice edits',()=>{
  const timeline=new Timeline({build,record:true,inspect:true});
  const d=new Duel(undefined,{practice:true,timeline});
  step(d,480);
  assert.ok(d.releaseNameplate());
  while(d.state==='intro')step(d,1);
  d.tune({window:190,move:110});
  d.setInfiniteHealth(true);
  assert.ok(d.press('parry'));
  assert.ok(!d.press('parry'));
  assert.ok(timeline.events.some(e=>e.type==='rejected'&&e.reason==='lockout'));
  d.clearBuffer();
  step(d,19);
  assert.ok(!d.press('roll',-1,0));
  const copy=Duel.restore(d.capture());
  for(const run of [copy,d]){
    for(let i=0;i<12;i++)run.step(RULES.step,-1,0);
    assert.equal(run.p.action,'roll');
    assert.equal(run.p.dx,-1);
  }
  compare(d,copy);
  const tape=timeline.tape(d);
  assert.deepEqual(tape.commands.map(row=>row[1]),['releaseNameplate','tune','setInfiniteHealth',
    'press','press','clearBuffer','press','move']);
  compare(d,Timeline.replay(tape,build));
});

test('recorded inputs preserve same-tick order, direction changes and expirations',()=>{
  const timeline=new Timeline({build,record:true,inspect:true});
  const d=new Duel(undefined,{boss:'redline',retry:true,timeline});
  d.press('roll',0,-1);
  d.press('parry');
  d.press('parry');
  step(d,20);
  assert.ok(timeline.events.some(e=>e.type==='expired'));
  assert.equal(d.stats.rolls,1);
  assert.ok(d.p.y<590);
  compare(d,Timeline.replay(timeline.tape(d),build));
});

test('a ranked duel ignores practice commands and snapshots cannot score',()=>{
  const d=new Duel(undefined,{retry:true});
  d.setInfiniteHealth(true);d.tune({core:4});
  assert.equal(d.infiniteHealth,false);
  assert.equal(d.p.core,RULES.core);
  d.state='won';d.elapsed=10;
  assert.ok(scoreRun(d));
  assert.equal(scoreRun(Duel.restore(d.capture())),null);
});

test('inspection links an incoming shot to its Fan and a miss to its Lockout',()=>{
  const timeline=new Timeline({inspect:true});
  const d=new Duel(undefined,{timeline,retry:true});
  d.press('parry');
  step(d,300);
  const miss=timeline.events.find(e=>e.type==='whiff');
  assert.ok(miss.lockout>0);
  const hurt=timeline.events.find(e=>e.type==='hurt');
  assert.ok(hurt.attack.startsWith('oni/0/fan/'));
  assert.ok(timeline.events.some(e=>e.type==='attack'&&e.attack===hurt.attack&&e.tick<hurt.tick));
  assert.equal(timeline.commands.length,0);
});

test('recorded and restored cinematic state keeps the original title and phase clocks',()=>{
  const d=new Duel();
  step(d,500);
  const a=Duel.restore(d.capture());
  assert.equal(a.releaseNameplate(),true);
  assert.equal(d.releaseNameplate(),true);
  step(d,170);step(a,170);
  compare(a,d);
  d.phaseBreak();
  step(d,122);
  const b=Duel.restore(d.capture());
  step(d,320);step(b,320);
  assert.equal(d.phase,1);
  compare(b,d);
});

test('inspection excludes movement and Vesper attacks cancelled by a clean Echo',()=>{
  const timeline=new Timeline({inspect:true});
  const d=new Duel(undefined,{boss:'vesper',retry:true,timeline});
  d.cleanEcho=true;
  d.event({type:'move',args:[720]});
  d.event({type:'scales',args:[1,0]});
  d.event({type:'special',args:['redirect',.65,'scales']});
  assert.equal(d.shots.length,0);
  assert.equal(d.special,null);
  assert.deepEqual(timeline.events.filter(e=>e.type==='attack'),[]);
  d.event({type:'special',args:['vault',1.28]});
  assert.deepEqual(timeline.events.map(e=>e.type),['attack','warn']);
  assert.equal(timeline.events[0].attack,d.special.attack);
  assert.equal(timeline.events[1].attack,d.special.attack);
});

'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,RULES,scoreRun,fight,step}=require('../helpers.js');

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
  const d=new Duel((name,e)=>events.push([e.cue??name,e.channel]),{boss:'deadair',infiniteHealth:true});
  while(d.state==='intro')d.step(RULES.step);
  step(d,856);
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
test('all three TVs fire concurrently with a single Live channel in phase one',()=>{
  const d=fight('deadair');
  step(d,99);
  assert.equal(d.rhythm,null);
  assert.deepEqual(new Set(d.shots.map(a=>a.channel)),new Set([0,1,2]));
  assert.equal(new Set(d.shots.filter(a=>d.liveShot(a)).map(a=>a.channel)).size,1);
});
test('Neon keeps every Fan including its Burn sequence when the side TVs change',()=>{
  class Previous extends Duel{static legacyAirWaves=true}
  for(const dodge of [15,30]){
    const options={boss:'deadair',retry:true,practice:true,tuning:{dodge}};
    const current=new Duel(undefined,options),previous=new Previous(undefined,options);
    const neon=a=>a.channel===1;
    for(let i=0;i<1600;i++){
      for(const d of [current,previous]){
        d.p.x=640+560*Math.sin(i/90);
        d.shots=[];
        d.stage.fireFans(d,i);
      }
      assert.deepEqual(current.shots.filter(neon),previous.shots.filter(neon));
    }
  }
});
test('Tidal rotates four spreads, aims twice and reverses the next Spiral',()=>{
  const d=fight('deadair'),spreads=[];
  for(let i=0;i<510;i++){
    d.shots=[];
    d.stage.fireFans(d,i);
    const shots=d.shots.filter(a=>a.channel===0);
    if(!shots.length)continue;
    assert.ok(shots.every(a=>a.curve===0));
    const axis=shots.reduce((a,b)=>Math.abs(a.vx)<Math.abs(b.vx)?a:b);
    spreads.push([i,axis.vx]);
    if(i===270||i===347){
      const target=shots.find(a=>a.r===10);
      assert.ok(Math.abs(target.vx*(d.p.y-target.y)-target.vy*(d.p.x-target.x))<1e-8);
      d.p.x+=150;
    }
  }
  assert.deepEqual(spreads.map(([tick])=>tick),[0,39,77,116,270,347,462,501]);
  for(let i=1;i<4;i++)assert.ok(spreads[i][1]<spreads[i-1][1]);
  assert.ok(spreads[7][1]>spreads[6][1]);
});
test('Volt alternates sides in groups of three and two, aiming each Fan at release',()=>{
  const d=fight('deadair'),fans=[];
  for(let i=0;i<366;i++){
    d.shots=[];
    d.stage.fireFans(d,i);
    const shots=d.shots.filter(a=>a.channel===2);
    if(!shots.length)continue;
    const target=shots.find(a=>a.r===10);
    assert.ok(Math.abs(target.vx*(d.p.y-target.y)-target.vy*(d.p.x-target.x))<1e-8);
    fans.push([i,target.x,shots.length]);
    d.p.x=i%2?640:740;
  }
  assert.deepEqual(fans,[[20,950,3],[66,1034,5],[112,950,7],[234,1034,5],[279,950,9]]);
});
test('wind-up J returns one lit Orb while Burns and hollow Ghosts stay harmless',()=>{
  const d=fight('deadair'),s=d.stage;
  s.age=s.tick=640;
  step(d,60);
  const orb={x:d.p.x,y:d.p.y,vx:0,vy:0,r:8,age:0,channel:2};
  const burn={...orb,dodge:true},ghost={...orb,channel:1},second={...orb,x:orb.x+25};
  d.shots=[burn,ghost,orb,second];
  assert.ok(d.shots.every(a=>!d.parryableShot(a)));
  step(d,1);
  assert.deepEqual(d.shots.map(a=>d.parryableShot(a)),[false,false,true,true]);
  d.act('parry');
  step(d,1);
  assert.deepEqual(d.shots,[burn,ghost,second]);
  assert.equal(d.stats.parries,1);
  assert.equal(d.p.cd.parry,0);
  step(d,50);
  assert.ok(d.b.hp<d.b.max);
  assert.equal(d.stats.hits,0);
});
for(const phase of [0,1]){
  test('phase '+(phase+1)+' latches a two-second trio strictly below 30% at the Snap',()=>{
    for(const hp of [30,29]){
      const d=new Duel(undefined,{boss:'deadair',phase,retry:true,infiniteHealth:true});
      const s=d.stage,normal=phase?[2,1]:[2],incoming=hp===29?[0,1,2]:normal;
      d.b.max=100;d.b.hp=hp;
      step(d,640);
      assert.deepEqual(s.liveChannels,phase?[1,0]:[1]);
      assert.deepEqual(s.nextChannels(d),incoming);
      step(d,61);
      d.b.hp=hp===29?30:29;
      assert.deepEqual(s.nextChannels(d),incoming);
      const orbs=[0,1,2].map(channel=>({channel}));
      const active=()=>orbs.filter(a=>d.liveShot(a)).map(a=>a.channel);
      assert.deepEqual(active(),[]);
      assert.deepEqual(orbs.map(a=>d.parryableShot(a)),orbs.map(a=>incoming.includes(a.channel)));
      step(d,119);
      for(let i=0;i<480;i++){
        step(d,1);
        const expected=i<240?incoming:normal;
        assert.deepEqual(active(),[...expected].sort());
      }
      assert.equal(s.channel,2);
      step(d,1);
      assert.ok(s.switching);
    }
  });
}
test('ghost shots pass through the pilot, never stealing a parry',()=>{
  const d=fight('deadair');
  step(d,1);
  const a={x:d.p.x,y:d.p.y,vx:0,vy:0,r:8,age:0,channel:0};
  d.shots=[a];
  step(d,1);
  assert.equal(d.p.hp,3);
  d.shots.push({...a,y:a.y-30,channel:1});
  d.act('parry');
  step(d,1);
  assert.deepEqual(d.shots,[a]);
  assert.equal(d.stats.parries,1);
  assert.equal(d.p.hp,3);
});
test('Fans and pilot move throughout the Snap while both channels pass through the Core',()=>{
  const d=fight('deadair'),s=d.stage;
  s.age=s.tick=640;
  const shot={x:d.p.x,y:d.p.y,vx:12,vy:0,r:8,age:0,channel:1};
  d.shots=[shot,{...shot,channel:2,dodge:true}];
  step(d,60);
  assert.equal(s.held,false);
  assert.equal(s.winding,false);
  assert.ok(shot.x>640);
  assert.ok(d.shots.length>2);
  assert.ok(d.shots.every(a=>!d.liveShot(a)));
  assert.equal(d.act('parry'),true);
  step(d,1);
  assert.equal(s.winding,true);
  assert.equal(s.channel,1);
  step(d,98);
  assert.equal(d.stats.parries,0);
  assert.equal(d.stats.hits,0);
  for(let i=0;i<21;i++)d.step(RULES.step,-1,0);
  assert.ok(d.p.x<640);
  assert.equal(s.progress,1);
  assert.ok(d.shots.every(a=>!d.liveShot(a)));
  assert.ok(Math.abs(d.elapsed-1.5)<1e-8);
  step(d,1);
  assert.equal(s.channel,2);
  assert.equal(s.snapTicks,0);
  assert.equal(d.liveShot(shot),false);
  assert.equal(d.liveShot(d.shots[1]),true);
  assert.ok(d.p.guard>.28);
});
test('Snap timing is practice-only and edits apply on the next switch',()=>{
  const tuning={airInactive:100,airWindup:250};
  const ranked=new Duel(undefined,{boss:'deadair',tuning,retry:true});
  assert.equal(ranked.tuning.airInactive,500);
  assert.equal(ranked.tuning.airWindup,1000);
  const d=new Duel(undefined,{boss:'deadair',tuning,retry:true,infiniteHealth:true});
  step(d,640+12);
  assert.equal(d.stage.winding,false);
  d.tune({airInactive:0,airWindup:0});
  step(d,30);
  assert.equal(d.stage.progress,1);
  step(d,480);
  assert.equal(d.stage.channel,2);
  step(d,1);
  assert.equal(d.stage.channel,0);
  assert.equal(d.stage.switching,false);
});
test('Dead Air activates the new channel and music together 1.5 seconds after every Snap',()=>{
  let tick=0;
  const events=[];
  const d=new Duel((name,e)=>{
    if(['snap','station','tuneIn'].includes(name)||name==='stationBeat'&&e.step===0){
      events.push([tick,name,e.channel]);
    }
  },{boss:'deadair',retry:true,infiniteHealth:true});
  for(;tick<120*20;tick++)d.step(RULES.step);
  const expected=[[0,'station',1],[0,'stationBeat',1]];
  let snap=640;
  for(const [ch,length] of [[2,480],[0,648],[2,480]]){
    expected.push([snap,'snap',undefined],[snap+60,'tuneIn',undefined],
      [snap+180,'station',ch],[snap+180,'stationBeat',ch]);
    snap+=180+length;
  }
  assert.deepEqual(events,expected);
});
test('a switch gives a short grace period, then only the new TV can hurt',()=>{
  const d=fight('deadair');
  d.stage.age=640;
  d.stage.tick=640;
  const a={x:d.p.x,y:d.p.y,vx:0,vy:0,r:8,age:0,channel:1};
  d.shots=[a,{...a,channel:2}];
  step(d,180+30);
  assert.equal(d.p.hp,3);
  step(d,9);
  assert.equal(d.p.hp,2);
  assert.ok(d.shots.includes(a));
});

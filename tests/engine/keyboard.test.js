'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,tick,step}=require('../helpers.js');
const KeyboardRoll=require('../../engine/keyboard.js');

test('roll uses two separate presses of a direction within the real-time window',()=>{
  const keys=new Set(),gesture=new KeyboardRoll();
  for(const [letter,arrow,x,y] of KeyboardRoll.directions){
    assert.equal(gesture.down(letter,0,keys),null);
    keys.add(letter);
    assert.equal(gesture.down(letter,50,keys),null);
    assert.equal(gesture.down(arrow,100,keys),null);
    keys.clear();
    assert.deepEqual(gesture.down(arrow,KeyboardRoll.windowMs,keys),[x,y]);
    assert.equal(gesture.down(arrow,KeyboardRoll.windowMs+5,keys),null);
    gesture.reset();
  }
});
test('late, interrupted and reset taps start a new pair, and parries do not interrupt movement',()=>{
  const held=new Set(['KeyW']),gesture=new KeyboardRoll();
  assert.equal(gesture.down('KeyD',0,held),null);
  assert.equal(gesture.down('KeyD',KeyboardRoll.windowMs+1,held),null);
  assert.equal(gesture.down('KeyA',300,held),null);
  assert.equal(gesture.down('KeyD',350,held),null);
  gesture.reset();
  assert.equal(gesture.down('KeyD',400,held),null);
  assert.equal(gesture.down('KeyJ',450,held),null);
  assert.deepEqual(gesture.down('KeyD',510,held),[1,0]);
});

test('Space protects on press and accepts the first direction for four ticks without losing travel',()=>{
  for(const boss of ['oni','vesper','redline','deadair']){
    const rail=boss==='redline',duration=rail?24:30;
    for(let delay=0;delay<=4;delay++){
      const d=new Duel(undefined,{boss,retry:true});
      const {x,y}=d.p;
      assert.ok(d.press('roll',0,0,true));
      assert.equal(d.p.cd.roll,.76);
      d.hurt('shot');
      assert.equal(d.p.hp,3);
      if(rail)assert.ok(d.press('parry'));
      step(d,delay);
      assert.deepEqual([d.p.x,d.p.y],[x,y]);
      d.step(tick,0,-1);
      assert.ok(d.p.y<y);
      assert.equal(d.p.x,x);
      for(let i=delay+1;i<duration-1;i++)d.step(tick,1,0);
      assert.ok(rail?d.p.railRoll:d.p.action==='roll');
      d.step(tick);
      assert.ok(!d.p.railRoll&&d.p.action!=='roll');
      assert.equal(d.p.x,x);
      assert.ok(Math.abs(d.p.y-(y-(rail?130:180)))<1e-8);
      assert.equal(d.stats.rolls,1);
      assert.ok(Math.abs(d.p.cd.roll-(.76-duration*tick))<1e-8);
    }
  }
});

test('neutral Space falls back to facing and cannot steer after launch',()=>{
  const d=new Duel(undefined,{retry:true});
  d.step(tick,-1,0);
  const {x,y}=d.p;
  d.press('roll',0,0,true);
  step(d,5);
  assert.ok(d.p.x<x);
  for(let i=5;i<30;i++)d.step(tick,0,-1);
  assert.ok(Math.abs(d.p.x-(x-180))<1e-8);
  assert.equal(d.p.y,y);
});

test('held directions and touch keep immediate movement, even on a reversed input',()=>{
  for(const [x,expected] of [[-1,634],[0,646]]){
    const d=new Duel(undefined,{retry:true});
    d.press('roll',x,0);
    d.step(tick,0,-1);
    assert.deepEqual([d.p.x,d.p.y],[expected,546]);
  }
});

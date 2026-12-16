'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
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

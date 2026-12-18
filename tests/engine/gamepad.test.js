'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {PlayerControls,xboxLayout,xboxBindings}=require('../../engine/gamepad.js');
function pad(index=0,pressed=[],axes=[0,0]){
  return {index,mapping:'standard',connected:true,axes,
    buttons:Array.from({length:17},(_,i)=>({pressed:pressed.includes(i)}))};
}
test('first active standard pad owns a slot, idle pads and drift do not claim it',()=>{
  const player=new PlayerControls(0);
  const poll=(...pads)=>player.poll(pads,0,['fight']);
  assert.equal(poll(null,{...pad(0,[4]),mapping:''},pad(1,[],[.12,-.15])),undefined);
  assert.equal(player.device,null);
  assert.deepEqual(poll(pad(0),pad(1,[4])).actions,['parry']);
  assert.equal(player.device,1);
  assert.deepEqual(poll(pad(0,[3]),pad(1,[4])).actions,[]);
  assert.equal(poll(pad(0,[3])).disconnected,true);
  assert.equal(poll(pad(0,[3])),undefined);
  poll(pad());
  assert.deepEqual(poll(pad(0,[3])).actions,['vault']);
});
test('buttons emit one edge even across menu and fight transitions',()=>{
  const player=new PlayerControls(0);
  const poll=(pressed,context='fight')=>player.poll([pad(0,pressed)],0,[context]).actions;
  assert.deepEqual(poll([0],'menu'),['confirm']);
  assert.deepEqual(poll([0]),[]);
  assert.deepEqual(poll([0,4]),['parry']);
  assert.deepEqual(poll([0,4]),[]);
  poll([]);
  assert.deepEqual(poll([0,1,3,4,9]),['parry','roll','redirect','vault','pause']);
  assert.deepEqual(poll([1],'menu'),[]);
  poll([]);
  assert.deepEqual(poll([1],'menu'),['back']);
});
test('focus loss requires neutral controls and clears movement',()=>{
  const player=new PlayerControls(0);
  const poll=buttons=>player.poll([pad(0,buttons)],0,['menu']);
  poll([15]);
  assert.equal(player.x,1);
  player.suspend();
  assert.equal(player.x,0);
  assert.equal(poll([9,15]),undefined);
  assert.equal(poll([9]),undefined);
  poll([]);
  assert.deepEqual(poll([9]).actions,['pause']);
});
test('radial stick retains fine control, D-pad overrides it and menu directions repeat',()=>{
  const player=new PlayerControls(0);
  const poll=(axes,now,buttons)=>player.poll([pad(0,buttons,axes)],now,['menu']);
  assert.equal(poll([.4,.4],0).direction,null);
  assert.ok(player.x>0&&player.x<.4&&player.x===player.y);
  assert.equal(poll([.98,.2],10).direction,'right');
  assert.ok(Math.abs(Math.hypot(player.x,player.y)-1)<1e-10);
  assert.equal(poll([.98,.2],200).direction,null);
  assert.equal(poll([.98,.2],360).direction,'right');
  player.screenChanged();
  assert.equal(poll([.98,.2],800).direction,null);
  assert.equal(poll([.98,.2],810,[12]).direction,'up');
  assert.deepEqual([player.x,player.y],[0,-1]);
  poll([.12,.12],850);
  assert.deepEqual([player.x,player.y],[0,0]);
});
test('changing a slot binding moves its action and prompt together',()=>{
  const bindings={...xboxBindings,fight:{...xboxBindings.fight,parry:'rightBumper'}};
  const player=new PlayerControls(1,xboxLayout,bindings);
  assert.equal(player.labels({rightBumper:'RB'}).parry,'RB');
  assert.deepEqual(player.poll([pad(0,[5])],0,['fight']).actions,['parry']);
  assert.deepEqual(new PlayerControls(0).poll([pad(0,[5])],0,['fight']).actions,[]);
});

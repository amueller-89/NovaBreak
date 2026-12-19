'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,tick,step}=require('../helpers.js');
const PatternDuel=require('../../engine/pattern-duel.js');

for(const boss of ['oni','vesper','redline','deadair']){
  const rail=boss==='redline',duration=rail?24:30;
  test(boss+' spot dodge protects in place, ignores late movement and retains cooldown',()=>{
    for(const mode of ['standard','story']){
      const d=new PatternDuel(undefined,{boss,mode,retry:true});
      d.step(tick,-1,0);
      const {x,y}=d.p;
      assert.ok(d.press('roll',0,0,true));
      assert.equal(d.p.cd.roll,.76);
      d.hurt('shot');
      assert.equal(d.p.hp,3);
      for(let i=0;i<duration;i++){
        d.step(tick,i>=9?1:0,0);
        assert.deepEqual([d.p.x,d.p.y],[x,y]);
      }
      assert.ok(!d.p.railRoll&&!d.p.action&&!d.p.rollAim&&!d.p.spin);
      assert.ok(Math.abs(d.p.cd.roll-(.76-duration*tick))<1e-8);
      d.hurt('shot');
      assert.equal(d.p.hp,2);
    }
  });
  test(boss+' can commit through four frames with full travel and the original spin clock',()=>{
    for(let delay=0;delay<=8;delay++){
      const d=new Duel(undefined,{boss,retry:true});
      const {x,y}=d.p;
      assert.ok(d.press('roll',0,0,true));
      if(rail)assert.ok(d.press('parry'));
      const spin=(d.p.railRoll||d.p).spin;
      assert.equal(spin.direction,1);
      step(d,delay);
      assert.deepEqual([d.p.x,d.p.y],[x,y]);
      d.step(tick,0,-1);
      assert.ok(d.p.y<y);
      assert.equal((d.p.railRoll||d.p).spin,spin);
      for(let i=delay+1;i<duration-1;i++)d.step(tick,1,0);
      assert.ok(rail?d.p.railRoll:d.p.action==='roll');
      d.step(tick);
      assert.ok(!d.p.railRoll&&d.p.action!=='roll');
      assert.equal(d.p.x,x);
      assert.ok(Math.abs(d.p.y-(y-(rail?130:180)))<1e-8);
      assert.equal(d.stats.rolls,1);
      assert.ok(Math.abs(d.p.cd.roll-(.76-duration*tick))<1e-8);
    }
  });
}

test('held directions launch immediately and a spot dodge still requires J for Rings',()=>{
  const d=new Duel(undefined,{retry:true});
  d.press('roll',-1,0);
  d.step(tick,0,-1);
  assert.deepEqual([d.p.x,d.p.y],[634,546]);
  const spot=new Duel(undefined,{retry:true});
  spot.press('roll',0,0,true);
  spot.hurt('beat');
  assert.equal(spot.p.hp,2);
});

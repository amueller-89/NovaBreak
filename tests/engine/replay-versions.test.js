'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Replay=require('../../engine/replay.js');
const Recording=require('../../engine/recording.js');
const current=require('../../tools/version.js')();
const {ids,compatible}=Replay.versions;
const root=path.join(__dirname,'../fixtures');
const files=fs.readdirSync(root,{recursive:true}).filter(file=>file.endsWith('.nbr'));
const tapes=files.map(file=>Recording.parse(fs.readFileSync(path.join(root,file),'utf8'),current));

test('every reviewed simulation has an original recording, including the current release',()=>{
  assert.equal(ids.at(-1),current);
  assert.deepEqual(new Set(tapes.map(t=>t.simulation)),new Set(ids));
});
test('reviewed builds read earlier recordings only, unknown builds can read only themselves',()=>{
  for(const [a,recorded] of ids.entries()){
    for(const [b,target] of ids.entries())assert.equal(compatible(recorded,target),a<=b);
    assert.equal(compatible('experiment',recorded),false);
    assert.equal(compatible(recorded,'experiment'),false);
  }
  assert.ok(compatible('experiment','experiment'));
  assert.equal(compatible('',''),false);
  assert.equal(compatible('experiment','other'),false);
  const old=tapes.find(t=>t.initial.mode);
  assert.throws(()=>Recording.parse(JSON.stringify({...old,simulation:ids[0]}),current),/invalid/);
});

for(const tape of tapes){
  test('verify, seek, take over and reimport '+tape.simulation,()=>{
    const r=new Replay(tape,current);
    const tick=Math.floor(tape.ticks*.7);
    r.seek(tick);
    assert.ok(r.scan(tape.ticks));
    const d=r.branch(tick);
    assert.equal(d.practice,true);
    d.press('parry');
    for(let i=0;i<120;i++)d.step(1/120);
    const copy=Recording.parse(JSON.stringify(d.timeline.tape(d)),current);
    assert.equal(copy.simulation,tape.simulation);
    assert.ok(new Replay(copy,current).ready);
  });
}

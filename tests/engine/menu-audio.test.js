'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../../engine/audio.js'),'utf8');
const tracks=vm.runInNewContext(source+'\n;[Track,StageTrack]');

test('menu hover and confirmation use reduced gain while combat cues keep their level',()=>{
  for(const Track of tracks){
    const track=new Track({},0),tones=[];
    track.tone=(...args)=>tones.push(args);
    track.effect('select');
    track.effect('confirm');
    track.effect('roll');
    assert.deepEqual(tones,[
      [590,890,.09,.112,'triangle'],
      [523,1046,.22,.14,'square'],
      [370,34,.34,.19,'triangle']
    ]);
  }
});

'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const ScreenMusic=require('../../engine/screen-music.js');

function setup(t){
  const before=global.document;
  global.document={hidden:false};
  t.after(()=>{if(before)global.document=before;else delete global.document});
  const voices=[];
  const ctx={
    currentTime:10,
    createGain(){
      const ramps=[];
      return {connect:node=>node,gain:{
        ramps,setValueAtTime(value,time){ramps.push([value,time])},
        linearRampToValueAtTime(value,time){ramps.push([value,time])},
        setTargetAtTime(value){this.value=value},cancelScheduledValues(){}
      }};
    },
    createBufferSource(){
      const source={connect:node=>node,start(time,offset){this.time=time;this.offset=offset},stop(time){this.stopTime=time}};
      voices.push(source);
      return source;
    }
  };
  const config={sound:true,music:true};
  const music=new ScreenMusic({ctx,config,out:{}});
  music.load=async key=>({duration:key==='title'?160/3:48});
  return {music,ctx,voices,config};
}

test('Burn Vector starts immediately with a soft two-beat pickup, then loops uninterrupted',async t=>{
  const {music,voices}=setup(t);
  music.set('title');
  await Promise.resolve();
  const {source,gain}=music.voice;
  assert.equal(source.time,10);
  assert.equal(source.offset,52.5);
  assert.equal(source.loop,true);
  const ramp=gain.gain.ramps;
  assert.deepEqual(ramp[0],[0,10]);
  assert.deepEqual(ramp.at(-1),[.56,10+2*60/144]);
  assert.equal(ramp[40][0],.28);
  music.set('title');
  assert.equal(voices.length,1);
});

test('Blue Hour II waits from the loss screen, eases in for two seconds and cancels on retry',async t=>{
  const {music,ctx,config}=setup(t);
  music.set('loss',1.5);
  ctx.currentTime+=.4;
  await Promise.resolve();
  const {source,gain,level}=music.voice;
  assert.equal(source.time,11.5);
  assert.equal(source.offset,0);
  assert.deepEqual(gain.gain.ramps[0],[0,11.5]);
  assert.deepEqual(gain.gain.ramps.at(-1),[.44,13.5]);
  music.toggleLoss();
  assert.equal(level.gain.value,0);
  assert.deepEqual(config,{sound:true,music:true});
  music.set(null);
  assert.equal(source.stopTime,ctx.currentTime);
  assert.equal(music.voice,null);
  music.set('title');
  await Promise.resolve();
  assert.equal(music.voice.level.gain.value,1);
});

test('Solar Crown II waits one second from the final frame and continues into results',async t=>{
  const {music,ctx,voices}=setup(t);
  music.set('victory',1);
  ctx.currentTime+=.25;
  music.set('victory');
  await Promise.resolve();
  const {source,gain}=music.voice;
  assert.equal(source.time,11);
  assert.equal(source.offset,0);
  assert.ok(source.loop);
  assert.deepEqual(gain.gain.ramps,[[0,11],[.52,11.13]]);
  ctx.currentTime=12;
  music.set('victory');
  assert.equal(voices.length,1);
  assert.equal(music.voice.source,source);
});

test('retry cancels a pending victory cue, even after an early advance',async t=>{
  const {music,ctx}=setup(t);
  music.set('victory',1);
  await Promise.resolve();
  const {source}=music.voice;
  ctx.currentTime+=.3;
  music.set('victory');
  music.set(null);
  assert.equal(source.stopTime,ctx.currentTime);
  assert.equal(music.voice,null);
});

test('leaving a menu during decoding prevents stale audio',async t=>{
  const {music,voices}=setup(t);
  music.set('title');
  music.set(null);
  await Promise.resolve();
  assert.equal(voices.length,0);
});

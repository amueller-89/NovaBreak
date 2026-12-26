'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {BOSS_FOLDERS,BOSSES}=require('../../engine/registry.js');
const read=file=>fs.readFileSync(path.resolve(__dirname,'../..',file),'utf8');
const scripts=Array.from(read('index.html').matchAll(/<script src="([^"?]+\.js)\?v=\w+"><\/script>/g),m=>m[1]);

// Run the actual classic scripts in page order. Only path construction needs
// browser stand-ins before the menu and canvas are initialized by game.js.
function load(folder){
  const page=vm.createContext({Path2D:class{rect(){}addPath(){}},DOMMatrix:class{}});
  for(const file of scripts){
    if(file==='game.js')break;
    if(folder&&file.startsWith('bosses/')&&!file.startsWith('bosses/'+folder+'/'))continue;
    vm.runInContext(read(file),page,{filename:file});
  }
  return expression=>vm.runInContext(expression,page);
}
test('classic scripts register the same complete roster in browser and Node order',()=>{
  assert.equal(scripts.at(-1),'game.js');
  const run=load();
  const ids=Object.keys(BOSSES);
  assert.deepEqual(Array.from(run('Object.keys(BOSSES)')),ids);
  assert.equal(ids.length,BOSS_FOLDERS.length);
  const assets=new Map();
  for(const boss of Object.values(BOSSES)){
    assert.ok(boss.titleAt<boss.holdAt&&boss.holdAt<boss.entrance);
    assert.equal(boss.plate(0),boss.name.toUpperCase());
    assert.equal(boss.plate(1),boss.second);
    for(const [key,file] of Object.entries(boss.art)){
      if(assets.has(key))assert.equal(assets.get(key),file);
      assets.set(key,file);
      assert.ok(fs.existsSync(path.resolve(__dirname,'../../assets',file+'.png')));
    }
  }
});
test('replay restart respects mode, unlocks, custom profiles and developer mode',()=>{
  const run=load();
  run(`
    const progress=Object.assign(Object.create(Progression.prototype),{
      roster:['oni','vesper'],count:1,storyCount:2
    });
    const initial={boss:'oni'};
    branchPoint={reader:{tape:{initial}},tick:120};
  `);
  assert.equal(run('replayRestartMode()'),'standard');
  assert.equal(run("initial.mode='standard';initial.boss='vesper';replayRestartMode()"),'practice');
  assert.equal(run("initial.mode='story';replayRestartMode()"),'story');
  assert.equal(run("initial.boss='oni';delete initial.mode;initial.pattern={};replayRestartMode()"),'practice');
  assert.equal(run("delete initial.pattern;developer=true;replayRestartMode()"),'practice');
});
test('hit sprites survive retries and a late image load cannot replace the next boss',()=>{
  const run=load();
  run(`
    const draws=[];
    const document={createElement:()=>({getContext:()=>({
      filter:'none',drawImage(image){draws.push([image,this.filter])}
    })})};
    const bank=Object.create(ArtBank.prototype);
    bank.load=()=>{};
    let ready;
    bank.boss={naturalWidth:1312,naturalHeight:1199,addEventListener:(type,fn)=>{ready=fn}};
    bank.vesper={complete:true,naturalWidth:1672,naturalHeight:941};
    bank.prepare(BOSSES.oni);
    const first=bank.hit;
  `);
  assert.ok(run('first.image===bank.boss'));
  run('bank.prepare(BOSSES.vesper);const second=bank.hit;bank.prepare(BOSSES.vesper);ready()');
  assert.ok(run('bank.hit===second&&second.image.width===1672&&first.image.width===1312'));
  assert.equal(run('draws.length'),2);
  assert.equal(run('draws[0][1]'),'brightness(1.9)');
  assert.equal(run('draws[1][1]'),'brightness(2)');
});
test('Dust Devil follows the Redline entrance, Crossings, Switchback and wreck',()=>{
  const run=load('redline');
  run(`
    const Rail=BOSSES.redline.Track;
    const d=new Duel(undefined,{boss:'redline'});
    const pos=()=>Math.round(Rail.position(d)*120);
    const step=n=>{for(let i=0;i<n;i++)d.step(RULES.step)};
  `);
  assert.equal(run('pos()'),0);
  assert.equal(run('step(300);d.releaseNameplate();pos()'),666);
  assert.equal(run('d.phaseStart(0,null,true);pos()'),780);
  assert.equal(run('d.setInfiniteHealth(true);step(600);pos()'),1380);
  assert.equal(run('d.phaseBreak();pos()'),852);
  assert.equal(run('step(408);pos()'),1260);
  assert.equal(run('d.finish();pos()'),4500);
});
test('Redline adds the fakeout whistle only with developer tuning enabled',()=>{
  const run=load('redline');
  run(`
    const track=Object.create(BOSSES.redline.Track.prototype);
    track.config={};
    let whistles=0;
    track.whistle=()=>whistles++;
    track.hiss=()=>{};
    const cue=name=>track.cue(name,{lane:0},0,()=>{},()=>{});
  `);
  assert.equal(run("developer=true;cue('railSwitch');whistles"),0);
  assert.equal(run("track.config.redlineWhistle=true;cue('railSweep');whistles"),0);
  assert.equal(run("cue('railSwitch');whistles"),1);
  assert.equal(run("developer=false;cue('railSwitch');whistles"),1);
});
test('Redline loops the song in time and stops it on pause, mute or a custom score',()=>{
  const run=load('redline');
  run(`
    const Rail=BOSSES.redline.Track;
    const starts=[],stops=[];
    const ctx={currentTime:0,
      createGain:()=>({connect(){},gain:{setTargetAtTime(){},setValueAtTime(){}}}),
      createBufferSource:()=>({playbackRate:{},connect:g=>g,
        start:(t,offset)=>starts.push(offset),stop:t=>stops.push(t)})};
    Rail.music={};
    const mixer={ctx,rate:1,active:true,config:{sound:true,music:true}};
    const t=new Rail(mixer,0);
    const d={state:'fight',phase:0,stage:{tick:0},mode:'standard',pattern:{}};
    t.sync(d);
  `);
  assert.equal(run('starts[0]'),6.5);
  assert.equal(run('t.player.source.loopEnd-t.player.source.loopStart'),20);
  assert.equal(run('ctx.currentTime=45;d.stage.tick=45*120;t.sync(d);starts.length'),1);
  assert.equal(run('mixer.active=false;t.volume();stops.length'),1);
  assert.equal(run('mixer.active=true;t.resumeAt(d);starts.at(-1)'),31.5);
  assert.equal(run('mixer.rate=.5;t.sync(d);t.player.source.playbackRate.value'),.5);
  assert.equal(run('mixer.config.music=false;t.sync(d);t.player'),null);
  assert.equal(run('mixer.config.music=true;delete d.mode;t.sync(d);t.player'),null);
});
test('Vesper keeps background bells out of the retry lead-in and restores them after the duet',()=>{
  const run=load('vesper');
  run(`
    const track=new BOSSES.vesper.Track({},0);
    const notes=[];
    track.voice=hz=>notes.push(hz);
    track.beatAt(3,.75);
  `);
  assert.equal(run('notes.length'),0);
  assert.equal(run("track.observe('duet',{});track.beatAt(3,.75);notes.length"),3);
  assert.equal(run('track.resumeAt({index:0,loop:0});track.beatAt(3,.75);notes.length'),3);
});
test('Vesper gives the upbeat with her forewings and settles both pairs on count one',()=>{
  const run=load('vesper');
  assert.equal(run('vesperFocus(0)'),0);
  assert.ok(run('vesperFocus(.1)>0 && vesperFocus(.1)<1'));
  assert.equal(run('vesperFocus(.15)'),1);
  assert.ok(run('vesperFocus(.15,.228,.255)<vesperFocus(.15)'));
  assert.equal(run('vesperFocus(.26)'),1);
  assert.ok(run('vesperFocus(.32)>0 && vesperFocus(.32)<1'));
  assert.equal(run('vesperFocus(VESPER_CALL)'),0);
  assert.equal(run('vesperFocus(VESPER_ECHO)'),0);
});
test('Vesper cues each Call with a low rising hum and saves the bells for the notes',()=>{
  const run=load('vesper');
  run(`
    const track=new BOSSES.vesper.Track({config:{music:false}},0);
    track.ctx={currentTime:3};
    track.duck={gain:{setValueAtTime(){},linearRampToValueAtTime(){}}};
    const hums=[],wings=[],bells=[];
    track.hum=(...args)=>hums.push(args);
    track.wingRush=(time,side)=>wings.push(side);
    track.voice=hz=>bells.push(hz);
    track.effect('duet',{side:1});
  `);
  assert.equal(run('bells.length'),0);
  assert.equal(run('wings.join()'),'-1,1');
  assert.equal(run('hums.length'),5);
  assert.ok(run('hums.every(([time,from,to,peak])=>time===3&&from<to&&to<225&&peak<VESPER_CALL)'));
  assert.equal(run("track.effect('chime',{side:1,key:'J',i:0});bells[0]"),587.33);
});
test('Vesper can hide the duet bar in developer practice independently of Rings and prompts',()=>{
  const run=load('vesper');
  run(`
    const d=new Duel(undefined,{boss:'vesper',practice:true,retry:true});
    for(let i=0;i<480;i++)d.step(RULES.step);
    const screen=Object.create(BOSSES.vesper.View.prototype);
    const draws=[];
    screen.config={hints:true};
    screen.rings=()=>draws.push('rings');
    screen.melody=()=>draws.push('bar');
    screen.box=()=>{};
    screen.text=()=>draws.push('prompt');
    const render=()=>{draws.length=0;screen.rhythm(d);return draws.join(' ')};
    developer=true;
  `);
  assert.equal(run('render()'),'rings bar prompt');
  assert.equal(run('screen.config.vesperDuetBar=false;render()'),'rings prompt');
  assert.equal(run('screen.config.hints=false;render()'),'rings');
  assert.equal(run('developer=false;render()'),'rings bar');
  assert.equal(run('developer=true;d.practice=false;render()'),'rings bar');
});
for(const folder of BOSS_FOLDERS){
  test(folder+' registers and starts without scripts from another boss',()=>{
    const run=load(folder);
    const id=require('../../bosses/'+folder+'/boss.js').id;
    assert.deepEqual(Array.from(run('Object.keys(BOSSES)')),[id]);
    run('const boss=Object.values(BOSSES)[0]');
    assert.ok(run('boss.View.prototype instanceof Arena && boss.Track.prototype instanceof Track'));
    run('const d=new Duel(undefined,{boss:boss.id,infiniteHealth:true})');
    run('for(let i=0;i<1800;i++)d.step(RULES.step)');
    assert.equal(run('d.state'),'fight');
    assert.equal(run('d.definition===boss'),true);
  });
}

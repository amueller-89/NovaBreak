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
test('Vesper can hide the duet bar in developer practice independently of Rings and prompts',()=>{
  const run=load('vesper');
  run(`
    const d=new Duel(undefined,{boss:'vesper',practice:true,retry:true});
    for(let i=0;i<360;i++)d.step(RULES.step);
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

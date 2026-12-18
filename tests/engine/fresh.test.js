'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const {Scoreboard,Progression,tally}=require('../../engine/scores.js');
const ReplayLibrary=require('../../dev/library.js');
const PatternLibrary=require('../../dev/pattern-library.js');
const source=fs.readFileSync(require.resolve('../../engine/storage.js'),'utf8');
const open=(search,environment={})=>vm.runInNewContext(source+'\ngameStorage',{location:{search},URLSearchParams,...environment});

test('fresh visits ignore existing saves and keep their own progress only until reload',()=>{
  const existing={localStorage:{getItem:()=> '1'},sessionStorage:{novaDev:'1'}};
  const page=()=>{
    const store=open('?fresh=1',existing);
    const roster=['oni','vesper'],boards=Scoreboard.forRoster(roster,store.local);
    return {store,board:boards.oni,progress:new Progression(roster,boards,store.local)};
  };
  const {store,board,progress}=page();
  assert.equal(store.session().novaDev,undefined);
  assert.equal(progress.count,1);
  progress.clear({state:'won',mode:'standard',boss:'oni'});
  assert.equal(progress.count,2);
  board.add(tally(60000,0,20),'AAA');
  board.load();
  assert.equal(board.rows.length,1);
  store.session().novaDev='0';
  assert.equal(existing.sessionStorage.novaDev,'1');
  const next=page();
  assert.equal(next.progress.count,1);
  assert.equal(next.board.rows.length,0);
  assert.equal(next.store.session().novaDev,undefined);
  for(const query of ['','?fresh=0','?verify=1']){
    const normal=open(query,existing);
    assert.equal(normal.local(),existing.localStorage);
    assert.equal(normal.session(),existing.sessionStorage);
  }
});

test('temporary libraries never open a database and can retain in-page work',async()=>{
  const options={temporary:true};
  const library=new ReplayLibrary(options);
  const editor=await new PatternLibrary().load(options);
  await library.add({ticks:12});
  assert.equal(library.rows.length,1);
  assert.equal(library.db,undefined);
  assert.equal(editor.db,undefined);
  assert.equal(await editor.write(),false);
  assert.equal((new ReplayLibrary(options)).rows.length,0);
});

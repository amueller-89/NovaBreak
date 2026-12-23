'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const GlobalScores=require('../../engine/global-scores.js');
const {Scoreboard,tally}=require('../../engine/scores.js');

function memory(){
  return {
    getItem(key){return this[key]??null},
    setItem(key,value){this[key]=value},
    removeItem(key){delete this[key]}
  };
}
const score={...tally(60000,1,7),build:'first',simulation:'old'};
test('local history retains the original versions after another save and reload',()=>{
  const storage=memory(),board=()=>new Scoreboard(()=>storage);
  board().add(score,'OLD');
  board().add({...score,build:'second',simulation:'new'},'NEW');
  assert.deepEqual(board().rows.map(r=>[r.build,r.simulation]),[['first','old'],['second','new']]);
});
test('a later save during upload drains without waiting for another reload',async t=>{
  const storage=memory(),posted=[];
  let finish;
  const done=new Promise(resolve=>finish=resolve);
  t.mock.method(global,'fetch',async(url,options)=>{
    posted.push(JSON.parse(options.body));
    return new Response(null,{status:204});
  });
  const client=new GlobalScores(()=>storage,()=>{if(posted.length===2)finish()});
  client.submit('oni','AAA',score);
  client.submit('oni','BBB',score);
  await done;
  assert.deepEqual(posted.map(row=>row.name),['AAA','BBB']);
  assert.equal(client.pending().length,0);
  assert.notEqual(posted[0].submission,posted[1].submission);
  assert.equal(posted[0].build,'first');
});
test('opt-out clears a bounded offline queue, persists, and never backfills old scores',async t=>{
  const storage=memory();
  let requests=0;
  t.mock.method(global,'fetch',async()=>{requests++;throw Error('offline')});
  const client=new GlobalScores(()=>storage,()=>{});
  for(let i=0;i<30;i++)client.submit('oni','AAA',score);
  assert.equal(client.pending().length,24);
  client.setSharing(false);
  assert.equal(client.pending().length,0);
  const reopened=new GlobalScores(()=>storage,()=>{});
  reopened.submit('oni','BBB',score);
  reopened.setSharing(true);
  await reopened.flush();
  assert.equal(requests,1);
});
test('unavailable storage and malformed service responses leave the game usable',async t=>{
  const client=new GlobalScores(()=>{throw Error('blocked')},()=>{});
  client.submit('oni','AAA',score);
  assert.equal(client.sharing,false);
  t.mock.method(global,'fetch',async()=>Response.json([{name:'<b>',ms:1,total:1,rank:'A',phase:null}]));
  assert.equal(await client.load('oni'),false);
  assert.equal(client.cache.size,0);
});

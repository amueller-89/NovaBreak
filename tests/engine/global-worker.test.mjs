import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from '../../leaderboard/worker.mjs';

function service(t){
  const db=new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../../leaderboard/schema.sql',import.meta.url),'utf8'));
  t.after(()=>db.close());
  const env={DB:{prepare(sql){
    const stmt=db.prepare(sql);
    return {
      run:()=>stmt.run(),
      bind:(...values)=>({run:()=>stmt.run(...values),all:()=>({results:stmt.all(...values)})})
    };
  }}};
  const call=(method,owner,boss,data)=>worker.fetch(new Request('https://test.invalid/v1/scores'+(boss?'/'+boss:''),{
    method,headers:{Authorization:'Bearer '+owner.repeat(64),Origin:'null'},body:JSON.stringify(data)
  }),env);
  const post=(owner,id,fields={},boss='oni')=>call('POST',owner,boss,{
    submission:String(id).padStart(32,'0'),build:'old',simulation:'sim',scoring:2,
    name:'ACE',phase:null,total:44000,rank:'A',ms:12345,hits:0,perfect:2,...fields
  });
  const read=async(boss='oni')=>(await call('GET','',boss)).json();
  return {call,post,read,db,prune:()=>worker.scheduled(null,env)};
}

test('global scores retain original points and grade across builds, private owners and duplicate initials',async t=>{
  const {post,read,call,db,prune}=service(t);
  assert.equal((await post('a',1)).status,204);
  await post('a',1,{total:99999});
  await post('a',2,{total:12000});
  await post('b',1,{total:55000,build:'new',simulation:'changed',scoring:4});
  await post('a',3,{name:'NEW'},'future-boss');
  const row={name:'ACE',total:44000,rank:'A',ms:12345,phase:null};
  assert.deepEqual(await read(),[{...row,total:55000},row]);
  assert.equal((await read('future-boss'))[0].name,'NEW');
  const all=()=>db.prepare('SELECT * FROM scores').all();
  assert.equal(all().length,4);
  assert.equal(all()[0].owner,all()[1].owner);
  assert.notEqual(all()[0].owner,all()[2].owner);
  assert.notEqual(all()[0].owner,'a'.repeat(64));
  db.exec("UPDATE scores SET created=unixepoch('now','-31 days')");
  await prune();
  assert.equal(all().length,3);
  assert.equal((await call('DELETE','a')).status,204);
  assert.equal((await read())[0].total,55000);
  assert.equal(all().length,1);
});
test('global top ten prioritizes clears, points, time, hits, perfects and original order',async t=>{
  const {post,read}=service(t);
  for(let i=0;i<11;i++)await post(i.toString(16),1,{phase:1,rank:null,total:50000+i});
  for(const [owner,name,fields] of [['a','AAA',{hits:2}],['b','BBB',{perfect:3}],['c','CCC',{}],
    ['d','DDD',{ms:1}],['e','EEE',{ms:2}],['f','FFF',{}]])await post(owner,2,{name,...fields});
  const rows=await read();
  assert.equal(rows.length,10);
  assert.deepEqual(rows.slice(0,6).map(r=>r.name),['DDD','EEE','BBB','CCC','FFF','AAA']);
  assert.equal(rows[6].total,50009);
});
test('only well-formed score rows reach storage, including requests from file pages',async t=>{
  const {call,post,read}=service(t);
  assert.equal((await call('OPTIONS','','oni')).headers.get('Access-Control-Allow-Origin'),'null');
  assert.equal((await call('DELETE','')).status,401);
  for(const data of [{name:'<b>'},{rank:'<x>'},{total:'100'},{ms:null}])
    assert.equal((await post('a',1,data)).status,400);
  assert.deepEqual(await read(),[]);
});

'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Library=require('../../dev/pattern-library.js');
const Release=require('../../dev/release.js');
const Patterns=require('../../engine/patterns.js');
const {BOSSES}=require('../../engine/registry.js');
const {TUNING}=require('../../engine/rules.js');
const build='0123456789abcdef',sim=require('../../tools/version.js')();
const encode=(profiles,tuning={})=>Release.encode(build,sim,profiles,tuning);

test('release snapshots only selected saved revisions and their weighted pools',()=>{
  const store=new Library(),profile=Patterns.original('oni');
  const [a,b]=profile.phases[0].slots;
  a.type='opening';
  a.phrase.types=b.phrase.types=a.type;
  b.phrase.weight=5;
  a.pool=structuredClone([a.phrase,b.phrase]);
  const first=store.save('profile','oni',0,profile);
  const row=store.save('profile','oni',0,{...first.data,name:'Selected'});
  store.save('profile','vesper',0,Patterns.original('vesper'));
  store.state.drafts.oni={name:'private'};
  const red=store.builtins('redline')[0],snapshot=structuredClone(store.state);
  const tuning={move:80,dodge:{deadair:0}};
  const file=JSON.parse(encode([row,red],tuning));
  assert.deepEqual(file,{format:'nova-release',version:1,build,simulation:sim,
    profiles:{oni:{revision:2,data:row.data},redline:{revision:0,data:red.data}},tuning});
  assert.equal(file.profiles.oni.data.phases[0].slots[0].pool[1].weight,5);
  assert.deepEqual(store.state,snapshot);
});

test('release profiles import as detached copies, retaining internal references and existing defaults',()=>{
  const store=new Library();
  const data=Patterns.original('vesper');
  data.phases[0].slots[1]=structuredClone(data.phases[0].slots[0]);
  const row=store.save('profile','vesper',0,data);
  store.state.defaults.vesper=row.data.id;
  const [copy]=store.parse(encode([row],{lives:9}));
  const [a,b]=copy.data.phases[0].slots;
  assert.equal(a.phrase.id,b.phrase.id);
  assert.notEqual(a.phrase.id,data.phases[0].slots[0].phrase.id);
  assert.notEqual(copy.data.id,row.data.id);
  assert.equal(copy.revision,1);
  assert.equal(store.current('vesper'),row);
  assert.equal(store.state.rows.length,1);
  assert.throws(()=>store.parse(encode([],{lives:3})),/noProfiles/);
});

test('every original can export without tuning, and tuning alone can specify any slider including explicit defaults',()=>{
  const store=new Library(),ids=Object.keys(BOSSES);
  const file=JSON.parse(encode(ids.map(b=>store.builtins(b)[0])));
  assert.deepEqual(file.tuning,{});
  assert.deepEqual(Object.keys(file.profiles),ids);
  assert.equal(store.parse(JSON.stringify(file)).length,ids.length);
  const values=Object.fromEntries(Object.entries(TUNING).map(([k,[base]])=>[k,base]));
  values.dodge=Object.fromEntries(ids.map(id=>[id,values.dodge]));
  const only=JSON.parse(encode([],values));
  assert.deepEqual(only.profiles,{});
  assert.deepEqual(only.tuning,values);
});

test('invalid or ambiguous release data fails before a file or import is accepted',()=>{
  const store=new Library(),row=store.builtins('oni')[0];
  for(const rows of [[],[row,row],[{...row,archived:true}],[{...row,incompatible:true}],[store.builtins('oni')[1]]]){
    assert.throws(()=>encode(rows),/invalid/);
  }
  for(const tuning of [{rate:1},{seed:2},{infiniteHealth:true},{lives:10},{lives:'3'},{roll:301},
    {dodge:15},{dodge:{}},{dodge:{other:50}},{dodge:{oni:-1}},{dodge:{oni:101}},{damage:Infinity}]){
    assert.throws(()=>encode([row],tuning),/invalid/);
  }
  const both=encode([row,store.builtins('vesper')[0]]);
  for(const change of [
    f=>f.format='unknown',f=>f.version=2,f=>f.build='bad',f=>f.simulation=null,
    f=>f.extra=true,f=>f.profiles.vesper.revision=-1,f=>f.profiles.vesper.old={},
    f=>f.profiles.vesper.data.boss='oni',f=>f.profiles.vesper.data.phases[0].slots=[]
  ]){
    const file=JSON.parse(both);change(file);
    assert.throws(()=>store.parse(JSON.stringify(file)));
    assert.deepEqual(store.state.rows,[]);
  }
});

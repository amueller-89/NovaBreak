'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=['../../engine/storage.js','../../dev/practice.js'].map(file=>fs.readFileSync(require.resolve(file),'utf8')).join('\n');
function boot(experimental,sessionStorage){
  const controls={};
  const page=vm.createContext({
    sessionStorage,document:{documentElement:{hasAttribute:name=>experimental&&name==='data-experimental'}},
    $:id=>controls[id]??={setAttribute(name,value){this[name]=value},blur(){}},PRACTICE:{},ui:'title',
    audioEngine:{unlock(){},effect(){}}
  });
  vm.runInContext(source+'\nsetupPractice()',page);
  return {
    enabled(){
      const active=!controls.devBadge.hidden;
      assert.equal(controls.hilt['aria-pressed'],String(active));
      return active;
    },
    toggle:()=>controls.hilt.onclick()
  };
}
test('experimental builds default to developer mode without changing regular sessions',()=>{
  const storage={novaDev:'0'};
  const preview=boot(true,storage);
  assert.ok(preview.enabled());
  assert.equal(storage.novaDev,'0');
  preview.toggle();
  assert.ok(!preview.enabled());
  assert.ok(boot(true,storage).enabled());
  const regular=boot(false,storage);
  assert.ok(!regular.enabled());
  regular.toggle();
  assert.ok(boot(false,storage).enabled());
  boot(true,storage).toggle();
  assert.equal(storage.novaDev,'1');
  assert.ok(boot(true,undefined).enabled());
  assert.ok(!boot(false,undefined).enabled());
});

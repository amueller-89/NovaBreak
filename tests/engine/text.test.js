'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {formatText,htmlText,manualIntroHTML}=require('../../engine/text.js');
const {BOSSES}=require('../../engine/registry.js');
const {TUNING}=require('../../engine/rules.js');

function read(file,name){
  const filename=path.resolve(__dirname,'../../text',file+'.js');
  return vm.runInNewContext(fs.readFileSync(filename,'utf8')+'\n'+name,{}, {filename});
}
test('edited copy stays literal in menus and templates only substitute once',()=>{
  const edited={hint:'J < K & "L"',list:["Pilot's {boss}"]};
  const escaped=htmlText(edited);
  assert.equal(escaped.hint,'J &lt; K &amp; &quot;L&quot;');
  assert.equal(edited.hint,'J < K & "L"');
  assert.equal(formatText(escaped.list[0],{boss:'{boss} $&'}),"Pilot's {boss} $&");
  assert.throws(()=>formatText('{typo}',{}),/typo/);
});
test('the manual skips omitted warnings and phase tips without losing the remaining lines',()=>{
  const manual=htmlText({opening:'Return.',healing:'Heal.',infiniteHealth:'Practice.',
    tips:{general:'Move.',vesper:['Echo.']}});
  const fight={boss:'vesper',phase:1};
  assert.equal(manualIntroHTML(manual,null),'Return. Heal. Move.');
  assert.equal(manualIntroHTML(manual,{...fight,phase:0}),'Return. Heal. Echo.');
  assert.equal(manualIntroHTML(manual,fight),'Return. Heal.');
  manual.warning='Watch out.';
  assert.equal(manualIntroHTML(manual,fight),'Return. <strong>Watch out.</strong> Heal.');
  assert.equal(manualIntroHTML(manual,{...fight,infiniteHealth:true}),'Return. Practice.');
});
test('editable text covers controls, tuning, scores and boss nameplates',()=>{
  const guide=read('how-to-play','MANUAL'),hud=read('combat','HUD');
  const results=read('results','RESULTS'),practice=read('practice','PRACTICE');
  const bosses=read('bosses','BOSS_TEXT');
  for(const name of ['roll','parry','redirect','vault']){
    for(const text of [guide[name].key,guide[name].name,guide[name].description,
      hud.keys[name],hud.actions[name],hud.touch[name]])assert.equal(typeof text,'string',name);
  }
  for(const key in TUNING)assert.equal(typeof practice.sliders[key],'string',key);
  assert.match(results.startingLetters,/^[A-Z]{3}$/);
  assert.equal(results.stats.length,4);
  assert.equal(results.columns.length,5);
  for(const id in BOSSES){
    assert.equal(BOSSES[id].name,bosses[id].name);
    assert.equal(typeof bosses[id].subtitle,'string');
    assert.equal(BOSSES[id].defeated,formatText(bosses.defeated,{boss:bosses[id].name}));
  }
});

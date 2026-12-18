'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {formatText,htmlText,manualRowsHTML,scoreIconsHTML}=require('../../engine/text.js');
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
test('mode tips stay separate from the two short mode labels',()=>{
  const {modes,modeTips}=htmlText(read('menus','MENUS'));
  assert.deepEqual(modes,{standard:'Standard',story:'Story Mode'});
  assert.deepEqual(modeTips,{standard:'The intended experience',story:'A more forgiving experience'});
});
test('score buttons identify the selected boss and conceal all locked names and artwork',()=>{
  const roster=['oni','vesper','redline','deadair'];
  const menu=htmlText(read('menus','MENUS'));
  const icons=scoreIconsHTML(roster,'vesper',{has:id=>roster.indexOf(id)<2},BOSSES,menu);
  assert.equal(icons.match(/<button/g).length,4);
  assert.equal(icons.match(/<svg/g).length,2);
  assert.equal(icons.match(/>\?<\/button>/g).length,2);
  assert.match(icons,/board\/vesper" aria-pressed="true"/);
  assert.doesNotMatch(icons,/redline|dead ?air/i);
});

test('How to Play shows just five controls with input-specific movement',()=>{
  const manual=htmlText(read('how-to-play','MANUAL'));
  const keys=manualRowsHTML(manual,false),touch=manualRowsHTML(manual,true);
  for(const rows of [keys,touch]){
    assert.equal(rows.match(/class="row"/g).length,5);
    assert.ok(rows.replace(/<[^>]+>/g,' ').trim().split(/\s+/).length<=55);
  }
  assert.equal(keys.match(/<kbd>/g).length,5);
  assert.ok(keys.includes(manual.move.description));
  assert.ok(touch.includes(manual.move.touch));
  assert.doesNotMatch(touch,/<kbd>|WASD|arrow keys/);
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

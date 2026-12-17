'use strict';
const assert=require('node:assert/strict');
const browserCheck=require('./browser.js');
const modes=process.argv.slice(2);
browserCheck(modes.length?modes:['source','offline'],async(page,mode,dir)=>{
  page.setDefaultTimeout(4500);
  const cmd=name=>page.locator('[data-cmd="'+name+'"]:visible').click();
  const press=key=>page.keyboard.press(key);
  const slider=page.locator('input[data-key="lives"]');
  const screenshot=name=>page.screenshot({path:dir+'/'+mode+'-'+name+'.png'});
  const frames=n=>page.evaluate(n=>{for(let i=0;i<n;i++)nextFrame(prev+17)},n);
  await page.locator('#hilt').click();
  await cmd('settings');
  await cmd('tuning');
  assert.equal(await slider.inputValue(),'3');
  await slider.press('End');
  assert.equal(await slider.inputValue(),'9');
  assert.equal(await slider.evaluate(el=>el.previousElementSibling.value.trim()),'9');
  await screenshot('tune');
  await page.reload();
  await cmd('start');await cmd('play/oni/0');
  await frames(175);
  await press('Enter');await frames(130);
  assert.equal(await page.evaluate(()=>duel.state),'fight');
  assert.deepEqual(await page.evaluate(()=>[duel.practice,duel.p.hp,duel.tuning.lives]),[true,9,9]);
  await screenshot('nine');
  await press('t');
  await slider.press('Home');
  await slider.press('ArrowRight');await slider.press('ArrowRight');
  await press('Escape');
  await frames(3);
  assert.equal(await page.evaluate(()=>duel.p.hp),3);
  await screenshot('three');
  await press('Escape');await cmd('review');
  await page.locator('#watchBack').waitFor();
  assert.equal(await page.evaluate(()=>review.reader.duel.p.hp),3);
  await page.evaluate(()=>seekReview(0));
  assert.equal(await page.evaluate(()=>review.reader.duel.p.hp),9);
  await page.locator('#watchBack').click();
  await cmd('title');await page.locator('#hilt').click();
  await cmd('start');await cmd('mode/story');await cmd('play/oni/0');
  assert.deepEqual(await page.evaluate(()=>[duel.practice,duel.p.hp]),[false,3]);
  // Use the real ranked fight and save flow in the disposable browser.
  await page.evaluate(({inputs,steps})=>{
    let n=0,x=0,y=0;
    for(let i=0;i<steps;i++){
      if(inputs[n]?.[0]===i){
        const [,a,b,action]=inputs[n++];x=a;y=b;
        if(action)duel.act(action);
      }
      duel.step(RULES.step,x,y);
    }
    for(let i=0;i<24;i++)nextFrame(prev+72);
  },require('../tests/fixtures/oni.json'));
  await press('Enter');
  assert.equal(await page.locator('.breakdown .penalty').textContent(),'−20,000');
  await screenshot('result');
  await cmd('save');
  await screenshot('board');
  await page.reload();
  await cmd('scores');await cmd('swapMode');
  assert.equal(await page.evaluate(()=>board.rows[0].total),require('../tests/fixtures/oni.json').expected.score.total);
  await page.setViewportSize({width:375,height:720});
  await screenshot('mobile-board');
  await page.setViewportSize({width:1280,height:720});
  await press('Escape');await page.locator('#hilt').click();
  await cmd('settings');await cmd('tuning');await cmd('defaults');
  assert.equal(await slider.inputValue(),'3');
  console.log(mode,'practice lives, persisted value, live adjustment, rewind, ranked isolation and reset OK');
}).catch(e=>{console.error(e);process.exitCode=1});

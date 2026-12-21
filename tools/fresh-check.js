'use strict';
const assert=require('node:assert/strict');
const browserCheck=require('./browser.js');
const Timeline=require('../engine/timeline.js');
const {playPublic}=require('../tests/pilot.js');
const targets=process.argv.slice(2);
browserCheck(targets.length?targets:['source','offline'],async(page,mode)=>{
  const regular=page.url(),fresh=new URL(regular);
  fresh.search='?fresh=1';
  const cmd=name=>page.locator('[data-cmd="'+name+'"]:visible').click();
  const state=()=>page.evaluate(async()=>{
    await Promise.all([library.ready,editor.ready]);
    return [config.hints,config.scanlines,developer,rate,progress.count,progress.storyCount,
      boards.oni.rows.map(r=>r.name),library.rows.length,Object.keys(editor.store.state.drafts)];
  });
  const clean=[true,true,false,1,1,1,[],0,[]];
  const saved=[false,false,true,.5,2,2,['OLD'],1,['test']];
  const build=await page.evaluate(()=>NOVA_BUILD);
  // Seed the normal profile in the isolated test browser, including both databases.
  await page.evaluate(async()=>{
    await Promise.all([library.ready,editor.ready]);
    config.hints=config.scanlines=false;
    options();developerMode(true);
    rate=.5;persistTuning();
    boards.oni.add(tally(68000,1,7),'OLD');
    await library.add({ticks:32});
    editor.store.state.drafts.test={};
    await editor.store.write();
  });
  await page.reload();
  assert.deepEqual(await state(),saved);
  // Count every access, including reads that leave the same data behind.
  await page.addInitScript(()=>{
    if(new URLSearchParams(location.search).get('fresh')!=='1')return;
    window.storageReads=[];
    for(const name of ['indexedDB','localStorage','sessionStorage']){
      const original=window[name];
      Object.defineProperty(window,name,{get(){storageReads.push(name);return original}});
    }
  });
  await page.goto(fresh.href);
  assert.equal(await page.evaluate(()=>NOVA_BUILD),build);
  assert.deepEqual(await state(),clean);
  await cmd('settings');
  await cmd('hints');await cmd('scanlines');
  await page.keyboard.press('Escape');
  await cmd('start');await cmd('leaveDojo');
  assert.equal(await page.locator('.opponent.locked').count(),3);
  assert.equal(await page.locator('.phases button').count(),0);
  await page.evaluate(()=>{
    const random=crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues=array=>array.length===1?array.fill(0):random(array);
  });
  await cmd('play/oni/0');
  const log=new Timeline({record:true,build:'pilot'});
  const pilot=playPublic('oni','standard',log);
  await page.evaluate(({commands,steps})=>{
    let n=0,x=0,y=0;
    for(let i=0;i<steps;i++){
      while(commands[n]?.[0]===i){
        const [,key,a,b]=commands[n++];
        if(key==='move'){x=a;y=b}else duel.act(a);
      }
      duel.step(RULES.step,x,y);
    }
    for(let i=0;i<32;i++)nextFrame(prev+72);
  },{commands:log.commands,steps:pilot.tick});
  await page.keyboard.press('Enter');
  await cmd('save');
  assert.ok(await page.evaluate(()=>board.rows.length===1&&progress.count===2&&library.rows.length===1));
  await page.keyboard.press('Escape');await cmd('title');
  await page.locator('#hilt').click();
  await page.evaluate(async()=>{
    rate=.25;persistTuning();
    editor.store.state.drafts.other={};
    await editor.store.write();
  });
  assert.deepEqual(await page.evaluate(()=>storageReads),[]);
  await page.reload();
  assert.deepEqual(await state(),clean);
  assert.deepEqual(await page.evaluate(()=>storageReads),[]);
  await page.goto(regular);
  assert.deepEqual(await state(),saved);
  console.log(mode,'fresh defaults, no browser storage access, Standard clear, reload and original profile OK');
}).catch(error=>{console.error(error);process.exitCode=1});

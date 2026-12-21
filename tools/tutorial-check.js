'use strict';
const assert=require('node:assert/strict');
const browserCheck=require('./browser.js');
const targets=process.argv.slice(2);
browserCheck(targets.length?targets:['source','offline'],async(page,mode,dir)=>{
  page.setDefaultTimeout(4500);
  page.on('pageerror',console.error);
  const press=key=>page.keyboard.press(key);
  const button=cmd=>page.locator('[data-cmd="'+cmd+'"]:visible');
  const read=fn=>page.evaluate(fn);
  const snap=name=>page.screenshot({path:dir+'/'+mode+'-'+name+'.png'});
  const advance=to=>page.evaluate(to=>{
    for(let i=0;i<200&&ui==='fight'&&duel.tick<to&&!duel.outcome;i++){
      nextFrame(prev+Math.min(75,(to-duel.tick)*1000/120+.01));
    }
  },to);
  const finish=()=>page.evaluate(()=>{
    for(let i=0;i<140&&ui==='fight';i++)nextFrame(prev+70);
    return [ui,run.lesson,run.failure];
  });
  const rememberMusic=async()=>{
    await page.waitForFunction(()=>!!screenMusic.voice,null,{polling:25});
    await read(()=>{window.menuSource=screenMusic.voice.source});
  };
  const continuous=async()=>assert.ok(await read(()=>!audioEngine.active&&
    screenMusic.current===jukebox.key&&screenMusic.voice?.source===menuSource));
  await rememberMusic();
  await press('Enter');
  assert.equal(await read(()=>ui),'lesson');
  await read(async()=>{
    await Promise.all([document.fonts.ready,art.mentor.decode(),art.pilot.decode(),art.dojo.decode()]);
    nextFrame(prev+30);
  });
  await page.waitForTimeout(200);
  await snap('intro');
  await press('Enter');
  await advance(123);
  await continuous();
  await snap('dojo');
  await press('Escape');
  assert.equal(await read(()=>ui),'pause');
  await press('r');
  assert.deepEqual(await finish(),['lesson',0,'hit']);
  await continuous();
  await snap('retry');
  assert.equal(await button('drill').textContent(),'Retry');
  await press('Enter');
  assert.deepEqual(await read(()=>[ui,duel.lesson,duel.tick]),['fight','orbs',0]);
  await press('Escape');
  await button('leaveDojo').click();
  await continuous();
  await snap('select');
  await page.reload();
  await rememberMusic();
  await press('Enter');
  assert.equal(await read(()=>ui),'bosses');
  await press('ArrowLeft');await press('ArrowUp');await press('Enter');
  assert.equal(await read(()=>ui),'lesson');
  await page.setViewportSize({width:740,height:360});
  await page.touchscreen.tap(60,100);
  await snap('landscape');
  assert.match(await page.locator('#lessonHint').textContent(),/Parry/);
  await page.setViewportSize({width:375,height:720});
  await snap('portrait');
  await button('drill').tap();
  await advance(158);await page.locator('[data-action=parry]').tap();
  await advance(180);
  assert.equal(await read(()=>duel.stats.parries),1);
  await page.setViewportSize({width:1280,height:720});
  await press('Escape');await button('leaveDojo').click();
  await button('tutorial').click();
  const rings=[158,210,265,350,375];
  const taps=[[158,280,365],[158,280,365],[138,180,222],rings,rings,[192],[205],[180,296,414],[100]];
  for(const [index,ticks] of taps.entries()){
    await read(()=>{for(let i=0;i<6;i++)nextFrame(prev+60)});
    await snap('card-'+index);
    await press('Enter');
    await continuous();
    for(const tick of ticks){
      if(index===1&&tick===365){
        await advance(310);await page.keyboard.down('d');await advance(334);await page.keyboard.up('d');
      }
      await advance(tick);
      if(tick===ticks[0])await snap('fight-'+index);
      if(index===8)await page.keyboard.down('d');
      await press(index===8?'Space':index===5||tick===414?'k':index===6||index===7?'l':'j');
      if(index===8)await page.keyboard.up('d');
    }
    const result=await finish();
    await continuous();
    if(index===8)assert.equal(result[0],'bosses');
    else assert.deepEqual(result,['lesson',index+1,null],mode+' drill '+index);
  }
  assert.deepEqual(await read(()=>[progress.count,progress.storyCount,library.rows.length,attempt,boards.oni.rows.length]),[1,1,0,0,0]);
  await press('Enter');
  assert.deepEqual(await read(()=>[ui,duel.mode,duel.practice]),['fight','standard',false]);
  assert.ok(await read(()=>audioEngine.active&&screenMusic.target===null));
  console.log(mode,'continuous menu music, first visit, failure, pause, touch, menu return and nine lessons OK');
},{hasTouch:true}).catch(e=>{console.error(e);process.exitCode=1});

'use strict';
const assert=require('node:assert/strict');
const browserCheck=require('./browser.js');
const modes=process.argv.slice(2);
browserCheck(modes.length?modes:['source','offline','experimental'],async(page,mode,dir)=>{
  page.setDefaultTimeout(5000);
  page.on('pageerror',console.error);
  const cmd=command=>page.locator('[data-cmd="'+command+'"]:visible').click();
  const snap=id=>page.screenshot({path:dir+'/'+mode+'-'+id+'.png'});
  const press=key=>page.keyboard.press(key);
  const showTracks=()=>page.locator('#musicToggle').click();
  const dev=async on=>{if(await page.evaluate(()=>developer)!==on)await page.locator('#hilt').click()};
  assert.equal(await page.locator('#musicToggle').isVisible(),mode==='experimental');
  await dev(true);
  await showTracks();
  await snap('tracks');
  await page.setViewportSize({width:740,height:360});
  await page.locator('#musicList button').last().tap();
  assert.equal(await page.evaluate(()=>screenMusic.target),'volt');
  await page.setViewportSize({width:1280,height:720});
  await showTracks();
  const tracks=await page.evaluate(()=>jukebox.keys);
  assert.equal(tracks.length,9);
  await page.evaluate(()=>{
    const c=audioEngine.ctx;
    window.analyser=c.createAnalyser();
    audioEngine.out.connect(analyser);
  });
  for(const [i,key] of tracks.entries()){
    if(i)await showTracks();
    await page.locator('#musicList button').nth(i).click();
    await page.waitForFunction(k=>screenMusic.current===k&&!!screenMusic.voice,key,{polling:25});
    // Wait out the previous track's fade and measure before the muted sink.
    await page.waitForTimeout(500);
    await page.waitForFunction(()=>{
      const buf=new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(buf);
      return buf.some(x=>Math.abs(x)>.002);
    },null,{polling:40});
  }
  await page.reload();
  await dev(true);
  assert.equal(await page.evaluate(()=>screenMusic.target),'volt');
  await page.locator('#sfx').click();
  assert.equal(await page.evaluate(()=>screenMusic.current),null);
  await page.locator('#sfx').click();
  await showTracks();await press('ArrowDown');await press('Enter');
  assert.equal(await page.evaluate(()=>screenMusic.current),'title');
  const connect=()=>page.evaluate(()=>{
    window.mockPad={index:0,connected:true,mapping:'standard',axes:[0,0],
      buttons:Array.from({length:17},()=>({pressed:false}))};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[mockPad]});
  });
  await connect();
  const pad=i=>page.evaluate(i=>{
    mockPad.buttons[i].pressed=true;nextFrame(prev+16);
    mockPad.buttons[i].pressed=false;nextFrame(prev+16);
  },i);
  await pad(3);await pad(13);await pad(0);
  assert.equal(await page.evaluate(()=>screenMusic.target),'menuVictory');
  await dev(false);
  assert.ok(await page.locator('#musicToggle').isHidden());
  assert.equal(await page.evaluate(()=>screenMusic.target),'title');
  const loss=async()=>{
    await page.evaluate(()=>{
      if(ui==='title')begin({boss:'oni',mode:'standard'},true);
      for(let i=0;i<12000&&duel.state!=='lost';i++)duel.step(RULES.step);
      for(let i=0;i<18;i++)nextFrame(prev+72);
    });
    assert.deepEqual(await page.evaluate(()=>[ui,choices[selected].dataset.cmd,result.scoring]),['lost','retry',3]);
  };
  await loss();
  await snap('lost');
  await press('Space');
  assert.deepEqual(await page.evaluate(()=>[ui,board.rows.length]),['fight',0]);
  await loss();
  await cmd('record');
  await page.keyboard.type('XYZ');
  await snap('entry');
  await press('Enter');
  assert.deepEqual(await page.evaluate(()=>[ui,saved.name,progress.count]),['scores','XYZ',1]);
  await snap('board');
  await page.reload();
  await dev(false);
  assert.deepEqual(await page.evaluate(()=>[board.rows[0].name,progress.count,progress.finished]),['XYZ',1,false]);
  await loss();
  await page.evaluate(()=>{
    // Show an improved run against the zero-damage attempt already saved.
    duel.b.hp=Math.floor(duel.b.max/2);
    result=scoreRun(duel);
    show('lost');
  });
  assert.equal(await page.locator('[data-cmd=record] small').textContent(),'New best');
  await page.setViewportSize({width:375,height:720});
  await page.waitForTimeout(200);
  await snap('new-best');
  const offer=page.locator('[data-cmd=record]');
  assert.ok(await offer.evaluate(b=>{
    // The skewed border extends beyond the button. Check the actual labels.
    const text=document.createRange();
    text.selectNodeContents(b.querySelector('svg').nextSibling);
    const best=b.querySelector('small').getBoundingClientRect();
    return text.getBoundingClientRect().right<best.left&&best.right<=b.getBoundingClientRect().right;
  }));
  await page.locator('[data-cmd=record]').tap();
  assert.equal(await page.evaluate(()=>initials),'XYZ');
  await page.locator('[data-slot="0"][data-step="1"]').tap();
  await page.locator('[data-cmd=save]').tap();
  assert.equal(await page.evaluate(()=>saved.name),'YYZ');
  assert.equal(await page.evaluate(()=>board.rows[0].total),5000);
  await page.setViewportSize({width:1280,height:720});
  await page.reload();await dev(false);
  await loss();
  await connect();
  await pad(13);await pad(0);
  assert.equal(await page.evaluate(()=>initials),'YYZ');
  await pad(12);await pad(0);
  assert.equal(await page.evaluate(()=>saved.name),'ZYZ');
  await page.reload();await dev(false);
  await page.evaluate(()=>{begin({boss:'oni',mode:'standard'},true);result=tally(90000,0,1);show('won')});
  assert.equal(await page.evaluate(()=>initials),'ZYZ');
  console.log(mode,'nine audible tracks, gating, retry, keyboard, touch and Xbox initials, reload and unlock isolation OK');
},{hasTouch:true}).catch(e=>{console.error(e);process.exitCode=1});

'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const browserCheck=require('./browser.js');
const Replay=require('../engine/replay.js');
const Recording=require('../engine/recording.js');
const sim=require('./version.js')();
const modes=process.argv.slice(2);
const recordings=fs.readdirSync('tests/fixtures',{recursive:true})
  .filter(file=>file.endsWith('.nbr')).map(file=>fs.readFileSync('tests/fixtures/'+file,'utf8'));
const wins={};
browserCheck(modes.length?modes:['source','offline'],async(page,mode,dir)=>{
  page.on('pageerror',console.error);
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});
  page.setDefaultTimeout(4500);
  const verified=await page.evaluate(files=>files.map(text=>{
    const tape=Recording.parse(text,NOVA_SIM);
    const reader=new Replay(tape,NOVA_SIM);
    reader.seek(Math.floor(tape.ticks/2));
    reader.scan(tape.ticks);
    return tape.simulation;
  }),recordings);
  assert.deepEqual(new Set(verified),new Set(Replay.versions.ids));
  console.log(mode,verified.length,'recordings verified through seek');
  const click=selector=>page.locator(selector).click();
  const cmd=name=>click('[data-cmd="'+name+'"]:visible');
  const screenshot=name=>page.screenshot({path:dir+'/'+mode+'-'+name+'.png'});
  const watch=()=>page.waitForFunction(()=>!!review,null,{polling:40});
  const tick=()=>page.evaluate(()=>review.reader.duel.tick);
  const rankedRestart=async seed=>{
    assert.equal(await page.locator('#panel [data-cmd=restart]').textContent(),'Restart ranked');
    await cmd('restart');
    assert.deepEqual(await page.evaluate(()=>[ui,duel.mode,duel.phase,duel.tick,duel.practice,
      duel.inspection,branchPoint,duel.timeline.commands.length,duel.p.hp,duel.b.hp===duel.b.max]),
      ['fight','standard',0,0,false,false,null,0,3,true]);
    assert.notEqual(await page.evaluate(()=>duel.seed),seed);
  };
  const checkMarkers=async()=>{
    const positions=await page.evaluate(async()=>{
      await document.fonts.ready;
      const scrub=$('scrub'),start=scrub.value;
      const marks=[...document.querySelectorAll('.track i')];
      return [start,0,133,277,1000,start].map(value=>{
        scrub.value=value;
        scrub.dispatchEvent(new Event('input'));
        nextFrame(prev+16);
        return marks.map(mark=>{
          const {x,y}=mark.getBoundingClientRect();
          return [x,y];
        });
      });
    });
    assert.ok(positions[0].length);
    for(const points of positions)assert.deepEqual(points,positions[0],'Markers moved while scrubbing');
  };
  const download=async name=>{
    const pending=page.waitForEvent('download');
    await click('#export');
    const file=dir+'/'+mode+'-'+name+'.nbr';
    await (await pending).saveAs(file);
    const t=Recording.parse(fs.readFileSync(file,'utf8'),sim);
    new Replay(t,sim);
    return {t,file};
  };
  await screenshot('home');
  await page.keyboard.press('Enter');await cmd('leaveDojo');
  await page.keyboard.press('Enter');
  await page.evaluate(()=>{
    for(let i=0;i<12000&&duel.state!=='lost';i++)duel.step(RULES.step);
    // Keep input times deterministic even across separate browser events.
    window.testMs=1000;
    performance.now=()=>window.testMs;
    nextFrame(prev+10);
    window.testMs=1017;
  });
  await page.keyboard.press('j');
  await page.evaluate(()=>{
    testMs=1050;
    const pad={index:0,connected:true,mapping:'standard',axes:[0,0],
      buttons:Array.from({length:17},(_,i)=>({pressed:i===1}))};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
    nextFrame(prev+33);
    nextFrame(prev+10);
    delete navigator.getGamepads;
    testMs=1100;
  });
  await page.touchscreen.tap(540,370);
  await page.locator('#touch [data-action=roll]').tap();
  await page.evaluate(()=>{testMs=1201});
  await page.keyboard.press('l');
  await page.evaluate(()=>{
    for(let i=0;i<18;i++)nextFrame(prev+72);
    delete performance.now;
  });
  assert.equal(await page.evaluate(()=>ui),'lost');
  assert.equal(await page.locator('#panel [data-cmd=restart]').count(),0);
  await cmd('review');await watch();
  await checkMarkers();
  const {t,file}=await download('death');
  assert.equal(t.end.state,'lost');
  assert.deepEqual(t.afterHit,[[17,'parry'],[50,'redirect'],[100,'roll']]);
  assert.equal(await tick(),t.ticks);
  assert.equal(await page.evaluate(()=>review.reader.tick),t.ticks+24);
  await click('#prevHit');
  assert.equal(await page.evaluate(()=>review.reader.tick),t.ticks);
  assert.ok(await page.locator('#takeOver').isDisabled());
  await click('#nextTick');await click('#nextTick');
  assert.equal(await page.locator('#latePress').textContent(),'J +17 ms');
  assert.equal(await page.locator('.replayKeys [data-key=parry].lit').count(),1);
  await screenshot('late');
  await click('#watchPlay');
  await page.evaluate(()=>{for(let i=0;i<5;i++)nextFrame(prev+60)});
  assert.equal(await page.evaluate(()=>review.reader.tick),t.ticks+24);
  await click('#latePress');
  assert.equal(await page.evaluate(()=>review.reader.tick),t.ticks+12);
  await click('#prevHit');
  await click('#rewind');
  assert.equal(await tick(),t.ticks-600);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await tick(),t.ticks-601);
  await screenshot('watch');
  await page.setViewportSize({width:390,height:844});
  await checkMarkers();
  await screenshot('mobile');
  await page.setViewportSize({width:1280,height:720});
  await click('#keep');
  await click('#nextHit');
  await click('#prevTick');
  const start=await tick();
  await click('#takeOver');
  assert.deepEqual(await page.evaluate(()=>[duel.practice,duel.tick,ui]),[true,start,'fight']);
  await page.keyboard.press('Escape');
  await screenshot('checkpoint-pause');
  await page.keyboard.press('r');
  assert.equal(await page.evaluate(()=>duel.tick),start);
  await page.keyboard.press('Escape');
  await rankedRestart(t.initial.seed);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#panel [data-cmd=restart]').count(),0);
  await cmd('title');
  await cmd('library');
  await screenshot('library');
  await page.reload();
  await cmd('library');
  await cmd('tab/saved');
  await click('.runRow');
  await watch();
  assert.equal(await tick(),0);
  await click('#watchPlay');
  await page.evaluate(()=>nextFrame(prev+50));
  assert.equal(await tick(),6);
  await click('#watchBack');
  await page.setInputFiles('#replayFile',{name:'bad.nbr',mimeType:'application/json',buffer:Buffer.from('{}')});
  await page.waitForFunction(()=>$('archiveStatus').textContent===REPLAY_TEXT.version,null,{polling:40});
  await page.setInputFiles('#replayFile',file);
  await watch();
  assert.deepEqual(await page.evaluate(()=>review.tape.hits),t.hits);
  assert.deepEqual(await page.evaluate(()=>review.tape.afterHit),t.afterHit);
  await page.evaluate(()=>seekReview(review.tape.ticks-1));
  await click('#takeOver');
  const lose=async()=>{
    await page.evaluate(()=>{for(let i=0;i<16;i++)nextFrame(prev+60)});
    assert.deepEqual(await page.evaluate(()=>[ui,result,choices[selected].dataset.cmd]),['lost',null,'retry']);
  };
  await lose();
  await screenshot('checkpoint-loss');
  await page.keyboard.press('Space');
  assert.equal(await page.evaluate(()=>duel.tick),t.ticks-1);
  await lose();
  await rankedRestart(t.initial.seed);
  await page.evaluate(()=>{
    for(let i=0;i<12000&&duel.state!=='lost';i++)duel.step(RULES.step);
    for(let i=0;i<16;i++)nextFrame(prev+60);
  });
  assert.deepEqual(await page.evaluate(()=>[ui,result.scoring]),['lost',3]);
  await cmd('title');
  await page.evaluate(()=>{developerMode(true);begin({boss:'oni',practice:true})});
  await page.evaluate(()=>{for(let i=0;i<900;i++)duel.step(RULES.step)});
  await page.keyboard.down('ArrowLeft');
  await page.keyboard.press('j');
  await page.keyboard.press('k');
  await page.evaluate(()=>nextFrame(prev+50));
  await page.keyboard.up('ArrowLeft');
  await page.evaluate(()=>{while(duel.tick<1500)duel.step(RULES.step);pause()});
  await cmd('review');await watch();
  const lit=()=>page.locator('.replayKeys .lit').evaluateAll(keys=>keys.map(k=>k.dataset.key));
  await page.evaluate(()=>seekReview(900));
  assert.deepEqual(await lit(),['left','parry','redirect']);
  await click('#nextTick');
  assert.deepEqual(await lit(),['left']);
  await click('#prevTick');
  await click('#watchPlay');
  await page.evaluate(()=>nextFrame(prev+50));
  assert.deepEqual(await lit(),['parry','redirect']);
  await click('#watchPlay');
  assert.deepEqual(await lit(),[]);
  await page.evaluate(()=>seekReview(1500));
  await click('#inspect');await click('#hitboxes');
  await click('#rewind');await click('#markA');await click('#loop');
  await page.evaluate(()=>{for(let i=0;i<72;i++)nextFrame(prev+75)});
  assert.ok(await tick()<1200);
  await screenshot('analysis');
  await page.fill('#branchHP','10');
  await click('#branchTuning');await click('#takeOver');
  assert.equal(await page.evaluate(()=>duel.b.hp),10);
  await page.keyboard.press('Escape');
  await cmd('review');await watch();
  await download('branch');
  await click('#watchBack');await cmd('title');
  await page.evaluate(()=>{developerMode(false);begin({boss:'oni'});for(let i=0;i<300;i++)duel.step(RULES.step);pause()});
  await cmd('review');await watch();await click('#rewind');await click('#watchBack');
  assert.deepEqual(await page.evaluate(()=>[duel.practice,scoreRun(duel),ui]),[true,null,'pause']);
  await cmd('title');
  await page.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw Error('disabled')}}));
  await page.reload();
  await page.evaluate(async()=>{await library.ready});
  assert.equal(await page.evaluate(()=>library.temporary),true);
  await page.locator('#menu [data-cmd=start]').tap();
  await page.locator('[data-cmd="play/oni/0"]').tap();
  await page.evaluate(()=>{while(duel.tick<900)duel.step(RULES.step)});
  await page.locator('#touch [data-action=roll]').tap();
  assert.equal(await page.evaluate(()=>duel.stats.rolls),1);
  await page.keyboard.down('ArrowLeft');
  await page.locator('#halt').tap();
  await page.locator('button[data-cmd=review]').tap();await watch();
  const bar=await page.locator('#scrub').boundingBox();
  await page.touchscreen.tap(bar.x+bar.width*.4,bar.y+bar.height/2);
  assert.ok(await tick()<450);
  await page.locator('#takeOver').tap();
  await page.keyboard.up('ArrowLeft');
  assert.deepEqual(await page.evaluate(()=>[ui,keys.size,duel.practice]),['fight',0,true]);
  await page.keyboard.press('Escape');
  await cmd('title');
  for(const id of ['oni','vesper','redline','deadair']){
    const fixture=JSON.parse(fs.readFileSync('tests/fixtures/'+id+'.json'));
    await page.evaluate(({boss,steps,inputs})=>{
      developerMode(true);begin({boss,practice:true});
      let j=0,x=0,y=0;
      for(let i=0;i<steps;i++){
        if(inputs[j]?.[0]===i){
          const [,u,v,k]=inputs[j++];x=u;y=v;if(k)duel.act(k);
        }
        duel.step(RULES.step,x,y);
      }
      for(let i=0;i<24;i++)nextFrame(prev+72);
    },fixture);
    assert.equal(await page.evaluate(()=>ui),'defeat');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#panel [data-cmd=restart]').count(),0);
    await cmd('review');await watch();
    const win=await download(id);
    assert.equal(win.t.end.state,'won');
    await click('#watchBack');await cmd('title');await cmd('library');
    await page.setInputFiles('#replayFile',wins[id]||win.file);
    wins[id]=win.file;
    await watch();
    const snapshot=await page.evaluate(()=>{
      const cut=review.events.find(e=>e.type==='phaseBreak').tick;
      seekReview(cut+500);const phase=review.reader.duel.phase;
      seekReview(cut-10);const first=review.reader.duel.phase;
      $('inspect').click();$('hitboxes').click();
      seekReview(review.tape.ticks);
      return [first,phase,review.reader.duel.state,progress.count];
    });
    assert.deepEqual(snapshot,[0,1,'won',1]);
    if(id==='oni'||id==='vesper'){
      const [start,seed]=await page.evaluate(dev=>{
        developerMode(dev);
        const tick=review.events.findLast(e=>e.type==='hit').tick-1;
        seekReview(tick);
        return [tick,review.tape.initial.seed];
      },id==='vesper');
      await click('#takeOver');
      const clear=async()=>{
        assert.deepEqual(await page.evaluate(()=>[duel.tick,duel.phase,duel.practice]),[start,1,true]);
        await page.evaluate(()=>{
          for(let i=0;i<120&&ui==='fight';i++)nextFrame(prev+72);
        });
        assert.equal(await page.evaluate(()=>ui),'defeat');
        await page.keyboard.press('Enter');
        assert.deepEqual(await page.evaluate(()=>[ui,result,progress.count,choices[selected].dataset.cmd]),['won',null,1,'retry']);
      };
      await clear();
      await screenshot(id+'-takeover-clear');
      await page.keyboard.press('Enter');
      await clear();
      if(id==='oni')await rankedRestart(seed);
      else{
        await cmd('restart');
        assert.deepEqual(await page.evaluate(()=>[ui,duel.tick,duel.phase,duel.seed,duel.practice,branchPoint.tick]),
          ['fight',0,0,seed,true,0]);
      }
      await page.evaluate(()=>nextFrame(prev+50));
      await page.keyboard.press('Escape');await cmd('retry');
      assert.equal(await page.evaluate(()=>duel.tick),0);
      await page.keyboard.press('Escape');await cmd('title');
      continue;
    }
    await click('#watchBack');await page.keyboard.press('Escape');
  }
  console.log(mode,'touch, blocked storage and all four victory exports OK');
  console.log(mode,'rewind, takeover, storage, import, practice OK');
},{hasTouch:true}).catch(e=>{console.error(e);process.exitCode=1});

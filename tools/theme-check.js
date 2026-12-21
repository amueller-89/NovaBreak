'use strict';
const browser=require('./browser.js');
const assert=require('node:assert/strict');
const Timeline=require('../engine/timeline.js');
const {playPublic}=require('../tests/pilot.js');
const targets=process.argv.slice(2);
browser(targets.length?targets:['source','offline'],async (page,mode,dir)=>{
  page.setDefaultTimeout(5500);
  const cmd=name=>page.locator('[data-cmd="'+name+'"]:visible').click();
  const press=name=>page.keyboard.press(name);
  const wait=async key=>{
    await page.waitForFunction(k=>screenMusic.current===k&&(k?!!screenMusic.voice:!screenMusic.voice),key,{polling:30});
  };
  const measure=async key=>{
    const result=await page.evaluate(async key=>{
      const {source}=screenMusic.voice,b=source.buffer;
      const duration={loss:48,title:53+1/3,victory:32}[key];
      if(!source.loop||b.numberOfChannels!==2||Math.abs(b.duration-duration)>.01)throw Error('wrong theme');
      const ctx=new OfflineAudioContext(2,44100*3,44100);
      const src=ctx.createBufferSource(),g=ctx.createGain();
      src.buffer=b;src.loop=true;src.connect(g).connect(ctx.destination);
      g.gain.value={loss:.44,title:.56,victory:.52}[key]*.44;
      src.start(0,b.duration-1.5);
      const mix=await ctx.startRendering();
      let peak=0,power=0,edge=0;
      for(let j=0;j<2;j++){
        const samples=mix.getChannelData(j);
        edge=Math.max(edge,Math.abs(samples[66150]-samples[66149]));
        for(const x of samples){power+=x*x;peak=Math.max(peak,Math.abs(x))}
      }
      return {duration:b.duration,rms:Math.sqrt(power/(2*mix.length)),peak,edge};
    },key);
    assert.ok(result.peak<.5&&result.rms>.006&&result.edge<.03);
    console.log(mode,key,result);
  };
  assert.ok(await page.evaluate(()=>!!audioEngine.ctx));
  await wait('title');
  await page.mouse.click(100,100);
  await page.waitForFunction(()=>audioEngine.ctx.state==='running',null,{polling:30});
  const intro=await page.evaluate(async()=>{
    const ctx=new OfflineAudioContext(2,44100*2,44100);
    const src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=screenMusic.voice.source.buffer;
    src.loop=true;
    src.connect(gain).connect(ctx.destination);
    ScreenMusic.envelope(gain.gain,'title',0);
    src.start(0,src.buffer.duration-ScreenMusic.pickup);
    const mix=await ctx.startRendering(),samples=mix.getChannelData(0);
    const beat=44100*60/144;
    const rms=Array.from({length:6},(_,i)=>{
      const part=samples.slice(i*beat/2,(i+1)*beat/2);
      return Math.sqrt(part.reduce((sum,x)=>sum+x*x,0)/part.length);
    });
    const join=beat*2;
    return {rms,edge:Math.abs(samples[join]-samples[join-1])};
  });
  console.log(mode,'Burn Vector pickup',intro);
  assert.ok(intro.rms[0]>0&&intro.rms[0]<intro.rms[3]*.25&&intro.edge<.03);
  await wait('title');await measure('title');
  await page.evaluate(()=>window.first=screenMusic.voice.source);
  await cmd('start');await cmd('leaveDojo');
  assert.ok(await page.evaluate(()=>screenMusic.voice.source===first));
  for(const modeId of ['standard','story']){
    const option=page.locator('[data-cmd="mode/'+modeId+'"]');
    const tip=page.locator('#'+await option.getAttribute('aria-describedby'));
    const layout=()=>option.evaluate(b=>[b.offsetLeft,b.offsetTop,b.offsetWidth,b.offsetHeight]);
    const bounds=await layout();
    assert.ok(!await tip.isVisible());
    await option.hover();
    assert.ok(await tip.isVisible(),modeId+' tooltip should appear immediately');
    assert.equal(await tip.evaluate(el=>getComputedStyle(el).transitionDelay),'0s');
    assert.deepEqual(await layout(),bounds);
    assert.equal(await tip.textContent(),await page.evaluate(id=>MENUS.modeTips[id],modeId));
    await page.screenshot({path:dir+'/'+mode+'-'+modeId+'-tip.png'});
    await page.mouse.move(1,1);
    await tip.waitFor({state:'hidden',timeout:200});
  }
  await press('Escape');await cmd('settings');
  await cmd('music');await wait(null);
  await cmd('music');await wait('title');
  await cmd('sound');await wait(null);await cmd('sound');await wait('title');
  await press('Escape');await cmd('start');await cmd('mode/story');await cmd('play/oni/0');
  await wait(null);
  // Let the actual fight take all three hearts, advance past the loss transition.
  const lose=async()=>{
    await page.evaluate(()=>{
      for(let i=0;i<18000&&duel.state!=='lost';i++)duel.step(RULES.step);
      for(let i=0;i<32;i++)nextFrame(prev+72);
    });
    assert.equal(await page.evaluate(()=>ui),'lost');
  };
  await lose();await wait('loss');await measure('loss');
  const timing=await page.evaluate(async()=>{
    const ctx=new OfflineAudioContext(1,44100*4,44100);
    const src=ctx.createConstantSource(),gain=ctx.createGain();
    src.connect(gain).connect(ctx.destination);
    const delay=screenMusic.voice.start-screenMusic.entered;
    // Align the offline probe to the sample grid after subtracting the two clocks.
    const start=Math.round(delay*ctx.sampleRate)/ctx.sampleRate;
    ScreenMusic.envelope(gain.gain,'loss',start);
    src.start(start);
    const y=(await ctx.startRendering()).getChannelData(0);
    const points=[1.49,1.5,2,2.5,3,3.5,3.9].map(t=>+y[Math.round(t*44100)].toFixed(4));
    return {delay,points};
  });
  assert.ok(Math.abs(timing.delay-1.5)<1e-9);
  assert.ok([0,0,.06875,.22,.37125,.44,.44].every((v,i)=>Math.abs(v-timing.points[i])<.0002));
  console.log(mode,timing);
  const state=()=>page.evaluate(()=>[config.music,config.sound,localStorage.novaBreakOptions]);
  const before=await state();
  await page.locator('#lossSpeaker').click();
  assert.ok(await page.evaluate(()=>screenMusic.lossMuted&&$('lossSpeaker').ariaLabel===MENUS.unmuteLoss));
  assert.deepEqual(await state(),before);
  await page.locator('#lossSpeaker').click();
  assert.ok(await page.evaluate(()=>!screenMusic.lossMuted&&$('lossSpeaker').ariaLabel===MENUS.muteLoss));
  assert.deepEqual(await state(),before);
  await page.setViewportSize({width:375,height:720});
  await page.screenshot({path:dir+'/'+mode+'-small.png'});
  await page.setViewportSize({width:1280,height:720});
  await page.screenshot({path:dir+'/'+mode+'-lost.png'});
  await page.evaluate(()=>window.lastSong=screenMusic.voice.source);
  await cmd('guide');await press('Escape');
  assert.ok(await page.evaluate(()=>screenMusic.voice.source===lastSong));
  await cmd('review');await page.locator('#watchBack').waitFor();
  await wait(null);
  await page.locator('#watchBack').click();await wait('loss');
  await press('r');await wait(null);
  await lose();await wait('loss');await cmd('title');await wait('title');
  await page.evaluate(()=>{show('bosses',2);show('title')});
  await wait('title');
  await cmd('start');await cmd('mode/story');await cmd('play/oni/0');
  const log=new Timeline({record:true,build:'pilot'});
  const pilot=playPublic('oni','story',log);
  assert.equal(pilot.state,'won');
  const clear=()=>page.evaluate(({commands,steps})=>{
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
  await clear();
  assert.equal(await page.evaluate(()=>ui),'defeat');
  await wait('victory');
  const delay=await page.evaluate(()=>{
    window.victoryVoice=screenMusic.voice;
    return victoryVoice.start-screenMusic.entered;
  });
  assert.ok(Math.abs(delay-1)<1e-9);
  await press('Enter');await wait('victory');
  assert.ok(await page.evaluate(()=>screenMusic.voice===victoryVoice));
  await measure('victory');
  await page.waitForFunction(()=>screenMusic.voice.gain.gain.value>.519,null,{polling:30});
  assert.equal(await page.evaluate(()=>ui),'won');
  await cmd('retry');await wait(null);
  // Advance and retry before the cue fires.
  await page.evaluate(()=>begin({boss:'oni',mode:'story'}));
  await clear();await wait('victory');
  await press('Enter');await cmd('retry');await wait(null);
  // Wait on the final frame, then advance while the same track plays.
  await page.evaluate(()=>begin({boss:'oni',mode:'story'}));
  await clear();await wait('victory');
  await page.waitForFunction(()=>screenMusic.voice.gain.gain.value>.519,null,{polling:30});
  assert.equal(await page.evaluate(()=>ui),'defeat');
  await page.evaluate(()=>window.heldSong=screenMusic.voice.source);
  await page.locator('#defeat').click();
  assert.ok(await page.evaluate(()=>ui==='won'&&screenMusic.voice.source===heldSong));
  await cmd('title');await wait('title');
  console.log(mode,'menu, loss, final frame, early advance, retry and victory OK');
}).catch(e=>{console.error(e);process.exitCode=1});

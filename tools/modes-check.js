'use strict';
const assert=require('node:assert/strict');
const browserCheck=require('./browser.js');
const {BOSSES}=require('../engine/registry.js');
const Timeline=require('../engine/timeline.js');
const {scoreRun}=require('../engine/scores.js');
const {playPublic}=require('../tests/pilot.js');
const targets=process.argv.slice(2);
browserCheck(targets.length?targets:['source','offline'],async(page,build,dir)=>{
  page.setDefaultTimeout(5000);
  const press=key=>page.keyboard.press(key);
  const button=cmd=>page.locator('[data-cmd="'+cmd+'"]:visible');
  const snap=name=>page.screenshot({path:dir+'/'+build+'-'+name+'.png'});
  const home=async()=>{await press('Escape');await button('title').click()};
  const notice=page.locator('#phoneNotice');
  assert.ok(await notice.isHidden());
  await press('Enter');await button('leaveDojo').click();
  assert.equal(await page.locator('.opponent.locked').count(),3);
  assert.deepEqual(await page.locator('.battleMode').allTextContents(),await page.evaluate(()=>[MENUS.modes.standard,MENUS.modes.story]));
  assert.equal(await button('mode/standard').getAttribute('aria-pressed'),'true');
  await page.evaluate(async()=>{await document.fonts.ready});
  const layout=async side=>{
    const standard=await button('mode/standard').boundingBox(),story=await button('mode/story').boundingBox();
    const card=await button('play/oni/0').boundingBox();
    assert.ok(standard.x>0&&story.y>standard.y&&Math.abs(standard.x-story.x)<2);
    assert.ok(side?story.x+story.width<card.x:story.y+story.height<card.y);
    if(side)assert.ok(await page.evaluate(()=>
      document.querySelector('.modePanel').getBoundingClientRect().top===$('panel').getBoundingClientRect().top));
  };
  await layout(true);
  await snap('select');
  await press('Enter');
  const seed=await page.evaluate(()=>duel.seed);
  await press('Escape');await press('r');
  assert.notEqual(await page.evaluate(()=>duel.seed),seed);
  assert.deepEqual(await page.evaluate(()=>[duel.mode,duel.state,duel.practice]),['standard','fight',false]);
  await home();
  await page.setViewportSize({width:740,height:360});
  assert.ok(await notice.isVisible());
  await snap('phone-landscape');
  await button('start').tap();
  assert.ok(await notice.isHidden());
  await button('mode/story').tap();
  await layout(true);
  await snap('landscape');
  await button('play/oni/0').tap();
  const order=()=>page.evaluate(()=>duel.sequence.map(q=>q.p.id));
  const first=await order();
  await press('Escape');await press('r');
  assert.deepEqual(await order(),first);
  assert.deepEqual(await page.evaluate(()=>[duel.mode,duel.duration.parry,duel.cooldown.parry]),['story',.21,.34]);
  await home();
  await page.setViewportSize({width:375,height:720});
  assert.ok(await notice.isVisible());
  await snap('phone-portrait');
  await button('start').click();await button('mode/standard').click();
  await layout(false);
  await snap('portrait');
  await page.setViewportSize({width:1280,height:720});
  await press('ArrowLeft');await press('ArrowDown');await press('Enter');
  assert.equal(await button('mode/story').getAttribute('aria-pressed'),'true');
  await press('Escape');
  // Use the pilot seed for the complete fights, also after a progress reload.
  const seedPilot=()=>page.evaluate(()=>{
    const random=crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues=array=>array.length===1?array.fill(0):random(array);
  });
  await seedPilot();
  for(const mode of ['story','standard']){
    for(const boss of Object.keys(BOSSES)){
      const log=new Timeline({record:true,build:'pilot'});
      const d=playPublic(boss,mode,log);
      assert.equal(d.state,'won',boss+' '+mode);
      await button('start').click();
      await button('mode/'+mode).click();
      await button('play/'+boss+'/0').click();
      assert.deepEqual(await page.evaluate(()=>[duel.boss,duel.mode,duel.practice,duel.p.hp]),[boss,mode,false,3]);
      assert.equal(await page.evaluate(()=>duel.tuning.dodge),mode==='standard'?30:15);
      await page.evaluate(async()=>{
        await Promise.all(Object.values(art).filter(a=>a instanceof Image).map(a=>a.decode()));
      });
      const advance=to=>page.evaluate(({commands,to})=>{
        let i=commands.findIndex(row=>row[0]>=duel.tick);
        let x=duel.moveX,y=duel.moveY;
        while(duel.tick<to){
          while(commands[i]?.[0]===duel.tick){
            const [,key,a,b]=commands[i++];
            if(key==='move'){x=a;y=b}else duel.act(a);
          }
          duel.step(RULES.step,x,y);
          if(!duel.held)view.advance(RULES.step,duel);
        }
        view.paint(duel);
      },{commands:log.commands,to});
      for(const phase of [0,1]){
        const shot=log.snapshots.find(s=>s.state.phase===phase&&s.state.state==='fight'&&
          (boss==='deadair'||s.state.rhythm));
        assert.ok(shot,boss+' HUD');
        await advance(shot.state.tick);
        assert.deepEqual(await page.evaluate(()=>[duel.p.core,duel.tuning.reach]),[18,42]);
        await snap(mode+'-'+boss+'-'+phase);
      }
      await advance(d.tick);
      await page.evaluate(()=>{for(let i=0;i<32;i++)nextFrame(prev+72)});
      assert.deepEqual(await page.evaluate(()=>[ui,result?.total??null]),['defeat',scoreRun(d)?.total??null]);
      await press('Enter');
      if(mode==='story'){
        assert.equal(await page.locator('.scoreline,.entry,#panel [data-cmd=save],#panel [data-cmd=scores]').count(),0);
        assert.equal(await page.evaluate(()=>progress.count),1);
        assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.endsWith('.v1.story'))),false);
        if(boss==='oni'){
          await snap('story-win');
          await page.reload();await seedPilot();
          await button('scores').click();
          assert.equal(await page.locator('#scoreBosses button:disabled').count(),3);
          assert.equal(await page.locator('#scoreBosses svg').count(),1);
          assert.equal(await page.locator('#panel .eyebrow,#panel [data-cmd=swap]').count(),0);
          await page.evaluate(()=>command('board/vesper'));
          assert.equal(await page.evaluate(()=>board.boss),'oni');
          await press('Escape');await button('start').click();
          assert.equal(await page.locator('.opponent.locked').count(),2);
          await press('ArrowRight');
          assert.ok(await button('mode/standard').isDisabled());
          assert.equal(await button('mode/story').getAttribute('aria-pressed'),'true');
          await snap('story-only');
          await press('ArrowUp');await press('ArrowUp');
          assert.ok(await button('mode/standard').isDisabled());
          await press('ArrowRight');await press('Enter');
          assert.deepEqual(await page.evaluate(()=>[duel.boss,duel.mode]),['vesper','story']);
          await press('Escape');await press('r');
          assert.equal(await page.evaluate(()=>duel.mode),'story');
          await home();
          await button('start').click();
          assert.ok(await button('mode/standard').isEnabled());
          assert.equal(await button('mode/standard').getAttribute('aria-pressed'),'true');
          await page.evaluate(()=>begin({boss:'vesper',mode:'standard'}));
          assert.equal(await page.evaluate(()=>ui),'bosses');
          await button('play/vesper/0').tap();
          assert.equal(await page.evaluate(()=>duel.mode),'story');
          await home();
          continue;
        }
      }else{
        await page.waitForFunction(()=>screenMusic.current==='victory'&&!!screenMusic.voice,null,{polling:30});
        await page.evaluate(()=>window.winSong=screenMusic.voice.source);
        await button('save').click();
        assert.ok(await page.evaluate(()=>screenMusic.voice.source===winSong));
        assert.deepEqual(await page.evaluate(()=>[board.boss,board.rows.length]),[boss,1]);
        assert.equal(await page.locator('#panel [data-cmd=swapMode]').count(),0);
        if(boss==='oni')await snap('standard-board');
        const other=boss==='oni'?'vesper':'oni';
        await button('board/'+other).tap();
        assert.equal(await page.evaluate(()=>board.boss),other);
        await button('board/'+boss).click();
        assert.equal(await page.locator('.board .record').count(),1);
        await button('board/'+other).click();
        await press('Escape');
        assert.equal(await page.evaluate(()=>board.boss),boss);
        assert.ok(await page.evaluate(()=>screenMusic.voice.source===winSong));
      }
      await button('title').click();
      assert.equal(await page.locator('#musicToggle').isVisible(),boss==='deadair'&&mode==='standard');
    }
  }
  await page.reload();
  assert.ok(await page.locator('#musicToggle').isVisible());
  await button('scores').click();
  assert.deepEqual(await page.evaluate(()=>[progress.count,progress.storyCount,board.rows.length]),[4,4,1]);
  assert.equal(await page.locator('#panel [data-cmd=swapMode]').count(),0);
  assert.equal(await page.locator('#scoreBosses svg').count(),4);
  await press('ArrowLeft');
  assert.equal(await page.evaluate(()=>board.boss),'deadair');
  await press('ArrowRight');
  assert.equal(await button('board/oni').getAttribute('aria-pressed'),'true');
  await page.setViewportSize({width:375,height:720});
  await button('board/redline').tap();
  assert.equal(await page.evaluate(()=>board.boss),'redline');
  await snap('score-icons');
  console.log(build,'eight clears, Story-only unlocks, blocked Standard starts, retries and Standard scores OK');
},{hasTouch:true}).catch(e=>{console.error(e);process.exitCode=1});

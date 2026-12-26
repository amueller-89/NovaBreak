'use strict';
const $=id=>document.getElementById(id);
if(gameStorage.fresh)window.addEventListener('pageshow',event=>{
  if(event.persisted)location.reload();
});
const coarse=matchMedia('(pointer:coarse)').matches;
const config={sound:true,music:true,shake:true,scanlines:true,hints:true,vesperDuetBar:true,standardDuetBar:false,redlineWhistle:false};
try {Object.assign(config,JSON.parse(gameStorage.local().getItem('novaBreakOptions')||'{}'));}catch{}
const audioEngine=new Soundtrack(config);
const screenMusic=new ScreenMusic(audioEngine);
// Decode as the menu loads. A suspended context resumes on the first gesture.
if(config.music&&config.sound){
  audioEngine.unlock();
  screenMusic.prepare('title');
}
function enableAudio(){
  audioEngine.unlock();
  screenMusic.sync();
  if(audioEngine.ctx?.state==='running'){
    for(const name of gestures)document.removeEventListener(name,enableAudio,true);
  }
}
const gestures=['keydown','pointerdown','pointerup','click'];
for(const name of gestures)document.addEventListener(name,enableAudio,true);
document.addEventListener('visibilitychange',()=>screenMusic.sync());
const player=new PlayerControls(0);
const padKeys={...player.labels(CONTROLLER.buttons),vertical:CONTROLLER.stick};
const prompts={
  pad:false,touch:coarse,
  get keys(){return this.pad?padKeys:HUD.keys}
};
$('game').classList.toggle('touchInput',coarse);
const art=new ArtBank($('screen'),config,prompts);
let view=art;
const roster=Object.keys(BOSSES).filter(id=>!BOSSES[id].devOnly);
const modes=['standard','story'];
const firstBoss=modes.length+1;
let battleMode='standard',bossIndex=firstBoss;
const boards=Scoreboard.forRoster(roster,gameStorage.local);
const progress=new Progression(roster,boards,gameStorage.local);
const onlineScores=new GlobalScores(gameStorage.local,boss=>{
  if(ui==='scores'&&globalBoard&&board.boss===boss)refreshGlobal();
});
let globalBoard=false;
if(gameStorage.fresh)onlineScores.sharing=false;
else{
  window.addEventListener('online',()=>onlineScores.flush());
  window.addEventListener('storage',e=>{
    if(e.key===GlobalScores.preference||e.key===null){
      onlineScores.setSharing(e.newValue==='on',false);
      updateShareButton();
    }
    if(e.key===GlobalScores.token||e.key===null)onlineScores.token=e.newValue;
  });
  onlineScores.flush();
}
let board=boards.oni,justUnlocked=null;
let lastInitials=board.lastName(RESULTS.startingLetters);
let result=null,saved=null,letter=0,initials=lastInitials,enteringScore=false;
let run={};
const keys=new Set();
let rollTap=null;
let ui='title',backTo='title',duel,attempt=0,selected=0,choices=[],endDelay=0;
let moveId=null,ox=0,oy=0,ax=0,ay=0;
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const menuButton=(id,label,symbol)=>'<button data-cmd="'+id+'">'+icon(symbol)+label+'</button>';
const menu=htmlText(MENUS),manual=htmlText(MANUAL),results=htmlText(RESULTS);
const practiceText=htmlText(PRACTICE);
const bossName=id=>escapeHTML(BOSSES[id].name);
document.title=MENUS.title;
const wordmark=document.querySelector('#title h1');
if(MENUS.logoText){
  wordmark.classList.add('wordmark');
  wordmark.textContent=MENUS.logoText;
}else wordmark.querySelector('img').alt=MENUS.title;
document.querySelector('.subtitle').textContent=MENUS.subtitle;
document.querySelector('#phoneNotice strong').textContent=MENUS.phoneNotice;
document.querySelector('#phoneNotice span').textContent=MENUS.phoneAdvice;
function titleHints(){
  const hints=document.querySelector('.hints');
  hints.innerHTML=prompts.pad?
    '<kbd>'+escapeHTML(CONTROLLER.select)+'</kbd> '+menu.select+' <kbd>'+escapeHTML(padKeys.confirm)+'</kbd> '+menu.confirm:
    '<kbd>'+menu.up+'</kbd><kbd>'+menu.down+'</kbd> '+menu.select+' <kbd>'+menu.enter+'</kbd> '+menu.confirm;
}
titleHints();
$('menu').ariaLabel=MENUS.main;
$('screen').ariaLabel=MENUS.arena;
for(const b of $('touch').querySelectorAll('button'))b.textContent=HUD.touch[b.dataset.action];
function fullscreenLabel(){
  const action=document.fullscreenElement?MENUS.exitFullscreen:MENUS.fullscreen;
  $('full').ariaLabel=action;
  $('full').title=prompts.pad?action:formatText(MENUS.fullscreenShortcut,{action});
}
fullscreenLabel();
const reviewButton=menuButton('review',replayText.review,'film');
$('replayFile').onchange=e=>{const file=e.target.files[0];e.target.value='';importRun(file)};
const guideButton=menuButton('guide',manual.title,'book');
const settingsButton=menuButton('settings',menu.settings,'cog');
const homeButton=menuButton('title',menu.main,'home');
const retryButton=menuButton('retry',menu.retry,'retry');
const boardButton=menuButton('scores',menu.scores,'trophy');
const tuningButton=menuButton('tuning',practiceText.tuning,'cog');
$('menu').innerHTML=menuButton('start',menu.start,'play')+guideButton+boardButton+menuButton('library',replayText.library,'film')+settingsButton;
const points=value=>value.toLocaleString('en-US');
const runTime=ms=>clockText(ms/1000)+'.'+String(ms%1000).padStart(3,'0').slice(0,2);
const pad=n=>String(n).padStart(2,'0');
for(let i=0;i<75;i++){
  const star=document.createElement('i');
  const s=i%9===0?2.3:1.2;
  star.style.cssText='width:'+s+'px;height:'+s+'px;left:'+Math.random()*52+'%;top:'+Math.random()*73+'%;animation-delay:-'+Math.random()*4+'s';
  $('stars').append(star);
}
function soundLabel(){
  const action=$('sfx').ariaLabel;
  $('sfx').title=prompts.pad?action:formatText(MENUS.soundShortcut,{action});
}
function options(){
  $('sfx').innerHTML=icon(config.sound?'sound':'mute');
  $('sfx').ariaLabel=config.sound?MENUS.mute:MENUS.unmute;
  soundLabel();
  $('crt').hidden=!config.scanlines;
  audioEngine.volume();
  screenMusic.sync();
  updateLossSpeaker();
  try{gameStorage.local().setItem('novaBreakOptions',JSON.stringify(config));}catch{}
}
const editor=createPatternEditor($('editor'));
editor.ready.then(()=>{if(developer&&ui==='bosses')show('bosses',selected)});
const jukebox=new Jukebox();
setupPractice();
$('hilt').addEventListener('click',()=>{
  if(ui!=='title')return;
  jukebox.refresh();
  screenMusic.set(jukebox.key);
});
options();
function resetInput(preserve=false){
  rollTap=null;
  keys.clear();moveId=null;ax=ay=0;
  if(!preserve&&duel?.state!=='lost')duel?.clearBuffer();
  $('stick').hidden=true;
}
function show(next,index=0,preserve=false){
  if(next!=='scores')globalBoard=false;
  scanId++;
  resetInput(preserve);
  if(ui!==next)player.screenChanged();
  if(ui==='lesson')art.dojo.remove();
  ui=next;
  if(next!=='lost'&&next!=='won')enteringScore=false;
  if(next!=='editor')$('editor').hidden=true;
  const title=duel==null;
  const modal=next!=='title'&&next!=='fight';
  $('title').hidden=$('stars').hidden=$('cover').hidden=!title;
  $('phoneNotice').hidden=next!=='title';
  $('field').hidden=title;
  $('tools').hidden=modal;
  $('full').hidden=!document.fullscreenEnabled||!title;
  $('halt').hidden=title;
  $('speaker').hidden=!title;
  $('sfx').hidden=!title;
  jukebox.refresh();
  const defeat=next==='defeat';
  $('overlay').hidden=!modal||defeat;
  $('touch').hidden=defeat||!prompts.touch;
  $('defeat').hidden=!defeat;
  if(defeat){
    $('defeat').dataset.boss=duel.boss;
    $('defeat').firstChild.textContent=duel.defeatLabel;
  }
  $('cover').inert=$('title').inert=$('field').inert=modal;
  // Keep the menu voice across cards, drills and pauses. The dojo uses
  // Oni's attack cues with the combat music scheduler off.
  audioEngine.playing=next==='fight'&&!frozen&&!duel.lesson;
  const titleMenu=(title&&next!=='editor')||duel?.lesson;
  const afterLoss=next==='lost'||(['guide','scores'].includes(next)&&duel?.state==='lost');
  // The boss's final frame, results and post-clear board share one cue.
  const victory=defeat||next==='won'||(next==='scores'&&duel?.state==='won');
  if(victory)screenMusic.set('victory',defeat?1:0);
  else screenMusic.set(titleMenu?jukebox.key:afterLoss?'loss':null,afterLoss?1.5:0);
  transport();
  document.activeElement?.blur();
  renderMenu(next,index,modal);
}
function begin(options,retry=false){
  const mode=options.mode??battleMode;
  if(!developer&&((options.practice&&!(retry&&options===run&&run.practice))||!progress.has(options.boss||'oni',mode)||options.phase))return;
  captureAttempt();
  attemptTape=branchPoint=null;
  // Only developer starts accept local profiles, seeds and tuning.
  run=developer?{...options,practice:true}:{boss:options.boss||'oni',mode,practice:!!options.practice};
  if(run.pattern)run.seed??=practiceSeed??recordingId();
  frozen=false;stepFrames=0;bank=0;
  board=boards[run.boss];
  justUnlocked=null;
  attempt++;
  result=saved=null;
  const boss=BOSSES[run.boss||'oni'];
  art.prepare(boss);
  view=new boss.View(art);
  endDelay=0;
  audioEngine.restart(boss.id,run.phase||0);
  screenMusic.prepare('loss');
  // Plain Duel runs fixed reference inputs with the original tuning.
  const patterned=run.mode||run.pattern;
  duel=new (patterned?PatternDuel:Duel)((type,info)=>{
    view.event(type,info);
    audioEngine.effect(type,info);
  },{seed:run.mode==='story'&&!boss.seedStory?0:developer&&practiceSeed!==null?practiceSeed:recordingId(),
    timeline:new Timeline({record:true,inspect:!!run.editor,build:NOVA_BUILD,simulation:NOVA_SIM}),
    ...run,retry,infiniteHealth:developer&&infiniteHealth,tuning:developer&&patterned?bossTuning(run.boss,run.mode||practiceMode):undefined});
  if(run.testHP)duel.setBossHP(run.testHP);
  if(run.pattern?.scope==='context'){
    // Advance the actual phase, retaining target selection, crossings, Ghosts
    // and recorded inputs. No sound or presentation debt during the fast pass.
    const d=duel,log=d.timeline,sink=d.emit;
    d.emit=(type,data)=>log.cue(d,type,data);
    const immune=d.infiniteHealth;
    if(!immune)d.setInfiniteHealth(true);
    while(d.beforeSelection()&&d.tick<120*60*20)d.step(RULES.step);
    if(!immune)d.setInfiniteHealth(false);
    d.emit=sink;
    restorePose(view,d,log.events);
    audioEngine.resync(d);
  }
  show('fight');
}
function command(cmd){
  if(review)return;
  audioEngine.unlock();
  audioEngine.effect('confirm');
  if(replayCommand(cmd))return;
  if(cmd.startsWith('board/'))return switchBoard(cmd.slice(6));
  if(ui==='bosses'&&cmd.startsWith('mode/')){
    const mode=cmd.slice(5);
    if(!modes.includes(mode)||choices[modes.indexOf(mode)].disabled)return;
    if(developer)practiceMode=mode;
    else battleMode=mode;
    document.activeElement.blur();
    select(bossIndex);
    return;
  }
  if(cmd.startsWith('play/')){
    const [,boss,phase]=cmd.split('/');
    if(!developer&&phase!=='0')return;
    const row=developer&&editor.store.current(boss);
    const pattern=row?PatternDuel.pack(row.data,{revision:row.revision}):null;
    const mode=modeFor(boss);
    begin({boss,phase:Number(phase),practice:developer,...(pattern?{pattern}:{mode})});
    return;
  }
  switch(cmd){
    case 'localBoard':case 'globalBoard':
      globalBoard=cmd==='globalBoard';
      show('scores',globalBoard?1:0);break;
    case 'shareScores':
      if(gameStorage.fresh||onlineScores.deleting)return;
      onlineScores.setSharing(!onlineScores.sharing);
      updateShareButton();
      if(enteringScore&&!canRecord())command('cancelScore');
      else if(ui==='won'&&!canRecord())show('won',1);
      break;
    case 'deleteScores':
      if(ui==='settings'&&!onlineScores.deleting){
        const button=$('deleteScores');
        if(button.dataset.confirm){
          button.disabled=true;
          button.textContent=RESULTS.removing;
          onlineScores.remove().then(ok=>{
            if(ui!=='settings')return;
            show('settings',selected);
            if(!ok&&$('deleteScores'))$('deleteScores').textContent=RESULTS.tryDelete;
          });
          updateShareButton();
        }else{
          button.dataset.confirm='true';
          button.textContent=RESULTS.confirmDelete;
        }
      }
      break;
    case 'patterns':
      if(!developer)return;
      editor.collect(duel);
      captureAttempt();duel=result=saved=branchPoint=attemptTape=null;
      show('editor');$('overlay').hidden=true;editor.open();break;
    case 'practice':
      if(!developer)return;
      captureAttempt();duel=result=saved=branchPoint=attemptTape=null;run={};
      if(ui==='editor'){backTo='title';backIndex=4;show('settings',1);break}
      // A practice clear returns to the same cards as Start Battle.
    case 'start':
      backTo='title';backIndex=0;
      if(!tutorialSeen)return lessonCard();
      show('bosses',firstBoss);break;
    case 'tutorial':return lessonCard();
    case 'drill':return startDrill();
    case 'leaveDojo':return leaveDojo();
    case 'restart':{
      if(!branchPoint||!['pause','lost','won'].includes(ui))return;
      const mode=replayRestartMode();
      if(mode==='practice'){
        captureAttempt();
        resumeBranch({...branchPoint,tick:0,hp:null});
      }else begin({boss:duel.boss,mode},true);
      break;
    }
    case 'retry':
      if(duel?.lesson)return startDrill();
      if(branchPoint){captureAttempt();resumeBranch(branchPoint)}
      else begin(run,true);
      break;
    case 'resume':frozen=false;show('fight');break;
    case 'release':
      if(developer&&!duel&&ui==='settings')editor.ready.then(()=>{
        if(developer&&!duel&&ui==='settings')show('release');
      });
      break;
    case 'tuning':
      if(duel?.lesson||!developer||!['settings','bosses','pause','fight'].includes(ui)||(ui==='fight'&&endDelay))return;
      tuningReturn=ui;tuningIndex=selected;show('tuning');break;
    case 'defaults':
      if(ui!=='tuning')return;
      resetTuning();show('tuning');break;
    case 'title':captureAttempt();duel=result=saved=branchPoint=attemptTape=null;run={};show('title');break;
    case 'back':
      if(ui==='release'){show('settings',2);break}
      if(ui==='tuning'){show(tuningReturn,tuningIndex);break}
      if(ui==='scores'&&duel)board=boards[duel.boss];
      show(backTo,backIndex);break;
    case 'record':
      if(!['won','lost'].includes(ui)||!canRecord())break;
      initials=lastInitials;
      enteringScore=true;show(ui);break;
    case 'cancelScore':
      if(!enteringScore)break;
      enteringScore=false;show(ui,ui==='won'?1:0);break;
    case 'save':
      if((ui!=='won'&&!enteringScore)||saved||!result)break;
      const entry={...result,build:NOVA_BUILD,simulation:NOVA_SIM};
      const local=board.add(entry,initials);
      if(!local&&!onlineScores.sharing){enteringScore=false;show(ui);break}
      saved=local||{name:initials,globalOnly:true};
      globalBoard=!local;
      if(!local){
        try{gameStorage.local().setItem(INITIALS_KEY,initials)}catch{}
      }
      onlineScores.submit(board.boss,initials,entry);
      lastInitials=initials;
      audioEngine.effect('record');
      backTo=ui;backIndex=ui==='won'?1:0;show('scores',2);break;
    case 'scores':
      if(ui==='title'){board=boards.oni;board.load()}
      else if(!result)return;
      backTo=ui;backIndex=selected;show(cmd,2);break;
    case 'guide':case 'settings':backTo=ui;backIndex=selected;show(cmd);break;
    default:if(Object.hasOwn(config,cmd)) {
      config[cmd]=!config[cmd];options();
      show('settings',selected);
    }
  }
}
let backIndex=0;
function pause(){
  if(ui==='lesson')return leaveDojo();
  if(ui==='fight'&&!endDelay) show('pause');
  else if(ui==='pause') show('fight');
  else if(['guide','settings','scores','bosses','tuning','release','library'].includes(ui))command('back');
}
function updateLossSpeaker(){
  const button=$('lossSpeaker');
  if(!button)return;
  button.disabled=!config.sound||!config.music;
  const muted=screenMusic.lossMuted||button.disabled;
  button.innerHTML=icon(muted?'mute':'sound');
  button.ariaLabel=button.title=muted?MENUS.unmuteLoss:MENUS.muteLoss;
}
function mute(){
  config.sound=!config.sound;audioEngine.unlock();options();
  if(ui==='settings')show('settings',selected);
}
async function fullscreen(){
  if(!document.fullscreenEnabled)return;
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{}
}
document.addEventListener('fullscreenchange',()=>{
  $('full').innerHTML=icon(document.fullscreenElement?'shrink':'expand');
  fullscreenLabel();
});
$('sfx').onclick=mute;
$('full').onclick=fullscreen;
$('halt').onclick=pause;
$('defeat').onclick=()=>{if(ui==='defeat')show('won')};
document.addEventListener('click',event=>{
  const slot=event.target.closest('button[data-slot]');
  if(slot){
    editLetter(Number(slot.dataset.slot),Number(slot.dataset.step));
    slot.blur();audioEngine.effect('select');return;
  }
  const b=event.target.closest('button[data-cmd]');
  if(b)command(b.dataset.cmd);
});
function trackChoice(event){
  const i=choices.indexOf(event.target.closest('button'));
  if(i>=0)select(i,true);
}
document.addEventListener('pointerdown',e=>useControls(false,e.pointerType==='touch'||coarse),true);
document.addEventListener('pointermove',e=>{
  if(ui!=='fight'&&(e.movementX||e.movementY))useControls(false,e.pointerType==='touch'||coarse);
  if(!prompts.pad)trackChoice(e);
});
document.addEventListener('focusin',trackChoice);
const bindings={KeyJ:'parry',KeyK:'redirect',KeyL:'vault'};
document.addEventListener('keydown',e=>{
  if(!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)useControls(false,false);
  if(ui==='editor')return editor.key(e);
  if(e.ctrlKey||e.altKey||e.metaKey||e.code==='Tab')return;
  if(review)return reviewKey(e);
  if(e.target.id==='practiceSeed'&&e.code!=='Escape')return;
  const key=e.code;
  if(ui==='title'&&jukebox.visible){
    if(key==='Escape'||menuDirections[key]||key==='Space'||key==='Enter'){
      e.preventDefault();
      if(!e.repeat)jukebox.navigate(menuDirections[key],key==='Space'||key==='Enter',key==='Escape');
      return;
    }
  }else if(ui==='title'&&e.target.closest?.('#speaker')&&['Space','Enter'].includes(key)){
    e.preventDefault();if(!e.repeat)e.target.click();return;
  }
  if(ui==='release'&&key!=='Escape'&&e.target.closest?.('#releaseForm'))return;
  if(ui==='tuning'&&key!=='Escape'&&key!=='KeyT'&&e.target.matches?.('input,select'))return;
  if((key==='Space'||key==='Enter')&&e.target.closest?.('#transport'))return;
  if(key==='KeyT'&&developer&&['tuning','settings','bosses','pause','fight'].includes(ui)){
    if(!e.repeat)command(ui==='tuning'?'back':'tuning');
    return;
  }
  if(key==='Space'&&document.activeElement?.type==='checkbox')return;
  if(['Space','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape'].includes(key))e.preventDefault();
  if(e.repeat)return;
  if(ui==='defeat'){
    e.preventDefault();
    show('won');
    return;
  }
  if(ui==='lost'&&key==='Space')return command('retry');
  if(enteringScore&&key==='Escape')return command('cancelScore');
  if((ui==='won'||enteringScore)&&document.querySelector('.entry')){
    const ch=e.key.toUpperCase();
    if(/^[A-Z]$/.test(ch)){
      e.preventDefault();document.activeElement.blur();
      editLetter(letter,0,ch);audioEngine.effect('select');return;
    }
    if(selected===0){
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Backspace'].includes(key)){
        e.preventDefault();document.activeElement.blur();
        const change=key==='ArrowUp'?1:key==='ArrowDown'?-1:0;
        editLetter(letter+(change?0:key==='ArrowRight'?1:-1),change);
        audioEngine.effect('select');return;
      }
      if(key==='Escape'){select(1);return}
    }
  }
  if(key==='KeyM')return mute();
  if(key==='KeyF')return fullscreen();
  if(ui==='fight'&&developer&&duel.practice&&!duel.lesson){
    const cmd={KeyP:'freeze',Period:'advance',BracketLeft:'slower',BracketRight:'faster'}[key];
    if(cmd)return practiceControl(cmd);
    if(frozen&&key!=='Escape')return;
  }
  if(key==='Escape'||key==='KeyP')return pause();
  if(ui==='fight') {
    const lost=duel.state==='lost';
    if((endDelay&&!lost)||duel.releaseNameplate())return;
    keys.add(key);
    // Keep a direction tapped and released between two movement samples.
    if(!lost&&duel.p.rollAim&&!rollTap&&menuDirections[key])rollTap=move();
    if(key==='Space')pressRoll();
    else if(bindings[key])action(bindings[key]);
  } else if(key==='Enter'||key==='Space'){
    const focused=document.activeElement;
    if(focused.tagName==='BUTTON'&&!choices.includes(focused))focused.click();
    else choices[selected]?.click();
  } else if(key==='KeyR'&&['pause','lost','won'].includes(ui))command('retry');
  else navigate(menuDirections[key]);
});
const menuDirections={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'};
document.addEventListener('keyup',e=>keys.delete(e.code));
function suspendControls(){
  player.suspend();
  if(review)return watchPlay(false);
  resetInput();
  if(ui==='fight'&&!frozen)pause();
}
window.addEventListener('blur',suspendControls);
window.addEventListener('resize',()=>{if(review)drawReview();else if(duel)view.paint(duel)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendControls()});
function pressRoll(){
  rollTap=null;
  if(duel.state==='lost')return action('roll');
  const [x,y]=move(true);
  duel.press('roll',x,y,!x&&!y);
}
function move(rolling=false){
  if(prompts.pad){
    // Stick deflection controls walking speed. Roll distance stays constant,
    // including when a spot dodge becomes a roll.
    const {x,y}=player;
    const length=rolling||duel.p.rollAim||duel.buffer?.name==='roll'?Math.hypot(x,y):0;
    return length?[x/length,y/length]:[x,y];
  }
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  return [ax+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),ay+held('KeyS','ArrowDown')-held('KeyW','ArrowUp')];
}
function action(name){
  if(duel.state==='lost'){
    duel.timeline?.observeLoss(performance.now(),name);
    return;
  }
  duel.press(name,...move());
}
$('field').addEventListener('pointerdown',e=>{
  if(ui!=='fight'||frozen||e.target.closest('#transport'))return;
  if(duel.releaseNameplate())return;
  if(e.target.dataset.action==='roll')return pressRoll();
  if(e.target.dataset.action){action(e.target.dataset.action);return}
  if(e.pointerType==='mouse') {action('parry');return}
  moveId=e.pointerId;
  $('field').setPointerCapture(moveId);
  ox=e.clientX;oy=e.clientY;
  const r=$('field').getBoundingClientRect();
  const stick=$('stick');
  stick.hidden=false;stick.style.left=ox-r.left+'px';stick.style.top=oy-r.top+'px';
  stick.firstChild.style.transform='';
});
$('field').addEventListener('pointermove',e=>{
  if(e.pointerId!==moveId)return;
  const dx=e.clientX-ox,dy=e.clientY-oy,s=Math.max(26,Math.hypot(dx,dy));
  ax=dx/s;ay=dy/s;
  $('stick').firstChild.style.transform='translate('+ax*26+'px,'+ay*26+'px)';
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('field').addEventListener(event,e=>{
  if(e.pointerId===moveId)resetInput();
});
let prev=0,bank=0;
function frame(now){
  const delta=Math.min(.075,(now-prev)/1000);
  prev=now;
  pollController(now);
  if(ui==='lesson')run.demo.frame(delta);
  else if(review)reviewFrame(delta);
  else if(ui==='fight'&&(!frozen||stepFrames)){
    if(frozen)stepFrames--;
    const dt=frozen?(run.editor?1:2)*RULES.step:delta*(duel.practice&&developer&&!duel.lesson?rate:1);
    bank+=dt;
    const [mx,my]=move();
    while(bank>=RULES.step) {
      bank-=RULES.step;
      if(!endDelay&&!['won','lost'].includes(duel.state)){
        if(rollTap&&duel.p.rollAim&&!mx&&!my)duel.step(RULES.step,...rollTap);
        else duel.step(RULES.step,mx,my);
        rollTap=null;
        if(run.editor){
          editor.observe(duel);
          if(duel.completed&&duel.pattern.scope!=='full'){bank=0;break}
        }
        if(duel.state==='won')captureAttempt();
      }
      if(!duel.held)view.advance(RULES.step,duel);
    }
    if(duel.state==='lost'&&duel.timeline?.record&&attemptTape?.end.state!=='lost'){
      const log=duel.timeline,time=performance.now();
      log.beginLoss(duel,time);
      log.observeLoss(time,'move',mx,my);
      if(time-log.loss.start>=Timeline.afterHitMs)captureAttempt();
    }
    audioEngine.sync(duel);
    view.paint(duel);
    if(duel.lesson){
      lessonResult(dt);
      requestAnimationFrame(frame);return;
    }
    if(run.editor&&developer){
      if(editor.boxes)drawHitboxes(view,duel);
      if(duel.pattern?.scope!=='full'&&(duel.completed||['transition','dying'].includes(duel.state))&&duel.state!=='lost'){
        if(editor.repeat)begin(run,true);
        else command('patterns');
        requestAnimationFrame(frame);return;
      }
    }
    if(duel.state==='lost'||duel.state==='won'){
      endDelay+=dt;
      if(frozen){frozen=false;transport()}
      if(endDelay>(duel.death?.resultsDelay??(duel.death?1.12:.64))){
        captureAttempt();
        result=scoreRun(duel);
        initials=lastInitials;
        justUnlocked=progress.clear(duel);
        if(result)board.load();
        show(duel.state==='won'?'defeat':duel.state);
      }
    }
  }
  requestAnimationFrame(frame);
}
show('title');
requestAnimationFrame(frame);

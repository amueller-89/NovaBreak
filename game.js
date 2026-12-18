'use strict';
const $=id=>document.getElementById(id);
if(gameStorage.fresh)window.addEventListener('pageshow',event=>{
  if(event.persisted)location.reload();
});
const coarse=matchMedia('(pointer:coarse)').matches;
const config={sound:true,music:true,shake:true,scanlines:true,hints:true,vesperDuetBar:true,standardDuetBar:false};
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
let battleMode='standard',bossIndex=modes.length;
const boards=Scoreboard.forRoster(roster,gameStorage.local);
const progress=new Progression(roster,boards,gameStorage.local);
let board=boards.oni,justUnlocked=null;
let result=null,saved=null,letter=0,initials=RESULTS.startingLetters;
let run={};
const keys=new Set(),rollGesture=new KeyboardRoll();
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
function switchBoard(id){
  if(ui!=='scores'||!progress.has(id)||id===board.boss)return;
  board=boards[id];
  if(!board.rows.includes(saved))board.load();
  for(const button of $('scoreBosses').querySelectorAll('button:enabled')){
    button.setAttribute('aria-pressed',button.dataset.cmd==='board/'+id);
  }
  $('scoreTable').innerHTML=leaderTable();
}
function leaderTable(){
  const rows=Array.from({length:BOARD_SIZE},(_,i)=>{
    const row=board.rows[i];
    const pos='<td>'+pad(i+1)+'</td>';
    if(!row)return '<tr class="vacant">'+pos+'<td>'+results.blankName+'</td>'+('<td>'+results.blankScore+'</td>').repeat(3)+'</tr>';
    return '<tr class="'+(row===saved?'record':'')+'">'+pos+'<td>'+row.name+'</td><td class="rank '+row.rank+'">'+results.grades[row.rank]+
      '</td><td>'+runTime(row.ms)+'</td><td>'+points(row.total)+'</td></tr>';
  }).join('');
  const targets=Object.entries(RANKS).map(([rank,min])=>'<span><b class="rank '+rank+'">'+results.grades[rank]+'</b> '+
    (min?formatText(rank==='S'?results.cleanMinimum:results.minimum,{thousands:min/1000}):results.lowest)+'</span>').join('');
  const notice=board.temporary?results.temporary:board.rows.length?results.local:formatText(results.first,{boss:bossName(board.boss)});
  return '<div class="targets" aria-label="'+results.thresholds+'">'+targets+'</div><table class="board"><thead><tr>'+
    results.columns.map(label=>'<th>'+label+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table><div class="notice">'+notice+'</div>';
}
function initialsPanel(){
  const slots=[...initials].map((ch,i)=>{
    const button=(dir,desc)=>'<button data-slot="'+i+'" data-step="'+dir+'" aria-label="'+formatText(desc,{number:i+1})+'">'+icon('up')+'</button>';
    return '<div class="slot">'+button(1,results.next)+'<button data-slot="'+i+'" data-step="0">'+ch+'</button>'+button(-1,results.previous)+'</div>';
  }).join('');
  return '<div class="entry"><div><strong>'+results.initials+'</strong><small>'+escapeHTML(initialsHint())+
    '</small></div><div class="letters">'+slots+'</div></div>';
}
function editLetter(index,step=0,ch){
  letter=(index+3)%3;
  const chars=[...initials];
  chars[letter]=ch||String.fromCharCode(65+(chars[letter].charCodeAt(0)-65+step+26)%26);
  initials=chars.join('');
  if(ch)letter=(letter+1)%3;
  document.querySelectorAll('.slot').forEach((el,i)=>{
    el.classList.toggle('current',i===letter);
    el.children[1].textContent=initials[i];
  });
  select(0);
}
function scoreCard(enter){
  const r=result;
  const line=(label,amount)=>{
    const value=amount?formatText(amount<0?results.deduction:results.bonus,{points:points(Math.abs(amount))}):'0';
    return '<div><span>'+label+'</span><b'+(amount<0?' class="penalty"':'')+'>'+value+'</b></div>';
  };
  const damage=r.hits?formatText(r.hits===1?results.oneHit:results.manyHits,r):results.noHits;
  const notice=enter?'':saved?formatText(results.saved,saved):formatText(results.cutoff,{points:points(board.rows.at(-1).total)});
  return '<div class="scoreline"><div class="badge rank '+r.rank+'">'+results.grades[r.rank]+'</div><div><small>'+results.total+'</small><b>'+
    points(r.total)+'</b></div></div><div class="breakdown">'+
    line(results.clearBonus,r.victory)+line(formatText(results.timeBonus,{time:runTime(r.ms)}),r.speed)+
    line(formatText(results.precision,r),r.precision)+line(damage,-r.penalty)+
    '</div><div class="summary">'+formatText(results.summary,duel.stats)+'</div>'+
    (enter?initialsPanel():'<div class="notice">'+notice+'</div>');
}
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
setupPractice();
options();
function modeFor(boss){
  if(developer)return practiceMode;
  return progress.has(boss,'standard')?battleMode:'story';
}
function syncModes(index){
  if(choices[index].dataset.cmd.startsWith('play/'))bossIndex=index;
  const boss=choices[bossIndex].dataset.cmd.split('/')[1];
  modes.forEach((mode,i)=>{
    choices[i].disabled=!developer&&!progress.has(boss,mode);
    choices[i].setAttribute('aria-pressed',mode===modeFor(boss));
  });
}
function select(i,beep=false){
  const next=(i+choices.length)%choices.length;
  if(choices[next]?.disabled)return;
  if(ui==='bosses')syncModes(next);
  if(beep&&next!==selected) audioEngine.effect('select');
  selected=next;
  choices.forEach((b,j)=>b.classList.toggle('chosen',j===next));
}
function resetInput(preserve=false){
  rollGesture.reset();
  keys.clear();moveId=null;ax=ay=0;if(!preserve)duel?.clearBuffer();
  $('stick').hidden=true;
}
function show(next,index=0,preserve=false){
  scanId++;
  resetInput(preserve);
  if(ui!==next)player.screenChanged();
  ui=next;
  if(next!=='editor')$('editor').hidden=true;
  const title=duel==null;
  const modal=next!=='title'&&next!=='fight';
  $('title').hidden=$('stars').hidden=$('cover').hidden=!title;
  $('field').hidden=title;
  $('tools').hidden=modal;
  $('full').hidden=!document.fullscreenEnabled||!title;
  $('halt').hidden=title;
  $('sfx').hidden=!title;
  const defeat=next==='defeat';
  $('overlay').hidden=!modal||defeat;
  $('touch').hidden=defeat||!prompts.touch;
  $('defeat').hidden=!defeat;
  if(defeat){
    $('defeat').dataset.boss=duel.boss;
    $('defeat').firstChild.textContent=duel.defeatLabel;
  }
  $('cover').inert=$('title').inert=$('field').inert=modal;
  audioEngine.playing=next==='fight'&&!frozen;
  const titleMenu=title&&next!=='editor';
  const afterLoss=next==='lost'||(next==='guide'&&duel?.state==='lost');
  // The boss's final frame, results and post-clear board share one cue.
  const victory=defeat||next==='won'||(next==='scores'&&duel?.state==='won');
  if(victory)screenMusic.set('victory',defeat?1:0);
  else screenMusic.set(titleMenu?'title':afterLoss?'loss':null,afterLoss?1.5:0);
  transport();
  document.activeElement?.blur();
  let heading='',sub='',body='',buttons='',wide=false,bind;
  if(next==='library'){
    heading=replayText.library;sub=menu.title;wide=true;
    ({body,buttons}=replayPanel());
  }else if(next==='bosses'){
    wide=true;heading=menu.start;sub=developer?practiceText.unranked:menu.selectBoss;
    if(developer){
      art.loadPracticeArt();
      body='<button class="gear" data-cmd="tuning" aria-label="'+practiceText.tuning+'" title="'+practiceText.tuningShortcut+'">'+icon('cog')+'</button>';
    }
    bossIndex=modes.length;
    buttons='<div class="modePanel">';
    for(const mode of modes){
      const tip='modeTip-'+mode;
      buttons+='<button class="battleMode" data-cmd="mode/'+mode+'" aria-describedby="'+tip+'">'+
        '<span>'+menu.modes[mode]+'</span></button>'+
        '<span class="modeTip" role="tooltip" id="'+tip+'">'+menu.modeTips[mode]+'</span>';
    }
    buttons+='</div>';
    for(const id of developer?Object.keys(BOSSES):roster){
      if(!developer&&!progress.has(id,'story')){
        buttons+='<button class="opponent locked" disabled><div class="portrait">'+menu.unknownIcon+'</div><span>'+menu.unknown+'</span></button>';
        continue;
      }
      const boss=BOSSES[id];
      if(config.music&&config.sound)boss.Track.prepare?.(audioEngine.ctx);
      const img=art[boss.portrait];
      const portrait='<div class="portrait"><img alt="" src="'+img.src+'"></div>';
      const caption=!developer&&!progress.has(id)?menu.modes.story:escapeHTML(boss.title);
      buttons+=developer?phaseCard(id,portrait):
        '<button class="opponent '+id+'" data-cmd="play/'+id+'/0">'+portrait+'<span>'+bossName(id)+'<small>'+caption+'</small></span></button>';
    }
    buttons+=menuButton('title',menu.back,'back');
  } else if(next==='pause'){
    heading=menu.paused;sub=formatText(menu.phase,{boss:bossName(duel.boss),phase:pad(duel.phase+1)});
    if(duel.practice&&!developer)sub+=' · '+replayText.unranked;
    buttons=menuButton('resume',menu.resume,'play')+retryButton+reviewButton+guideButton+settingsButton+homeButton;
  } else if(next==='release'){
    wide=true;heading=practiceText.release.title;sub=practiceText.release.subtitle;
    ({body,buttons,bind}=releasePanel(editor.store));
  } else if(next==='tuning'){
    wide=true;heading=practiceText.tuning;sub=menu.modes[tuningMode()];
    body=tuningPanel();bind=bindTuning;
    buttons=menuButton('back',practiceText.done,'back')+menuButton('defaults',practiceText.defaults,'retry');
  } else if(next==='settings'){
    heading=menu.settings;sub=menu.title;
    if(developer){
      buttons+=tuningButton;
      if(!duel)buttons+=menuButton('patterns',escapeHTML(PATTERN_TEXT.title),'play')+menuButton('release',practiceText.release.title,'download');
    }
    for(const [k,name] of Object.entries(menu.options)){
      const on=config[k];
      buttons+='<button class="setting" aria-pressed="'+on+'" data-cmd="'+k+'">'+name+'<b>'+(on?menu.on:menu.off)+'</b></button>';
    }
    buttons+=menuButton('back',menu.back,'back');
  } else if(next==='guide'){
    wide=true;heading=manual.title;
    body='<div class="guide">'+guideRows()+'</div>';
    buttons=menuButton('back',menu.back,'back');
  } else if(next==='scores'){
    wide=true;
    heading=menu.scores;
    body='<div id="scoreTable">'+leaderTable()+'</div>';
    buttons=menuButton('back',menu.back,'back');
  } else if(next==='won'&&duel.practice){
    heading=practiceText.clear;sub=developer?practiceText.unranked:replayText.unranked;
    body='<p>'+formatText(practiceText.result,{boss:bossName(duel.boss),time:clockText(duel.elapsed)})+'</p>';
    buttons=menuButton('retry',menu.again,'retry')+reviewButton+(developer?menuButton('practice',practiceText.select,'play'):'')+homeButton;
  } else if(next==='won'&&duel.mode==='story'){
    heading=results.victory;
    sub=justUnlocked?formatText(results.unlocked,{boss:bossName(justUnlocked)}):bossName(duel.boss);
    buttons=menuButton('retry',menu.again,'retry')+reviewButton+homeButton;
  } else if(next==='won'){
    const enter=!saved&&board.qualifies(result);
    heading=results.victory;
    sub=justUnlocked?formatText(results.unlocked,{boss:bossName(justUnlocked)}):formatText(results.attempt,{boss:bossName(duel.boss),attempt:pad(attempt)});
    body=scoreCard(enter);
    buttons=(enter?menuButton('save',results.save,'save'):boardButton)+menuButton('retry',menu.again,'retry')+reviewButton+homeButton;
  } else if(next==='lost'){
    const s=duel.stats;
    bind=()=>{
      updateLossSpeaker();
      $('lossSpeaker').onclick=e=>{
        e.currentTarget.blur();
        screenMusic.toggleLoss();
        updateLossSpeaker();
      };
    };
    heading=results.lost;
    sub=formatText(results.lostAttempt,{attempt:pad(attempt),phase:pad(duel.phase+1)});
    const hints=results.hints;
    const hint=hints[duel.boss]?.[duel.cause]??hints[duel.cause];
    const values=[clockText(duel.elapsed),s.parries,s.perfect,s.counters];
    body='<button class="close" id="lossSpeaker"></button>'+
      '<p>'+(Array.isArray(hint)?hint[duel.phase]:hint)+'</p><div class="stats">'+
      results.stats.map((label,i)=>'<div><b>'+values[i]+'</b>'+label+'</div>').join('')+'</div>';
    buttons=retryButton+reviewButton+guideButton+homeButton;
  }
  if(duel?.mode&&['pause','lost','won'].includes(next))sub=menu.modes[duel.mode]+' · '+sub;
  if(run.editor&&developer&&['pause','lost','won'].includes(next)){
    buttons+=menuButton('patterns',escapeHTML(PATTERN_TEXT.return),'back');
  }
  $('panel').classList.toggle('wide',wide);
  const keepScroll=next==='settings'&&$('panel').dataset.screen===next;
  $('panel').dataset.screen=next;
  const titleHTML='<h2 id="heading">'+heading+'</h2>';
  const header=next==='scores'?'<header class="scoreHeader">'+titleHTML+
    '<div id="scoreBosses">'+scoreIconsHTML(roster,board.boss,progress,BOSSES,menu)+'</div></header>':titleHTML;
  $('panel').innerHTML=modal?
    (['guide','settings','scores','bosses','tuning','release','library'].includes(next)?'<button class="close" aria-label="'+menu.close+'" data-cmd="back">'+icon('close')+'</button>':'')+
    (sub?'<span class="eyebrow">'+sub+'</span>':'')+header+body+'<nav>'+buttons+'</nav>':'';
  if(!keepScroll)$('overlay').scrollTop=0;
  choices=next==='fight'?[]:[...(modal?$('panel'):$('menu')).querySelectorAll('nav button:enabled')];
  if(choices.length)select(index);
  bind?.();
  panelHints();
  if(next==='won'&&document.querySelector('.entry'))editLetter(0);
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
  art.load(boss);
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
      backTo='title';backIndex=0;show('bosses',modes.length);break;
    case 'retry':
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
      if(!developer||!['settings','bosses','pause','fight'].includes(ui))return;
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
    case 'save':
      if(ui!=='won'||saved||!result)break;
      saved=board.add(result,initials);
      if(!saved){show('won');break}
      audioEngine.effect('record');
      backTo='won';backIndex=1;show('scores');break;
    case 'scores':
      if(ui==='title'){board=boards.oni;board.load()}
      else if(!result)return;
      backTo=ui;backIndex=selected;show(cmd);break;
    case 'guide':case 'settings':backTo=ui;backIndex=selected;show(cmd);break;
    default:if(Object.hasOwn(config,cmd)) {
      config[cmd]=!config[cmd];options();
      show('settings',selected);
    }
  }
}
let backIndex=0;
function pause(){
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
  if(ui==='won'&&document.querySelector('.entry')){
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
  if(ui==='fight'&&developer&&duel.practice){
    const cmd={KeyP:'freeze',Period:'advance',BracketLeft:'slower',BracketRight:'faster'}[key];
    if(cmd)return practiceControl(cmd);
    if(frozen&&key!=='Escape')return;
  }
  if(key==='Escape'||key==='KeyP')return pause();
  if(ui==='fight') {
    if(endDelay||duel.releaseNameplate())return;
    const roll=duel.state==='fight'&&!duel.held&&!duel.leadTicks&&rollGesture.down(key,e.timeStamp,keys,duel.p.rollAim);
    keys.add(key);
    if(key==='Space'){
      pressRoll();
    }else if(roll)duel.press('roll',...roll);
    else if(bindings[key])action(bindings[key]);
  } else if(key==='Enter'||key==='Space'){
    const focused=document.activeElement;
    if(focused.tagName==='BUTTON'&&!choices.includes(focused))focused.click();
    else choices[selected]?.click();
  } else if(key==='KeyR'&&['pause','lost','won'].includes(ui))command('retry');
  else navigate(menuDirections[key]);
});
const menuDirections={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'};
function navigate(direction){
  if(!direction)return;
  const step=direction==='left'||direction==='up'?-1:1;
  const vertical=direction==='up'||direction==='down';
  if(ui==='bosses'){
    document.activeElement.blur();
    const last=choices.length-1,perBoss=developer?2:1,columns=2*perBoss;
    const first=modes.length;
    const current=choices.findIndex(b=>b.getAttribute('aria-pressed')==='true');
    if(selected<first)select(vertical?(selected+step+first)%first:bossIndex,true);
    else if(!vertical&&step<0&&selected!==last&&(selected-first)%columns===0)select(current,true);
    else if(!vertical)select(selected+step,true);
    else if(selected===last)select(step>0?current:first+Math.floor((last-first-1)/columns)*columns,true);
    else if(step<0&&selected<first+columns)select(current,true);
    else select(Math.min(last,selected+step*columns),true);
    choices[selected].scrollIntoView({block:'nearest'});
  } else if(ui==='scores'&&!vertical){
    if(progress.count<2)return;
    switchBoard(roster[(roster.indexOf(board.boss)+step+progress.count)%progress.count]);
    $('scoreBosses').querySelector('[aria-pressed="true"]').focus();
    audioEngine.effect('select');
  } else if(vertical&&choices.length){
    document.activeElement.blur();
    select(selected+step,true);
    choices[selected].scrollIntoView({block:'nearest'});
  }
}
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
  rollGesture.reset();
  const [x,y]=move(true);
  duel.press('roll',x,y,!x&&!y);
}
function move(rolling=false){
  if(prompts.pad){
    // Stick deflection controls walking speed. Roll distance stays constant,
    // including the four ticks for aiming a roll pressed from neutral.
    const {x,y}=player;
    const length=rolling||duel.p.rollAim||duel.buffer?.name==='roll'?Math.hypot(x,y):0;
    return length?[x/length,y/length]:[x,y];
  }
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  return [ax+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),ay+held('KeyS','ArrowDown')-held('KeyW','ArrowUp')];
}
function action(name){
  duel.press(name,...move());
}
$('field').addEventListener('pointerdown',e=>{
  if(ui!=='fight'||frozen||e.target.closest('#transport'))return;
  if(duel.releaseNameplate())return;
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
  if(review)reviewFrame(delta);
  else if(ui==='fight'&&(!frozen||stepFrames)){
    if(frozen)stepFrames--;
    const dt=frozen?(run.editor?1:2)*RULES.step:delta*(duel.practice&&developer?rate:1);
    bank+=dt;
    const [mx,my]=move();
    while(bank>=RULES.step) {
      bank-=RULES.step;
      if(!endDelay&&!['won','lost'].includes(duel.state)){
        if(rollGesture.aim&&duel.p.rollAim&&!mx&&!my)duel.step(RULES.step,...rollGesture.aim);
        else duel.step(RULES.step,mx,my);
        rollGesture.aim=null;
        if(duel.state!=='fight'||duel.held)rollGesture.reset();
        if(run.editor){
          editor.observe(duel);
          if(duel.completed&&duel.pattern.scope!=='full'){bank=0;break}
        }
        if(duel.state==='lost'||duel.state==='won')captureAttempt();
      }
      if(!duel.held)view.advance(RULES.step,duel);
    }
    audioEngine.sync(duel);
    view.paint(duel);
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

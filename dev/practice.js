'use strict';
let developer=false,infiniteHealth=false;
let frozen=false,stepFrames=0,tuningReturn='settings',tuningIndex=0,practiceMode='standard';
function transport(){
  const practice=duel?.practice&&!duel.lesson&&developer&&ui!=='defeat';
  $('transport').hidden=!practice;
  audioEngine.rate=practice?rate:1;
  $('halt').innerHTML=icon(practice?'bars':'pause');
  $('halt').ariaLabel=practice?MENUS.pauseMenu:MENUS.pause;
  $('halt').title=prompts.pad?padShortcut($('halt').ariaLabel,padKeys.pause):formatText(MENUS.pauseShortcut,{action:$('halt').ariaLabel});
  if(!practice)return;
  $('modeLabel').title=duel.infiniteHealth?PRACTICE.infiniteHealth:PRACTICE.mode;
  $('freeze').innerHTML=icon(frozen?'play':'pause');
  $('freeze').ariaLabel=frozen?PRACTICE.resume:PRACTICE.freeze;
  $('advance').title=prompts.pad?padShortcut(PRACTICE.step,padKeys.advance):PRACTICE.stepShortcut;
  $('rate').title=prompts.pad?padShortcut(PRACTICE.speed,formatText(CONTROLLER.speed,padKeys)):PRACTICE.speedShortcut;
  $('tweak').title=prompts.pad?padShortcut(PRACTICE.tuning,padKeys.tuning):PRACTICE.tuningShortcut;
  $('freeze').title=prompts.pad?padShortcut($('freeze').ariaLabel,padKeys.freeze):formatText(PRACTICE.freezeShortcut,{action:$('freeze').ariaLabel});
  $('transport').classList.toggle('frozen',frozen);
  $('rate').textContent=formatText(PRACTICE.rate,{speed:rate});
}
function practiceControl(cmd){
  if(ui!=='fight'||!developer||!duel.practice||endDelay)return;
  if(cmd==='tweak'){command('tuning');return}
  if(cmd==='rate'||cmd==='faster'||cmd==='slower'){
    const index=rates.indexOf(rate);
    const next=cmd==='rate'&&index===0?rates.length-1:index+(cmd==='faster'?1:-1);
    rate=rates[clamp(next,0,rates.length-1)];
    persistTuning();
    return;
  }
  frozen=cmd==='advance'||!frozen;
  stepFrames=cmd==='advance'?stepFrames+1:0;
  resetInput();
  audioEngine.playing=!frozen;
  transport();
}
function experimentalBuild(){return document.documentElement.hasAttribute('data-experimental')}
function developerMode(on){
  developer=on;
  $('devBadge').hidden=!on;
  $('hilt').setAttribute('aria-pressed',String(on));
  if(!on)infiniteHealth=false;
  if(!experimentalBuild()){
    try{gameStorage.session().novaDev=on?'1':'0'}catch{}
  }
}
function healthToggle(){
  return '<label class="health"><input type="checkbox" id="invulnerable" '+(infiniteHealth?'checked':'')+'> '+practiceText.infiniteHealth+'</label>';
}
function setInfiniteHealth(on){
  if(!developer)return;
  infiniteHealth=on;
  if(duel?.practice){
    duel.setInfiniteHealth(on);
    view.paint(duel);
    transport();
  }
}
function phaseCard(id,portrait){
  const profile=editor.store.current(id);
  const title=profile?' <small>'+escapeHTML(profile.data.name)+'</small>':'';
  const phases=BOSSES[id].hp.map((_,i)=>{
    const label=formatText(menu.phase,{boss:bossName(id),phase:i+1});
    return '<button aria-label="'+label+'" data-cmd="play/'+id+'/'+i+'">'+formatText(practiceText.phase,{phase:i+1})+'</button>';
  });
  return '<div class="opponent devBoss '+id+'">'+portrait+'<span>'+bossName(id)+title+'</span><div class="phases">'+phases.join('')+'</div></div>';
}
function setupPractice(){
  $('hilt').ariaLabel=PRACTICE.toggle;
  $('devBadge').textContent=PRACTICE.badge;
  $('transport').ariaLabel=PRACTICE.controls;
  $('modeLabel').textContent=PRACTICE.indicator;
  $('advance').ariaLabel=PRACTICE.step;
  $('tweak').ariaLabel=PRACTICE.tuning;
  let initial=experimentalBuild();
  if(!initial)try{initial=gameStorage.session().novaDev==='1'}catch{}
  developerMode(initial);
  $('hilt').onclick=()=>{
    if(ui!=='title')return;
    developerMode(!developer);
    $('hilt').blur();
    audioEngine.unlock();
    audioEngine.effect(developer?'record':'select');
  };
  for(const id of ['freeze','advance','rate','tweak'])$(id).onclick=()=>{$(id).blur();practiceControl(id)};
}

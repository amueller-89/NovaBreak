'use strict';
let developer=false,infiniteHealth=false;
let frozen=false,stepFrames=0,tuningReturn='practice';
function transport(){
  const practice=duel?.practice&&developer&&ui!=='defeat';
  $('transport').hidden=!practice;
  audioEngine.rate=practice?rate:1;
  $('halt').innerHTML=icon(practice?'bars':'pause');
  $('halt').ariaLabel=practice?MENUS.pauseMenu:MENUS.pause;
  $('halt').title=formatText(MENUS.pauseShortcut,{action:$('halt').ariaLabel});
  if(!practice)return;
  $('modeLabel').title=duel.infiniteHealth?PRACTICE.infiniteHealth:PRACTICE.mode;
  $('freeze').innerHTML=icon(frozen?'play':'pause');
  $('freeze').ariaLabel=frozen?PRACTICE.resume:PRACTICE.freeze;
  $('freeze').title=formatText(PRACTICE.freezeShortcut,{action:$('freeze').ariaLabel});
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
function developerMode(on){
  developer=on;
  $('devBadge').hidden=!on;
  $('hilt').setAttribute('aria-pressed',String(on));
  if(!on)infiniteHealth=false;
  try{sessionStorage.novaDev=on?'1':'0'}catch{}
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
function practicePanel(){
  art.loadPracticeArt();
  const body='<div class="practice"><button data-cmd="patterns">'+escapeHTML(PATTERN_TEXT.title)+'</button>'+
    '<button data-cmd="tuning">'+formatText(practiceText.tuningButton,{speed:rate})+'</button>'+
    '<button data-cmd="release">'+icon('download')+practiceText.release.title+'</button></div>'+
    '<div class="practice">'+healthToggle()+
    '<label class="seed">'+replayText.seed+' <input type="number" min="0" max="4294967295" id="practiceSeed" value="'+(practiceSeed??'')+'"></label></div>';
  let buttons='';
  for(const [id,boss] of Object.entries(BOSSES)){
    const profile=editor.store.current(id);
    const suffix=profile?' <small class="pt-practice">'+escapeHTML(profile.data.name)+'</small>':'';
    boss.hp.forEach((_,i)=>buttons+=menuButton('play/'+id+'/'+i,formatText(menu.phase,{boss:bossName(id),phase:pad(i+1)})+suffix,'play'));
  }
  return {body,buttons:buttons+menuButton('title',menu.back,'back')};
}
function setupPractice(){
  $('hilt').ariaLabel=PRACTICE.toggle;
  $('devBadge').textContent=PRACTICE.badge;
  $('transport').ariaLabel=PRACTICE.controls;
  $('modeLabel').textContent=PRACTICE.indicator;
  $('advance').ariaLabel=PRACTICE.step;
  $('advance').title=PRACTICE.stepShortcut;
  $('rate').title=PRACTICE.speedShortcut;
  $('tweak').ariaLabel=PRACTICE.tuning;
  $('tweak').title=PRACTICE.tuningShortcut;
  try{developerMode(sessionStorage.novaDev==='1')}catch{}
  $('hilt').onclick=()=>{
    if(ui!=='title')return;
    developerMode(!developer);
    $('hilt').blur();
    audioEngine.unlock();
    audioEngine.effect(developer?'record':'select');
  };
  for(const id of ['freeze','advance','rate','tweak'])$(id).onclick=()=>{$(id).blur();practiceControl(id)};
}

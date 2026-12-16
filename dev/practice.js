'use strict';
let developer=false,infiniteHealth=false;
let frozen=false,stepFrames=0,tuningReturn='practice';
function transport(){
  const practice=duel?.practice&&developer&&ui!=='defeat';
  $('transport').hidden=!practice;
  audioEngine.rate=practice?rate:1;
  $('halt').innerHTML=icon(practice?'bars':'pause');
  $('halt').title=practice?'Pause menu (Esc)':'Pause (Esc)';
  $('halt').ariaLabel=practice?'Pause menu':'Pause';
  if(!practice)return;
  $('modeLabel').title=duel.infiniteHealth?'Infinite health':'Practice';
  $('freeze').innerHTML=icon(frozen?'play':'pause');
  $('freeze').title=frozen?'Resume (P)':'Freeze (P)';
  $('freeze').ariaLabel=frozen?'Resume':'Freeze';
  $('transport').classList.toggle('frozen',frozen);
  $('rate').textContent=rate+'×';
}
function practiceControl(cmd){
  if(ui!=='fight'||!duel.practice||endDelay)return;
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
  return '<label class="health"><input type="checkbox" id="invulnerable" '+(infiniteHealth?'checked':'')+'> Infinite health</label>';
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
  const body='<div class="practice">'+healthToggle()+'<button data-cmd="tuning">Tuning · '+rate+'×</button></div>';
  let buttons='';
  for(const [id,boss] of Object.entries(BOSSES)){
    boss.hp.forEach((_,i)=>buttons+=menuButton('play/'+id+'/'+i,boss.name+'  /  Phase '+pad(i+1),'play'));
  }
  return {body,buttons:buttons+menuButton('title','Back','back')};
}
function setupPractice(){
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

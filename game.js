'use strict';
const $=id=>document.getElementById(id);
const coarse=matchMedia('(pointer:coarse)').matches;
const config={sound:true,music:true,shake:true,scanlines:true,hints:true};
try {Object.assign(config,JSON.parse(localStorage.novaBreakOptions||'{}'));}catch{}
const audioEngine=new ArcadeSound(config);
const art=new ArtBank($('screen'),config,coarse);
let view=art;
const roster=Object.keys(BOSSES).filter(id=>!BOSSES[id].devOnly);
const boards=Object.fromEntries(roster.map(id=>[id,new Scoreboard(()=>localStorage,
  id==='oni'?SCORE_KEY:'novaBreak.'+id+'.v1')]));
const boardId=()=>roster.find(id=>board===boards[id]);
const nextBoard=()=>roster[(roster.indexOf(boardId())+1)%roster.length];
let board=boards.oni;
let unlocked=Object.values(boards).some(b=>b.rows.length>0),justUnlocked=false;
try{unlocked=unlocked||localStorage.novaVesperUnlocked==='1'}catch{}
function unlockRoster(){
  if(duel.practice||duel.state!=='won'||duel.boss!=='oni')return;
  justUnlocked=!unlocked;
  unlocked=true;
  try{localStorage.novaVesperUnlocked='1'}catch{}
}
let result=null,saved=null,letter=0,initials='AAA';
let developer=false,infiniteHealth=false,run={};
const rates=[.25,.5,.75,1];
const tuningKey='novaBreak.practice.v1';
let frozen=false,stepFrames=0,tuningReturn='practice';
let preferences={};
try{preferences=JSON.parse(localStorage[tuningKey]||'{}')||{}}catch{}
let rate=rates.includes(preferences.rate)?preferences.rate:1;
const settings=tuneValues(preferences.settings);
const shares=Object.fromEntries(Object.keys(BOSSES).map(id=>[id,tuneValues({dodge:preferences.shares?.[id]}).dodge]));
function bossTuning(id){
  return {...settings,dodge:shares[id]};
}
function persistTuning(){
  try{localStorage[tuningKey]=JSON.stringify({settings,shares,rate})}catch{}
  if(duel?.practice)duel.tune(bossTuning(duel.boss));
  if(frozen&&duel?.practice)view.paint(duel);
  transport();
}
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
try{developerMode(sessionStorage.novaDev==='1')}catch{}
$('hilt').onclick=()=>{
  if(ui!=='title')return;
  developerMode(!developer);
  $('hilt').blur();
  audioEngine.unlock();
  audioEngine.effect(developer?'record':'select');
};
const keys=new Set();
let ui='title',backTo='title',duel,attempt=0,selected=0,choices=[],endDelay=0;
let buffer=null;
let moveId=null,ox=0,oy=0,ax=0,ay=0;
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const menuButton=(id,label,symbol)=>'<button data-cmd="'+id+'">'+icon(symbol)+label+'</button>';
const guideButton=menuButton('guide','How to play','book');
const settingsButton=menuButton('settings','Settings','cog');
const homeButton=menuButton('title','Main menu','home');
const retryButton=menuButton('retry','Retry','retry');
const boardButton=menuButton('scores','High scores','trophy');
const tuningButton=menuButton('tuning','Tuning','cog');
$('menu').innerHTML=menuButton('start','Start battle','play')+guideButton+boardButton+settingsButton;
const points=value=>value.toLocaleString('en-US');
const runTime=ms=>clockText(ms/1000)+'.'+String(ms%1000).padStart(3,'0').slice(0,2);
const pad=n=>String(n).padStart(2,'0');
function leaderTable(){
  const rows=Array.from({length:BOARD_SIZE},(_,i)=>{
    const row=board.rows[i];
    const pos='<td>'+pad(i+1)+'</td>';
    if(!row)return '<tr class="vacant">'+pos+'<td>---</td><td>—</td><td>—</td><td>—</td></tr>';
    return '<tr class="'+(row===saved?'record':'')+'">'+pos+'<td>'+row.name+'</td><td class="rank '+row.rank+'">'+row.rank+
      '</td><td>'+runTime(row.ms)+'</td><td>'+points(row.total)+'</td></tr>';
  }).join('');
  const targets=Object.entries(RANKS).map(([rank,min])=>'<span><b class="rank '+rank+'">'+rank+'</b> '+(min?min/1000+'K+':'&lt;40K')+'</span>').join('');
  return '<div class="targets" aria-label="Rank thresholds">'+targets+'</div><table class="board"><thead><tr><th>No.</th><th>Name</th><th>Rank</th><th>Time</th><th>Score</th></tr></thead><tbody>'+
    rows+'</tbody></table><div class="notice">'+(board.temporary?'Browser storage unavailable. Scores last until reload.':
      board.rows.length?'Saved in this browser':'Defeat '+BOSSES[boardId()].name+' to set the first score.')+'</div>';
}
function initialsPanel(){
  const slots=[...initials].map((ch,i)=>{
    const button=(dir,desc)=>'<button data-slot="'+i+'" data-step="'+dir+'" aria-label="'+desc+' letter '+(i+1)+'">'+icon('up')+'</button>';
    return '<div class="slot">'+button(1,'Next')+'<button data-slot="'+i+'" data-step="0">'+ch+'</button>'+button(-1,'Previous')+'</div>';
  }).join('');
  return '<div class="entry"><div><strong>Enter initials</strong><small>'+(coarse?'Tap the arrows':'Type A–Z or use arrows')+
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
  const line=(label,amount)=>'<div><span>'+label+'</span><b>+'+points(amount)+'</b></div>';
  return '<div class="scoreline"><div class="badge rank '+r.rank+'">'+r.rank+'</div><div><small>Total score</small><b>'+
    points(r.total)+'</b></div></div><div class="breakdown">'+
    line('Victory',r.victory)+line(r.hits?r.hits+' hit'+(r.hits===1?'':'s')+' taken':'No hits taken',r.survival)+
    line('Time · '+runTime(r.ms),r.speed)+line(r.perfect+' perfect parries',r.precision)+
    '</div><div class="summary">'+duel.stats.parries+' parries  ·  '+duel.stats.counters+' specials  ·  '+duel.stats.rolls+' rolls</div>'+
    (enter?initialsPanel():'<div class="notice">'+(saved?'Score recorded for '+saved.name:'Top 10 cutoff · '+points(board.rows.at(-1).total))+'</div>');
}
for(let i=0;i<75;i++){
  const star=document.createElement('i');
  const s=i%9===0?2.3:1.2;
  star.style.cssText='width:'+s+'px;height:'+s+'px;left:'+Math.random()*52+'%;top:'+Math.random()*73+'%;animation-delay:-'+Math.random()*4+'s';
  $('stars').append(star);
}
function options(){
  $('sfx').innerHTML=icon(config.sound?'sound':'mute');
  $('sfx').ariaLabel=config.sound?'Mute':'Unmute';
  $('sfx').title=$('sfx').ariaLabel+' (M)';
  $('crt').hidden=!config.scanlines;
  audioEngine.volume();
  try{localStorage.novaBreakOptions=JSON.stringify(config);}catch{}
}
function healthToggle(){
  return '<label class="health"><input type="checkbox" id="invulnerable" '+(infiniteHealth?'checked':'')+'> Infinite health</label>';
}
function setInfiniteHealth(on){
  if(!developer)return;
  infiniteHealth=on;
  if(duel?.practice){
    duel.infiniteHealth=on;
    view.paint(duel);
    transport();
  }
}
function tuningPanel(){
  const slider=(key,boss)=>{
    const [label,,min,max,step,unit]=TUNING[key];
    const value=boss?shares[boss]:settings[key];
    return '<label class="dial"><span>'+(boss?BOSSES[boss].name:label)+'</span><output>'+value+' '+unit+'</output>'+
      '<input type="range" aria-label="'+(boss?BOSSES[boss].name+' dodge-only orbs':label)+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" data-key="'+key+'" data-boss="'+(boss||'')+'"></label>';
  };
  return '<div class="tune"><h3>Dodge-only orbs <small>Red</small></h3>'+
    Object.keys(BOSSES).map(id=>slider('dodge',id)).join('')+
    '<h3>All practice fights</h3>'+Object.keys(TUNING).filter(key=>key!=='dodge').map(key=>slider(key)).join('')+
    '<label class="dial"><span>Game speed</span><select id="timeScale">'+rates.map(n=>'<option '+(n===rate?'selected':'')+' value="'+n+'">'+n+'×</option>').join('')+'</select></label>'+healthToggle()+'</div>'+
    '<p>Hitbox changes apply immediately. Lockout starts on press and lasts at least the parry window. Successful parries reset immediately.</p>';
}
function bindTuning(){
  for(const slider of document.querySelectorAll('.dial input')){
    slider.oninput=()=>{
      const {key,boss}=slider.dataset;
      if(boss)shares[boss]=slider.valueAsNumber;
      else settings[key]=slider.valueAsNumber;
      slider.previousElementSibling.value=slider.value+' '+TUNING[key][5];
      persistTuning();
    };
  }
  $('timeScale').onchange=e=>{rate=Number(e.target.value);persistTuning()};
}
options();
function select(i,beep=false){
  const next=(i+choices.length)%choices.length;
  if(beep&&next!==selected) audioEngine.effect('select');
  selected=next;
  choices.forEach((b,j)=>b.classList.toggle('chosen',j===next));
}
function resetInput(){
  keys.clear();moveId=null;ax=ay=0;buffer=null;
  $('stick').hidden=true;
}
function show(next,index=0){
  resetInput();
  ui=next;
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
  $('touch').hidden=defeat;
  $('defeat').hidden=!defeat;
  if(defeat){
    $('defeat').dataset.boss=duel.boss;
    $('defeat').firstChild.textContent=duel.defeatLabel;
  }
  $('cover').inert=$('title').inert=$('field').inert=modal;
  audioEngine.playing=next==='fight'&&!frozen;
  transport();
  document.activeElement?.blur();
  let heading='',sub='',body='',buttons='',wide=false;
  if(next==='bosses'){
    wide=true;heading='Select boss';sub='Nova Break  /  Duel';
    for(const id of roster){
      const boss=BOSSES[id];
      const img=art[Object.keys(boss.art)[0]];
      buttons+='<button class="opponent '+id+'" data-cmd="play/'+id+'/0"><div class="portrait"><img alt="" src="'+img.src+'"></div><span>'+boss.name+'<small>'+boss.title+'</small></span></button>';
    }
    buttons+=menuButton('title','Back','back');
  } else if(next==='practice'){
    art.loadPracticeArt();
    wide=true;heading='Start battle';sub='Developer mode  /  Unranked';
    body='<div class="practice">'+healthToggle()+'<button data-cmd="tuning">Tuning · '+rate+'×</button></div>';
    for(const [id,boss] of Object.entries(BOSSES)){
      boss.hp.forEach((_,i)=>buttons+=menuButton('play/'+id+'/'+i,boss.name+'  /  Phase '+pad(i+1),'play'));
    }
    buttons+=menuButton('title','Back','back');
  } else if(next==='pause'){
    heading='Paused';sub=BOSSES[duel.boss].name+'  /  Phase 0'+(duel.phase+1);
    buttons=menuButton('resume','Resume','play')+retryButton+(duel.practice?tuningButton:'')+guideButton+settingsButton+homeButton;
  } else if(next==='tuning'){
    wide=true;heading='Tuning';sub='Practice only';
    body=tuningPanel();
    buttons=menuButton('back','Done','back')+menuButton('defaults','Reset all','retry');
  } else if(next==='settings'){
    heading='Settings';sub='Nova Break';
    const labels={sound:'Sound',music:'Music',hints:'Counter prompts',shake:'Screen shake',scanlines:'Scanlines'};
    if(duel?.practice)labels.infiniteHealth='Infinite health';
    for(const [k,name] of Object.entries(labels)){
      const on=k==='infiniteHealth'?infiniteHealth:config[k];
      buttons+='<button class="setting" aria-pressed="'+on+'" data-cmd="'+k+'">'+name+'<b>'+(on?'ON':'OFF')+'</b></button>';
    }
    buttons+=menuButton('back','Back','back');
  } else if(next==='guide'){
    wide=true;heading='How to play';sub='Combat manual';
    const row=(key,name,text,color)=>'<div class="row"><b style="--color:'+color+'">'+(coarse?'':'<kbd>'+key+'</kbd>')+name+'</b><span>'+text+'</span></div>';
    const tip={vesper:duel?.phase?'Echo twice. Rest two counts before each Echo.':'Echo the melody after two counts of rest.',redline:'Keep tapping in pairs while moving to cyan. Roll up or down one lane and parry mid-roll.',deadair:'Only the LIVE TV can hit you. Hollow shots turn solid when the host snaps to their channel.'};
    const health=duel?.infiniteHealth?'Infinite health is on. Hits count without costing hearts.':'<strong>Two hits kill you.</strong> Both hearts refill between phases.';
    body='<p>Return attacks to deal damage. '+health+' '+(tip[duel?.boss]||(unlocked||developer?'Follow the lit notes. Dark slots are rests.':'Beat Oni-9 to unlock Vesper.'))+'</p><div class="guide">'+
      row('WASD','Move',(coarse?'Drag anywhere to steer.':'Move with WASD or the arrow keys.')+' The gray outline on your back marks your hitbox.','white')+
      row('J','Parry',duel?.boss==='deadair'?'Tap once per solid cyan shot. The trail shows which TV fired it.':'One tap per cyan bullet. For closing cyan rings, tap once per beat as each ring hits the marks. Rolls won’t help.','var(--aqua)')+
      row('Space','Roll','Roll through red orbs or move around them. They cannot be parried. Leave striped lanes before they ignite.','white')+
      row('K','Redirect','Stay in the gold beam’s path. Tap when the closing ring flashes white to reflect it.','var(--gold)')+
      row('L','Vault','Tap when the violet arrows flash white to clear the descending wall of spikes.','var(--purple)')+
      '</div>';
    buttons=menuButton('back','Back','back');
  } else if(next==='scores'){
    wide=true;
    heading='High scores';
    const viewing=boardId();
    sub=BOSSES[viewing].name+'  /  '+(saved&&board.rows.includes(saved)?'Score recorded  /  '+saved.name:'Local top 10');
    body=leaderTable();
    buttons=menuButton('back','Back','back');
    if(unlocked)buttons+=menuButton('swap',BOSSES[nextBoard()].name+' scores','trophy');
  } else if(next==='won'&&duel.practice){
    heading='Clear';sub='Developer mode  /  Unranked';
    body='<p>'+BOSSES[duel.boss].name+' defeated in '+clockText(duel.elapsed)+'.</p>';
    buttons=menuButton('retry','Fight again','retry')+menuButton('practice','Select phase','play')+homeButton;
  } else if(next==='won'){
    const enter=!saved&&board.qualifies(result);
    heading='Victory';
    sub=justUnlocked?'Vesper unlocked':BOSSES[duel.boss].name+'  /  Attempt '+pad(attempt);
    body=scoreCard(enter);
    buttons=(enter?menuButton('save','Save score','save'):boardButton)+menuButton('retry','Fight again','retry')+homeButton;
  } else if(next==='lost'){
    const s=duel.stats;
    heading='Defeated';
    sub='Attempt '+pad(attempt)+'  /  Phase 0'+(duel.phase+1);
    const hints={duet:duel.phase?'Echo the Call twice. Rest two counts before each Echo. Parry cyan rings and redirect gold notes.':
      'Listen for eight counts, rest for two, then echo the melody. Parry cyan rings and redirect gold notes.',
      dodge:'Red orbs cannot be parried. Move into a gap or roll through them. Keep parrying the cyan shots.',
      rail:'Move or roll into the cyan track before the train arrives. Stay there until the clear track changes.',
      spark:'Tap twice, rest one count, repeat. Keep parrying the rings even as you roll between tracks.',
      shot:duel.boss==='deadair'?'Hollow shots are harmless until their TV takes over. Watch NEXT before the snap, then parry cyan and dodge red.':'One tap returns one bullet. Move into a gap before you parry a dense volley.',
      beat:'Tap once per cyan ring as it reaches the marks. The rings follow you through rolls.',
      lanes:'Roll sideways out of the striped lanes. Stay in the gap until the red light fades.',
      redirect:'Redirect the gold beam when the ring flashes white, or roll out of its path.',
      vault:'Vault when the violet arrows flash white, or roll through the falling spikes.'};
    body='<p>'+hints[duel.cause]+'</p><div class="stats"><div><b>'+clockText(duel.elapsed)+'</b>Time</div><div><b>'+s.parries+'</b>Parries</div><div><b>'+s.perfect+'</b>Perfect</div><div><b>'+s.counters+'</b>Specials</div></div>';
    buttons=retryButton+guideButton+homeButton;
  }
  $('panel').classList.toggle('wide',wide);
  $('panel').dataset.screen=next;
  $('panel').innerHTML=modal?
    (['guide','settings','scores','practice','bosses','tuning'].includes(next)?'<button class="close" aria-label="Close" data-cmd="back">'+icon('close')+'</button>':'')+
    '<span class="eyebrow">'+sub+'</span><h2 id="heading">'+heading+'</h2>'+body+'<nav>'+buttons+'</nav>':'';
  if(next!=='settings') $('overlay').scrollTop=0;
  choices=next==='fight'?[]:[...(modal?$('panel'):$('menu')).querySelectorAll('nav button')];
  if(choices.length)select(index);
  if(next==='practice'||next==='tuning')$('invulnerable').onchange=e=>setInfiniteHealth(e.target.checked);
  if(next==='tuning')bindTuning();
  if(next==='won'&&document.querySelector('.entry'))editLetter(0);
}
function begin(options,retry=false){
  if(!developer&&(options.practice||!roster.includes(options.boss||'oni')))return;
  run=options;
  frozen=false;stepFrames=0;bank=0;
  board=boards[run.boss]||boards.oni;
  justUnlocked=false;
  attempt++;
  result=saved=null;
  const boss=BOSSES[run.boss||'oni'];
  art.load(boss);
  view=new boss.View(art);
  endDelay=0;
  audioEngine.restart(run.boss||'oni');
  // Vesper retries skip the intro event that normally sets the bass pulse.
  if(retry&&run.boss==='vesper')audioEngine.phase=run.phase||0;
  duel=new Duel((type,info)=>{
    view.event(type,info);
    audioEngine.effect(type,info);
  },{...run,retry,infiniteHealth:run.practice&&infiniteHealth,tuning:bossTuning(run.boss)});
  show('fight');
}
function command(cmd){
  audioEngine.unlock();
  audioEngine.effect('confirm');
  if(cmd.startsWith('play/')){
    const [,boss,phase]=cmd.split('/');
    if(!developer&&(!unlocked||phase!=='0'||!roster.includes(boss)))return;
    begin({boss,phase:Number(phase),practice:developer});
    return;
  }
  switch(cmd){
    case 'start':
      if(!developer){
        if(unlocked){backTo='title';backIndex=0;show('bosses')}
        else begin({});
        break;
      }
      // Developer sessions can launch any phase directly.
    case 'practice':
      if(!developer)return;
      duel=result=saved=null;backTo='title';backIndex=0;show('practice');break;
    case 'retry':begin(run,true);break;
    case 'resume':frozen=false;show('fight');break;
    case 'tuning':
      if(!developer||!['practice','pause','fight'].includes(ui))return;
      tuningReturn=ui;show('tuning');break;
    case 'infiniteHealth':
      if(ui!=='settings'||!duel?.practice)return;
      setInfiniteHealth(!infiniteHealth);
      show('settings',selected);break;
    case 'defaults':
      if(ui!=='tuning')return;
      Object.assign(settings,tuneValues());
      for(const id in shares)shares[id]=settings.dodge;
      setInfiniteHealth(false);
      rate=1;persistTuning();show('tuning');break;
    case 'title':duel=result=saved=null;show('title');break;
    case 'back':
      if(ui==='tuning'){show(tuningReturn);break}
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
      backTo=ui;backIndex=selected;show(cmd);break;
    case 'swap':
      board=boards[nextBoard()];
      if(!board.rows.includes(saved))board.load();
      show('scores',1);break;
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
  else if(['guide','settings','scores','practice','bosses','tuning'].includes(ui))command('back');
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
  $('full').ariaLabel=document.fullscreenElement?'Exit fullscreen':'Fullscreen';
});
$('sfx').onclick=mute;
$('full').onclick=fullscreen;
$('halt').onclick=pause;
$('defeat').onclick=()=>{if(ui==='defeat')show('won')};
for(const id of ['freeze','advance','rate','tweak'])$(id).onclick=()=>{$(id).blur();practiceControl(id)};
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
document.addEventListener('pointermove',trackChoice);
document.addEventListener('focusin',trackChoice);
const bindings={KeyJ:'parry',Space:'roll',KeyK:'redirect',KeyL:'vault'};
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.code==='Tab')return;
  const key=e.code;
  if(ui==='tuning'&&key!=='Escape'&&key!=='KeyT'&&e.target.matches?.('input,select'))return;
  if((key==='Space'||key==='Enter')&&e.target.closest?.('#transport'))return;
  if(key==='KeyT'&&developer&&['tuning','practice','pause','fight'].includes(ui)){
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
  if(ui==='fight'&&duel.practice){
    const cmd={KeyP:'freeze',Period:'advance',BracketLeft:'slower',BracketRight:'faster'}[key];
    if(cmd)return practiceControl(cmd);
    if(frozen&&key!=='Escape')return;
  }
  if(key==='Escape'||key==='KeyP')return pause();
  if(ui==='fight') {
    if(endDelay||duel.releaseNameplate())return;
    keys.add(key);
    if(bindings[key])action(bindings[key]);
  } else if(key==='Enter'||key==='Space'){
    const focused=document.activeElement;
    if(focused.tagName==='BUTTON'&&!choices.includes(focused))focused.click();
    else choices[selected]?.click();
  } else if(['bosses','practice'].includes(ui)&&['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyA','KeyD','KeyW','KeyS'].includes(key)){
    document.activeElement.blur();
    const step=['ArrowLeft','KeyA','ArrowUp','KeyW'].includes(key)?-1:1;
    const vertical=['ArrowDown','ArrowUp','KeyW','KeyS'].includes(key);
    const columns=getComputedStyle(choices[0].parentNode).gridTemplateColumns.split(' ').length;
    const last=choices.length-1;
    const i=selected+step*(vertical?columns:1);
    if(vertical&&selected===last)select(step>0?0:last-columns,true);
    else if(vertical&&(i<0||i>=last))select(last,true);
    else select(i,true);
    choices[selected].scrollIntoView({block:'nearest'});
  } else if(['ArrowDown','ArrowUp','KeyW','KeyS'].includes(key)){
    document.activeElement.blur();
    select(selected+(['ArrowUp','KeyW'].includes(key)?-1:1),true);
    choices[selected].scrollIntoView({block:'nearest'});
  } else if(key==='KeyR'&&['pause','lost','won'].includes(ui))command('retry');
});
document.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{resetInput();if(ui==='fight'&&!frozen)pause()});
window.addEventListener('resize',()=>{if(duel)view.paint(duel)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ui==='fight'&&!frozen)pause()});
function move(){
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  return [ax+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),ay+held('KeyS','ArrowDown')-held('KeyW','ArrowUp')];
}
function action(name){
  if(duel.state!=='fight')return;
  // Keep one tap made during the short impact freeze or end of recovery.
  buffer={name,life:.078};
  consumeInput();
}
function consumeInput(){
  const {name}=buffer;
  if(name==='roll'){
    const [x,y]=move(),scale=Math.max(1,Math.hypot(x,y));
    duel.p.vx=x/scale;duel.p.vy=y/scale;
  }
  if(duel.act(name))buffer=null;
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
  if(ui==='fight'&&(!frozen||stepFrames)){
    if(frozen)stepFrames--;
    const dt=frozen?2*RULES.step:delta*(duel.practice?rate:1);
    bank+=dt;
    const [mx,my]=move();
    while(bank>=RULES.step) {
      bank-=RULES.step;
      if(buffer){
        buffer.life-=RULES.step;
        if(buffer.life<=0)buffer=null;
        else consumeInput();
      }
      if(!endDelay)duel.step(RULES.step,mx,my);
      if(!duel.held)view.advance(RULES.step,duel);
    }
    audioEngine.rhythm=!!duel.rhythm||!!duel.death;
    view.paint(duel);
    if(duel.state==='lost'||duel.state==='won'){
      endDelay+=dt;
      if(frozen){frozen=false;transport()}
      if(endDelay>(duel.death?.resultsDelay??(duel.death?1.12:.64))){
        result=scoreRun(duel);
        unlockRoster();
        if(result)board.load();
        show(duel.defeatLabel?'defeat':duel.state);
      }
    }
  }
  requestAnimationFrame(frame);
}
show('title');
requestAnimationFrame(frame);

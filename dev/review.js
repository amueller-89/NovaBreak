'use strict';
const replayText=htmlText(REPLAY_TEXT);
const library=new ReplayLibrary({temporary:gameStorage.fresh});
let review=null,archiveTab=false,attemptTape=null,branchPoint=null,practiceSeed=null;
const recordingId=()=>crypto.getRandomValues(new Uint32Array(1))[0];
function captureAttempt(){
  if(!duel?.timeline?.record||!duel.tick)return null;
  if(attemptTape?.ticks===duel.tick&&['lost','won'].includes(attemptTape.end.state))return attemptTape;
  if(!attemptTape||attemptTape.ticks!==duel.tick||attemptTape.commands.length!==duel.timeline.commands.length){
    attemptTape=duel.timeline.tape(duel);
    library.add(attemptTape);
  }
  return attemptTape;
}
function replayTime(tick){
  return clockText(tick/120)+'.'+String(Math.floor(tick%120*100/120)).padStart(2,'0');
}
function exportRun(tape){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(tape)],{type:'application/json'}));
  a.download='nova-'+tape.initial.boss+'-'+tape.ticks+'.nbr';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function replayPanel(){
  const t=replayText;
  const rows=library.rows.filter(r=>r.pinned===archiveTab);
  const tab=(name,active)=>'<button data-cmd="tab/'+name+'" aria-pressed="'+active+'">'+t[name]+'</button>';
  const body='<div class="archiveTabs">'+tab('recent',!archiveTab)+tab('saved',archiveTab)+
    '<button data-cmd="import">'+icon('expand')+t.import+'</button></div>'+
    '<div id="archiveStatus" role="status">'+(library.temporary?t.temporary:'')+'</div>';
  const buttons=rows.map(({tape:r,date,id})=>{
    const compatible=Replay.compatible(r.simulation,NOVA_SIM)&&Recording.supports(r.format);
    const state=r.initial.practice||r.commands.some(c=>c[1]==='takeControl')?'practice':r.end.state;
    const mode=r.initial.mode?menu.modes[r.initial.mode]+' · ':'';
    const label=compatible?t.state[state]||t.state.other:t.older;
    const name=developer||progress.has(r.initial.boss,'story')?bossName(r.initial.boss):menu.unknown;
    const when=new Date(date).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
    return '<button class="runRow" data-cmd="'+(compatible?'watch/':'download/')+id+'">'+icon(compatible?'play':'save')+
      '<span>'+name+'<small>'+when+'</small></span><span>'+replayTime(Replay.duration(r))+'<small>'+mode+label+'</small></span></button>';
  }).join('');
  return {body:body+(rows.length?'':'<p>'+t.empty+'</p>'),buttons:buttons+menuButton('back',menu.back,'back')};
}
function archiveStatus(message){
  const el=review?$('reviewStatus'):$('archiveStatus');
  if(el)el.textContent=message;
}
library.onFailure=()=>archiveStatus(REPLAY_TEXT.temporary);
async function importRun(file){
  if(!file)return;
  try{
    if(file.size>Recording.maxBytes)throw Error('size');
    const tape=Recording.parse(await file.text(),NOVA_SIM);
    if(ui==='library')await openReview(tape,null,true);
  }catch(e){archiveStatus(['version','size'].includes(e.message)?REPLAY_TEXT[e.message]:REPLAY_TEXT.invalid)}
}
function replayCommand(cmd){
  const [action,id]=cmd.split('/');
  if(action==='library'){
    backTo='title';backIndex=selected;
    library.ready.then(()=>{if(ui==='title')show('library')});
    return true;
  }
  if(action==='review'&&['pause','won','lost'].includes(ui)){
    openReview(captureAttempt()||duel.timeline.tape(duel));
    return true;
  }
  if(ui!=='library')return false;
  const row=library.rows.find(r=>r.id===id);
  if(action==='tab'){archiveTab=id==='saved';show('library')}
  else if(action==='watch'&&row)openReview(row.tape,row);
  else if(action==='download'&&row)exportRun(row.tape);
  else if(action==='import')$('replayFile').click();
  else return false;
  return true;
}
let scanId=0;
async function openReview(tape,entry,imported=false){
  const from=ui,choice=selected,scan=++scanId;
  archiveStatus(REPLAY_TEXT.checking);
  let reader;
  try{
    reader=new Replay(tape,NOVA_SIM,{inspect:true,defer:true});
    while(!reader.scan(3600)){
      await new Promise(resolve=>setTimeout(resolve,0));
      if(scan!==scanId||from!==ui)return;
    }
  }catch(e){
    const ticks=e.message.match(/(\d+)–(\d+)$/);
    archiveStatus(ticks?formatText(REPLAY_TEXT.interval,{from:ticks[1],to:ticks[2]}):REPLAY_TEXT.diverged);
    console.error(e);
    return;
  }
  if(imported)entry=await library.add(tape);
  if(scan!==scanId||from!==ui)return;
  const boss=BOSSES[tape.initial.boss];
  art.prepare(boss);
  const screen=new boss.View({...art,motion:new PilotMotion(art.pilot)});
  const late=reader.afterHit.filter(e=>e.name!=='move').map(({tick,ms,name})=>({type:'late',tick,ms,action:name}));
  review={from,choice,tape,entry,reader,screen,playing:false,speed:1,bank:0,
    start:0,end:reader.duration,lead:0,loop:false,hitboxes:false,late,events:reader.log.events.concat(late)};
  player.screenChanged();
  ui='watch';
  screenMusic.set(null);
  $('editor').hidden=true;
  audioEngine.playing=false;
  for(const id of ['title','cover','stars','overlay','touch','transport','tools'])$(id).hidden=true;
  $('field').hidden=false;
  $('field').inert=false;
  $('game').classList.add('watching');
  $('review').hidden=false;
  reviewControls();
  seekReview(from==='library'?0:reader.duration);
  $('watchPlay').focus({preventScroll:true});
}
function exitReview(){
  const r=review;
  review=null;
  $('game').classList.remove('watching','inspecting');
  $('review').hidden=true;
  $('review').replaceChildren();
  audioEngine.playing=false;
  audioEngine.resync(duel);
  show(r.from,r.choice);
  if(r.from==='editor'){$('overlay').hidden=true;editor.open()}
  if(duel)view.paint(duel);
}
function restorePose(screen,d,events){
  screen.reset();
  screen.time=d.motionTicks/120;
  let i=events.findLastIndex(e=>e.tick<=d.tick);
  const end=i;
  while(i>=0&&events[i].pose>=d.motionTicks-120)i--;
  for(i++;i<=end;i++){
    const e=events[i];
    if(e.type==='shatter'&&screen.railMotion)screen.railMotion.impact=e.pose/120;
    screen.motion.event(e.type,e,e.pose/120);
  }
}
function replayRestartMode(){
  // Only a new public run can score. Legacy recordings predate the mode field.
  const {boss,mode='standard',pattern}=branchPoint.reader.tape.initial;
  return !developer&&!pattern&&progress.has(boss,mode)?mode:'practice';
}
function resumeBranch(point){
  const {reader,tick,hp,variation}=point;
  const boss=BOSSES[reader.tape.initial.boss];
  view=new boss.View(art);
  duel=reader.branch(tick,(type,data)=>{view.event(type,data);audioEngine.effect(type,data)});
  restorePose(view,duel,reader.log.events);
  if(hp)duel.setBossHP(hp);
  if(variation){duel.tune(variation.tuning);duel.setInfiniteHealth(variation.infiniteHealth)}
  branchPoint=point;
  attemptTape=result=saved=null;
  justUnlocked=false;
  attempt++;
  bank=endDelay=stepFrames=0;
  frozen=false;
  run={boss:boss.id,practice:true,editor:!!(run.editor&&duel.pattern&&developer)};
  if(run.editor){
    const {pattern,seed,phase}=reader.tape.initial;
    Object.assign(run,{pattern,seed,phase});
    duel.timeline.inspect=true;
  }
  board=boards[boss.id];
  show('fight',0,true);
  audioEngine.resync(duel);
  view.paint(duel);
}
function takeOver(){
  const {reader}=review;
  if($('takeOver').disabled)return;
  const hp=developer&&reader.duel.state==='fight'&&$('branchHP').value?Number($('branchHP').value):null;
  if(hp!==null&&!$('branchHP').reportValidity())return;
  const variation=developer&&$('branchTuning').checked?
    {tuning:bossTuning(reader.duel.boss,reader.duel.mode||practiceMode),infiniteHealth}:null;
  const point={reader,tick:reader.duel.tick,hp,variation};
  exitReview();
  resumeBranch(point);
}
function watchPlay(on){
  const r=review;
  if(on&&r.reader.tick>=r.reader.duration)seekReview(r.loop?loopStart():0);
  r.playing=on;r.bank=0;
  audioEngine.rate=r.speed;
  audioEngine.playing=on;
  audioEngine.resync(r.reader.duel);
  drawReplayKeys(r);
  $('watchPlay').innerHTML=icon(on?'pause':'play');
  $('watchPlay').title=$('watchPlay').ariaLabel=on?REPLAY_TEXT.pause:REPLAY_TEXT.play;
}
function loopStart(){return Math.max(0,review.start-Math.round(review.lead*120))}
function seekReview(tick){
  const r=review;
  if(!Number.isFinite(tick))return;
  r.pending=null;
  if(r.from==='pause'&&Math.round(tick)<r.tape.ticks&&!duel.practice){
    duel.takeControl();
    run={...run,practice:true};
    if(!library.temporary)archiveStatus(REPLAY_TEXT.unranked);
    attemptTape=null;
  }
  const d=r.reader.seek(tick,(name,data)=>{
    r.screen.event(name,data);
    if(r.playing)audioEngine.effect(name,data);
  });
  restorePose(r.screen,d,r.events);
  watchPlay(false);
  drawReview();
}
function reviewFrame(delta){
  const r=review;
  if(!r)return;
  if(r.pending!=null){
    const target=r.pending;r.pending=null;
    seekReview(target);
  }
  if(!r.playing)return;
  r.bank+=delta*r.speed;
  while(r.bank>=RULES.step){
    r.bank-=RULES.step;
    if(r.loop&&r.reader.tick>=r.end){
      seekReview(loopStart());watchPlay(true);break;
    }
    if(!r.reader.step()){watchPlay(false);break}
    const d=r.reader.duel;
    if(!d.held&&!r.reader.extra)r.screen.advance(RULES.step,d);
  }
  audioEngine.sync(r.reader.duel);
  drawReview();
}
function replayKeyLabel(name){
  return !prompts.pad&&name==='roll'?HUD.actions.roll:prompts.keys[name];
}
function lateLabel(e){
  return formatText(REPLAY_TEXT.late,{key:replayKeyLabel(e.action),ms:e.ms});
}
function refreshReviewPrompts(){
  for(const key of review.keycaps){
    const name=key.dataset.key;
    if(HUD.actions[name])key.textContent=replayKeyLabel(name);
  }
  if(developer){
    const select=$('attacks'),index=select.selectedIndex;
    select.length=1;
    select.insertAdjacentHTML('beforeend',analysisTargets(review));
    select.selectedIndex=index;
    review.traceEnd=null;
  }
  drawReview();
}
function replayKeys(){
  const key=(name,label)=>'<kbd data-key="'+name+'">'+label+'</kbd>';
  const arrows=Object.entries(replayText.directions).map(([name,label])=>key(name,label)).join('');
  const actions=['parry','redirect','vault','roll'].map(name=>key(name,escapeHTML(replayKeyLabel(name)))).join('');
  return '<div class="replayKeys" role="group" aria-label="'+replayText.inputs+'"><div>'+arrows+'</div>'+actions+'</div>';
}
function drawReplayKeys(r){
  const trail=18;
  const ages=r.reader.inputsAtCursor(r.playing?trail:0);
  for(const key of r.keycaps){
    const age=ages[key.dataset.key];
    // Use replay time so a seek or loop cannot leave the previous keys lit.
    const light=age===undefined?0:Math.min(1,(trail-age)/13);
    key.classList.toggle('lit',light>=.5);
    key.style.setProperty('--light',light);
  }
}
function reviewControls(){
  const r=review,t=replayText,total=r.reader.duration;
  const btn=(id,label,content=label)=>'<button id="'+id+'" type="button" aria-label="'+label+'" title="'+label+'">'+content+'</button>';
  const duration=replayTime(total);
  const marker=(tick,label,kind)=>'<i class="'+kind+'" title="'+label+'" style="left:'+100*tick/(total||1)+'%"></i>';
  const markers=r.tape.hits.map(([tick],i)=>marker(tick,formatText(t.hit,{number:i+1}),'strike')).join('')+
    r.events.filter(e=>e.type==='phaseBreak').map(e=>marker(e.tick,formatText(t.marker,{phase:2}),'phase')).join('');
  const pinned=r.entry?.pinned;
  $('review').innerHTML='<div class="watchHead">'+btn('watchBack',menu.back,icon('back'))+
    '<strong>'+bossName(r.tape.initial.boss)+(r.tape.initial.mode?' · '+menu.modes[r.tape.initial.mode]:'')+'</strong><span id="reviewStatus" role="status">'+(library.temporary?t.temporary:'')+'</span>'+
    btn('latePress',t.afterHit,'')+(developer?btn('inspect',t.inspect):'')+btn('keep',pinned?t.remove:t.save)+btn('export',t.export)+'</div>'+
    '<div class="watchControls"><div class="rail"><span id="watchTime"></span><div class="track">'+markers+
    '<input aria-label="'+t.timeline+'" id="scrub" type="range" min="0" max="'+total+'" value="0"></div><span>'+duration+'</span></div>'+
    replayKeys()+'<div class="watchButtons">'+btn('rewind',t.rewind)+btn('prevHit',t.previousHit,t.previousSymbol)+btn('prevTick',t.previousTick,t.minusTick)+
    btn('watchPlay',t.play,icon('play'))+btn('nextTick',t.nextTick,t.plusTick)+btn('nextHit',t.nextHit,t.nextSymbol)+
    '<select id="watchSpeed" aria-label="'+t.speed+'">'+[.25,.5,.75,1,1.5,2].map(n=>'<option value="'+n+'" '+(n===1?'selected':'')+'>'+formatText(practiceText.rate,{speed:n})+'</option>').join('')+'</select>'+
    '<input id="jump" aria-label="'+t.time+'" title="'+t.time+'" type="number" step="any" min="0" max="'+total/120+'">'+
    btn('takeOver',t.take,t.take+'<small>'+t.unranked+'</small>')+'</div></div>'+
    (developer?analysisPanel():'');
  r.keycaps=$('review').querySelectorAll('.replayKeys kbd');
  $('watchBack').onclick=exitReview;
  $('watchPlay').onclick=()=>watchPlay(!r.playing);
  const jump=n=>seekReview(r.reader.tick+n);
  $('prevTick').onclick=()=>jump(-1);
  $('nextTick').onclick=()=>jump(1);
  $('rewind').onclick=()=>jump(-600);
  $('prevHit').onclick=()=>seekReview(r.tape.hits.findLast(([n])=>n<r.reader.tick)?.[0]??0);
  $('nextHit').onclick=()=>seekReview(r.tape.hits.find(([n])=>n>r.reader.tick)?.[0]??total);
  $('latePress').onclick=()=>seekReview(r.late.findLast(e=>e.tick<=r.reader.tick)?.tick);
  $('scrub').oninput=e=>{r.pending=e.target.valueAsNumber};
  $('scrub').onchange=e=>{r.pending=null;seekReview(e.target.valueAsNumber)};
  $('jump').onchange=e=>seekReview(Math.round(e.target.valueAsNumber*120));
  $('jump').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
  $('watchSpeed').onchange=e=>{r.speed=Number(e.target.value);watchPlay(r.playing)};
  $('takeOver').onclick=takeOver;
  $('export').onclick=()=>exportRun(r.tape);
  $('keep').onclick=async()=>{
    const button=$('keep');
    if(r.entry?.pinned){
      if(!r.removing){
        r.removing=true;button.textContent=REPLAY_TEXT.confirm;
        setTimeout(()=>{button.textContent=REPLAY_TEXT.remove;r.removing=false},3000);
        return;
      }
      library.remove(r.entry.id);exitReview();return;
    }
    button.disabled=true;
    r.entry=await library.add(r.tape,true);
    button.textContent=REPLAY_TEXT.saved;
    if(library.temporary)archiveStatus(REPLAY_TEXT.temporary);
  };
  if(developer)bindAnalysis();
}
function drawReview(){
  const r=review,d=r.reader.duel,tick=r.reader.tick;
  r.screen.paint(d);
  drawReplayKeys(r);
  const late=r.late.findLast(e=>e.tick<=tick);
  $('latePress').hidden=!late;
  if(late)$('latePress').textContent=lateLabel(late);
  $('watchTime').textContent=replayTime(tick);
  $('scrub').value=tick;
  if(document.activeElement!==$('jump'))$('jump').value=(tick/120).toFixed(3);
  $('takeOver').disabled=['lost','dying','won'].includes(d.state);
  if(developer){$('branchHP').disabled=d.state!=='fight';drawAnalysis(r,d)}
}
function reviewKey(e){
  if(e.code==='Escape'){exitReview();return}
  if(e.target.matches?.('input,select'))return;
  const id={ArrowLeft:'prevTick',ArrowRight:'nextTick',Space:'watchPlay',KeyP:'watchPlay',
    BracketLeft:'prevHit',BracketRight:'nextHit',KeyR:'rewind'}[e.code];
  if(id){e.preventDefault();if(!e.repeat||id.endsWith('Tick'))$(id).click()}
}

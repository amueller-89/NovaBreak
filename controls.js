'use strict';
// Browser-side input and prompt routing. Menus share navigation and commands
// with the keyboard. No simulated keystrokes or device data enter recordings.
function initialsHint(){
  return prompts.pad?formatText(CONTROLLER.initials,padKeys):prompts.touch?RESULTS.touch:RESULTS.keyboard;
}
function guideRows(){
  if(!prompts.pad)return manualRowsHTML(manual,prompts.touch);
  const rows={};
  for(const name of ['move','parry','roll','redirect','vault']){
    rows[name]={...manual[name],key:escapeHTML(name==='move'?CONTROLLER.stick:padKeys[name])};
  }
  rows.move.description=escapeHTML(CONTROLLER.steer);
  return manualRowsHTML(rows,false);
}
function padShortcut(action,button){
  return formatText(CONTROLLER.shortcut,{action,button});
}
function panelHints(){
  updateShareButton();
  const gear=$('panel').querySelector('.gear');
  if(gear)gear.title=prompts.pad?padShortcut(PRACTICE.tuning,padKeys.tuning):PRACTICE.tuningShortcut;
  const close=$('panel').querySelector('.close[data-cmd=back]');
  if(close){
    if(prompts.pad)close.textContent=padKeys.back;
    else close.innerHTML=icon('close');
  }
}
function useControls(pad,touch=false){
  if(prompts.pad===pad&&prompts.touch===touch)return;
  if(pad){
    // Leave the simulation buffer intact while changing devices.
    resetInput(true);
    document.activeElement?.blur();
  }
  prompts.pad=pad;prompts.touch=touch;
  $('game').classList.toggle('controller',pad);
  $('game').classList.toggle('touchInput',touch);
  $('touch').hidden=!touch||!!review||ui==='defeat';
  titleHints();fullscreenLabel();soundLabel();panelHints();
  if(ui==='lesson')tutorialHint();
  if(ui==='guide')$('panel').querySelector('.guide').innerHTML=guideRows();
  const entry=$('panel').querySelector('.entry small');
  if(entry)entry.textContent=initialsHint();
  if(review){
    refreshReviewPrompts();
    if(pad)$('watchPlay').focus({preventScroll:true});
  }else{
    transport();
    if(duel&&(ui!=='fight'||frozen))view.paint(duel);
  }
}

function padFight(input){
  const {actions,pressed}=input;
  if(endDelay){
    if(duel.state==='lost'&&pressed){
      for(const name of actions)if(Timeline.actions.includes(name))action(name);
    }
    return;
  }
  if(actions.includes('pause'))return pause();
  if(developer&&duel.practice&&!duel.lesson){
    if(actions.includes('tuning'))return command('tuning');
    const control=actions.find(a=>['freeze','advance','slower','faster'].includes(a));
    if(control)return practiceControl(control);
  }
  if(frozen||!pressed||duel.releaseNameplate())return;
  for(const name of actions){
    if(name==='roll')pressRoll();
    else action(name);
  }
}

// Review, tuning and export contain native controls outside the menu list.
// Up/down traverses them, left/right adjusts the focused value.
function padPanel(root,direction,confirm){
  const items=[...root.querySelectorAll('button:enabled:not(.close),input:enabled,select:enabled')]
    .filter(el=>el.getClientRects().length);
  const el=items.includes(document.activeElement)?document.activeElement:
    review?$('watchPlay'):choices[selected];
  if(confirm){
    if(el?.matches('button,input[type=checkbox]'))el.click();
    return;
  }
  if(!direction||!items.length)return;
  const step=direction==='left'||direction==='up'?-1:1;
  if(direction==='up'||direction==='down'){
    const next=items[(items.indexOf(el)+step+items.length)%items.length];
    next.focus({preventScroll:true});
    next.scrollIntoView({block:'nearest'});
  }else if(el?.matches('select,input[type=range],input[type=number]')){
    if(el.tagName==='SELECT')el.selectedIndex=clamp(el.selectedIndex+step,0,el.options.length-1);
    else if(el.step==='any')el.value=clamp(Number(el.value)+step,Number(el.min),Number(el.max));
    else el.stepUp(step);
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
  }else if(review)$(step<0?'prevTick':'nextTick').click();
}
function padMenu(input){
  const {actions,direction,pressed}=input;
  const has=name=>actions.includes(name);
  if(ui==='title'&&jukebox.available){
    if(has('tracks'))return jukebox.visible?jukebox.close():jukebox.open();
    if(jukebox.visible)return jukebox.navigate(direction,has('confirm'),has('back'));
  }
  if(ui==='defeat'){
    if(pressed)show('won');
    return;
  }
  if(review){
    if(has('back'))return exitReview();
    if(has('play'))return $('watchPlay').click();
    for(const id of ['prevHit','nextHit','rewind','takeOver'])if(has(id))return $(id).click();
    return padPanel($('review'),direction,has('confirm'));
  }
  if(ui==='editor'){
    if(has('back'))editor.back();
    return;
  }
  if(enteringScore&&has('back'))return command('cancelScore');
  if(has('share')&&document.querySelector('.entry #shareScores'))return command('shareScores');
  if((ui==='won'||enteringScore)&&selected===0&&document.querySelector('.entry')){
    if(has('back'))return select(1,true);
    if(direction){
      const change=direction==='up'?1:direction==='down'?-1:0;
      editLetter(letter+(change?0:direction==='right'?1:-1),change);
      return audioEngine.effect('select');
    }
  }
  if(has('back')){
    if(ui==='won'||ui==='lost')return command('title');
    return pause();
  }
  if(has('pause')&&ui==='pause')return command('resume');
  if(has('tuning')&&developer&&['bosses','settings','pause','tuning'].includes(ui)){
    return command(ui==='tuning'?'back':'tuning');
  }
  if(has('retry')&&['pause','lost','won'].includes(ui))return command('retry');
  if(ui==='tuning'||ui==='release')return padPanel($('panel'),direction,has('confirm'));
  if(has('confirm'))return choices[selected]?.click();
  if(ui==='library'&&(direction==='left'||direction==='right')){
    return command('tab/'+(direction==='left'?'recent':'saved'));
  }
  navigate(direction);
}
function pollController(now){
  if(document.hidden||!document.hasFocus()||!navigator.getGamepads)return;
  let pads;
  // Embedders may deny gamepad access through Permissions Policy.
  try{pads=navigator.getGamepads()}catch{pads=[]}
  const contexts=review?['review']:ui==='fight'?['fight']:['menu'];
  if(ui==='fight'&&developer&&duel.practice&&!duel.lesson)contexts.push('practice');
  const input=player.poll(pads,now,contexts);
  if(!input)return;
  if(input.disconnected){
    if(prompts.pad){
      suspendControls();
      useControls(false,coarse);
    }
    return;
  }
  if(input.active){
    useControls(true);
    enableAudio();
  }
  if(!prompts.pad||(!input.pressed&&!input.direction))return;
  if(ui==='fight')padFight(input);
  else padMenu(input);
}

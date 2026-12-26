'use strict';
// Browser menus share selection and navigation across input devices.
// game.js owns session transitions and dispatches the resulting commands.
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
function navigate(direction){
  if(!direction)return;
  const step=direction==='left'||direction==='up'?-1:1;
  const vertical=direction==='up'||direction==='down';
  if(ui==='bosses'){
    document.activeElement.blur();
    const last=choices.length-1,perBoss=developer?2:1,columns=2*perBoss;
    const first=firstBoss;
    const current=choices.findIndex(b=>b.getAttribute('aria-pressed')==='true');
    if(selected<first)select(vertical?(selected+step+first)%first:bossIndex,true);
    else if(!vertical&&step<0&&selected!==last&&(selected-first)%columns===0)select(current,true);
    else if(!vertical)select(selected+step,true);
    else if(selected===last)select(step>0?current:first+Math.floor((last-first-1)/columns)*columns,true);
    else if(step<0&&selected<first+columns)select(current,true);
    else select(Math.min(last,selected+step*columns),true);
    choices[selected].scrollIntoView({block:'nearest'});
  } else if(ui==='lesson')select(selected+step,true);
  else if(ui==='scores'&&!vertical){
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

function switchBoard(id){
  if(ui!=='scores'||!progress.has(id)||id===board.boss)return;
  board=boards[id];
  if(!board.rows.includes(saved))board.load();
  for(const button of $('scoreBosses').querySelectorAll('button:enabled')){
    button.setAttribute('aria-pressed',button.dataset.cmd==='board/'+id);
  }
  $('scoreTable').innerHTML=leaderTable();
  if(globalBoard)refreshGlobal();
}
async function refreshGlobal(){
  const table=$('scoreTable'),boss=board.boss;
  const success=await onlineScores.load(boss);
  if(globalBoard&&table===$('scoreTable')&&boss===board.boss)table.innerHTML=leaderTable(!success);
}
function leaderTable(unavailable=false){
  const scores=globalBoard?onlineScores.cache.get(board.boss):board.rows;
  const rows=Array.from({length:BOARD_SIZE},(_,i)=>{
    const row=scores?.[i];
    const pos='<td>'+pad(i+1)+'</td>';
    if(!row)return '<tr class="vacant">'+pos+'<td>'+results.blankName+'</td>'+('<td>'+results.blankScore+'</td>').repeat(3)+'</tr>';
    const rank=row.phase!=null?formatText(results.attemptPhase,{phase:row.phase+1}):results.grades[row.rank]??escapeHTML(row.rank);
    return '<tr class="'+(row===saved?'record':'')+'">'+pos+'<td>'+row.name+'</td><td class="rank '+(row.rank||'attempt')+'">'+rank+
      '</td><td>'+runTime(row.ms)+'</td><td>'+points(row.total)+'</td></tr>';
  }).join('');
  const targets=Object.entries(RANKS).map(([rank,min])=>'<span><b class="rank '+rank+'">'+results.grades[rank]+'</b> '+
    (min?formatText(rank==='S'?results.cleanMinimum:results.minimum,{thousands:min/1000}):results.lowest)+'</span>').join('');
  const notice=globalBoard?(unavailable?results.unavailable:!scores?results.loading:scores.length?results.world:results.first):
    board.temporary?results.temporary:board.rows.length?results.local:results.first;
  return '<div class="targets" aria-label="'+results.thresholds+'">'+targets+'</div><table class="board"><thead><tr>'+
    results.columns.map(label=>'<th>'+label+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table><div class="notice">'+notice+'</div>';
}
function canRecord(){
  return !saved&&!!result&&(board.qualifies(result)||onlineScores.sharing);
}
function shareButton(){
  if(gameStorage.fresh)return '';
  return '<button id="shareScores" class="setting" data-cmd="shareScores"><span></span><b></b></button>';
}
function updateShareButton(){
  const button=$('shareScores');
  if(!button)return;
  button.setAttribute('aria-pressed',onlineScores.sharing);
  button.firstChild.textContent=prompts.pad&&ui!=='settings'?padShortcut(RESULTS.share,padKeys.share):RESULTS.share;
  button.lastChild.textContent=onlineScores.sharing?MENUS.on:MENUS.off;
  if(ui!=='settings')button.blur();
}
function initialsPanel(){
  const slots=[...initials].map((ch,i)=>{
    const button=(dir,desc)=>'<button data-slot="'+i+'" data-step="'+dir+'" aria-label="'+formatText(desc,{number:i+1})+'">'+icon('up')+'</button>';
    return '<div class="slot">'+button(1,results.next)+'<button data-slot="'+i+'" data-step="0">'+ch+'</button>'+button(-1,results.previous)+'</div>';
  }).join('');
  return '<div class="entry"><div><strong>'+results.initials+'</strong><small>'+escapeHTML(initialsHint())+
    '</small>'+shareButton()+'</div><div class="letters">'+slots+'</div></div>';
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
  const notice=enter?'':saved&&!saved.globalOnly?formatText(results.saved,saved):formatText(results.cutoff,{points:points(board.rows.at(-1).total)});
  return '<div class="scoreline"><div class="badge rank '+r.rank+'">'+results.grades[r.rank]+'</div><div><small>'+results.total+'</small><b>'+
    points(r.total)+'</b></div></div><div class="breakdown">'+
    line(results.clearBonus,r.victory)+line(formatText(results.timeBonus,{time:runTime(r.ms)}),r.speed)+
    line(formatText(results.precision,r),r.precision)+line(damage,-r.penalty)+
    '</div><div class="summary">'+formatText(results.summary,duel.stats)+'</div>'+
    (enter?initialsPanel():'<div class="notice">'+notice+'</div>');
}

function battleMenu(){
  let body='';
  const sub=developer?practiceText.unranked:menu.selectBoss;
  if(developer){
    art.loadPracticeArt();
    body='<button class="gear" data-cmd="tuning" aria-label="'+practiceText.tuning+'" title="'+practiceText.tuningShortcut+'">'+icon('cog')+'</button>';
  }
  bossIndex=firstBoss;
  let buttons='<div class="modePanel">';
  for(const mode of modes){
    const tip='modeTip-'+mode;
    buttons+='<button class="battleMode" data-cmd="mode/'+mode+'" aria-describedby="'+tip+'">'+
      '<span>'+menu.modes[mode]+'</span></button>'+
      '<span class="modeTip" role="tooltip" id="'+tip+'">'+menu.modeTips[mode]+'</span>';
  }
  buttons+=menuButton('tutorial',escapeHTML(TUTORIAL.title),'book')+'</div>';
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
  return {sub,body,buttons};
}

function retryOptions(fallback=retryButton){
  if(!branchPoint)return fallback;
  const mode=replayRestartMode();
  if(!branchPoint.tick&&mode==='practice')return fallback;
  return menuButton('retry',replayText.retryCheckpoint,'retry')+
    menuButton('restart',replayText.restart[mode],'restart');
}
function renderMenu(next,index,modal){
  let heading='',sub='',body='',buttons='',wide=false,bind;
  if(next==='lesson'){
    ({heading,sub,body,buttons,bind}=lessonPanel());
  }else if(next==='pause'&&duel.lesson){
    heading=menu.paused;sub=escapeHTML(lessonNumber(run.lesson));
    buttons=menuButton('resume',menu.resume,'play')+retryButton+menuButton('leaveDojo',escapeHTML(TUTORIAL.quit),'back');
  }else if(next==='library'){
    heading=replayText.library;sub=menu.title;wide=true;
    ({body,buttons}=replayPanel());
  }else if(next==='bosses'){
    wide=true;heading=menu.start;
    ({sub,body,buttons}=battleMenu());
  } else if(next==='pause'){
    heading=menu.paused;sub=formatText(menu.phase,{boss:bossName(duel.boss),phase:pad(duel.phase+1)});
    if(duel.practice&&!developer)sub+=' · '+replayText.unranked;
    buttons=menuButton('resume',menu.resume,'play')+retryOptions()+reviewButton+guideButton+settingsButton+homeButton;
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
    buttons+=shareButton();
    if(onlineScores.token)buttons+='<button id="deleteScores" data-cmd="deleteScores">'+results.remove+'</button>';
    buttons+=menuButton('back',menu.back,'back');
  } else if(next==='guide'){
    wide=true;heading=manual.title;
    body='<div class="guide">'+guideRows()+'</div>';
    buttons=menuButton('back',menu.back,'back');
  } else if(next==='scores'){
    wide=true;
    heading=menu.scores;
    body='<div id="scoreTable">'+leaderTable()+'</div>';
    const tab=(cmd,label,on)=>'<button data-cmd="'+cmd+'" aria-pressed="'+on+'">'+label+'</button>';
    buttons=tab('localBoard',results.localTab,!globalBoard)+tab('globalBoard',results.globalTab,globalBoard)+menuButton('back',menu.back,'back');
    if(globalBoard)bind=refreshGlobal;
  } else if(next==='won'&&duel.practice){
    heading=practiceText.clear;sub=developer?practiceText.unranked:replayText.unranked;
    body='<p>'+formatText(practiceText.result,{boss:bossName(duel.boss),time:clockText(duel.elapsed)})+'</p>';
    buttons=retryOptions(menuButton('retry',menu.again,'retry'));
    buttons+=reviewButton+(developer?menuButton('practice',practiceText.select,'play'):'')+homeButton;
  } else if(next==='won'&&duel.mode==='story'){
    heading=results.victory;
    sub=justUnlocked?formatText(results.unlocked,{boss:bossName(justUnlocked)}):bossName(duel.boss);
    buttons=menuButton('retry',menu.again,'retry')+reviewButton+homeButton;
  } else if(next==='won'){
    const local=board.qualifies(result);
    const enter=canRecord()&&(local||enteringScore);
    heading=results.victory;
    sub=justUnlocked?formatText(results.unlocked,{boss:bossName(justUnlocked)}):formatText(results.attempt,{boss:bossName(duel.boss),attempt:pad(attempt)});
    body=scoreCard(enter);
    buttons=(enter?menuButton('save',local?results.save:results.submit,'save'):boardButton)+menuButton('retry',menu.again,'retry');
    if(!enter&&canRecord())buttons+=menuButton('record',results.submit,'save');
    buttons+=reviewButton+homeButton;
  } else if(next==='lost'){
    const s=duel.stats;
    bind=()=>{
      if(!$('lossSpeaker'))return;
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
    const offer=canRecord();
    if(enteringScore&&offer){
      body=initialsPanel();
      buttons=menuButton('save',board.qualifies(result)?formatText(results.saveAttempt,{points:points(result.total)}):results.submit,'save')+
        menuButton('cancelScore',menu.back,'back');
    }else{
      const best=offer&&board.rows.length&&result.total>board.rows[0].total;
      const label=offer?(board.qualifies(result)?formatText(results.saveAttempt,{points:points(result.total)}):results.submit):'';
      const record=offer?menuButton('record',label+(best?'<small>'+results.newBest+'</small>':''),'save'):'';
      buttons=retryOptions()+record+reviewButton+guideButton+homeButton;
    }
  }
  if(duel?.mode&&!duel.lesson&&['pause','lost','won'].includes(next))sub=menu.modes[duel.mode]+' · '+sub;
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
  if((next==='won'||next==='lost')&&document.querySelector('.entry'))editLetter(0);
}

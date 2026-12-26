'use strict';
function analysisTargets(r){
  const events=r.events;
  let hit=0;
  const labels=REPLAY_TEXT.actionNames;
  const option=(tick,name)=>'<option value="'+tick+'">'+replayTime(tick)+' · '+escapeHTML(name)+'</option>';
  return events.flatMap(e=>{
    const kind=e.attack?.split('/')[2];
    if(e.type==='attack'&&kind!=='special')return option(e.tick,labels[kind]||kind);
    if(e.type==='warn')return option(e.tick,prompts.keys[e.kind]);
    if(e.type==='judgement')return option(e.tick,labels.judgement+' '+(e.index+1)+' · '+prompts.keys[e.action]);
    if(e.type==='hurt')return option(e.tick,formatText(REPLAY_TEXT.hit,{number:++hit}));
    if(['snap','phaseBreak','station'].includes(e.type))return option(e.tick,labels[e.type]);
    return [];
  }).join('');
}
function analysisPanel(){
  const t=replayText;
  return '<aside id="analysis" hidden><strong>'+t.analysis+'</strong><output id="clocks"></output>'+
    '<label>'+t.tick+' <input id="jumpTick" type="number" step="1" min="0" max="'+review.reader.duration+'"></label>'+
    '<label>'+t.seed+' '+review.tape.initial.seed+' <button id="reuse">'+t.reuse+'</button></label>'+
    '<label><input id="hitboxes" type="checkbox"> '+t.core+'</label>'+
    '<select id="attacks" aria-label="'+t.attack+'"><option value="">'+t.attack+'</option>'+
    analysisTargets(review)+
    '</select><div><button id="markA">'+t.start+'</button> <button id="markB">'+t.end+'</button> <button id="loop">'+t.loop+'</button></div>'+
    '<output id="bounds"></output><label>'+t.lead+' <input id="lead" type="number" min="0" step=".1" value="0"></label>'+
    '<strong>'+t.variation+'</strong><label>'+t.health+' <input id="branchHP" type="number" min="1" max="9999" placeholder="'+t.none+'"></label>'+
    '<label><input type="checkbox" id="branchTuning"> '+t.tuned+'</label>'+
    '<strong>'+t.threats+'</strong><output id="threats"></output>'+
    '<strong>'+t.events+'</strong><div id="trace"></div></aside>';
}
function bindAnalysis(){
  const r=review;
  $('inspect').onclick=()=>{
    $('analysis').hidden=!$('analysis').hidden;
    $('game').classList.toggle('inspecting',!$('analysis').hidden);
    drawReview();
  };
  $('jumpTick').onchange=e=>seekReview(e.target.valueAsNumber);
  $('jumpTick').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
  $('reuse').onclick=()=>{
    practiceSeed=r.tape.initial.seed;
    $('reuse').textContent=REPLAY_TEXT.saved;
  };
  $('hitboxes').onchange=e=>{r.hitboxes=e.target.checked;drawReview()};
  $('attacks').onchange=e=>{
    if(e.target.value!=='')seekReview(Number(e.target.value)-Math.round(r.lead*120));
  };
  const bounds=()=>{
    $('bounds').textContent=replayTime(r.start)+' – '+replayTime(r.end);
    $('loop').ariaPressed=String(r.loop);
  };
  $('markA').onclick=()=>{
    if(r.reader.tick<r.end)r.start=r.reader.tick;
    bounds();
  };
  $('markB').onclick=()=>{
    if(r.reader.tick>r.start)r.end=r.reader.tick;
    bounds();
  };
  $('lead').oninput=e=>{r.lead=Math.max(0,e.target.valueAsNumber||0)};
  $('loop').onclick=()=>{
    r.loop=!r.loop;bounds();
    if(r.loop){seekReview(loopStart());watchPlay(true)}
  };
  bounds();
}
function drawHitboxes(screen,d){
    const c=screen.c;
    c.save();
    const circle=(a,radius,color)=>{
      c.lineWidth=1.6;c.strokeStyle=color;
      c.beginPath();c.arc(a.x,a.y,radius,0,Math.PI*2);c.stroke();
    };
    c.lineWidth=2;c.strokeStyle=pink;
    const l=d.lanes,s=d.special,rail=d.stage;
    if(l)for(let i=-4;i<=4;i++)c.strokeRect(l.origin+l.spacing*i-l.width/2,0,l.width,720);
    if(rail?.crossing)RAILS.forEach((y,i)=>{
      if(d.constructor.legacyRail&&i!==rail.safe)c.strokeRect(0,y-LANE/2,1280,LANE);
      else{
        const car=rail.carriage(i);
        if(car)c.strokeRect(car.x-car.w/2,car.y-car.h/2,car.w,car.h);
      }
    });
    if(s?.kind==='redirect'){
      c.save();c.translate(s.x,s.y);c.rotate(s.angle);
      c.strokeStyle=gold;c.strokeRect(-1600,-30,3200,60);c.restore();
    }
    for(const a of d.shots)if(!a.dead&&d.liveShot(a))circle(a,a.r,a.dodge?pink:aqua);
    circle(d.p,d.tuning.reach,gold);circle(d.p,d.p.core,'white');
    c.restore();
}
function drawAnalysis(r,d){
  if(r.hitboxes)drawHitboxes(r.screen,d);
  if($('analysis').hidden)return;
  const t=REPLAY_TEXT;
  if(document.activeElement!==$('jumpTick'))$('jumpTick').value=r.reader.tick;
  $('clocks').textContent=t.clock+' '+replayTime(Math.round(d.elapsed*120))+' · '+t.phase+' '+(d.phase+1);
  const ids=new Set(d.shots.filter(a=>!a.dead&&d.liveShot(a)).map(a=>a.attack));
  for(const a of [d.lanes,d.special,d.rhythm])if(a)ids.add(a.attack);
  if(d.stage?.crossing)ids.add(d.stage.crossingId);
  if(d.held||d.stage?.snapTicks)ids.add(t.snap);
  $('threats').textContent=[...ids].join(' · ')||t.none;
  const end=r.events.findLastIndex(e=>e.tick<=r.reader.tick);
  if(end===r.traceEnd)return;
  r.traceEnd=end;
  $('trace').replaceChildren();
  for(let i=end;i>=0&&$('trace').childElementCount<15;i--){
    const e=r.events[i];
    if(['break','stationBeat'].includes(e.type))continue;
    const button=document.createElement('button');
    const ms=n=>Math.round(n*1000)+t.offsets;
    const key=e.action||e.kind||e.args?.[0];
    button.textContent=e.type==='late'?e.tick+' '+lateLabel(e):
      [e.tick,e.type,e.name,prompts.keys[key]||e.kind,e.reason,e.cause,e.attack,e.cue,e.id,e.value,
      e.result,e.offset!=null?t.offset+' '+ms(e.offset):e.result==='miss'?t.unmatched:'',
      e.window?t.window+' '+ms(e.window):'',e.lockout?t.lockout+' '+ms(e.lockout):'',
      e.remaining?t.remaining+' '+ms(e.remaining):'',e.damage?t.damage+' '+e.damage:''].filter(v=>v!=null&&v!=='').join(' ');
    button.onclick=()=>seekReview(e.tick);
    $('trace').append(button);
  }
}

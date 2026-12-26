'use strict';
const {Duel,RULES,tick}=require('./helpers.js');
const PatternDuel=require('../engine/pattern-duel.js');
// Estimate the crossing point from the visible velocity. Move toward the
// middle to avoid red shots and roll if one gets too close.
// Preserve the pilot's original dodge distances with the 3 px smaller Core.
function sidestep({p,shots,boss},ahead=160,margin=17){
  const threat=shots.find(a=>a.dodge&&a.vy>0&&p.y>a.y&&p.y-a.y<ahead&&
    Math.abs(a.x+a.vx*(p.y-a.y)/a.vy-p.x)<a.r+p.core+margin);
  // Commit to one side when the big Burn is coming straight down the middle.
  if(boss==='oni'&&threat?.r===11&&threat.x===640)return p.x<=640?-1:1;
  return threat?(p.x<640?1:-1):0;
}
function defend({p,shots},threshold){
  const close=(a,range)=>Math.hypot(a.x-p.x,a.y-p.y)-a.r<=range;
  if(shots.some(a=>a.dodge&&close(a,p.core+16)&&(a.x-p.x)*a.vx+(a.y-p.y)*a.vy<0))return 'roll';
  if(shots.some(a=>!a.dodge&&close(a,threshold)))return 'parry';
}


// Use only ordinary movement and action inputs, sampled at 30 Hz.
function play(roll,threshold,boss='oni',timeline,seed=0,mode){
  const d=new (mode?PatternDuel:Duel)(undefined,{boss,timeline,seed,mode});
  for(let i=0;i<120*100;i++){
    const {p,special:s,lanes:l,rhythm:r}=d;
    if(i%4===0){
      const action=defend(d,threshold);
      if(roll&&l&&l.left<.65&&l.left>.25&&Math.abs(p.x-l.origin)<75)d.act('roll');
      else if(s&&s.left<.15)d.act(s.kind);
      else if(r&&r.beats[r.index]-r.time<=(threshold>50?.08:.03))
        d.act(r.slots?.[r.index].key==='K'?'redirect':'parry');
      else if(action&&(action!=='roll'||roll||boss==='vesper'))d.act(action);
    }
    const moving=roll&&l&&l.left<.7&&l.left>.5;
    // Use Vesper's call to recenter before the next fan.
    const center=r?.melody&&r.time<2&&Math.abs(p.x-640)>3;
    const dx=moving?(l.origin>640?-1:1):center?Math.sign(640-p.x):roll||boss==='vesper'?sidestep(d):0;
    d.step(tick,dx,0);
    if(['won','lost'].includes(d.state))break;
  }
  return d;
}

function steer(d){
  const s=d.stage;
  if(!s.crossing)return 0;
  const delta=330+s.safe*130-d.p.y;
  return Math.abs(delta)>3?Math.sign(delta):0;
}
// Step to the nearer side of a diagonal Burn. Moving toward the middle
// crosses the other TV's lanes when two or three sets are Live together.
function avoidBroadcast({p,shots}){
  let soon=.7,dx=0;
  for(const a of shots){
    if(!a.dodge||a.vy<=0||a.y>=p.y)continue;
    const time=(p.y-a.y)/a.vy;
    if(time>=soon)continue;
    const gap=p.x-(a.x+time*a.vx);
    if(Math.abs(gap)*a.vy/Math.hypot(a.vx,a.vy)>a.r+p.core+24)continue;
    dx=p.x<100?1:p.x>1180?-1:gap>0?1:-1;
    soon=time;
  }
  return dx;
}
function playStage(boss,threshold,timeline,seed=0,mode){
  const d=new (mode?PatternDuel:Duel)(undefined,{boss,timeline,seed,mode});
  const broadcast=boss==='deadair'&&mode==='standard';
  let dx=0;
  for(let i=0;i<120*140&&d.state!=='won'&&d.state!=='lost';i++){
    const {p,special:s,rhythm:r}=d;
    const live={p,shots:d.shots.filter(a=>d.liveShot(a)||broadcast&&d.parryableShot(a))};
    if(!p.action&&i%4===0){
      if(s&&s.left<.15)d.act(s.kind);
      else if(r&&r.beats[r.index]-r.time<.024)d.act(r.slots?.[r.index].key==='K'?'redirect':'parry');
      else{
        const action=defend(live,threshold);
        if(action)d.act(action);
      }
    }
    if(broadcast&&i%4===0)dx=avoidBroadcast(live);
    d.step(RULES.step,broadcast?dx:sidestep(live),steer(d));
  }
  return d;
}
// Seed zero drives the same ranked clears in Node and the browser.
function playPublic(boss,mode,timeline){
  if(require('../engine/registry.js').BOSSES[boss].fight.Stage)return playStage(boss,34,timeline,0,mode);
  return play(true,34,boss,timeline,0,mode);
}
module.exports={sidestep,defend,play,steer,playStage,playPublic};

'use strict';
// World coordinates are 1280 × 720. All combat clocks are in seconds.
const RULES = {
  step: 1 / 120, core: 18, reach: 42, perfect: 26,
  duration: { parry: .17, roll: .245, redirect: .22, vault: .22 },
  cooldown: { parry: .46, roll: .76, redirect: .68, vault: .68 }
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TAU = Math.PI * 2;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
// All intervals on the practice panel are in milliseconds. Tuning is
// copied into a duel so an experiment never mutates the ranked rules.
// Each slider stores its default, minimum, maximum and step.
const TUNING={
  dodge:[15,0,100,1],
  lives:[3,1,9,1],
  miss:[RULES.cooldown.parry*1000,0,1000,10],
  window:[RULES.duration.parry*1000,80,240,10],
  reach:[RULES.reach,26,80,1],
  core:[RULES.core,3,32,1],
  roll:[RULES.cooldown.roll*1000,250,1500,10],
  move:[100,50,175,5],
  speed:[100,50,175,5],
  damage:[100,25,300,5],
  airInactive:[500,0,3000,50],
  airWindup:[1000,0,3000,50]
};
// Only Dead Air records the two station timings. Other bosses retain
// their original tuning keys in snapshots and replay commands.
function tuningFor(boss){
  if(boss==='deadair'||boss==='all')return TUNING;
  const {airInactive,airWindup,...shared}=TUNING;
  return shared;
}
function tuneValues(values={},boss){
  return Object.fromEntries(Object.entries(tuningFor(boss)).map(([key,[base,min,max,step]])=>{
    const raw=values?.[key];
    return [key,Number.isFinite(raw)?clamp(Math.round(raw/step)*step,min,max):base];
  }));
}

if(typeof module!=='undefined')module.exports={RULES,TUNING,tuningFor,tuneValues,clamp,TAU,smooth};

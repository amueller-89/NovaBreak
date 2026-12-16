'use strict';
// World coordinates are 1280 × 720. All combat clocks are in seconds.
const RULES = {
  step: 1 / 120, core: 21, reach: 42, perfect: 26,
  duration: { parry: .17, roll: .245, redirect: .22, vault: .22 },
  cooldown: { parry: .46, roll: .76, redirect: .68, vault: .68 }
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TAU = Math.PI * 2;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
// All intervals on the practice panel are in milliseconds. Tuning is
// copied into a duel so an experiment never mutates the ranked rules.
const TUNING={
  dodge:['Dodge-only orbs',15,0,100,1,'%'],
  miss:['Missed parry lockout',RULES.cooldown.parry*1000,0,1000,10,'ms'],
  window:['Parry window',RULES.duration.parry*1000,80,240,10,'ms'],
  reach:['Parry reach',RULES.reach,26,80,1,'px'],
  core:['Pilot hitbox radius',RULES.core,3,32,1,'px'],
  roll:['Roll cooldown',RULES.cooldown.roll*1000,250,1500,10,'ms'],
  move:['Movement speed',100,50,175,5,'%'],
  speed:['Orb speed',100,50,175,5,'%'],
  damage:['Return damage',100,25,300,5,'%']
};
function tuneValues(values={}){
  return Object.fromEntries(Object.entries(TUNING).map(([key,[,base,min,max,step]])=>{
    const raw=values?.[key];
    return [key,Number.isFinite(raw)?clamp(Math.round(raw/step)*step,min,max):base];
  }));
}

if(typeof module!=='undefined')module.exports={RULES,TUNING,tuneValues,clamp,TAU,smooth};

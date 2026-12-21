'use strict';
// Short, unrecorded exercises using the same clock, attacks and inputs as Oni-9.
const TutorialBase=typeof module==='undefined'?Duel:require('./duel.js').Duel;
const TutorialRules=typeof module==='undefined'?PatternDuel:require('./pattern-duel.js');
class TutorialDuel extends TutorialBase{
  static lessons=['orbs','burns','burst','rhythm','memory','redirect','vault','combine','roll'];
  constructor(index,emit){
    const lesson=TutorialDuel.lessons[index];
    const dodge=lesson==='burns'?TutorialRules.standardDodge:0;
    super(emit,{practice:true,retry:true,tuning:{dodge,...TutorialRules.storyTiming}});
    this.lesson=lesson;
    this.lessonIndex=index;
    this.mode=lesson==='rhythm'?'story':'standard';
    const fans=this.events.filter(e=>e.type==='fan');
    const first=type=>this.events.find(e=>e.type===type);
    const special=kind=>this.events.find(e=>e.type==='special'&&e.args[0]===kind);
    const pair=fans.findIndex(e=>e.args[3]===-1);
    const chain=this.fight.score(1).filter(e=>e.type==='special');
    const doubleVault=chain.findIndex(e=>e.args[0]==='vault');
    const drills={
      orbs:fans.slice(0,3),burns:fans.slice(0,3),burst:fans.slice(pair,pair+3),
      rhythm:[first('rhythm')],memory:[first('rhythm')],
      redirect:[special('redirect')],vault:[special('vault')],
      combine:chain.slice(doubleVault,doubleVault+3),roll:[first('lanes')]
    };
    const events=drills[lesson];
    // Preserve the exact opening timestamps. Oni aims a Burn on the third Fan.
    this.events=events[0]===fans[0]?events:events.map(e=>({...e,time:.45+(e.time-events[0].time)}));
    if(lesson==='burst'){
      // The final Fan travels farther. Launch it early for three even taps.
      // Keep neighboring hand shots outside J reach on an early second tap.
      this.events.forEach((e,i)=>{
        e.time=[.45,.75,1][i];
        if(i<2)e.args[2]=.16;
      });
    }
    this.goal=events[0].type==='rhythm'?events[0].args[0].length:events.length;
    this.traveled=false;
    this.outcome=null;
  }
  get answered(){
    if(this.lesson==='roll')return Number(this.traveled);
    if(this.lesson==='burns')return this.outcome==='pass'?3:Math.min(2,this.stats.parries);
    return this.stats.parries+this.stats.counters;
  }
  step(dt,x,y){
    if(this.outcome)return;
    const before=this.p.x;
    super.step(dt,x,y);
    if(this.lanes&&this.lanes.left>0&&this.p.action==='roll'&&this.p.x!==before)this.traveled=true;
    if(this.stats.hits){this.outcome='hit';return}
    if(this.index<this.events.length||this.rhythm||this.lanes||this.special||this.returns.length)return;
    if(this.shots.length)return;
    const enough=this.lesson==='burns'?this.stats.parries>=2:this.answered>=this.goal;
    this.outcome=enough?'pass':'miss';
  }
}
if(typeof module!=='undefined')module.exports=TutorialDuel;

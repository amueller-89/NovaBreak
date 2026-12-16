'use strict';
// Mulberry32. State is plain data so a snapshot captures the next draw too.
// IDs identify decisions for the inspector. Use stable scalar alternatives.
const DuelRandom={
  choose(id,options){
    if(!options.length)throw Error('Empty random choice');
    let t=this.randomState=(this.randomState+0x6d2b79f5)>>>0;
    t=Math.imul(t^(t>>>15),t|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    const unit=((t^(t>>>14))>>>0)/4294967296;
    const value=options[Math.floor(unit*options.length)];
    this.timeline?.decision(this,id,value);
    return value;
  }
};
if(typeof module!=='undefined')module.exports=DuelRandom;

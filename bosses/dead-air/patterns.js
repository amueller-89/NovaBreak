'use strict';
{
  const P=typeof module==='undefined'?Patterns:require('../../engine/patterns.js');
  const fight=typeof module==='undefined'?AirFight:require('./attacks.js');
  const ticks=[36,40,30];
  const standardId='standard-deadair';
  class Station extends fight.Stage{
    get nextChannel(){return this.upNext}
    get remaining(){return (this.limit-this.age)/120}
    hold(d){
      if(d.tailTicks!==undefined)return false;
      const prev=this.station;
      const held=super.hold(d);
      if(this.station!==prev)d.stageSlot();
      return held;
    }
    emitters(d){
      // Keep using the outgoing slot until hold() commits the Live switch.
      if(!this.tick&&d.phase&&d.pattern.profile.id===standardId)d.upcoming=null;
      return d.sequence[d.stageIndex].p.moves;
    }
  }
  P.adapters.deadair={
    Stage:Station,eighth:p=>ticks[p.channel]/120,
    publicProfile(mode){
      const profile=P.original('deadair');
      if(mode==='standard'){
        profile.id=standardId;
        profile.phases.forEach(({slots},phase)=>{
          // One identity per TV lets draw's immediate-repeat check work
          // across different Types. Every Loop closes on a side TV.
          const [neon,volt,tidal]=slots.slice(0,3).map(s=>s.phrase);
          const sides=[volt,tidal];
          if(!phase)slots[3]=P.slot(structuredClone(neon));
          for(let i=1;i<slots.length;i++){
            if(!phase&&i===3)continue;
            const any=phase&&i>=2&&i<=3;
            slots[i].type=any?'station':'side';
            slots[i].pool=(any?[neon,...sides]:sides).map(p=>({
              ...structuredClone(p),types:p===neon?'station':'side,station'
            }));
          }
        });
      }else if(mode!=='story')throw Error('Unknown Dead Air profile');
      return P.validate('deadair',0,'profile',profile);
    },
    catalog:{emitter:{source:[1,[0,1,2]],gap:[67,24,360,1],speed:[262,100,600,1],spread:[.18,.01,.6,.001],width:[7,1,14,1]}},
    check(p,check,draft){
      check([0,1,2].includes(p.channel));
      if(!draft)check(new Set(p.moves.map(m=>m.source)).size===p.moves.length,'emitter');
    },
    source(){
      return [1,2,0,2,1,0].map(channel=>({channel,duration:ticks[channel]*(channel?16:18)/120,
        moves:structuredClone(fight.emitters)}));
    }
  };
}

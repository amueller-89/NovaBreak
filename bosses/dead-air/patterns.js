'use strict';
{
  const P=typeof module==='undefined'?Patterns:require('../../engine/patterns.js');
  const Base=typeof module==='undefined'?Broadcast:require('./attacks.js').Stage;
  const ticks=[36,40,30];
  const standardId='standard-deadair';
  class Station extends Base{
    get nextChannel(){return this.upNext}
    get remaining(){return (this.limit-this.age)/120}
    hold(d){
      if(d.tailTicks!==undefined)return false;
      const prev=this.station;
      const held=super.hold(d);
      if(this.station!==prev)d.stageSlot();
      return held;
    }
    broadcast(d){
      if(d.tailTicks!==undefined)return;
      // A finishing return during the last station can leave the previous
      // phase's preselected Loop on PatternDuel. Draw Second Set's own Loop.
      if(!this.tick&&d.phase&&d.pattern.profile.id===standardId)d.upcoming=null;
      const {p}=d.stageSlot();
      const ch=this.channel;
      this.bar=this.station;
      this.pos=this.age/ticks[ch];
      if(!this.age)d.emit('station',{channel:ch});
      if(!(this.age%ticks[ch]))d.emit('stationBeat',{channel:ch,step:this.pos,verse:Math.floor(this.station/3)});
      for(const m of p.moves){
        const i=m.source,at=this.tick-Math.round(m.at*120);
        if(at<0||at%m.gap)continue;
        const volley=at/m.gap,x=[288,640,992][i],y=[208,262,208][i];
        d.markAttack('fan',i+'/'+volley);
        const aim=Math.atan2(d.p.y-y,d.p.x-x);
        const center=Math.max(.44,Math.min(Math.PI-.44,aim));
        for(let j=-m.width;j<=m.width;j++){
          const angle=center+j*m.spread;
          if(angle<.07||angle>Math.PI-.07)continue;
          d.fire(x,y,angle,m.speed+(j?26*Math.cos(j*.8+volley):0),j?7:10,
            j&&i!==1?(i===0?1:-1)*.09*Math.cos(volley):0);
          d.shots.at(-1).channel=i;
        }
      }
      this.age++;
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
        moves:[0,1,2].map(source=>({kind:'emitter',source,at:source*10/120,gap:[77,67,61][source],
          spread:[.152,.18,.139][source],speed:[232,262,283][source],width:7}))}));
    }
  };
}

'use strict';
const SCREENS=[288,640,992];
const TV_HEIGHT=[208,262,208];
const PROGRAMS=[
  {color:'#46e2ff',ticks:36,steps:18},
  {color:'#ff508d',ticks:40,steps:16},
  {color:'#baff54',ticks:30,steps:16}
];
const DIAL=[1,2,0,2,1,0];
const AIR_EMITTERS=SCREENS.map((_,source)=>({
  kind:'emitter',source,at:source*10/120,gap:[77,67,61][source],
  spread:[.152,.18,.139][source],speed:[232,262,283][source],width:7
}));
// Cinematic cues run on duel time, never on a station's beat clock.
const AIR_CUT={
  warm:[.15,.46,.77],lights:1.12,title:2.55,lock:1.9,miss:.95,
  off:[1.16,1.84,1.38],drop:1.56,line:2.04,dot:2.31,black:2.95
};
const AIR_SHOW={
  opening:[...AIR_CUT.warm.map((at,i)=>[at,'tube',i]),[AIR_CUT.lights,'lights'],[1.76,'mic'],[AIR_CUT.title,'lock']],
  recovery:[[.34,'roll'],[.91,'roll'],[1.29,'wind'],[AIR_CUT.lock,'lock']],
  signoff:[[.43,'wind'],[AIR_CUT.miss,'miss'],[AIR_CUT.off[0],'off',0],[AIR_CUT.off[2],'off',2],
    [AIR_CUT.drop,'drop'],[AIR_CUT.off[1],'off',1],[AIR_CUT.line,'line'],[AIR_CUT.dot,'dot']]
};

class Broadcast{
  constructor(phase){
    this.phase=phase;
    this.tick=0;
    this.pos=0;
    this.bar=-1;
    this.combo=0;
    this.station=0;
    this.channel=DIAL[0];
    this.snapTicks=0;
    this.age=0;
  }
  get nextChannel(){return DIAL[(this.station+1)%DIAL.length]}
  showCues(d,scene,time,dt){
    for(const [at,cue,channel] of AIR_SHOW[scene]){
      if(time-dt+1e-8<at&&time+1e-8>=at)d.emit('airCue',{cue,channel});
    }
  }
  signOff(d,dt){
    const t=d.death.time+=dt;
    this.showCues(d,'signoff',t,dt);
    if(t>=AIR_CUT.black-1e-8)d.state='won';
  }
  get remaining(){
    const program=PROGRAMS[this.channel];
    return (program.ticks*program.steps-this.age)/120;
  }
  // Latch the two lengths once. Edits during a switch affect the next Snap.
  hold(d){
    if(this.remaining>0)return false;
    const legacy=d.tuning.airInactive===undefined;
    if(!this.snapTicks){
      if(!legacy){
        this.inactive=Math.round(d.tuning.airInactive*.12);
        this.windup=Math.round(d.tuning.airWindup*.12);
      }
      d.emit('snap',{x:d.b.x+143,y:d.b.y-16});
    }
    const inactive=legacy?96:this.inactive,windup=legacy?24:this.windup;
    if(windup&&this.snapTicks===inactive)d.emit('tuneIn',{duration:windup/120});
    if(this.snapTicks<inactive+windup){
      this.snapTicks++;
      return legacy;
    }
    this.snapTicks=0;
    this.age=0;
    this.station++;
    this.channel=DIAL[this.station%DIAL.length];
    d.p.guard=Math.max(d.p.guard,.3);
    return false;
  }
  get held(){return this.snapTicks>0&&this.inactive===undefined}
  get switching(){return this.snapTicks>0&&!this.held}
  get winding(){return this.switching&&this.snapTicks>this.inactive}
  get progress(){return this.winding?(this.snapTicks-this.inactive)/this.windup:0}
  liveShot(a){return !this.switching&&(a.channel===undefined||a.channel===this.channel)}
  prompt(){return null}
  advance(d){
    // tick is the station schedule. Fans keep their own continuous clock,
    // including the ticks spent between stations.
    const emitterTick=this.tick+(this.transitionTicks||0);
    if(this.switching){
      this.transitionTicks=(this.transitionTicks||0)+1;
      this.fireFans(d,emitterTick);
      return;
    }
    if(d.tailTicks===undefined){
      const ch=this.channel;
      this.bar=this.station;
      this.pos=this.age/PROGRAMS[ch].ticks;
      if(!this.age)d.emit('station',{channel:ch});
      if(!(this.age%PROGRAMS[ch].ticks))d.emit('stationBeat',{channel:ch,step:this.pos,verse:Math.floor(this.station/3)});
      this.fireFans(d,emitterTick);
      this.age++;
    }
    this.tick++;
  }
  emitters(){return AIR_EMITTERS}
  fireFans(d,tick){
    for(const m of this.emitters(d)){
      const i=m.source,at=tick-Math.round(m.at*120);
      if(at<0||at%m.gap)continue;
      const volley=at/m.gap,x=SCREENS[i],y=TV_HEIGHT[i];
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
  }
}
const AirFight={
  emitters:AIR_EMITTERS,titleAt:AIR_CUT.title,Stage:Broadcast,resultsDelay:.55,
  entrance(d,before,t){d.stage.showCues(d,'opening',t,t-before)},
  recover(d,t,dt){d.stage.showCues(d,'recovery',t,dt)},
  finish(d){d.emit('airCue',{cue:'cut'})},
  ending(d,dt){d.stage.signOff(d,dt)}
};
if(typeof module!=='undefined')module.exports=AirFight;

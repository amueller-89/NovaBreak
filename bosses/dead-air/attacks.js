'use strict';
const SCREENS=[288,640,992];
const TV_HEIGHT=[208,262,208];
const PROGRAMS=[
  {color:'#46e2ff',ticks:36,steps:18},
  {color:'#ff508d',ticks:40,steps:16},
  {color:'#baff54',ticks:30,steps:16}
];
const DIAL=[1,2,0,2,1,0];
const AIR_SOLO=[[0],[1],[2]],AIR_PAIR=[[0,2],[1,0],[2,1]],AIR_ALL=[0,1,2];
const AIR_TRIO_TICKS=240;
// Six emitter intervals per Phrase. Tidal opens with four rotating
// spreads. Volt leaves a breath between three Fans and the answering two.
const TIDAL_COUNTS=[0,.5,1,1.5,3.5,4.5];
const VOLT_COUNTS=[0,.75,1.5,3.5,4.25];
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
      if(this.liveCount)this.trio=d.b.hp*10<d.b.max*3;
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
  lineup(channel){
    return this.liveCount===2?AIR_PAIR[channel]:AIR_SOLO[channel];
  }
  get liveChannels(){
    return this.trio&&this.age<=AIR_TRIO_TICKS?AIR_ALL:this.lineup(this.channel);
  }
  nextChannels(d){
    // Lock the preview at the Snap, even if a return lands during wind-up.
    const trio=this.switching?this.trio:d.b.hp*10<d.b.max*3;
    return this.liveCount&&trio?AIR_ALL:this.lineup(this.nextChannel);
  }
  liveShot(a){return !this.switching&&(a.channel===undefined||this.liveChannels.includes(a.channel))}
  previewParry(d,a){return this.liveCount&&this.winding&&this.nextChannels(d).includes(a.channel)}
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
      if(at<0)continue;
      if(i!==1&&!d.constructor.legacyAirWaves)this.sidePhrase(d,m,at);
      const volt=i===2&&this.liveCount;
      const delay=at%m.gap,spacing=Math.round(m.gap*.28);
      if(delay&&(!volt||delay!==spacing&&delay!==2*spacing))continue;
      const volley=Math.floor(at/m.gap),x=SCREENS[i],y=TV_HEIGHT[i];
      const aim=Math.atan2(d.p.y-y,d.p.x-x);
      const center=Math.max(.44,Math.min(Math.PI-.44,aim));
      if(i!==1&&this.liveCount){
        this.originalSide(d,m,volley,delay/spacing,center);
        continue;
      }
      d.markAttack('fan',i+'/'+volley);
      for(let j=-m.width;j<=m.width;j++){
        const angle=center+j*m.spread;
        if(angle<.07||angle>Math.PI-.07)continue;
        d.fire(x,y,angle,m.speed+(j?26*Math.cos(j*.8+volley):0),j?7:10,
          j&&i!==1?(i===0?1:-1)*.09*Math.cos(volley):0);
        d.shots.at(-1).channel=i;
      }
    }
  }
  sidePhrase(d,m,at){
    const tidal=m.source===0,span=6*m.gap,local=at%span;
    const counts=tidal?TIDAL_COUNTS:VOLT_COUNTS;
    const beat=counts.findIndex(n=>Math.round(n*m.gap)===local);
    if(beat<0)return;
    const loop=Math.floor(at/span),spiral=tidal&&beat<4;
    const hand=(beat+loop)%2?1:-1;
    const x=SCREENS[m.source]+(tidal?0:hand*42),y=TV_HEIGHT[m.source];
    const aim=Math.atan2(d.p.y-y,d.p.x-x);
    const center=spiral?Math.PI/2+(loop%2?-1:1)*(beat-1.5)*m.spread*.8:aim;
    const gap=m.spread*(spiral?2.75:tidal?1.5:1.25);
    const width=spiral?Math.ceil(m.width/2):Math.min(m.width,tidal?3:[1,2,3,2,4][beat]);
    const speed=m.speed*(spiral?.9:tidal?1.15:1);
    d.markAttack(spiral?'spiral':tidal?'double':'crossfire',loop+'/'+beat);
    const neon=d.orbShare;
    d.orbShare=this.sideShare??0;
    for(let j=-width;j<=width;j++){
      const angle=center+j*gap;
      if(angle<.07||angle>Math.PI-.07)continue;
      d.fire(x,y,angle,speed,spiral||j?7:10);
      d.shots.at(-1).channel=m.source;
    }
    this.sideShare=d.orbShare;
    d.orbShare=neon;
  }
  // Neon used to share the Burn sequence with both side TVs. Count
  // their original in-bounds shots to keep every Neon Fan identical.
  // Only historical replays actually launch these waves and bursts.
  originalSide(d,m,volley,pulse,center){
    const tidal=m.source===0,turn=volley%2?1:-1;
    const width=tidal?Math.max(1,Math.floor(m.width/2)):Math.floor(m.width/4);
    const edge=!tidal&&width&&volley%2?width-.5:width;
    if(!tidal&&(!pulse||this.burstAim===undefined))this.burstAim=center;
    if(d.constructor.legacyAirWaves){
      if(tidal)d.markAttack('wave',volley);
      else d.markAttack('burst',volley+'/'+pulse);
    }
    for(let j=-edge;j<=edge;j++){
      const angle=tidal?center+j*m.spread*2-turn*.40:this.burstAim+j*3*m.spread;
      if(angle<.07||angle>Math.PI-.07)continue;
      if(!d.constructor.legacyAirWaves){
        d.orbShare=(d.orbShare+d.tuning.dodge)%100;
        continue;
      }
      const speed=tidal?m.speed*(1+.16*Math.sin(j*.9+volley*Math.PI/2)):m.speed;
      d.fire(SCREENS[m.source],TV_HEIGHT[m.source],angle,speed,j?7:10,tidal?turn*.34:0);
      d.shots.at(-1).channel=m.source;
    }
  }
}
const AirFight={
  emitters:AIR_EMITTERS,titleAt:AIR_CUT.title,Stage:Broadcast,resultsDelay:.55,
  start(d){
    // Older recordings keep one channel, three Fans and a passive preview.
    if(!d.constructor.legacyAirFans)d.stage.liveCount=d.phase+1;
  },
  entrance(d,before,t){d.stage.showCues(d,'opening',t,t-before)},
  recover(d,t,dt){d.stage.showCues(d,'recovery',t,dt)},
  finish(d){d.emit('airCue',{cue:'cut'})},
  ending(d,dt){d.stage.signOff(d,dt)}
};
if(typeof module!=='undefined')module.exports=AirFight;

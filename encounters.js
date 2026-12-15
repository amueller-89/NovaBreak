'use strict';
// Eighth notes at 90 BPM. Use whole ticks for the score and lane changes.
const RAIL_TICKS=40;
const RAIL_COUNT=RAIL_TICKS/120;
const OPENING_TRACKS=[1,2];
const CROSSING_COUNTS=6;
const RAILS=[330,460,590];
const LANE=RAILS[1]-RAILS[0];
const TAPS='JJ-'.repeat(6);
// The two impacts start with the same skid. At the second, the coupling gives way.
const RAIL_SKID=[[.18,'railGrind'],[.82,'railStrain']];
const RAIL_TITLE=2.15;
const RAIL_CUES={
  entrance:[[.52,'railBeacon'],[1.14,'railRush'],[1.77,'railBrake'],[RAIL_TITLE,'railTitle'],[3.56,'railPull']],
  change:[...RAIL_SKID,[1.9,'railLanding'],[2.27,'railGrip']],
  wreck:[...RAIL_SKID,[1.31,'railSnap'],[1.65,'railCrash'],[2.04,'railRupture']]
};
const RAIL_BREAKUP=2.4;
const SCREENS=[288,640,992];
const TV_HEIGHT=[208,262,208];
const PROGRAMS=[
  {name:'TIDAL',color:'#46e2ff',ticks:36,steps:18},
  {name:'NEON',color:'#ff508d',ticks:40,steps:16},
  {name:'VOLT',color:'#baff54',ticks:30,steps:16}
];
const DIAL=[1,2,0,2,1,0];
const SNAP_TICKS=24;
const TUNE_IN_TICKS=24;
const MUSIC_DELAY=120-SNAP_TICKS;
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
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};

class Encounter {
  static railTitle=RAIL_TITLE;
  static airTitle=AIR_CUT.title;
  static airLock=AIR_CUT.lock;
  constructor(boss,phase){
    this.rail=boss==='redline';
    this.phase=phase;
    this.tick=0;
    this.pos=0;
    this.bar=-1;
    this.combo=0;
    this.safe=2;
    this.crossings=0;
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
  // The cut happens before any timers, movement or collisions advance.
  // Leave the entire field intact, including shots from the incoming TV.
  hold(d){
    if(this.rail||this.remaining>0)return false;
    if(!this.snapTicks)d.emit('snap',{x:d.b.x+143,y:d.b.y-16});
    if(this.snapTicks<SNAP_TICKS){
      this.snapTicks++;
      return true;
    }
    this.snapTicks=0;
    this.age=0;
    this.station++;
    this.channel=DIAL[this.station%DIAL.length];
    d.p.guard=Math.max(d.p.guard,.3);
    return false;
  }
  advance(d){
    if(this.rail)this.express(d);
    else this.broadcast(d);
    this.tick++;
  }
  prompt(d){
    if(this.bar<0)return null;
    if(this.break)return d.special?.kind||'parry';
    return this.rail&&d.rhythm?'parry':null;
  }
  unsafe(p){
    return RAILS.some((y,i)=>i!==this.safe&&Math.abs(p.y-y)<=LANE/2+p.core);
  }
  roll(p){
    const y=Math.sign(p.vy);
    return {x:p.x,y:p.y,dx:y?0:Math.sign(p.vx||p.face)*LANE,dy:y*LANE,left:.2,duration:.2};
  }
  railCues(d,scene,t,dt){
    for(const [at,name] of RAIL_CUES[scene]){
      if(t-dt<at-1e-8&&t>=at-1e-8)d.emit(name,{});
    }
  }
  derail(d){
    d.state='dying';
    d.death={time:0,x:d.b.x,y:d.b.y,dir:this.dir||1,resultsDelay:1.1};
    this.hot=this.crossing=false;
    d.shots=[];d.returns=[];
    d.special=d.rhythm=d.lanes=null;
    d.p.action=d.p.railRoll=null;
    d.p.guard=d.p.vx=d.p.vy=0;
    d.emit('railWreck',d.b);
  }
  wreck(d,dt){
    const q=d.death;
    q.time+=dt;
    this.railCues(d,'wreck',q.time,dt);
    if(q.time>=RAIL_BREAKUP-1e-8){
      d.state='won';
      d.emit('shatter',{x:640+q.dir*166,y:346,train:true});
    }
  }
  express(d){
    d.b.x=640+Math.sin(this.tick/280)*245;
    this.hot=false;
    this.crossing=false;
    const count=Math.floor(this.tick/RAIL_TICKS);
    const sub=this.tick%RAIL_TICKS;
    // Two six-count Crossings before the first Run only. Finish on the
    // starting track so the regular Loop keeps its original lane order.
    const n=count-(this.phase?0:OPENING_TRACKS.length*CROSSING_COUNTS);
    this.warmup=n<0?Math.floor(count/CROSSING_COUNTS)+1:0;
    if(this.warmup){
      this.pos=count+sub/RAIL_TICKS;
      this.cross(d,this.pos%CROSSING_COUNTS,CROSSING_COUNTS,this.warmup===1?4:3.25);
      return;
    }
    // Two long runs, then a short passage of ordinary fans.
    const cycle=n%60,step=cycle%24;
    this.pos=step+sub/RAIL_TICKS;
    if(!sub){
      if(!step){
        this.bar++;
        this.break=cycle===48;
        this.combo=0;
        this.results={};
        if(!this.break){
          const taps=Array.from(TAPS,(key,i)=>key==='J'?i:-1).filter(i=>i>=0);
          d.rhythm={train:true,beats:taps.map(i=>(3+i)*RAIL_COUNT),time:0,index:0,count:2,results:[],taps};
        }
      }
      if(this.break){
        if([0,2,4].includes(step)){
          const {x,y}=d.b,aim=Math.atan2(d.p.y-y,d.p.x-x);
          for(let i=-6;i<=6;i++)d.fire(x,y,aim+i*.16,394,i?7:11);
          d.emit('ring',{x,y});
        }
        if(step===7)d.event({type:'special',args:[this.phase?'vault':'redirect',.9]});
      }
    }
    if(d.rhythm)d.rhythm.time=this.pos*RAIL_COUNT;
    if(!sub)d.emit('pulse',{n,key:this.break?null:TAPS[step-3],break:this.break,phase:this.phase});
    if(this.break)return;
    const period=this.phase?4:CROSSING_COUNTS;
    const since=this.pos-(this.phase?1:2);
    if(since<0||since>=(this.phase?20:18))return;
    this.cross(d,since%period,period,this.phase?2.5:3.25);
  }
  cross(d,local,period,lead){
    this.crossing=true;
    if(local===0){
      // A single lane change every time, including between runs.
      if(this.warmup){
        this.safe=OPENING_TRACKS[this.warmup-1];
        this.dir=1;
      }else{
        this.safe=[1,0,1,2][this.crossings++%4];
        this.dir=this.crossings%2?1:-1;
      }
      d.emit('crossing',{dir:this.dir,opening:!!this.warmup});
    }
    this.warning=Math.max(0,1-local/lead);
    this.hot=local>=lead;
    this.passage=(local-lead)/(period-lead);
    if(this.hot){
      if(local===lead)d.emit('depart',{dir:this.dir});
      if(this.unsafe(d.p))d.hurt('rail');
    }
  }
  broadcast(d){
    const ch=this.channel,program=PROGRAMS[ch];
    this.bar=this.station;
    this.pos=this.age/program.ticks;
    if(this.age===0)d.emit('station',{channel:ch});
    // Keep the Live switch and Fans on their original clocks. Only the
    // soundtrack waits out the remainder of the second after a Snap.
    const musicTick=this.age-(this.station?MUSIC_DELAY:0);
    if(musicTick===-TUNE_IN_TICKS)d.emit('tuneIn',{duration:TUNE_IN_TICKS/120});
    if(musicTick>=0&&musicTick%program.ticks===0){
      d.emit('stationBeat',{channel:ch,step:musicTick/program.ticks,verse:Math.floor(this.station/3)});
    }
    // The emitters run on their own clocks. A station change never
    // restarts a pattern or changes a projectile's origin or velocity.
    for(let i=0;i<3;i++){
      const gap=[77,67,61][i],at=this.tick-i*10;
      if(at<0||at%gap)continue;
      const volley=at/gap,x=SCREENS[i],y=TV_HEIGHT[i];
      const aim=Math.atan2(d.p.y-y,d.p.x-x);
      const center=Math.max(.44,Math.min(Math.PI-.44,aim));
      const spread=[.152,.18,.139][i];
      const speed=[232,262,283][i];
      for(let j=-7;j<=7;j++){
        const angle=center+j*spread;
        if(angle<.07||angle>Math.PI-.07)continue;
        d.fire(x,y,angle,speed+(j?26*Math.cos(j*.8+volley):0),j?7:10,
          j&&i!==1?(i===0?1:-1)*.09*Math.cos(volley):0);
        d.shots.at(-1).channel=i;
      }
    }
    this.age++;
  }
}
if(typeof module!=='undefined')module.exports=Encounter;

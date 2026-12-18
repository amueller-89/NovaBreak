'use strict';
// A tick counts a call to step, even during a
// cinematic or Snap. A command at tick N precedes step N+1. A paused menu
// does not advance the simulation. Playback never touches browser storage.
class Timeline{
  static versions=typeof module==='undefined'?ReplayVersions:require('./replay-versions.js');
  static afterHitMs=200;
  static maxObservations=512;
  static actions=['parry','redirect','vault','roll'];
  constructor({build,simulation=build,record=false,inspect=false,index=false}={}){
    if(record&&!build)throw Error('Recording needs a build identifier');
    this.simulation=simulation;
    this.index=index||record;
    this.build=build;
    this.record=record;
    this.inspect=inspect;
  }
  start(d,retry){
    this.loss=null;
    this.events=[];
    this.commands=[];
    this.hits=[];
    this.decisions=[];
    this.checks=[];
    this.snapshots=[];
    this.stride=240;
    this.initial={seed:d.seed,boss:d.boss,phase:d.phase,practice:d.practice,retry,
      infiniteHealth:d.infiniteHealth,tuning:{...d.tuning}};
    if(d.mode)Object.assign(this.initial,{mode:d.mode,profileVersion:d.pattern.hash});
    else if(d.pattern)this.initial.pattern=structuredClone(d.pattern);
  }
  decision(d,id,value){
    this.decisions.push([d.tick,id,value]);
    this.mark(d,'choice',{id,value});
  }
  checkpoint(d){
    if(!this.index)return;
    const boundary=this.phase!==d.phase;
    if(!boundary&&d.tick%240)return;
    this.phase=d.phase;
    const state=d.capture();
    this.checks.push([d.tick,this.stateDigest(state)]);
    if(!boundary&&d.tick%this.stride)return;
    this.snapshots.push({state,boundary,next:this.commands.length});
    // Retain every phase boundary. Thin the cache, never the input history.
    if(this.snapshots.length>160){
      this.stride*=2;
      this.snapshots=this.snapshots.filter(s=>s.boundary||s.state.tick%this.stride===0);
    }
  }
  stateDigest(state){
    // Historical checkpoints omitted the lives setting. Keep full modern
    // snapshots for seeking and include non-default lives on new branches.
    if(Timeline.versions.rulesFor(this.simulation).omitDefaultLives&&state.tuning.lives===2){
      const {lives,...tuning}=state.tuning;
      return Timeline.digest({...state,tuning});
    }
    return Timeline.digest(state);
  }
  static digest(state){
    let h=2166136261;
    const data=JSON.stringify(state,(_,v)=>typeof v==='number'?Math.round(v*1e6)/1e6:v);
    for(let i=0;i<data.length;i++)h=Math.imul(h^data.charCodeAt(i),16777619);
    return h>>>0;
  }
  mark(d,type,details){
    if(!this.inspect)return;
    const event={tick:d.tick,pose:d.motionTicks,elapsed:d.elapsed,phase:d.phase,type,...details};
    // A stage can replace the standard roll with its own movement clock.
    if(type==='accepted'&&event.action==='roll'&&d.p.railRoll)event.window=d.p.railRoll.duration;
    if(d.pattern&&d.sequence){
      const segment=d.stage?d.sequence[d.stageIndex]:d.sequence.findLast(q=>q.at<=d.t);
      if(segment){
        event.patternIndex=segment.i;
        event.patternTime=d.stage?(d.stage.tick-d.stageStart)/120:d.t-segment.at;
      }
    }
    this.events.push(event);
  }
  command(d,name,...args){
    if(this.record)this.commands.push([d.tick,name,...structuredClone(args)]);
    if(this.inspect&&name!=='move')this.mark(d,'input',{name,args:structuredClone(args)});
  }
  // Wall-clock observations after defeat never enter the command stream.
  beginLoss(d,now){
    if(this.record&&d.state==='lost'&&!this.loss){
      this.loss={start:now,inputs:[],x:d.moveX,y:d.moveY};
    }
  }
  observeLoss(now,name,x,y){
    const loss=this.loss;
    if(!loss||loss.inputs.length>=Timeline.maxObservations)return;
    const ms=now-loss.start;
    if(ms<0||ms>Timeline.afterHitMs)return;
    if(name==='move'){
      if(x===loss.x&&y===loss.y)return;
      loss.x=x;loss.y=y;
      loss.inputs.push([Math.round(ms),name,x,y]);
    }else if(Timeline.actions.includes(name))loss.inputs.push([Math.round(ms),name]);
  }
  cue(d,type,data){
    if(type==='hurt')this.hits.push([d.tick,d.cause,d.hitSource??null]);
    if(!this.inspect)return;
    // Simulation objects are mutable. Retain only detached cue fields.
    const details={};
    for(const key of ['kind','index','channel','cue','success','duration','side','key','damage','x','y']){
      if(data?.[key]!==undefined)details[key]=data[key];
    }
    if(data?.railRoll)details.railRoll=true;
    if(type==='hurt'){
      details.hearts=d.p.hp;
      details.cause=d.cause;
      details.attack=d.hitSource;
    }
    if(data?.attack)details.attack=data.attack;
    this.mark(d,type,details);
  }
  tape(d){
    if(!this.record||d.timeline!==this)throw Error('No matching recording');
    const format=this.loss?{format:2,afterHit:this.loss.inputs}:{format:1};
    return structuredClone({...format,simulation:this.simulation,decisions:this.decisions,checks:this.checks,
      final:this.stateDigest(d.capture()),build:this.build,initial:this.initial,commands:this.commands,
      hits:this.hits,ticks:d.tick,end:Timeline.outcome(d)});
  }
  static outcome(d){
    return {state:d.state,phase:d.phase,elapsed:d.elapsed,hearts:d.p.hp,hp:d.b.hp,stats:{...d.stats}};
  }
  static replay(tape,simulation,emit){
    const Reader=typeof module==='undefined'?Replay:require('./replay.js');
    return new Reader(tape,simulation,{emit}).duel;
  }
}
if(typeof module!=='undefined')module.exports=Timeline;

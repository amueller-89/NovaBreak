'use strict';
// Optional, in-memory only. A tick counts a call to step, even during a
// cinematic or Snap. A command at tick N precedes step N+1. A paused menu
// does not advance the simulation. Playback never touches browser storage.
class Timeline{
  constructor({build,record=false,inspect=false}={}){
    if(record&&!build)throw Error('Recording needs a build identifier');
    this.build=build;
    this.record=record;
    this.inspect=inspect;
  }
  start(d,retry){
    this.events=[];
    this.commands=[];
    this.hits=[];
    this.initial={boss:d.boss,phase:d.phase,practice:d.practice,retry,
      infiniteHealth:d.infiniteHealth,tuning:{...d.tuning}};
  }
  mark(d,type,details){
    if(this.inspect)this.events.push({tick:d.tick,elapsed:d.elapsed,phase:d.phase,type,...details});
  }
  command(d,name,...args){
    if(this.record)this.commands.push([d.tick,name,...structuredClone(args)]);
    if(this.inspect&&name!=='move')this.mark(d,'input',{name,args:structuredClone(args)});
  }
  cue(d,type,data){
    if(type==='hurt')this.hits.push([d.tick,d.cause]);
    if(!this.inspect)return;
    // Simulation objects are mutable. Retain only detached cue fields.
    const details={};
    for(const key of ['kind','index','channel','cue','success','duration','side','key','damage','x','y']){
      if(data?.[key]!==undefined)details[key]=data[key];
    }
    if(type==='hurt'){
      details.cause=d.cause;
      details.attack=d.hitSource;
    }
    if(type==='warn'||type==='cue'||type==='impact')details.attack=data.attack;
    this.mark(d,type,details);
  }
  tape(d){
    if(!this.record||d.timeline!==this)throw Error('No matching recording');
    return structuredClone({build:this.build,initial:this.initial,commands:this.commands,
      hits:this.hits,ticks:d.tick,end:Timeline.outcome(d)});
  }
  static outcome(d){
    return {state:d.state,phase:d.phase,elapsed:d.elapsed,hearts:d.p.hp,hp:d.b.hp,stats:{...d.stats}};
  }
  // Trusted in-memory recordings only. Files and cross-version playback
  // are intentionally outside the simulation API.
  static replay(tape,build,emit){
    if(!build||tape.build!==build)throw Error('Replay build mismatch');
    if(!Number.isSafeInteger(tape.ticks)||tape.ticks<0)throw Error('Invalid recording length');
    const Simulation=typeof module==='undefined'?Duel:require('./duel.js').Duel;
    const timeline=new Timeline();
    const d=new Simulation(emit,{...tape.initial,timeline,inspection:true});
    let next=0;
    for(;;){
      while(tape.commands[next]?.[0]===d.tick){
        const [,name,...args]=tape.commands[next++];
        switch(name){
          case 'move':[d.moveX,d.moveY]=args;break;
          case 'press':case 'act':case 'clearBuffer':case 'releaseNameplate':
          case 'tune':case 'setInfiniteHealth':d[name](...args);break;
          default:throw Error('Unknown replay command '+name);
        }
      }
      if(d.tick===tape.ticks)break;
      d.step(Simulation.stepSeconds,d.moveX,d.moveY);
    }
    if(next!==tape.commands.length||JSON.stringify(timeline.hits)!==JSON.stringify(tape.hits)||
      JSON.stringify(Timeline.outcome(d))!==JSON.stringify(tape.end))throw Error('Replay diverged');
    return d;
  }
}
if(typeof module!=='undefined')module.exports=Timeline;

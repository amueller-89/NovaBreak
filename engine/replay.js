'use strict';
// A checkpoint is the state after N steps, before commands at tick N.
// The endpoint also includes commands issued since the final step.
const ReplayLog=typeof module==='undefined'?Timeline:require('./timeline.js');
// Keep original health and K rules through playback, seek and takeover.
const fixedOrderSim='eb8aad8a69097d7520469279';
const priorHealth='d289fc2ef7e936706683ae3c';
function historicalRules(Base,priorK){
  return class extends Base{
    resolveTuning(values){
      const t=super.resolveTuning(values);
      if(!this.practice||values?.lives===undefined)t.lives=2;
      return t;
    }
    counter(kind,damage){
      const remaining=this.p.cd.redirect;
      super.counter(kind,damage);
      if(priorK&&kind==='redirect')this.p.cd.redirect=remaining;
    }
    static restore(snapshot,emit){
      return Object.setPrototypeOf(super.restore(snapshot,emit),this.prototype);
    }
  };
}
class Replay{
  static publicModesSim='80d94b6ae29538b28e9231e7';
  static spaceRollSim='9a2971c4f96101ce9d279689';
  static beforeVesperLead='da62aaa1a0bd0e3d08d183b1';
  static beforeStandardBurns='d7c9ea4b5a7947c3111053e3';
  static beforeOniMix='8031c78449ecae7d6097a0a9';
  static beforeColorCheck='5e8575008dbfadcf5cac9318';
  static beforeVesperWings='ed01f995d753f4473925a75c';
  static beforeSwitchback='a6dfcdad471ddfabd03df494';
  static beforeOniWait='26c5521f5c1fb41e79f49d4e';
  static compatible(recorded,current){
    const {publicModesSim}=Replay;
    if(current==='1ceb6b61f80f785f2424b868'&&recorded!==current)current=Replay.beforeOniWait;
    if(current===Replay.beforeOniWait&&recorded!==current)current=Replay.beforeSwitchback;
    if(current===Replay.beforeSwitchback&&recorded!==current)current=Replay.beforeVesperWings;
    if(current===Replay.beforeVesperWings&&recorded!==current)current=Replay.beforeColorCheck;
    if(current===Replay.beforeColorCheck&&recorded!==current)current=Replay.beforeOniMix;
    if(current===Replay.beforeOniMix&&recorded!==current)current=Replay.beforeStandardBurns;
    if(current===Replay.beforeStandardBurns&&recorded!==current)current=Replay.beforeVesperLead;
    if(current===Replay.beforeVesperLead&&recorded!==current)current=Replay.spaceRollSim;
    if(current===Replay.spaceRollSim&&recorded!==current)current=publicModesSim;
    return !!current&&(recorded===current||
      (current===publicModesSim&&recorded===fixedOrderSim)||
      ([publicModesSim,fixedOrderSim].includes(current)&&(recorded===priorHealth||ReplayLog.predatesLives(recorded)))||
      (current===priorHealth&&ReplayLog.predatesLives(recorded))||
      (recorded==='3fcf9e0f76ad0c7da87fd281'&&current==='a92a101fe293b80c36407ac2'));
  }
  constructor(tape,simulation,{emit=()=>{},inspect=false,defer=false}={}){
    if(!Replay.compatible(tape.simulation,simulation))throw Error('Replay build mismatch');
    if(!Number.isSafeInteger(tape.ticks)||tape.ticks<0)throw Error('Invalid recording length');
    this.tape=tape;
    this.Simulation=typeof module==='undefined'?Duel:require('./duel.js').Duel;
    if(tape.initial.pattern||tape.initial.mode)this.Simulation=typeof module==='undefined'?PatternDuel:require('./pattern-duel.js');
    if(tape.initial.boss==='oni'&&Replay.compatible(tape.simulation,Replay.beforeOniWait)){
      this.Simulation=class extends this.Simulation{
        static recallOniShots=true;
        static restore(snapshot,emit){
          return Object.setPrototypeOf(super.restore(snapshot,emit),this.prototype);
        }
      };
    }
    if(tape.initial.mode==='standard'&&Replay.compatible(tape.simulation,Replay.beforeStandardBurns)){
      this.Simulation=class extends this.Simulation{
        static standardDodge=15;
      };
    }
    if(tape.initial.boss==='vesper'&&Replay.compatible(tape.simulation,Replay.beforeVesperWings)){
      const skipLead=Replay.compatible(tape.simulation,Replay.beforeVesperLead);
      this.Simulation=class extends this.Simulation{
        static authoredVesperWings=true;
        static restore(snapshot,emit){
          return Object.setPrototypeOf(super.restore(snapshot,emit),this.prototype);
        }
        phaseStart(...args){
          super.phaseStart(...args);
          if(skipLead)this.t=0;
        }
      };
    }
    if(tape.simulation===priorHealth||ReplayLog.predatesLives(tape.simulation))
      this.Simulation=historicalRules(this.Simulation,tape.simulation==='3fcf9e0f76ad0c7da87fd281');
    this.log=new ReplayLog({index:true,inspect,simulation:tape.simulation});
    this.next=0;
    this.verified={hits:0,decisions:0};
    this.duel=new this.Simulation(emit,{...tape.initial,timeline:this.log,inspection:true});
    if(tape.initial.mode&&Object.entries(this.duel.tuning).some(([key,value])=>tape.initial.tuning[key]!==value))
      throw Error('invalid');
    this.verifyCheckpoint();
    if(!defer)this.scan(tape.ticks);
  }
  divergence(from,to){
    throw Error('Replay diverged at ticks '+from+'–'+to);
  }
  verifyEvents(from,to){
    for(const key of ['hits','decisions']){
      const expected=this.tape[key],actual=this.log[key];
      let i=this.verified[key];
      while(i<actual.length){
        if(JSON.stringify(actual[i])!==JSON.stringify(expected[i]))this.divergence(from,to);
        i++;
      }
      if(expected[i]?.[0]<=to)this.divergence(from,to);
      this.verified[key]=i;
    }
  }
  verifyCheckpoint(){
    const checks=this.log.checks;
    const i=checks.length-1;
    const [tick,hash]=checks[i];
    if(this.tape.checks[i]?.[0]!==tick||this.tape.checks[i][1]!==hash)
      this.divergence(checks[i-1]?.[0]||0,tick);
    this.verifyEvents(checks[i-1]?.[0]||0,tick);
    const snap=this.log.snapshots.at(-1);
    if(snap.state.tick===tick)snap.next=this.next;
  }
  commands(){
    const d=this.duel,rows=this.tape.commands;
    while(rows[this.next]?.[0]===d.tick){
      const [,name,...args]=rows[this.next++];
      switch(name){
        case 'move':[d.moveX,d.moveY]=args;break;
        case 'press':case 'act':case 'clearBuffer':case 'releaseNameplate':case 'takeControl':
        case 'tune':case 'setInfiniteHealth':case 'setBossHP':d[name](...args);break;
        default:throw Error('Unknown replay command');
      }
    }
  }
  step(){
    const d=this.duel;
    if(d.tick>=this.tape.ticks)return false;
    this.commands();
    const before=this.log.checks.length;
    d.step(this.Simulation.stepSeconds,d.moveX,d.moveY);
    if(this.log.checks.length!==before)this.verifyCheckpoint();
    if(d.tick===this.tape.ticks)this.commands();
    return true;
  }
  // Imported files can be indexed in small chunks between frames.
  scan(steps){
    const t=this.tape,d=this.duel;
    for(let i=0;i<steps&&d.tick<t.ticks;i++)this.step();
    if(d.tick<t.ticks)return false;
    this.commands();
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    this.verifyEvents(this.log.checks.at(-1)[0],d.tick);
    if(this.next!==t.commands.length||
       this.log.checks.length!==t.checks.length||!same(ReplayLog.outcome(d),t.end)||
       this.log.stateDigest(d.capture())!==t.final)this.divergence(this.log.checks.at(-1)[0],d.tick);
    this.ready=true;
    return true;
  }
  seek(tick,emit=()=>{}){
    if(!this.ready||!Number.isFinite(tick))throw Error('Invalid seek');
    tick=Math.max(0,Math.min(this.tape.ticks,Math.round(tick)));
    const snap=this.log.snapshots.findLast(s=>s.state.tick<=tick);
    this.next=snap.next;
    const d=this.duel=this.Simulation.restore(snap.state);
    while(d.tick<tick)this.step();
    if(tick===this.tape.ticks)this.commands();
    d.attach(emit,null,true);
    return d;
  }
  // Show inputs at the command tick, including rejected and buffered presses.
  // The cursor normally precedes this tick's commands. At the end it follows them.
  inputsAtCursor(trail=0){
    const {tick,moveX,moveY}=this.duel,rows=this.tape.commands;
    let x=moveX,y=moveY,i=this.next;
    while(rows[i]?.[0]===tick)i++;
    const ages={};
    let sampled=false;
    for(let j=i-1;j>=0&&rows[j][0]>=tick-trail;j--){
      const [at,name,a,b,c]=rows[j];
      if(name==='move'&&at===tick&&!sampled){x=a;y=b;sampled=true}
      // A direction key can be released between consecutive movement samples.
      if(at===tick&&name==='press'&&a==='roll'&&(b||c)){x=b;y=c;sampled=true}
      if(name==='press'||name==='act')ages[a]??=tick-at;
    }
    if(x<0)ages.left=0;
    if(x>0)ages.right=0;
    if(y<0)ages.up=0;
    if(y>0)ages.down=0;
    return ages;
  }
  branch(tick,emit=()=>{}){
    const d=this.seek(tick);
    if(['won','lost','dying'].includes(d.state))throw Error('Rewind before the finishing hit');
    const t=this.tape;
    const log=new ReplayLog({build:t.build,simulation:t.simulation,record:true});
    log.start(d,t.initial.retry);
    log.initial=structuredClone(t.initial);
    log.commands=t.commands.slice(0,this.next);
    for(const key of ['hits','decisions','checks'])log[key]=t[key].filter(row=>row[0]<=d.tick);
    log.snapshots=this.log.snapshots.filter(s=>s.state.tick<=d.tick);
    log.stride=this.log.stride;
    log.phase=d.phase;
    d.attach(emit,log,true);
    d.takeControl();
    return d;
  }
}
if(typeof module!=='undefined')module.exports=Replay;

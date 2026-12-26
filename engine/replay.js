'use strict';
// A checkpoint is the state after N steps, before commands at tick N.
// The endpoint also includes commands issued since the final step.
const ReplayLog=typeof module==='undefined'?Timeline:require('./timeline.js');
// Bind legacy behavior to this reader only. Restore the same subclass when
// seeking so takeovers inherit the original rules without changing live play.
function playbackClass(initial,rules){
  const patterned=initial.pattern||initial.mode;
  const Base=patterned?(typeof module==='undefined'?PatternDuel:require('./pattern-duel.js')):
    (typeof module==='undefined'?Duel:require('./duel.js').Duel);
  const oni=initial.boss==='oni'&&(rules.recallOniShots||rules.legacyOniFans||rules.waitForAllOniShots);
  const vesper=initial.boss==='vesper'&&rules.fixedWings;
  const rail=initial.boss==='redline'&&rules.legacyRail;
  const burns=initial.mode==='standard'&&rules.standardDodge;
  const frozenSnap=initial.boss==='deadair'&&rules.frozenSnap;
  const legacyAirFans=initial.boss==='deadair'&&rules.legacyAirFans;
  const legacyAirWaves=initial.boss==='deadair'&&rules.legacyAirWaves;
  if(!legacyAirWaves&&!oni&&!vesper&&!rail&&!burns&&!rules.twoHearts&&!rules.keepRedirectCooldown&&!rules.legacyCore&&!rules.legacyRoll)return Base;
  return class extends Base{
    static legacyAirFans=legacyAirFans;
    static legacyAirWaves=legacyAirWaves;
    static legacyRail=rail;
    static legacyRoll=rules.legacyRoll;
    static recallOniShots=rules.recallOniShots;
    static waitForAllOniShots=rules.waitForAllOniShots;
    static legacyOniFans=rules.legacyOniFans;
    static authoredVesperWings=vesper;
    static standardDodge=burns||Base.standardDodge;
    static restore(snapshot,emit){
      return Object.setPrototypeOf(super.restore(snapshot,emit),this.prototype);
    }
    phaseStart(...args){
      super.phaseStart(...args);
      if(vesper&&rules.skipVesperLead)this.t=0;
    }
    resolveTuning(values){
      const t=super.resolveTuning(values);
      if(frozenSnap){
        delete t.airInactive;
        delete t.airWindup;
      }
      if(rules.legacyCore&&!this.practice)t.core=rules.legacyCore;
      if(rules.twoHearts&&(!this.practice||values?.lives===undefined))t.lives=2;
      return t;
    }
    counter(kind,damage){
      const remaining=this.p.cd.redirect;
      super.counter(kind,damage);
      if(rules.keepRedirectCooldown&&kind==='redirect')this.p.cd.redirect=remaining;
    }
  };
}
class Replay{
  static versions=ReplayLog.versions;
  static duration(tape){
    return tape.ticks+(tape.format===2?ReplayLog.afterHitMs*120/1000:0);
  }
  // The Review cursor can keep moving while the verified Duel stays frozen.
  get tick(){return this.duel.tick+this.extra}
  static compatible(recorded,current){return Replay.versions.compatible(recorded,current)}
  constructor(tape,simulation,{emit=()=>{},inspect=false,defer=false}={}){
    if(!Replay.compatible(tape.simulation,simulation))throw Error('Replay build mismatch');
    if(!Number.isSafeInteger(tape.ticks)||tape.ticks<0)throw Error('Invalid recording length');
    this.tape=tape;
    this.duration=Replay.duration(tape);
    this.extra=0;
    this.afterHit=(tape.afterHit||[]).map(([ms,name,x,y])=>({
      tick:tape.ticks+Math.max(1,Math.round(ms*120/1000)),ms,name,x,y
    }));
    this.Simulation=playbackClass(tape.initial,Replay.versions.rulesFor(tape.simulation));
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
    if(d.tick>=this.tape.ticks){
      if(this.tick>=this.duration)return false;
      this.extra++;
      return true;
    }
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
    tick=Math.max(0,Math.min(this.duration,Math.round(tick)));
    this.extra=Math.max(0,tick-this.tape.ticks);
    tick-=this.extra;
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
    const {moveX,moveY}=this.duel,tick=this.tick,rows=this.tape.commands;
    let x=moveX,y=moveY,i=this.next;
    while(rows[i]?.[0]===tick)i++;
    const ages={};
    let sampled=false;
    if(this.extra)for(const e of this.afterHit){
      if(e.tick>tick)break;
      if(e.name==='move'){x=e.x;y=e.y}
      else if(tick-e.tick<=trail)ages[e.name]=tick-e.tick;
    }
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

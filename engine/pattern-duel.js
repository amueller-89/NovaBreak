'use strict';
const patternModel=typeof module==='undefined'?Patterns:require('./patterns.js');
const PatternBase=typeof module==='undefined'?Duel:require('./duel.js').Duel;
class PatternDuel extends PatternBase{
  static standardDodge=30;
  static storyTiming=Object.freeze({window:210,miss:340});
  static followThroughTicks=3*120;
  static phraseScope(scope){return ['phrase','neighbors','context'].includes(scope)}
  static pack(profile,options={}){
    const settings={scope:'full',index:0,lead:0,branch:'auto',revision:0,...options};
    // Version 1 clips ended on the boundary. Keep their exact simulation and
    // checkpoint shape for recordings made before the follow-through.
    const version=this.phraseScope(settings.scope)?2:1;
    const payload={version,profile:structuredClone(profile),...settings};
    const log=typeof module==='undefined'?Timeline:require('./timeline.js');
    return {...payload,hash:log.digest(payload)};
  }
  static verify(pattern,boss,n){
    const {profile,scope,index,lead,branch,revision,hash,version}=pattern;
    if(!(version===1||version===2&&this.phraseScope(scope))||Object.keys(pattern).length!==8||profile.boss!==boss||
      !['phrase','neighbors','phase','full','context'].includes(scope)||!['auto','clean','miss'].includes(branch)||
      !Number.isInteger(index)||index<0||index>=profile.phases[n].slots.length||
      !Number.isFinite(lead)||lead<0||lead>10||!Number.isSafeInteger(revision)||revision<0||
      this.pack(profile,{scope,index,lead,branch,revision,version}).hash!==hash)throw Error('invalid');
    patternModel.validate(boss,n,'profile',profile);
  }
  static builtIn(boss,mode,profileVersion){
    if(!['standard','story'].includes(mode))throw Error('invalid');
    const profile=patternModel.adapters[boss].publicProfile(mode,profileVersion);
    // Keep editable names out of the replay digest.
    profile.name=profile.id;
    for(const phase of profile.phases){
      phase.name=phase.id;
      for(const slot of phase.slots){
        for(const p of [slot.phrase,...slot.pool])p.name=p.id;
      }
    }
    return this.pack(profile);
  }
  constructor(emit=()=>{},opts){
    const {mode,pattern,profileVersion}=opts;
    if(mode&&pattern)throw Error('invalid');
    super(undefined,{...opts,practice:!mode||!!opts.practice,timeline:null});
    if(mode){
      this.mode=mode;
      this.tune(opts.tuning);
      this.pattern=PatternDuel.builtIn(this.boss,mode,opts.inspection?profileVersion:undefined);
      if(profileVersion!==undefined&&profileVersion!==this.pattern.hash)throw Error('version');
    }else{
      PatternDuel.verify(pattern,this.boss,this.phase);
      this.pattern=structuredClone(pattern);
    }
    this.attach(emit,opts.timeline,!!opts.inspection);
    opts.timeline?.start(this,!!opts.retry);
    this.phaseStart(this.phase,null,!!opts.retry);
    opts.timeline?.checkpoint(this);
  }
  resolveTuning(values){
    if(!this.mode)return super.resolveTuning(values);
    const base=this.mode==='standard'?{dodge:this.constructor.standardDodge}:PatternDuel.storyTiming;
    return this.practice?super.resolveTuning({...base,...values}):{...super.resolveTuning(),...base};
  }
  static restore(s,emit){
    const d=super.restore(s,emit);
    Object.setPrototypeOf(d,this.prototype);
    if(d.stage)Object.setPrototypeOf(d.stage,d.adapter.Stage.prototype);
    return d;
  }
  get adapter(){return patternModel.adapters[this.boss]}
  static fights=new WeakMap();
  get fight(){
    const fight=super.fight;
    if(!this.pattern||fight.Stage)return fight;
    if(!PatternDuel.fights.has(fight)){
      PatternDuel.fights.set(fight,{...fight,
        wait:(d,e)=>e.type==='barrier'?!!d.returns.length:fight.wait?.(d,e),
        skip:(d,e)=>d.boss==='vesper'&&d.pattern.branch!=='auto'?
          d.pattern.branch==='clean'&&(e.type==='scales'||e.args[2]==='scales'):fight.skip?.(d,e)
      });
    }
    return PatternDuel.fights.get(fight);
  }
  phaseStart(n,...args){
    super.phaseStart(n,...args);
    if(!this.pattern)return;
    const {profile,scope,index,lead}=this.pattern;
    const phase=profile.phases[n];
    this.b.hp=this.b.max=phase.hp;
    this.arrangement=phase;
    if(scope==='phrase'||scope==='neighbors'){
      const side=scope==='neighbors'?1:0;
      this.arrangement={...phase,opening:0,slots:phase.slots.slice(Math.max(index-side,0),index+side+1)};
    }
    this.leadTicks=scope==='context'?0:Math.round(lead*120);
    this.lastPhrase=null;
    this.sequence=patternModel.draw(this,this.arrangement);
    this.completed=false;
    if(this.pattern.version===2){
      if(scope==='context')this.sequence.length=index+1;
      const last=this.sequence.at(-1);
      this.testEnd=last.at+last.p.duration;
    }
    if(this.stage){
      Object.setPrototypeOf(this.stage,this.adapter.Stage.prototype);
      this.stageIndex=0;
      this.stageStart=0;
      this.stageSlot();
    }else{
      this.events=patternModel.compile(this);
      if(this.pattern.version===2)this.events=this.events.filter(e=>e.type!=='loop');
    }
  }
  stageSlot(){
    const s=this.stage;
    let p=this.sequence[this.stageIndex].p;
    if(s.tick-this.stageStart>=Math.round(p.duration*120)){
      this.stageIndex++;
      if(this.stageIndex===this.sequence.length){
        this.loop++;
        this.sequence=this.upcoming||patternModel.draw(this,this.arrangement);
        this.upcoming=null;
        this.stageIndex=0;
        this.completed=true;
      }
      this.stageStart=s.tick;
      p=this.sequence[this.stageIndex].p;
    }
    if(this.boss==='deadair'){
      if(this.stageIndex+1===this.sequence.length&&!this.upcoming){
        this.loop++;
        this.upcoming=patternModel.draw(this,this.arrangement);
        this.loop--;
      }
      s.channel=p.channel;
      s.upNext=(this.sequence[this.stageIndex+1]||this.upcoming[0]).p.channel;
      s.limit=Math.round(p.duration*120);
    }
    return {p,local:s.tick-this.stageStart};
  }
  event(e){
    if(e.type==='barrier')return;
    if(e.type==='fan'&&e.args[4]){
      this.aim=e.args[4];
      super.event(e);
      this.aim=0;
      return;
    }
    super.event(e);
    if(e.type==='loop'){
      this.completed=true;
      this.sequence=patternModel.draw(this,this.arrangement);
      this.events=patternModel.compile(this);
    }
  }
  fire(x,y,angle,...rest){super.fire(x,y,angle+(this.aim||0),...rest)}
  beforeSelection(){
    const {index,lead}=this.pattern;
    if(this.loop)return false;
    const target=this.sequence[index];
    const elapsed=this.stage?this.stage.tick/120:this.t;
    return elapsed+lead+1/120<target.at;
  }
  advanceTick(...args){
    if(this.leadTicks&&this.state==='fight'){
      this.tick++;
      this.leadTicks--;
      return;
    }
    const before=this.elapsed;
    super.advanceTick(...args);
    if(this.pattern.version===2){
      // Count only active ticks. Pausing, hit freezes and earlier Snaps cost
      // none of the time available to dodge or return the last volley.
      if(this.elapsed===before||this.completed)return;
      if(this.tailTicks){
        this.tailTicks--;
        this.completed=this.tailTicks===0;
      }else if(this.stage){
        const last=this.sequence.length-1;
        if(this.stageIndex===last&&this.stage.tick-this.stageStart>=Math.round(this.sequence[last].p.duration*120))
          this.tailTicks=PatternDuel.followThroughTicks;
      }else if(this.t>=this.testEnd)this.tailTicks=PatternDuel.followThroughTicks;
      return;
    }
    if(this.pattern.scope==='context'&&!this.completed){
      const target=this.sequence[this.pattern.index];
      this.completed=this.stage?this.stageIndex>this.pattern.index:this.t>=target.at+target.p.duration;
    }
  }
}
if(typeof module!=='undefined')module.exports=PatternDuel;

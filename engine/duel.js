'use strict';
const duelRules=typeof module==='undefined'?{RULES,TUNING,tuneValues,clamp}:require('./rules.js');
const rosterData=typeof module==='undefined'?BOSSES:require('./registry.js').BOSSES;

class Duel {
  static stepSeconds=duelRules.RULES.step;
  constructor(emit=()=>{},{boss='oni',seed=0,phase=0,practice=false,retry=false,invulnerable=false,infiniteHealth=invulnerable,tuning,timeline=null,inspection=false}={}) {
    this.seed=this.randomState=seed>>>0;
    this.motionTicks=this.rhythmTicks=this.tick=0;
    this.buffer=null;this.moveX=0;this.moveY=0;
    this.boss=boss;
    this.practice=practice||phase!==0||infiniteHealth||!!rosterData[boss].devOnly;
    this.infiniteHealth=infiniteHealth;
    this.tune(tuning);
    this.elapsed=0;
    this.stats={parries:0,perfect:0,counters:0,rolls:0,hits:0};
    this.freeze=0;
    this.phase=phase;
    this.attach(emit,timeline,inspection);
    timeline?.start(this,retry);
    this.phaseStart(phase,null,retry);
    timeline?.checkpoint(this);
  }
  attach(emit,timeline,inspection){
    this.inspection=inspection;
    this.timeline=timeline;
    this.emit=timeline?(name,data)=>{
      timeline.cue(this,name,data);
      emit(name,data);
    }:emit;
  }
  // Clone the entire data graph, including pending inputs and aliased notes.
  // Browser resources, callbacks and observer history are outside that graph.
  capture(){
    const {emit,timeline,inspection,...state}=this;
    return structuredClone(state);
  }
  static restore(snapshot,emit=()=>{}){
    const d=Object.assign(Object.create(Duel.prototype),structuredClone(snapshot));
    if(d.stage)Object.setPrototypeOf(d.stage,d.fight.Stage.prototype);
    d.attach(emit,null,true);
    return d;
  }
  resolveTuning(values){
    return duelRules.tuneValues(this.practice?values:undefined,this.boss);
  }
  tune(values){
    const previous=this.tuning;
    const t=this.tuning=this.resolveTuning(values);
    if(this.p){
      // Preserve hearts already lost. Shrinking the cap cannot kill a live pilot.
      if(this.p.hp>0)this.p.hp=Math.max(1,this.p.hp+t.lives-previous.lives);
      this.p.core=t.core;
      this.timeline?.command(this,'tune',t);
    }
    this.duration={...duelRules.RULES.duration,parry:t.window/1000};
    this.cooldown={...duelRules.RULES.cooldown,parry:Math.max(t.miss,t.window)/1000,roll:t.roll/1000};
  }
  get defeatLabel(){
    return this.state==='won'?this.definition.defeated:'';
  }
  // The countdown includes the hold. Animation and sound share the original
  // timeline so a longer read never stretches the approach or the pullback.
  get entryTime(){
    const boss=rosterData[this.boss];
    const t=boss.entrance+this.holdDuration-this.intro;
    return t-duelRules.clamp(t-boss.holdAt,0,this.holdDuration);
  }
  get definition(){return rosterData[this.boss]}
  get fight(){return this.definition.fight}
  get held(){return !!this.stage?.held}
  // The key identifies a scheduled attack across attempts on the same build.
  markAttack(kind,key){
    this.attackId=this.boss+'/'+this.phase+'/'+kind+'/'+key;
    this.timeline?.mark(this,'attack',{attack:this.attackId});
    return this.attackId;
  }
  event(event){
    const {type,args:[n,speed,offset]}=event;
    const b=this.b;
    if(type==='loop') {
      this.loop++;
      this.t=0;
      this.index=0;
    } else if(type==='move') {
      b.move={from:b.x,to:n,duration:speed,age:0};
    }else{
      if(this.fight.skip?.(this,event))return;
      const attack=this.markAttack(type,this.stage?.tick??(this.loop+'/'+this.index));
      if(type!=='special')return this.fight.attack?.(this,event);
      const volley=!!offset;
      this.special={attack,kind:n,left:speed,duration:speed,angle:0,volley};
      this.emit('warn',this.special);
    }
  }
  step(dt,dx=0,dy=0){
    this.advanceTick(dt,dx,dy);
    if(!this.held)this.motionTicks++;
    if(this.rhythm)this.rhythmTicks++;
    this.timeline?.checkpoint(this);
  }
  advanceTick(dt,dx,dy){
    this.sampleInput(dt,dx,dy);
    this.tick++;
    if(this.state!=='fight'||this.freeze>0)return this.scene(dt);
    if(this.stage?.hold?.(this))return;
    // Negative phase time lets the pilot move before scored play begins.
    if(this.t<0)this.t=this.t+dt>=-1e-8?0:this.t+dt;
    else{
      this.t+=dt;
      this.elapsed+=dt;
    }
    const {p,b}=this;
    b.flash=Math.max(0,b.flash-dt);
    b.y=167+Math.sin(this.elapsed*2.7)*10;
    this.fight.hover?.(this);
    if(b.move) {
      const m=b.move;
      m.age+=dt;
      const f=Math.min(1,m.age/m.duration);
      b.x=m.from+(m.to-m.from)*f*f*(3-2*f);
      if(f===1) b.move=null;
    }
    this.movePilot(dt,dx,dy);
    if(this.stage)this.stage.advance(this);
    while(this.events[this.index]?.time<=this.t){
      const next=this.events[this.index];
      if(this.fight.wait?.(this,next)){
        this.t=next.time;
        break;
      }
      this.index++;
      this.event(next);
    }
    this.fight.hazards?.(this,dt);
    this.updateSpecial(dt);
    this.updateRhythm(dt);
    this.updateShots(dt);
    if(p.action) {
      p.left-=dt;
      if(p.left<=0){
        if(p.action==='parry')this.timeline?.mark(this,'whiff',{lockout:p.cd.parry});
        p.action=null;
      }
    }
    if(this.state==='fight') this.updateReturns(dt);
  }
}

// Keep one simulation object. These methods all operate on the same tick
// and state, in the explicit order above.
if(typeof module==='undefined'){
  Object.assign(Duel.prototype,DuelRandom,DuelInput,Pilot,Projectiles,Rhythm,Cinematic);
}else{
  Object.assign(Duel.prototype,require('./random.js'),require('./input.js'),require('./pilot.js'),require('./projectiles.js'),
    require('./rhythm.js'),require('./cinematic.js'));
}

if(typeof module!=='undefined')module.exports={Duel,...duelRules,score:rosterData.oni.fight.score};

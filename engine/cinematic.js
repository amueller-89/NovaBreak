'use strict';
const NAMEPLATE_HOLD=2;
const Cinematic={
  holdDuration:NAMEPLATE_HOLD,
  releaseNameplate(){
    if(this.state!=='intro'||this.phase)return false;
    const {entrance,titleAt,holdAt}=this.definition;
    if(this.entryTime<titleAt-1e-8||this.intro<=entrance-holdAt+1e-8)return false;
    this.timeline?.command(this,'releaseNameplate');
    this.intro=entrance-holdAt;
    return true;
  },
  phaseStart(phase,change=null,retry=false) {
    const boss=this.definition;
    this.change=change;
    this.death=null;
    this.phase=phase;
    this.attackId=null;
    this.loop=0;
    this.intro=retry?0:change?1.5:phase?2:boss.entrance+NAMEPLATE_HOLD;
    this.state=this.intro?'intro':'fight';
    this.p={x:640,y:546,core:this.tuning.core,hp:this.tuning.lives,vx:0,vy:0,face:1,guard:0,action:null,left:0,
      cd:{roll:0,parry:0,redirect:0,vault:0}};
    const hp=this.definition.hp[phase];
    this.b={x:640,y:167,hp,max:hp,flash:0};
    this.special=null;
    this.rhythm=null;
    this.shots=[];
    this.orbShare=0;
    this.returns=[];
    this.stage=this.fight.Stage?new this.fight.Stage(phase):null;
    this.fight.start?.(this,change);
    this.events=this.fight.score?.(phase)||[];
    this.index=0;
    this.t=this.fight.startTime?.(this,change)??0;
    if(this.intro)this.emit('intro', {phase,boss:this.boss,recovered:!!change});
  },
  finish(){
    this.state='dying';
    this.shots=[];this.returns=[];
    this.special=this.rhythm=null;
    this.p.action=null;
    this.death={time:0,x:this.b.x,y:this.b.y,py:this.p.y,resultsDelay:this.fight.resultsDelay};
    this.fight.finish(this);
  },
  phaseBreak(){
    const {b,p}=this;
    this.state='transition';
    this.change={time:0,recoverAt:this.definition.recoverAt??1,x:b.x,y:b.y,px:p.x,py:p.y,vx:p.vx};
    this.fight.break?.(this);
    this.emit('phaseBreak',{x:b.x,y:b.y,shots:this.shots});
    this.shots=[];
    this.returns=[];
    this.special=this.rhythm=null;
  },
  // One continuous clock spans the recoil, return to center and phase title.
  // No attack, input or score time advances during the handoff.
  regroup(dt){
    const {change:q,b,p}=this;
    const t=q.time;
    const u=Math.max(0,Math.min(1,(t-.14)/.86)),f=u*u*(3-2*u);
    const recoil=Math.min(1,t/.42);
    b.flash=Math.max(0,b.flash-dt);
    b.x=q.x+(640-q.x)*f;
    b.y=q.y+(167-q.y)*f-34*Math.sin(Math.PI*recoil)*(1-recoil);
    p.x=q.px+(640-q.px)*f;
    p.y=q.py+((this.fight.homeY??546)-q.py)*f;
    p.guard=Math.max(0,p.guard-dt);
    p.vx=q.vx*(1-f);
    for(const k in p.cd)p.cd[k]=Math.max(0,p.cd[k]-dt);
    if(p.action&&(p.left-=dt)<=0)p.action=null;
    if(p.railRoll&&(p.railRoll.left-=dt)<=0)p.railRoll=null;
    if(t>=q.recoverAt-1e-8)this.phaseStart(1,q);
  },
  scene(dt){
    if(this.state==='dying')return this.fight.ending(this,dt);
    if(this.freeze>0){this.freeze=Math.max(0,this.freeze-dt);return;}
    if(this.change){
      this.change.time+=dt;
      this.fight.recover?.(this,this.change.time,dt);
    }
    if(this.state==='transition')return this.regroup(dt);
    if(this.state==='intro') {
      const before=this.entryTime;
      this.intro-=dt;
      if(this.change)this.b.y=167+Math.sin(this.elapsed*2.7)*10*(1-this.intro/1.5);
      if(!this.phase)this.fight.entrance(this,before,this.entryTime);
      if(this.intro<=0){this.state='fight';this.change=null}
    }
  }
};

if(typeof module!=='undefined')module.exports=Cinematic;

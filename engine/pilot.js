'use strict';
const pilotClamp=typeof module==='undefined'?clamp:require('./rules.js').clamp;
const Pilot={
  tryAction(action){
    if(!Object.hasOwn(this.duration,action))return false;
    const ok=this.beginAction(action);
    if(this.timeline?.inspect){
      const p=this.p;
      const reason=this.state!=='fight'?this.state:this.held?'held':this.freeze>0?'freeze':
        p.cd[action]>0?'lockout':'busy';
      this.timeline.mark(this,ok?'accepted':'rejected',{action,reason:ok?null:reason,
        remaining:ok?0:p.cd[action],window:this.duration[action]});
    }
    return ok;
  },
  beginAction(action) {
    const p=this.p;
    if(this.state!=='fight'||p.cd[action]!==0||this.freeze>0||this.held)return false;
    if(action==='roll'&&this.stage?.startRoll)return this.stage.startRoll(this);
    if(p.action)return false;
    if(p.railRoll&&action!=='parry'&&!(action==='redirect'&&this.stage?.canRedirectRolling?.(this)))return false;
    p.action=action;
    p.left=p.duration=this.duration[action];
    p.cd[action]=this.cooldown[action];
    if(action==='roll') {
      p.dx=p.vx||(!p.vy?p.face:0);
      p.dy=p.vy;
      this.stats.rolls++;
    }
    this.emit(action,p);
    return true;
  },
  hurt(cause,attack) {
    const p=this.p;
    const beat=cause==='beat'||cause==='duet'||cause==='spark';
    if(p.guard>0||(!beat&&(p.action==='roll'||p.railRoll))) return;
    p.guard=beat?.32:1.38;
    if(!this.infiniteHealth)p.hp--;
    this.stats.hits++;
    this.cause=cause;
    this.hitSource=attack;
    this.freeze=beat||this.stage?0:.082;
    if(this.stage)this.stage.combo=0;
    this.emit('hurt',p);
    this.clearNear(112);
    if(!p.hp) this.state='lost';
  },
  counter(kind,damage) {
    const p=this.p;
    if(kind==='parry'||kind==='perfect') {
      this.stats.parries++;
      if(kind==='perfect') this.stats.perfect++;
      p.cd.parry=0;
    } else {
      this.stats.counters++;
      if(kind==='redirect')p.cd.redirect=0;
      if(!this.rhythm&&!this.stage)p.guard=Math.max(kind==='vault'?.56:.3,p.guard);
      this.clearNear(kind==='vault'?300:140);
    }
    p.action=null;
    p.left=0;
    const timed=this.stage||this.rhythm||(this.special?.volley&&kind==='redirect');
    if(this.stage)this.stage.combo++;
    this.freeze=timed?0:kind==='parry'?.038:.065;
    this.returns.push({x:p.x,y:p.y,kind,damage:Math.round(damage*this.tuning.damage/100)});
    this.emit('counter',{x:p.x,y:p.y,kind,beat:!!(this.rhythm||this.stage),combo:this.stage?.combo,train:this.rhythm?.train});
  },
  // A neutral dodge can launch through tick eight (four 60 Hz frames).
  // Only travel accelerates. Older tapes auto-launch forward after tick four.
  aimRoll(dt){
    const p=this.p,r=p.railRoll||p;
    const legacy=this.constructor.legacyRoll;
    if(!p.vx&&!p.vy&&r.duration-r.left<(legacy?4:8)*dt-1e-8){
      if(p.railRoll)r.left-=dt;
      return false;
    }
    delete p.rollAim;
    if(!legacy&&!p.vx&&!p.vy)return true;
    if(p.railRoll){
      p.railRoll={...r,...this.stage.roll(p),duration:r.left,left:r.left};
    }else{
      p.dx=p.vx||(!p.vy?p.face:0);
      p.dy=p.vy;
      p.rollTravel=p.left;
    }
    return true;
  },
  movePilot(dt,dx,dy){
    const p=this.p;
    p.guard=Math.max(0,p.guard-dt);
    for(const k in p.cd) p.cd[k]=Math.max(0,p.cd[k]-dt);
    const scale=Math.max(1,Math.hypot(dx,dy));
    p.vx=dx/scale;p.vy=dy/scale;
    if(dx) p.face=Math.sign(dx);
    const roll=p.action==='roll';
    if(p.rollAim&&!this.aimRoll(dt))return;
    let speed=roll?720:284*this.tuning.move/100;
    if(roll&&p.rollTravel){
      speed*=Math.ceil(p.duration/dt)/Math.ceil(p.rollTravel/dt);
    }
    if(roll&&p.left<=dt){
      delete p.rollTravel;
      delete p.spin;
    }
    if(p.railRoll)return this.stage.moveRoll(p,dt);
    p.x=pilotClamp(p.x+dt*speed*(roll?p.dx:p.vx),38,1242);
    p.y=pilotClamp(p.y+dt*speed*(roll?p.dy:p.vy),304,618);
  }
};

if(typeof module!=='undefined')module.exports=Pilot;

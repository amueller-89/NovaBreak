'use strict';
const projectileRules=typeof module==='undefined'?RULES:require('./rules.js').RULES;
const Projectiles={
  fire(x,y,angle,speed,r=8,curve=0,scale=false) {
    // Distribute the requested share across each phase without random
    // rerolls. Scales keep their original timing.
    let dodge=false;
    if(!scale){
      this.orbShare+=this.tuning.dodge;
      if(this.orbShare>=100){dodge=true;this.orbShare-=100}
      speed*=this.tuning.speed/100;
    }
    this.shots.push({attack:this.attackId,x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r,curve,age:0,dodge,scale});
  },
  clearNear(radius) {
    for(const a of this.shots) {
      if(!a.dead&&this.liveShot(a)&&Math.hypot(a.x-this.p.x,a.y-this.p.y)<radius) {
        a.dead=true;
        this.emit('break',a);
      }
    }
  },
  liveShot(a){
    return this.stage?.liveShot?.(a)??true;
  },
  parryableShot(a){
    return !a.dodge&&(this.liveShot(a)||!!this.stage?.previewParry?.(this,a));
  },
  updateShots(dt) {
    const {p}=this;
    let nearest=Infinity,target=null;
    for(const a of this.shots) {
      if(a.dead)continue;
      if(a.curve && a.age<1.6) {
        const c=Math.cos(a.curve*dt),s=Math.sin(a.curve*dt);
        [a.vx,a.vy]=[a.vx*c-a.vy*s,a.vx*s+a.vy*c];
      }
      a.age+=dt;
      a.x+=a.vx*dt;
      a.y+=a.vy*dt;
      if(a.x < -18||a.x>1298||a.y<0||a.y>746) {a.dead=true;continue;}
      if(p.action!=='parry'||!this.parryableShot(a))continue;
      const gap=Math.hypot(a.x-p.x,a.y-p.y)-a.r;
      if(gap<=this.tuning.reach&&gap<nearest){
        nearest=gap;
        target=a;
      }
    }
    if(target) {
      target.dead=true;
      const perfect=nearest<=projectileRules.perfect;
      this.counter(perfect?'perfect':'parry',perfect?11:7);
    }
    // Other bullets can still strike on the same tick, even inside reach.
    for(const a of this.shots){
      if(!a.dead&&this.liveShot(a)&&(a.x-p.x)**2+(a.y-p.y)**2<=(p.core+a.r)**2){
        this.hurt(a.dodge?'dodge':'shot',a.attack);
        break;
      }
    }
    this.shots=this.shots.filter(a=>!a.dead);
  },
  updateReturns(dt) {
    const b=this.b;
    for(const a of this.returns) {
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),step=dt*1450;
      if(d<step+22) {
        a.done=true;
        if(this.fight.deferReturn?.(this,a))continue;
        b.hp=Math.max(0,b.hp-a.damage);
        b.flash=.11;
        this.emit('hit',a);
        if(!b.hp) {
          if(this.phase)this.finish();
          else this.phaseBreak();
          return;
        }
      } else {
        a.x+=step*dx/d;a.y+=step*dy/d;
      }
    }
    this.returns=this.returns.filter(a=>!a.done);
  }
};

if(typeof module!=='undefined')module.exports=Projectiles;

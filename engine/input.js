'use strict';
// Commands are applied between ticks. A press tries immediately. Only the
// most recent unsuccessful press can survive a short freeze or recovery.
const DuelInput={
  press(name,x=0,y=0,aim=false){
    if(this.state!=='fight'||!Object.hasOwn(this.duration,name))return false;
    this.buffer={name,life:.078};
    if(aim&&name==='roll'&&!x&&!y){
      this.buffer.aim=true;
      this.timeline?.command(this,'press',name,x,y,true);
    }else this.timeline?.command(this,'press',name,x,y);
    return this.consume(x,y);
  },
  consume(x,y){
    const {name}=this.buffer;
    if(name==='roll'){
      const scale=Math.max(1,Math.hypot(x,y));
      this.p.vx=x/scale;this.p.vy=y/scale;
    }
    if(!this.tryAction(name))return false;
    if(this.buffer.aim&&!x&&!y){
      const p=this.p;
      p.rollAim=true;
      if(!this.constructor.legacyRoll){
        const r=p.railRoll||p;
        r.dx=r.dy=0;
        r.spin={direction:p.face||1,duration:r.duration};
      }
    }
    this.buffer=null;
    return true;
  },
  clearBuffer(){
    if(!this.buffer)return;
    this.timeline?.command(this,'clearBuffer');
    this.buffer=null;
  },
  // Immediate (unbuffered) inputs are also used by the simulated pilots.
  act(name){
    this.timeline?.command(this,'act',name);
    return this.tryAction(name);
  },
  setInfiniteHealth(on){
    if(!this.practice)return;
    this.timeline?.command(this,'setInfiniteHealth',on);
    this.infiniteHealth=!!on;
  },
  takeControl(){
    this.timeline?.command(this,'takeControl');
    this.practice=true;
    this.inspection=true;
  },
  setBossHP(hp){
    if(!this.practice||!Number.isInteger(hp)||hp<1||hp>9999||this.state!=='fight')return;
    this.timeline?.command(this,'setBossHP',hp);
    this.b.hp=hp;
    this.b.max=Math.max(this.b.max,hp);
  },
  sampleInput(dt,x,y){
    if(x!==this.moveX||y!==this.moveY){
      this.moveX=x;this.moveY=y;
      this.timeline?.command(this,'move',x,y);
    }
    if(!this.buffer)return;
    this.buffer.life-=dt;
    if(this.buffer.life<=0){
      this.timeline?.mark(this,'expired',{action:this.buffer.name});
      this.buffer=null;
    }else this.consume(x,y);
  }
};
if(typeof module!=='undefined')module.exports=DuelInput;

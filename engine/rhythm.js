'use strict';
// Bosses supply the beat grid and cues. One judgement loop owns all windows.
const Rhythm={
  updateRhythm(dt) {
    const {p,rhythm:r}=this;
    if(!r)return;
    if(!r.externalClock)r.time+=dt;
    this.fight.countIn?.(this,r);
    const due=r.beats[r.index];
    if(due===undefined){
      if(r.time>=(r.end??r.beats.at(-1)+.26))this.rhythm=null;
      return;
    }
    const late=r.time-due;
    if(late<0)return;
    const note=r.slots?.[r.index];
    const action=note?.key==='K'?'redirect':'parry';
    if(!r.sounded){
      this.emit(r.sound||'beat',{...note,index:r.index,side:r.side});
      r.sounded=true;
    }
    // Center the usual 170 ms window on the beat. A held key cannot
    // retrigger, and the next note keeps its original deadline on a miss.
    const window=p.action===action?p.duration:this.duration[action];
    const offset=late-dt-(window-p.left);
    if(p.action===action&&Math.abs(offset)<=window/2){
      const perfect=Math.abs(offset)<=.038;
      const kind=action==='redirect'?'redirect':perfect?'perfect':'parry';
      r.results.push(kind);
      this.counter(kind,action==='redirect'?20:perfect?11:7);
    } else if(late>=window/2) {
      r.results.push('miss');
      this.hurt(r.miss||'beat',r.attack);
    } else return;
    this.timeline?.mark(this,'judgement',{attack:r.attack,index:r.index,action,window,due,
      offset:r.results.at(-1)==='miss'?null:offset,result:r.results.at(-1)});
    this.fight.judged?.(this,r);
    r.index++;
    r.sounded=false;
    if(r.index===r.beats.length&&!r.results.includes('miss'))this.fight.perfectPhrase?.(this,r);
  },
  updateSpecial(dt) {
    const {p,b,special:s}=this;
    if(!s) return;
    s.left-=dt;
    const {x,y}=this.stage?.origin?.(b,s)??b;
    s.x=x;s.y=y;
    if(s.volley||this.stage){
      // The boss moves during the warning. Lock the target point so the
      // beam doesn't drift off a stationary pilot as she crosses the sky.
      if(s.left>.29){s.tx=p.x;s.ty=p.y}
      s.angle=Math.atan2(s.ty-y,s.tx-x);
    }else if(s.left>.29) s.angle=Math.atan2(p.y-b.y,p.x-b.x);
    if(s.left<=(this.stage?.18:.22)&&!s.cued) {
      s.cued=true;
      this.emit('cue',s);
    }
    if(s.left>1e-8) return;
    const distance=Math.abs((p.x-x)*Math.sin(s.angle)-(p.y-y)*Math.cos(s.angle));
    const hit=s.kind==='vault'||distance<30+p.core;
    const success=p.action===s.kind && (hit||distance<86);
    if(this.stage&&hit&&!success&&s.left>-.06&&p.action!=='roll'&&!p.railRoll)return;
    this.emit('impact',{...s,impactY:s.kind==='vault'?p.y:y,success});
    if(success)this.counter(s.kind,20);
    else if(hit) this.hurt(s.kind,s.attack);
    this.special=null;
  }
};

if(typeof module!=='undefined')module.exports=Rhythm;

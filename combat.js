'use strict';
// World coordinates are 1280 × 720. All combat clocks are in seconds.
const RULES = {
  step: 1 / 120, hp: [260, 360], core: 7, reach: 42, perfect: 26,
  duration: { parry: .17, roll: .245, redirect: .22, vault: .22 },
  cooldown: { parry: .46, roll: .76, redirect: .68, vault: .68 }
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TAU = Math.PI * 2;
const EIGHTH = 30 / 132;
const BEAT_LEAD = 4 * EIGHTH;
const BOSSES={oni:{name:'Oni-9',hp:RULES.hp,score}};

// Each score repeats identically. Aimed volleys sample the pilot at release.
function score(phase) {
  const events = [];
  const at = (time, type, ...args) => events.push({time, type, args});
  const move = (t,x,seconds=1.1) => at(t,'move',x,seconds);
  const fan = (t,count,speed,gap,hand=0) => at(t,'fan',count,speed,gap,hand);
  const whirl = (t,count,dir,delay=.16) => {
    for(let i=0;i<count;i++) at(t+i*delay,'ring',phase?22:18,phase?228:199,dir*i*.064);
  };
  const lance = (t,delay=1.28) => at(t,'special','redirect',delay);
  const sweep = (t,delay=1.38) => at(t,'special','vault',delay);
  const lanes = t => at(t,'lanes',phase?1.06:1.28);
  const petals = (t,n) => {
    for(let i=0;i<n;i++) at(t+i*.24,'petals',i);
  };
  // Insert passages from last to first so each splice uses the original
  // score's timestamps. Notes are eighth-note offsets from the first impact.
  const phrase = (t,notes,rest=0) => {
    const span=rest+BEAT_LEAD+(notes.at(-1)+2)*EIGHTH;
    for(const ev of events)if(ev.time>=t)ev.time+=span;
    at(t+rest,'rhythm',notes);
  };
  if(phase===0) {
    fan(.45,11,330,.155);
    fan(1.42,13,340,.15);
    fan(2.06,13,340,.15);
    lanes(2.83);
    move(2.75,392);
    whirl(3.54,7,1);
    fan(4.98,9,335,.16);
    lance(6.6);
    move(8.15,865);
    fan(9,13,348,.13,-1);
    fan(9.49,13,348,.13,1);
    fan(10.49,15,392,.12);
    lanes(10.92);
    move(11.04,640);
    sweep(12.18);
    petals(14,6);
    fan(15.85,9,340,.15);
    fan(16.46,9,370,.15);
    move(16.72,952);
    whirl(17.68,8,-1);
    lance(20.3,1.14);
    move(21.65,640);
    at(23.1,'loop');
    phrase(14,[0,1,3,4,7]);
    phrase(3.54,[0,2,4,7,8],1.15);
  } else {
    whirl(.2,8,1,.135);
    fan(1,13,369,.115);
    fan(1.6,13,369,.115);
    lance(2.9,1.04);
    move(4.12,310,.82);
    lanes(4.14);
    petals(4.78,8);
    fan(5.3,9,385,.14,1);
    fan(6.16,11,380,.16,-1);
    sweep(7.86,1.16);
    move(9.1,970,1.55);
    lanes(9.18);
    for(let i=0;i<5;i++) fan(9.52+i*.42,11,386,.156,i%2?1:-1);
    lance(12.12,1.12);
    lance(13.56,.94);
    move(14.68,640,.85);
    lanes(14.66);
    for(let i=0;i<10;i++) {
      at(15.52+i*.19,'ring',17,227,i*.074,-1);
      at(15.52+i*.19,'ring',17,227,-i*.074,1);
    }
    sweep(18.22,1.04);
    fan(19.58,15,370,.128);
    fan(20.04,15,370,.128);
    fan(20.98,15,409,.128);
    lance(21.76,.98);
    at(23.35,'loop');
    phrase(14.66,[0,1,3,4,5,7,8]);
    phrase(4.12,[0,1,2,5,6,7]);
  }
  return events.sort((a,b)=>a.time-b.time);
}

class Duel {
  constructor(emit=()=>{},{boss='oni',phase=0,practice=false,invulnerable=false}={}) {
    this.emit=emit;
    this.boss=boss;
    this.practice=practice||phase!==0||invulnerable;
    this.invulnerable=invulnerable;
    this.elapsed=0;
    this.stats={parries:0,perfect:0,counters:0,rolls:0,hits:0};
    this.freeze=0;
    this.phaseStart(phase);
  }
  phaseStart(phase) {
    this.phase=phase;
    this.state='intro';
    this.intro=phase?2:1.55;
    this.p={x:640,y:546,hp:2,vx:0,vy:0,face:1,guard:0,action:null,left:0,
      cd:{roll:0,parry:0,redirect:0,vault:0}};
    const hp=BOSSES[this.boss].hp[phase];
    this.b={x:640,y:167,hp,max:hp,flash:0};
    this.special=null;
    this.rhythm=null;
    this.lanes=null;
    this.shots=[];
    this.returns=[];
    this.events=BOSSES[this.boss].score(phase);
    this.index=0;
    this.t=0;
    this.emit('intro', {phase,boss:this.boss});
  }
  act(action) {
    const p=this.p;
    if(this.state!=='fight'||p.cd[action]!==0||p.action||this.freeze>0) return false;
    p.action=action;
    p.left=RULES.duration[action];
    p.cd[action]=RULES.cooldown[action];
    if(action==='roll') {
      p.dx=p.vx||(!p.vy?p.face:0);
      p.dy=p.vy;
      this.stats.rolls++;
    }
    this.emit(action,p);
    return true;
  }
  fire(x,y,angle,speed,r=8,curve=0) {
    this.shots.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r,curve,age:0});
  }
  event({type,args:[n,speed,offset,hand=0]}) {
    const {b,p}=this;
    const x=b.x+hand*101, y=b.y+(hand?68:0);
    if(type==='loop') {
      this.t=0;
      this.index=0;
    } else if(type==='move') {
      b.move={from:b.x,to:n,duration:speed,age:0};
    } else if(type==='rhythm') {
      // Separate positioning tests from timing tests. The boss recalls any
      // stragglers once, before the count-in, never on a successful parry.
      this.shots=[];
      this.rhythm={time:0,beats:n.map(i=>BEAT_LEAD+i*EIGHTH),index:0,results:[],count:0};
      this.emit('rhythm',this.rhythm);
    } else if(type==='lanes') {
      // Always leave a safe corridor one roll away, even against either edge.
      this.lanes={origin:p.x,spacing:this.phase?365:436,width:this.phase?222:252,
        left:n,duration:n};
      this.emit('lanes',this.lanes);
    } else if(type==='special') {
      this.special={kind:n,left:speed,duration:speed,angle:0};
      this.emit('warn',this.special);
    } else if(type==='fan') {
      const aim=Math.atan2(p.y-y,p.x-x);
      for(let i=0;i<n;i++) {
        const d=i-(n-1)/2;
        this.fire(x,y,aim+d*offset,speed,d===0?11:8);
      }
      this.emit('fan',{x,y});
    } else if(type==='ring') {
      for(let i=0;i<n;i++) this.fire(x,y,Math.PI/2+offset+i*TAU/n,speed,7);
      this.emit('ring',{x,y});
    } else if(type==='petals') {
      for(let i=0;i<24;i++) {
        const a=i*TAU/24;
        const v=205+58*Math.cos(6*a+n*.65);
        this.fire(x,y,a+n*.045,v,8,n%2?.24:-.24);
      }
      this.emit('ring',{x,y});
    }
  }
  hurt(cause) {
    const p=this.p;
    const beat=cause==='beat';
    if(this.invulnerable||p.guard>0||(!beat&&p.action==='roll')) return;
    p.guard=beat?.32:1.38;
    p.hp--;
    this.stats.hits++;
    this.cause=cause;
    this.freeze=beat?0:.082;
    this.emit('hurt',p);
    this.clearNear(112);
    if(!p.hp) this.state='lost';
  }
  clearNear(radius) {
    for(const a of this.shots) {
      if(!a.dead&&Math.hypot(a.x-this.p.x,a.y-this.p.y)<radius) {
        a.dead=true;
        this.emit('break',a);
      }
    }
  }
  counter(kind,damage) {
    const p=this.p;
    if(kind==='parry'||kind==='perfect') {
      this.stats.parries++;
      if(kind==='perfect') this.stats.perfect++;
      p.cd.parry=0;
    } else {
      this.stats.counters++;
      p.guard=Math.max(kind==='vault'?.56:.3,p.guard);
      this.clearNear(kind==='vault'?300:140);
    }
    p.action=null;
    p.left=0;
    this.freeze=this.rhythm?0:kind==='parry'?.038:.065;
    this.returns.push({x:p.x,y:p.y,kind,damage});
    this.emit('counter',{x:p.x,y:p.y,kind,beat:!!this.rhythm});
  }
  updateRhythm(dt) {
    const {p,rhythm:r}=this;
    if(!r)return;
    r.time+=dt;
    if(r.count<2&&r.time>=r.count*2*EIGHTH){
      this.emit('count',{index:r.count++});
    }
    const due=r.beats[r.index];
    if(due===undefined){
      if(r.time>=r.beats.at(-1)+.26)this.rhythm=null;
      return;
    }
    const late=r.time-due;
    if(late<0)return;
    if(!r.sounded){
      this.emit('beat',{index:r.index});
      r.sounded=true;
    }
    // Center the usual 170 ms window on the beat. A held key cannot
    // retrigger, and the next note keeps its original deadline on a miss.
    const offset=late-dt-(RULES.duration.parry-p.left);
    if(p.action==='parry'&&Math.abs(offset)<=RULES.duration.parry/2){
      const perfect=Math.abs(offset)<=.038;
      r.results.push(perfect?'perfect':'parry');
      this.counter(perfect?'perfect':'parry',perfect?11:7);
    } else if(late>=RULES.duration.parry/2) {
      r.results.push('miss');
      this.hurt('beat');
    } else return;
    r.index++;
    r.sounded=false;
  }
  updateLanes(dt) {
    const l=this.lanes;
    if(!l)return;
    const wasWarning=l.left>0;
    l.left-=dt;
    if(l.left>0)return;
    if(wasWarning)this.emit('strike',l);
    const x=(this.p.x-l.origin)/l.spacing;
    if(Math.abs(x-Math.round(x))*l.spacing<l.width/2)this.hurt('lanes');
    if(l.left<-.48)this.lanes=null;
  }
  updateSpecial(dt) {
    const {p,b,special:s}=this;
    if(!s) return;
    s.left-=dt;
    if(s.left>.29) s.angle=Math.atan2(p.y-b.y,p.x-b.x);
    if(s.left<=.22&&!s.cued) {
      s.cued=true;
      this.emit('cue',s);
    }
    if(s.left>0) return;
    const distance=Math.abs((p.x-b.x)*Math.sin(s.angle)-(p.y-b.y)*Math.cos(s.angle));
    const hit=s.kind==='vault'||distance<37;
    const success=p.action===s.kind && (hit||distance<86);
    this.emit('impact',{...s,x:b.x,y:b.y,impactY:s.kind==='vault'?p.y:b.y,success});
    if(success) this.counter(s.kind,20);
    else if(hit) this.hurt(s.kind);
    this.special=null;
  }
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
      const gap=Math.hypot(a.x-p.x,a.y-p.y)-a.r;
      if(p.action==='parry'&&gap<=RULES.reach&&gap<nearest){
        nearest=gap;
        target=a;
      }
    }
    if(target) {
      target.dead=true;
      const perfect=nearest<=RULES.perfect;
      this.counter(perfect?'perfect':'parry',perfect?11:7);
    }
    // Other bullets can still strike on the same tick, even inside reach.
    for(const a of this.shots){
      if(!a.dead&&(a.x-p.x)**2+(a.y-p.y)**2<=(RULES.core+a.r)**2){
        this.hurt('shot');
        break;
      }
    }
    this.shots=this.shots.filter(a=>!a.dead);
  }
  updateReturns(dt) {
    const b=this.b;
    for(const a of this.returns) {
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),step=dt*1450;
      if(d<step+22) {
        b.hp=Math.max(0,b.hp-a.damage);
        b.flash=.11;
        a.done=true;
        this.emit('hit',a);
        if(!b.hp) {
          this.emit('shatter',b);
          if(this.phase) this.state='won';
          else this.phaseStart(1);
          return;
        }
      } else {
        a.x+=step*dx/d;a.y+=step*dy/d;
      }
    }
    this.returns=this.returns.filter(a=>!a.done);
  }
  step(dt,dx=0,dy=0) {
    if(this.freeze>0) {this.freeze=Math.max(0,this.freeze-dt);return;}
    if(this.state==='intro') {
      this.intro-=dt;
      if(this.intro<=0) this.state='fight';
      return;
    }
    if(this.state!=='fight') return;
    this.t+=dt;
    this.elapsed+=dt;
    const {p,b}=this;
    b.flash=Math.max(0,b.flash-dt);
    b.y=167+Math.sin(this.elapsed*2.7)*10;
    if(b.move) {
      const m=b.move;
      m.age+=dt;
      const f=Math.min(1,m.age/m.duration);
      b.x=m.from+(m.to-m.from)*f*f*(3-2*f);
      if(f===1) b.move=null;
    }
    p.guard=Math.max(0,p.guard-dt);
    for(const k in p.cd) p.cd[k]=Math.max(0,p.cd[k]-dt);
    const scale=Math.max(1,Math.hypot(dx,dy));
    p.vx=dx/scale;p.vy=dy/scale;
    if(dx) p.face=Math.sign(dx);
    const roll=p.action==='roll';
    const speed=roll?720:284;
    p.x=clamp(p.x+dt*speed*(roll?p.dx:p.vx),38,1242);
    p.y=clamp(p.y+dt*speed*(roll?p.dy:p.vy),304,618);
    while(this.events[this.index].time<=this.t) this.event(this.events[this.index++]);
    this.updateLanes(dt);
    this.updateSpecial(dt);
    this.updateRhythm(dt);
    this.updateShots(dt);
    if(p.action) {
      p.left-=dt;
      if(p.left<=0) p.action=null;
    }
    if(this.state==='fight') this.updateReturns(dt);
  }
}
if(typeof module!=='undefined') module.exports={Duel,RULES,score};

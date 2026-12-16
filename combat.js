'use strict';
// World coordinates are 1280 × 720. All combat clocks are in seconds.
const RULES = {
  step: 1 / 120, hp: [260, 360], core: 21, reach: 42, perfect: 26,
  duration: { parry: .17, roll: .245, redirect: .22, vault: .22 },
  cooldown: { parry: .46, roll: .76, redirect: .68, vault: .68 }
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TAU = Math.PI * 2;
const EIGHTH = 30 / 132;
const BEAT_LEAD = 4 * EIGHTH;
const ONI_SLAM=2.1, ONI_HOLD=.45, ONI_DETONATION=2.5;
// Time and local armor coordinates for the chain reaction, moving toward the reactor.
const ONI_BLASTS=[
  [.38,-79,-41],[.7,85,54],[.98,44,-26],[1.18,-89,62],[1.39,96,-46],
  [1.54,-40,72],[1.69,18,-40],[1.8,-52,-18],[1.91,41,53],[2.01,-20,22],[2.09,26,-9]
];
const BeatFight=typeof module==='undefined'?Encounter:require('./encounters.js');
const VESPER_REVEAL=2.1;
const NAMEPLATE_HOLD=2;
// Stop on the settled drawing just before each plate leaves the screen.
const BOSSES={
  oni:{name:'Oni-9',title:'Core Overdrive',hp:RULES.hp,score,
    titleAt:ONI_SLAM,holdAt:3.4,entrance:4.52,recoverAt:1.9},
  vesper:{name:'Vesper',title:'The Mourning Bell',hp:[280,515],score:vesperScore,
    titleAt:VESPER_REVEAL,holdAt:3.08,entrance:4.5,recoverAt:1.9},
  redline:{name:'Redline',title:'The Last Express',hp:[340,515],stage:BeatFight,devOnly:true,
    titleAt:BeatFight.railTitle,holdAt:3.55,entrance:4.5,recoverAt:1.9},
  deadair:{name:'Dead Air',title:'The Pirate Broadcaster',hp:[320,465],stage:BeatFight,devOnly:true,
    titleAt:BeatFight.airTitle,holdAt:3.6,entrance:4.5,recoverAt:BeatFight.airLock}
};
// All intervals on the practice panel are in milliseconds. Tuning is
// copied into a duel so an experiment never mutates the ranked rules.
const TUNING={
  dodge:['Dodge-only orbs',15,0,100,1,'%'],
  miss:['Missed parry lockout',RULES.cooldown.parry*1000,0,1000,10,'ms'],
  window:['Parry window',RULES.duration.parry*1000,80,240,10,'ms'],
  reach:['Parry reach',RULES.reach,26,80,1,'px'],
  core:['Pilot hitbox radius',RULES.core,3,32,1,'px'],
  roll:['Roll cooldown',RULES.cooldown.roll*1000,250,1500,10,'ms'],
  move:['Movement speed',100,50,175,5,'%'],
  speed:['Orb speed',100,50,175,5,'%'],
  damage:['Return damage',100,25,300,5,'%']
};
function tuneValues(values={}){
  return Object.fromEntries(Object.entries(TUNING).map(([key,[,base,min,max,step]])=>{
    const raw=values?.[key];
    return [key,Number.isFinite(raw)?clamp(Math.round(raw/step)*step,min,max):base];
  }));
}

const VESPER_STROKES=[.76,1.33,1.9], VESPER_SEAL=2.4;
// Each eight-count answer gets its own two-count breath.
const VESPER_STEP=.25;
const VESPER_BAR=8*VESPER_STEP;
const VESPER_BREATH=2*VESPER_STEP;
const VESPER_CALL=.4;
const VESPER_REST=VESPER_CALL+VESPER_BAR;
const VESPER_ECHO=VESPER_REST+VESPER_BREATH;
const VESPER_REPEAT_REST=VESPER_ECHO+VESPER_BAR;
const VESPER_REPEAT=VESPER_REPEAT_REST+VESPER_BREATH;
const vesperEnd=phase=>(phase?VESPER_REPEAT:VESPER_ECHO)+VESPER_BAR;
function vesperScore(phase){
  const phrases=phase?
    ['JJ-K--JJ','J-K-JJK-','K-JJK-JJ','JJK-J-KJ']:
    ['J-J-K-J-','JJ--J-KJ','J-KJ--JJ','KJ-J-K-J'];
  const events=[];
  const at=(time,type,...args)=>events.push({time,type,args});
  const duration=vesperEnd(phase),length=duration+5.6;
  phrases.forEach((notes,i)=>{
    const t=i*length+.2,side=i===3?-1:1,end=t+duration;
    at(t,'duet',notes,side);
    at(end+.09,'move',640+side*(phase?228:160),1.85);
    for(let j=0;j<3;j++){
      at(end+.15+j*2*VESPER_STEP,'scales',side,j);
      at(end+.15+j*3*VESPER_STEP,'special','redirect',.65,'scales');
    }
    // Alternate sweeping fans with the downward vault attack.
    if(i%2===1){
      const start=end+2.5,windup=phase?1.05:1.28;
      at(start,'special','vault',windup);
      // Launch just after the vault clears nearby shots. The aimed fan
      // reaches a centered pilot roughly three counts after the spikes.
      at(start+windup+.04,'silk',side,0,1.9);
    }else{
      for(let j=0;j<(phase?5:4);j++)at(end+1.66+j*.42,'silk',j%2?-side:side,j);
    }
    at(end+3.84,'move',640,1.5);
  });
  at(length*phrases.length,'loop');
  return events.sort((a,b)=>a.time-b.time);
}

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
  // Insert passages from last to first so each splice uses the original timestamps.
  const delayFrom = (t,span) => {
    for(const ev of events)if(ev.time>=t)ev.time+=span;
  };
  // Notes are eighth-note offsets from the first impact.
  const phrase = (t,notes,rest=0) => {
    const span=rest+BEAT_LEAD+(notes.at(-1)+2)*EIGHTH;
    delayFrom(t,span);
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
    // L, L, K every two beats. Separate the warnings and give the
    // pilot an extra eighth note after K before the lane dodge.
    const spacing=4*EIGHTH, gap=.08;
    const first=7.86, windup=1.16, next=first+windup+gap;
    delayFrom(first,2*spacing+EIGHTH);
    sweep(first,windup);
    sweep(next,spacing-gap);
    lance(next+spacing,spacing-gap);
    phrase(4.12,[0,1,2,5,6,7]);
  }
  return events.sort((a,b)=>a.time-b.time);
}

class Duel {
  constructor(emit=()=>{},{boss='oni',phase=0,practice=false,retry=false,invulnerable=false,infiniteHealth=invulnerable,tuning}={}) {
    this.emit=emit;
    this.boss=boss;
    this.practice=practice||phase!==0||infiniteHealth||!!BOSSES[boss].devOnly;
    this.infiniteHealth=infiniteHealth;
    this.tune(tuning);
    this.elapsed=0;
    this.stats={parries:0,perfect:0,counters:0,rolls:0,hits:0};
    this.freeze=0;
    this.phaseStart(phase,null,retry);
  }
  tune(values){
    const t=this.tuning=tuneValues(this.practice?values:undefined);
    if(this.p)this.p.core=t.core;
    this.duration={...RULES.duration,parry:t.window/1000};
    this.cooldown={...RULES.cooldown,parry:Math.max(t.miss,t.window)/1000,roll:t.roll/1000};
  }
  get defeatLabel(){
    return this.state==='won'?BOSSES[this.boss].name+' defeated':'';
  }
  // The countdown includes the hold. Animation and sound share the original
  // timeline so a longer read never stretches the approach or the pullback.
  get entryTime(){
    const boss=BOSSES[this.boss];
    const t=boss.entrance+NAMEPLATE_HOLD-this.intro;
    return t-clamp(t-boss.holdAt,0,NAMEPLATE_HOLD);
  }
  releaseNameplate(){
    if(this.state!=='intro'||this.phase)return false;
    const {entrance,titleAt,holdAt}=BOSSES[this.boss];
    if(this.entryTime<titleAt-1e-8||this.intro<=entrance-holdAt+1e-8)return false;
    this.intro=entrance-holdAt;
    return true;
  }
  phaseStart(phase,change=null,retry=false) {
    const boss=BOSSES[this.boss];
    this.change=change;
    this.death=null;
    this.phase=phase;
    this.intro=retry?0:change?1.5:phase?2:boss.entrance+NAMEPLATE_HOLD;
    this.state=this.intro?'intro':'fight';
    this.p={x:640,y:546,core:this.tuning.core,hp:2,vx:0,vy:0,face:1,guard:0,action:null,left:0,
      cd:{roll:0,parry:0,redirect:0,vault:0}};
    const hp=BOSSES[this.boss].hp[phase];
    this.b={x:640,y:167,hp,max:hp,flash:0};
    this.special=null;
    this.rhythm=null;
    this.lensBreak=0;
    this.goldSide=1;
    this.cleanEcho=false;
    this.lanes=null;
    this.shots=[];
    this.orbShare=0;
    this.returns=[];
    this.stage=boss.stage?new boss.stage(this.boss,phase):null;
    if(this.stage?.rail){
      this.p.y=590;
      if(change)this.stage.dir=change.dir;
    }
    this.events=boss.score?.(phase)||[];
    this.index=0;
    this.t=0;
    if(this.intro)this.emit('intro', {phase,boss:this.boss,recovered:!!change});
  }
  act(action) {
    const p=this.p;
    if(this.state!=='fight'||p.cd[action]!==0||this.freeze>0||this.stage?.snapTicks)return false;
    if(this.stage?.rail&&action==='roll'){
      if(p.action&&p.action!=='parry')return false;
      p.railRoll=this.stage.roll(p);
      p.cd.roll=this.cooldown.roll;
      this.stats.rolls++;
      this.emit('roll',p);
      return true;
    }
    if(p.action||(p.railRoll&&action!=='parry'))return false;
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
  }
  fire(x,y,angle,speed,r=8,curve=0,scale=false) {
    // Distribute the requested share across each phase without random
    // rerolls. Scales keep their original timing.
    let dodge=false;
    if(!scale){
      this.orbShare+=this.tuning.dodge;
      if(this.orbShare>=100){dodge=true;this.orbShare-=100}
      speed*=this.tuning.speed/100;
    }
    this.shots.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r,curve,age:0,dodge,scale});
  }
  event({type,args:[n,speed,offset,hand=0]}) {
    const {b,p}=this;
    const x=b.x+hand*101, y=b.y+(hand?68:0);
    if(type==='loop') {
      this.t=0;
      this.index=0;
    } else if(type==='move') {
      b.move={from:b.x,to:n,duration:speed,age:0};
    } else if(type==='duet'){
      const melody=[...n].map((key,i)=>({key,i})).filter(note=>note.key!=='-');
      const slots=this.phase?melody.concat(melody):melody;
      const beats=slots.map(({i},j)=>(j>=melody.length?VESPER_REPEAT:VESPER_ECHO)+i*VESPER_STEP);
      this.cleanEcho=false;
      this.lensBreak=0;
      this.goldSide=speed;
      this.rhythm={time:0,end:vesperEnd(this.phase),melody,slots,beats,
        side:speed,call:0,index:0,results:[],count:0};
      this.emit('duet',this.rhythm);
    } else if(type==='scales'){
      if(this.cleanEcho)return;
      const gap=this.phase?37:46;
      for(let j=-1;j<1280/gap+2;j++){
        if((j+speed)%6<2)continue;
        const px=j*gap+speed*n*12;
        this.fire(px,136+32*Math.sin(px/95),Math.PI/2+n*.095,285+speed*18,9,0,true);
      }
      this.emit('scales',{x:b.x,y:b.y});
    } else if(type==='silk'){
      const speedScale=offset??1;
      for(const wing of [-1,1]){
        const px=b.x+wing*112,py=b.y-30;
        const aim=Math.atan2(p.y-py,p.x-px);
        const count=wing===n?6:4;
        for(let j=-count;j<=count;j++){
          const angle=wing===n?aim+j*.155:Math.PI/2+wing*(.18+speed*.16)+j*.176;
          this.fire(px,py,angle,(wing===n?328:237)*speedScale,wing===n&&j===0?11:7,wing===n?0:-wing*.42);
        }
        this.emit('ring',{x:px,y:py});
      }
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
      const volley=offset==='scales';
      if(volley&&this.cleanEcho)return;
      this.special={kind:n,left:speed,duration:speed,angle:0,volley};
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
    const beat=cause==='beat'||cause==='duet'||cause==='spark';
    if(p.guard>0||(!beat&&(p.action==='roll'||p.railRoll))) return;
    p.guard=beat?.32:1.38;
    if(!this.infiniteHealth)p.hp--;
    this.stats.hits++;
    this.cause=cause;
    this.freeze=beat||this.stage?0:.082;
    if(this.stage)this.stage.combo=0;
    this.emit('hurt',p);
    this.clearNear(112);
    if(!p.hp) this.state='lost';
  }
  clearNear(radius) {
    for(const a of this.shots) {
      if(!a.dead&&this.liveShot(a)&&Math.hypot(a.x-this.p.x,a.y-this.p.y)<radius) {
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
  }
  updateRhythm(dt) {
    const {p,rhythm:r}=this;
    if(!r)return;
    // Redline already advanced its rings on the rail clack's exact tick.
    if(!r.train)r.time+=dt;
    if(r.slots){
      const note=r.melody[r.call];
      if(note&&r.time>=VESPER_CALL+note.i*VESPER_STEP){
        this.emit('chime',{...note,side:r.side,index:r.call++});
      }
    }else if(r.count<2&&r.time>=r.count*2*EIGHTH){
      this.emit('count',{index:r.count++});
    }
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
      this.emit(r.train?'spark':note?'echo':'beat',{...note,index:r.index,side:r.side});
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
      this.hurt(r.train?'spark':note?'duet':'beat');
    } else return;
    if(r.train)this.stage.results[r.taps[r.index]]=r.results.at(-1);
    r.index++;
    r.sounded=false;
    if(note&&r.index===r.beats.length&&!r.results.includes('miss')){
      this.cleanEcho=true;
      this.lensBreak=r.side;
      this.emit('crack',{x:this.b.x+112*r.side,y:this.b.y-30});
    }
  }
  updateLanes(dt) {
    const l=this.lanes;
    if(!l)return;
    const wasWarning=l.left>0;
    l.left-=dt;
    if(l.left>0)return;
    if(wasWarning)this.emit('strike',l);
    const x=(this.p.x-l.origin)/l.spacing;
    if(Math.abs(x-Math.round(x))*l.spacing<l.width/2+this.p.core)this.hurt('lanes');
    if(l.left<-.48)this.lanes=null;
  }
  updateSpecial(dt) {
    const {p,b,special:s}=this;
    if(!s) return;
    s.left-=dt;
    const headlight=this.stage?.rail&&s.kind==='redirect';
    const x=b.x+(headlight?this.stage.dir*(this.stage.hot?76:119):0);
    const y=b.y+(headlight?3:0);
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
    else if(hit) this.hurt(s.kind);
    this.special=null;
  }
  liveShot(a){
    return a.channel===undefined||a.channel===this.stage?.channel;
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
      if(!this.liveShot(a))continue;
      const gap=Math.hypot(a.x-p.x,a.y-p.y)-a.r;
      if(!a.dodge&&p.action==='parry'&&gap<=this.tuning.reach&&gap<nearest){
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
      if(!a.dead&&this.liveShot(a)&&(a.x-p.x)**2+(a.y-p.y)**2<=(p.core+a.r)**2){
        this.hurt(a.dodge?'dodge':'shot');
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
          if(this.phase&&this.boss==='vesper'){
            this.state='dying';
            this.death={time:0,x:b.x,y:b.y,py:this.p.y,resultsDelay:1.1};
            this.shots=[];this.returns=[];
            this.special=this.rhythm=this.lanes=null;
            this.p.action=null;this.p.guard=this.p.vx=this.p.vy=0;
            this.emit('vesperFall',b);
          }else if(this.phase&&this.boss==='oni'){
            this.state='dying';
            this.death={time:0,x:b.x,y:b.y,py:this.p.y,next:0};
            this.shots=[];this.returns=[];
            this.special=this.rhythm=this.lanes=null;
            this.p.action=null;this.p.guard=this.p.vx=this.p.vy=0;
            this.emit('oniShort',b);
          }else if(this.phase&&this.stage?.rail){
            this.stage.derail(this);
          }else if(this.phase&&this.boss==='deadair'){
            this.state='dying';
            this.death={time:0,resultsDelay:.55};
            this.shots=[];this.returns=[];
            this.p.action=null;
            this.emit('airCue',{cue:'cut'});
          }else if(this.phase){
            this.emit('shatter',b);
            this.state='won';
          }else this.phaseBreak();
          return;
        }
      } else {
        a.x+=step*dx/d;a.y+=step*dy/d;
      }
    }
    this.returns=this.returns.filter(a=>!a.done);
  }
  // The last thread closes before the results delay, leaving a still hold.
  cocoon(dt){
    const {death:q,b,p}=this;
    const t=q.time+=dt;
    const u=clamp(t/1.26,0,1),f=u*u*(3-2*u);
    b.x=q.x+(640-q.x)*f;
    b.y=q.y+(282-q.y)*f+27*Math.sin(Math.PI*f);
    b.flash=Math.max(0,b.flash-dt);
    p.y=q.py+Math.max(0,556-q.py)*f;
    if(t-dt<.95&&t>=.95)this.emit('vesperBell',b);
    if(t>=VESPER_SEAL-1e-8)this.state='won';
  }
  // The winning return stops the score clock. Only the wreck and its cues advance.
  meltdown(dt){
    const {death:q,b,p}=this;
    const t=q.time+=dt;
    const u=clamp(t/.78,0,1),f=u*u*(3-2*u);
    b.x=q.x+(640-q.x)*f;
    b.y=q.y+(228-q.y)*f;
    b.flash=Math.max(0,b.flash-dt);
    p.y=q.py+Math.max(0,556-q.py)*f;
    while(q.next<ONI_BLASTS.length&&t>=ONI_BLASTS[q.next][0]){
      this.emit('oniBlast',{index:q.next++});
    }
    if(t>=ONI_DETONATION-1e-8){
      this.state='won';
      this.emit('shatter',{x:b.x,y:b.y,reactor:true});
    }
  }
  phaseBreak(){
    const {b,p}=this;
    this.state='transition';
    this.change={time:0,recoverAt:BOSSES[this.boss].recoverAt??1,x:b.x,y:b.y,px:p.x,py:p.y,vx:p.vx};
    if(this.stage?.rail)this.change.dir=this.stage.dir||1;
    this.emit('phaseBreak',{x:b.x,y:b.y,shots:this.shots});
    this.shots=[];
    this.returns=[];
    this.special=this.rhythm=this.lanes=null;
    if(this.stage)this.stage.hot=this.stage.crossing=false;
  }
  // One continuous clock spans the recoil, return to center and phase title.
  // No attack, input or score time advances during the handoff.
  regroup(dt){
    const {change:q,b,p}=this;
    const t=q.time;
    const u=clamp((t-.14)/.86,0,1),f=u*u*(3-2*u);
    const recoil=Math.min(1,t/.42);
    b.flash=Math.max(0,b.flash-dt);
    b.x=q.x+(640-q.x)*f;
    b.y=q.y+(167-q.y)*f-34*Math.sin(Math.PI*recoil)*(1-recoil);
    p.x=q.px+(640-q.px)*f;
    p.y=q.py+((this.stage?.rail?590:546)-q.py)*f;
    p.guard=Math.max(0,p.guard-dt);
    p.vx=q.vx*(1-f);
    for(const k in p.cd)p.cd[k]=Math.max(0,p.cd[k]-dt);
    if(p.action&&(p.left-=dt)<=0)p.action=null;
    if(p.railRoll&&(p.railRoll.left-=dt)<=0)p.railRoll=null;
    if(this.boss==='oni'&&t-dt<1&&t>=1)this.emit('oniCharge',{});
    if(this.boss==='vesper'){
      VESPER_STROKES.forEach((at,index)=>{
        if(t-dt<at-1e-8&&t>=at-1e-8)this.emit('vesperStroke',{index});
      });
    }
    if(t>=q.recoverAt-1e-8)this.phaseStart(1,q);
  }
  step(dt,dx=0,dy=0) {
    if(this.state==='dying'&&this.stage?.rail)return this.stage.wreck(this,dt);
    if(this.state==='dying'&&this.boss==='vesper')return this.cocoon(dt);
    if(this.boss==='deadair'){
      if(this.state==='dying')return this.stage.signOff(this,dt);
      if(this.state==='transition')this.stage.showCues(this,'recovery',this.change.time+dt,dt);
    }
    if(this.state==='dying')return this.meltdown(dt);
    if(this.freeze>0) {this.freeze=Math.max(0,this.freeze-dt);return;}
    if(this.change)this.change.time+=dt;
    if(this.stage?.rail&&this.change)this.stage.railCues(this,'change',this.change.time,dt);
    if(this.state==='transition')return this.regroup(dt);
    if(this.state==='intro') {
      const before=this.entryTime;
      this.intro-=dt;
      if(this.change)this.b.y=167+Math.sin(this.elapsed*2.7)*10*(1-this.intro/1.5);
      if(!this.phase){
        const t=this.entryTime;
        if(this.stage?.rail)this.stage.railCues(this,'entrance',t,t-before);
        if(this.boss==='deadair')this.stage.showCues(this,'opening',t,t-before);
        if(this.boss==='vesper'&&before<VESPER_REVEAL-1e-8&&t>=VESPER_REVEAL-1e-8)this.emit('vesperOpen',{});
        if(this.boss==='oni'){
          for(const [at,cue] of [[.41,'oniEyes'],[.93,'oniArm'],[1.33,'oniArm'],[ONI_SLAM,'oniSlam']]){
            if(before<at-1e-8&&t>=at-1e-8)this.emit(cue,{});
          }
        }
      }
      if(this.intro<=0){this.state='fight';this.change=null}
      return;
    }
    if(this.state!=='fight') return;
    if(this.stage?.hold(this))return;
    this.t+=dt;
    this.elapsed+=dt;
    const {p,b}=this;
    b.flash=Math.max(0,b.flash-dt);
    b.y=167+Math.sin(this.elapsed*2.7)*10;
    if(this.rhythm?.slots){
      const t=this.rhythm.time;
      b.y+=36*clamp(Math.min(t,this.rhythm.end-t)/.36,0,1);
    }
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
    const speed=roll?720:284*this.tuning.move/100;
    if(p.railRoll){
      const r=p.railRoll;
      r.left-=dt;
      const progress=Math.min(1,1-r.left/r.duration);
      p.x=clamp(r.x+r.dx*progress,38,1242);
      p.y=clamp(r.y+r.dy*progress,304,618);
      if(r.left<1e-8)p.railRoll=null;
    }else{
      p.x=clamp(p.x+dt*speed*(roll?p.dx:p.vx),38,1242);
      p.y=clamp(p.y+dt*speed*(roll?p.dy:p.vy),304,618);
    }
    if(this.stage)this.stage.advance(this);
    while(this.events[this.index]?.time<=this.t){
      const next=this.events[this.index];
      // Hold only the attack schedule. The last fan stays live, and the
      // player can still move and parry until the arena is clear.
      if(next.type==='duet'&&this.shots.length){
        this.t=next.time;
        break;
      }
      this.index++;
      this.event(next);
    }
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
if(typeof module!=='undefined') module.exports={Duel,RULES,score,TUNING,tuneValues};

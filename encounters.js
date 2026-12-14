'use strict';
// The simulation advances 36 ticks per eighth note at 100 BPM.
// Attacks, animation cues, score and percussion read the same transport.
const COUNT=.3;
const TICKS_PER_COUNT=36;
const RAILS=[330,460,590];
const SCREENS=[288,640,992];
const TRACKS=[
  ['--JJ--JJ','--JJ--JJ','--JJ-J-J','--JJ-K-L','--J-J-JJ','--JJJ--L'],
  ['--JJ-K-L','-J-JJK-L','-JJ-K-JJ','--JJK-JL','-JJJ-K-L','-J-K-JJK']
];
const SHOWS=[
  ['J-J-J-J-','J-J-J-J-','JJ--JJ-L','JJJ-J-J-','J-J-JJ-K','JJ-JJ--L'],
  ['JJ--RR-L','J-J-R-RL','JJJ-RRRL','JJ--RR-L','J-J-R-RL','JJJ-RRRL']
];
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};

class Encounter {
  constructor(boss,phase){
    this.rail=boss==='redline';
    this.first=this.rail?4:6;
    this.phase=phase;
    this.tick=0;
    this.pos=0;
    this.bar=-1;
    this.off=new Set();
    this.combo=0;
  }
  advance(d){
    const n=Math.floor(this.tick/TICKS_PER_COUNT);
    this.pos=this.tick/TICKS_PER_COUNT%16;
    if(this.tick%TICKS_PER_COUNT===0){
      const step=n%16;
      if(step===0)this.begin(d,Math.floor(n/16));
      if(this.break)this.flourish(d,step);
      else if(this.rail)this.crossing(d,step);
      else this.program(d,step);
      const key=this.notes[step-this.first];
      d.emit('pulse',{n,step,key,drop:this.drop,rewind:this.rewind,break:this.break});
    }
    // A warning two beats ahead can coincide with the previous strike.
    // Keep that counter open and shorten only the following telegraph.
    if(this.pending&&!d.special){
      const {key,note,due}=this.pending;
      d.event({type:'special',args:[key==='K'?'redirect':'vault',(due-this.tick+1)/120]});
      d.special.coupler=this.rail&&this.phase===1&&key==='K';
      d.special.note=note;
      this.pending=null;
    }
    if(this.rail)this.drive(d);
    else if(!this.break&&this.pos<2&&(d.p.x!==this.previewX||d.p.y!==this.previewY))this.record(d);
    this.tick++;
  }
  begin(d,bar){
    this.bar=bar;
    this.break=this.rail?bar%3===2:bar%4===3;
    this.drop=false;
    this.rewind=false;
    this.frozen=false;
    this.anchor=null;
    this.notes='';
    this.combo=0;
    this.catches=new Set();
    this.results={};
    this.holds=[];
    this.hot=false;
    if(this.break){
      d.emit('breakbeat',{});
      return;
    }
    if(this.rail){
      const i=(bar-Math.floor(bar/3))%6;
      this.notes=TRACKS[this.phase][i];
      this.dir=i%2?-1:1;
      const lane=RAILS.reduce((best,y,j)=>Math.abs(y-d.p.y)<Math.abs(RAILS[best]-d.p.y)?j:best,0);
      this.safe=[1,0,1,2,1,0][i];
      this.track=this.phase?(this.safe+i%2+1)%3:lane;
      this.tail=this.phase?3-this.track-this.safe:null;
    }else{
      const i=(bar-Math.floor(bar/4))%6;
      if(bar%4===0)this.off.clear();
      this.channel=[1,0,2,2,1,0][i];
      this.notes=SHOWS[this.phase][i];
      this.tape=this.notes.split('').flatMap((key,j)=>key==='J'?[j]:[]);
      this.replayed=0;
      this.record(d);
    }
  }
  warn(step){
    const key=this.notes[step+2-this.first];
    if(key!=='K'&&key!=='L')return;
    this.pending={key,note:step+2,due:this.tick+2*TICKS_PER_COUNT};
  }
  nextNote(){
    for(let i=0;i<8;i++){
      const due=i+this.first;
      if(this.pos>due+.25||this.results[due]!==undefined)continue;
      const key=this.notes[i];
      if(key!=='-')return {key,left:due-this.pos};
    }
    return null;
  }
  prompt(d){
    if(this.bar<0)return null;
    if(this.break)return d.special?.kind||'parry';
    if(this.rail&&this.pos<4)return this.unsafe(d.p)?'roll':null;
    const note=this.nextNote();
    if(!note||note.left>2)return null;
    return {J:'parry',R:'parry',K:'redirect',L:'vault'}[note.key];
  }
  unsafe(p){
    return [this.track,this.tail].some(i=>i!=null&&Math.abs(p.y-RAILS[i])<=65);
  }
  safeLane(p){
    if(this.phase)return this.safe;
    if(this.track!==1)return 1;
    return p.y<460?0:2;
  }
  rollTarget(p){
    if(!this.rail||this.break||!p.vy)return null;
    const lane=Math.round((p.y-RAILS[0])/(RAILS[1]-RAILS[0]));
    return RAILS[Math.max(0,Math.min(2,lane+Math.sign(p.vy)))];
  }
  crossing(d,step){
    this.warn(step);
    if(step===0||step===2)d.emit('crossing',{dir:this.dir});
    if(step===4){
      const taps=[];
      for(let j=0;j<8;j++)if(this.notes[j]==='J')taps.push(j);
      d.rhythm={train:true,beats:taps.map(j=>j*COUNT),time:0,index:0,count:2,results:[],taps};
      d.emit('depart',{dir:this.dir});
    }
    if(step===12)d.emit('brake',{dir:this.dir});
  }
  drive(d){
    const {b,p}=d;
    if(this.break){
      b.x=640+Math.sin(this.pos*Math.PI/8)*250;
      return;
    }
    const t=this.pos;
    // Back out of the sky before changing height. Crossing a clear
    // track, even while harmless, tells the player to leave it.
    const approach=smooth(t/2.25);
    const entry=smooth((t-2.25)/1.75);
    const across=128+128*(t-4);
    const exit=smooth((t-12)/1.3);
    this.ride=approach*(1-smooth((t-13.3)/.7));
    this.opacity=1-exit+smooth((t-14)/1.65);
    const x=t<4?-250+378*entry:across+exit*260;
    b.x=640+this.dir*this.ride*(x-640);
    if(t>=2.25)b.y+=(RAILS[this.track]-b.y)*this.ride;
    this.hot=t>=4&&t<12;
    if(this.hot&&this.unsafe(p))d.hurt('rail');
  }
  // A fan is sampled once. Replay uses the original origin, target and
  // column numbers, including bullets destroyed on the outward pass.
  program(d,step){
    this.warn(step);
    // The host snaps on the backbeat. Two quiet counts separate the
    // freeze from release, then two counts of flight to the first parry.
    if(step===2){
      this.drop=true;
      this.frozen=true;
      this.anchor={x:d.p.x,y:d.p.y};
      this.record(d);
      for(const a of d.shots)this.holds.push({x:a.x,y:a.y});
      d.shots=[];
      d.emit('snap',{x:d.b.x+152,y:d.b.y-36});
    }
    if(step===3)d.emit('station',{channel:this.channel});
    if(step===4)this.drop=false;
    if(this.phase&&step===this.first+this.notes.indexOf('R')-2){
      this.rewind=true;
      d.emit('rewind',{channel:this.channel});
    }
    const note=step+2-this.first;
    const key=this.notes[note];
    if(key==='J'||key==='R'){
      const back=key==='R';
      const source=back?this.tape[this.replayed++]:note;
      if(note===0)this.holds=this.holds.filter(a=>a.channel!==this.channel);
      this.fan(d,source,note,back);
    }
    if(step===14){this.frozen=false;this.rewind=false;this.holds=[]}
  }
  record(d){
    const {x,y}=d.p;
    this.previewX=x;this.previewY=y;
    this.holds=[];
    this.paths=[];
    SCREENS.forEach((cx,channel)=>{
      if(this.off.has(channel))return;
      const span=this.phase?8:6;
      for(let i=-span;i<=span;i++){
        const originY=Math.min(y-202,300)+28*(channel-1)-i*i*.72;
        const tx=x+i*(this.phase?84:96);
        if(tx<0||tx>1280)continue;
        const sx=tx+(cx-tx)*.28;
        this.holds.push({x:sx,y:originY,channel});
        if(channel===this.channel)this.paths.push({tx,y,dx:tx-sx,dy:y-originY,i});
      }
    });
  }
  fan(d,source,note,back){
    for(const {tx,y,dx,dy,i} of this.paths){
      // The leading edge should reach the pilot just after the beat at
      // every height, even for the short return trip from the lower edge.
      const distance=Math.hypot(dx,dy),r=i===0?11:7;
      const duration=(2*COUNT+.06)*distance/(distance-r-7);
      const dir=back?-1:1;
      const start=back?Math.min(1,(735-y)/dy):1;
      const a={x:tx-dir*dx*start,y:y-dir*dy*start,vx:dir*dx/duration,vy:dir*dy/duration,
        r,age:0,back,wait:(1-start)*duration,beatTick:this.tick+2*TICKS_PER_COUNT,
        column:source+'/'+i,note:note+this.first};
      d.shots.push(a);
    }
    d.emit('broadcast',{channel:this.channel,back});
  }
  caught(d,a){
    if(a?.column){
      this.results[a.note]=true;
      if(!a.back)this.catches.add(a.column);
      else if(this.catches.has(a.column)&&!this.off.has(this.channel)){
        this.off.add(this.channel);
        d.emit('blackout',{x:SCREENS[this.channel],y:232,channel:this.channel});
        return 12;
      }
    }
    return 0;
  }
  flourish(d,step){
    // Open bullet-hell passage between sets. An offline TV sits it out.
    if([1,2,4,6,7,9].includes(step)){
      const channel=[1,2,4,6,7,9].indexOf(step)%3;
      if(!this.rail&&this.off.has(channel)){
        if(this.off.size===3&&(step===1||step===6))d.event({type:'special',args:['redirect',COUNT*3]});
        return;
      }
      const x=this.rail?d.b.x:SCREENS[channel],y=this.rail?d.b.y:234;
      const angle=Math.atan2(d.p.y-y,d.p.x-x);
      const spread=this.rail?6:5;
      for(let i=-spread;i<=spread;i++){
        d.fire(x,y,angle+i*.15,this.phase?422:376,i?7:11,i?(step%2?1:-1)*.16:0);
      }
      d.emit('ring',{x,y});
    }
    if(step===11)d.event({type:'special',args:[this.rail?'redirect':'vault',COUNT*3]});
  }
}
if(typeof module!=='undefined')module.exports=Encounter;

'use strict';
class Soundtrack {
  constructor(config){this.config=config}
  unlock(){
    if(!this.ctx){
      if(!window.AudioContext)return;
      this.ctx=new AudioContext();
      this.out=this.ctx.createGain();
      this.out.connect(this.ctx.destination);
      this.volume();this.restart();
      setInterval(()=>this.schedule(),40);
    }
    if(this.ctx.state==='suspended')this.ctx.resume();
  }
  volume(){if(this.ctx)this.out.gain.setTargetAtTime(this.config.sound?.44:0,this.ctx.currentTime,.01)}
  tone(hz,end,time,level,wave='sine',delay=0){
    const c=this.ctx,t=c.currentTime+delay;
    const osc=c.createOscillator(),gain=c.createGain();
    osc.type=wave;
    osc.frequency.setValueAtTime(hz,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+time);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(level,t+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,t+time);
    osc.connect(gain);gain.connect(this.out);
    osc.start(t);osc.stop(t+time+.01);
  }
  effect(name,data){
    if(!this.ctx||!this.config.sound)return;
    const t=this.tone.bind(this);
    switch(name){
      case 'select':t(590,890,.09,.16,'triangle');break;
      case 'confirm':t(523,1046,.22,.2,'square');break;
      case 'record':[523,659,784,1046].forEach((n,i)=>t(n,n,.35,.16,'triangle',i*.075));break;
      case 'intro':[164,246,330,493].forEach((n,i)=>t(n,n,.54,.11,'sawtooth',i*.09));break;
      case 'fan':t(560,70,.24,.14,'triangle');break;
      case 'ring':t(380,90,.16,.075);break;
      case 'count':t(data.index?740:554,370,.12,.27,'triangle');break;
      case 'beat':
        t(184,52,.16,.42);
        t(1175,880,.1,.17,'square');
        break;
      case 'roll':t(370,34,.34,.19,'triangle');break;
      case 'redirect':case 'vault':case 'parry':t(400,1350,.145,.12,'triangle');break;
      case 'counter':
        for(const n of [990,1510,2080,3240])t(n,n*.992,.45,.12);
        t(180,720,.16,.3,'triangle');
        if(data.kind!=='parry')t(1600,2000,.36,.1,'sine',.065);
        break;
      case 'hit':t(148,39,.2,.26,'square');break;
      case 'hurt':case 'shatter':t(290,27,.56,.35,'sawtooth');t(84,26,.75,.55);break;
      case 'lanes':for(const offset of [0,.19,.38])t(280,190,.18,.12,'square',offset);break;
      case 'strike':t(150,32,.59,.22,'sawtooth');break;
      case 'warn':t(data.kind==='vault'?220:440,880,data.duration,.13,'triangle');break;
      case 'cue':t(1175,1175,.18,.26,'square');break;
      case 'impact':t(330,40,.44,.28,'sawtooth');break;
    }
  }
  restart(){this.beat=0;this.next=this.ctx?.currentTime||0}
  schedule(){
    if(!this.playing||this.rhythm||!this.config.music||!this.config.sound)return;
    const now=this.ctx.currentTime;
    this.next=Math.max(now,this.next);
    while(this.next<now+.1){
      const i=this.beat++,delay=this.next-now;
      const root=[55,55,43.65,49,55,65.41,43.65,49][(i>>4)%8];
      if(i%4===0)this.tone(140,32,.21,.33,'sine',delay);
      if(i%8===4)this.tone(196,55,.15,.09,'sawtooth',delay);
      if(i%2===0)this.tone(6500,4100,.045,.02,'square',delay);
      if(i%4!==1){
        const bass=root*(i%4===2?2:1);
        this.tone(bass,bass,.2,.105,'sawtooth',delay);
      }
      const note=root*[4,6,8,12,8,6,9,8][i%8];
      this.tone(note,note,.27,.078,'triangle',delay);
      this.next+=EIGHTH/2;
    }
  }
}

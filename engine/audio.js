'use strict';
// One output, context and scheduler per page. Each attempt gets a new track.
class Soundtrack {
  constructor(config){this.config=config;this.rate=1}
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
  restart(boss='oni',phase=0){
    this.track?.disconnect();
    this.rhythm=false;
    this.track=new BOSSES[boss].Track(this,phase);
  }
  // Replacing the output bus silences scheduled voices and effect tails.
  resync(d){
    if(this.ctx){
      this.out.disconnect();
      this.out=this.ctx.createGain();
      this.out.connect(this.ctx.destination);
      this.volume();
    }
    this.restart(d?.boss,d?.phase);
    if(!d)return;
    const t=this.track;
    this.rhythm=!!d.rhythm||!!d.death;
    if(t.interval&&this.ctx){
      const beat=(d.tick-(t.sustain?0:d.rhythmTicks))/120/t.interval;
      t.beat=Math.ceil(beat);
      t.next=this.ctx.currentTime+(t.beat-beat)*t.interval/this.rate;
    }
    t.volume();
    t.resumeAt?.(d);
  }
  set playing(value){
    this.active=value;
    this.track?.volume();
  }
  sync(d){
    this.rhythm=!!d.rhythm||!!d.death;
    this.track?.sync?.(d);
  }
  schedule(){
    const t=this.track;
    if(!this.active||!this.config.music||!this.config.sound||!t?.beatAt||t.ending)return;
    if(this.rhythm&&!t.sustain)return;
    const now=this.ctx.currentTime;
    t.next=Math.max(now,t.next);
    while(t.next<now+.1){
      t.beatAt(t.beat++,t.next,now);
      t.next+=t.interval/this.rate;
    }
  }
  effect(name,data){
    if(!this.track)return;
    if(name==='intro')this.track.phase=data.phase;
    this.track.observe?.(name,data);
    if(this.ctx&&this.config.sound)this.track.effect(name,data);
  }
}

class Track{
  constructor(mixer,phase){
    this.mixer=mixer;
    this.ctx=mixer.ctx;
    this.out=mixer.out;
    this.config=mixer.config;
    this.phase=phase;
    this.beat=0;
    this.next=this.ctx?.currentTime||0;
    if(this.ctx){
      this.bed=this.ctx.createGain();
      this.bed.connect(this.out);
    }
  }
  get active(){return this.mixer.active}
  get rate(){return this.mixer.rate}
  get rhythm(){return this.mixer.rhythm}
  volume(){
    this.bed?.gain.setTargetAtTime(this.active&&this.config.music&&!this.ending?1:0,this.ctx.currentTime,.025);
  }
  disconnect(){this.bed?.disconnect()}
  tone(hz,end,time,level,wave='sine',delay=0,dest=this.out){
    const c=this.ctx,t=c.currentTime+delay;
    const osc=c.createOscillator(),gain=c.createGain();
    osc.type=wave;
    osc.frequency.setValueAtTime(hz,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+time);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(level,t+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,t+time);
    osc.connect(gain);gain.connect(dest);
    osc.start(t);osc.stop(t+time+.01);
  }
  hiss(hz,duration,level,at,dest=this.out){
    const c=this.ctx,src=c.createBufferSource(),filter=c.createBiquadFilter(),env=c.createGain();
    if(!this.mixer.noise){
      this.mixer.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
      const samples=this.mixer.noise.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
    src.buffer=this.mixer.noise;
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.85;
    env.gain.setValueAtTime(.0001,at);
    env.gain.exponentialRampToValueAtTime(level,at+.003);
    env.gain.exponentialRampToValueAtTime(.0001,at+duration);
    src.connect(filter).connect(env).connect(dest);
    src.start(at);src.stop(at+duration);
  }
  voice(hz,start,attack,duration,level,pan,dest=this.bed,wave='sine'){
    const c=this.ctx,osc=c.createOscillator(),env=c.createGain(),stereo=c.createStereoPanner();
    osc.type=wave;osc.frequency.value=hz;
    stereo.pan.value=pan;
    env.gain.setValueAtTime(0,start);
    env.gain.linearRampToValueAtTime(level,start+attack);
    if(duration>=7)env.gain.linearRampToValueAtTime(level*.68,start+4);
    env.gain.exponentialRampToValueAtTime(.0001,start+duration);
    osc.connect(env).connect(stereo).connect(dest);
    osc.start(start);osc.stop(start+duration);
  }
  effect(name,data){
    const t=this.tone.bind(this);
    if(name==='phaseBreak'){
      const root=this.phaseRoot;
      t(180,32,.64,.44);
      t(root*6,root,.4,.14,'triangle');
      for(const side of [-1,1]){
        this.voice(root*(3+side*.01),this.ctx.currentTime+.14,.71,.99,.14,side*.7,this.out,'triangle');
      }
      return;
    }
    switch(name){
      case 'select':t(590,890,.09,.112,'triangle');break;
      case 'confirm':t(523,1046,.22,.14,'square');break;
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
      case 'warn':t(data.kind==='vault'?220:440,880,data.duration,.13,'triangle');break;
      case 'cue':t(1175,1175,.18,.26,'square');break;
      case 'impact':t(330,40,.44,.28,'sawtooth');break;
    }
  }
}

// Redline and Dead Air drive music from simulation events.
class StageTrack extends Track{
  effect(name,e){
    if(!this.active&&name!=='intro')return super.effect(name,e);
    const now=this.ctx.currentTime;
    const note=(f,dur,level,pan=0,delay=0,attack=.004,wave='sine')=>
      this.voice(f,now+delay,attack,dur,level,pan,this.out,wave);
    const sweep=this.tone.bind(this);
    if(this.cue(name,e,now,note,sweep)!==false)return;
    switch(name){
      case 'intro':
        this.phase=e.phase;
        this.bed.gain.setTargetAtTime(0,now,.018);
        this.chord.forEach((f,i)=>{
          note(f,1.22,.13,i*.31-.6,i*.091,.033,'triangle');
          note(f*1.007,1.15,.084,.42-i*.16,i*.091,.068);
        });
        return;
      case 'counter':{
        // A low transient, metallic partials and a rising pitched answer.
        const hard=e.kind==='perfect',special=e.kind==='vault'||e.kind==='redirect';
        const scale=this.scale;
        const f=scale[(e.combo-1)%scale.length];
        if(e.train){
          note(f,.28,.15,-.19,0,.006,'triangle');
          if(hard)note(f*2,.24,.09,.23);
          return;
        }
        sweep(special?264:187,52,.16,.29);
        this.hiss(5000,.089,.215,now);
        note(f,.41,.21,-.19,0,.003,'triangle');
        note(f*2.012,.26,.123,.23);
        if(hard||special){
          note(f*3.003,.39,.08,.23);
          note(f*1.5,.52,.083,-.45,.055);
        }
        if(special)sweep(458,1760,.21,.091,'triangle');
        return;
      }
      case 'parry':case 'redirect':case 'vault':sweep(310,910,.106,.086,'triangle');return;
      case 'hit':sweep(125,37,.17,.152,'triangle');return;
      case 'cue':note(e.kind==='vault'?1046.5:1318.51,.19,.235);return;
      case 'impact':if(e.success)return;break;
    }
    super.effect(name,e);
  }
}

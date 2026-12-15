'use strict';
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
    if(!this.noise){
      this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
      const samples=this.noise.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
    src.buffer=this.noise;
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.85;
    env.gain.setValueAtTime(.0001,at);
    env.gain.exponentialRampToValueAtTime(level,at+.003);
    env.gain.exponentialRampToValueAtTime(.0001,at+duration);
    src.connect(filter).connect(env).connect(dest);
    src.start(at);src.stop(at+duration);
  }
  effect(name,data){
    if(name==='intro')this.phase=data.phase;
    if(this.boss==='vesper'){
      if(name==='phaseBreak'||name==='intro'&&!data.phase)this.vesperSolo=true;
      if(name==='duet')this.vesperSolo=false;
    }
    if(name==='vesperFall'){
      this.vesperEnding=true;
      if(this.bed)this.bed.gain.setTargetAtTime(0,this.ctx.currentTime,.18);
    }
    if(!this.ctx||!this.config.sound)return;
    const t=this.tone.bind(this);
    if(this.boss==='oni'){
      const now=this.ctx.currentTime;
      if(name==='intro'&&!data.phase){
        t(52,82,1.3,.32,'triangle');
        return;
      }
      if(name==='oniEyes'){
        t(660,1976,.39,.11);
        return;
      }
      if(name==='oniArm'){
        this.hiss(1480,.21,.33,now);
        t(180,42,.35,.33);
        t(330,76,.17,.13,'square');
        return;
      }
      if(name==='oniShort'){
        for(const delay of [0,.054,.19,.285]){
          this.hiss(3700,.095,.46,now+delay);
          t(1240,87,.125,.11,'sawtooth',delay);
        }
        t(164,33,.88,.38,'triangle');
        return;
      }
      if(name==='oniBlast'){
        this.hiss(820+data.index%4*390,.29,.45,now);
        t(170+data.index%3*52,46,.3,.28);
        t(392,72,.19,.09,'sawtooth');
        return;
      }
      if(name==='shatter'){
        this.hiss(410,.98,.85,now);
        this.hiss(2300,.53,.42,now);
        t(181,29,1.1,.64);
        t(93,26,.88,.27,'sawtooth');
        t(72,28,.89,.34,'triangle',.13);
        return;
      }
      if(name==='oniSlam'||(name==='intro'&&data.recovered)){
        // The second impact opens up an octave below the entrance chord.
        const root=name==='oniSlam'?110:55;
        if(name==='oniSlam')this.hiss(1140,.55,.49,now);
        t(196,37,.62,.44);
        for(const ratio of [1,1.5,2,3])t(root*ratio*1.04,root*ratio,.9,.09,'sawtooth');
        for(const hz of [1320,2093,3020])t(hz,hz*.97,.38,.07);
        return;
      }
      if(name==='oniCharge'){
        for(const side of [-1,1]){
          this.voice(110+side*2,this.ctx.currentTime,.76,.95,.18,side*.6,this.out,'triangle');
          t(82,660+side*8,.93,.12,'triangle');
        }
        return;
      }
    }
    if(name==='phaseBreak'){
      const root={oni:82.41,vesper:73.42,redline:110,deadair:65.41}[this.boss];
      t(180,32,.64,.44);
      t(root*6,root,.4,.14,'triangle');
      for(const side of [-1,1]){
        this.voice(root*(3+side*.01),this.ctx.currentTime+.14,.71,.99,.14,side*.7,this.out,'triangle');
      }
      return;
    }
    if(this.boss==='vesper'){
      const now=this.ctx.currentTime;
      switch(name){
        case 'intro':
          if(data.recovered)return;
          if(!data.phase){
            for(const side of [-1,1]){
              this.voice(146.83+side*.36,now,.62,3.8,.14,side*.6,this.vesperCues);
              this.voice(440+side*.65,now+.46,.85,2.1,.07,side*.8,this.vesperCues);
            }
            return;
          }
          [146.83,220,293.66,349.23,659.26].forEach((hz,i)=>
            this.voice(hz,now+i*.12,.028,2.4,.115,(i-2)*.34,this.vesperCues));
          return;
        case 'vesperOpen':
          this.mourningBell(293.66,3.1,.34);
          return;
        case 'vesperStroke':{
          const i=data.index;
          this.hiss(580+i*170,.46,.32+i*.08,now,this.vesperCues);
          t(148+i*18,48,.38,.32,'triangle');
          this.voice([220,261.63,293.66][i],now,.035,1.3,.21,0,this.vesperCues);
          if(i===VESPER_STROKES.length-1)this.mourningBell(440,1.7,.21);
          return;
        }
        case 'vesperFall':
          this.voice(349.23,now,.046,1.46,.17,-.38,this.vesperCues);
          this.voice(329.63,now+.37,.06,1.58,.15,.38,this.vesperCues);
          return;
        case 'vesperBell':
          this.mourningBell(146.83,2.65,.37);
          return;
        case 'duet':
          this.voice(880,now,.012,.7,.095,-.72*data.side,this.out);
          this.voice(440,now+.19,.012,.7,.095,.72*data.side,this.out);
          return;
        case 'chime':case 'echo':{
          // Keep the call audible with music disabled. Pan toward the lit wing.
          const gold=data.key==='K';
          const pan=.6*data.side*(gold?1:-1);
          const hz=gold?293.66:[587.33,698.46,880,659.26,587.33,523.25,659.26,587.33][data.i];
          const level=name==='chime'?.28:.17;
          this.voice(hz,now,.005,gold?1.2:.69,level,pan,this.out);
          this.voice(hz*(gold?2.01:2.73),now,.003,.31,level*.46,pan,this.out);
          if(gold)this.voice(hz*1.5,now,.015,.73,level*.57,-pan,this.out);
          return;
        }
        case 'crack':
          [1760,1318.51,1174.66,880].forEach((hz,i)=>
            this.voice(hz,now+i*.053,.003,1.3,.105,.7-i*.47,this.out));
          return;
        case 'scales':t(1864,440,.55,.09);return;
        case 'hit':t(147,50,.19,.17,'triangle');return;
        case 'counter':
          if(!data.beat)break;
          t(220,110,.16,.22);
          t(1760,1755,.26,.12);
          return;
      }
    }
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
  set playing(value){
    this.active=value;
    if(this.bed)this.bed.gain.setTargetAtTime(value&&this.config.music&&!this.vesperEnding?1:0,this.ctx.currentTime,.025);
  }
  restart(boss='oni'){
    this.boss=boss;this.beat=0;this.rhythm=false;
    this.vesperEnding=false;
    this.vesperSolo=false;
    this.vesperCues?.disconnect();
    this.vesperCues=null;
    this.next=this.ctx?.currentTime||0;
    this.bed?.disconnect();
    this.bed=null;
    if(this.ctx&&boss==='vesper'){
      // Cinematic bells survive Music Off, but never ring over a retry.
      this.vesperCues=this.ctx.createGain();
      this.vesperCues.connect(this.out);
      this.bed=this.ctx.createGain();
      this.bed.connect(this.out);
    }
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
  mourningBell(root,length,level){
    // Let the detuned upper partials die away before the low fundamental.
    const now=this.ctx.currentTime;
    for(const [ratio,decay,gain,pan] of [[1,1,1,0],[2.001,.9,.52,-.4],[2.008,.86,.48,.4],
      [2.4,.71,.25,-.6],[3.02,.58,.21,.6],[5.42,.26,.12,0]]){
      this.voice(root*ratio,now,.009,length*decay,level*gain,pan,this.vesperCues);
    }
  }
  nocturne(i,t){
    // D minor pedal, with a falling semitone and suspended upper voices.
    const bar=(i>>4)%8,step=i%16;
    const root=[73.42,73.42,58.27,55,73.42,65.41,58.27,55][bar];
    const chord=[[146.83,220,329.63],[146.83,233.08,349.23],[174.61,220,293.66],[164.81,233.08,293.66],
      [146.83,220,349.23],[130.81,196,329.63],[146.83,220,293.66],[138.59,220,293.66]][bar];
    if(step===0){
      this.voice(root,t,.25,8,.27,0,this.bed,'triangle');
      this.voice(root/2,t,.42,8,.28,0);
      chord.forEach((hz,k)=>{
        for(const side of [-1,1]){
          this.voice(hz+side*.37,t+k*.13,1.35,9,.096,side*.73);
          this.voice(hz*2+side*.7,t+.38+k*.18,1.65,7,.034,side*.88);
        }
      });
    }
    // Leave the opening bell and wingbeats over sustained chords only.
    if(this.rhythm||this.vesperSolo)return;
    if(step===0||step===8||(this.phase&&step%4===0)){
      this.voice(root,t,.014,.85,.29,0,this.bed,'triangle');
      this.voice(root*1.5,t+.24,.024,.63,.14,0);
    }
    if(step===3||step===13||(this.phase&&step===6)){
      const hz=chord[step===3?2:step===6?0:1]*2;
      for(let j=0;j<3;j++)this.voice(hz+j*.75,t+j*.375,.033,2.3,.087/(1+j*2),j%2?-.68:.68);
    }
  }
  schedule(){
    if(!this.active||this.vesperEnding||!this.config.music||!this.config.sound)return;
    if(this.rhythm&&this.boss!=='vesper')return;
    const now=this.ctx.currentTime;
    this.next=Math.max(now,this.next);
    while(this.next<now+.1){
      const i=this.beat++,delay=this.next-now;
      if(this.boss==='vesper'){
        this.nocturne(i,this.next);
        this.next+=VESPER_STEP/this.rate;
        continue;
      }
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
      this.next+=EIGHTH/(2*this.rate);
    }
  }
}

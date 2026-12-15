'use strict';
// Each downbeat comes from Encounter.advance, so movement, pause, and
// music never leave a free-running backing track behind the action.
class ArcadeSound extends Soundtrack{
  restart(boss='oni'){
    super.restart(boss);
    this.live=boss==='redline'||boss==='deadair';
    if(!this.ctx||!this.live)return;
    const c=this.ctx;
    this.bed=c.createGain();
    this.bed.connect(this.out);
  }
  schedule(){if(!this.live)super.schedule()}
  pulse({n,key,break:solo,phase}){
    const t=this.ctx.currentTime,first=n%3===0,tap=key==='J';
    this.bed.gain.setTargetAtTime(this.config.music?1.55:0,t,.06);
    // Count in with a quieter pair. Leave the rest free of new attacks.
    if(!solo&&n%3===2)return;
    this.voice(tap?(first?440:660):312,t,.002,.12,tap?.27:.11,first?-.2:.2,this.out,'triangle');
    this.hiss(first?2060:3320,.095,tap?.24:.075,t);
    if(!this.config.music)return;
    const play=(hz,delay,length,level,pan=0,wave='sine',attack=.006)=>
      this.voice(hz,t+delay,attack,length,level,pan,this.bed,wave);
    const root=[55,55,43.65,49,55,65.41,58.27,49][Math.floor(n/6)%8];
    if(n%6===0){
      for(const pan of [-.61,.61]){
        play(root*3+pan,0,1.9,.091,pan,'triangle',.17);
        play(root*4.01+pan,0,1.65,.074,pan,'sine',.22);
      }
    }
    if(!tap&&!solo)return;
    // Kick on the first J, snare on the second, even across a chord change.
    if(first){
      this.tone(138,37,.32,.46,'sine',0,this.bed);
      this.hiss(1760,.04,.12,t,this.bed);
    }else if(n%3===1){
      play(183,0,.24,.18);
      this.hiss(1960,.25,.29,t,this.bed);
      this.hiss(4320,.19,.1,t,this.bed);
    }
    // Save the galloping subdivisions for the ordinary fan break.
    const offbeat=RAIL_COUNT/2/this.rate;
    if(solo)this.hiss(8100,.08,.068,t+offbeat,this.bed);
    for(const dt of solo?[0,offbeat]:[0]){
      const octave=solo?dt&&n%2:!first;
      const f=root*(octave?2:1);
      play(f,dt,.33,.23,0,'triangle');
      play(f*2.002,dt,.18,.063,.17,'sawtooth');
    }
    const m=[6,8,0,9,6,0,4,6,0,9,8,0][n%12];
    if(m){
      play(root*m,0,.5,.101,.27,'triangle');
      play(root*m*.997,solo?offbeat:0,.49,.044,-.47);
    }
    if(phase&&n%6===3){
      const brass=root*[6,8,7.127,9][(n%16)>>2];
      play(brass,0,.68,.069,-.46,'triangle',.035);
      play(brass*1.006,0,.73,.041,.44,'triangle',.05);
    }
  }
  fingerSnap(){
    const c=this.ctx;
    if(!this.snapSample){
      const sample=this.snapSample=c.createBuffer(1,Math.ceil(c.sampleRate*.125),c.sampleRate);
      const data=sample.getChannelData(0);
      let peak=0;
      // Finger release, palm strike, then a short reflection. Normalize
      // the transient once so each switch has the same punch.
      for(let i=0;i<data.length;i++){
        const t=i/c.sampleRate,p=Math.max(0,t-.003);
        const crack=(Math.random()*2-1)*Math.exp(-t*190);
        const slap=Math.sin(TAU*p*(845-3800*p))*Math.exp(-p*78)+.6*Math.sin(TAU*p*1764)*Math.exp(-p*98);
        const echo=data[i-Math.round(.024*c.sampleRate)]||0;
        data[i]=crack+slap+.19*echo;
        peak=Math.max(peak,Math.abs(data[i]));
      }
      for(let i=0;i<data.length;i++)data[i]*=1.48/peak;
    }
    const src=c.createBufferSource();
    src.buffer=this.snapSample;src.connect(this.out);src.start(c.currentTime);
  }
  tuneIn(duration){
    if(!this.config.music||!this.stationBus)return;
    const c=this.ctx,t=c.currentTime,end=t+duration/this.rate;
    const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();
    src.buffer=c.createBuffer(1,Math.ceil((end-t)*c.sampleRate),c.sampleRate);
    const data=src.buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    filter.type='bandpass';
    filter.frequency.setValueAtTime(360,t);
    filter.frequency.exponentialRampToValueAtTime(5200,end);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.32,end-.012);
    gain.gain.linearRampToValueAtTime(0,end);
    src.connect(filter).connect(gain).connect(this.stationBus);
    src.start(t);
  }
  // Each station has its own meter, instruments, tempo and harmony.
  // Emit notes on simulation ticks so the practice controls also move the score.
  stationBeat({channel,step:i,verse}){
    if(!this.config.music||!this.stationBus)return;
    const t=this.ctx.currentTime,bus=this.stationBus;
    const play=(hz,len,level,pan=0,wave='sine',delay=0,attack=.005)=>
      this.voice(hz,t+delay/this.rate,attack,len,level,pan,bus,wave);
    const kick=()=>this.tone(158,36,.34,.52,'sine',0,bus);
    const snare=()=>{
      play(183,.21,.23,0,'triangle');
      this.hiss(1980,.26,.38,t,bus);
      this.hiss(6100,.17,.13,t+.012,bus);
    };
    if(channel===0){
      // Tidal: a floating 6/8 arpeggio with bowed chords and stereo bell echoes.
      const root=[73.42,58.27,65.41,55,49,65.41][Math.floor(i/6)+3*(verse%2)];
      if(i%6===0){
        play(root,2.1,.4,0,'triangle',0,.085);
        for(const [j,m] of [2,2.378,3,4.49].entries()){
          const side=(j%2?1:-1)*.62;
          play(root*m,2.48,.19,side,'sine',0,.35);
          play(root*m+1.6,2.36,.096,-side,'triangle',0,.42);
        }
        this.hiss(1180,1.08,.105,t,bus);
      }
      const hz=root*[4,6,9,8,6,4.757][i%6];
      play(hz,1.06,.166,-.38);
      play(hz*2.013,.44,.058,.42);
      play(hz,.86,.072,.67,'sine',.45);
      if(i%6===3)play(root*2,.72,.24,0,'sine',0,.055);
    }else if(channel===1){
      // Neon: 90 BPM, elastic syncopated bass and offbeat electric piano.
      const root=[65.41,77.78,51.91,49,65.41,58.27,51.91,43.65][(i>>2)+4*(verse%2)];
      const bass=[1,0,1.5,2,1,1.5,0,2][i%8];
      if(bass){
        play(root*bass,.61,.35,0,'triangle');
        play(root*bass*2,.33,.13);
      }
      if([0,3,5].includes(i%8))kick();
      if(i%4===2)snare();
      this.hiss(7800,i%4===3?.24:.08,.13,t+.032,bus);
      if(i%2){
        [4,4.757,6,7.127].forEach((m,j)=>{
          play(root*m,.92,.13,(j-1.5)*.37,'sine',.013*j);
          play(root*m*2,.38,.037,(1.5-j)*.37,'triangle',.013*j);
        });
      }
      const hook=[0,12,9.51,0,8,6,0,9.51,12,0,8,9.51,0,6,8,0][i];
      if(hook)play(root*hook,.4,.12,.26,'triangle',.038);
    }else{
      // Volt: 120 BPM. Four-on-the-floor kick, octave saws and a gated chip lead.
      const root=[55,55,65.41,49,55,49,43.65,41.2][(i>>2)+4*(verse%2)];
      if(i%2===0)kick();
      else this.hiss(8200,.27,.18,t,bus);
      if(i%4===2)snare();
      for(const dt of [0,.125]){
        const f=root*(dt?2:1);
        play(f,.24,.25,0,'triangle',dt);
        play(f*1.006,.19,.09,dt?.3:-.3,'sawtooth',dt);
        this.hiss(6120,.053,.077,t+dt/this.rate,bus);
      }
      const lead=[8,0,8,12,9.51,0,6,8,12,0,9.51,12,8,6,0,4][i];
      if(lead){
        play(root*lead,.23,.076,-.26,'square');
        play(root*lead*1.5,.19,.049,.4,'square',.125);
      }
    }
  }
  effect(name,e){
    // Change buses even when muted or frame-stepping over a snap.
    if(this.boss==='deadair'&&this.bed){
      const now=this.ctx.currentTime;
      if(name==='snap'||name==='phaseBreak'||(name==='airCue'&&e.cue==='cut')){
        this.stationBus?.gain.setTargetAtTime(0,now,.0006);
      }
      if(name==='station'){
        this.stationBus=this.ctx.createGain();
        this.stationBus.connect(this.bed);
        this.bed.gain.setTargetAtTime(this.active&&this.config.music?1.35:0,now,.008);
      }
    }
    if(!this.live||!this.ctx||!this.config.sound||(!this.active&&name!=='intro')){
      super.effect(name,e);return;
    }
    const now=this.ctx.currentTime,rail=this.boss==='redline';
    const note=(f,dur,level,pan=0,delay=0,attack=.004,wave='sine')=>
      this.voice(f,now+delay,attack,dur,level,pan,this.out,wave);
    const sweep=this.tone.bind(this);
    if(rail){
      switch(name){
        case 'railBeacon':
          note(220,1.52,.14,-.46,0,.4,'triangle');
          note(331,1.45,.12,-.28,0,.44);
          return;
        case 'railRush':
          sweep(64,156,.95,.27,'triangle');
          for(let i=0;i<5;i++)this.hiss(420+i*97,.29,.12+.04*i,now+i*.104);
          return;
        case 'railBrake':
        case 'railGrind':
          this.hiss(2120,.78,.4,now);
          sweep(1080,367,.68,.12,'sawtooth');
          sweep(143,43,.42,.3);
          return;
        case 'railTitle':
          this.hiss(820,.46,.54,now);
          sweep(170,38,.68,.43);
          for(const f of [110,164.81,220,329.63])note(f,1.86,.13,0,0,.023,'triangle');
          return;
        case 'railPull':
        case 'railGrip':
          for(const delay of [0,.16,.28,.37]){
            sweep(155,58,.15,.22,'triangle',delay);
            this.hiss(1280,.12,.19,now+delay);
          }
          note(82.41,.84,.21,.23,0,.38,'triangle');
          return;
        case 'railWreck':
        case 'phaseBreak':
          this.bed.gain.setTargetAtTime(0,now,.018);
          sweep(186,36,.66,.47);
          this.hiss(790,.34,.45,now);
          return;
        case 'railStrain':
          for(const f of [144,150,297])note(f,1.08,.125,.18,0,.31,'triangle');
          sweep(665,529,.83,.078,'sawtooth');
          return;
        case 'railLanding':
          this.hiss(950,.5,.56,now);
          sweep(213,32,.74,.57);
          sweep(130,56,.35,.29,'triangle',.13);
          return;
        case 'railSnap':
        case 'railCrash':
        case 'railRupture':
          this.hiss(name==='railSnap'?3670:820,.41,.53,now);
          sweep(330,40,.35,.32,'triangle');
          for(const f of [494,752,1116])sweep(f,f*.34,.43,.075,'sawtooth');
          return;
        case 'shatter':
          this.hiss(360,1,.91,now);
          this.hiss(2350,.55,.49,now);
          sweep(180,28,1.13,.6);
          sweep(97,32,.86,.27,'sawtooth',.09);
          return;
      }
    }
    if(this.boss==='deadair'){
      if(name==='intro'&&(!e.phase||e.recovered))return;
      if(name==='airCue'||name==='phaseBreak'){
        const noise=(hz,dur,level)=>this.hiss(hz,dur,level,now);
        const pan=((e.channel??1)-1)*.68;
        switch(name==='phaseBreak'?'cut':e.cue){
          case 'tube':
            noise(3800,.16,.28);
            note([293.66,392,440][e.channel],.57,.22,pan,0,.026,'triangle');
            break;
          case 'lights':
            sweep(49,98,.86,.36);
            for(const side of [-1,1])note(196+side,.83,.18,side*.8,0,.33,'triangle');
            break;
          case 'mic':
            noise(650,.13,.42);
            sweep(310,875,.45,.13);
            break;
          case 'cut':
            sweep(187,36,.59,.46);noise(1600,.38,.48);
            break;
          case 'roll':
            sweep(433,82,.31,.16,'sawtooth');noise(3200,.22,.21);
            break;
          case 'wind':
            sweep(114,945,.52,.23,'triangle');
            note(329.63,.51,.19,.4,0,.38);
            break;
          case 'lock':
            noise(3200,.12,.65);sweep(1830,143,.105,.38,'triangle');
            sweep(180,46,.52,.46);
            [130.81,311.13,392,523.25,784].forEach((hz,i)=>note(hz,1.12,.17,i*.31-.62,.014*i,.015,'triangle'));
            break;
          case 'miss':
            noise(3200,.045,.36);sweep(540,93,.13,.15,'triangle');
            break;
          case 'off':
            note([261.63,130.81,196][e.channel],.18,.23,pan,0,.003,'triangle');
            noise(940,.067,.25);
            break;
          case 'drop':
            sweep(610,80,.39,.2,'triangle');
            note(1480,.21,.16,-.6,.34);
            break;
          case 'line':sweep(1930,74,.22,.18);noise(2250,.14,.29);break;
          case 'dot':note(932,.095,.075);break;
        }
        return;
      }
    }
    switch(name){
      case 'intro':
        this.phase=e.phase;
        this.bed.gain.setTargetAtTime(0,now,.018);
        if(rail&&!e.phase){
          // A low horn swells as the headlight comes into view.
          sweep(40,78,1.8,.26,'triangle');
          for(const [i,f] of [110,164.81,233.08].entries()){
            note(f,1.94,.18,i*.28-.28,0,.78,'triangle');
            note(f*1.012,1.86,.11,.32-i*.28,0,.93);
          }
          return;
        }
        (rail?[110,165,220,329.63]:[261.63,311.13,392,466.16,784]).forEach((f,i)=>{
          note(f,1.22,.13,i*.31-.6,i*.091,.033,'triangle');
          note(f*1.007,1.15,.084,.42-i*.16,i*.091,.068);
        });
        return;
      case 'pulse':this.pulse(e);return;
      case 'crossing':
        if(e.opening&&this.config.music){
          this.voice(55,now,.16,2,.19,0,this.bed,'triangle');
          this.voice(164.81,now,.3,1.8,.085,.32,this.bed);
        }
        note(880,.44,.09,-e.dir*.5,0,.035);note(1319,.34,.05,e.dir*.5,0,.035);
        return;
      case 'depart':
        for(const f of [146.83,220,277.18])note(f,.84,.066,e.dir*.42,0,.075,'triangle');
        this.hiss(495,.72,.095,now);return;
      case 'snap':this.fingerSnap();return;
      case 'tuneIn':this.tuneIn(e.duration);return;
      case 'station':
      case 'stationBeat':
        // With music disabled the station chime still marks the Live switch.
        if(this.config.music?e.step===0:name==='station'){
          note([587.33,523.25,880][e.channel],.22,.13,(e.channel-1)*.55);
        }
        if(name==='stationBeat')this.stationBeat(e);
        return;
      case 'spark':return; // The pulse already plays the ring's clack.
      case 'counter':{
        // A low transient, metallic partials and a rising pitched answer.
        const hard=e.kind==='perfect',special=e.kind==='vault'||e.kind==='redirect';
        const scale=rail?[440,554.37,659.25,880,1108.73]:[523.25,622.25,784,932.33,1046.5];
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

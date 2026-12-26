'use strict';
BOSSES.redline.Track=class RailTrack extends StageTrack{
  phaseRoot=110;
  chord=[110,165,220,329.63];
  scale=[440,554.37,659.25,880,1108.73];
  // Keep the third Run's whistle variation. Join on the sustained guitar
  // note just before the turnaround, one full 20-second Loop apart.
  static loopStart=17.4;
  static loopLength=20;
  static prepare(ctx){
    if(!ctx)return;
    return this.loading??=this.decode(ctx).catch(()=>null);
  }
  static async decode(ctx){
    const bytes=Uint8Array.from(atob(DUST_DEVIL_MP3),c=>c.charCodeAt(0));
    const music=await ctx.decodeAudioData(bytes.buffer);
    const start=Math.round(this.loopStart*music.sampleRate);
    const span=this.loopLength*music.sampleRate,fade=Math.round(.06*music.sampleRate);
    for(let c=0;c<music.numberOfChannels;c++){
      const samples=music.getChannelData(c);
      for(let i=0;i<fade;i++){
        const from=start-fade+i;
        samples[from+span]+=(samples[from]-samples[from+span])*i/fade;
      }
    }
    this.music=music;
    return music;
  }
  // Follow the simulation even after a shortened nameplate or a Review seek.
  static position(d){
    if(d.death)return 37.5+d.death.time;
    if(d.state==='transition')return 10.5-d.change.recoverAt-1.5+d.change.time;
    const start=d.phase?10.5:6.5;
    return d.state==='intro'?Math.max(0,start-d.intro):start+d.stage.tick/120;
  }
  fade(){
    if(!this.player)return;
    const {gain,source}=this.player,now=this.ctx.currentTime;
    gain.setTargetAtTime(0,now,.012);
    source.stop(now+.08);
    this.player=null;
  }
  volume(){
    super.volume();
    if(!this.active||!this.config.music||!this.config.sound)this.fade();
  }
  disconnect(){this.fade();super.disconnect()}
  resumeAt(d){this.sync(d)}
  sync(d){
    // Edited Phrases can change the Ring grid. Keep their live accompaniment.
    if(!this.ctx||!this.active||!this.config.music||!this.config.sound||d.pattern&&!d.mode){
      this.fade();
      return;
    }
    if(!RailTrack.music){RailTrack.prepare(this.ctx);return}
    if(d.state==='lost'||d.state==='won')return;
    const now=this.ctx.currentTime,pos=RailTrack.position(d),rate=this.rate;
    const prev=this.player;
    if(prev&&prev.rate===rate&&prev.loop===!d.death&&
       Math.abs(prev.pos+(now-prev.time)*rate-pos)<.045*rate)return;
    this.fade();
    const source=this.ctx.createBufferSource(),level=this.ctx.createGain();
    source.buffer=RailTrack.music;
    source.playbackRate.value=rate;
    source.loop=!d.death;
    source.loopStart=RailTrack.loopStart;
    source.loopEnd=source.loopStart+RailTrack.loopLength;
    source.connect(level).connect(this.out);
    level.gain.setValueAtTime(0,now);
    level.gain.setTargetAtTime(.68,now,.012);
    const offset=source.loop&&pos>=source.loopEnd?
      source.loopStart+(pos-source.loopStart)%RailTrack.loopLength:pos;
    source.start(now,offset);
    this.player={source,gain:level.gain,time:now,pos,rate,loop:source.loop};
  }
  pulse({n,key,break:solo,phase}){
    const t=this.ctx.currentTime,first=n%3===0,tap=key==='J'||key==='K';
    this.bed.gain.setTargetAtTime(this.config.music&&!this.player?1.55:0,t,.06);
    // Count in with a quieter pair. Leave the rest free of new attacks.
    if(!solo&&!tap&&(key==='-'||n%3===2))return;
    this.voice(tap?(first?440:660):312,t,.002,.12,tap?.27:.11,first?-.2:.2,this.out,'triangle');
    if(key==='K')this.voice(1320,t,.003,.17,.1,.2,this.out,'sine');
    this.hiss(first?2060:3320,.095,tap?.24:.075,t);
    if(!this.config.music||this.player)return;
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
  whistle(now){
    // Steam attack and slightly detuned pipes that sag as the pressure drops.
    this.hiss(1720,.38,.28,now);
    for(const [hz,level] of [[392,.1],[493.88,.075],[588,.088],[594,.045]]){
      const pipe=this.ctx.createOscillator(),env=this.ctx.createGain();
      pipe.frequency.setValueAtTime(hz*.9,now);
      pipe.frequency.linearRampToValueAtTime(hz,now+.065);
      pipe.frequency.linearRampToValueAtTime(hz*.99,now+.34);
      pipe.frequency.linearRampToValueAtTime(hz*.89,now+.58);
      env.gain.setValueAtTime(0,now);
      env.gain.linearRampToValueAtTime(level,now+.065);
      env.gain.linearRampToValueAtTime(level*.8,now+.32);
      env.gain.exponentialRampToValueAtTime(.0001,now+.62);
      pipe.connect(env).connect(this.out);
      pipe.start(now);pipe.stop(now+.62);
    }
  }
  cue(name,e,now,note,sweep){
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
      case 'intro':
        if(e.phase)return false;
        this.bed.gain.setTargetAtTime(0,now,.018);
        // A low horn swells as the headlight comes into view.
        sweep(40,78,1.8,.26,'triangle');
        for(const [i,f] of [110,164.81,233.08].entries()){
          note(f,1.94,.18,i*.28-.28,0,.78,'triangle');
          note(f*1.012,1.86,.11,.32-i*.28,0,.93);
        }
        return;
      case 'pulse':this.pulse(e);return;
      case 'railSwitch':
        if(this.config.redlineWhistle&&developer)this.whistle(now);
        sweep(e.lane===0?550:1100,e.lane===0?1100:550,.23,.15,'triangle');
        this.hiss(3250,.12,.15,now);
        return;
      case 'railSweep':
        for(const delay of [0,1/6]){
          note(659.25,.62,.18,0,delay);
          note(1710,.31,.07,0,delay);
        }
        return;
      case 'crossing':
        if(e.opening&&this.config.music&&!this.player){
          this.voice(55,now,.16,2,.19,0,this.bed,'triangle');
          this.voice(164.81,now,.3,1.8,.085,.32,this.bed);
        }
        note(880,.44,.09,-e.dir*.5,0,.035);note(1319,.34,.05,e.dir*.5,0,.035);
        return;
      case 'depart':
        for(const f of [146.83,220,277.18])note(f,.84,.066,e.dir*.42,0,.075,'triangle');
        this.hiss(495,.72,.095,now);return;
      case 'spark':return; // The pulse already plays the ring's clack.
      default:return false;
    }
  }
};

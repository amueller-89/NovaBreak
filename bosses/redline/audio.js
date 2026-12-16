'use strict';
BOSSES.redline.Track=class RailTrack extends StageTrack{
  phaseRoot=110;
  chord=[110,165,220,329.63];
  scale=[440,554.37,659.25,880,1108.73];
  pulse({n,key,break:solo,phase}){
    const t=this.ctx.currentTime,first=n%3===0,tap=key==='J';
    this.bed.gain.setTargetAtTime(this.config.music?1.55:0,t,.06);
    // Count in with a quieter pair. Leave the rest free of new attacks.
    if(!solo&&!tap&&(key==='-'||n%3===2))return;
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
      case 'spark':return; // The pulse already plays the ring's clack.
      default:return false;
    }
  }
};

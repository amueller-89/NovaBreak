'use strict';
BOSSES.vesper.Track=class VesperTrack extends Track{
  phaseRoot=73.42;
  interval=VESPER_STEP;
  sustain=true;
  // Retries skip the intro cue. Keep the lead-in over sustained chords.
  vesperSolo=true;
  constructor(mixer,phase){
    super(mixer,phase);
    if(this.ctx){
      // Cinematic bells survive Music Off, but never ring over a retry.
      this.vesperCues=this.ctx.createGain();
      this.vesperCues.connect(this.out);
    }
  }
  disconnect(){
    super.disconnect();
    this.vesperCues?.disconnect();
  }
  resumeAt(d){
    this.ending=!!d.death;
    this.vesperSolo=!!d.change||(!d.index&&!d.loop);
  }
  observe(name,data){
    if(name==='phaseBreak'||name==='intro'&&!data.phase)this.vesperSolo=true;
    if(name==='duet'||name==='ring'||name==='scales'||name==='warn')this.vesperSolo=false;
    if(name==='vesperFall'){
      this.ending=true;
      if(this.bed)this.bed.gain.setTargetAtTime(0,this.ctx.currentTime,.18);
    }
  }
  effect(name,data){
    const t=this.tone.bind(this);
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
    super.effect(name,data);
  }
  mourningBell(root,length,level){
    // Let the detuned upper partials die away before the low fundamental.
    const now=this.ctx.currentTime;
    for(const [ratio,decay,gain,pan] of [[1,1,1,0],[2.001,.9,.52,-.4],[2.008,.86,.48,.4],
      [2.4,.71,.25,-.6],[3.02,.58,.21,.6],[5.42,.26,.12,0]]){
      this.voice(root*ratio,now,.009,length*decay,level*gain,pan,this.vesperCues);
    }
  }
  beatAt(i,t){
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
};

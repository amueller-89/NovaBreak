'use strict';
BOSSES.oni.Track=class OniTrack extends Track{
  phaseRoot=82.41;
  interval=EIGHTH/2;
  beatAt(i,time,now){
    const delay=time-now;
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
  }
  effect(name,data){
    const t=this.tone.bind(this);
    const now=this.ctx.currentTime;
    if(name==='intro'&&!data.phase){
      t(52,82,1.3,.32,'triangle');
      return;
    }
    if(name==='lanes'){
      for(const offset of [0,.19,.38])t(280,190,.18,.12,'square',offset);
      return;
    }
    if(name==='strike'){
      t(150,32,.59,.22,'sawtooth');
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
    super.effect(name,data);
  }
};

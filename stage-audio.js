'use strict';
// Each downbeat comes from Encounter.advance, so movement, pause, and
// replay never leave a free-running backing track behind the action.
class ArcadeSound extends Soundtrack{
  restart(boss='oni'){
    super.restart(boss);
    this.live=boss==='redline'||boss==='deadair';
    if(!this.ctx||!this.live)return;
    const c=this.ctx;
    this.bed=c.createGain();
    this.bed.connect(this.out);
    if(!this.noise){
      this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
      const samples=this.noise.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
  }
  schedule(){if(!this.live)super.schedule()}
  hiss(hz,duration,level,at,dest=this.out){
    const c=this.ctx,src=c.createBufferSource(),filter=c.createBiquadFilter(),env=c.createGain();
    src.buffer=this.noise;
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.85;
    env.gain.setValueAtTime(.0001,at);
    env.gain.exponentialRampToValueAtTime(level,at+.003);
    env.gain.exponentialRampToValueAtTime(.0001,at+duration);
    src.connect(filter).connect(env).connect(dest);
    src.start(at);src.stop(at+duration);
  }
  pulse({n,step,key,drop,rewind,break:solo}){
    const t=this.ctx.currentTime;
    const rail=this.boss==='redline';
    // The metrical cues remain available with the backing music off.
    if(rail){
      this.voice(step%2?485:312,t,.002,.094,.095,step%2?.33:-.33,this.out,'triangle');
      this.hiss(2430,.07,.092,t+.026);
    }else if(key==='J'||key==='R'){
      this.voice(key==='R'?932:698,t,.003,.17,.115,.1,this.out);
    }else if(!solo&&(step===4||step===5)){
      // The release and its upbeat count the player in, even with music off.
      this.voice(step===4?392:523.25,t,.006,.21,.128,0,this.out);
    }
    const gain=this.bed.gain;
    gain.setTargetAtTime(!this.config.music?0:drop?1.12:1.55,t,.06);
    if(!this.config.music)return;
    const play=(hz,delay,length,level,pan=0,wave='sine',attack=.006)=>
      this.voice(hz,t+delay,attack,length,level,pan,this.bed,wave);
    const root=(rail?[55,55,43.65,49,55,65.41,58.27,49]:[65.41,49,58.27,51.91,65.41,77.78,51.91,49])[Math.floor(n/8)%8];
    // Kick, snare and alternating closed and open hats.
    if(n%4===0||(rail?n%8===3:n%8===5)||this.phase&&n%8===7){
      this.tone(138,37,.32,.4,'sine',0,this.bed);
      this.hiss(1760,.04,.12,t,this.bed);
    }
    if(n%4===2&&!drop){
      play(183,0,.24,.18);
      this.hiss(1960,.25,.25,t,this.bed);
      this.hiss(4320,.24,.1,t+.026,this.bed);
    }
    this.hiss(8100,n%4===3?.24:.08,.068,t+.15,this.bed);
    if(rail){
      // Galloping octave bass and a detuned two-part brass refrain.
      for(const dt of [0,.15]){
        const f=root*(dt&&n%2?2:1);
        play(f,dt,.33,.23,0,'triangle');
        play(f*2.002,dt,.18,.063,.17,'sawtooth');
      }
      if(n%4===0){
        for(const pan of [-.61,.61]){
          play(root*3+pan,0,1.9,.091,pan,'triangle',.17);
          play(root*4.01+pan,0,1.65,.074,pan,'sine',.22);
        }
      }
      const m=[6,0,8,9,0,6,4,0,6,0,9,8,0,4,6,0][step];
      if(m){
        play(root*m,.02,.5,.101,.27,'triangle',.024);
        play(root*m*.997,.17,.49,.044,-.47);
      }
      if(this.phase&&n%4===2){
        const brass=root*[6,8,7.127,9][step>>2];
        play(brass,.16,.68,.069,-.46,'triangle',.069);
        play(brass*1.006,.17,.73,.041,.44,'triangle',.12);
      }
    }else{
      // Let the snap take the snare's place. The bass and hats keep
      // playing under the held chord, then the keys return on release.
      const bass=root*[1,1,1.5,2,1,1.5,1,2][n%8];
      play(bass,0,.58,.235,0,'triangle');
      play(bass*2,.013,.26,.092);
      if(drop){
        if(step===2)for(const v of [3,4,4.757,6])play(root*v,0,.81,.083,v/4-1,'sine',.42);
        return;
      }
      if(n%2===1){
        const chord=[4,4.757,6,7.127];
        if(rewind)chord.reverse();
        chord.forEach((v,i)=>{
          const pan=(i-1.5)*.39;
          play(root*v,.014*i,.95,.092,pan);
          play(root*v*2,.014*i,.34,.031,-pan,'triangle');
        });
      }
      const f=root*[6,8,9.51,12,10.68,9.51,8,6][n%8];
      if(n%4!==2){
        play(f,.15,.4,.077,-.32,'triangle');
        play(f*1.003,.45,.47,.031,.45);
      }
      if(rewind&&step===8){
        // A backwards swell leads into the first returning column.
        for(const pan of [-.7,.7])play(root*6+pan,0,.79,.095,pan,'sine',.57);
      }
    }
    if(solo||this.phase)this.hiss(6500,.055,.06,t+.075,this.bed);
  }
  effect(name,e){
    if(!this.live||!this.ctx||!this.config.sound||(!this.active&&name!=='intro')){
      super.effect(name,e);return;
    }
    const now=this.ctx.currentTime,rail=this.boss==='redline';
    const note=(f,dur,level,pan=0,delay=0,attack=.004,wave='sine')=>
      this.voice(f,now+delay,attack,dur,level,pan,this.out,wave);
    const sweep=this.tone.bind(this);
    switch(name){
      case 'intro':
        this.phase=e.phase;
        this.bed.gain.setTargetAtTime(0,now,.018);
        (rail?[110,165,220,329.63]:[261.63,311.13,392,466.16,784]).forEach((f,i)=>{
          note(f,1.22,.13,i*.31-.6,i*.091,.033,'triangle');
          note(f*1.007,1.15,.084,.42-i*.16,i*.091,.068);
        });
        return;
      case 'pulse':this.pulse(e);return;
      case 'crossing':
        for(const dt of [0,.6]){
          note(880,.54,.157,-e.dir*.5,dt);note(1319,.41,.09,e.dir*.5,dt);
          note(2346,.19,.04,0,dt);
        }
        return;
      case 'depart':
        for(const f of [146.83,220,277.18])note(f,.84,.105,e.dir*.42,0,.052,'triangle');
        this.hiss(495,.86,.27,now);return;
      case 'brake':this.hiss(1850,.94,.18,now);sweep(392,103,.5,.089);return;
      case 'snap':
        this.hiss(2640,.089,.29,now);this.hiss(1210,.14,.18,now+.017);
        sweep(1100,220,.079,.225,'triangle');note(392,.24,.155);
        note(784,.26,.071,-.42,.15);
        return;
      case 'station':
        note([261.63,311.13,392][e.channel],.29,.135,(e.channel-1)*.66);return;
      case 'broadcast':this.hiss(e.back?3400:1740,.13,.115,now);return;
      case 'rewind':
        for(let i=0;i<4;i++)sweep(1760-i*250,315,.12,.105,'triangle',i*.066);
        this.hiss(3550,.55,.18,now);return;
      case 'blackout':case 'coupler':
        this.hiss(2090,.39,.255,now);
        sweep(194,42,.53,.42);
        (rail?[440,659.25,880]:[1046.5,784,523.25]).forEach((f,i)=>note(f,.61,.143,(i-1)*.5,.048*i));
        return;
      case 'spark':this.hiss(3520,.09,.16,now);return;
      case 'counter':{
        // A low transient, metallic partials and a rising pitched answer.
        const hard=e.kind==='perfect',special=e.kind==='vault'||e.kind==='redirect';
        const scale=rail?[440,554.37,659.25,880,1108.73]:[523.25,622.25,784,932.33,1046.5];
        const f=scale[(e.combo-1)%scale.length];
        sweep(special?264:187,52,.16,.29);
        this.hiss(5000,.089,.215,now);
        note(f,.41,.21,-.19,0,.003,'triangle');
        note(f*2.012,.26,.123,.23);
        if(hard||special){
          note(f*3.003,.39,.08,.23);
          note(f*1.5,.52,.083,-.45,.055);
        }
        if(e.back)sweep(f/2,f*1.5,.17,.122);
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

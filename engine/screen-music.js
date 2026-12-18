'use strict';
// Titles and results run on wall time, independent of replay and practice speed.
class ScreenMusic {
  constructor(mixer){
    this.mixer=mixer;
    this.buffers=new Map();
    this.request=0;
    this.lossMuted=false;
  }
  load(key){
    if(!this.buffers.has(key)){
      const raw=atob(SCREEN_TRACKS[key]);
      const bytes=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
      this.buffers.set(key,this.mixer.ctx.decodeAudioData(bytes.buffer));
    }
    return this.buffers.get(key);
  }
  prepare(key){
    const {ctx,config}=this.mixer;
    if(ctx&&config.music&&config.sound)this.load(key).catch(()=>this.buffers.delete(key));
  }
  set(key,delay=0){
    if(this.target!==key){
      this.entered=this.mixer.ctx?.currentTime??0;
      this.startAt=this.entered+delay;
    }
    this.target=key;
    this.sync();
  }
  toggleLoss(){
    this.lossMuted=!this.lossMuted;
    if(this.voice&&this.current==='loss'){
      this.voice.level.gain.setTargetAtTime(this.lossMuted?0:1,this.mixer.ctx.currentTime,.015);
    }
  }
  // Start on Burn Vector’s two-beat pickup. The loop wraps into the first
  // chord at full volume and the entrance ramp only runs once.
  static pickup=2*60/144;
  static envelope(param,key,t){
    param.setValueAtTime(0,t);
    if(key==='victory'){
      param.linearRampToValueAtTime(.52,t+.13);
      return;
    }
    const duration=key==='title'?ScreenMusic.pickup:2;
    const volume=key==='title'?.56:.44;
    // Short ramps let a menu change or retry interrupt the fade.
    for(let i=1;i<=80;i++){
      const x=i/80;
      param.linearRampToValueAtTime(volume*x*x*(3-2*x),t+duration*x);
    }
  }
  // Give the procedural themes their own output and clock. A menu selection
  // never starts a Duel, advances a boss or uses the practice speed.
  playBand(key,channel){
    const {ctx,out,config}=this.mixer;
    const gain=ctx.createGain();
    gain.connect(out);
    const Band=BOSSES[channel<0?key:'deadair'].Track;
    const track=new Band({ctx,out:gain,config,active:true,rate:1},0);
    const program=channel<0?null:Band.programs[channel];
    if(program)track.observe('station',{channel});
    if(key==='vesper')track.vesperSolo=false;
    const start=ctx.currentTime;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(.72,start+.28);
    let next=start,i=0;
    const schedule=()=>{
      const now=ctx.currentTime;
      next=Math.max(next,now);
      while(next<now+.12){
        if(program){
          track.stationBeat({channel,step:i%program.steps,verse:Math.floor(i/program.steps)},next);
          next+=program.ticks/120;
        }else{
          track.beatAt(i,next,now);
          next+=track.interval;
        }
        i++;
      }
    };
    schedule();
    const timer=setInterval(schedule,40);
    const stop=time=>{
      clearInterval(timer);
      setTimeout(()=>{track.disconnect();gain.disconnect()},Math.max(0,time-ctx.currentTime)*1000);
    };
    this.voice={gain,source:{stop},start};
  }
  async sync(){
    const {ctx,out,config}=this.mixer;
    const key=ctx&&config.sound&&config.music&&!document.hidden?this.target:null;
    if(this.current===key)return;
    const request=++this.request;
    this.current=key;
    if(this.voice){
      const {gain,source,start}=this.voice,t=ctx.currentTime;
      if(gain.gain.cancelAndHoldAtTime)gain.gain.cancelAndHoldAtTime(t);
      else gain.gain.cancelScheduledValues(t);
      gain.gain.setTargetAtTime(0,t,key?.065:.023);
      source.stop(t<=start?t:t+(key?.44:.16));
      this.voice=null;
    }
    if(!key)return;
    try{
      const channel=['tidal','neon','volt'].indexOf(key);
      if(channel>=0||key==='oni'||key==='vesper')return this.playBand(key,channel);
      const theme=key==='menuLoss'?'loss':key==='menuVictory'?'victory':key;
      const rail=key==='redline'?BOSSES.redline.Track:null;
      const buffer=await (rail?rail.prepare(ctx):this.load(theme));
      if(!buffer)throw Error('Missing audio buffer');
      if(request!==this.request||out!==this.mixer.out)return;
      const source=ctx.createBufferSource(),gain=ctx.createGain(),level=ctx.createGain();
      source.buffer=buffer;
      source.loop=true;
      const t=Math.max(ctx.currentTime,this.startAt);
      if(rail){
        source.loopStart=rail.loopStart;
        source.loopEnd=rail.loopStart+rail.loopLength;
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(.58,t+.22);
      }else ScreenMusic.envelope(gain.gain,theme,t);
      level.gain.value=key==='loss'&&this.lossMuted?0:1;
      source.connect(gain).connect(level).connect(out);
      source.onended=()=>{source.disconnect();gain.disconnect();level.disconnect()};
      const offset=key==='title'?buffer.duration-ScreenMusic.pickup:0;
      source.start(t,offset);
      this.voice={source,gain,level,start:t};
    }catch(error){
      this.buffers.delete(key);
      if(request===this.request)this.current=null;
      console.warn('Screen music unavailable',error);
    }
  }
}

if(typeof module!=='undefined')module.exports=ScreenMusic;

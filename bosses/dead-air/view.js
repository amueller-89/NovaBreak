'use strict';
const leftGlove=new Path2D('M0 0H280L272 398L259 520L328 552V810H0Z');
const rightGlove=new Path2D('M1536 0H1300L1250 489L1168 571V900H1536Z');
const hostBody=new Path2D();
hostBody.rect(0,0,1536,1024);
hostBody.addPath(leftGlove);
hostBody.addPath(rightGlove);

BOSSES.deadair.View=class BroadcastArena extends Arena{
  phaseHint(){return BOSS_TEXT.deadair.jump}
  paint(d){
    if(d.change||d.death||(d.state==='intro'&&!d.phase))return paintBroadcast(this,d);
    super.paint(d);
  }
  event(name,e){
    super.event(name,e);
    if(name==='snap'){
      this.burst(e.x,e.y,'#ffffff',15);
      this.effect('flash',.14,{...e,color:'#fff'});
    }
  }
  sky(d){this.stageSky(d,this.broadcast,'#0705182b')}
  starsLayer(d){
    const c=this.c,s=d.stage;
    for(const [i,x] of SCREENS.entries()){
      const live=s.channel===i,col=PROGRAMS[i].color;
      const g=c.createLinearGradient(0,0,0,504);
      g.addColorStop(0,col);g.addColorStop(1,col+'00');
      const origin=x+(i-1)*142+Math.sin(d.elapsed*2+i)*42;
      c.save();c.globalAlpha=s.snapTicks?.07:live?.64:.13;
      if(d.change)c.globalAlpha*=smooth(Math.abs(d.change.time-1)/.6);
      this.path([[origin-25,0],[origin+25,0],[x+134,500],[x-134,500]],g);
      c.restore();
    }
  }
  enemy(d){
    const c=this.c,{b,stage:s}=d,img=this.deadair;
    if(!img.naturalWidth)return;
    const t=this.time,beat=s.pos%1,snap=smooth(1-s.remaining/.78);
    const color=PROGRAMS[s.channel].color;
    c.save();c.translate(b.x,b.y+21);c.scale(.18,.18);c.translate(-768,-440);
    c.save();c.clip(hostBody,'evenodd');
    if(b.flash)c.filter='brightness(1.9)';
    c.drawImage(img,0,0);c.restore();
    for(const side of [-1,1]){
      const x=side<0?180:1340;
      c.save();
      c.translate(x+side*72,490+Math.sin(t*5+side)*54-(side>0?110*snap:0));
      c.rotate(side*.15*Math.sin(t*4)+.47*snap*side);c.translate(-x,-490);
      c.clip(side<0?leftGlove:rightGlove);
      c.drawImage(img,0,0);c.restore();
    }
    this.glow(755,248,255,color+'45');
    if(s.snapTicks){
      c.save();c.translate(735,276);c.rotate(-.16);
      c.fillStyle='#090d21';c.fillRect(-153,-96,310,191);
      for(let i=-84;i<95;i+=12){c.fillStyle='#00f9ff24';c.fillRect(-153,i,310,4)}
      c.fillStyle='white';c.fillRect(-66,-64,42,128);c.fillRect(24,-64,42,128);
      c.restore();
    }
    c.restore();
    if(d.state==='intro'&&!d.change)return;
    if(s.snapTicks){
      c.fillStyle='#06071b33';c.fillRect(0,0,1280,720);
    }
    for(const [i,x] of SCREENS.entries()){
      const live=s.channel===i&&!s.snapTicks;
      const next=i===s.nextChannel&&s.remaining<1;
      c.save();c.translate(x,TV_HEIGHT[i]);c.rotate((i-1)*.07);
      this.television(i,live,next,beat);
      c.restore();
    }
  }
  television(i,live,next,beat){
    const c=this.c,col=PROGRAMS[i].color,t=this.time;
    if(live||next)this.glow(0,0,106+30*(1-beat),col+(next?'65':'9a'));
    this.path([[-20,-44],[0,-24],[20,-48]],null,col,2);
    this.box(-52,-29,104,58,'#130e28',live?'white':col,0);
    this.box(-48,-24,80,48,live?col:ink,col,0);
    if(live||next){
      this.text(live?BOSS_TEXT.deadair.live:BOSS_TEXT.deadair.next,-8,1,18,live?ink:col,'center',true);
    }else{
      for(let j=0;j<10;j++){
        c.fillStyle=col+'96';
        const h=7+22*Math.abs(Math.sin(t*4+j*.79));
        c.fillRect(-43+j*7,15-h,5,h);
      }
    }
    for(const y of [-12,0,12])this.circle(42,y,3,col);
  }
  shots(d){
    const s=d.stage;
    // Draw live projectiles last so a ghost never hides a threat.
    for(const live of [false,true])for(const a of d.shots){
      if(live!==d.liveShot(a))continue;
      const {x,y,r}=a,col=PROGRAMS[a.channel].color;
      if(!live&&a.age<.12&&Math.abs(x-SCREENS[a.channel])<51&&Math.abs(y-TV_HEIGHT[a.channel])<30)continue;
      if(!live){
        const next=a.channel===s.nextChannel&&s.remaining<1;
        this.circle(x,y,r-1,col+(next?'c0':'7a'),next?2:1.55);
        continue;
      }
      const len=Math.hypot(a.vx,a.vy)||1;
      // Trails identify the station. The live orb itself always cues the defense.
      this.path([[x,y],[x-a.vx/len*26,y-a.vy/len*26]],null,col+'ac',r);
      this.drawOrb(a);
    }
  }
  hud(d){
    super.hud(d);
    const s=d.stage;
    if(s.bar<0||d.state==='won'||d.change)return;
    const live=PROGRAMS[s.channel],next=PROGRAMS[s.nextChannel];
    this.box(332,72,606,38,ink+'f2',live.color);
    this.box(338,76,176,30,s.snapTicks?'#fff':live.color,null,4);
    const labels=BOSS_TEXT.deadair;
    const station=(template,i)=>formatText(template,{number:'0'+(i+1),station:labels.stations[i]});
    this.text(s.snapTicks?labels.snap:station(labels.currentStation,s.channel),428,91,18,ink,'center',true);
    this.text(this.config.hints?BOSS_TEXT.deadair.hint:BOSS_TEXT.deadair.onAir,632,91,15,'#fff','center',true);
    this.text(station(labels.nextStation,s.nextChannel),842,91,16,next.color,'center',true);
    this.box(337,107,600*Math.max(0,1-s.pos/(s.limit?s.limit/live.ticks:live.steps)),3,live.color,null,0);
    if(s.combo>1)this.text(formatText(HUD.chain,{count:s.combo}),1110,92,18,aqua,'center',true,4);
  }
};

'use strict';
// The broadcaster's detached gloves and the train's articulated sections
// have independent pivots in their source sheets.
const leftGlove=new Path2D('M0 0H280L272 398L259 520L328 552V810H0Z');
const rightGlove=new Path2D('M1536 0H1300L1250 489L1168 571V900H1536Z');
const hostBody=new Path2D();
hostBody.rect(0,0,1536,1024);
hostBody.addPath(leftGlove);
hostBody.addPath(rightGlove);
const amber='#ff9f3c';

class ConcertArena extends Arena{
  loadPracticeArt(){
    if(this.redline)return;
    this.redline=sprite('redline');
    this.deadair=sprite('deadair');
    this.crossing=sprite('crossing');
    this.broadcast=sprite('broadcast');
  }
  event(name,e){
    if(name==='counter'&&e.train){
      // The note strip records the result. Keep text and sparks off the next ring.
      this.motion.event(name,e,this.time);
      return;
    }
    super.event(name,e);
    if(name==='snap'){
      this.burst(e.x,e.y,'#ffffff',15);
      this.effect('flash',.14,{...e,color:'#fff'});
    }
  }
  sky(d){
    if(!d.stage)return super.sky(d);
    const c=this.c,s=d.stage,rail=s.rail,img=rail?this.crossing:this.broadcast;
    c.fillStyle=ink;c.fillRect(-24,-24,1330,770);
    if(img.naturalWidth)c.drawImage(img,-19-d.p.x*.013,-21-d.p.y*.012,1336,764);
    c.fillStyle=rail?(d.rhythm?'#080d2a99':'#080d2a50'):'#0705182b';c.fillRect(-20,0,1320,720);
    if(rail){
      if(d.state==='intro'&&!d.phase){
        c.save();c.globalAlpha=smooth(d.intro/.75);
        c.fillStyle='#02051db8';c.fillRect(-20,0,1320,720);
        c.restore();
      }
      const dir=s.dir||1;
      if(!d.rhythm)for(const [x,y,z] of this.stars){
        const px=((x-this.time*(56+141*z)*dir)%1520+1520)%1520-120;
        this.path([[px,y],[px-z*(s.hot?100:20)*dir,y]],null,'#ffd7af54',1);
      }
    }else{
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
    const shade=c.createLinearGradient(0,0,0,720);
    shade.addColorStop(0,'#03051cec');shade.addColorStop(.24,'#05062300');
    shade.addColorStop(.75,'#08072440');shade.addColorStop(1,'#050727f5');
    c.fillStyle=shade;c.fillRect(0,0,1280,720);
  }
  danger(d){
    if(!d.stage)return super.danger(d);
    const s=d.stage,c=this.c;
    if(!s.crossing)return;
    for(const [i,y] of RAILS.entries()){
      const blocked=i!==s.safe;
      const col=blocked?'#ff5362':aqua;
      c.fillStyle=blocked?(s.hot?'#c3052975':'#e1123548'):s.hot?'#00314336':'#00edcf33';
      c.fillRect(-20,y-64,1320,128);
      for(const side of [-1,1]){
        const edge=y+side*62;
        this.path([[-20,edge],[1300,edge]],null,'#040a20',6);
        this.path([[-20,edge],[1300,edge]],null,col+(blocked?'65':'cb'),2);
      }
      if(!s.hot||!blocked){
        for(const x of [70,1210]){
          this.box(x-48,y-15,91,30,ink+'ed',col);
          this.text(blocked?'DANGER':'CLEAR',x,y,16,col,'center',true);
        }
      }
    }
  }
  crossingGuide(d){
    const s=d.stage,{x,y}=d.p;
    const target=RAILS[s.safe],dir=Math.sign(target-y);
    // Keep the lane cue outside the closing rings' hit markers.
    for(const side of [-1,1]){
      const dx=x+side*103;
      if(s.unsafe(d.p)){
        for(let i=0;i<2;i++){
          const cy=target-dir*(15*i+10*(1-s.pos%1));
          const arrow=[[dx-13,cy-dir*9],[dx,cy],[dx+13,cy-dir*9]];
          this.path(arrow,null,ink,10);this.path(arrow,null,aqua,5);
        }
      }
    }
    if(!s.hot){
      for(const x of [180,1100]){
        this.box(x-52,target-5,100,10,ink,aqua);
        this.box(x-49,target-2,94*s.warning,4,aqua,null,2);
      }
    }
  }
  enemy(d){
    if(!d.stage)return super.enemy(d);
    if(d.state==='won')return;
    if(d.stage.rail)this.train(d);else this.host(d);
  }
  train(d){
    if(!this.redline.naturalWidth)return;
    const c=this.c,{stage:s,b}=d,dir=s.dir||1;
    const change=d.change?.time||0;
    // Rush in from the left, brake close to the camera, then fall back
    // above the tracks before the first Crossing becomes playable.
    const opening=d.state==='intro'&&!d.phase;
    const approach=opening?smooth(this.time/1.04):1;
    const close=opening?smooth(d.intro/.65):0;
    const flare=close*smooth((approach-.5)*2);
    const ride=opening?.45*(1-close):d.state==='intro'&&!d.change?0:.45;
    const t=this.time;
    const engine=(x,y,direction,tail=false)=>{
      const scale=tail?.7:1-.36*ride+flare*.5;
      c.save();c.translate(x,y);c.scale(direction*scale,scale);
      if(opening){
        c.rotate(-.045*close*(1-approach));
        c.filter='brightness('+(.22+.78*smooth((approach-.65)/.35))+')';
      }
      for(let j=6;j>=1;j--){
        const dx=-318*j,dy=(tail?0:1-ride)*Math.sin(t*4-j*.85)*26+Math.sin(t*23+j)*2;
        c.save();c.translate(dx,dy);c.rotate((1-ride)*Math.cos(t*4-j*.85)*.065);
        c.drawImage(this.redline,85,609,1366,415,-165,-38,330,100);
        // A single pulse through the train, never a second pattern to read.
        c.fillStyle=s.hot?'#ffd972':'#572235';
        c.globalAlpha*=.28+.72*(1-s.pos%1);
        for(let k=0;k<13;k++)c.fillRect(-119+18.75*k,-14,14.3,10);
        c.restore();
      }
      if(tail){
        c.drawImage(this.redline,85,609,1366,415,-165,-38,330,100);
        this.glow(157,7,78,gold);this.circle(157,7,12,'white');
      }else{
        if(b.flash>0)c.filter='brightness(1.9)';
        c.drawImage(this.redline,206,0,1192,550,-168,-87,348,161);
        c.filter='none';
        const charge=d.change?smooth(change/.7)*(1-smooth((change-1)/.84)):
          d.special?.kind==='redirect'?1-d.special.left/d.special.duration:0;
        if(close){
          const beam=c.createLinearGradient(119,0,660,0);
          beam.addColorStop(0,'#fffbd9e0');beam.addColorStop(.28,'#ffb64c59');beam.addColorStop(1,'#ff9b2900');
          c.save();c.globalAlpha=close;
          this.path([[119,1],[660,-69],[660,77],[119,7]],beam);
          c.restore();
        }
        this.glow(119,4,50+charge*112+flare*70,gold);
        this.path([[82,4],[114,-1],[177+charge*85,5],[114,9]],'#fff9cd');
        this.glow(-157,0,44,s.phase?gold:pink);
      }
      if(!tail)for(let i=0;i<20;i++){
        const f=(t*4+i*.136)%1,x=-107-f*260-(i%3)*120,y=62-f*f*(i%6)*12;
        this.path([[x,y],[x-34*(1-f),y-6]],null,i%2?gold:'#ff6727',2);
      }
      c.restore();
    };
    c.save();
    if(s.hot){
      c.save();
      c.globalAlpha=.6*(1-smooth((s.passage-.72)/.28));
      for(const [i,y] of RAILS.entries()){
        if(i===s.safe)continue;
        const side=i<s.safe?dir:-dir;
        engine(640+side*(s.passage*1830-620),y,side,true);
      }
      c.restore();
    }
    // Punch through the frame, then bring the locomotive back on the new track.
    const exit=smooth((change-.22)/.78),arrival=smooth((change-1)/.81);
    const offset=opening?110*close-1050*(1-approach):d.phase&&d.change?-900*(1-arrival):dir*2850*exit;
    engine(b.x+offset,b.y+28*close+Math.sin(t*26)*(1.5+flare*3),dir);
    c.restore();
  }
  host(d){
    const c=this.c,{b,stage:s}=d,img=this.deadair;
    if(!img.naturalWidth)return;
    const t=this.time,beat=s.pos%1,snap=smooth(1-s.remaining/.78);
    const color=PROGRAMS[s.channel].color;
    const scale=(d.state==='intro'&&!d.change)?.25:.18;
    const signal=d.change?smooth((Math.abs(d.change.time-1)-.08)/.54):1;
    c.save();c.translate(b.x,b.y+21);c.scale(scale,scale*(.02+.98*signal));c.translate(-768,-440);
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
      const col=PROGRAMS[i].color;
      c.save();c.translate(x,TV_HEIGHT[i]);c.rotate((i-1)*.07);
      if(d.change&&Math.abs(d.change.time-1)<.7){
        const power=smooth((Math.abs(d.change.time-1)-.11*i)/.46);
        c.scale(1,.03+.97*power);
        c.fillStyle=col;
        for(let j=0;j<10;j++){
          const shift=Math.sin(j*47+t*35)*(1-power);
          c.fillRect(-57+shift*42,j*6-30,114,4);
        }
        c.globalAlpha=power;
      }
      if(live||next)this.glow(0,0,106+30*(1-beat),col+(next?'65':'9a'));
      this.path([[-20,-44],[0,-24],[20,-48]],null,col,2);
      this.box(-52,-29,104,58,'#130e28',live?'white':col,0);
      this.box(-48,-24,80,48,live?col:ink,col,0);
      if(live||next){
        this.text(live?'LIVE':'NEXT',-8,1,18,live?ink:col,'center',true);
      }else{
        for(let j=0;j<10;j++){
          c.fillStyle=col+'96';
          const h=7+22*Math.abs(Math.sin(t*4+j*.79));
          c.fillRect(-43+j*7,15-h,5,h);
        }
      }
      for(const y of [-12,0,12])this.circle(42,y,3,col);
      c.restore();
    }
  }
  broadcastOrbs(d){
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
  rhythm(d){
    if(!d.stage)return super.rhythm(d);
    const r=d.rhythm,s=d.stage,{x,y}=d.p;
    if(s.crossing&&this.config.hints)this.crossingGuide(d);
    if(!r?.train)return;
    const c=this.c,target=52,lead=2.4*RAIL_COUNT;
    // At most two rings. The next one stays behind the active beat.
    for(let i=Math.min(r.index+1,r.beats.length-1);i>=r.index;i--){
      const left=r.beats[i]-r.time;
      if(left>lead)continue;
      const radius=target+left*340,ready=left<=d.duration.parry/2;
      c.save();c.globalAlpha=clamp((lead-left)*9,0,1)*(i===r.index?1:.6);
      this.parryRing(x,y,radius,ready);
      c.restore();
    }
    if(r.index<r.beats.length){
      const col=r.beats[r.index]-r.time<=d.duration.parry/2?'white':aqua;
      c.save();c.translate(x,y);
      for(let i=0;i<4;i++){
        c.rotate(Math.PI/2);
        this.path([[target,0],[target+13,-7],[target+13,7]],col,ink,1.5);
        this.circle(0,0,target,ink,5,-.35,.35);
        this.circle(0,0,target,col,2.5,-.35,.35);
      }
      c.restore();
    }
  }
  hud(d){
    super.hud(d);
    const s=d.stage;
    if(!s||(s.bar<0&&!s.warmup)||d.state==='won'||d.change)return;
    if(!s.rail){
      const live=PROGRAMS[s.channel],next=PROGRAMS[s.nextChannel];
      this.box(332,72,606,38,ink+'f2',live.color);
      this.box(338,76,176,30,s.snapTicks?'#fff':live.color,null,4);
      this.text(s.snapTicks?'SNAP!':'0'+(s.channel+1)+'   '+live.name,428,91,18,ink,'center',true);
      this.text(this.config.hints?'PARRY CYAN / DODGE RED':'ON AIR',632,91,15,'#fff','center',true);
      this.text('NEXT   0'+(s.nextChannel+1)+'   '+next.name,842,91,16,next.color,'center',true);
      this.box(337,107,600*Math.max(0,1-s.pos/live.steps),3,live.color,null,0);
    }else{
      const moving=s.crossing&&s.unsafe(d.p);
      const label=s.break?(d.special?.kind.toUpperCase()||'OVERPASS'):
        moving?(d.p.y>RAILS[s.safe]?'↑  MOVE UP':'↓  MOVE DOWN'):s.crossing?'ON TRACK':
        s.bar===0&&!s.phase&&s.pos<3?'TAP IN PAIRS':'REDLINE';
      this.box(332,72,606,38,ink+'f2',moving?amber:aqua);
      this.text(label,410,91,17,moving?amber:aqua,'center',true);
      if(s.warmup)this.text('CROSSING   '+s.warmup+' / '+OPENING_TRACKS.length+'     STAY ON CYAN',702,91,17,'white','center',true);
      else if(s.break)this.text('DODGE   /   PARRY THE FANS',702,91,17,'white','center',true);
      else{
        const pos=s.pos-3;
        for(let i=0;i<TAPS.length;i++){
          const x=503+i*24,result=s.results[i];
          if(TAPS[i]==='-'){this.circle(x,91,2.7,'#7384ab');continue}
          const col=result==='miss'?pink:accents[result]||pendingParry;
          this.box(x-10,79,18,23,col,Math.abs(pos-i)<.25?'white':null,3);
          this.text(result==='miss'?'×':this.touch?'P':'J',x,91,15,ink,'center',true);
        }
        const marker=503+24*clamp(pos,-.6,17.4);
        this.path([[marker-6,109],[marker,102],[marker+6,109]],'white');
      }
    }
    if(s.combo>1&&(!s.rail||!d.shots.some(a=>a.dodge)))this.text(s.combo+'  CHAIN',1110,92,18,aqua,'center',true,4);
  }
}

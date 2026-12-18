'use strict';
const amber='#ff9f3c';

BOSSES.redline.View=class RedlineArena extends Arena{
  constructor(art){
    super(art);
    this.railMotion=new RedlineMotion(this);
  }
  phaseHint(d){
    const text=BOSS_TEXT.redline;
    if(d.pattern?.profile.phases[1].id==='redline-switchback')return this.touch?text.switchTouch:text.switchHint;
    return this.touch?text.phaseTouch:text.jump;
  }
  paint(d){
    if(d.change||d.death||(d.state==='intro'&&!d.phase))return this.railMotion.paint(d);
    super.paint(d);
  }
  event(name,e){
    if(name==='railWreck'){
      this.effects=[];
      this.shake=8;
    }
    if(name==='railLanding')this.shake=17;
    if(name==='railBrake'||name==='railSnap'||name==='railCrash'||name==='railRupture')this.shake=9;
    if(name==='shatter'&&e.train)this.railMotion.impact=this.time;
    if(name==='counter'&&e.train){
      // The note strip records the result. Keep text and sparks off the next ring.
      this.motion.event(name,e,this.time);
      return;
    }
    super.event(name,e);
  }
  sky(d){this.stageSky(d,this.crossing,d.rhythm?'#080d2a99':'#080d2a50')}
  starsLayer(d){
    const s=d.stage;
    const dir=s.dir||1;
    if(!d.rhythm)for(const [x,y,z] of this.stars){
      const px=((x-this.time*(56+141*z)*dir)%1520+1520)%1520-120;
      this.path([[px,y],[px-z*(s.hot?100:20)*dir,y]],null,'#ffd7af54',1);
    }
  }
  danger(d){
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
      if(!blocked&&s.tick-s.switchTick<32){
        c.save();c.globalAlpha=1-(s.tick-s.switchTick)/32;
        for(const side of [-1,1]){
          const edge=y+side*59;
          this.path([[-20,edge],[1300,edge]],null,'#dcfffb',5);
        }
        c.restore();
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
    if(!this.redline.naturalWidth)return;
    const c=this.c,{stage:s,b}=d,dir=s.dir||1;
    const ride=d.state==='intro'?0:.45;
    const t=this.time;
    const engine=(x,y,direction,tail=false)=>{
      const scale=tail?.7:1-.36*ride;
      c.save();c.translate(x,y);c.scale(direction*scale,scale);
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
        const charge=d.special?.kind==='redirect'?1-d.special.left/d.special.duration:0;
        this.glow(119,4,50+charge*112,gold);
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
    engine(b.x,b.y+Math.sin(t*26)*1.5,dir);
    c.restore();
  }
  rhythm(d){
    const r=d.rhythm,s=d.stage,{x,y}=d.p;
    if(s.crossing&&this.config.hints)this.crossingGuide(d);
    if(!r?.train)return;
    const c=this.c,target=52,lead=2.4*RAIL_COUNT;
    // At most two rings. The next one stays behind the active beat.
    for(let i=Math.min(r.index+1,r.beats.length-1);i>=r.index;i--){
      const left=r.beats[i]-r.time;
      if(left>lead)continue;
      const redirect=r.slots?.[i].key==='K';
      const radius=target+left*340,ready=left<=d.duration[redirect?'redirect':'parry']/2;
      c.save();c.globalAlpha=clamp((lead-left)*9,0,1)*(i===r.index?1:.6);
      if(redirect){
        this.circle(x,y,radius,gold+'33',18);
        this.circle(x,y,radius,ink,9);
        this.circle(x,y,radius,gold,6);
        this.circle(x,y,radius,ready?'white':'#fff4c0',ready?4:1.6);
        for(const side of [-1,1]){
          const end=x+side*radius,base=end+side*13;
          const arrow=[[base,y-15],[end,y],[base,y+15]];
          this.path(arrow,null,ink,9);this.path(arrow,null,ready?'white':gold,5);
        }
      }else this.parryRing(x,y,radius,ready);
      c.restore();
    }
    if(r.index<r.beats.length){
      const action=s.prompt(d);
      const col=r.beats[r.index]-r.time<=d.duration[action]/2?'white':accents[action];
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
  active(d,name){
    return d.stage.prompt(d)===name||(name==='roll'&&d.stage.crossing&&d.stage.unsafe(d.p));
  }
  hud(d){
    super.hud(d);
    const s=d.stage;
    if((s.bar<0&&!s.warmup)||d.state==='won'||d.change||d.death)return;
    const moving=s.crossing&&s.unsafe(d.p);
    const label=s.break?(HUD.actions[d.special?.kind]||BOSS_TEXT.redline.overpass):
      moving?(d.p.y>RAILS[s.safe]?BOSS_TEXT.redline.up:BOSS_TEXT.redline.down):s.crossing?BOSS_TEXT.redline.safe:
      s.bar===0&&!s.phase&&s.pos<(s.tapStart??3)?BOSS_TEXT.redline.pairs:d.definition.name.toUpperCase();
    this.box(332,72,606,38,ink+'f2',moving?amber:aqua);
    this.text(label,410,91,17,moving?amber:aqua,'center',true);
    if(s.warmup)this.text(formatText(BOSS_TEXT.redline.crossing,{number:s.warmup,total:OPENING_TRACKS.length}),702,91,17,'white','center',true);
    else if(s.break)this.text(BOSS_TEXT.redline.fans,702,91,17,'white','center',true);
    else{
      const pos=s.pos-(s.tapStart??3),taps=s.patternTaps??TAPS;
      for(let i=0;i<taps.length;i++){
        const x=503+i*Math.min(24,414/(taps.length-1)),result=s.results[i];
        if(taps[i]==='-'){this.circle(x,91,2.7,'#7384ab');continue}
        const k=taps[i]==='K',col=result==='miss'?pink:accents[result]||(k?gold:pendingParry);
        this.box(x-10,79,18,23,col,Math.abs(pos-i)<.25?'white':null,3);
        const key=k?(this.touch?HUD.ring.touchRedirect:HUD.ring.redirect):(this.touch?HUD.ring.touchParry:HUD.ring.parry);
        this.text(result==='miss'?HUD.ring.miss:key,x,91,15,ink,'center',true);
      }
      const marker=503+Math.min(24,414/(taps.length-1))*clamp(pos,-.6,taps.length-.6);
      this.path([[marker-6,109],[marker,102],[marker+6,109]],'white');
    }
    if(s.combo>1&&!d.shots.some(a=>a.dodge))this.text(formatText(HUD.chain,{count:s.combo}),1110,92,18,aqua,'center',true,4);
  }
};

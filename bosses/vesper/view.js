'use strict';
const vesperRepeating=d=>d.phase&&d.rhythm?.time>=VESPER_REPEAT_REST;
// The forewings give the upbeat. The hindwings follow and settle on count one.
function vesperFocus(t,rise=.148,hold=.26){
  if(t<=0||t>=VESPER_CALL)return 0;
  return easePose(t/rise)*(1-easePose((t-hold)/(VESPER_CALL-hold)));
}
// Reveal each Echo's Rings and prompts only when its two-count breath begins.
function vesperLimit(d){
  const r=d.rhythm;
  if(r.time<VESPER_REST)return 0;
  return vesperRepeating(d)?r.slots.length:r.melody.length;
}
const mothWing=new Path2D('M0 0H613L672 208L731 244L786 302L727 389L710 483L692 941H0Z');
const mothBody=new Path2D();
mothBody.rect(0,0,1672,941);
mothBody.addPath(mothWing);
mothBody.addPath(mothWing,new DOMMatrix([-1,0,0,1,1672,0]));
const mothHead=new Path2D('M600 0H1072V207L924 219L857 284L815 284L748 219L600 207Z');
const mothTorso=new Path2D();
mothTorso.rect(0,0,1672,941);
mothTorso.addPath(mothHead);

BOSSES.vesper.View=class VesperArena extends Arena{
  event(name,e){
    if(name==='crack'){
      const {x,y}=e;
      this.burst(x,y,aqua,28);
      this.effect('text',1.25,{label:BOSS_TEXT.vesper.break,x,y:y+146,color:aqua});
    }
    super.event(name,e);
  }
  sky(d){
    this.starfield(d,this.observatory,d.phase?'#24052255':'#09042122');
  }
  starsLayer(d){
    if(d.rhythm){
      const t=d.rhythm.time;
      const eclipse=easePose(t/.36)*(1-easePose((t-VESPER_ECHO+.2)/.48));
      this.glow(640,165,310,'#03031c'+Math.round(244*eclipse).toString(16).padStart(2,'0'));
    }
    for(const [x,y,r] of this.stars){
      const px=x+Math.sin(y+this.time)*24,py=(y+this.time*18*(r+1))%720;
      this.path([[px,py-3*r],[px+r,py],[px-r,py+3*r],[px-r,py]],'#aafff985');
    }
  }
  enemy(d){
    const c=this.c,b=d.b,r=d.rhythm,img=this.vesper;
    if(!img.naturalWidth)return;
    const t=r?.time||0,focus=vesperFocus(t);
    const echo=vesperRepeating(d)?VESPER_REPEAT:VESPER_ECHO;
    const fold=easePose((t-echo+VESPER_BREATH)/.28)*(1-easePose((t-echo+.13)/.19));
    const entry=d.state==='intro'&&!d.change?easePose(d.intro/1.7):0;
    c.save();c.translate(b.x,b.y+14+fold*9-entry*100+focus*5);
    this.glow(0,0,194,d.phase?'#f055994d':'#92ffe538');
    c.scale(.277,.277);c.translate(-836,-350);
    for(const side of [-1,1]){
      c.save();
      if(side===1){c.translate(1672,0);c.scale(-1,1)}
      const goldWing=side===d.goldSide;
      const open=1-.73*fold-.11*focus;
      const col=goldWing?gold:aqua;
      let pulse=goldWing&&d.special?.volley&&d.special.kind==='redirect'?1-d.special.left/d.special.duration:0;
      if(r)r.slots.forEach(({i,key},j)=>{
        if((key==='K')!==goldWing)return;
        const age=t-(t>=VESPER_ECHO?r.beats[j]:VESPER_CALL+i*VESPER_STEP);
        if(age>=0)pulse=Math.max(pulse,1-age/.23);
      });
      const hover=.067*Math.sin(this.time*3.6)*(1-focus)+pulse*.06;
      if(focus){
        c.save();c.translate(785,305);
        c.rotate(hover+.065*vesperFocus(t,.228,.255));
        c.scale(1-.17*vesperFocus(t,.237,.259),1);c.translate(-785,-305);
        c.clip(mothWing);c.clip(vesperHind);c.drawImage(img,0,0);c.restore();
      }
      c.translate(785,305);
      c.rotate(hover+fold*.23+focus*.305);
      c.scale(open,1-.19*focus);c.translate(-785,-305);
      c.save();c.clip(mothWing);
      if(focus)c.clip(vesperFore);
      c.drawImage(img,0,0);c.restore();
      this.glow(430,231,140+185*pulse,col+(pulse>.1?'e6':'66'));
      this.circle(430,231,65+30*pulse,col,16);
      if(goldWing)this.circle(430,231,60,'#ffb023');
      this.circle(430,231,19+pulse*45,'#fff6dc');
      if(pulse>0){
        c.save();c.globalAlpha=pulse;
        this.path([[170,231],[415,215],[430,106],[450,215],[690,231],[450,247],[430,354],[415,247]],'#fff');
        c.restore();
      }
      if(d.lensBreak===side){
        this.circle(430,231,78,'#0e163bce');
        for(let i=0;i<5;i++){
          c.save();c.translate(430,231);c.rotate(i*TAU/5);
          this.path([[0,0],[32,-12],[44,6],[91,-5]],null,aqua,7);c.restore();
        }
      }
      c.restore();
    }
    c.save();c.clip(mothBody,'evenodd');
    if(b.flash>0)c.filter='brightness(1.9)';
    if(focus){
      const nod=.23*focus;
      c.save();c.clip(mothTorso,'evenodd');c.drawImage(img,0,0);c.restore();
      c.translate(836,276);c.scale(1-.15*nod,1-.225*nod);c.translate(-836,-276+11*nod);
      c.clip(mothHead);
    }
    c.drawImage(img,0,0);c.restore();
    this.glow(836,350,b.flash>0?215:112,b.flash>0?'#ffffff':'#ff5386aa');
    c.restore();
  }
  melody(d){
    const r=d.rhythm;
    const listen=r.time<VESPER_REST,second=vesperRepeating(d);
    const start=listen?VESPER_CALL:second?VESPER_REPEAT:VESPER_ECHO;
    const ready=!listen&&r.time<start;
    const cursor=(r.time-start)/VESPER_STEP;
    const echo=d.phase?(second?BOSS_TEXT.vesper.secondEcho:BOSS_TEXT.vesper.firstEcho):BOSS_TEXT.vesper.echo;
    const label=r.index===r.beats.length?(d.cleanEcho?BOSS_TEXT.vesper.clear:BOSS_TEXT.vesper.miss):listen?BOSS_TEXT.vesper.listen:ready?BOSS_TEXT.vesper.ready:echo;
    this.box(366,71,544,41,ink+'f2',listen?purple:aqua);
    this.text(label,440,92,20,listen?purple:aqua,'center',true);
    for(let i=0;i<8;i++){
      const x=537+48*i;
      const j=r.melody.findIndex(n=>n.i===i);
      if(j<0||j>=r.call){this.circle(x,91,3,'#66749b');continue}
      const key=r.melody[j].key,done=r.results[j+(second?r.melody.length:0)];
      const color=done?(done==='miss'?pink:aqua):key==='K'?gold:pendingParry;
      if(key==='K')this.path([[x-17,91],[x,76],[x+17,91],[x,106]],color);
      else this.circle(x,91,13,color);
      const note=key==='K'?(this.touch?HUD.ring.touchRedirect:HUD.ring.redirect):
        (this.touch?HUD.ring.touchParry:HUD.ring.parry);
      this.text(done==='miss'?HUD.ring.miss:note,x,92,17,ink,'center',true);
    }
    const marker=537+48*clamp(cursor,-2,7.6);
    this.path([[marker-6,109],[marker,102],[marker+6,109]],'#fff');
  }
  rhythm(d){
    const r=d.rhythm;
    if(!r)return;
    const limit=vesperLimit(d);
    this.rings(d,limit,4*30/132);
    const bar=d.mode==='standard'?this.config.standardDuetBar:this.config.vesperDuetBar!==false;
    if(d.practice&&developer?bar:d.mode!=='standard')this.melody(d);
    const next=r.index<limit&&r.slots[r.index];
    if(next&&r.beats[r.index]-r.time<.54&&this.config.hints){
      const redirect=next.key==='K',col=redirect?gold:aqua;
      const x=clamp(d.p.x,94,1186);
      this.box(x-76,d.p.y-109,146,26,ink,col);
      this.text(this.promptLabel(redirect?'redirect':'parry'),x,d.p.y-96,16,col,'center',true);
    }
  }
  active(d,name){
    const key=name==='parry'?'J':name==='redirect'?'K':null;
    const r=d.rhythm;
    return d.special?.kind===name||(r&&r.index<vesperLimit(d)&&key&&key===r.slots[r.index]?.key);
  }
  shots(d){
    for(const a of d.shots){
      if(a.scale){
        const {x,y}=a;
        this.path([[x,y-14],[x+8,y-3],[x,y+13],[x-8,y-3]],'#00bacf','#e3ffff',2);
        this.path([[x,y-9],[x+5,y-3],[x,y+8]],aqua);
        continue;
      }
      this.drawOrb(a);
    }
  }
  paint(d){
    if(d.change||d.death||(!d.phase&&d.state==='intro'))return vesperScene(this,d);
    super.paint(d);
  }
};

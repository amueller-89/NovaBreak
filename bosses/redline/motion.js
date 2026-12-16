'use strict';
// Local engine coordinates match the combat sprite. Break along the coupling,
// cab seam, wheel assembly and jaw so all four pieces start on the same frame.
const railPanels=[
  ['M-170 -90H-42L-65 -43L-58 -19L-74 7L-64 78H-170Z',-244,-105,-2.8],
  ['M-42 -90H186V-10L96 -16L66 -5L50 12L17 16L-19 8L-71 28L-74 7L-58 -19L-65 -43Z',75,-258,1.9],
  ['M-71 28L-19 8L17 16L50 12L43 46L55 78H-64Z',-108,166,4.7],
  ['M50 12L66 -5L96 -16L186 -10V78H55L43 46Z',255,32,-1.7]
].map(([path,vx,vy,spin])=>({mask:new Path2D(path),vx,vy,spin}));

class RedlineMotion{
  constructor(arena){
    this.a=arena;
    this.c=arena.c;
  }
  paint(d){
    const {a,c}=this,q=d.change||d.death,dir=q?.dir||1;
    const after=d.state==='won'?a.time-this.impact:0;
    const t=q?q.time+after:d.entryTime;
    const release=d.death?1-smooth(after):d.phase?smooth(d.intro/.68):1;
    const zoom=q?smooth(t/.62)*release:smooth((t-.8)/1.3)*smooth(d.intro/.9);
    c.save();
    if(a.config.shake&&a.shake)c.translate((Math.random()-.5)*a.shake,(Math.random()-.5)*a.shake);
    c.save();
    c.translate(640,360);c.scale(1+zoom*.18,1+zoom*.18);c.translate(-640,-360);
    a.sky(d);
    c.fillStyle='#06051b';c.globalAlpha=q ? .38*zoom : .55*(1-smooth((t-.98)/1.45));
    c.fillRect(-24,-24,1328,768);
    c.restore();
    // Mirror the action around center. The train keeps its facing through
    // the impact even when phaseStart replaces the old encounter.
    c.save();c.translate(640,0);c.scale(dir,1);c.translate(-640,0);
    if(q)this.skid(d,q,t);
    else this.entrance(t);
    c.restore();
    a.fx(false);
    const reveal=d.death?1-smooth(t/.36)+smooth((after-.34)/.58):q?1-zoom:smooth((t-3.98)/.44);
    c.save();
    if(reveal>0){c.globalAlpha=reveal;a.player(d)}
    c.restore();
    c.save();
    c.globalAlpha=d.change?Math.max(reveal,smooth((t-1.68)/.22)):reveal;
    if(c.globalAlpha>0)a.hud(d);
    c.restore();
    c.restore();
    if(!d.death)this.plate(t,!!q);
    const flash=q?a.white:Math.max(0,1-Math.abs(t-RAIL_TITLE)/.115)*.58;
    if(flash>0){
      c.save();c.globalAlpha=flash;c.fillStyle='#fff4c9';c.fillRect(0,0,1280,720);c.restore();
    }
  }
  track(y,scale,travel,alpha){
    if(alpha<=0)return;
    const {c,a}=this;
    c.save();c.globalAlpha=alpha;c.translate(0,y);c.scale(scale,scale);
    c.fillStyle='#101327';c.fillRect(-30,0,1360/scale,22);
    c.fillStyle='#454360';c.fillRect(-30,2,1360/scale,4);
    c.fillStyle='#ffae69';c.fillRect(-30,0,1360/scale,1.6);
    c.fillStyle='#040923';c.fillRect(-30,12,1360/scale,8);
    for(let i=-1;i<1340/scale/86+1;i++){
      const x=i*86-travel%86;
      a.path([[x,6],[x+36,6],[x+28,17],[x-8,17]],'#393954');
      a.path([[x+2,7],[x+22,7],[x+19,10],[x-1,10]],'#ff6c36');
      a.circle(x+26,11,2,'#787595');
    }
    c.restore();
  }
  // Birth times are evenly spaced. Positions are analytical so pause,
  // frame advance and the nameplate hold never resample the shower.
  sparks(x,y,t,duration,strength){
    if(t<0||t>duration+.56)return;
    const {a,c}=this;
    c.save();
    if(t<duration)a.glow(x,y,42*strength,'#ff9123c0');
    for(let i=Math.max(0,Math.ceil((t-.56)*145));i<=Math.min(t,duration)*145;i++){
      const u=t-i/145,vx=-(180+i*137%730)*strength,vy=-(i*271%645-107)*strength;
      const px=x+vx*u,py=y+vy*u+735*u*u;
      c.globalAlpha=1-u/.56;
      a.path([[px,py],[px+vx*.037,py+(vy+1470*u)*.037]],null,i%3?'#ff8b23':'#fff6b0',i%4?2:4);
    }
    c.restore();
  }
  light(x,y,power){
    const {a,c}=this;
    c.save();c.translate(x,y);
    if(power>0){
      const beam=c.createLinearGradient(0,0,580,0);
      beam.addColorStop(0,'#fffdda');beam.addColorStop(.24,'#ffb74778');beam.addColorStop(1,'#ff8b1a00');
      c.globalAlpha=power;
      a.path([[0,-2],[580,-90],[580,90],[0,2]],beam);
      a.path([[-122,0],[0,-3],[370,0],[0,3]],'#fffcd0');
    }
    c.globalAlpha=1;
    a.glow(0,0,46+power*45,'#ffbb36d4');
    a.path([[-30,0],[0,-4],[56,0],[0,4]],'#fffde1');
    c.restore();
  }
  car(x,y,scale,angle){
    const {c,a}=this;
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
    c.drawImage(a.redline,85,609,1366,415,-165,-38,330,100);
    c.restore();
  }
  entrance(t){
    const {a,c}=this;
    const rush=smooth((t-.92)/1.23),pull=smooth((t-3.56)/.94);
    const speed=smooth((t-1.04)/.67)*(1-smooth((t-1.87)/.28));
    const hold=clamp(t-RAIL_TITLE,0,.42),motion=t-hold;
    const x=185+510*rush-55*pull,scale=.24+2.03*rush-1.432*pull;
    const rail=431-54*rush-154*pull;
    const y=rail-67*scale;
    // The light cuts through first. The carriages follow the engine up
    // from the skyline and compress under braking.
    const beacon=smooth((t-.15)/.52)*(1-smooth((t-1.2)/.4));
    if(beacon){
      c.save();c.globalAlpha=beacon;
      a.glow(x+30,415,130,'#ff802bbe');
      a.path([[x-180,415],[x+30,411],[x+320,415],[x+30,419]],'#fff2a3');
      c.restore();
    }
    if(!a.redline.naturalWidth)return;
    if(speed)for(let i=0;i<36;i++){
      const px=1440-((t*1620+i*311)%1740),py=60+i*197%410;
      c.save();c.globalAlpha=speed*.45;
      a.path([[px,py],[px-85-i%7*39,py]],null,i%4?'#ffac67':'white',1+i%3);c.restore();
    }
    this.track(rail,Math.max(.7,scale*.78),motion*510,smooth((t-1.07)/.65)*(1-pull));
    c.save();
    c.globalAlpha=smooth((t-.66)/.48);
    for(let j=5;j>=1;j--)this.car(x-j*scale*(318+14*speed),rail-57*scale,scale,0);
    c.save();c.translate(x,y);c.scale(scale,scale);
    if(t<1.98)c.filter='brightness('+(.18+.82*smooth((t-1.31)/.67))+')';
    c.drawImage(a.redline,206,0,1192,550,-168,-87,348,161);
    c.filter='none';
    this.light(109,9,smooth((t-.48)/.7)*(1-pull));
    c.restore();c.restore();
    this.sparks(x-118*scale,rail,motion-1.77,.68,1.45);
    this.sparks(x,rail,motion-1.86,.52,1);
  }
  plate(t,phase){
    const {a,c}=this;
    const start=phase?2.27:RAIL_TITLE,end=phase?2.91:3.56;
    const enter=smooth((t-start+.17)/.17),leave=smooth((t-end)/.25);
    if(!enter||leave===1)return;
    const w=phase?328:274;
    c.save();c.globalAlpha=enter*(1-leave);
    c.translate(640-1050*(1-enter)+1050*leave,511);
    c.rotate(-.048);
    // Ivory pinstripes and red enamel echo the locomotive livery.
    for(const side of [-1,1]){
      c.save();c.scale(side,side);
      a.path([[w-25,-48],[w+278,-48],[w+27,-26],[w+197,-26],[w-18,24]],'#ff3c23');
      a.path([[w-9,-42],[w+175,-42],[w-5,-34]],'#fff0bf');
      for(let j=0;j<3;j++)a.box(w+5+j*18,-19,10,57,j?'#ff5b27':gold,null,21);
      c.restore();
    }
    a.box(-w-20,-51,w*2,117,'#730c21',null,40);
    a.box(-w-20,-58,w*2,112,'#140c22','#ffe791',40);
    a.box(-w-14,-52,w*2-12,94,'#ce201b',null,35);
    a.box(-w-14,-44,w*2-12,80,'#290d25',null,31);
    const metal=c.createLinearGradient(0,-38,0,30);
    for(const [at,color] of [[0,'#fff'],[.48,'#fff8d7'],[.5,'#ffad65'],[1,'#fff3d8']])metal.addColorStop(at,color);
    const label=BOSSES.redline.plate(phase),size=phase?84:103;
    a.text(label,0,5,size,'#ab1725','center',true,8);
    a.text(label,0,-1,size,metal,'center',true);
    a.box(-141,-86,268,31,ink,gold,14);
    a.text(phase?BOSS_TEXT.redline.phase:BOSSES.redline.title.toUpperCase(),0,-70,18,gold,'center',true);
    if(!phase)a.nameSubtitle(BOSS_TEXT.redline.subtitle,90);
    const glint=-w+2*w*smooth((t-start)/.63);
    a.glow(glint,54,34,'#fff495');a.path([[glint-92,54],[glint,51],[glint+92,54],[glint,57]],'white');
    c.restore();
    c.save();c.globalAlpha=enter*(1-leave);
    const hint=phase?(a.touch?BOSS_TEXT.redline.phaseTouch:BOSS_TEXT.redline.phaseHint):
      a.touch?BOSS_TEXT.redline.introTouch:BOSS_TEXT.redline.intro;
    a.text(hint,640,phase?626:642,21,aqua,'center',false,7);
    c.restore();
  }
  skid(d,q,t){
    const {c,a}=this,dead=!!d.death;
    const approach=smooth(t/.65),pull=dead?0:smooth((t-2.65)/.75);
    const grip=dead?0:smooth((t-2.27)/.54);
    const age=t-RAIL_BREAKUP;
    const x0=640+q.dir*(q.x-640);
    const x=x0+(680-x0)*approach+108*grip-148*pull;
    // Follow the cab upwards as the last wheel leaves the rail.
    const follow=dead?smooth((t-1.12)/.45)*(1-smooth((t-1.8)/.6)):0;
    const rail=q.y+56+(400-q.y-56)*approach-177*pull+74*follow;
    const scale=.838+.642*(approach-pull)-.19*follow;
    const lift=smooth((t-.18)/.77);
    const land=dead?0:clamp((t-1.28)/.62,0,1);
    const bounce=dead?0:Math.sin(Math.PI*clamp((t-1.9)/.26,0,1));
    const tilt=-.64*lift*(1-land*land)-.065*bounce;
    const slip=clamp(t-1.06,0,.25);
    const angle=tilt-(dead?slip*slip*2.7:0);
    // Rotate around the rear wheel contact patch until the coupling shears.
    const pivot=x-118*scale;
    const air=dead?Math.max(0,t-1.31):0;
    const flight=dead?Math.max(0,t-1.65):0;
    const deck=rail+flight*flight*515;
    this.track(deck,scale,410*t+grip*220,approach*(1-pull)*(1-smooth(flight/.82)));
    if(!a.redline.naturalWidth)return;
    for(let i=5;i>=1;i--){
      const u=dead?Math.max(0,t-1.31-(i-1)*.18):0;
      const carX=x-318*i*scale+u*(i%2?124:246);
      const carY=rail-57*scale+u*(470*u-285)+Math.sin(i*2+t*19)*lift*(1-land)*5;
      this.car(carX,carY,scale,(i%2?-.95:1.32)*u*u);
    }
    const ex=pivot+scale*(118*Math.cos(angle)+67*Math.sin(angle))+air*241;
    const ey=rail+scale*(118*Math.sin(angle)-67*Math.cos(angle))+air*(280*air-164);
    const spin=angle-air*(1.35+1.24*air);
    if(dead){
      this.blast(pivot-96,rail-87,t-1.31,.68);
      this.blast(277,385,t-1.65,.85);
      this.blast(ex,ey,t-2.04,.72);
    }
    this.sparks(pivot,rail,t-.18,dead?1.13:1.72,1.3);
    if(dead&&t>2.04){
      // Split the shell while still tumbling. The final blast accelerates
      // the fragments outwards while gravity draws them below the viaduct.
      const u=t-2.04+Math.max(0,age)*1.62;
      for(const part of railPanels){
        c.save();c.translate(ex+part.vx*u,ey+part.vy*u);c.rotate(spin+u*part.spin);
        c.scale(scale,scale);c.clip(part.mask);
        c.drawImage(a.redline,206,0,1192,550,-168,-87,348,161);
        c.restore();
      }
    }else{
      c.save();c.translate(ex,ey);c.rotate(spin);c.scale(scale,scale);
      if(t<.09)c.filter='brightness(1.95)';
      c.drawImage(a.redline,206,0,1192,550,-168,-87,348,161);
      c.filter='none';
      this.light(109,9,dead?0:smooth((t-1.9)/.3)*(1-pull));
      c.restore();
    }
    if(dead){
      this.blast(806,346,age,1.8);
    }else{
      this.sparks(x,rail,t-1.9,.45,1.55);
      this.sparks(pivot,rail,t-2.27,.56,1.54);
    }
  }
  blast(x,y,t,k){
    if(t<0||t>1.16)return;
    const {a,c}=this;
    const f=smooth(t/.24),heat=1-smooth((t-.1)/.4);
    c.save();c.translate(x,y);c.scale(k,k);
    c.globalAlpha=1-smooth((t-.52)/.64);
    // Inked plumes separate and cool from white through amber to charcoal.
    for(let j=0;j<14;j++){
      const angle=j*2.4,r=(23+j*7%58)*(f+t*.85);
      const px=r*Math.cos(angle),py=r*Math.sin(angle)-78*t*t;
      const size=(21+j*31%29)*(f+t*.48);
      a.circle(px,py,size+3,'#181324');
      a.circle(px,py,size,heat>.4?'#b32b17':'#3e2d40');
      a.circle(px,py-size*.32,size*.66,heat>.4?'#ff7b18':'#675065');
    }
    if(heat>0){
      a.glow(0,0,230*heat,'#ff6304');
      for(let j=0;j<13;j++){
        c.rotate(TAU/13);
        const r=(95+j*31%78)*heat;
        a.path([[0,-34],[r,0],[0,34]],j%3?'#fff3af':'#ffaf25');
      }
      a.circle(0,0,48*heat,'white');
      a.circle(0,0,32+144*f,'#ffcb71',5*heat);
    }
    for(let i=0;i<58;i++){
      const speed=92+i*47%410,vx=speed*Math.cos(i*2.4),vy=speed*Math.sin(i*2.4)-97;
      const px=vx*t,py=vy*t+299*t*t;
      a.path([[px,py],[px+vx*.052,py+(vy+598*t)*.052]],null,i%4?'#ffc249':'#fff7b2',i%3?2:4);
    }
    c.restore();
  }
}

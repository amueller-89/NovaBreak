'use strict';
BOSSES.oni.View=class OniArena extends Arena{
  static hitBrightness=2;
  event(name,e){
    const {x,y}=e;
    switch(name){
      case 'oniShort':
        this.effects=[];
        this.shake=9;
        this.burst(x,y,aqua,28);
        break;
      case 'oniBlast':this.shake=5;break;
      case 'intro':
        if(e.recovered){
          this.shake=13;
          this.burst(640,232,pink,42);
        }
        break;
    }
    super.event(name,e);
  }
  detonation(e){
    if(e.reactor)this.effect('detonation',1.08,{x:e.x,y:e.y});
  }
  drawDetonation(x,y,t){oniDetonation(this,x,y,t)}
  advance(dt,d){
    if(!d.phase&&d.state==='intro'){
      const t=d.entryTime;
      if(t>=ONI_SLAM&&t<ONI_SLAM+ONI_HOLD)return;
    }
    super.advance(dt,d);
  }
  sky(d){
    const draw=()=>this.starfield(d,this.bg,d.phase?'#22082983':'#050c2555');
    if(d.state!=='intro'||d.phase)return draw();
    const c=this.c;
    const zoom=1+.38*easePose((d.intro-.16)/.87);
    c.save();c.translate(640,265);c.scale(zoom,zoom);c.translate(-640,-265);
    draw();c.restore();
    oniBackdrop(this,d);
  }
  castPose(d,focus,pulse,pose,image){
    const c=this.c;
    c.save();
    c.translate(-142,-100);c.scale(284/1312,261/1199);
    // Clip out both arms before drawing the moving joints.
    c.clip(pose?oniArmor:bossTorso,'evenodd');
    c.drawImage(image,0,0);
    c.restore();
    if(pose){
      c.save();
      this.path([[-14,-54],[14,-54],[12,-26],[-12,-26]],'#24142e');
      c.translate(-142,-100+pose.bow);c.scale(284/1312,261/1199);
      c.clip(oniMask);c.drawImage(image,0,0);
      c.restore();
    }
    for(const side of [-1,1]){
      const angle=pose?pose.arm(side):focus*(.91-.12*pulse);
      const palmX=77+24*Math.cos(angle)-68*Math.sin(angle);
      const palmY=68*Math.cos(angle)+24*Math.sin(angle);
      c.save();
      c.scale(-side,1);
      this.circle(-77,0,12,'#201334');
      c.translate(-77,0);c.rotate(-angle);c.translate(77,0);
      c.translate(-142,-100);c.scale(284/1312,261/1199);
      c.clip(gauntlet);
      c.drawImage(image,0,0);
      c.restore();
      const x=side*palmX;
      this.glow(x,palmY,23+focus*14,(d.rhythm?aqua:pink)+'c0');
      this.circle(x,palmY,6+focus*4,d.rhythm?'#d4fffc':'#ffb3a5');
      if(pose)continue;
      c.save();c.globalAlpha=focus;
      for(let i=0;i<5;i++){
        const f=(d.rhythm.time*1.95+i/5)%1;
        const arc=Math.sin(f*Math.PI);
        this.circle(x*(1-f)-side*arc*9,palmY*(1-f),1.2+arc*1.7,'#fff6ee');
      }
      c.restore();
    }
    if(pose){
      const y=-45+pose.bow;
      c.save();c.globalAlpha=pose.eyes;
      for(const side of [-1,1]){
        this.glow(side*5.7,y,11,'#ff1624');
        this.path([[side*2,y+1],[side*8,y-1.5],[side*6,y+1]],'#fffac0');
      }
      c.globalAlpha=pose.flare;
      this.path([[-84,y],[0,y-1.5],[84,y],[0,y+1.5]],'#fff2cc');
      c.restore();
      return;
    }
    // Track the pilot with a visor glint and a short pulse from the core.
    const aim=Math.atan2(d.p.y-d.b.y,d.p.x-d.b.x);
    c.save();c.globalAlpha=focus;
    const eyeX=4*Math.cos(aim);
    this.glow(eyeX,-45,27,d.rhythm?aqua:pink);
    this.path([[eyeX-39,-45],[eyeX,-48],[eyeX+39,-45],[eyeX,-42]],'#ffefbb');
    c.rotate(aim);
    this.path([[0,-8],[40+44*pulse,0],[0,8]],d.rhythm?aqua+'a0':'#ff5873a0');
    this.path([[0,-3],[25+35*pulse,0],[0,3]],'#fff4dc');
    c.restore();
  }
  enemy(d,pose){
    if(d.state==='won')return;
    const c=this.c,{x,y,flash}=d.b;
    const col=d.rhythm?aqua:d.special?accents[d.special.kind]:d.phase?purple:pink;
    const r=d.rhythm;
    const focus=r?easePose(r.time/.4)*easePose((r.beats.at(-1)+.26-r.time)/.22):pose?.power||0;
    const pulse=r?Math.max(0,...r.beats.map(t=>1-Math.abs(r.time-t)/.125)):focus;
    c.save();c.translate(x,y+(pose?pose.drop:focus*(13+5*pulse)));
    if(pose){
      c.scale(pose.zoom,pose.zoom);c.rotate(pose.lean);
    }else c.rotate(-.11*focus*Math.sin(Math.atan2(d.p.x-x,d.p.y-y)));
    this.glow(0,0,183,col+'55');
    c.save();c.rotate(this.time*(d.phase?-.56:.29));
    this.circle(0,0,117,col+'70',1.5);
    for(let i=0;i<12;i++){
      c.rotate(TAU/12);
      this.circle(0,0,123,col+'aa',4,0,.32);
      this.path([[0,117],[-4,124],[0,134],[4,124]],col);
    }
    c.restore();
    if(this.boss.naturalWidth){
      const image=flash>0?this.hit.image:this.boss;
      if(r||pose)this.castPose(d,focus,pulse,pose,image);
      else c.drawImage(image,-142,-100,284,261);
    }
    const charge=d.special?1-d.special.left/d.special.duration:focus*(.42+.5*pulse);
    if(!r&&!pose)for(const sign of [-1,1]){
      this.glow(101*sign,68,31+Math.sin(this.time*9)*6,col+'a0');
      this.circle(101*sign,68,6,col);
    }
    if(pose){
      this.glow(0,0,19+charge*29,col);
      this.circle(0,0,3+charge*6,'#fff6ca');
      if(d.death)oniShortCircuit(this,d.death.time);
      // Broken circuits arc across alternate shoulders while the reactor stalls.
      if(d.change){
        const t=d.change.time;
        for(const [side,start] of [[-1,.31],[1,.65],[-1,1.12],[1,1.35]]){
          const age=t-start;
          if(age<0||age>.23)continue;
          const flicker=Math.sin(Math.floor(age*28)*7);
          const arc=[[side*8,0],[side*32,7*flicker],[side*29,-12],[side*58,-21+8*flicker],
            [side*51,-27],[side*94,-38+7*flicker]];
          c.save();c.globalAlpha=1-age/.23;
          this.path(arc,null,pink,5);this.path(arc,null,'#fffbc8',1.8);
          this.glow(side*58,-21+8*flicker,27,gold);
          c.restore();
        }
      }
    }else{
      this.glow(0,0,45+charge*88,col);
      this.circle(0,0,10+charge*11,col);
      this.circle(0,0,5+charge*10,'#fff6ca');
    }
    c.restore();
    if(pose?.shade){
      c.save();c.globalAlpha=pose.shade;c.fillStyle=ink;c.fillRect(-20,-20,1320,760);c.restore();
    }
  }
  danger(d){
    const l=d.lanes;
    if(!l)return;
    const c=this.c,hot=l.left<=0,w=l.width,progress=clamp(1-l.left/l.duration,0,1);
    const imminent=progress>.78;
    for(let i=-4;i<=4;i++){
      const x=l.origin+i*l.spacing;
      if(x+w/2<0||x-w/2>1280)continue;
      c.fillStyle=hot?'#ff234bbc':'#ff16332c';
      c.fillRect(x-w/2,0,w,720);
      if(hot)this.glow(x,390,300,'#ffb164bf');
      for(const sign of [-1,1]){
        const edge=x+sign*w/2;
        this.path([[edge,0],[edge,720]],null,hot?'#fffdcd':'#ff4a59',hot?6:2);
        c.save();c.setLineDash([11,9]);
        c.lineDashOffset=-this.time*65;
        this.path([[edge-6*sign,0],[edge-6*sign,720]],null,'#ff8071b3',6);c.restore();
      }
      if(!hot){
        const fill=w*progress;
        c.fillStyle=imminent?'#ff284456':'#ff1b4629';
        c.fillRect(x-fill/2,0,fill,720);
        this.text(BOSS_TEXT.oni.danger,x,330,42,imminent?'#fff':pink,'center',true,6);
      }
    }
    if(this.config.hints&&!hot){
      this.text(this.touch?BOSS_TEXT.oni.rollTouch:formatText(BOSS_TEXT.oni.roll,this.keys),clamp(l.origin,110,1170),375,19,'#fff','center',true,6);
    }
  }
  rhythm(d){
    const r=d.rhythm;
    if(!r)return;
    this.rings(d,r.beats.length,BEAT_LEAD);
    if(d.mode==='standard')return;
    const start=624,space=34;
    this.box(338,72,597,38,ink+'ee',aqua);
    this.text(this.config.hints?(this.touch?BOSS_TEXT.oni.parryTouch:formatText(BOSS_TEXT.oni.parry,this.keys)):BOSS_TEXT.oni.pulse,413,91,20,aqua,'center',true);
    this.path([[488,91],[899,91]],null,'#396071',2);
    for(let i=0;i<2;i++){
      const x=488+i*2*space;
      this.path([[x,85],[x,97]],null,'#b495aa',2);
    }
    r.beats.forEach((time,i)=>{
      const xx=start+(time-BEAT_LEAD)/EIGHTH*space;
      const result=r.results[i];
      if(result==='miss'){
        for(const sign of [-1,1])this.path([[xx-6,91-sign*6],[xx+6,91+sign*6]],null,pink,3);
      }else{
        this.circle(xx,91,8,result?accents[result]:pendingParry);
        this.circle(xx,91,4,'#fff');
      }
    });
    const cursor=Math.min(899,488+r.time/EIGHTH*space);
    this.path([[cursor,76],[cursor,106]],null,'white',2.5);
  }
  phaseAura(d,y){
    const c=this.c,{time:t,recoverAt}=d.change,after=t-recoverAt;
    const color=pink;
    const charge=easePose((after+1)/.86)*(1-easePose(after/.5));
    c.save();
    c.fillStyle=ink;c.globalAlpha=charge*.55;c.fillRect(-20,-20,1320,760);
    c.translate(d.b.x,y);
    // Draw the impact outwards, pull shards back in, then release on the downbeat.
    const wave=easePose(after<0?t/.7:after/.84);
    c.globalAlpha=1-wave;
    this.circle(0,0,58+wave*625,color,5*(1-wave)+1);
    this.circle(0,0,68+wave*670,'#fff6d8',1.5);
    c.globalAlpha=charge;
    this.glow(0,0,360,color+'ad');
    for(let i=0;i<48;i++){
      let f=(t*1.4+i*.618)%1;
      if(after<0)f=1-f;
      const radius=105+f*f*540;
      c.rotate(TAU/48);
      c.globalAlpha=charge*Math.sin(f*Math.PI);
      this.path([[radius,0],[radius+15,4],[radius+32+f*97,0],[radius+15,-4]],i%3?color:'white');
    }
    c.restore();
  }
  oniTitle(d){
    const c=this.c,overdrive=!!d.change;
    const t=overdrive?d.change.time-d.change.recoverAt-.4:oniEntryTime(d)-ONI_SLAM+.14;
    if(t<0)return;
    const enter=easePose(t/.14),exit=easePose((t-(overdrive?.83:1.04))/.22);
    if(exit===1)return;
    const w=overdrive?337:233;
    c.save();
    c.translate(640-780*(1-enter)+810*exit,overdrive?389:535);
    c.globalAlpha=enter*(1-exit);
    c.rotate(-.048);
    // Lacquered red fins and a gold edge catch the light as the plate locks in.
    for(const side of [-1,1]){
      c.save();c.scale(side,side);
      this.path([[w-60,-44],[w+238,-53],[w+37,-30],[w+111,-30],[w-20,20]],'#ff294b');
      this.path([[w-40,-52],[w+148,-68],[w-45,-61]],gold);
      for(let i=0;i<3;i++)this.box(w-14+i*18,-25,11,56,i===0?gold:'#f8294c',23);
      c.restore();
    }
    this.box(-w-20,-55,2*w,117,'#720e37',null,42);
    this.box(-w-20,-59,2*w,112,ink,gold,42);
    this.path([[-w+23,-57],[w+18,-57],[w+10,-37],[-w+3,-9]],'#471532');
    const label=d.definition.plate(overdrive),size=overdrive?62:112;
    const metal=c.createLinearGradient(0,-38,0,39);
    for(const [at,col] of [[0,'white'],[.47,'#fffada'],[.49,'#ffb642'],[1,'#fff1a1']])metal.addColorStop(at,col);
    this.text(label,0,6,size,'#db1b39','center',true,10);
    this.text(label,0,0,size,metal,'center',true);
    if(!overdrive)this.nameSubtitle(BOSS_TEXT.oni.subtitle,86);
    const glint=-w+2*w*easePose((t-.13)/.46);
    this.glow(glint,-57,35,'#fff9c7');
    this.path([[glint-86,-57],[glint,-60],[glint+86,-57],[glint,-54]],'white');
    c.restore();
    c.save();c.globalAlpha=enter*(1-exit);
    const hint=overdrive?BOSS_TEXT.oni.phase:
      this.touch?BOSS_TEXT.oni.introTouch:formatText(BOSS_TEXT.oni.intro,this.keys);
    this.text(hint,640,overdrive?479:658,21,aqua,'center',false,7);
    c.restore();
  }
  paint(d){
    const pose=oniPose(d);
    const entrance=!d.phase&&d.state==='intro';
    const pilotDrop=d.change&&pose?Math.max(0,pose.zoom-1)*60:0;
    const reveal=entrance?easePose((.54-d.intro)/.32):1;
    super.paint(d,{reveal,pilotDrop,pose});
  }
  beforeEnemy(d,pose){
    if(d.change)this.phaseAura(d,d.b.y+(pose?.drop||0));
  }
  afterEnemy(d,pose,pilotDrop){
    const c=this.c,y=d.b.y+(pose?.drop||0);
    if(d.change){
      const t=d.change.time-d.change.recoverAt;
      c.save();c.globalAlpha=easePose((t+.2)/.2)*(1-easePose(t/.38));
      this.glow(d.b.x,y,270,'#fffbe6');
      this.path([[0,y],[640,y-11],[1280,y],[640,y+11]],'#fff9cf');
      this.glow(d.p.x,d.p.y+pilotDrop,96,aqua);
      c.restore();
    }
  }
  title(d){
    const entrance=!d.phase&&d.state==='intro';
    if(entrance||d.change)this.oniTitle(d);
    else super.title(d);
    const c=this.c;
    if(entrance){
      const age=d.entryTime-ONI_SLAM;
      if(age>=0&&age<.16){
        c.save();c.globalAlpha=.72*(1-age/.16)**2;
        c.fillStyle='#fff9e8';c.fillRect(0,0,1280,720);c.restore();
      }
    }
  }
};

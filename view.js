'use strict';
const aqua='#61fff1',gold='#ffd352',purple='#db8cff',pink='#ff4560',ink='#070c24';
const accents={parry:aqua,perfect:gold,redirect:gold,vault:purple,roll:'#afd9ff'};
const pendingParry='#2ac4ce';
const mothWing=new Path2D('M0 0H613L672 208L731 244L786 302L727 389L710 483L692 941H0Z');
const mothBody=new Path2D();
mothBody.rect(0,0,1672,941);
mothBody.addPath(mothWing);
mothBody.addPath(mothWing,new DOMMatrix([-1,0,0,1,1672,0]));
const clockText=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
function sprite(name){
  const img=new Image();
  img.src='assets/'+name+'.png';
  return img;
}
// The gauntlets meet the torso at the two white shoulder sockets.
const gauntlet=new Path2D('M0 572L139 497L168 481L206 483L219 510L238 481L267 450L316 452L347 475L336 529L397 585L382 663L312 727L279 791L315 840L313 947H0Z');
const bossTorso=new Path2D();
bossTorso.rect(0,0,1312,1199);
bossTorso.addPath(gauntlet);
bossTorso.addPath(gauntlet,new DOMMatrix([-1,0,0,1,1312,0]));
// The mask drops over the collar. Keep the two horns attached to the helmet.
const oniMask=new Path2D('M452 0H858V152L737 229L714 234L717 275L692 300L676 340L656 349L636 340L620 300L595 275L598 234L575 229L452 152Z');
const oniArmor=new Path2D(bossTorso);
oniArmor.addPath(oniMask);

function oniPose(d){
  if(d.boss!=='oni')return;
  if(d.state==='intro'&&!d.phase){
    const t=BOSSES.oni.entrance-d.intro;
    const close=1-easePose((t-1.29)/.57),lift=easePose(t/.46),slam=easePose((t-.48)/.13);
    if(!close)return;
    // Cock each arm in turn, then throw them wide as the name lands.
    return {
      zoom:1+close*(2.32+2.7*(1-lift)+.24*slam-.32*easePose((t-.68)/.65)),
      drop:close*(175+205*(1-lift)+19*slam),lean:close*(1-slam)*(.062-.13*lift),
      bow:10*(1-lift),arm:side=>close*(.94*easePose((t-(side<0?.06:.19))/.28)-1.35*slam),
      power:close*slam,shade:.79*(1-lift),eyes:close*easePose(t/.12),
      flare:easePose((t-.05)/.12)*(1-easePose((t-.21)/.25))
    };
  }
  if(!d.change)return;
  const {time:t,recoverAt}=d.change,after=t-recoverAt;
  const hit=Math.sin(Math.PI*clamp(t/.35,0,1));
  const sag=easePose((t-.18)/.57),rise=easePose((t-1.21)/.61);
  const charge=easePose((t-.98)/.83),release=easePose((after+.08)/.17);
  const settle=1-easePose((after-.26)/.53);
  if(!settle)return;
  return {
    zoom:1-.17*hit+settle*(.61*easePose((t-.26)/.79)+.23*release),
    drop:-24*hit+settle*(83*sag-27*rise+13*release),
    lean:.22*hit-.145*(sag-rise),bow:15*(sag-rise),
    arm:side=>settle*(-.77*hit+(.32+.14*side)*sag+.86*charge-1.8*release),
    power:charge*settle,shade:.54*(sag-rise),eyes:rise*settle,
    flare:easePose((t-1.48)/.16)*(1-easePose((after+.02)/.33))
  };
}
function orb(dodge){
  const o=document.createElement('canvas');
  o.width=o.height=96;
  const c=o.getContext('2d');
  c.translate(48,48);
  const g=c.createRadialGradient(0,0,0,0,0,48);
  const colors=dodge
    ? ['#fff','#fff8cd','#ffb2b9','#ff4466','#ff164f','#ffd3e7','#6d0f49','#ff125985','#ff3e7300']
    : ['#fff','#efffff',aqua,'#12fbee','#02ceea','#bdfffc','#06365c','#03eee485','#03eee400'];
  [0,.19,.23,.28,.4,.44,.49,.55,1].forEach((stop,i)=>g.addColorStop(stop,colors[i]));
  c.fillStyle=g;c.fillRect(-48,-48,96,96);
  return o;
}
class Arena{
  constructor(canvas,config,touch){
    this.c=canvas.getContext('2d',{alpha:false});
    this.config=config;
    this.touch=touch;
    this.bg=sprite('arena');
    this.boss=sprite('boss');
    this.vesper=sprite('vesper');
    this.observatory=sprite('observatory');
    this.pilot=sprite('pilot');
    this.motion=new PilotMotion(this.pilot);
    this.ball=orb(false);
    this.dodgeBall=orb(true);
    this.stars=Array.from({length:78},()=>[Math.random()*1280,Math.random()*720,Math.random()*2]);
    const resize=()=>{
      const scale=clamp(Math.max(innerWidth/1280,innerHeight/720)*devicePixelRatio,1,1.6);
      canvas.width=1280*scale;canvas.height=720*scale;
      this.c.setTransform(scale,0,0,scale,0,0);
    };
    resize();
    window.addEventListener('resize',resize);
    this.reset();
  }
  reset(){
    this.motion.reset();
    this.time=0;this.effects=[];
    this.shake=0;this.red=0;this.white=0;this.ghost=0;
  }
  effect(type,duration,props){
    this.effects.push({type,duration,life:duration,...props});
  }
  burst(x,y,color,n=15){
    for(let i=0;i<n;i++){
      const angle=Math.random()*TAU,speed=110+Math.random()*440;
      this.effect('spark',.16+Math.random()*.32,{x,y,color,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed});
    }
  }
  event(name,e){
    this.motion.event(name,e,this.time);
    const {x,y,kind}=e;
    switch(name){
      case 'oniSlam':this.shake=10;break;
      case 'intro':
        if(e.boss==='oni'&&e.recovered){
          this.shake=13;
          this.burst(640,232,pink,42);
        }
        break;
      case 'crack':
        this.burst(x,y,aqua,28);
        this.effect('text',1.25,{label:'LENS BREAK',x,y:y+146,color:aqua});
        break;
      case 'phaseBreak':
        this.effects=[];
        this.shake=7;
        this.burst(x,y,gold,48);
        for(const a of e.shots)this.effect('spark',.24+Math.random()*.23,{
          x:a.x,y:a.y,color:a.dodge?pink:aqua,vx:a.vx*.25,vy:-90-Math.random()*130
        });
        break;
      case 'shatter':this.shake=15;this.white=.46;this.burst(x,y,gold,70);break;
      case 'hurt':this.red=.7;this.shake=13;this.burst(x,y,pink,31);break;
      case 'hit':this.burst(x,y,aqua);this.shake=4;break;
      case 'strike':this.shake=7;break;
      case 'break':this.burst(x,y,e.dodge?pink:aqua,3);break;
      case 'fan':case 'ring':this.effect('flash',.24,{x,y,color:aqua});break;
      case 'impact':
        this.shake=8;
        this.effect(kind==='vault'?'wave':'laser',.32,{x,y:e.impactY,angle:e.angle,color:accents[kind]});
        break;
      case 'counter':
        this.burst(x,y,accents[kind],14);
        this.shake=e.beat?1:5;
        this.effect('flash',.29,{x,y,color:accents[kind],soft:true});
        this.effects=this.effects.filter(a=>a.type!=='text'||a.bonus);
        this.effect('text',e.beat?.23:.55,{x:clamp(x+(kind==='vault'?(x>1080?-115:115):0),96,1184),y:y-69,color:accents[kind],
          label:({perfect:'PERFECT',parry:'PARRY',redirect:'REDIRECT',vault:'VAULT'})[kind]});
        break;
    }
  }
  advance(dt,d){
    this.time+=dt;
    this.shake=Math.max(0,this.shake-dt*42);
    this.red=Math.max(0,this.red-dt*2.7);
    this.white=Math.max(0,this.white-dt*1.3);
    const p=d.p;
    this.ghost-=dt;
    if((p.action==='roll'||p.railRoll)&&this.ghost<=0){
      this.effect('ghost',.18,{x:p.x,y:p.y,rot:this.rotation(p)});
      this.ghost=.028;
    }
    for(const a of this.effects){
      a.life-=dt;
      if(a.type==='spark'){a.x+=a.vx*dt;a.y+=a.vy*dt}
      if(a.type==='text')a.y-=dt*65;
    }
    this.effects=this.effects.filter(a=>a.life>0);
  }
  rotation(p){
    if(p.railRoll)return (1-p.railRoll.left/p.railRoll.duration)*TAU*Math.sign(p.railRoll.dy||p.railRoll.dx);
    return p.action==='roll'?(1-p.left/RULES.duration.roll)*TAU*Math.sign(p.dx||1):p.vx*.2;
  }
  text(label,x,y,size,color='#fff',align='center',display=false,stroke=0){
    const c=this.c;
    c.font=(display?'italic 900 '+size+'px Arcade':'700 '+size+'px Console')+', sans-serif';
    c.textAlign=align;c.textBaseline='middle';
    if(stroke){c.lineWidth=stroke;c.lineJoin='round';c.strokeStyle=ink;c.strokeText(label,x,y)}
    c.fillStyle=color;c.fillText(label,x,y);
  }
  path(points,fill,stroke,width=1){
    const c=this.c;
    c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  box(x,y,w,h,color,edge,slant=6){
    this.path([[x+slant,y],[x+w+slant,y],[x+w,y+h],[x,y+h]],color,edge);
  }
  circle(x,y,r,color,width=0,start=0,end=TAU){
    const c=this.c;
    c.beginPath();c.arc(x,y,r,start,end);
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
    else {c.fillStyle=color;c.fill()}
  }
  glow(x,y,r,color){
    const c=this.c,g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  sky(d){
    const c=this.c;
    c.fillStyle=ink;c.fillRect(-20,-20,1320,760);
    const moth=d.boss==='vesper',bg=moth?this.observatory:this.bg;
    if(bg.naturalWidth)c.drawImage(bg,-20-d.p.x*.014,-21-d.p.y*.012,1340,770);
    c.fillStyle=moth?(d.phase?'#24052255':'#09042122'):d.phase?'#22082983':'#050c2555';c.fillRect(-20,-20,1320,760);
    if(moth){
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
    for(const [x,y,r] of this.stars)this.circle(x,(y+this.time*r*19)%730,r*.85,'#c7e7ff99');
    const shade=c.createLinearGradient(0,0,0,720);
    shade.addColorStop(0,'#05061be8');shade.addColorStop(.16,'#05062300');
    shade.addColorStop(.78,'#03051a22');shade.addColorStop(1,'#03051af5');
    c.fillStyle=shade;c.fillRect(0,0,1280,720);
  }
  castPose(d,focus,pulse,pose){
    const c=this.c;
    c.save();
    c.translate(-142,-100);c.scale(284/1312,261/1199);
    // Clip out both arms before drawing the moving joints.
    c.clip(pose?oniArmor:bossTorso,'evenodd');
    c.drawImage(this.boss,0,0);
    c.restore();
    if(pose){
      c.save();
      this.path([[-14,-54],[14,-54],[12,-26],[-12,-26]],'#24142e');
      c.translate(-142,-100+pose.bow);c.scale(284/1312,261/1199);
      c.clip(oniMask);c.drawImage(this.boss,0,0);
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
      c.drawImage(this.boss,0,0);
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
  moth(d){
    const c=this.c,b=d.b,r=d.rhythm,img=this.vesper;
    if(!img.naturalWidth)return;
    const t=r?.time||0;
    const change=d.change?.time||0;
    const fold=d.change?easePose(change/.69)*(1-easePose((change-1)/.4)):
      easePose((t-VESPER_REST)/.28)*(1-easePose((t-VESPER_ECHO+.13)/.19));
    const entry=d.state==='intro'&&!d.change?easePose(d.intro/1.7):0;
    c.save();c.translate(b.x,b.y+14+fold*9-entry*100);
    this.glow(0,0,194,d.phase?'#f055994d':'#92ffe538');
    c.scale(.277,.277);c.translate(-836,-350);
    for(const side of [-1,1]){
      c.save();
      if(side===1){c.translate(1672,0);c.scale(-1,1)}
      const goldWing=side===d.goldSide;
      const entrance=r?1-easePose((t-(side===r.side?.24:.04))/.32):0;
      const open=1-.73*fold-.34*entrance;
      const col=goldWing?gold:aqua;
      let pulse=goldWing&&d.special?.volley?1-d.special.left/d.special.duration:0;
      if(d.change)pulse=easePose((change-.72)/.6)*(1-easePose((change-1.32)/.62));
      if(r)r.slots.forEach(({i,key},j)=>{
        if((key==='K')!==goldWing)return;
        const age=t-(t>=VESPER_ECHO?r.beats[j]:VESPER_CALL+i*VESPER_STEP);
        if(age>=0)pulse=Math.max(pulse,1-age/.23);
      });
      c.translate(785,305);
      c.rotate(.067*Math.sin(this.time*3.6)+fold*.23+pulse*.06);
      c.scale(open,1);c.translate(-785,-305);
      c.save();c.clip(mothWing);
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
    c.drawImage(img,0,0);c.restore();
    this.glow(836,350,b.flash>0?215:112,b.flash>0?'#ffffff':'#ff5386aa');
    c.restore();
  }
  enemy(d){
    if(d.state==='won')return;
    if(d.boss==='vesper')return this.moth(d);
    this.oni(d);
  }
  oni(d,pose){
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
      if(flash>0)c.filter='brightness(2)';
      if(r||pose)this.castPose(d,focus,pulse,pose);
      else c.drawImage(this.boss,-142,-100,284,261);
      c.filter='none';
    }
    const charge=d.special?1-d.special.left/d.special.duration:focus*(.42+.5*pulse);
    if(!r&&!pose)for(const sign of [-1,1]){
      this.glow(101*sign,68,31+Math.sin(this.time*9)*6,col+'a0');
      this.circle(101*sign,68,6,col);
    }
    if(pose){
      this.glow(0,0,19+charge*29,col);
      this.circle(0,0,3+charge*6,'#fff6ca');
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
  player(d){
    if(d.state==='lost')return;
    const c=this.c,p=d.p,{x,y,action}=p;
    const a=action?accents[action]:aqua;
    const pose=this.motion.pose(this.time);
    this.glow(x,y,57,a+'23');
    if(action&&action!=='roll'){
      this.circle(x,y,d.tuning.reach,a+'0a');
      this.circle(x,y,d.tuning.reach,a+'40',1.5);
    }
    if(pose.lift>12){
      for(const side of [-1,1]){
        const top=y-pose.lift;
        this.path([[x+side*22,top],[x+side*18,top],[x+side*14,y+16]],purple+'66');
      }
    }
    if(pose.land>0){
      for(const side of [-1,1]){
        const n=pose.land*side;
        this.path([[x+12*n,y+28],[x+52*n,y+34],[x+21*n,y+34]],purple+'ac');
      }
    }
    c.save();c.translate(x,y-pose.lift);c.rotate(this.rotation(p)+pose.turn);
    if(p.guard>.14&&!this.motion.jump&&!this.motion.swing&&Math.sin(this.time*36)>0)c.globalAlpha=.48;
    this.motion.draw(c,pose);
    c.restore();
    // Keep the collision boundary visible even when the pilot is airborne.
    c.save();
    if(pose.lift>12&&p.guard>0)c.globalAlpha=.4;
    this.circle(x,y,p.core,'#d0d0d085',1.25);
    c.restore();
    if(p.guard>.14)this.circle(x,y,40,'#fff2',1.5);
    if(p.cd.parry>.001&&!action)this.circle(x,y,31,'#8eb6bf4d',1.5,-Math.PI/2,TAU*Math.max(0,1-p.cd.parry/d.cooldown.parry)-Math.PI/2);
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
        this.text('!',x,330,42,imminent?'#fff':pink,'center',true,6);
      }
    }
    if(this.config.hints&&!hot){
      this.text(this.touch?'ROLL OUT':'SPACE   ROLL OUT',clamp(l.origin,110,1170),375,19,'#fff','center',true,6);
    }
  }
  melody(d){
    const r=d.rhythm;
    const listen=r.time<VESPER_REST,ready=!listen&&r.time<VESPER_ECHO;
    const second=d.phase&&r.time>=VESPER_ECHO+VESPER_BAR;
    const start=listen?VESPER_CALL:VESPER_ECHO+(second?VESPER_BAR:0);
    const cursor=(r.time-start)/VESPER_STEP;
    const echo=d.phase?(second?'ECHO 2/2':'ECHO 1/2'):'ECHO';
    const label=r.index===r.beats.length?(d.cleanEcho?'CLEAR':'MISS'):listen?'LISTEN':ready?'READY':echo;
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
      this.text(done==='miss'?'×':this.touch?(key==='K'?'R':'P'):key,x,92,17,ink,'center',true);
    }
    const marker=537+48*clamp(cursor,-2,7.6);
    this.path([[marker-6,109],[marker,102],[marker+6,109]],'#fff');
    const next=r.slots[r.index];
    if(!listen&&next&&r.beats[r.index]-r.time<.54&&this.config.hints){
      const redirect=next.key==='K',col=redirect?gold:aqua;
      const x=clamp(d.p.x,94,1186);
      this.box(x-76,d.p.y-109,146,26,ink,col);
      this.text((this.touch?'':next.key+'  ')+(redirect?'REDIRECT':'PARRY'),x,d.p.y-96,16,col,'center',true);
    }
  }
  parryRing(x,y,radius,ready){
    this.circle(x,y,radius,aqua+'33',18);
    this.circle(x,y,radius,'#04263e',9);
    this.circle(x,y,radius,ready?aqua:'#00dcdf',6);
    this.circle(x,y,radius,ready?'white':'#affff8',ready?4:1.6);
  }
  rhythm(d){
    const r=d.rhythm;
    if(!r)return;
    if(r.slots&&r.time<VESPER_REST)return this.melody(d);
    const c=this.c,{x,y}=d.p;
    const radius=52;
    // The entire wave follows the pilot. Spacing on screen is proportional
    // to the time between taps, even when the pilot moves or rolls.
    for(let i=r.beats.length-1;i>=r.index;i--){
      const left=r.beats[i]-r.time;
      if(left>BEAT_LEAD)continue;
      if(r.slots?.[i].key==='K'){
        if(left>.53)continue;
        const width=clamp(1-left/.53,0,1);
        const start=[d.b.x+112*r.side,d.b.y-18];
        this.path([start,[x,y]],null,'#ffbb313f',7+26*width);
        this.path([start,[x,y]],null,gold,2+width*5);
        if(left<=.11)this.path([start,[x,y]],null,'#fff',4);
        const gap=52+left*230;
        for(const side of [-1,1]){
          const xx=x+gap*side;
          this.path([[xx+side*12,y-17],[xx,y],[xx+side*12,y+17]],null,left<=.11?'white':gold,5);
        }
        continue;
      }
      const size=radius+left*340;
      const ready=left<=d.duration.parry/2;
      c.save();c.globalAlpha=clamp((BEAT_LEAD-left)*9,0,1);
      this.parryRing(x,y,size,ready);
      for(let j=0;j<12;j++){
        const a=j*TAU/12+Math.PI/12;
        const bx=x+Math.sin(a)*size,by=y+Math.cos(a)*size;
        c.drawImage(this.ball,bx-11,by-11,22,22);
      }
      c.restore();
    }
    if(r.index<r.beats.length){
      c.save();c.translate(x,y);
      const redirect=r.slots?.[r.index].key==='K';
      const cue=r.beats[r.index]-r.time<=d.duration[redirect?'redirect':'parry']/2;
      const col=redirect?gold:aqua;
      for(let i=0;i<4;i++){
        c.rotate(Math.PI/2);
        this.path([[radius,0],[radius+13,-7],[radius+13,7]],cue?'white':col,ink,1.5);
        this.circle(0,0,radius,ink,5,-.35,.35);
        this.circle(0,0,radius,cue?'white':col,2.5,-.35,.35);
      }
      c.restore();
    }
    if(r.slots)return this.melody(d);
    const start=624,space=34;
    this.box(338,72,597,38,ink+'ee',aqua);
    this.text(this.config.hints?(this.touch?'PARRY':'J   PARRY'):'PULSE',413,91,20,aqua,'center',true);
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
  spikeWall(tip,hot){
    const c=this.c;
    const base=tip-21;
    const g=c.createLinearGradient(0,tip,0,tip-83);
    g.addColorStop(0,'#e1a6ff');g.addColorStop(.38,'#b538fba8');g.addColorStop(1,'#752afe00');
    c.fillStyle=g;c.fillRect(0,base,1280,-65);
    const teeth=[];
    for(let x=-20;x<=1300;x+=40){
      teeth.push([x,base],[x+20,tip]);
      this.path([[x,base],[x+20,tip],[x+40,base]],g);
    }
    this.path(teeth,null,'#7221cf',9);
    this.path(teeth,null,hot?'white':'#eec7ff',hot?4:2);
    this.path([[0,base-5],[1280,base-5]],null,purple,3);
  }
  special(d,front){
    const s=d.special;
    if(!s)return;
    const c=this.c,{p}=d,laser=s.kind==='redirect',color=accents[s.kind];
    const f=Math.max(0,s.left/s.duration),r=45+f*124;
    if(!front){
      if(laser){
        c.save();c.translate(s.x,s.y);c.rotate(s.angle);
        c.fillStyle=color+(s.cued?'8c':'35');c.fillRect(0,-30,1600,60);
        for(const y of [-30,30,0])this.path([[0,y],[1600,y]],null,color,y===0?2:1);
        c.restore();
      }else{
        c.fillStyle=purple+'17';c.fillRect(0,0,1280,720);
        this.spikeWall(p.y*(1-f),s.cued);
      }
      return;
    }
    if(laser){
      this.circle(p.x,p.y,45,'#ffffff68',1.5);
      this.circle(p.x,p.y,r,ink+'88',4);
      this.circle(p.x,p.y,r,s.cued?'white':color+'9c',s.cued?3:2);
      if(s.cued)this.circle(p.x,p.y,49,color+'80',2);
    }else{
      for(const side of [-1,1]){
        const x=p.x+side*65;
        for(let i=0;i<3;i++){
          const y=p.y+18-i*18+Math.sin(f*19)*4;
          const chevron=[[x-15,y+9],[x,y-2],[x+15,y+9]];
          this.path(chevron,null,ink,10);
          this.path(chevron,null,s.cued?'white':purple,6);
        }
      }
    }
    if(this.config.hints&&(!d.stage||d.stage.prompt(d)===s.kind)){
      const label=(this.touch?'':laser?'K  ':'L  ')+(laser?'REDIRECT':'VAULT');
      const left=clamp(p.x,110,1170);
      // Leave the incoming scales visible directly above the pilot.
      const y=s.volley&&p.y<560?p.y+78:p.y-(d.stage?112:83);
      this.box(left-88,y-15,170,31,s.cued?color:ink,color);
      this.text(label,left,y,19,s.cued?ink:color,'center',true);
    }
  }
  fx(layer){
    const c=this.c;
    for(const a of this.effects){
      const {x,y,type,color}=a,f=a.life/a.duration;
      if((type==='text')!==layer)continue;
      c.save();c.globalAlpha=Math.min(1,f*1.8);
      if(type==='spark')this.path([[x,y],[x-a.vx*.052*f,y-a.vy*.052*f]],null,color,3*f);
      if(type==='flash'){
        if(a.soft)c.globalAlpha*=.2;
        this.circle(x,y,9+(1-f)*75,color,4*f);
        this.path([[x-86*f,y+10],[x,y-6],[x+86*f,y-10],[x,y+6]],'#fff');
      }
      if(type==='ghost'&&this.pilot.naturalWidth){
        c.globalAlpha=f*.44;c.translate(x,y);c.rotate(a.rot);c.drawImage(this.pilot,-43,-45,86,89);
      }
      if(type==='laser'){
        c.translate(x,y);c.rotate(a.angle);c.fillStyle=color;c.fillRect(0,-31*f,1600,62*f);
        c.fillStyle='white';c.fillRect(0,-21*f,1600,42*f);
      }
      if(type==='wave'){
        this.spikeWall(y+(1-f)*720,true);
      }
      if(type==='text')this.text(a.label,x,y,23,color,'center',true,6);
      c.restore();
    }
  }
  drawOrb({x,y,r,dodge}){
    const size=r*2.28;
    this.c.drawImage(dodge?this.dodgeBall:this.ball,x-size,y-size,size*2,size*2);
  }
  projectiles(d){
    const c=this.c;
    if(d.boss==='deadair')this.broadcastOrbs(d);
    else for(const a of d.shots){
      if(a.scale){
        const {x,y}=a;
        this.path([[x,y-14],[x+8,y-3],[x,y+13],[x-8,y-3]],'#00bacf','#e3ffff',2);
        this.path([[x,y-9],[x+5,y-3],[x,y+8]],aqua);
        continue;
      }
      this.drawOrb(a);
    }
    for(const a of d.returns){
      const color=accents[a.kind];
      c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(d.b.y-a.y,d.b.x-a.x));
      this.glow(0,0,40,color);
      this.path([[17,0],[0,-9],[-78,0],[0,9]],color);
      this.path([[12,0],[0,-5],[-50,0],[0,5]],'#fff');
      c.restore();
    }
  }
  heart(x,y,on){
    const pts=[[0,1],[0,0],[2,0],[2,1],[3,1],[3,0],[5,0],[5,1],[6,1],[6,3],[5,3],[5,4],[4,4],[4,5],[3,5],[3,6],[2,6],[2,5],[1,5],[1,4],[0,4],[0,3],[-1,3],[-1,1]];
    this.path(pts.map(([a,b])=>[x+a*4.3,y+b*4.3]),on?pink:'#22263d',on?'#ffd3cc':'#777c96',1.5);
    if(on){this.c.fillStyle='white';this.c.fillRect(x,y+4,7,4)}
  }
  health(d){
    this.box(21,18,187,48,ink+'db','#506389',12);
    if(d.infiniteHealth){
      const hits=d.stats.hits;
      this.text('∞ HP',48,42,21,gold,'left',true);
      this.text(hits+(hits===1?' HIT':' HITS'),190,42,18,this.red?'white':aqua,'right');
      return;
    }
    this.text('PILOT',47,42,19,aqua,'left',true);
    const p=d.p;
    this.heart(122,30,p.hp>0);
    if(d.phase&&d.change&&d.change.time<d.change.recoverAt+.54){
      const t=easePose((d.change.time-d.change.recoverAt)/.54);
      this.circle(170,43,11+25*t,'#fff6',3*(1-t));
      this.c.save();
      this.c.translate(170,43);
      const pulse=1+.38*Math.sin(t*Math.PI);
      this.c.scale(pulse,pulse);
      this.heart(-10,-13,true);
      this.c.restore();
    }else this.heart(160,30,p.hp>1);
  }
  hud(d){
    const {p,b}=d;
    this.health(d);
    this.text(BOSSES[d.boss].name.toUpperCase(),338,30,26,'#fff','left',true,4);
    if(this.config.hints&&d.boss!=='deadair'&&d.shots.some(a=>a.dodge)){
      this.text('RED  /  DODGE ONLY',1110,92,17,'#ff6576','center',true,4);
    }
    this.text('PHASE 0'+(d.phase+1)+' / 02',947,30,17,'#ffdad2','right',false,3);
    this.box(332,48,608,15,ink,'#ffb0ac');
    const width=602*b.hp/b.max*(d.change?easePose((d.change.time-d.change.recoverAt)/.92):1);
    if(width>0){
      this.box(336,51,width,9,pink,null,4);
      this.box(339,51,width,3,'#ff9b80',null,1);
    }
    for(let i=1;i<12;i++)this.path([[338+i*50,51],[334+i*50,60]],null,ink,2);
    this.text(clockText(d.elapsed),1178,42,23,'#fff','right',false,4);
    if(this.touch)return;
    const actions=[['parry','J','PARRY'],['roll','SPACE','ROLL'],['redirect','K','REDIRECT'],['vault','L','VAULT']];
    for(let i=0;i<4;i++){
      const [name,key,label]=actions[i],x=267+i*190,y=656;
      const charge=Math.max(0,1-p.cd[name]/d.cooldown[name]),color=accents[name];
      const next=d.rhythm?.slots?.[d.rhythm.index];
      const active=d.stage?(d.stage.prompt(d)===name||(name==='roll'&&d.stage.crossing&&d.stage.unsafe(p))):d.special?.kind===name||(d.rhythm?.slots?
        d.rhythm.time>=VESPER_REST&&key===next?.key:d.rhythm&&name==='parry');
      this.box(x,y,164,43,active?color:ink+'ee',active?'white':'#647597',9);
      this.box(x+3,y+40,158*charge,3,color,null,1);
      const w=i===1?61:31;
      this.box(x+16,y+8,w,25,active?ink:color,null,5);
      this.text(key,x+19+w/2,y+21,16,active?color:ink);
      this.text(label,x+w+32,y+21,17,active?ink:charge===1?'#fff':'#8992a7','left',true);
    }
    this.text('WASD   MOVE',46,679,17,'#bdd6f3','left',false,4);
    this.text('ESC   PAUSE',1230,679,17,'#bdd6f3','right',false,4);
  }
  phaseAura(d,y){
    const c=this.c,{time:t,recoverAt}=d.change,after=t-recoverAt;
    const color={oni:pink,vesper:purple,redline:gold,deadair:aqua}[d.boss];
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
      if(d.boss==='oni'&&after<0)f=1-f;
      const radius=105+f*f*540;
      c.rotate(TAU/48);
      c.globalAlpha=charge*Math.sin(f*Math.PI);
      this.path([[radius,0],[radius+15,4],[radius+32+f*97,0],[radius+15,-4]],i%3?color:'white');
    }
    c.restore();
  }
  oniTitle(d){
    const c=this.c,overdrive=!!d.change;
    const t=overdrive?d.change.time-d.change.recoverAt-.4:BOSSES.oni.entrance-d.intro-.46;
    if(t<0)return;
    const enter=easePose(t/.14),exit=easePose((t-(overdrive?.83:.79))/.22);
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
    const label=overdrive?'CORE OVERDRIVE':'ONI-9',size=overdrive?62:112;
    const metal=c.createLinearGradient(0,-38,0,39);
    for(const [at,col] of [[0,'white'],[.47,'#fffada'],[.49,'#ffb642'],[1,'#fff1a1']])metal.addColorStop(at,col);
    this.text(label,0,6,size,'#db1b39','center',true,10);
    this.text(label,0,0,size,metal,'center',true);
    const glint=-w+2*w*easePose((t-.13)/.46);
    this.glow(glint,-57,35,'#fff9c7');
    this.path([[glint-86,-57],[glint,-60],[glint+86,-57],[glint,-54]],'white');
    c.restore();
    c.save();c.globalAlpha=enter*(1-exit);
    const hint=overdrive?(d.infiniteHealth?'PHASE 02':'PHASE 02    /    BOTH HEARTS RESTORED'):
      this.touch?'TAP PARRY TO RETURN CYAN ORBS':'TAP  J  TO RETURN CYAN ORBS';
    this.text(hint,640,overdrive?479:640,21,aqua,'center',false,7);
    c.restore();
  }
  paint(d){
    const c=this.c;
    const pose=oniPose(d),y=d.b.y+(pose?.drop||0);
    const pilotDrop=d.change&&pose?Math.max(0,pose.zoom-1)*60:0;
    const entrance=d.boss==='oni'&&!d.phase&&d.state==='intro';
    const reveal=entrance?easePose((.39-d.intro)/.25):1;
    c.save();
    if(this.config.shake&&this.shake>0&&!d.stage?.snapTicks)c.translate((Math.random()-.5)*this.shake,(Math.random()-.5)*this.shake);
    if(entrance){
      const zoom=1+.38*easePose((d.intro-.11)/.66);
      c.save();c.translate(640,265);c.scale(zoom,zoom);c.translate(-640,-265);
      this.sky(d);c.restore();
    }else this.sky(d);
    this.danger(d);
    if(d.change)this.phaseAura(d,y);
    if(pose)this.oni(d,pose);else this.enemy(d);
    this.special(d,false);this.rhythm(d);
    if(d.change){
      const t=d.change.time-d.change.recoverAt;
      c.save();c.globalAlpha=easePose((t+.2)/.2)*(1-easePose(t/.38));
      this.glow(d.b.x,y,270,'#fffbe6');
      this.path([[0,y],[640,y-11],[1280,y],[640,y+11]],'#fff9cf');
      this.glow(d.p.x,d.p.y+pilotDrop,96,aqua);
      c.restore();
    }
    c.globalAlpha=reveal;
    this.fx(false);
    c.save();c.translate(0,pilotDrop);this.player(d);c.restore();
    this.projectiles(d);this.fx(true);this.special(d,true);
    c.restore();
    c.save();c.globalAlpha=reveal;this.hud(d);c.restore();
    if(entrance||(d.boss==='oni'&&d.change))this.oniTitle(d);
    else if(d.state==='intro'){
      c.save();c.globalAlpha=clamp(d.intro*4,0,1);
      if(d.change){
        const reveal=easePose((d.change.time-1)/.32);
        c.globalAlpha*=reveal;
        c.translate(0,28*(1-reveal));
      }
      this.box(346,326,566,108,ink+'ec',aqua,24);
      this.text('PHASE 0'+(d.phase+1),640,356,19,aqua);
      const second={oni:'CORE OVERDRIVE',vesper:'COUNTERPOINT',redline:'SWITCHBACK',deadair:'SECOND SET'};
      this.text(d.phase?second[d.boss]:BOSSES[d.boss].name.toUpperCase(),640,396,47,'white','center',true);
      const prompt={
        oni:d.phase?'BOTH HEARTS RESTORED':this.touch?'TAP PARRY TO RETURN CYAN SHOTS':'TAP  J  TO RETURN CYAN SHOTS',
        vesper:'CYAN  /  PARRY      GOLD  /  REDIRECT',
        redline:d.phase?(this.touch?'MOVE TO CYAN   /   PARRY IN PAIRS':'W / S  TO CYAN     +     J   J   ·   J   J   ·'):
          this.touch?'MOVE TO THE CYAN TRACK':'W / S   MOVE TO CYAN     SPACE   ROLL ONE TRACK',
        deadair:'PARRY CYAN   /   DODGE RED   /   SNAP SWITCHES TV'
      }[d.boss];
      this.text(prompt,640,461,18,aqua,'center',false,5);
      c.restore();
    }
    if(this.red||this.white){
      c.save();c.globalAlpha=this.red||this.white;c.fillStyle=this.red?pink:'white';c.fillRect(0,0,1280,720);c.restore();
    }
  }
}

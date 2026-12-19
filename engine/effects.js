'use strict';
const aqua='#61fff1',gold='#ffd352',purple='#db8cff',pink='#ff4560',ink='#070c24';
const accents={parry:aqua,perfect:gold,redirect:gold,vault:purple,roll:'#afd9ff'};
const pendingParry='#2ac4ce';
class Effects{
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
      case 'phaseBreak':
        this.effects=[];
        this.shake=7;
        this.burst(x,y,gold,48);
        for(const a of e.shots)this.effect('spark',.24+Math.random()*.23,{
          x:a.x,y:a.y,color:a.dodge?pink:aqua,vx:a.vx*.25,vy:-90-Math.random()*130
        });
        break;
      case 'shatter':
        this.shake=15;this.white=.46;this.burst(x,y,gold,70);
        this.detonation?.(e);
        break;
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
          label:HUD.feedback[kind]});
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
    // Keep the spin clock and direction from the press even on a late turn.
    const r=p.railRoll||p;
    if(r.spin&&(p.railRoll||p.action==='roll'))return (1-r.left/r.spin.duration)*TAU*r.spin.direction;
    if(p.rollAim)return 0;
    if(p.railRoll)return (1-p.railRoll.left/p.railRoll.duration)*TAU*Math.sign(p.railRoll.dy||p.railRoll.dx);
    return p.action==='roll'?(1-p.left/(p.rollTravel||RULES.duration.roll))*TAU*Math.sign(p.dx||1):p.vx*.2;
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
  fx(layer){
    const c=this.c;
    for(const a of this.effects){
      const {x,y,type,color}=a,f=a.life/a.duration;
      if((type==='text')!==layer)continue;
      c.save();c.globalAlpha=Math.min(1,f*1.8);
      if(type==='detonation')this.drawDetonation(x,y,1-f);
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
}

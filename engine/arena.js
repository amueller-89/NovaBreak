'use strict';
const clockText=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
function sprite(name){
  const img=new Image();
  img.src='assets/'+name+'.png';
  return img;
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

// One canvas and one image cache for the lifetime of the page.
class ArtBank{
  constructor(canvas,config,prompts){
    this.c=canvas.getContext('2d',{alpha:false});
    this.config=config;
    this.prompts=prompts;
    for(const boss of Object.values(BOSSES))if(!boss.devOnly)this.load(boss);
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
  }
  load(boss){
    for(const [key,name] of Object.entries(boss.art))this[key]??=sprite(name);
  }
  // Keep one bright copy for the selected fight. A filter on the game canvas
  // also filters every clipped limb, spark and glow drawn before restore().
  prepare(boss){
    this.load(boss);
    const source=this[boss.portrait];
    if(this.hit?.source===source)return;
    const hit=this.hit={source,image:source};
    const render=()=>{
      const copy=document.createElement('canvas');
      copy.width=source.naturalWidth;
      copy.height=source.naturalHeight;
      // Prefer a CPU-backed source for this one-time draw. The game canvas
      // keeps its normal acceleration and only samples the finished pixels.
      const c=copy.getContext('2d',{willReadFrequently:true});
      if(!c||!('filter' in c))return;
      c.filter='brightness('+(boss.View.hitBrightness??1.9)+')';
      c.drawImage(source,0,0);
      hit.image=copy;
    };
    if(source.complete&&source.naturalWidth)render();
    else source.addEventListener('load',render,{once:true});
  }
  loadPracticeArt(){
    for(const boss of Object.values(BOSSES))if(boss.devOnly)this.load(boss);
  }
}

class Arena extends Effects{
  constructor(art){
    super();
    Object.assign(this,art);
    this.reset();
  }
  starfield(d,bg,tint){
    const c=this.c;
    c.fillStyle=ink;c.fillRect(-20,-20,1320,760);
    if(bg.naturalWidth)c.drawImage(bg,-20-d.p.x*.014,-21-d.p.y*.012,1340,770);
    c.fillStyle=tint;c.fillRect(-20,-20,1320,760);
    this.starsLayer?.(d);
    for(const [x,y,r] of this.stars)this.circle(x,(y+this.time*r*19)%730,r*.85,'#c7e7ff99');
    const shade=c.createLinearGradient(0,0,0,720);
    shade.addColorStop(0,'#05061be8');shade.addColorStop(.16,'#05062300');
    shade.addColorStop(.78,'#03051a22');shade.addColorStop(1,'#03051af5');
    c.fillStyle=shade;c.fillRect(0,0,1280,720);
  }
  stageSky(d,img,tint){
    const c=this.c;
    c.fillStyle=ink;c.fillRect(-24,-24,1330,770);
    if(img.naturalWidth)c.drawImage(img,-19-d.p.x*.013,-21-d.p.y*.012,1336,764);
    c.fillStyle=tint;c.fillRect(-20,0,1320,720);
    this.starsLayer(d);
    const shade=c.createLinearGradient(0,0,0,720);
    shade.addColorStop(0,'#03051cec');shade.addColorStop(.24,'#05062300');
    shade.addColorStop(.75,'#08072440');shade.addColorStop(1,'#050727f5');
    c.fillStyle=shade;c.fillRect(0,0,1280,720);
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
  parryRing(x,y,radius,ready){
    this.circle(x,y,radius,aqua+'33',18);
    this.circle(x,y,radius,'#04263e',9);
    this.circle(x,y,radius,ready?aqua:'#00dcdf',6);
    this.circle(x,y,radius,ready?'white':'#affff8',ready?4:1.6);
  }
  rings(d,limit,lead){
    const r=d.rhythm;
    const c=this.c,{x,y}=d.p;
    const radius=52;
    // The entire wave follows the pilot. Spacing on screen is proportional
    // to the time between taps, even when the pilot moves or rolls.
    for(let i=limit-1;i>=r.index;i--){
      const left=r.beats[i]-r.time;
      if(left>lead)continue;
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
      c.save();c.globalAlpha=clamp((lead-left)*9,0,1);
      this.parryRing(x,y,size,ready);
      for(let j=0;j<12;j++){
        const a=j*TAU/12+Math.PI/12;
        const bx=x+Math.sin(a)*size,by=y+Math.cos(a)*size;
        c.drawImage(this.ball,bx-11,by-11,22,22);
      }
      c.restore();
    }
    if(r.index<limit){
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
      const label=this.promptLabel(s.kind);
      const left=clamp(p.x,110,1170);
      // Leave the incoming scales visible directly above the pilot.
      const y=s.volley&&p.y<560?p.y+78:p.y-(d.stage?112:83);
      this.box(left-88,y-15,170,31,s.cued?color:ink,color);
      this.text(label,left,y,19,s.cued?ink:color,'center',true);
    }
  }
  drawOrb({x,y,r,dodge}){
    const size=r*2.28;
    this.c.drawImage(dodge?this.dodgeBall:this.ball,x-size,y-size,size*2,size*2);
  }
  shots(d){
    for(const a of d.shots)this.drawOrb(a);
  }
  projectiles(d){
    const c=this.c;
    this.shots(d);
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
  get touch(){return this.prompts?.touch}
  get keys(){return this.prompts?.keys||HUD.keys}
  ringKey(redirect){
    if(this.touch)return redirect?HUD.ring.touchRedirect:HUD.ring.touchParry;
    return (this.prompts?.pad?this.keys:HUD.ring)[redirect?'redirect':'parry'];
  }
  promptLabel(name){
    const action=HUD.actions[name];
    return this.touch?action:formatText(HUD.prompt,{key:this.keys[name],action});
  }
  health(d){
    const lives=d.tuning.lives;
    const spacing=Math.min(38,180/lives);
    const width=d.infiniteHealth?187:Math.max(187,111+lives*spacing);
    this.box(21,18,width,48,ink+'db','#506389',12);
    if(d.infiniteHealth){
      const hits=d.stats.hits;
      this.text(HUD.infiniteHealth,48,42,21,gold,'left',true);
      this.text(formatText(hits===1?HUD.oneHit:HUD.manyHits,{hits}),190,42,18,this.red?'white':aqua,'right');
      return;
    }
    this.text(HUD.pilot,47,42,19,aqua,'left',true);
    const age=d.phase&&d.change?d.change.time-d.change.recoverAt:Infinity;
    for(let i=0;i<lives;i++){
      const x=113+spacing*(i+.5),filled=d.p.hp>i;
      const delay=.12*i/Math.max(1,lives-1);
      const t=clamp((age-delay)/.56,0,1);
      const pulse=filled&&t>0&&t<1?Math.sin(Math.PI*t):0;
      const c=this.c;
      c.save();
      c.translate(x,43);
      const scale=spacing/38;
      c.scale(scale,scale);
      if(pulse){
        this.glow(0,0,26+6*pulse,'#ff577d66');
        const pop=1+pulse*(i?.33:.19);
        c.scale(pop,pop);
      }
      this.heart(-10,-13,filled);
      c.restore();
    }
  }
  active(d,name){
    return d.special?.kind===name||(d.rhythm&&name==='parry');
  }
  hud(d){
    const {b}=d;
    this.health(d);
    this.text(BOSSES[d.boss].name.toUpperCase(),338,30,26,'#fff','left',true,4);
    this.text(formatText(HUD.phase,{phase:'0'+(d.phase+1)}),947,30,17,'#ffdad2','right',false,3);
    this.box(332,48,608,15,ink,'#ffb0ac');
    const width=602*b.hp/b.max*(d.change?easePose((d.change.time-d.change.recoverAt)/.92):1);
    if(width>0){
      this.box(336,51,width,9,pink,null,4);
      this.box(339,51,width,3,'#ff9b80',null,1);
    }
    for(let i=1;i<12;i++)this.path([[338+i*50,51],[334+i*50,60]],null,ink,2);
    this.text(clockText(d.elapsed),1178,42,23,'#fff','right',false,4);
    this.actionBar(d);
  }
  actionBar(d){
    const {p}=d;
    if(this.touch)return;
    const actions=['parry','roll','redirect','vault'];
    for(let i=0;i<4;i++){
      const name=actions[i],key=this.keys[name],label=HUD.actions[name],x=267+i*190,y=656;
      const charge=Math.max(0,1-p.cd[name]/d.cooldown[name]),color=accents[name];
      const active=this.active(d,name);
      this.box(x,y,164,43,active?color:ink+'ee',active?'white':'#647597',9);
      this.box(x+3,y+40,158*charge,3,color,null,1);
      const w=key.length>2?61:31;
      this.box(x+16,y+8,w,25,active?ink:color,null,5);
      this.text(key,x+19+w/2,y+21,16,active?color:ink);
      this.text(label,x+w+32,y+21,17,active?ink:charge===1?'#fff':'#8992a7','left',true);
    }
    this.text(this.prompts?.pad?CONTROLLER.move:HUD.move,46,679,17,'#bdd6f3','left',false,4);
    this.text(this.prompts?.pad?formatText(CONTROLLER.pause,this.keys).toUpperCase():HUD.pause,1230,679,17,'#bdd6f3','right',false,4);
  }
  paint(d,{reveal=1,pilotDrop=0,pose=null}={}){
    const c=this.c;
    c.save();
    if(this.config.shake&&this.shake>0&&!d.held)c.translate((Math.random()-.5)*this.shake,(Math.random()-.5)*this.shake);
    this.sky(d);
    this.danger?.(d);
    this.beforeEnemy?.(d,pose);
    this.enemy(d,pose);
    this.special(d,false);
    this.rhythm?.(d);
    this.afterEnemy?.(d,pose,pilotDrop);
    c.globalAlpha=reveal;
    this.fx(false);
    c.save();c.translate(0,pilotDrop);this.player(d);c.restore();
    this.projectiles(d);this.fx(true);this.special(d,true);
    c.restore();
    c.save();c.globalAlpha=reveal;this.hud(d);c.restore();
    this.title(d);
    if(this.red||this.white){
      c.save();c.globalAlpha=this.red||this.white;c.fillStyle=this.red?pink:'white';c.fillRect(0,0,1280,720);c.restore();
    }
  }
  // Inherit each plate's entrance, tilt and opacity.
  nameSubtitle(label,y){
    if(!label)return;
    const c=this.c;
    c.save();
    c.translate(0,y);
    c.transform(1,0,-.2,1,0,0);
    c.font='900 22px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    c.letterSpacing='7px';
    const half=Math.min(155,c.measureText(label).width/2)+12;
    // Keep the kana readable over bright armor during the close-up.
    c.save();c.scale(half+116,24);
    const shade=c.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,ink+'db');shade.addColorStop(.52,ink+'aa');shade.addColorStop(1,ink+'00');
    c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
    const line=c.createLinearGradient(half,0,half+105,0);
    line.addColorStop(0,aqua);line.addColorStop(1,aqua+'00');
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      c.fillStyle=line;c.fillRect(half,-1,105,2);
      c.restore();
    }
    c.lineJoin='round';c.lineWidth=5;c.strokeStyle=ink;
    c.strokeText(label,3,0,310);
    c.fillStyle=aqua;c.fillText(label,3,0,310);
    c.restore();
  }
  title(d){
    if(d.state!=='intro')return;
    const c=this.c;
    c.save();c.globalAlpha=clamp(d.intro*4,0,1);
    this.box(346,326,566,108,ink+'ec',aqua,24);
    this.text(formatText(HUD.phaseJump,{phase:'0'+(d.phase+1)}),640,356,19,aqua);
    this.text(d.definition.plate(d.phase),640,396,47,'white','center',true);
    if(this.phaseHint)this.text(this.phaseHint(d),640,461,18,aqua,'center',false,5);
    c.restore();
  }
}

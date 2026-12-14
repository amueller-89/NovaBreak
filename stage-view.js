'use strict';
// The broadcaster's detached gloves and the train's articulated sections
// have independent pivots in their source sheets.
const leftGlove=new Path2D('M0 0H280L272 398L259 520L328 552V810H0Z');
const rightGlove=new Path2D('M1536 0H1300L1250 489L1168 571V900H1536Z');
const hostBody=new Path2D();
hostBody.rect(0,0,1536,1024);
hostBody.addPath(leftGlove);
hostBody.addPath(rightGlove);
const lime='#baff54',amber='#ff9f3c';

class ConcertArena extends Arena{
  constructor(...args){
    super(...args);
    this.redline=sprite('redline');
    this.deadair=sprite('deadair');
    this.crossing=sprite('crossing');
    this.broadcast=sprite('broadcast');
  }
  event(name,e){
    super.event(name,e);
    if(name==='snap'){
      this.burst(e.x,e.y,lime,12);
      this.effect('flash',.2,{...e,color:'#fff'});
    }
    if(name==='coupler'||name==='blackout'){
      const rail=name==='coupler',color=rail?gold:lime;
      this.burst(e.x,e.y,color,28);
      this.effect('text',.85,{x:clamp(e.x,112,1168),y:e.y+(rail?-54:46),
        label:rail?'COUPLER  ×2':'OFF AIR',color,bonus:true});
    }
  }
  sky(d){
    if(!d.stage)return super.sky(d);
    const c=this.c,s=d.stage,rail=s.rail,img=rail?this.crossing:this.broadcast;
    c.fillStyle=ink;c.fillRect(-24,-24,1330,770);
    if(img.naturalWidth)c.drawImage(img,-19-d.p.x*.013,-21-d.p.y*.012,1336,764);
    c.fillStyle=rail?'#080d2a50':'#0705182b';c.fillRect(-20,0,1320,720);
    if(rail){
      const dir=s.dir||1;
      for(const [x,y,z] of this.stars){
        const px=((x-this.time*(56+141*z)*dir)%1520+1520)%1520-120;
        this.path([[px,y],[px-z*(s.hot?100:20)*dir,y]],null,'#ffd7af54',1);
      }
    }else{
      const fade=s.muted?.23:.07;
      for(const [i,x] of SCREENS.entries()){
        if(s.off.has(i))continue;
        const live=s.channel===i&&s.pos>=1&&s.pos<12&&!s.break;
        const g=c.createLinearGradient(0,0,0,416);
        g.addColorStop(0,live?'#fff9feaf':'#a51fff75');g.addColorStop(1,'#930df900');
        const origin=x+(i-1)*142+Math.sin(d.elapsed*2+i)*42;
        c.save();c.globalAlpha=live?.75:fade*3;
        this.path([[origin-25,0],[origin+25,0],[x+134,400],[x-134,400]],g);
        c.restore();
      }
      if(s.muted){c.fillStyle='#06132d48';c.fillRect(0,0,1280,720)}
    }
    const shade=c.createLinearGradient(0,0,0,720);
    shade.addColorStop(0,'#03051cec');shade.addColorStop(.24,'#05062300');
    shade.addColorStop(.75,'#08072440');shade.addColorStop(1,'#050727f5');
    c.fillStyle=shade;c.fillRect(0,0,1280,720);
  }
  danger(d){
    if(!d.stage)return super.danger(d);
    const {stage:s,p}=d;
    if(s.bar<0||s.break)return;
    const c=this.c;
    if(!s.rail){
      for(const a of s.holds){
        const f=smooth(s.pos),i=a.channel;
        const x=i===undefined?a.x:SCREENS[i]*(1-f)+a.x*f;
        const y=i===undefined?a.y:220*(1-f)+a.y*f;
        if(!s.frozen)c.drawImage(this.ball,x-16,y-16,32,32);
        else{
          this.circle(x,y,7,ink+'88');
          this.circle(x,y,7,i===s.channel?'#ffebff':'#83dfff80',1.8);
          this.path([[x-2,y-2],[x-2,y+2]],null,'#e1faffaf',1);
          this.path([[x+2,y-2],[x+2,y+2]],null,'#e1faffaf',1);
        }
      }
      if(s.rewind&&s.pos<11){
        const f=1-s.pos%1;
        for(const lane of s.paths){
          const x=lane.tx+lane.dx*(640-lane.y)/lane.dy;
          for(let k=0;k<2;k++){
            const y=642-k*10+f*7;
            this.path([[x-7,y],[x,y-6],[x+7,y]],null,'#ff78bc',2.4);
          }
        }
      }
      return;
    }
    if(s.pos>=12)return;
    for(const [i,y] of RAILS.entries()){
      const blocked=i===s.track||i===s.tail,dir=i===s.track?s.dir:-s.dir;
      const col=blocked?'#ff5362':aqua;
      c.fillStyle=blocked?(s.hot?'#c3052975':'#e1123548'):'#00314336';
      c.fillRect(-20,y-64,1320,128);
      for(const side of [-1,1]){
        const edge=y+side*62;
        this.path([[-20,edge],[1300,edge]],null,'#040a20',6);
        this.path([[-20,edge],[1300,edge]],null,col+(blocked?'ec':'75'),2);
        if(blocked)for(let k=-48;k<1340;k+=44){
          const x=k+dir*(this.time*145%44);
          this.path([[x,edge],[x+dir*11,edge-side*9],[x+dir*31,edge-side*9],[x+dir*20,edge]],col+'98');
        }
      }
      if(!s.hot||!blocked){
        for(const x of [70,1210]){
          this.box(x-48,y-15,91,30,ink+'ed',col);
          this.text(blocked?'DANGER':'CLEAR',x,y,16,col,'center',true);
        }
      }
      if(blocked&&!s.hot){
        for(let x=175;x<1140;x+=110){
          this.path([[x,y-16],[x+dir*15,y],[x,y+16]],null,'#ff656ba9',5);
        }
      }
    }
    if(!s.hot&&this.config.hints){
      const unsafe=[s.track,s.tail].some(i=>i!=null&&Math.abs(p.y-RAILS[i])<=65);
      const target=s.phase?s.safe:s.track===1?(p.y<460?0:2):1;
      const txt=unsafe?(p.y>RAILS[target]?'↑  ROLL UP':'↓  ROLL DOWN'):'HOLD TRACK';
      this.text(txt,clamp(p.x,116,1164),p.y-64,21,unsafe?gold:aqua,'center',true,6);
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
    const ride=s.bar<0||s.break?0:smooth((s.pos-1.6)/2.4)*(1-smooth((s.pos-12)/2.9));
    const scale=1-.36*ride;
    const t=this.time;
    const engine=(x,y,direction,tail=false)=>{
      c.save();c.translate(x,y);c.scale(direction*scale,scale);
      for(let j=6;j>=1;j--){
        const dx=-318*j,dy=(1-ride)*Math.sin(t*4-j*.85)*26+Math.sin(t*23+j)*2;
        c.save();c.translate(dx,dy);c.rotate((1-ride)*Math.cos(t*4-j*.85)*.065);
        c.drawImage(this.redline,85,609,1366,415,-165,-38,330,100);
        for(let k=0;k<13;k++){
          const index=(k+13*(j-1))%8;
          const note=s.notes?.[index];
          c.fillStyle=note&&note!=='-'?(note==='L'?purple:note==='K'?gold:'#ff6290'):'#241932';
          c.fillRect(-119+18.75*k,-14,14.3,10);
        }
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
      for(let i=0;i<20;i++){
        const f=(t*4+i*.136)%1,x=-107-f*260-(i%3)*120,y=62-f*f*(i%6)*12;
        this.path([[x,y],[x-34*(1-f),y-6]],null,i%2?gold:'#ff6727',2);
      }
      c.restore();
    };
    if(s.tail!=null&&ride>0){
      c.save();c.globalAlpha=ride;
      engine(1280-b.x,RAILS[s.tail],-dir,true);c.restore();
    }
    engine(b.x,b.y+Math.sin(t*26)*1.5,dir);
  }
  host(d){
    const c=this.c,{b,stage:s}=d,img=this.deadair;
    if(!img.naturalWidth)return;
    const t=this.time,beat=s.pos%1,snap=s.break||s.bar<0?0:Math.max(0,1-Math.abs(1-s.pos)*2);
    const scale=d.state==='intro'?.25:.18;
    c.save();c.translate(b.x,b.y+21);c.scale(scale,scale);c.translate(-768,-440);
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
    this.glow(755,248,255,s.rewind?'#ff58b968':'#91ff551c');
    if(s.muted||s.rewind){
      c.save();c.translate(735,276);c.rotate(-.16);
      c.fillStyle='#090d21';c.fillRect(-153,-96,310,191);
      for(let i=-84;i<95;i+=12){c.fillStyle='#00f9ff24';c.fillRect(-153,i,310,4)}
      if(s.rewind){
        for(const x of [-101,13])this.path([[x-15,0],[x+93,-67],[x+93,67]],'#ff6baa');
      }else{
        c.fillStyle=lime;c.fillRect(-66,-64,42,128);c.fillRect(24,-64,42,128);
      }
      c.restore();
    }
    c.restore();
    if(d.state==='intro')return;
    for(const [i,x] of SCREENS.entries()){
      const live=s.channel===i&&!s.break&&s.pos>=1&&s.pos<12;
      const off=s.off.has(i),col=off?'#777aa5':live?lime:'#c9b8ff';
      c.save();c.translate(x,(i===1?270:219)+Math.sin(t*3+i)*4);c.rotate((i-1)*.07);
      if(live&&!off)this.glow(0,0,94+30*(1-beat),lime+'63');
      this.path([[-20,-44],[0,-24],[20,-48]],null,col,2);
      this.box(-44,-27,87,56,'#130e28',col,0);
      this.box(-40,-23,79,45,off?'#18132d':'#48336a','#75578b',0);
      if(!off&&!live){
        ['#fff0ce','#ffce4d','#5fefeb','#8bdd48','#e626ac','#ff4348','#2665aa'].forEach((a,j)=>{
          c.fillStyle=a;c.fillRect(-37+j*9,-19,9,29);
        });
        for(let k=0;k<30;k++){c.fillStyle=k%2?'#ddd':'#6a507e';c.fillRect(-37+(k*43+t*240)%60,11+k%7,4,2)}
      }else{
        this.box(-37,-20,63,38,off?'#0c1020':'#13202a',null,0);
        this.text(off?'OFF':s.rewind?'◀◀':'LIVE',-6,1,16,col,'center',true);
      }
      for(const y of [-12,0,12])this.circle(32,y,3,col);
      c.restore();
    }
  }
  rhythm(d){
    if(!d.stage)return super.rhythm(d);
    const r=d.rhythm,{x,y}=d.p;
    if(!r?.train)return;
    for(let i=r.index;i<r.beats.length;i++){
      const left=r.beats[i]-r.time;
      if(left>.79)break;
      const radius=46+Math.max(0,left)*380;
      const c=this.c;
      c.save();c.globalAlpha=clamp((.79-left)*7,0,1);
      this.circle(x,y,radius,'#fc2c6160',6);
      this.circle(x,y,radius,left<=.085?'#fff':pink,2);
      for(let k=0;k<8;k++){
        const a=k*TAU/8,px=x+Math.cos(a)*radius,py=y+Math.sin(a)*radius;
        c.save();c.translate(px,py);c.rotate(a);
        this.path([[-8,0],[6,-7],[31,0],[6,7]],pink,'#ffbdcc',2);
        this.path([[-6,0],[8,-3],[17,0],[8,3]],'#fff');c.restore();
      }
      c.restore();
    }
    if(r.index<r.beats.length&&r.beats[r.index]-r.time<.79){
      this.circle(x,y,46,aqua,2.4);
      for(const side of [-1,1])this.path([[x+46*side,y],[x+59*side,y-8],[x+59*side,y+8]],aqua);
    }
  }
  hud(d){
    super.hud(d);
    const s=d.stage;
    if(!s||s.bar<0||d.state==='won')return;
    const c=this.c,pos=s.pos-4;
    const label=s.break?(s.rail?'OVERPASS':'INTERMISSION'):s.rail?
      (s.pos<4?'CROSSING':s.hot?'EXPRESS':'BRAKING'):
      (s.muted?'FREEZE':s.rewind?'REWIND':'ON AIR');
    const color=s.rail?amber:s.rewind?'#ff78c8':lime;
    this.box(332,72,606,38,ink+'f2',color);
    this.text(label,429,91,18,color,'center',true);
    if(s.break){
      for(let i=0;i<16;i++){
        const h=7+16*Math.pow(.5+.5*Math.cos((i-s.pos)*1.5),4);
        this.box(532+i*24,91-h/2,13,h,i<s.pos?color:'#52607c',null,3);
      }
    }else{
      for(let i=0;i<8;i++){
        const note=s.notes[i],x=545+i*48,result=s.results[i+4];
        const hit=Math.abs(pos-i)<.25;
        const col=result===true?aqua:result===false?pink:note==='K'?gold:note==='L'?purple:'#ff7194';
        this.box(x-18,78,33,25,note==='-'?'#202844':col,hit?'white':null,3);
        if(note!=='-'){
          const key=note==='R'?'J':note;
          this.text(result===false?'×':this.touch?({J:'P',K:'R',L:'V'})[key]:key,x,91,17,ink,'center',true);
          if(note==='R')this.text('↑',x+11,91,12,ink);
        }
      }
      const marker=545+48*clamp(pos,-.6,7.6);
      this.path([[marker-6,108],[marker,102],[marker+6,108]],'white');
    }
    if(s.combo>1)this.text(s.combo+'  CHAIN',1110,92,18,aqua,'center',true,4);
  }
}

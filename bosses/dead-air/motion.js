'use strict';
// Local coordinates in the host cel. Clip the glass separately so the
// picture can roll inside the cabinet while the gloves keep performing.
const airGlass=new Path2D('M586 204Q675 151 870 144Q896 145 898 343Q898 361 881 364Q698 407 599 402Q575 401 570 306Q566 230 586 204Z');
const airGrip=new Path2D('M0 470L53 424L96 369Q148 350 201 395L198 435L214 408Q277 407 251 478L328 552V810H146L140 614L84 587Z');
const airMic=new Path2D('M75 354L82 175H290L235 401L202 395Q142 350 93 369Z');

function airFace(v,t,failed,shutdown){
  const c=v.c;
  c.save();c.clip(airGlass);
  c.fillStyle='#061025';c.fillRect(550,130,380,290);
  if(failed){
    // The failed snap leaves a broken signal instead of the host's grin.
    c.translate(733,273);
    c.scale(1,1-smooth(shutdown/.12));
    c.rotate(-.16);
    c.translate(0,5*Math.sin(61*t));
    for(const x of [-73,73]){
      for(const sign of [-1,1])v.path([[x-25,-49+sign*24],[x+25,-49-sign*24]],null,'#baff54',16);
    }
    v.path([[-92,66],[-64,54],[-34,63],[0,48],[38,58],[71,51],[97,64]],null,'#a8ff37',12);
    c.fillStyle='#beff9d2b';
    for(let i=-140;i<140;i+=8)c.fillRect(-182,i,364,3);
  }else{
    const y=270*((t*2.7)%1);
    for(const dy of [y-270,y])c.drawImage(v.deadair,558,138,348,270,558,138+dy,348,270);
    c.fillStyle='#061025';c.fillRect(554,132+y,360,16);
    c.fillStyle='#c2ffdf';c.fillRect(554,147+y,360,4);
    for(let i=0;i<32;i++){
      const x=730+155*Math.sin(i*173+Math.floor(t*30));
      c.fillStyle=i%2?'#ffffff8a':'#0a1427';
      c.fillRect(x,141+i*8,84,3);
    }
  }
  c.restore();
}

// The grille and handle fall together behind the empty glove.
function airMicrophone(v,drop){
  const c=v.c;
  c.save();
  if(drop>0){
    c.translate(172-430*drop,472+2700*drop*drop);
    c.rotate(-drop*5);c.translate(-172,-472);
    v.path([[177,330],[117,624]],null,ink,47);
    v.path([[177,330],[117,624]],null,'#b7a4da',32);
    v.path([[176,330],[116,624]],null,'#422a63',19);
    c.drawImage(v.deadair,87,579,67,70,87,579,67,70);
    c.clip(airMic);
  }else c.clip(leftGlove);
  c.drawImage(v.deadair,0,0);c.restore();
  if(drop>0){
    c.save();c.clip(airGrip);c.drawImage(v.deadair,0,0);c.restore();
  }
}

function airHost(v,t,zoom,age,opening,dying,roll){
  const c=v.c,img=v.deadair;
  if(!img.naturalWidth)return;
  const wind=smooth((age+.53)/.44),strike=smooth((age+.09)/.09);
  const reach=wind-strike,hit=strike*(1-smooth(age/.23));
  const sag=dying?smooth(age/.73):0;
  const lift=opening?smooth((t-1.6)/.53):1;
  const struggle=roll*zoom;
  const shutdown=dying?t-AIR_CUT.line:-1;
  c.save();c.translate(-768,-440);
  c.save();
  c.translate(768,440+106*struggle+66*sag-40*hit);
  c.rotate(zoom*(-.065*strike+.095*reach+.12*sag)+struggle*(.12+.053*Math.sin(t*21)));
  c.translate(-768,-440);
  c.save();c.clip(hostBody,'evenodd');c.drawImage(img,0,0);c.restore();
  if(roll||(dying&&age>=0))airFace(v,t,dying&&age>=0,shutdown);
  c.restore();
  // Draw the same winding pose on both attempts. Only a good contact
  // throws a star and arrests the glove at the top of its arc.
  for(const side of [-1,1]){
    const mic=side<0,x=mic?180:1340;
    const dx=mic?248*lift-50:76-128*reach+82*hit;
    const dy=mic?205-382*lift+205*struggle+224*sag:-172*wind-128*reach-38*hit+412*sag;
    const angle=mic?.41*lift-.52*(1-lift)-.75*sag:.5*strike-.44*reach+.26*hit+.42*sag;
    c.save();
    c.translate(x+side*72+zoom*dx,490+zoom*dy+(1-zoom)*Math.sin(v.time*5+side)*54);
    c.rotate(angle*zoom+(1-zoom)*side*.15*Math.sin(v.time*4));
    c.translate(-x,-490);
    if(mic)airMicrophone(v,dying?t-AIR_CUT.drop:0);
    else{
      c.save();c.clip(rightGlove);c.drawImage(img,0,0);c.restore();
      if(age>=0&&age<.42){
        c.translate(1385,350);
        const size=(1-smooth(age/.42))*(dying?.27:1);
        c.scale(size,size);
        v.glow(0,0,290,dying?'#ff643599':'#ffffb3ef');
        for(let i=0;i<8;i++){
          c.rotate(Math.PI/4);
          v.path([[0,16],[i%2?108:202,0],[0,-16]],i%2?'#fff39c':'white');
        }
      }
    }
    c.restore();
  }
  c.restore();
}

function airPlate(v,age,opening){
  if(age<-.12||age>1.3)return;
  const c=v.c,neon=PROGRAMS[1].color;
  const out=smooth((age-(opening?1.06:.86))/.22);
  const enter=smooth((age+.12)/.12);
  const label=BOSSES.deadair.plate(!opening),size=opening?97:76;
  c.save();c.translate(640,556);c.rotate(-.045);
  c.scale(1+.15*(1-enter),.02+.98*enter*(1-out));
  c.globalAlpha=enter*(1-out);
  v.box(-331,-52,625,116,neon,null,37);
  v.box(-331,-59,625,114,ink,'white',37);
  for(const side of [-1,1]){
    c.save();c.scale(side,side);
    PROGRAMS.forEach(({color},i)=>v.box(337+31*i,-42,21,84,color,null,28));
    c.restore();
  }
  const split=4+70*(1-enter);
  v.text(label,-split,-4,size,PROGRAMS[0].color,'center',true);
  v.text(label,split,3,size,neon,'center',true);
  v.text(label,0,-1,size,'white','center',true);
  if(opening)v.nameSubtitle(BOSS_TEXT.deadair.subtitle,87);
  c.restore();
  c.save();c.globalAlpha=enter*(1-out);
  const hint=opening?BOSS_TEXT.deadair.intro:
    BOSS_TEXT.deadair.phase;
  v.text(hint,640,opening?680:662,20,aqua,'center',false,6);
  c.restore();
}

function paintBroadcast(v,d){
  const c=v.c,dying=!!d.death,opening=!dying&&!d.change;
  const t=d.death?.time??d.change?.time??d.entryTime;
  const age=t+1e-8-(dying?AIR_CUT.miss:opening?AIR_CUT.title:d.change.recoverAt);
  const leave=dying?0:smooth((t-(opening?3.68:2.86))/(opening?.82:.54));
  const zoom=opening?1-leave:smooth(t/.54)*(1-leave);
  const light=opening?smooth((t-AIR_CUT.lights)/.5):1;
  const roll=opening?0:smooth(t/.18)*(1-smooth((age+.19)/.19));
  const dark=dying?smooth((t-AIR_CUT.line)/.27):0;
  c.save();
  c.fillStyle='#010109';c.fillRect(0,0,1280,720);
  if(!dying||t<AIR_CUT.dot){
    v.sky(d);
    c.fillStyle='rgba(2,3,12,'+(1-light*(1-.58*zoom))+')';c.fillRect(0,0,1280,720);
    // Opposing searchlights converge on the host as the stage powers up.
    for(const side of [-1,1]){
      const x=640+side*(1-light)*648;
      const beam=c.createLinearGradient(0,0,0,550);
      beam.addColorStop(0,side<0?'#64eeff':'#ff699f');beam.addColorStop(1,'#5158ff00');
      c.save();c.globalAlpha=zoom*(dying?1-smooth((t-1)*2):1)*(opening?smooth((t-1.05)/.12):1)*.72;
      v.path([[640+side*520,-12],[x-238,550],[x+238,550],[640+side*574,-12]],beam);
      c.restore();
    }
    c.save();
    c.globalAlpha=light;
    c.translate(640,d.b.y+21+(dying?139:34)*zoom);
    const scale=.18+(dying?.34:.24)*zoom;
    c.scale(scale,scale);
    airHost(v,t,zoom,age,opening,dying,roll);
    c.restore();
    for(const [i,x] of SCREENS.entries()){
      const col=PROGRAMS[i].color,center=i===1;
      const start=opening?t-AIR_CUT.warm[i]:1;
      const end=dying?t-AIR_CUT.off[i]:-1;
      const power=smooth(start/.15)*(1-smooth(end/.12));
      const size=1+zoom*(center?.39:dying?.42:.64);
      c.save();
      c.translate(x+(i-1)*zoom*(dying?171:123),TV_HEIGHT[i]+zoom*(center?(dying?325:175):dying?-16:112));
      c.scale(size,size);c.rotate((i-1)*.07+roll*.08*Math.sin(t*14+i));
      c.globalAlpha=.18+.82*power;
      v.television(i,d.stage.liveChannels.includes(i)&&age>=0&&!dying,false,0);
      if(power<1||roll||age<0){
        c.globalAlpha=1;
        c.fillStyle='#05091c';c.fillRect(-48,-24,80,48);
        if(power){
          const scan=roll?((t*3+i*.37)%1)*60:0;
          for(let j=0;j<12;j++){
            const y=(scan+j*5)%60-30;
            if(Math.abs(y)>21)continue;
            c.fillStyle=j%3?col: 'white';
            c.fillRect(-45,y*power,74,1.5*power);
          }
          if(power<1)v.box(-45,-1,74,2,'white',null,0);
        }
      }
      c.restore();
    }
    if(!dying)airPlate(v,age,opening);
    const visible=opening?leave:1-zoom;
    if(d.change&&!d.infiniteHealth&&visible<1){
      c.save();c.globalAlpha=(1-visible)*smooth((age+.2)/.2);v.health(d);c.restore();
    }
    if(visible>0){
      c.save();c.globalAlpha=visible;v.player(d);v.hud(d);c.restore();
    }
    if(dark){c.fillStyle='rgba(1,1,9,'+dark+')';c.fillRect(0,0,1280,720)}
  }
  if(dying&&t>=AIR_CUT.line&&t<AIR_CUT.black){
    const line=1-smooth((t-2.16)/.15);
    c.translate(627,d.b.y+106.5);c.rotate(.055);
    c.globalAlpha=smooth((t-AIR_CUT.line)/.1)*(1-smooth((t-2.49)/.46));
    v.glow(0,0,54+line*80,'#adff6c9c');
    c.fillStyle='#d5ffb9';c.fillRect(-86*line,-1.5,172*line,3);
    v.circle(0,0,3+line*2,'white');
  }
  c.restore();
}

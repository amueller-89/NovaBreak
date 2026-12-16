'use strict';
// The long hindwings trail the forewings. Both hinge at the ivory shoulder.
const vesperFore=new Path2D('M0 0H830V308L722 328L618 358L490 390L322 463L0 480Z');
const vesperHind=new Path2D('M0 942V474L322 457L490 384L618 352L722 322L830 302V942Z');

function vesperPose(d){
  const b=d.b;
  if(d.death){
    const t=d.death.time,drop=easePose(t/.66),wrap=easePose((t-.49)/.94);
    return {t,x:b.x,y:b.y+14,zoom:1+.17*drop-.33*wrap,
      sweep:-.48*drop-.95*wrap,fold:wrap,trail:-.32*drop-.34*wrap,
      shade:.56*wrap,light:1-easePose(t/.83),flare:0,dim:easePose(t/1.3)};
  }
  if(d.change){
    const t=d.change.time,gather=easePose(t/.46),release=easePose((t-2.44)/.91);
    const rise=easePose((t-.56)/1.62),focus=gather-release;
    let sweep=0,fold=0,bounce=0,flare=0;
    for(const beat of VESPER_STROKES){
      const u=t-beat;
      const up=easePose((u+.42)/.26)*(1-easePose((u+.16)/.21));
      const down=easePose((u+.13)/.23)*(1-easePose((u-.1)/.23));
      sweep+=.63*up-.55*down;
      fold+=.86*up;
      bounce+=17*up-26*down;
      flare+=easePose((u+.08)/.08)*(1-easePose(u/.33));
    }
    return {t,x:b.x,y:b.y+14+focus*(125-86*rise)+bounce,zoom:1+focus*(.44+.36*rise),
      sweep,fold,trail:.28*sweep-.09*focus,shade:.48*gather*(1-rise),
      light:1-.63*gather*(1-rise),flare,dim:focus};
  }
  const t=d.entryTime,land=easePose(t/1.69);
  const open=easePose((t-VESPER_REVEAL+.45)/.45),close=1-easePose((t-3.18)/1.17);
  const flare=open*(1-easePose((t-VESPER_REVEAL)/.56));
  return {t,x:640,y:181+close*(94-504*(1-land)-55*open),zoom:1+close*(.45+.79*land),
    sweep:-1.39*(1-open)+.04*flare,fold:1-open,trail:-.62*(1-easePose((t-1.68)/.56)),
    shade:.94*(1-easePose((t-1.19)/.85)),light:easePose((t-1.26)/.83),flare,dim:close};
}

function vesperWings(a,d,p){
  const c=a.c,img=a.vesper;
  if(!img.naturalWidth)return;
  c.save();
  c.translate(p.x,p.y);
  c.scale(.277*p.zoom,.277*p.zoom);
  c.translate(-836,-350);
  const shine=d.b.flash>0?1.8:1-p.shade+.26*p.flare;
  if(Math.abs(shine-1)>.01)c.filter='brightness('+shine+')';
  for(const fore of [false,true]){
    for(const side of [-1,1]){
      c.save();
      if(side===1){c.translate(1672,0);c.scale(-1,1)}
      c.translate(785,305);
      c.rotate(fore?p.sweep:p.trail);
      c.scale(1-p.fold*(fore?.29:.38),1-p.fold*(fore?.62:.5));
      c.translate(-785,-305);
      c.save();c.clip(mothWing);c.clip(fore?vesperFore:vesperHind);
      c.drawImage(img,0,0);c.restore();
      if(fore&&p.light>0){
        c.filter='none';
        const k=side===d.goldSide,col=k?gold:aqua;
        c.globalAlpha=p.light;
        a.glow(430,231,165+180*p.flare,col+'99');
        a.circle(430,231,65+12*p.flare,col,16);
        if(k)a.circle(430,231,60,'#ffb023');
        a.circle(430,231,19+40*p.flare,'#fff6dc');
        if(p.flare){
          c.globalAlpha*=p.flare;
          a.path([[96,231],[418,220],[430,106],[443,220],[750,231],[443,242],[430,356],[418,242]],'#fff');
        }
      }
      c.restore();
    }
  }
  c.save();c.clip(mothBody,'evenodd');c.drawImage(img,0,0);c.restore();
  c.filter='none';
  a.glow(836,350,112+146*p.flare,'#ff5386aa');
  c.restore();
}

// Translucent air trails and small scales follow each downstroke out and down.
function vesperWake(a,p){
  const c=a.c;
  for(const beat of VESPER_STROKES){
    const f=(p.t-beat)/.83;
    if(f<0||f>1)continue;
    for(const side of [-1,1]){
      c.save();c.translate(640,beat===VESPER_STROKES[0]?285:215);c.scale(side,1);
      const x=218+340*f,y=45+260*f;
      c.globalAlpha=(1-f)**2;
      for(let j=0;j<3;j++){
        c.beginPath();c.moveTo(55,y-5);
        c.quadraticCurveTo(x,y+68+j*11,x+146,y-175+j*24);
        c.quadraticCurveTo(x,y+40+j*11,55,y-5);
        c.fillStyle=j===0?'#fff5cee6':'#bcbaff80';c.fill();
      }
      for(let j=0;j<16;j++){
        const u=(j*.618)%1,px=92+u*258+f*(48+u*256),py=45-u*118+f*(275+(j%5)*44);
        c.save();c.translate(px,py);c.rotate(j+f*5);
        a.path([[0,-15],[4,0],[0,15],[-4,0]],j%3?'#d7c3ff':'#fff3c0');
        c.restore();
      }
      c.restore();
    }
  }
}

// A silk shell woven from the bottom up. The last crossing hides the mask.
const vesperShell=new Path2D('M0 -155C-32 -128 -81 -72 -81 6C-81 85 -38 133 0 157C38 133 81 85 81 6C81 -72 32 -128 0 -155Z');
function vesperSilk(a,p){
  const c=a.c,t=p.t,hang=easePose((t-.49)/.56);
  if(!hang)return;
  c.save();c.translate(p.x,p.y+22);
  c.globalAlpha=hang;
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      c.beginPath();c.moveTo(0,-153);
      c.quadraticCurveTo(side*(12+i*4),-236,side*(15+i*i*13),-386);
      c.strokeStyle=i?'#ced6ff69':'#faf4e5';c.lineWidth=i?1:2;c.stroke();
    }
    c.beginPath();c.moveTo(0,-155);
    c.bezierCurveTo(95*side,-92,118*side,42,0,157);
    c.strokeStyle='#c1beff8a';c.lineWidth=1.5;c.stroke();
  }
  const seal=easePose((t-1.06)/(VESPER_SEAL-1.06));
  a.glow(0,0,237,'#8e9bff66');
  c.save();
  c.clip(vesperShell);
  const shell=c.createLinearGradient(-84,-10,78,32);
  for(const [at,col] of [[0,'#faf6e4'],[.15,'#bbbde1'],[.52,'#7c79ab'],[.8,'#393265'],[1,'#b7b3d9']])shell.addColorStop(at,col);
  c.save();c.globalAlpha*=seal*.76;c.fillStyle=shell;c.fillRect(-90,-160,180,320);c.restore();
  // Alternate the direction of each winding. Keep the lit edge on the left.
  for(let i=0;i<24;i++){
    const f=clamp(seal*26-i,0,1);
    if(!f)break;
    const y=151-14*i,dir=i%2?1:-1;
    c.save();c.globalAlpha*=f;
    c.beginPath();c.moveTo(-92,y-49*dir);
    c.quadraticCurveTo(0,y+23,92,y+49*dir);
    c.lineTo(92,y+49*dir+36);
    c.quadraticCurveTo(0,y+60,-92,y-49*dir+36);
    c.fillStyle=shell;c.fill();
    for(let j=0;j<6;j++){
      const v=y+j*j*.85;
      c.beginPath();c.moveTo(-92,v-49*dir);c.quadraticCurveTo(0,v+23,92,v+49*dir);
      c.lineWidth=j?1:2.6;c.strokeStyle=j?'#f2edfc55':'#f9f3ffde';c.stroke();
    }
    c.restore();
  }
  a.glow(0,-18,91,'#fb89ba88');
  // Follow the moving edge of the weave with a single bead of light.
  const y=151-seal*306,x=Math.sin(seal*8*Math.PI)*64*Math.sin(seal*Math.PI);
  c.globalAlpha*=Math.sin(seal*Math.PI);
  a.glow(x,y,38,'#fffada');
  a.path([[x-25,y],[x-3,y-3],[x,y-14],[x+3,y-3],[x+25,y],[x+3,y+3],[x,y+14],[x-3,y+3]],'white');
  c.restore();
  c.strokeStyle='#f8efd9';c.lineWidth=2;c.stroke(vesperShell);
  const glint=1-easePose((t-1.35)/.97);
  c.globalAlpha*=glint;
  a.glow(0,-21,68,'#ff85b4');
  a.path([[0,-46],[13,-21],[0,4],[-13,-21]],'#fff1ea');
  c.restore();
}

function vesperTitle(a,p,change){
  const c=a.c,t=p.t-(change?BOSSES.vesper.recoverAt:VESPER_REVEAL);
  const show=easePose((t+.15)/.15)*(1-easePose((t-1)/.36));
  if(!show)return;
  const w=change?310:236;
  c.save();c.translate(640,(change?415:526)+28*(1-show));
  c.globalAlpha=show;c.scale(.65+.35*show,1);
  // Ivory and mint vanes frame a dark plaque like the enamel on her wings.
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    c.translate(w-50,0);
    a.path([[0,40],[96,-58],[244,-73],[128,-28],[154,-26],[67,33]],'#6b5b97',ink,6);
    a.path([[17,27],[93,-56],[238,-72],[100,-34]],'#fff2cc','#f6c984',2);
    a.path([[46,26],[99,-26],[147,-25],[61,30]],'#99e6d7','#ebbe79',2);
    c.restore();
  }
  a.path([[-w-24,0],[-w+32,-57],[w-32,-57],[w+24,0],[w-32,57],[-w+32,57]],'#100e2bf7','#f4c778',3);
  for(const side of [-1,1]){
    const x=side*(w-13);
    a.path([[x,-28],[x+15,0],[x,28],[x-15,0]],'#f13f89','#ffecc3',2);
    a.glow(x,0,42,'#fa467e99');
    a.path([[x,-13],[x+5,0],[x,13],[x-5,0]],'white');
  }
  const ivory=c.createLinearGradient(0,-35,0,39);
  for(const [at,col] of [[0,'#fffbe6'],[.48,'#fffef5'],[.5,'#9bdfde'],[1,'#c7a8f4']])ivory.addColorStop(at,col);
  a.text(BOSSES.vesper.plate(change),0,2,change?60:89,ivory,'center',true);
  a.text(change?BOSS_TEXT.vesper.phase:BOSSES.vesper.title.toUpperCase(),0,82,21,'#ffebc5','center',false,6);
  if(!change){
    a.text(a.touch?BOSS_TEXT.vesper.parryTouch:BOSS_TEXT.vesper.parry,-96,122,19,aqua,'center',false,6);
    a.text(a.touch?BOSS_TEXT.vesper.redirectTouch:BOSS_TEXT.vesper.redirect,96,122,19,gold,'center',false,6);
  }
  c.restore();
}

function vesperScene(a,d){
  const c=a.c,p=vesperPose(d);
  const intro=!d.death&&!d.change;
  const reveal=intro?easePose((.64-d.intro)/.48):d.death?1-easePose(p.t/.55):1;
  c.save();a.sky(d);
  c.save();c.globalAlpha=p.dim;
  c.fillStyle=d.death?'#06072499':'#0806236b';c.fillRect(0,0,1280,720);
  const y=d.death?294:intro?218:240;
  a.glow(640,y,440,d.death?'#65639785':'#b698ff97');
  a.circle(640,y,180,'#151337');a.circle(640,y,180,'#ede6ff',3);
  a.circle(640,y,189,'#e2cbff80',1.5);
  for(let i=0;i<48;i++){
    const x=Math.cos(i*TAU/48),v=Math.sin(i*TAU/48);
    const end=i%4?197:216;
    a.path([[640+x*190,y+v*190],[640+x*end,y+v*end]],null,'#ffedcb99',2);
  }
  if(p.flare)a.glow(p.x,p.y,356,'#fff1c9'+Math.round(222*p.flare).toString(16).padStart(2,'0'));
  c.restore();
  if(d.change)vesperWake(a,p);
  vesperWings(a,d,p);
  if(d.death)vesperSilk(a,p);
  if(d.change)a.fx(false);
  c.globalAlpha=reveal;
  if(d.change){
    c.save();c.translate(0,39*p.dim);a.player(d);c.restore();
    a.health(d);
    // Keep the wings clear of the boss bar without hiding the phase heal.
    c.beginPath();c.rect(225,0,1055,720);c.rect(0,68,225,652);c.clip();
    c.globalAlpha=1-p.dim;
  }else a.player(d);
  a.hud(d);
  c.restore();
  if(!d.death)vesperTitle(a,p,!!d.change);
}

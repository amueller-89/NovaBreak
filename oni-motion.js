'use strict';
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

// Hold the illustrated frame on the impact while the intro clock runs on.
function oniEntryTime(d){
  const t=BOSSES.oni.entrance-d.intro;
  return t-clamp(t-ONI_SLAM,0,ONI_HOLD);
}
function oniPose(d){
  if(d.boss!=='oni')return;
  if(d.state==='dying'){
    const t=d.death.time,hit=Math.sin(Math.PI*clamp(t/.31,0,1));
    const sag=easePose(t/.84),overload=easePose((t-1.91)/.57);
    const jolt=Math.sin(47*t)*Math.sin(13*t)*(1-overload);
    return {
      zoom:1+.56*sag-.15*hit,drop:-24*hit+4*jolt,
      lean:.2*hit+.12*sag-.2*overload+.045*jolt,bow:13*sag-9*overload,
      arm:side=>-.6*hit+.33*sag+side*(.35*jolt+.21*sag)-.74*overload,
      power:overload,shade:0,eyes:clamp(.65+jolt-.9*sag,0,1),flare:0
    };
  }
  if(d.state==='intro'&&!d.phase){
    const t=oniEntryTime(d);
    const close=1-easePose((t-3.04)/.87),lift=easePose((t-.3)/.6);
    const left=easePose((t-.65)/.28),right=easePose((t-1.05)/.28);
    const coil=easePose((t-1.35)/.56),slam=easePose((t-ONI_SLAM+.19)/.19);
    const recoil=easePose((t-ONI_SLAM)/.82);
    if(!close)return;
    // Cock each arm in turn, then throw them wide as the name lands.
    return {
      zoom:1+close*(1.97+5.9*(1-lift)-.27*coil+.85*slam-.44*recoil),
      drop:close*(163+405*(1-lift)-18*coil+48*slam-22*recoil),
      lean:close*(1-slam)*(.07-.24*left+.29*right-.12*coil),
      bow:11*(1-lift)+7*(coil-slam),
      arm:side=>close*(.93*(side<0?left:right)+.21*coil-1.62*slam+.17*recoil),
      power:close*(.68*coil+.32*slam),shade:.86*(1-easePose((t-.16)/.64)),
      eyes:close*easePose((t-.2)/.2),flare:easePose((t-.29)/.12)*(1-easePose((t-.5)/.32))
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

// A single, held impact drawing behind the nameplate. The white wash clears
// first, leaving the red sun and ink streaks until the camera moves again.
function oniBackdrop(a,d){
  const c=a.c,t=oniEntryTime(d)-ONI_SLAM;
  if(t<-.18||t>.48)return;
  c.save();
  c.globalAlpha=easePose((t+.18)/.18)*(1-easePose(t/.48));
  c.fillStyle='#280b29';c.fillRect(-20,-20,1320,760);
  c.translate(640,342);
  a.glow(0,0,780,'#ff3141');
  a.circle(0,0,355,'#dd1739');
  a.circle(0,0,361,'#ff9661',3);
  for(let i=0;i<64;i++){
    c.rotate(TAU/64);
    const inner=260+100*Math.sin(i*37),width=8+i%6*7;
    a.path([[inner,0],[780,-width],[780,width]],i%4===0?'#ffcd63':i%3?'#980f37':ink);
  }
  c.restore();
}

// In the armor's coordinate system, so every smaller blast follows the
// rocking body. Draw the shrinking flame over an expanding bank of smoke.
function oniFireball(a,x,y,r,age,seed){
  if(age<0||age>=1)return;
  const c=a.c;
  c.save();c.translate(x,y);c.rotate(seed*2.4);
  c.globalAlpha*=1-easePose((age-.52)/.48);
  const size=r*(.32+.68*(1-(1-clamp(age/.26,0,1))**3));
  a.glow(0,0,size*2,'#ff5b1d');
  // Stagger the lobes in depth. A hot inner rim fades to charred smoke.
  for(let i=0;i<13;i++){
    c.rotate(2.4);
    const noise=Math.sin(i*31.7+seed*3.1);
    const dx=size*(.62+.6*age)*(.78+.36*noise);
    const cloud=size*(.32+.17*age+.15*Math.cos(i*9.1+seed));
    a.circle(dx,0,cloud,'#240f27');
    a.circle(dx*.97,0,cloud*.89,age<.32?'#e83b10':'#503044');
    a.circle(dx-cloud*.29,0,cloud*.63,age<.52?'#ff7411':'#9e3830');
    if(age<.36){
      const f=1-age/.36;
      a.path([[0,0],[size*.5,4*f],[size*(1+f*(1+i%3)),0],[size*.5,-4*f]],'#fff9ac');
    }
  }
  const fire=size*(1-easePose((age-.09)/.73));
  for(const [scale,color] of [[1,'#ff6817'],[.82,'#ffce32'],[.63,'#fffde3']]){
    const radius=fire*scale;
    a.circle(0,0,radius*.73,color);
    for(let i=0;i<7;i++){
      c.rotate(2.4);
      a.circle(radius*(.51+.16*Math.sin(i*14+seed)),0,radius*(.42+.1*Math.cos(i*5)),color);
    }
  }
  c.restore();
}
function oniShortCircuit(a,t){
  const c=a.c,frame=Math.floor(t*23);
  for(const [i,[at,x,y]] of ONI_BLASTS.entries()){
    const age=t-at;
    if(age<-.26||age>.55)continue;
    if(age<.07){
      const points=[[0,0]];
      for(let j=1;j<8;j++){
        const w=Math.sin(j*47+frame*11+i)*13;
        points.push([x*j/8+w,y*j/8+Math.cos(j*9+frame)*14]);
      }
      points.push([x,y]);
      a.path(points,null,'#6933ff',5);
      a.path(points,null,'#b3ffff',1.8);
      a.glow(x,y,28,'#75eaff');
    }
    oniFireball(a,x,y-37*Math.max(0,age),24+i%3*5,age/.55,i);
  }
  const charge=easePose((t-ONI_DETONATION+.47)/.47);
  if(!charge)return;
  c.save();
  c.rotate(t*1.6);
  for(let i=0;i<9;i++){
    c.rotate(TAU/9);
    a.path([[0,-8*charge],[charge*(168+70*Math.sin(i*14)),0],[0,8*charge]],'#fffbc2');
  }
  a.glow(0,0,129*charge,'#ffbe39');
  a.circle(0,0,41*charge,'white');
  c.restore();
}
function oniDetonation(a,x,y,age){
  const c=a.c;
  c.save();c.translate(x,y);
  const wave=1-(1-age)**3;
  a.circle(0,0,720*wave,'#ffb44c',12*(1-age));
  a.circle(0,0,685*wave,'#fff6d2',4*(1-age));
  for(let i=0;i<9;i++){
    const angle=i*2.4,d=(112+i%3*45)*wave;
    oniFireball(a,d*Math.cos(angle),d*Math.sin(angle)-age*59,64+i%4*13,(age-i%3*.055)/.83,i);
  }
  oniFireball(a,0,-age*65,167,age,7);
  if(age<.23){
    c.save();c.globalAlpha*=1-easePose(age/.23);
    a.glow(0,0,410,'#ffb22b');
    a.circle(0,0,92+wave*300,'#fffbe1');
    a.path([[-960,0],[0,-25],[960,0],[0,25]],'white');
    c.restore();
  }
  for(let i=0;i<42;i++){
    const angle=2.4*i,d=(290+510*(i%9)/8)*wave;
    c.save();c.translate(Math.cos(angle)*d,Math.sin(angle)*d+350*age*age);
    c.rotate(angle+age*(i%2?9:-8));
    const size=4+i%6*2;
    a.path([[-size,-4],[size,-size*.5],[size*.4,5],[-size*.6,3]],i%3?'#8f172f':'#392656',ink,2);
    a.path([[-size,-4],[size,-size*.5],[0,0]],gold);
    c.restore();
  }
  c.restore();
}

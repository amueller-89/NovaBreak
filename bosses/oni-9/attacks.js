'use strict';
const EIGHTH = 30 / 132;
const BEAT_LEAD = 4 * EIGHTH;
const ONI_DODGE_FAN=2.06;
const ONI_SLAM=2.1, ONI_HOLD=.45, ONI_DETONATION=2.5;
// Time and local armor coordinates for the chain reaction, moving toward the reactor.
const ONI_BLASTS=[
  [.38,-79,-41],[.7,85,54],[.98,44,-26],[1.18,-89,62],[1.39,96,-46],
  [1.54,-40,72],[1.69,18,-40],[1.8,-52,-18],[1.91,41,53],[2.01,-20,22],[2.09,26,-9]
];
// Each score repeats identically. Aimed volleys sample the pilot at release.
function score(phase) {
  const events = [];
  const at = (time, type, ...args) => events.push({time, type, args});
  const move = (t,x,seconds=1.1) => at(t,'move',x,seconds);
  const fan = (t,count,speed,gap,hand=0) => at(t,'fan',count,speed,gap,hand);
  const whirl = (t,count,dir,delay=.16) => {
    for(let i=0;i<count;i++) at(t+i*delay,'ring',phase?22:18,phase?228:199,dir*i*.064);
  };
  const lance = (t,delay=1.28) => at(t,'special','redirect',delay);
  const sweep = (t,delay=1.38) => at(t,'special','vault',delay);
  const lanes = t => at(t,'lanes',phase?1.06:1.28);
  const petals = (t,n) => {
    for(let i=0;i<n;i++) at(t+i*.24,'petals',i);
  };
  // Insert passages from last to first so each splice uses the original timestamps.
  const delayFrom = (t,span) => {
    for(const ev of events)if(ev.time>=t)ev.time+=span;
  };
  // Notes are eighth-note offsets from the first impact.
  const phrase = (t,notes,rest=0) => {
    const span=rest+BEAT_LEAD+(notes.at(-1)+2)*EIGHTH;
    delayFrom(t,span);
    at(t+rest,'rhythm',notes);
  };
  if(phase===0) {
    fan(.45,11,330,.155);
    fan(1.42,13,340,.15);
    fan(ONI_DODGE_FAN,13,340,.15);
    lanes(2.83);
    move(2.75,392);
    whirl(3.54,7,1);
    fan(4.98,9,335,.16);
    lance(6.6);
    move(8.15,865);
    fan(9,13,348,.13,-1);
    fan(9.49,13,348,.13,1);
    fan(10.49,15,392,.12);
    lanes(10.92);
    move(11.04,640);
    sweep(12.18);
    petals(14,6);
    fan(15.85,9,340,.15);
    fan(16.46,9,370,.15);
    move(16.72,952);
    whirl(17.68,8,-1);
    lance(20.3,1.14);
    move(21.65,640);
    at(23.1,'loop');
    phrase(14,[0,1,3,4,7]);
    phrase(3.54,[0,2,4,7,8],1.15);
  } else {
    whirl(.2,8,1,.135);
    fan(1,13,369,.115);
    fan(1.6,13,369,.115);
    lance(2.9,1.04);
    move(4.12,310,.82);
    lanes(4.14);
    petals(4.78,8);
    fan(5.3,9,385,.14,1);
    fan(6.16,11,380,.16,-1);
    move(9.1,970,1.55);
    lanes(9.18);
    for(let i=0;i<5;i++) fan(9.52+i*.42,11,386,.156,i%2?1:-1);
    lance(12.12,1.12);
    lance(13.56,.94);
    move(14.68,640,.85);
    lanes(14.66);
    for(let i=0;i<10;i++) {
      at(15.52+i*.19,'ring',17,227,i*.074,-1);
      at(15.52+i*.19,'ring',17,227,-i*.074,1);
    }
    sweep(18.22,1.04);
    fan(19.58,15,370,.128);
    fan(20.04,15,370,.128);
    fan(20.98,15,409,.128);
    lance(21.76,.98);
    at(23.35,'loop');
    phrase(14.66,[0,1,3,4,5,7,8]);
    // L, L, K every two beats. Separate the warnings and give the
    // pilot an extra eighth note after K before the lane dodge.
    const spacing=4*EIGHTH, gap=.08;
    const first=7.86, windup=1.16, next=first+windup+gap;
    delayFrom(first,2*spacing+EIGHTH);
    sweep(first,windup);
    sweep(next,spacing-gap);
    lance(next+spacing,spacing-gap);
    phrase(4.12,[0,1,2,5,6,7]);
  }
  return events.sort((a,b)=>a.time-b.time);
}

// Swap the nearest Burn with the aimed Orb. Keep the Fan's total and the
// phase's distribution intact, including practice with Burns disabled.
function centerOniBurn(fan){
  const mid=(fan.length-1)/2;
  if(!Number.isInteger(mid)||fan[mid].dodge)return;
  for(let i=1;i<=mid;i++){
    const burn=fan[mid-i].dodge?fan[mid-i]:fan[mid+i];
    if(!burn.dodge)continue;
    burn.dodge=false;
    fan[mid].dodge=true;
    return;
  }
}

// Leave space for a small correction around the pilot's parry reach.
// Check the closest pass through the last Ring, including any turn left
// in the first 1.6 seconds of a Petal's flight.
function oniThreat(d,s,seconds=0){
  const x=d.p.x-s.x,y=d.p.y-s.y;
  const room=Math.max(d.p.core,d.tuning.reach)+s.r+8;
  if(x*x+y*y<=room*room)return true;
  if(!seconds)return false;
  const speed2=s.vx*s.vx+s.vy*s.vy;
  const t=Math.min(seconds,Math.max(0,(x*s.vx+y*s.vy)/speed2));
  const turn=Math.abs(s.curve)*Math.max(0,1.6-s.age);
  return Math.hypot(x-s.vx*t,y-s.vy*t)<=room+turn*seconds*Math.sqrt(speed2);
}

const OniFight={
  titleAt:ONI_SLAM,score,resultsDelay:1.12,
  start(d){
    d.lanes=null;
    delete d.oniRingReady;
  },
  break(d){d.lanes=null},
  entrance(d,before,t){
    for(const [at,cue] of [[.41,'oniEyes'],[.93,'oniArm'],[1.33,'oniArm'],[ONI_SLAM,'oniSlam']]){
      if(before<at-1e-8&&t>=at-1e-8)d.emit(cue,{});
    }
  },
  recover(d,t,dt){
    if(t-dt<1&&t>=1)d.emit('oniCharge',{});
  },
  finish(d){
    d.lanes=null;
    d.p.guard=d.p.vx=d.p.vy=0;
    d.death.next=0;
    d.emit('oniShort',d.b);
  },
  ending(d,dt){
    const {death:q,b,p}=d;
    const t=q.time+=dt;
    const u=Math.min(t/.78,1),f=u*u*(3-2*u);
    b.x=q.x+(640-q.x)*f;
    b.y=q.y+(228-q.y)*f;
    b.flash=Math.max(0,b.flash-dt);
    p.y=q.py+Math.max(0,556-q.py)*f;
    while(q.next<ONI_BLASTS.length&&t>=ONI_BLASTS[q.next][0]){
      d.emit('oniBlast',{index:q.next++});
    }
    if(t>=ONI_DETONATION-1e-8){
      d.state='won';
      d.emit('shatter',{x:b.x,y:b.y,reactor:true});
    }
  },
  countIn(d,r){
    if(r.count<2&&r.time>=r.count*2*EIGHTH)d.emit('count',{index:r.count++});
  },
  wait(d,event){
    if(event.type!=='rhythm'||d.constructor.recallOniShots)return false;
    if(d.elapsed+1e-8<(d.oniRingReady??0))return true;
    if(d.constructor.waitForAllOniShots)return d.shots.length>0;
    const end=BEAT_LEAD+event.args[0].at(-1)*EIGHTH+d.duration.parry/2;
    return d.shots.some(s=>oniThreat(d,s,end));
  },
  attack(duel,{type,time,args:[n,speed,offset,hand=0]}){
    const {b,p}=duel;
    const x=b.x+hand*101, y=b.y+(hand?68:0);
    if(type==='rhythm'){
      if(duel.constructor.recallOniShots)duel.shots=[];
      duel.rhythm={attack:duel.attackId,time:0,beats:n.map(i=>BEAT_LEAD+i*EIGHTH),index:0,results:[],count:0};
      duel.emit('rhythm',duel.rhythm);
    } else if(type==='lanes') {
      // Always leave a safe corridor one roll away, even against either edge.
      duel.lanes={attack:duel.attackId,origin:p.x,spacing:duel.phase?365:436,width:duel.phase?222:252,
        left:n,duration:n};
      duel.emit('lanes',duel.lanes);
    } else if(type==='fan') {
      const aim=Math.atan2(p.y-y,p.x-x);
      for(let i=0;i<n;i++) {
        const d=i-(n-1)/2;
        duel.fire(x,y,aim+d*offset,speed,d===0?11:8);
      }
      if(!duel.phase&&!duel.loop&&duel.index===3&&time===ONI_DODGE_FAN&&!duel.constructor.legacyOniFans){
        centerOniBurn(duel.shots.slice(-n));
      }
      duel.emit('fan',{x,y});
    } else if(type==='ring') {
      for(let i=0;i<n;i++) duel.fire(x,y,Math.PI/2+offset+i*(Math.PI*2)/n,speed,7);
      duel.emit('ring',{x,y});
    } else if(type==='petals') {
      for(let i=0;i<24;i++) {
        const a=i*(Math.PI*2)/24;
        const v=205+58*Math.cos(6*a+n*.65);
        duel.fire(x,y,a+n*.045,v,8,n%2?.24:-.24);
      }
      duel.emit('ring',{x,y});
    }
  },
  hazards(d,dt){
    // Story's break runs from the last nearby shot, even if a distant
    // projectile is still crossing the screen.
    if(d.mode==='story'&&!d.constructor.recallOniShots&&d.shots.length){
      if(d.constructor.waitForAllOniShots||d.shots.some(s=>oniThreat(d,s)))d.oniRingReady=d.elapsed+1;
    }
    const l=d.lanes;
    if(!l)return;
    const wasWarning=l.left>0;
    l.left-=dt;
    if(l.left>0)return;
    if(wasWarning)d.emit('strike',l);
    const x=(d.p.x-l.origin)/l.spacing;
    if(Math.abs(x-Math.round(x))*l.spacing<l.width/2+d.p.core)d.hurt('lanes',l.attack);
    if(l.left<-.48)d.lanes=null;
  }
};
if(typeof module!=='undefined')module.exports=OniFight;

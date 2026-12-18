'use strict';
const VESPER_REVEAL=2.1;
const VESPER_STROKES=[.76,1.33,1.9], VESPER_SEAL=2.4;
// Each eight-count answer gets its own two-count breath.
const VESPER_STEP=.25;
const VESPER_BAR=8*VESPER_STEP;
const VESPER_BREATH=2*VESPER_STEP;
const VESPER_CALL=.4;
const VESPER_REST=VESPER_CALL+VESPER_BAR;
const VESPER_ECHO=VESPER_REST+VESPER_BREATH;
const VESPER_REPEAT_REST=VESPER_ECHO+VESPER_BAR;
const VESPER_REPEAT=VESPER_REPEAT_REST+VESPER_BREATH;
const vesperEnd=phase=>(phase?VESPER_REPEAT:VESPER_ECHO)+VESPER_BAR;
function vesperScore(phase){
  const phrases=phase?
    ['JJ-K--JJ','J-K-JJK-','K-JJK-JJ','JJK-J-KJ']:
    ['J-J-K-J-','JJ--J-KJ','J-KJ--JJ','KJ-J-K-J'];
  const events=[];
  const at=(time,type,...args)=>events.push({time,type,args});
  const duration=vesperEnd(phase),length=duration+5.6;
  phrases.forEach((notes,i)=>{
    const t=i*length+.2,side=i===3?-1:1,end=t+duration;
    at(t,'duet',notes,side);
    at(end+.09,'move',640+side*(phase?228:160),1.85);
    for(let j=0;j<3;j++){
      at(end+.15+j*2*VESPER_STEP,'scales',side,j);
      at(end+.15+j*3*VESPER_STEP,'special','redirect',.65,'scales');
    }
    // Alternate sweeping fans with the downward vault attack.
    if(i%2===1){
      const start=end+2.5,windup=phase?1.05:1.28;
      at(start,'special','vault',windup);
      // Launch just after the vault clears nearby shots. The aimed fan
      // reaches a centered pilot roughly three counts after the spikes.
      const impact=start+windup;
      at(impact+.04,'silk',side,0,1.9);
      // Start the second Tell over the live Fan. The far side gets its
      // aimed Orb just as the second L comes due.
      if(phase)at(impact+VESPER_STEP,'special','vault',4*VESPER_STEP,'silk');
    }else{
      for(let j=0;j<(phase?5:4);j++)at(end+1.66+j*.42,'silk',j%2?-side:side,j);
    }
    at(end+3.84,'move',640,1.5);
  });
  at(length*phrases.length,'loop');
  return events.sort((a,b)=>a.time-b.time);
}

const VesperFight={
  titleAt:VESPER_REVEAL,score:vesperScore,resultsDelay:1.1,
  startTime(d,change){
    // Four quiet counts at the start of an attempt. Phase breaks and
    // isolated editor clips already have their own lead-in.
    return change||(d.pattern&&d.pattern.scope!=='full')?0:-4*VESPER_STEP;
  },
  start(d){
    d.lensBreak=0;d.goldSide=1;d.cleanEcho=false;
  },
  entrance(d,before,t){
    if(before<VESPER_REVEAL-1e-8&&t>=VESPER_REVEAL-1e-8)d.emit('vesperOpen',{});
  },
  recover(d,t,dt){
    VESPER_STROKES.forEach((at,index)=>{
      if(t-dt<at-1e-8&&t>=at-1e-8)d.emit('vesperStroke',{index});
    });
  },
  finish(d){
    d.p.guard=d.p.vx=d.p.vy=0;
    d.emit('vesperFall',d.b);
  },
  ending(d,dt){
    const {death:q,b,p}=d;
    const t=q.time+=dt;
    const u=Math.min(t/1.26,1),f=u*u*(3-2*u);
    b.x=q.x+(640-q.x)*f;
    b.y=q.y+(282-q.y)*f+27*Math.sin(Math.PI*f);
    b.flash=Math.max(0,b.flash-dt);
    p.y=q.py+Math.max(0,556-q.py)*f;
    if(t-dt<.95&&t>=.95)d.emit('vesperBell',b);
    if(t>=VESPER_SEAL-1e-8)d.state='won';
  },
  deferReturn(d,shot){
    if(!d.rhythm)return false;
    d.rhythm.damage+=shot.damage;
    return true;
  },
  countIn(d,r){
    if(r.time>=r.end){
      // Resolve the full duet as one hit, even if the last note is still in flight.
      const damage=d.returns.reduce((sum,shot)=>sum+shot.damage,r.damage);
      d.returns.length=0;
      if(damage)d.returns.push({x:d.b.x,y:d.b.y,kind:'duet',damage,attack:r.attack});
      return;
    }
    const note=r.melody[r.call];
    if(note&&r.time>=VESPER_CALL+note.i*VESPER_STEP){
      d.emit('chime',{...note,side:r.side,index:r.call++});
    }
  },
  perfectPhrase(d,r){
    d.cleanEcho=true;
    d.lensBreak=r.side;
    d.emit('crack',{x:d.b.x+112*r.side,y:d.b.y-30});
  },
  skip(d,{type,args}){
    return d.cleanEcho&&(type==='scales'||(type==='special'&&args[2]==='scales'));
  },
  wait(d,event){
    // Let Fan returns land before the next Call starts collecting note damage.
    return event.type==='duet'&&(d.shots.length>0||d.returns.length>0);
  },
  hover(d){
    if(d.rhythm?.slots){
      const t=d.rhythm.time;
      d.b.y+=36*Math.max(0,Math.min(1,Math.min(t,d.rhythm.end-t)/.36));
    }
  },
  attack(d,{type,args:[n,speed,offset]}){
    const {b,p}=d;
    if(type==='duet'){
      const melody=[...n].map((key,i)=>({key,i})).filter(note=>note.key!=='-');
      const slots=d.phase?melody.concat(melody):melody;
      const beats=slots.map(({i},j)=>(j>=melody.length?VESPER_REPEAT:VESPER_ECHO)+i*VESPER_STEP);
      d.cleanEcho=false;
      d.lensBreak=0;
      // Editor moves and earlier recordings carry an explicit gold wing.
      // A live Call chooses once at the upbeat, independently of Fan direction.
      const authored=d.constructor.authoredVesperWings||(d.pattern&&!d.mode);
      d.goldSide=authored?speed:d.phase?d.choose(d.attackId+'/gold',[-1,1]):1;
      d.rhythm={attack:d.attackId,time:0,end:vesperEnd(d.phase),melody,slots,beats,sound:'echo',miss:'duet',
        side:d.goldSide,call:0,index:0,results:[],count:0,damage:0};
      d.emit('duet',d.rhythm);
    } else if(type==='scales'){
      const gap=d.phase?37:46;
      for(let j=-1;j<1280/gap+2;j++){
        if((j+speed)%6<2)continue;
        const px=j*gap+speed*n*12;
        d.fire(px,136+32*Math.sin(px/95),Math.PI/2+n*.095,285+speed*18,9,0,true);
      }
      d.emit('scales',{x:b.x,y:b.y});
    } else if(type==='silk'){
      const speedScale=offset??1,dense=d.phase&&speedScale>1;
      // Fire the curved wing first on both sides so the aimed center
      // stays cyan on the second and fourth duets at the default Burn rate.
      for(const wing of dense?[-n,n]:[-1,1]){
        const px=b.x+wing*112,py=b.y-30;
        const aim=Math.atan2(p.y-py,p.x-px);
        const half=wing===n?6:4,count=dense?half+1:half;
        const spacing=(wing===n?.155:.176)*(half/count);
        const center=wing===n?aim:Math.PI/2+wing*(.18+speed*.16);
        for(let j=-count;j<=count;j++){
          const angle=center+j*spacing;
          d.fire(px,py,angle,(wing===n?328:237)*speedScale,wing===n&&j===0?11:7,wing===n?0:-wing*.42);
        }
        d.emit('ring',{x:px,y:py});
      }
    }
  }
};
if(typeof module!=='undefined')module.exports=VesperFight;
